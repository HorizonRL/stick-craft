# Development

## Requirements

- Node.js 22 or newer (the scripts run TypeScript directly with `--experimental-strip-types`)
- npm

## Commands

| Command | What it does |
|---------|--------------|
| `npm install` | Install dependencies |
| `npm run dev` | Start the app at `localhost:5173` |
| `npm run build` | Type-check and build the app into `dist/` |
| `npm run preview` | Serve the built app |
| `npm run verify-tricks` | Fly every trick and run all the checks (exits 1 on failure) |
| `npm run docs:tricks` | Regenerate the trick reference pages from the library |
| `npm run docs:dev` | Start this docs site locally |
| `npm run docs:build` | Build the docs into `dist/docs/` |
| `npm run check` | Everything CI runs: type-check, verify tricks, build app and docs |

## Scripts

- `scripts/verify-tricks.ts`: the checks, for all tricks or the ids you pass
- `scripts/autotune.ts`: searches spec knobs and writes `src/data/tuned.ts`
- `scripts/plot-trick.ts`: draws a trick's path as text in the terminal
- `scripts/gen-trick-docs.ts`: generates `docs/tricks/`
- `scripts/test-pilot.ts`, `scripts/tune-turn.ts`: tuning tools for pilot-flown turns

## CI and deployment

- **Pull requests and pushes** run the `CI` workflow: type-check, verify all tricks, build the app and the docs.
- **Pushes to `main`** run the `Deploy to GitHub Pages` workflow, which builds both and publishes them to https://horizonrl.github.io/stick-craft/ (app) and `/stick-craft/docs/` (docs).

## License

All rights reserved. See [LICENSE](https://github.com/HorizonRL/stick-craft/blob/main/LICENSE). Contributions are welcome through issues; code changes need the owner's permission first.
