"""Smoke-test Waddle Rush and record actual gameplay. No gameplay source modifications.
Run after tools/build.py; requires Playwright, Pillow, Chromium, ffmpeg.
THREE_JS may point to the pinned Three.js r128 build for reproducible captures.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from PIL import Image, ImageDraw, ImageFont, ImageOps
from playwright.sync_api import sync_playwright
import json
import os
import subprocess
import time

ROOT = Path(__file__).resolve().parents[1]
GAME = ROOT / "games" / "waddle-rush"
MEDIA = GAME / "media"
W, H = 540, 960
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                    *map(str, args)], check=True)

def new_page(browser, base, recording=None, cutscenes=False):
    opts = dict(viewport={"width":W,"height":H}, device_scale_factor=1,
                is_mobile=True, has_touch=True)
    if recording:
        opts.update(record_video_dir=str(recording), record_video_size={"width":W,"height":H})
    ctx = browser.new_context(**opts)
    # The production game still uses its original CDN URL. Only the capture
    # browser substitutes the matching pinned library if provided.
    if os.environ.get("THREE_JS"):
        ctx.route("**/three.js/r128/three.min.js",
                  lambda route: route.fulfill(path=os.environ["THREE_JS"], content_type="application/javascript"))
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(90000)
    page.add_init_script(f"""localStorage.setItem('waddleRushQuality','med');
        localStorage.setItem('waddleRushCutscenes','{'on' if cutscenes else 'off'}');
        localStorage.setItem('waddleRushMusic','off');""")
    origin = time.monotonic()
    page.goto(base+"/games/waddle-rush/index.html", wait_until="domcontentloaded")
    page.wait_for_function("window.__game?.state === 'menu'")
    return ctx,page,errors,origin

def state(page, wanted):
    page.wait_for_function("(wanted)=>window.__game.state===wanted", arg=wanted)

def check(errors):
    if errors:
        raise RuntimeError("Browser errors: "+"; ".join(errors))

def smoke(browser, base):
    ctx,p,errors,_ = new_page(browser,base,cutscenes=True)
    p.evaluate("localStorage.setItem('waddleRushTrophies', JSON.stringify({glacier_silver:2}))")
    p.locator("#startGlacier").click()
    state(p,"intro")
    p.locator("#pauseBtn").click()
    state(p,"paused")
    p.locator("#quitRaceBtn").click()
    state(p,"menu")
    assert p.locator("#talk").is_hidden() and p.locator("#skipBtn").is_hidden()
    p.locator("#csChk").uncheck()
    p.locator("#startGlacier").click()
    state(p,"count")
    p.keyboard.press("Escape")
    state(p,"paused")
    t=p.evaluate("window.__game.countdown")
    p.wait_for_timeout(700)
    assert p.evaluate("window.__game.countdown")==t, "Countdown advanced during pause"
    p.locator("#resumeBtn").click()
    state(p,"count")
    state(p,"race")
    p.keyboard.down("Shift")
    p.wait_for_timeout(500)
    p.keyboard.press("KeyP")
    state(p,"paused")
    snapshot=p.evaluate("({s:__game.player.s,t:__game.raceTime})")
    p.wait_for_timeout(700)
    assert p.evaluate("({s:__game.player.s,t:__game.raceTime})")==snapshot, "Race advanced during pause"
    p.keyboard.up("Shift")
    p.keyboard.press("Escape")
    state(p,"race")
    p.locator("#pauseBtn").click()
    p.locator("#quitRaceBtn").click()
    state(p,"menu")
    assert p.evaluate("JSON.parse(localStorage.getItem('waddleRushTrophies')).glacier_silver")==2
    assert p.evaluate("__game.raceTime")==0
    assert p.locator("#pauseScreen").is_hidden() and p.locator("#replayUI").is_hidden()
    p.locator("#quickBtn").click()
    state(p,"count")
    p.locator("#pauseBtn").click()
    p.locator("#quitRaceBtn").click()
    state(p,"menu")
    p.locator("[data-arcade-exit]").click()
    p.wait_for_url(base+"/index.html#arcade")
    assert p.locator(".card").count()>=4
    check(errors)
    ctx.close()
    print("PASS: intro/count/race pause, resume, quit, restart, trophy persistence, arcade return",flush=True)

def drive(p, seconds):
    deadline=time.monotonic()+seconds
    p.keyboard.down("Shift")
    try:
        while time.monotonic()<deadline:
            if p.evaluate("__game.state")!="race": break
            info=p.evaluate("({u:__game.player.u,air:__game.player.air,mode:__game.player.mode})")
            # Legal player input only; guide the penguin toward the middle lane.
            key="ArrowLeft" if info["u"]>1.5 else "ArrowRight" if info["u"]<-1.5 else None
            if key: p.keyboard.down(key)
            if info["air"]: p.keyboard.press("w")
            elif info["mode"] in ("waddle","swim"): p.keyboard.press("Space")
            p.keyboard.press("b")
            p.keyboard.press("e")
            p.wait_for_timeout(300)
            if key: p.keyboard.up(key)
    finally:
        p.keyboard.up("Shift")
        p.keyboard.up("ArrowLeft")
        p.keyboard.up("ArrowRight")

def capture(browser,base,tmp):
    # Cutscene close-up is an actual rendered scene with the dialogue hidden
    # for the poster only. No synthetic penguins or scenery.
    ctx,p,errors,_=new_page(browser,base,cutscenes=True)
    p.locator("#startGlacier").click()
    state(p,"intro")
    p.wait_for_timeout(1300)
    p.screenshot(path=str(tmp/"hero.png"),style="#talk,#skipBtn,#pauseBtn{visibility:hidden!important}")
    check(errors)
    ctx.close()

    scenes=[("startGlacier","SLIDE. TUCK. RACE.",30),
            ("startCrystal","CRYSTAL CAVERNS",105),
            ("startFjord","FJORD CUP",45)]
    clips=[]
    for idx,(button,caption,dist) in enumerate(scenes):
        ctx,p,errors,origin=new_page(browser,base,recording=tmp)
        p.locator("#"+button).click()
        state(p,"race")
        deadline=time.monotonic()+75
        while p.evaluate("__game.player.s")<dist and time.monotonic()<deadline:
            if p.evaluate("__game.state")!="race": break
            drive(p,1.2)
        assert p.evaluate("__game.state")=="race" and p.evaluate("__game.player.s")>=dist, "Could not reach capture section"
        start=time.monotonic()-origin
        if idx==0:
            p.screenshot(path=str(tmp/"race.png"),style="#hud,#pauseBtn{visibility:hidden!important}")
        drive(p,6.4)
        end=time.monotonic()-origin
        assert end-start>=5, "Insufficient gameplay footage"
        check(errors)
        video=p.video
        ctx.close()
        raw=Path(video.path())
        clips.append((raw,max(0,start),5.7,caption))
        print("Captured",caption,flush=True)
    return clips

def poster(tmp):
    canvas=Image.new("RGB",(720,1280),"#14243b")
    hero=ImageOps.fit(Image.open(tmp/"hero.png").convert("RGB"),(720,575),centering=(.5,.50))
    race=ImageOps.fit(Image.open(tmp/"race.png").convert("RGB"),(720,470),centering=(.5,.62))
    canvas.paste(hero,(0,135))
    canvas.paste(race,(0,714))
    draw=ImageDraw.Draw(canvas)
    draw.rectangle((0,709,720,715),fill="#ff5a4e")
    f=ImageFont.truetype(FONT,68)
    draw.text((360,59),"WADDLE RUSH",font=f,anchor="mm",fill="#e9f6ff")
    draw.text((360,112),"PENGUIN RACING",font=ImageFont.truetype(FONT,24),anchor="mm",fill="#ffab91")
    draw.text((360,1217),"8 PENGUINS  •  3 CUPS  •  12 RACES",
              font=ImageFont.truetype(FONT,26),anchor="mm",fill="#e9f6ff")
    draw.text((360,1253),"OFFDAY ARCADE",font=ImageFont.truetype(FONT,20),
              anchor="mm",fill="#8bd9ff")
    canvas.save(MEDIA/"poster.webp",quality=92,method=6)

def trailer(tmp,clips):
    segments=[]
    opening=tmp/"opening.mp4"
    ffmpeg("-loop","1","-i",MEDIA/"poster.webp","-t","2.0","-vf","scale=720:1280,setsar=1,fps=30",
           "-an","-c:v","libx264","-pix_fmt","yuv420p","-crf","20",opening)
    segments.append(opening)
    for idx,(raw,start,dur,caption) in enumerate(clips):
        out=tmp/f"clip-{idx}.mp4"
        vf=("scale=630:1120:force_original_aspect_ratio=decrease,"
            "pad=720:1280:(ow-iw)/2:20:color=0x14243b,setsar=1,fps=30,"
            f"drawtext=fontfile={FONT}:text='{caption}':fontcolor=0xe9f6ff:fontsize=35:x=(w-tw)/2:y=1175")
        ffmpeg("-ss",start,"-i",raw,"-t",dur,"-vf",vf,"-an","-c:v","libx264","-pix_fmt","yuv420p","-crf","20",out)
        segments.append(out)
    concat=tmp/"segments.txt"
    concat.write_text("".join(f"file '{p.as_posix()}'\n" for p in segments))
    ffmpeg("-f","concat","-safe","0","-i",concat,"-c","copy","-movflags","+faststart",MEDIA/"trailer.mp4")
    duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration",
        "-of","default=noprint_wrappers=1:nokey=1",str(MEDIA/"trailer.mp4")],text=True))
    assert duration>=15, f"Trailer unexpectedly short: {duration}"
    metadata=GAME/"game.json"
    data=json.loads(metadata.read_text())
    data["trailers"]=[{"src":"media/trailer.mp4","title":"Eight Penguins. One Icy Rush.",
                       "orientation":"portrait","duration":round(duration)}]
    metadata.write_text(json.dumps(data,indent=2,ensure_ascii=False)+"\n")
    print(f"Trailer: {duration:.2f}s",flush=True)

def main():
    MEDIA.mkdir(exist_ok=True)
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(ROOT/"_site")))
    Thread(target=server.serve_forever,daemon=True).start()
    base=f"http://127.0.0.1:{server.server_port}"
    try:
        with TemporaryDirectory() as d, sync_playwright() as p:
            tmp=Path(d)
            browser=p.chromium.launch(args=["--use-gl=angle","--use-angle=swiftshader",
                "--enable-unsafe-swiftshader","--disable-dev-shm-usage"])
            smoke(browser,base)
            clips=capture(browser,base,tmp)
            browser.close()
            poster(tmp)
            trailer(tmp,clips)
            for name in ("hero.png","race.png"):
                (MEDIA/f"capture-{name}").write_bytes((tmp/name).read_bytes())
    finally:
        server.shutdown()
        server.server_close()

if __name__=="__main__":
    main()
