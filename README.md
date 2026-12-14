# Offday Arcade
### by Digital Daimyo

**Days off. Worlds on.**

An evolving collection of browser games and interactive experiments created during days off, through human imagination and collaboration with language models.

## Development

Requires Python 3.10+; no third-party packages.

```sh
python tools/build.py
python -m http.server 8000 --directory _site
```

Open http://localhost:8000. The output directory is generated and ignored by Git.

## Add a game

Copy `templates/game.json` to `games/<slug>/game.json`, supply a self-contained `index.html`, and add optional assets under `media/`. Slugs are lowercase hyphenated words. The builder creates the catalog and individual detail pages automatically.

Optional metadata: poster, logo, tagline, accent, tags, trailers (list of objects with src, title, orientation, duration). Media may be a relative game-folder path or an HTTPS URL. Missing optional local media is omitted until supplied. Keep each app's storage keys uniquely prefixed; avoid clearing all local storage or registering a root-scope service worker. CDN-dependent games require internet access.

Use Settings → Pages → Source: GitHub Actions. Pushes to main validate and publish; pull requests validate without deploying. No generated site files should be committed.

The initial two games are preserved verbatim; their promotional videos and poster frames can be added at the paths specified in their metadata. No third-party license for game code is implied by this public repository.
