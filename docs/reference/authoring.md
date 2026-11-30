# Authoring tricks

There are two ways to write a trick: by hand, or as a **spec** with tunable knobs that the autotuner fits to the physics.

## Segments

A trick is a list of segments. Each segment holds the sticks for `d` seconds:

```ts
{ d: 0.6, thr: 1, pitch: -0.6, title: 'Pull back + throttle', label: 'Right stick back, throttle up' }
```

| Field | Meaning |
|-------|---------|
| `d` | duration in seconds |
| `thr` | throttle 0…1 (0.25 is hover) |
| `pitch`, `roll`, `yaw` | −1…1; + is forward / right / right |
| `ramp` | time to blend from the previous segment (default 0.07 s) |
| `pilot` | fly this step with the controller: `{ bank, climb?, throttle?, rate? }` |
| `title`, `label` | the step name and one-line instruction shown to the user |

## Building blocks

`src/data/build.ts` provides helpers so specs read like the trick's definition:

```ts
rot('pitch', 180, 0.1, ['Half flip', 'FULL pitch forward 180°'])   // full-stick rotation of N degrees
hold(0.4, 0.85, ['Pop up', 'Punch for height'])                      // hold the sticks for N seconds
hold(0.5, 0.3, ['Push', 'Pitch forward'], { pitch: 0.8 })            // with deflection
```

## Specs and the autotuner

A spec is a trick whose numbers aren't known yet. It declares candidate values for up to five **knobs** (start altitude, start speed and three free values `a`, `b`, `c`) and a `build(knobs)` function:

```ts
{
  id: 'dolphin-dive', name: 'Dolphin Dive', difficulty: 5, tags: ['freestyle'], scene: 'open',
  knobs: { alt: [3, 5], speed: [4, 6], a: [0.3, 0.4, 0.5, 0.6] },
  build: (k) => ({
    start: { altitude: k.alt, speed: k.speed },
    segments: [hold(0.4, 0.27, ['Cruise', 'Flying forward']), hold(k.a, 0.85, ['Climb', 'Punch up']), /* … */],
  }),
  tips: [...], mistakes: [...], prerequisites: ['stall', 'front-flip'],
}
```

`scripts/autotune.ts` searches the knob grid, flies every combination, and keeps the first that passes every [check](./flight-model#checks). Winners are written to `src/data/tuned.ts`, which `specToTrick()` applies. Goals add trick-specific checks: `overUnder`, `under` or `returns`.

## Scenes

The `scene` field places obstacles relative to the flown path, so they always line up with the trick: `gate`, `gap`, `gap-wide`, `tower`, `pillar`, `tree`, `building`, `wall-side`, `wall-ahead`, `ceiling`, `perch`, `loop-bar`, `pole`, `pole-center`, `gates-at` and `hurdle-gate`. `gateAt` sets when (in seconds) the quad passes the obstacle.

## Workflow

1. Write the trick or spec in `src/data/tricks.ts` or `src/data/specs/`.
2. For specs, run the autotuner for it.
3. Run `npm run verify-tricks -- <id>` until it passes.
4. Look at it with `node --experimental-strip-types scripts/plot-trick.ts <id> side`, then in the app.
5. Run `npm run docs:tricks` to regenerate the trick reference.
