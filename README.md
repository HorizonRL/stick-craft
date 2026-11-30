<div align="center">

<img src="public/logo.svg" width="96" alt="Stickcraft logo" />

# Stickcraft

### Every FPV trick. Stick by stick.

A companion trainer for FPV drone pilots: see exactly what your thumbs do for **155 tricks**,<br>
watch the quad fly them, and drill the inputs on your own radio.

[**Open the app**](https://horizonrl.github.io/stick-craft/) · [**Read the docs**](https://horizonrl.github.io/stick-craft/docs/) · [**Trick reference**](https://horizonrl.github.io/stick-craft/docs/tricks/)

[![Deploy](https://github.com/HorizonRL/stick-craft/actions/workflows/pages.yml/badge.svg)](https://github.com/HorizonRL/stick-craft/actions/workflows/pages.yml)
[![CI](https://github.com/HorizonRL/stick-craft/actions/workflows/ci.yml/badge.svg)](https://github.com/HorizonRL/stick-craft/actions/workflows/ci.yml)
![Tricks](https://img.shields.io/badge/tricks-155-ff7a1a)
![License](https://img.shields.io/badge/license-All%20rights%20reserved-lightgrey)

<br>

<img src="docs/public/screens/fpv.jpg" alt="Flying a Power Loop in Stickcraft's FPV view" width="900" />

</div>

---

## Why

Simulators teach you to fly. They don't show you **what your thumbs are supposed to be doing** at each moment of a trick. Stickcraft breaks every trick into steps, shows the exact stick positions for each one, and grades you as you follow along on your real radio. Learn the inputs here, then take them to the sim and the field.

> Stickcraft is a companion to your simulator, not a replacement for it.

## Features

| | |
|---|---|
| 🎮 **Plug in your radio** | DJI FPV Remote Controller 2/3, EdgeTX/OpenTX radios, TBS Tango and anything else that shows up as a USB joystick. A short wizard calibrates it, with no drivers or installs. |
| 🕹️ **The sticks come first** | Big gimbals show the target input with a trail of what's next. Your live sticks light up when they match. |
| 🛩️ **Five views** | Side and top diagrams, a 3D chase camera, and a fisheye FPV view with a goggle-style OSD. |
| 🎯 **Graded practice** | Every step scored Perfect / Good / Miss, your timing in milliseconds, and single-step drills. |
| 📚 **155 tricks** | Fundamentals to expert, tagged cinematic, race, freestyle, proximity and flow, each credited to its source. |
| ✅ **Real physics** | Every trick is flown by an acro flight model and verified to end upright, airborne and clear of obstacles. |

<table>
  <tr>
    <td width="50%"><img src="docs/public/screens/sticks.jpg" alt="Sticks view" /><br><sub><b>Sticks</b>: the exact input for every step</sub></td>
    <td width="50%"><img src="docs/public/screens/chase.jpg" alt="3D chase view" /><br><sub><b>3D</b>: chase camera through the scene</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/public/screens/side.jpg" alt="Side diagram" /><br><sub><b>Side</b>: the whole path with obstacles</sub></td>
    <td width="50%"><img src="docs/public/screens/library.jpg" alt="Trick library" /><br><sub><b>Library</b>: 155 tricks in five tiers</sub></td>
  </tr>
</table>

## Quick start

**Use it:** open [horizonrl.github.io/stick-craft](https://horizonrl.github.io/stick-craft/) in Chrome or Edge, pick a trick, and press play. To connect a radio, plug it in over USB, open **Radio**, move a stick and press **Calibrate**. The [Getting started guide](https://horizonrl.github.io/stick-craft/docs/guide/getting-started.html) walks through it.

**Run it locally** (Node.js 22+):

```bash
npm install
npm run dev          # app at localhost:5173
npm run docs:dev     # docs site
npm run check        # type-check, verify all tricks, build app and docs
```

## How it works

```
trick (timed stick segments) ──► fly() ──► acro flight model @ 240 Hz ──► samples
                                                                            │
          ┌──────────────┬──────────────┬───────────────┬──────────────────┤
       Sticks         Side/Top          3D             FPV            Practice scoring
```

- **Nothing is keyframed.** Each trick is a list of stick inputs flown through an acro model (rates, thrust, drag, gravity), so what you see is what those inputs really do.
- **Pilot steps** such as orbits and coordinated turns are flown by a small controller, and the corrections it makes are recorded as the inputs you're shown.
- **Specs and autotune:** most tricks are written from their definition with a few tunable numbers; a search fits them to the physics and every trick must pass the checks.

More in the docs: [Architecture](https://horizonrl.github.io/stick-craft/docs/reference/architecture.html) · [Flight model](https://horizonrl.github.io/stick-craft/docs/reference/flight-model.html) · [Authoring tricks](https://horizonrl.github.io/stick-craft/docs/reference/authoring.html) · [Development](https://horizonrl.github.io/stick-craft/docs/reference/development.html)

## Tech

React 18 · TypeScript · Vite · three.js / react-three-fiber · Gamepad API · VitePress · GitHub Pages

## Privacy

No accounts, no analytics, no backend. Your radio is read locally by the browser; progress and calibration live in your browser's local storage.

## Credits

Trick definitions come from the FPV community. Each trick page credits and links its source, including Prowhooper, Rotor Riot, iFlight, the community trick index, GetFPV, Drone U, FPV Tricks DB, FPV Compass and MultiGP.

## License

Copyright © 2026 HorizonRL. **All rights reserved.** The source is public to read, but no license is granted to copy, modify or redistribute it. See [LICENSE](LICENSE). For permission, [open an issue](https://github.com/HorizonRL/stick-craft/issues).

<div align="center"><sub>Fly responsibly and follow your local drone laws.</sub></div>
