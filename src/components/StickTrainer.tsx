import type { Sticks } from '../sim/flight.ts';
import type { StickMode } from '../state/settings.ts';
import { gimbalXY } from '../practice/gimbal.ts';
import { ON_TARGET, gimbalDistances } from '../practice/scoring.ts';

interface Props {
  sticksAt: (t: number) => Sticks;
  time: number;
  duration: number;
  mode: StickMode;
  /** your radio, if connected */
  live?: Sticks | null;
  width: number;
  height: number;
  /** px reserved at the top for the step title overlay */
  insetTop?: number;
}

const AHEAD = 0.7; // seconds of upcoming movement drawn as a trail
const BEHIND = 0.25;
const STEP = 1 / 60;

type XY = [number, number];

/**
 * The stick trainer: two big gimbals. The orange dot is where the stick should be now, the fading
 * line ahead of it is where it is going next, and your radio is the ring. The target lights up
 * when you are on it.
 */
export function StickTrainer({ sticksAt, time, duration, mode, live, width, height, insetTop = 0 }: Props) {
  const availH = Math.max(120, height - insetTop - 56);
  const size = Math.max(120, Math.min(availH, (width - 80) / 2.25, 380));
  const gap = Math.max(72, size * 0.32); // room for the throttle readout between the sticks
  const r = size / 2;
  const travel = r * 0.78;
  const cy = insetTop + (height - insetTop - 40) / 2;
  const cxL = width / 2 - gap / 2 - r;
  const cxR = width / 2 + gap / 2 + r;

  const target = sticksAt(time);
  const g = gimbalXY(target, mode);
  const lg = live ? gimbalXY(live, mode) : null;
  const dist = live ? gimbalDistances(live, target, mode) : null;

  // upcoming + recent positions for the trails
  const ahead: { left: XY; right: XY }[] = [];
  for (let t = time; t <= Math.min(duration, time + AHEAD) + 1e-9; t += STEP) ahead.push(gimbalXY(sticksAt(t), mode));
  const behind: { left: XY; right: XY }[] = [];
  for (let t = Math.max(0, time - BEHIND); t <= time + 1e-9; t += STEP) behind.push(gimbalXY(sticksAt(t), mode));

  const px = (cx: number, p: XY): XY => [cx + p[0] * travel, cy - p[1] * travel];

  const trail = (cx: number, pts: XY[], cls: string, fade: 'out' | 'in') =>
    pts.slice(1).map((p, i) => {
      const a = px(cx, pts[i]);
      const b = px(cx, p);
      const k = i / Math.max(1, pts.length - 2);
      const opacity = fade === 'out' ? 0.95 * (1 - k) + 0.05 : 0.35 * k;
      return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className={cls} style={{ opacity }} />;
    });

  const gimbal = (cx: number, side: 'left' | 'right', caption: [string, string]) => {
    const t = px(cx, g[side]);
    const onIt = dist ? dist[side === 'left' ? 0 : 1] <= ON_TARGET : false;
    const l = lg ? px(cx, lg[side]) : null;
    return (
      <g className={`st-gimbal ${onIt ? 'on' : ''}`}>
        <circle cx={cx} cy={cy} r={r} className="st-bg" />
        <circle cx={cx} cy={cy} r={travel} className="st-ring" />
        <line x1={cx - travel} x2={cx + travel} y1={cy} y2={cy} className="st-axis" />
        <line x1={cx} x2={cx} y1={cy - travel} y2={cy + travel} className="st-axis" />
        {trail(cx, behind.map((b) => b[side]), 'st-past', 'in')}
        {trail(cx, ahead.map((a) => a[side]), 'st-future', 'out')}
        <circle cx={t[0]} cy={t[1]} r={ON_TARGET * travel} className="st-zone" />
        <circle cx={t[0]} cy={t[1]} r={Math.max(7, size * 0.04)} className="st-target" />
        {l && <circle cx={l[0]} cy={l[1]} r={Math.max(9, size * 0.05)} className="st-live" />}
        <text x={cx} y={cy + r + 22} textAnchor="middle" className="st-caption">
          {caption[0]} <tspan className="st-caption-sep">·</tspan> {caption[1]}
        </text>
      </g>
    );
  };

  return (
    <svg className="stick-trainer" width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Stick targets">
      {gimbal(cxL, 'left', mode === 2 ? ['THROTTLE', 'YAW'] : ['PITCH', 'YAW'])}
      {gimbal(cxR, 'right', mode === 2 ? ['PITCH', 'ROLL'] : ['THROTTLE', 'ROLL'])}
      <text x={width / 2} y={cy - 8} textAnchor="middle" className="st-thr-label">
        THR
      </text>
      <text x={width / 2} y={cy + 22} textAnchor="middle" className="st-thr">
        {Math.round(target.throttle * 100)}%
      </text>
    </svg>
  );
}
