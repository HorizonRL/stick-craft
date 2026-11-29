import { useMemo } from 'react';
import type { Sticks } from '../sim/flight.ts';
import type { Timeline } from '../sim/timeline.ts';

export interface TracePoint {
  t: number;
  sticks: Sticks;
}

interface Props {
  timeline: Timeline;
  time?: number;
  live?: TracePoint[];
  height?: number;
  compact?: boolean;
  onSeek?: (t: number) => void;
}

const ROWS: { key: keyof Sticks; label: string; color: string; unipolar?: boolean }[] = [
  { key: 'throttle', label: 'THR', color: 'var(--c-thr)', unipolar: true },
  { key: 'yaw', label: 'YAW', color: 'var(--c-yaw)' },
  { key: 'pitch', label: 'PIT', color: 'var(--c-pitch)' },
  { key: 'roll', label: 'ROL', color: 'var(--c-roll)' },
];

const W = 1000;

export function ChannelGraph({ timeline, time, live, height = 200, compact, onSeek }: Props) {
  const rowH = height / ROWS.length;
  const labelW = compact ? 0 : 44;
  const plotW = W - labelW;
  const xOf = (t: number) => labelW + (t / timeline.duration) * plotW;
  const yOf = (row: number, v: number, unipolar?: boolean) => {
    const n = unipolar ? v * 2 - 1 : v; // -1..1
    const top = row * rowH + 4;
    const h = rowH - 8;
    return top + (1 - (n + 1) / 2) * h;
  };

  const target = useMemo(() => {
    const N = 300;
    const pts = Array.from({ length: N + 1 }, (_, i) => {
      const t = (i / N) * timeline.duration;
      return { t, s: timeline.sticksAt(t) };
    });
    return ROWS.map((r, row) =>
      pts.map((p, i) => `${i ? 'L' : 'M'}${xOf(p.t).toFixed(1)},${yOf(row, p.s[r.key], r.unipolar).toFixed(1)}`).join(''),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeline, height, compact]);

  const livePaths = live?.length
    ? ROWS.map((r, row) =>
        live
          .map((p, i) => `${i ? 'L' : 'M'}${xOf(p.t).toFixed(1)},${yOf(row, p.sticks[r.key], r.unipolar).toFixed(1)}`)
          .join(''),
      )
    : null;

  const handle = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!onSeek || (e.type === 'pointermove' && e.buttons !== 1)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    onSeek(Math.max(0, Math.min(timeline.duration, ((x - labelW) / plotW) * timeline.duration)));
  };

  return (
    <svg
      className={`channel-graph ${compact ? 'compact' : ''} ${onSeek ? 'seekable' : ''}`}
      viewBox={`0 0 ${W} ${height}`}
      preserveAspectRatio="none"
      onPointerDown={handle}
      onPointerMove={handle}
    >
      {ROWS.map((r, row) => (
        <g key={r.key}>
          <line x1={labelW} x2={W} y1={yOf(row, 0, false)} y2={yOf(row, 0, false)} className="cg-zero" />
          {!compact && (
            <text x={4} y={row * rowH + rowH / 2 + 4} className="cg-label" fill={r.color}>
              {r.label}
            </text>
          )}
          <path d={target[row]} stroke={r.color} className="cg-target" vectorEffect="non-scaling-stroke" />
          {livePaths && <path d={livePaths[row]} className="cg-live" vectorEffect="non-scaling-stroke" />}
        </g>
      ))}
      {!compact &&
        timeline.segments.slice(1).map((s, i) => (
          <line key={i} x1={xOf(s.t0)} x2={xOf(s.t0)} y1={0} y2={height} className="cg-seg" vectorEffect="non-scaling-stroke" />
        ))}
      {time !== undefined && (
        <line x1={xOf(time)} x2={xOf(time)} y1={0} y2={height} className="cg-playhead" vectorEffect="non-scaling-stroke" />
      )}
    </svg>
  );
}
