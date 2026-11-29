import type { Sticks } from '../sim/flight.ts';
import type { StickMode } from '../state/settings.ts';
import { gimbalXY, type XY } from '../practice/gimbal.ts';

export { gimbalXY };

interface Props {
  target?: Sticks | null;
  live?: Sticks | null;
  mode: StickMode;
  size?: number;
  /** show the throttle % readout between the sticks */
  readout?: boolean;
  /** hide axis captions under each stick */
  bare?: boolean;
}

function Gimbal({ target, live, size, caption }: { target?: XY; live?: XY; size: number; caption?: string }) {
  const r = size / 2;
  const travel = r * 0.72;
  const toPx = (p: XY): XY => [r + p[0] * travel, r - p[1] * travel];
  const t = target ? toPx(target) : null;
  const l = live ? toPx(live) : null;
  const dot = Math.max(6, size * 0.085);
  return (
    <div className="gimbal">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={r} cy={r} r={r - 1.5} className="gimbal-bg" />
        <circle cx={r} cy={r} r={travel} className="gimbal-ring" />
        <line x1={r} y1={r - travel} x2={r} y2={r + travel} className="gimbal-axis" />
        <line x1={r - travel} y1={r} x2={r + travel} y2={r} className="gimbal-axis" />
        {t && (
          <>
            <line x1={r} y1={r} x2={t[0]} y2={t[1]} className="gimbal-shaft" />
            <circle cx={t[0]} cy={t[1]} r={dot * 1.9} className="gimbal-halo" />
            <circle cx={t[0]} cy={t[1]} r={dot} className="gimbal-target" />
          </>
        )}
        {l && <circle cx={l[0]} cy={l[1]} r={dot * 1.15} className="gimbal-live" />}
      </svg>
      {caption && <div className="gimbal-caption">{caption}</div>}
    </div>
  );
}

export function Gimbals({ target, live, mode, size = 150, readout, bare }: Props) {
  const t = target ? gimbalXY(target, mode) : null;
  const l = live ? gimbalXY(live, mode) : null;
  const leftCap = mode === 2 ? 'THROTTLE · YAW' : 'PITCH · YAW';
  const rightCap = mode === 2 ? 'PITCH · ROLL' : 'THROTTLE · ROLL';
  const thr = target ?? live;
  return (
    <div className="gimbals">
      <Gimbal target={t?.left} live={l?.left} size={size} caption={bare ? undefined : leftCap} />
      {readout && thr && (
        <div className="thr-readout">
          <span>THR</span>
          <b>{Math.round(thr.throttle * 100)}%</b>
        </div>
      )}
      <Gimbal target={t?.right} live={l?.right} size={size} caption={bare ? undefined : rightCap} />
    </div>
  );
}
