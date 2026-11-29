# Stickcraft

A companion site for FPV pilots: every trick broken down into **stick inputs** and **what the quad does in response**. Plug in your radio and follow along live. It sits next to your simulator and doesn't replace it.

## Run

```
npm install
npm run dev
```

## How it works

- **`src/sim/flight.ts`**: a small acro-mode quad model. Sticks command rotation rates, and throttle pushes along the body's up axis. Every 3D replay is produced by running the trick's stick inputs through this model, so the inputs and the flight path always match.
- **`src/sim/fly.ts`**: flies a trick. Most steps play back fixed stick positions; a step marked `pilot: { bank }` is flown by a small pilot controller that holds a level, coordinated turn (or straight flight at `bank: 0`) with constant corrections, and those corrections are recorded as the stick inputs you see.
- **`src/data/specs/`** + **`build.ts`**: most tricks are written as specs: the definition built from standard pieces (rotations, holds, pilot steps) with a few tunable knobs. **`scripts/autotune.ts`** searches the knobs until each trick passes every check (no ground hit, ends upright and level, never through an obstacle, really goes over and under where the definition says so) and saves the winners in `tuned.ts`.
- **`src/sim/checks.ts`**: the checks shared by the tuner and `npm run verify-tricks`.
- **`src/data/catalog.ts`**: the names still without a definition anywhere (video titles only); they get a breakdown once someone describes them.
- **`src/data/tricks.ts`**: the trick library. Each trick is a list of timed stick segments with captions, plus difficulty (1–10), tags, tips, mistakes and prerequisites.
- **`npm run verify-tricks`**: simulates every trick and flags any that crash or end inverted. Run it after editing or adding a trick.
- **`scripts/plot-trick.ts`**: draws a trick's path as text (`node --experimental-strip-types scripts/plot-trick.ts power-loop side`).
- **`scripts/test-pilot.ts`**: measures how far pilot-flown orbits and figure eights turn per step, for setting their durations.
- **`scripts/tune-turn.ts`**: searches stick inputs for a level turn of a given speed, angle and width.
- **`src/input/rc.ts`**: reads the radio through the browser Gamepad API, with a calibration wizard on the Controller page.
- **Practice mode** (`src/practice/scoring.ts`, `StickTrainer`): a stick trainer, not a sim. Two big gimbals show the target and a trail of where it goes next; your radio is a ring that lights up when you are on target. Each step is graded Perfect / Good / Miss, the results show your timing (ms early or late, found by lining your trace up with the target), and any step can be drilled on its own.

## Adding a trick

Add an entry to `TRICKS` in `src/data/tricks.ts`, run `npm run verify-tricks`, then adjust segment durations and stick values until the trick ends upright and airborne.
