"""Validate game metadata and generate the static arcade."""
from pathlib import Path
from html import escape
import json
import os
import re
import shutil
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "_site"
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
HEX = re.compile(r"#[0-9a-fA-F]{6}")
MEDIA_ALIASES = {}


def e(value):
    return escape(str(value), quote=True)


def local_file(folder, path):
    if not isinstance(path, str) or not path or "\\" in path:
        raise ValueError(f"{folder.name}: invalid relative path")
    relative = Path(path)
    if relative.is_absolute() or any(p == ".." for p in relative.parts):
        raise ValueError(f"{folder.name}: path escapes game folder")
    if not (folder / relative).resolve().is_relative_to(folder.resolve()):
        raise ValueError(f"{folder.name}: path escapes game folder")
    return folder / relative


def media_url(folder, value):
    if not value:
        return None
    if isinstance(value, str) and value.startswith("https://"):
        if not urlsplit(value).netloc:
            raise ValueError(f"{folder.name}: invalid media URL")
        return value
    path = local_file(folder, value)
    if not path.is_file():
        print(f"Optional media pending: {folder.name}/{value}")
        return None
    # Some image uploads are renamed rather than transcoded. Publish a correctly typed URL.
    published = f"games/{folder.name}/{value}"
    if path.suffix.lower() == ".webp":
        with path.open("rb") as handle:
            signature = handle.read(12)
        if signature.startswith(bytes.fromhex("89504e470d0a1a0a")):
            corrected = str(Path(published).with_suffix(".png"))
            if (ROOT / corrected).exists():
                raise ValueError(f"Media alias conflicts with {corrected}")
            MEDIA_ALIASES[published] = corrected
            published = corrected
    return published


def load_games():
    games = []
    for folder in sorted((ROOT / "games").iterdir()) if (ROOT / "games").exists() else []:
        if not folder.is_dir():
            continue
        if not SLUG.fullmatch(folder.name):
            raise ValueError(f"Invalid game slug: {folder.name}")
        data = json.loads((folder / "game.json").read_text(encoding="utf-8"))
        for field in ("title", "genre", "description", "status", "entry"):
            if not isinstance(data.get(field), str) or not data[field].strip():
                raise ValueError(f"{folder.name}: missing {field}")
        entry = local_file(folder, data["entry"])
        if not entry.is_file():
            raise ValueError(f"{folder.name}: missing entry")
        # Require a same-tab arcade exit, including for dynamically rendered menus.
        return_path = Path(os.path.relpath(ROOT / "index.html", entry.parent)).as_posix() + "#arcade"
        exit_marker = f'data-arcade-exit href="{return_path}"'
        if exit_marker not in entry.read_text(encoding="utf-8"):
            raise ValueError(f"{folder.name}: missing arcade exit ({exit_marker})")
        accent = data.get("accent", "#ffbe60")
        if not isinstance(accent, str) or not HEX.fullmatch(accent):
            raise ValueError(f"{folder.name}: invalid accent")
        tags = data.get("tags", [])
        if not isinstance(tags, list) or any(not isinstance(t, str) for t in tags):
            raise ValueError(f"{folder.name}: tags must be strings")
        trailers = []
        for trailer in data.get("trailers", []):
            src = media_url(folder, trailer["src"])
            if src:
                trailers.append(dict(trailer, src=src))
        games.append(dict(data, slug=folder.name, accent=accent, tags=tags,
                          play=f"games/{folder.name}/{data['entry']}",
                          detail=f"game/{folder.name}.html",
                          poster=media_url(folder, data.get("poster")),
                          logo=media_url(folder, data.get("logo")), trailers=trailers))
    return games


def page(title, content, prefix=""):
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#101115"><meta name="description" content="A collection of playable browser experiments by Digital Daimyo."><title>{e(title)} | Offday Arcade</title><link rel="stylesheet" href="{prefix}assets/arcade.css"></head>
<body><header><div class="wrap"><a class="brand" href="{prefix}index.html"><span class="brand-mark" aria-hidden="true">O<span>↗</span></span><span>OFFDAY<span class="brand-accent"> ARCADE</span><small>by Digital Daimyo</small></span></a>
<nav class="nav"><a href="{prefix}index.html#arcade">Arcade</a><a href="{prefix}index.html#about">About</a></nav></div></header>
<main>{content}</main><footer><div class="wrap">Offday Arcade · Human imagination, AI collaboration. · <a href="https://github.com/digitaldaimyo/OffDay-Arcade">GitHub</a></div></footer>
<script src="{prefix}assets/arcade.js" defer></script></body></html>"""


def url(value, prefix=""):
    return e(value if value.startswith("https://") else prefix + value)


def art(game, prefix=""):
    image = f'<img src="{url(game["poster"], prefix)}" alt="" loading="lazy">' if game["poster"] else f'<span class="mark">{e(game["title"])}</span>'
    return f'<div class="art" style="--game-accent:{e(game["accent"])}">{image}</div>'


def tags(game):
    return '<div class="tags">' + ''.join(f'<span>{e(tag)}</span>' for tag in game["tags"]) + '</div>'


def card(game):
    searchable = " ".join([game["title"], game["genre"], game["description"], *game["tags"]]).lower()
    trailer = game["trailers"][0] if game["trailers"] else None
    preview = (f'<button class="preview" type="button" data-video="{url(trailer["src"])}" '
               f'data-title="{e(game["title"])} · {e(trailer.get("title", "Trailer"))}" '
               f'aria-label="Watch trailer for {e(game["title"])}">▶ <span>Trailer</span></button>') if trailer else ""
    return f"""<article class="card" style="--game-accent:{e(game['accent'])}" data-genre="{e(game['genre'])}" data-search="{e(searchable)}">
