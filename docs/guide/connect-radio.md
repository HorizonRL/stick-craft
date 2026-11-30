# Connect your radio

Most FPV radios show up as a **USB joystick** when you plug them into a computer, the same way your simulator sees them. Stickcraft reads that joystick in the browser, so there is no driver or app to install.

![The Radio page](/screens/radio.jpg)

## What works

- **DJI FPV Remote Controller 2 and 3**, and other DJI radios that work with simulators
- **EdgeTX / OpenTX radios** (Radiomaster, Jumper, FrSky, BetaFPV and others) in USB joystick mode
- **TBS Tango 2 / Mambo** and any other radio that appears as a USB game controller
- **Browsers:** Chrome and Edge on Windows, macOS, Linux and ChromeOS. Firefox works on most systems; Safari's controller support is limited.

## Steps

1. **Plug in** the radio with a USB **data** cable (some cables only carry power).
2. **Choose joystick mode** if the radio asks. On EdgeTX pick *USB Joystick (HID)*.
3. Open the **Radio** page and **move a stick**. Browsers only reveal a controller after it sends input; the badge at the top right turns green.
4. Press **Calibrate** and follow the wizard. For each channel (throttle, yaw, pitch, roll) it asks you to:
   - move the stick through its full travel a few times, so it finds which axis it is and its range, then
   - hold it at one end (throttle up, yaw right, pitch forward, roll right), so it knows which way is positive.
5. Check that the **Live sticks** gimbals follow your thumbs. The calibration is saved in this browser.

::: info Privacy
The radio is read locally by your browser. Nothing about your radio, your sticks or your progress leaves your computer.
:::

## Troubleshooting

| Problem | Fix |
|---------|-----|
| "Not detected" | Move a stick. Then try another USB port or cable, and make sure the radio is in joystick mode. |
| A stick moves the wrong gimbal | Run **Calibrate** again and move only the stick it asks for. |
| A stick is reversed | Recalibrate, holding the stick at the end the wizard asks for. |
| Gimbal doesn't reach the edge | Recalibrate and push the stick fully to its ends during the "move" step. |
| Works in the sim, not here | Close the simulator, since some apps lock the controller, and use Chrome or Edge. |
| Several controllers connected | The Raw axes card shows each one; unplug the ones you don't need. |
