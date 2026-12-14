"""Capture genuine DiceDrop gameplay for the arcade's promotional media.

Requires Python 3.10+, playwright, Pillow, Chromium, and ffmpeg.
Run from any directory: python tools/capture_dicedrop.py
Uses a temporary browser profile; never edits the game or player saves.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import json
import subprocess
import time

from PIL import Image, ImageOps, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
GAME = ROOT / "games" / "dice-drop"
MEDIA = GAME / "media"
WIDTH, HEIGHT = 540, 960
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *map(str, args)], check=True)

# Use the game's rule engine to choose legal moves, then its actual animation
# pipeline to perform them. No synthetic gameplay frames or modified game rules.
BEST_MOVE = """() => {
  const {S:s,L}=window.__dd;
  if (!s || s.status !== 'place') return null;
  const targets=[];
  for(let x=0;x<s.w;x++){
    if(!s.nograv){const t=L.targetFor(s,x,s.h);if(t)targets.push(t);}
    for(let y=0;y<s.h;y++){
      if(L.at(s,x,y))targets.push({kind:'stack',x,y});
      else if(s.nograv){const t=L.targetFor(s,x,y);if(t)targets.push(t);}
    }
  }
  let best=null;
  s.tray.forEach((d,ti)=>{
    if(d.placed)return;
    for(const t of targets){
      if(!L.canPlace(s,d,t,d.value))continue;
      const c=L.clone(s),steps=L.place(c,ti,t);
      if(!steps)continue;
      const gain=c.score-s.score;
      const progress=L.goalProgress(c).reduce((v,p)=>v+(p.done?400:100*p.cur/Math.max(1,p.need)),0);
      const rating=gain*2+progress+(c.status==='won'?100000:0);
      if(!best||rating>best.rating)best={ti,t,rating,gain};
    }
  });
  return best;
}"""

def capture(tmp):
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    Thread(target=server.serve_forever, daemon=True).start()
    marks = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader",
                "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"])
            context = browser.new_context(viewport={"width":WIDTH,"height":HEIGHT},
                device_scale_factor=1, is_mobile=True, has_touch=True,
                record_video_dir=str(tmp), record_video_size={"width":WIDTH,"height":HEIGHT})
            page = context.new_page()
            origin = time.monotonic()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.set_default_timeout(90000)
            page.goto(f"http://127.0.0.1:{server.server_port}/games/dice-drop/index.html",
                      wait_until="domcontentloaded")
            page.wait_for_function("window.__dd && !document.querySelector('#loading')")
            page.evaluate("document.querySelector('#screen-map').scrollTop=0")
            page.wait_for_timeout(700)
            marks.append((time.monotonic()-origin, 2.5, "ROLL. DROP. MATCH. BURST!"))
            page.screenshot(path=str(tmp/"map.png"))
            page.wait_for_timeout(2700)
            # The first scene uses the default loadout; later scenes showcase
            # real unlockable dice/powers via the existing level-start API.
            scenes = [(1, None, "MATCH AND STACK"),
                      (5, [{"id":1,"type":"d8","emp":"wild"},{"id":2,"type":"d10","emp":"split"},
                           {"id":3,"type":"d12","emp":"heavy"}], "UNLOCK POWERFUL DICE"),
                      (15, [{"id":1,"type":"d20","emp":"chain"},{"id":2,"type":"d12","emp":"hex"},
                            {"id":3,"type":"d10","emp":"echo"},{"id":4,"type":"d8","emp":"wild"}],
                       "EXPLORE 20 CHAPTERS")]
            for i,(chapter,dice,caption) in enumerate(scenes):
                page.evaluate("""async ({chapter,dice}) => {
                    const g=window.__dd;
                    const level=g.LEVELS.find(l=>l.chapter===chapter && !l.boss);
                    if(!level)throw Error('Missing chapter '+chapter);
                    await g.startLevel(level,dice?{dice}:{});
                    await g.doRoll();
                }""", {"chapter":chapter,"dice":dice})
                page.wait_for_timeout(250)
                if i==1:
                    page.screenshot(path=str(tmp/"board.png"))
                start=time.monotonic()-origin
                for _ in range(4):
                    move=page.evaluate(BEST_MOVE)
                    if not move: break
                    print("Capture",chapter,"legal placement",move,flush=True)
                    page.evaluate("async m=>await window.__dd.commit(m.ti,m.t)",move)
                    page.wait_for_timeout(250)
                    status=page.evaluate("window.__dd.S?.status")
                    if status in ("won","lost","stuck",None):break
                    if status=="roll":page.evaluate("async ()=>await window.__dd.doRoll()")
                    if time.monotonic()-origin-start>5.0:break
                page.wait_for_timeout(750)
                length=min(6.0,time.monotonic()-origin-start)
                if length<2.5:
                    page.wait_for_timeout(int((2.5-length)*1000))
                    length=2.5
                marks.append((start,length,caption))
            if errors:
                raise RuntimeError("Game errors: "+"; ".join(errors))
            video=page.video
            context.close()
            raw=Path(video.path())
            browser.close()
        return raw,marks
    finally:
        server.shutdown()
        server.server_close()

def poster(tmp):
    # All visuals are actual game screenshots. Typography is only a caption.
    title=Image.open(tmp/"map.png").convert("RGB")
    board=Image.open(tmp/"board.png").convert("RGB")
    canvas=Image.new("RGB",(720,1280),"#21153c")
    # Title and floating dice from the in-game world map; full gameplay shot below.
    top=ImageOps.fit(title.crop((0,0,WIDTH,410)),(720,470))
    canvas.paste(top,(0,0))
    bottom=ImageOps.contain(board,(510,810))
    x=(720-bottom.width)//2
    canvas.paste(bottom,(x,455))
    draw=ImageDraw.Draw(canvas)
    draw.rounded_rectangle((x-3,452,x+bottom.width+2,455+bottom.height+3),radius=12,
                           outline="#fbc865",width=3)
    font=ImageFont.truetype(FONT,25)
    draw.text((360,1250),"ROLL. DROP. MATCH. BURST!",font=font,anchor="mm",fill="#fff2cf")
    canvas.save(MEDIA/"poster.webp",quality=92,method=6)

def trailer(tmp,raw,marks):
    segments=[]
    for i,(start,duration,caption) in enumerate(marks):
        out=tmp/f"segment-{i}.mp4"
        # Reserve a dedicated caption strip rather than covering gameplay HUD.
        vf=("scale=630:1120:force_original_aspect_ratio=decrease,"
            "pad=720:1280:(ow-iw)/2:20:color=0x21153c,setsar=1,fps=30,"
            f"drawtext=fontfile={FONT}:text='{caption}':fontcolor=0xfff2cf:"
            "fontsize=32:x=(w-tw)/2:y=1176")
        ffmpeg("-ss",max(0,start),"-i",raw,"-t",duration,"-vf",vf,
               "-an","-c:v","libx264","-pix_fmt","yuv420p","-crf","20",out)
        segments.append(out)
    concat=tmp/"segments.txt"
    concat.write_text("".join(f"file '{p.as_posix()}'\n" for p in segments))
    ffmpeg("-f","concat","-safe","0","-i",concat,"-c","copy","-movflags","+faststart",MEDIA/"trailer.mp4")
    duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration",
        "-of","default=noprint_wrappers=1:nokey=1",str(MEDIA/"trailer.mp4")],text=True))
    if duration<8:raise RuntimeError(f"Unexpected trailer duration {duration}")
    metadata=GAME/"game.json"
    data=json.loads(metadata.read_text())
    data["poster"]="media/poster.webp"
    data["trailers"]=[{"src":"media/trailer.mp4","title":"Roll. Drop. Match. Burst!",
                       "orientation":"portrait","duration":round(duration)}]
    metadata.write_text(json.dumps(data,indent=2,ensure_ascii=False)+"\n")
    print(f"Trailer duration {duration:.2f}s")

def main():
    MEDIA.mkdir(exist_ok=True)
    with TemporaryDirectory() as d:
        tmp=Path(d)
        raw,marks=capture(tmp)
        poster(tmp)
        trailer(tmp,raw,marks)
        # Preserve source screenshots for the artifact, not the game runtime.
        for name in ("map.png","board.png"):
            (MEDIA/f"capture-{name}").write_bytes((tmp/name).read_bytes())
    print("Created DiceDrop poster and trailer from live game captures.")

if __name__=="__main__":
    main()