<div class="cover"><a href="{e(game['detail'])}" aria-label="About {e(game['title'])}">{art(game)}</a>{preview}</div>
<div class="card-body"><div class="meta">{e(game['genre'])} / {e(game['status'])}</div><h3>{e(game['title'])}</h3>
<p>{e(game.get('tagline') or game['description'])}</p>{tags(game)}
<div class="actions"><a class="btn primary play" href="{e(game['play'])}">▶ Play now</a><a class="btn secondary" href="{e(game['detail'])}">Details</a></div></div></article>"""


def home(games):
    options = "".join(f'<option value="{e(g)}">{e(g)}</option>' for g in sorted({g["genre"] for g in games}))
    cards = "".join(card(g) for g in games)
    random = '<button class="btn" id="random">Surprise me</button>' if games else ""
    return page("Days off. Worlds on.", f"""<div class="hero"><div class="wrap hero-inner"><div class="hero-copy">
<div class="eyebrow"><span class="signal"></span> An ongoing creative challenge</div><h1>Days off.<br><em>Worlds on.</em></h1>
<p class="lede">An independent collection of playable experiments, built during days off with human imagination and language models. No installation. Just choose a world and play.</p>
<div class="actions"><a class="btn primary" href="#arcade">Explore the arcade ↓</a>{random}</div></div><div class="hero-stamp" aria-hidden="true"><span>OFF / DAY</span><b>PLAY<br>CREATE<br>REPEAT.</b><small>INDEPENDENT BROWSER GAMES</small></div></div></div>
<div class="wrap"><section id="arcade"><div class="section-head"><div><div class="eyebrow">Choose your next world</div><h2>The arcade</h2></div><span id="result-count" aria-live="polite">{len(games)} games</span></div>
<div class="filters"><label>Search<input id="search" type="search" placeholder="Title, genre, mechanic…"></label><label>Genre<select id="genre"><option value="">All genres</option>{options}</select></label></div>
<div class="grid">{cards}</div><p class="empty" id="no-results" hidden>No games match these filters.</p>{'<p class="empty">Our first worlds are in development.</p>' if not games else ''}
</section><section id="about"><div class="eyebrow">The experiment</div><h2>A little time. A new world.</h2><p class="lede">Offday Arcade is a growing record of what happens when curiosity, a day off and AI-assisted development meet. Some projects are polished, others are prototypes. All are part of the experiment.</p></section></div><dialog id="trailer-dialog" aria-labelledby="trailer-title"><div class="dialog-head"><h2 id="trailer-title">Trailer</h2><button class="btn" id="close-trailer" aria-label="Close trailer">✕</button></div><video id="trailer-player" controls playsinline preload="none"></video><p id="trailer-error" hidden>Unable to play this trailer.</p></dialog>""")


def detail(game):
    prefix = "../"
    videos = "".join(f'<figure><video controls preload="none" playsinline src="{url(t["src"], prefix)}"></video><figcaption>{e(t.get("title", "Trailer"))} · {e(t.get("duration", ""))} seconds</figcaption></figure>' for t in game["trailers"])
    logo = f'<img class="logo" src="{url(game["logo"], prefix)}" alt="{e(game["title"])} logo">' if game["logo"] else ""
    return page(game["title"], f"""<div class="wrap detail" style="--game-accent:{e(game['accent'])}">
<div class="detail-copy"><a class="back" href="../index.html#arcade">← All games</a><div class="meta" style="margin-top:20px">{e(game['genre'])} / {e(game['status'])}</div>{logo}<h1>{e(game['title'])}</h1><p>{e(game.get('tagline', ''))}</p><p>{e(game['description'])}</p>{tags(game)}
<div class="actions"><a class="btn primary" href="{url(game['play'], prefix)}">▶ Launch game</a></div><p class="launch-note">Runs in your browser · No installation</p><div class="detail-cover">{art(game,prefix)}</div></div>
<div class="media">{("<h2>Watch the trailer</h2>" + videos) if videos else ""}</div></div>""", prefix)


def main():
    games = load_games()
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    for name in ("assets", "games"):
        if (ROOT / name).exists():
            shutil.copytree(ROOT / name, OUT / name)
    for source, target in MEDIA_ALIASES.items():
        (OUT / source).rename(OUT / target)
    (OUT / "game").mkdir()
    (OUT / "index.html").write_text(home(games), encoding="utf-8")
    for game in games:
        (OUT / game["detail"]).write_text(detail(game), encoding="utf-8")
    (OUT / "catalog.json").write_text(json.dumps(games, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (OUT / ".nojekyll").touch()
    print(f"Built {len(games)} games into {OUT}")


if __name__ == "__main__":
    main()
