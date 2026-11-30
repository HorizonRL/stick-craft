# Architecture

Stickcraft is a static single-page app: React 18, TypeScript, Vite, and three.js through react-three-fiber. There is no backend. Everything runs in the browser, including the flight simulation.

```
src/
├── sim/           flight model, trick timelines, pilot controller, scene layout, checks
├── data/          the trick library: hand-written tricks, specs, tuned knobs, sources
├── practice/      gimbal geometry and practice scoring
├── input/         radio input (Gamepad API) and calibration
├── state/         settings and learned tricks (local storage)
├── components/    3D scene, FPV lens and OSD, 2D diagram, stick trainer, graphs
└── pages/         Library, Trick page, Radio (controller) page
scripts/           verify, autotune, plotting and docs generation (Node, no build step)
docs/              this site (VitePress)
```

## Data flow

1. **A trick** (`src/data/tricks.ts`) is a start condition plus a list of timed **segments**: stick positions with ramps, a step title and a one-line label.
2. **`fly()`** (`src/sim/fly.ts`) turns the segments into a stick timeline and flies it through the **flight model** at 240 Hz, producing position, velocity and attitude samples. Segments marked as *pilot* steps are flown by a controller, and the sticks it used are recorded back into the timeline.
3. **`sceneLayout()`** places obstacles (gates, poles, walls, buildings, a bar for over-and-under tricks) relative to the flown path.
4. **The trick page** plays the samples back in time. Every view reads the same samples:
   - `LiveTrainer` / `StickTrainer`: target gimbals and your live radio
   - `Schematic`: SVG side and top diagrams
   - `DroneScene`: the 3D chase and FPV views, with `world.tsx` (sky, ridge, scenery, fisheye lens) and `FpvOsd`
   - `ChannelGraph`: the four channels over time
5. **Practice** records your radio's sticks during a run and scores them against the timeline (`src/practice/scoring.ts`).

## Routing and hosting

The app uses a hash router (`#/trick/power-loop`) and a relative asset base, so it runs from any path, including GitHub Pages under `/stick-craft/`. The docs are built separately by VitePress into `/stick-craft/docs/`. A GitHub Actions workflow builds and deploys both on every push to `main`.

## Storage

Only `localStorage`, under `stickcraft.*` keys: settings (stick mode, learned tricks) and the radio calibration. Nothing is sent anywhere.
