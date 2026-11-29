import { useMemo } from 'react';
import { qRotate, type Quat, type Sample, type Vec3 } from '../sim/flight.ts';
import { sceneLayout, type SceneProp } from '../sim/sceneLayout.ts';
import type { Trick } from '../data/tricks.ts';

export type SchematicView = 'side' | 'top';

export interface DronePose {
  pos: Vec3;
  q: Quat;
  throttle: number;
}

interface Props {
  samples: Sample[];
  scene: Trick['scene'];
  gateAt?: number | [number, number];
  view: SchematicView;
  /** index of the current sample: path before it is drawn as flown */
  progress?: number;
  pose?: DronePose | null;
  callout?: string;
  width?: number;
  height?: number;
  /** thumbnail mode: path + props only, no labels or drone */
  thumb?: boolean;
  /** px reserved at the top for overlaid text; the drawing is fitted below it */
  insetTop?: number;
}

/** Pick the plane that shows the trick best: big vertical motion → side view, else top view. */
export function autoView(samples: Sample[]): SchematicView {
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (const s of samples) {
    minX = Math.min(minX, s.pos[0]);
    maxX = Math.max(maxX, s.pos[0]);
    minY = Math.min(minY, s.pos[1]);
    maxY = Math.max(maxY, s.pos[1]);
  }
  return maxX - minX > (maxY - minY) * 0.9 ? 'top' : 'side';
}

type UV = [number, number];
const project = (p: Vec3, view: SchematicView): UV => (view === 'side' ? [-p[2], p[1]] : [-p[2], -p[0]]);

function propBounds(p: SceneProp, view: SchematicView): UV[] {
  switch (p.kind) {
    case 'gate':
      return view === 'side'
        ? [[-p.z - 0.6, 0], [-p.z + 0.6, p.height]]
        : [[-p.z, -p.x - p.width / 2], [-p.z, -p.x + p.width / 2]];
    case 'tower':
      return view === 'side'
        ? [[-p.z - p.size / 2, 0], [-p.z + p.size / 2, p.height]]
        : [[-p.z - p.size / 2, -p.x - p.size / 2], [-p.z + p.size / 2, -p.x + p.size / 2]];
    case 'building':
      // only include the near part of the building so the trick isn't shrunk to nothing
      return view === 'side'
        ? [[-p.z + p.depth / 2 - 6, 0], [-p.z + p.depth / 2, p.height]]
        : [[-p.z + p.depth / 2 - 4, -p.x - 4], [-p.z + p.depth / 2, -p.x + 4]];
    case 'box':
      return view === 'side'
        ? [[-p.z - p.sz / 2, p.y0], [-p.z + p.sz / 2, p.y0 + p.sy]]
        : [[-p.z - p.sz / 2, -p.x - p.sx / 2], [-p.z + p.sz / 2, -p.x + p.sx / 2]];
    case 'tree':
      return view === 'side' ? [[-p.z - 2.2, 0], [-p.z + 2.2, p.height]] : [[-p.z - 2.2, -p.x - 2.2], [-p.z + 2.2, -p.x + 2.2]];
  }
}

// drone geometry in body units (forward = -Z, up = +Y)
const MOTORS: Vec3[] = [
  [1, 0, -1],
  [-1, 0, -1],
  [1, 0, 1],
  [-1, 0, 1],
];
const BODY: Vec3[] = [
  [0.38, 0, -0.95],
  [-0.38, 0, -0.95],
  [-0.38, 0, 0.95],
  [0.38, 0, 0.95],
];
const PROP_RING: Vec3[] = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2;
  return [Math.cos(a) * 0.78, 0.12, Math.sin(a) * 0.78];
});

