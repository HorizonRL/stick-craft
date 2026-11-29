import { useEffect, useRef, useState } from 'react';
import {
  CHANNELS,
  getCalibration,
  getRC,
  resetCalibration,
  saveCalibration,
  useRC,
  type Calibration,
  type Channel,
} from '../input/rc.ts';
import { Gimbals } from '../components/Gimbals.tsx';
import { useSettings } from '../state/settings.ts';

const MOVE_TEXT: Record<Channel, string> = {
  throttle: 'Move the THROTTLE stick all the way up and down a few times',
  yaw: 'Move the YAW stick all the way left and right a few times',
  pitch: 'Move the PITCH stick all the way forward and back a few times',
  roll: 'Move the ROLL stick all the way left and right a few times',
};
const HOLD_TEXT: Record<Channel, string> = {
  throttle: 'Hold THROTTLE fully UP, then press Next',
  yaw: 'Hold YAW fully RIGHT, then press Next',
  pitch: 'Hold PITCH fully FORWARD (up), then press Next',
  roll: 'Hold ROLL fully RIGHT, then press Next',
};

type WizardStep = { ch: Channel; kind: 'move' | 'hold' };
const STEPS: WizardStep[] = CHANNELS.flatMap((ch) => [
  { ch, kind: 'move' as const },
  { ch, kind: 'hold' as const },
]);

function Wizard({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const [error, setError] = useState('');
  const ranges = useRef<{ min: number[]; max: number[] }>({ min: [], max: [] });
  const draft = useRef<Partial<Calibration>>({});
  const rc = useRC();

  // track min/max of every axis during a "move" step
  useEffect(() => {
    const step = STEPS[i];
    if (step?.kind !== 'move') return;
    rc.axes.forEach((v, a) => {
      ranges.current.min[a] = Math.min(ranges.current.min[a] ?? v, v);
      ranges.current.max[a] = Math.max(ranges.current.max[a] ?? v, v);
    });
  });

  const step = STEPS[i];

  const next = () => {
    setError('');
    if (step.kind === 'move') {
      const { min, max } = ranges.current;
      let best = -1;
      let bestRange = 0;
      const used = new Set(Object.values(draft.current).map((m) => m!.axis));
      min.forEach((mn, a) => {
        const r = (max[a] ?? mn) - mn;
        if (!used.has(a) && r > bestRange) {
          bestRange = r;
          best = a;
        }
      });
      if (best < 0 || bestRange < 0.5) {
        setError('Did not see that stick move. Move it through its full range and try again.');
        return;
      }
      draft.current[step.ch] = { axis: best, min: min[best], max: max[best], invert: false };
    } else {
      const m = draft.current[step.ch]!;
      const v = getRC().axes[m.axis] ?? 0;
      m.invert = Math.abs(v - m.min) < Math.abs(v - m.max);
    }
    ranges.current = { min: [], max: [] };
    if (i + 1 >= STEPS.length) {
      saveCalibration(draft.current as Calibration);
      onDone();
    } else setI(i + 1);
  };

  return (
    <div className="wizard">
      <div className="wizard-progress">
        {STEPS.map((_, k) => (
          <i key={k} className={k < i ? 'done' : k === i ? 'cur' : ''} />
        ))}
      </div>
      <div className="wizard-ch">{step.ch.toUpperCase()}</div>
      <p className="wizard-text">{step.kind === 'move' ? MOVE_TEXT[step.ch] : HOLD_TEXT[step.ch]}</p>
      {error && <p className="error">{error}</p>}
      <div className="row">
        <button className="btn" onClick={onDone}>
          Cancel
        </button>
        <button className="btn btn-primary" onClick={next}>
          Next
        </button>
      </div>
    </div>
  );
}

export function Controller() {
  const rc = useRC();
  const settings = useSettings();
  const [wizard, setWizard] = useState(false);
  const cal = getCalibration();

  return (
    <div className="controller page-pad">
      <h1>Controller</h1>
      <p className="muted lead">
        Plug your radio into the computer with USB. Most FPV radios, including the DJI FPV Remote Controller 3 and
        EdgeTX/OpenTX radios, show up as a USB joystick, the same way your simulator sees them.
      </p>

      <div className="controller-grid">
        <div className="panel">
          <div className="panel-head">
            <h3>Status</h3>
            <span className={`status ${rc.connected ? 'ok' : ''}`}>{rc.connected ? 'Connected' : 'Not detected'}</span>
          </div>
          {rc.connected ? (
            <>
              <p className="device-name">{rc.name}</p>
              {!rc.calibrated && (
                <p className="warn">Not calibrated yet. Run calibration so the sticks map correctly.</p>
              )}
            </>
          ) : (
            <ol className="steps static">
              <li>Turn the radio on and connect it with a USB data cable.</li>
              <li>If the radio asks, choose joystick / USB HID mode.</li>
              <li>
                <b>Move a stick.</b> Browsers only reveal a controller after it sends input.
              </li>
            </ol>
          )}
          <div className="row">
            <button className="btn btn-primary" disabled={!rc.connected} onClick={() => setWizard(true)}>
              {rc.calibrated ? 'Recalibrate' : 'Calibrate'}
            </button>
            {rc.calibrated && (
              <button className="btn" onClick={() => resetCalibration()}>
                Reset
              </button>
            )}
          </div>
          {wizard && rc.connected && <Wizard onDone={() => setWizard(false)} />}
        </div>

        <div className="panel">
          <div className="panel-head">
            <h3>Live sticks</h3>
            <div className="seg-group small">
              {([2, 1] as const).map((m) => (
                <button key={m} className={settings.mode === m ? 'on' : ''} onClick={() => settings.setMode(m)}>
                  Mode {m}
                </button>
              ))}
            </div>
          </div>
          <Gimbals live={rc.connected ? rc.sticks : null} mode={settings.mode} size={170} />
          <div className="channel-bars">
            {CHANNELS.map((ch) => {
              const v = rc.sticks[ch];
              const pct = ch === 'throttle' ? v * 100 : ((v + 1) / 2) * 100;
              return (
                <div key={ch} className="bar-row">
                  <span>{ch}</span>
                  <div className="bar">
                    <div className="bar-fill" style={{ width: `${pct}%`, background: `var(--c-${ch === 'throttle' ? 'thr' : ch})` }} />
                  </div>
                  <code>{v.toFixed(2)}</code>
                  <span className="muted small">axis {cal[ch].axis}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="panel">
          <h3>Raw axes</h3>
          <p className="muted small">Useful when a stick doesn&apos;t respond: you can see which axis moves.</p>
          <div className="channel-bars">
            {rc.axes.map((v, a) => (
              <div key={a} className="bar-row">
                <span>axis {a}</span>
                <div className="bar">
                  <div className="bar-fill raw" style={{ width: `${((v + 1) / 2) * 100}%` }} />
                </div>
                <code>{v.toFixed(2)}</code>
              </div>
            ))}
            {!rc.axes.length && <p className="muted small">No controller detected yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
