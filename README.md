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

## Arcade integration contract

- Keep each game under `games/<slug>/` with its own metadata and local runtime files. Do not link out to a separate game deployment.
- Place an accessible, same-tab **Back to Arcade** link on the main menu. For a root-level game entry, use `<a data-arcade-exit href="../../index.html#arcade">Back to Arcade</a>` (adjust the relative path for deeper entry files). The builder checks for this source marker; visual and runtime checks are still required. Preserve in-game quit-to-menu behavior.
- Prefer single-player modes and game-specific local records. Keep existing namespaced save keys to preserve compatible progress on the same origin. Do not clear unrelated storage, add authentication, or require a game backend. GitHub Pages cannot accept writes to a shared score file; a future public leaderboard would require a separate write service.
- Keep external dependencies limited to intentional runtime libraries and assets. The current games use CDN-hosted Three.js and Google Fonts, so initial loads need internet access.
- Before publishing, test game launch, main-menu exit, pause/quit-to-menu, save persistence, and narrow mobile layouts. Optional media may be added later.

## Integrated games

- **Baja Grand Prix:** local career progress, personal best times and ghost recordings (`bajaGP_v1`, `bajaGP_ghost_*`).
- **Carrier Strike:** single-player campaign and skirmish; local campaign stars and preferences (`cs-camp`, `cs-opt`).
- **DiceDrop:** imported from [DiceDrop](https://github.com/digitaldaimyo/DiceDrop/tree/8ef2bf83c6c54a2af26c06f6609e9998ed6000bc), with campaign progress, personal level scores, Endless Climb and deterministic local Daily Challenge (`dicedrop.v1`). Only the runtime is imported, not its standalone deployment workflow or roadmap. The standalone repository remains unchanged.

- **Waddle Rush:** three single-player cups, quick races, AI rivals, replays, and local trophy records (`waddleRushTrophies`) plus game-specific preferences. Pause or leave mid-race via the HUD or Esc/P; quitting abandons the active run but preserves completed trophies.

- **Meadow Bee:** ten playable creatures, a shared valley, journal goals and local progress (`meadowbee.v1`, `meadowbee.prefs`). Escape opens the journal; Save & main menu persists progress before returning to the title, where Back to Arcade is available. Runtime files and media are stored within the game folder.

No third-party license for game code is implied by this public repository.
