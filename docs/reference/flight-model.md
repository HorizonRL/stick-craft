# Flight model

Every animation in Stickcraft is produced by flying the trick's stick inputs through a small acro-mode quad model (`src/sim/flight.ts`). Nothing is keyframed, so the path you see is what those inputs really do.

## Frame and sticks

- World axes: **+Y up**, **forward is −Z**, **right is +X**.
- Sticks are −1…1 (throttle 0…1). Positive pitch is nose **down** (stick forward), positive roll is **right**, positive yaw is **right**.

## Rates

Sticks command body rotation rates, like Betaflight in acro mode. Stickcraft uses a typical freestyle curve, about 200°/s around centre stick rising to 670°/s at full stick:

```
rate(x) = x · (200 + 470 · x²)   deg/s
```

A full-stick rotation of `d` degrees therefore takes `d / 670` seconds; a flip is about 0.54 s.

## Thrust, gravity and drag

- **Thrust-to-weight 4:1**, so hover throttle is 25%. Thrust acts along the quad's up axis.
- **Gravity** 9.81 m/s².
- **Drag** has a linear and a quadratic part, which gives a realistic top speed and lets the quad carry momentum through flips.
- **Ground:** below 5 cm the quad is held at ground level and slides to a stop with friction.

The model steps at **240 Hz**.

## Pilot steps

Some steps can't be written as fixed stick positions: a level orbit, a coordinated turn, a figure eight. These are marked as *pilot* steps with a target bank angle (plus optional climb, throttle or yaw rate). A small controller flies them:

- feed-forward of the turn rate into roll, pitch and yaw
- bank-angle hold
- nose-attitude hold for the cruise angle
- slip correction (yaw into the turn)
- a height controller on throttle

Its stick outputs are smoothed and recorded, so the inputs shown on the page are the corrections a real pilot would make. It holds up well to about 55° of bank.

## Checks

`src/sim/checks.ts` decides whether a trick is valid. Every trick in the library must:

- never hit the ground unintentionally (except takeoffs and landings)
- end upright and roughly level
- stay above 0.8 m and not climb away
- never pass through an obstacle
- meet its goal where it has one: really go **over and back under** a bar, pass **under** a bar, or **return** to where it started

`npm run verify-tricks` runs these checks on all 155 tricks.
