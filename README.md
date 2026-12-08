# Ember & Anvil

A cozy medieval blacksmith idle game. Strike the piece through heat, hammer, quench, and hone. Hire forge hands until the smithy works on its own, and fill villagers' commissions from the rack.

Play the game: https://ember-anvil.apps.grok.bot

Progress stays in this browser. Dawn, midday, and dusk follow the clock on your device.

## Releases

Latest: **v0.2.0-beta.3** — [Player smith and hired hands](releases/v0.2.0-beta.3.md) · [Play the game](https://ember-anvil.apps.grok.bot)

Newest first. Adding a release with `node scripts/bump-release.mjs "Title" "Summary"` bumps the beta number, writes the notes file, and refreshes this list.

| Version | Date | Summary |
| --- | --- | --- |
| [v0.2.0-beta.3](releases/v0.2.0-beta.3.md) | 2026-12-08 | Player smith and hired hands |
| [v0.2.0-beta.2](releases/v0.2.0-beta.2.md) | 2026-12-08 | Hammer and piece travel fixes |
| [v0.2.0-beta.1](releases/v0.2.0-beta.1.md) | 2026-12-08 | Smithy graphics overhaul |


## Updates

Newest first. Each note is also saved on its own so older ones stay put.

### December 8, 2026 — Player smith and hired hands

Your blacksmith walks between stations, and hired hands appear at the forge, anvil, barrel, whetstone, and shop front. Ship note: [v0.2.0-beta.3](releases/v0.2.0-beta.3.md).

Full note: [updates/2026-12-08-crew-characters.md](updates/2026-12-08-crew-characters.md)

### December 8, 2026 — Graphics overhaul

Villagers walk up to the shop, the workpiece moves between forge stations, and the hammer hits with more weight. Ship note: [v0.2.0-beta.1](releases/v0.2.0-beta.1.md).

Full note: [updates/2026-12-08-graphics-overhaul.md](updates/2026-12-08-graphics-overhaul.md)

### December 8, 2026 — First forge

The smithy is playable. Tap a commission through Heat, Hammer, Quench, and Hone, sell it for coin, and hire the bellows hand, striker, quench tender, finisher, and shop apprentice. Neighbors bring orders, the yard follows the time of day, and the forge keeps working for up to eight hours while you are away. Sound is synthesized in the browser.

Full note: [updates/2026-12-08-first-forge.md](updates/2026-12-08-first-forge.md)

## Run it locally

```bash
npm install
npm run dev
```

Then open the address Vite prints. On a phone, add the page to your home screen from the browser menu.

```bash
npm test
npm run build
```

## Ship a beta release

```bash
npm run release:bump -- "Title" "Summary of what changed"
git add -A && git commit -m "Release vX.Y.Z-beta.N"
git push github HEAD:main
gh release create vX.Y.Z-beta.N --title "vX.Y.Z-beta.N — Title" --notes-file releases/vX.Y.Z-beta.N.md --prerelease
```

The bump script increments the beta number, updates `package.json`, `releases/manifest.json`, and the Releases table above.
