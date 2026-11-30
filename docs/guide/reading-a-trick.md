# Reading a trick

Every trick is a short sequence of **steps**. Each step has a name ("Pull back + throttle"), one line on what to do, and exact stick positions. The player shows the same steps five ways.

## The views

### Sticks

![Sticks view](/screens/sticks.jpg)

Two big gimbals for the left and right stick. The orange dot is where the stick should be right now; the fading trail shows where it goes over the next 0.7 s, so you can see a move coming. Throttle is also shown as a percentage between the gimbals, and a small flight diagram in the corner shows where the quad is.

When your radio is connected, your own sticks appear as a ring that lights up when you're on target.

### Side and Top

![Side view](/screens/side.jpg)

A 2D diagram of the whole path seen from the side or from above, with the obstacles (gates, poles, walls, buildings). The quad is drawn at its real attitude, with an arrow for thrust and a callout for the current input. Loops, flips and dives read best from the side; orbits, turns and figure eights from the top.

### 3D

![3D chase view](/screens/chase.jpg)

A chase camera following the quad through the scene, with the flown path drawn behind it.

### FPV

![FPV view](/screens/fpv.jpg)

What you'd see in your goggles: a wide fisheye camera tilted up 28°, with a goggle-style OSD (flight timer, battery, crosshair, altitude, speed, throttle). Use it to learn what the trick *looks* like from the cockpit, which is how you'll judge it when flying for real.

## The dock

- **Play / pause**, and a segmented timeline with one block per step. Click a block to jump to that step.
- **Speed:** 0.25×, 0.5× or 1×. Start slow.
- **Practice** starts a graded run (see [Practice mode](./practice)).
- The mini gimbals show the current target sticks in every view.

## Below the player

**Tips**, **Watch out** (common mistakes), **Progression** (tricks to learn first, linked), the **source** the definition came from, and a graph of all four channels over time.

## Keyboard

| Key | Action |
|-----|--------|
| <kbd>Space</kbd> | Play / pause |
| <kbd>←</kbd> / <kbd>→</kbd> | Previous / next step |

::: tip How the animation is made
Nothing is keyframed. Each trick is a list of stick inputs flown through an acro flight model, so what you see is what those inputs really do. See [Flight model](../reference/flight-model).
:::