export function Schematic({
  samples,
  scene,
  gateAt,
  view,
  progress,
  pose,
  callout,
  width = 600,
  height = 420,
  thumb,
  insetTop = 0,
}: Props) {
  const props = useMemo(() => sceneLayout(scene, samples, gateAt), [scene, samples, gateAt]);

  const frame = useMemo(() => {
    let u0 = Infinity,
      u1 = -Infinity,
      v0 = Infinity,
      v1 = -Infinity;
    const add = ([u, v]: UV) => {
      u0 = Math.min(u0, u);
      u1 = Math.max(u1, u);
      v0 = Math.min(v0, v);
      v1 = Math.max(v1, v);
    };
    samples.forEach((s) => add(project(s.pos, view)));
    props.forEach((p) => propBounds(p, view).forEach(add));
    if (view === 'side') add([u0, 0]);
    const minSpan = thumb ? 10 : 11;
    const padFrac = thumb ? 0.1 : 0.1;
    // fit into the area below the reserved top inset (where the step title overlays)
    const fitH = Math.max(60, height - insetTop);
    let su = Math.max(u1 - u0, minSpan);
    let sv = Math.max(v1 - v0, minSpan * 0.6);
    const content = Math.min(su, sv);
    su *= 1 + padFrac * 2;
    sv *= 1 + padFrac * 2;
    const k = Math.min(width / su, fitH / sv);
    const cu = (u0 + u1) / 2;
    // anchor: ground (or the path's bottom) sits a little above the bottom edge, extra space goes on top
    const bottomPad = (sv * k - (v1 - v0) * k) / 2;
    const vMin = v0 - bottomPad / k;
    return { k, uMin: cu - width / k / 2, vMin, span: content };
  }, [samples, props, view, width, height, thumb, insetTop]);

  const toS = ([u, v]: UV): UV => [(u - frame.uMin) * frame.k, height - (v - frame.vMin) * frame.k];
  const P = (p: Vec3) => toS(project(p, view));
  const pathD = (pts: Vec3[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${P(p).map((n) => n.toFixed(1)).join(',')}`).join('');

  const allPts = useMemo(() => samples.map((s) => s.pos), [samples]);
  const flownPts = progress !== undefined ? allPts.slice(0, Math.max(1, progress + 1)) : null;

  // grid every 5 m
  const grid: JSX.Element[] = [];
  if (!thumb) {
    const step = frame.span > 80 ? 10 : 5;
    const uStart = Math.ceil(frame.uMin / step) * step;
    const vStart = Math.ceil(frame.vMin / step) * step;
    for (let u = uStart; u < frame.uMin + width / frame.k; u += step) {
      const x = (u - frame.uMin) * frame.k;
      grid.push(<line key={`u${u}`} x1={x} x2={x} y1={0} y2={height} className="sx-grid" />);
    }
    for (let v = vStart; v < frame.vMin + height / frame.k; v += step) {
      const y = height - (v - frame.vMin) * frame.k;
      grid.push(<line key={`v${v}`} x1={0} x2={width} y1={y} y2={y} className="sx-grid" />);
    }
  }

  const groundY = view === 'side' ? toS([0, 0])[1] : null;
  const droneScale = Math.max(0.5, frame.span * 0.032);

  const drone = (p: DronePose, variant: 'ideal' | 'live' | 'ghost') => {
    const w = (b: Vec3): UV => {
      const r = qRotate(p.q, [b[0] * droneScale, b[1] * droneScale, b[2] * droneScale]);
      return P([p.pos[0] + r[0], p.pos[1] + r[1], p.pos[2] + r[2]]);
    };
    const c = P(p.pos);
    const motors = MOTORS.map(w);
    const body = BODY.map(w);
    const cam = w([0, 0.2, -1.15]);
    const thrustTip = w([0, 1.1 + p.throttle * 2.4, 0]);
    const thrustBase = w([0, 0.25, 0]);
    const rings = MOTORS.map((m) =>
      PROP_RING.map((r) => w([m[0] + r[0], m[1] + r[1], m[2] + r[2]]))
        .map((pt, i) => `${i ? 'L' : 'M'}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`)
        .join('') + 'Z',
    );
    return (
      <g className={`sx-drone ${variant}`}>
        {variant === 'ideal' && <circle cx={c[0]} cy={c[1]} r={droneScale * frame.k * 2} fill="url(#sxGlow)" />}
        {p.throttle > 0.02 && (
          <line
            x1={thrustBase[0]}
            y1={thrustBase[1]}
            x2={thrustTip[0]}
            y2={thrustTip[1]}
            className="sx-thrust"
            markerEnd={variant === 'live' ? 'url(#sxArrowLive)' : 'url(#sxArrow)'}
          />
        )}
        {rings.map((d, i) => (
          <path key={i} d={d} className="sx-prop" />
        ))}
        <line x1={motors[0][0]} y1={motors[0][1]} x2={motors[3][0]} y2={motors[3][1]} className="sx-arm" />
        <line x1={motors[1][0]} y1={motors[1][1]} x2={motors[2][0]} y2={motors[2][1]} className="sx-arm" />
        <path d={`M${body.map((b) => b.join(',')).join('L')}Z`} className="sx-body" />
        <circle cx={cam[0]} cy={cam[1]} r={Math.max(2, droneScale * frame.k * 0.28)} className="sx-cam" />
      </g>
    );
  };

  const calloutEl = (() => {
    if (!pose || !callout || thumb) return null;
    const [x, y] = P(pose.pos);
    const right = x < width * 0.62;
    const tx = x + (right ? 1 : -1) * 34;
    const ty = Math.max(28, Math.min(height - 24, y - 30));
    return (
      <g className="sx-callout">
        <line x1={x} y1={y} x2={tx} y2={ty + 4} />
        <text x={tx + (right ? 4 : -4)} y={ty} textAnchor={right ? 'start' : 'end'}>
          {callout}
        </text>
      </g>
    );
  })();

  return (
    <svg
      className={`schematic ${thumb ? 'thumb' : ''}`}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`${view} view of the flight path`}
    >
      <defs>
        <radialGradient id="sxGlow">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.55" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
        <marker id="sxArrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--accent)" />
        </marker>
        <marker id="sxArrowLive" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--live)" />
        </marker>
      </defs>
      {grid}
      {groundY !== null && groundY < height + 2 && (
        <>
          <line x1={0} x2={width} y1={groundY} y2={groundY} className="sx-ground" />
          {!thumb && (
            <text x={10} y={groundY - 7} className="sx-tag">
              GROUND
            </text>
          )}
        </>
      )}
      {props.map((p, i) => (
        <PropShape key={i} prop={p} view={view} toS={toS} k={frame.k} />
      ))}
      <path d={pathD(allPts)} className={`sx-path ${flownPts ? 'future' : ''}`} />
      {flownPts && flownPts.length > 1 && <path d={pathD(flownPts)} className="sx-path flown" />}
      {pose && drone(pose, 'ideal')}
      {calloutEl}
    </svg>
  );
}

function PropShape({
  prop: p,
  view,
  toS,
  k,
}: {
  prop: SceneProp;
  view: SchematicView;
  toS: (uv: UV) => UV;
  k: number;
}) {
  const rect = (u0: number, v0: number, u1: number, v1: number, cls = 'sx-prop-shape') => {
    const [x0, y0] = toS([u0, v1]);
    const [x1, y1] = toS([u1, v0]);
    return <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} className={cls} />;
  };
  switch (p.kind) {
    case 'gate': {
      if (view === 'top') {
        const [a, b] = [toS([-p.z, -p.x - p.width / 2]), toS([-p.z, -p.x + p.width / 2])];
        return (
          <g className="sx-gate">
            <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />
            <circle cx={a[0]} cy={a[1]} r={4} />
            <circle cx={b[0]} cy={b[1]} r={4} />
            <text x={b[0] + 8} y={b[1] + 4} className="sx-tag">
              GATE
            </text>
          </g>
        );
      }
      // seen from the side: near and far posts slightly offset, joined at the top
      const u = -p.z;
      const near = [toS([u - 0.35, 0]), toS([u - 0.35, p.height])];
      const far = [toS([u + 0.35, 0.4]), toS([u + 0.35, p.height + 0.4])];
      return (
        <g className="sx-gate">
          <line x1={far[0][0]} y1={far[0][1]} x2={far[1][0]} y2={far[1][1]} opacity={0.5} />
          <line x1={near[1][0]} y1={near[1][1]} x2={far[1][0]} y2={far[1][1]} />
          <line x1={near[0][0]} y1={near[0][1]} x2={near[1][0]} y2={near[1][1]} />
          <text x={near[1][0] + 10} y={near[1][1] + 14} className="sx-tag">
            GATE
          </text>
        </g>
      );
    }
    case 'tower':
      return view === 'side'
        ? rect(-p.z - p.size / 2, 0, -p.z + p.size / 2, p.height)
        : rect(-p.z - p.size / 2, -p.x - p.size / 2, -p.z + p.size / 2, -p.x + p.size / 2);
    case 'box':
      return view === 'side'
        ? rect(-p.z - p.sz / 2, p.y0, -p.z + p.sz / 2, p.y0 + p.sy)
        : rect(-p.z - p.sz / 2, -p.x - p.sx / 2, -p.z + p.sz / 2, -p.x + p.sx / 2);
    case 'building': {
      if (view === 'top') return rect(-p.z - p.depth / 2, -p.x - p.width / 2, -p.z + p.depth / 2, -p.x + p.width / 2);
      const face = -p.z + p.depth / 2;
      const floors = Math.floor(p.height / 3.5);
      return (
        <g>
          {rect(face - p.depth, 0, face, p.height)}
          {Array.from({ length: floors }, (_, i) => {
            const [x, y] = toS([face - 0.6, 2 + i * 3.5]);
            return <line key={i} x1={x - 3 * k} x2={x} y1={y} y2={y} className="sx-window" />;
          })}
        </g>
      );
    }
    case 'tree': {
      if (view === 'top') {
        const [x, y] = toS([-p.z, -p.x]);
        return <circle cx={x} cy={y} r={2.2 * k} className="sx-prop-shape" />;
      }
      const u = -p.z;
      const t = [toS([u, p.height]), toS([u - 2.2, 2.5]), toS([u + 2.2, 2.5])];
      const trunk = [toS([u, 0]), toS([u, 2.5])];
      return (
        <g>
          <line x1={trunk[0][0]} y1={trunk[0][1]} x2={trunk[1][0]} y2={trunk[1][1]} className="sx-trunk" />
          <path d={`M${t.map((q) => q.join(',')).join('L')}Z`} className="sx-prop-shape" />
        </g>
      );
    }
  }
}
