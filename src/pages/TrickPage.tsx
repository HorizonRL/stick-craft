import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { TRICKS, tierOf, trickById } from '../data/tricks.ts';
import { buildTimeline } from '../sim/timeline.ts';
import {
  SIM_HZ,
  initialState,
  simulate,
  step,
  type DroneState,
  type Quat,
  type Sample,
  type Sticks,
  type Vec3,
} from '../sim/flight.ts';
import { stickCallout } from '../sim/sceneLayout.ts';
import { DroneScene, type Pose, type SceneFrame } from '../components/DroneScene.tsx';
import { Schematic, autoView, type SchematicView } from '../components/Schematic.tsx';
import { Gimbals } from '../components/Gimbals.tsx';
import { ChannelGraph, type TracePoint } from '../components/ChannelGraph.tsx';
import { Difficulty } from '../components/Difficulty.tsx';
import { getRC, useRC, useRCConnected } from '../input/rc.ts';
import { useSettings } from '../state/settings.ts';
import { ErrorBoundary, hasWebGL } from '../components/ErrorBoundary.tsx';

const webgl = typeof document !== 'undefined' && hasWebGL();
const SAMPLE_EVERY = 4;
const SAMPLES_PER_SEC = SIM_HZ / SAMPLE_EVERY;

function poseAt(samples: Sample[], t: number): Pose {
  const f = Math.max(0, Math.min(samples.length - 1, t * SAMPLES_PER_SEC || 0));
  const i = Math.floor(f);
  const a = samples[i];
  const b = samples[Math.min(samples.length - 1, i + 1)];
  const k = f - i;
  const pos = [0, 1, 2].map((j) => a.pos[j] + (b.pos[j] - a.pos[j]) * k) as Vec3;
  const dot = a.q[0] * b.q[0] + a.q[1] * b.q[1] + a.q[2] * b.q[2] + a.q[3] * b.q[3];
  const sgn = dot < 0 ? -1 : 1;
  const q = [0, 1, 2, 3].map((j) => a.q[j] + (b.q[j] * sgn - a.q[j]) * k) as Quat;
  const l = Math.hypot(...q);
  return { pos, q: q.map((x) => x / l) as Quat, throttle: a.sticks.throttle };
}

type Mode = 'watch' | 'practice';
type Phase = 'idle' | 'countdown' | 'running' | 'done';
type ViewMode = 'diagram' | '3d' | 'fpv';

interface Score {
  overall: number;
  channels: Record<keyof Sticks, number>;
  pathError: number;
}

function scoreRun(trace: TracePoint[], target: (t: number) => Sticks, livePath: Vec3[], samples: Sample[]): Score {
  const sums = { throttle: 0, yaw: 0, pitch: 0, roll: 0 };
  trace.forEach((p) => {
    const s = target(p.t);
    sums.throttle += Math.abs(p.sticks.throttle - s.throttle);
    sums.yaw += Math.abs(p.sticks.yaw - s.yaw) / 2;
    sums.pitch += Math.abs(p.sticks.pitch - s.pitch) / 2;
    sums.roll += Math.abs(p.sticks.roll - s.roll) / 2;
  });
  const n = Math.max(1, trace.length);
  const pct = (e: number) => Math.max(0, 100 * (1 - (e / n) * 2.5));
  const channels = { throttle: pct(sums.throttle), yaw: pct(sums.yaw), pitch: pct(sums.pitch), roll: pct(sums.roll) };
  let pe = 0;
  trace.forEach((p, i) => {
    const ideal = poseAt(samples, p.t).pos;
    const lp = livePath[Math.min(i, livePath.length - 1)];
    pe += Math.hypot(ideal[0] - lp[0], ideal[1] - lp[1], ideal[2] - lp[2]);
  });
  return {
    overall: (channels.throttle + channels.yaw + channels.pitch + channels.roll) / 4,
    channels,
    pathError: pe / n,
  };
}

function StageSticks({ target, mode }: { target: Sticks; mode: 1 | 2 }) {
  const rc = useRC();
  return <Gimbals target={target} live={rc.connected ? rc.sticks : null} mode={mode} size={92} readout bare />;
}

/** Tracks an element's content size so the 2D diagram can fill it exactly. */
function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const r = e.contentRect;
      setSize((p) =>
        Math.abs(p.w - r.width) < 1 && Math.abs(p.h - r.height) < 1 ? p : { w: Math.round(r.width), h: Math.round(r.height) },
      );
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

const pad2 = (n: number) => String(n).padStart(2, '0');
/** the one-line explanation, unless it just repeats the title */
const subOf = (s: { title?: string; label?: string }) =>
  s.title && s.label && s.label.toLowerCase() !== s.title.toLowerCase() ? s.label : undefined;

export function TrickPage() {
  const { id = '' } = useParams();
  const trick = trickById(id);
  const settings = useSettings();
  const rc = useRCConnected();

  const timeline = useMemo(() => (trick ? buildTimeline(trick.segments) : null), [trick]);
  const samples = useMemo(
    () => (trick && timeline ? simulate(trick.start, timeline.duration, timeline.sticksAt, SAMPLE_EVERY) : []),
    [trick, timeline],
  );
  const defaultDiagram = useMemo(() => trick?.diagram ?? autoView(samples), [trick, samples]);

  const [mode, setMode] = useState<Mode>('watch');
  const [phase, setPhase] = useState<Phase>('idle');
  const [countdown, setCountdown] = useState(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(0.5);
  const loop = true;
  const [viewMode, setViewMode] = useState<ViewMode>('diagram');
  const [diagram, setDiagram] = useState<SchematicView>(defaultDiagram);
  const [liveTrace, setLiveTrace] = useState<TracePoint[]>([]);
  const [livePath, setLivePath] = useState<Vec3[]>([]);
  const [score, setScore] = useState<Score | null>(null);

  const frame = useRef<SceneFrame>({ ideal: { pos: [0, 2, 0], q: [0, 0, 0, 1], throttle: 0 }, live: null });
  const liveSim = useRef<{ s: DroneState; trace: TracePoint[]; path: Vec3[] } | null>(null);
  const timeRef = useRef(0);
  const cdRef = useRef(0);
  const [viewRef, viewSize] = useElementSize<HTMLDivElement>();

  useEffect(() => {
    setTime(0);
    timeRef.current = 0;
    setPlaying(true);
    setMode('watch');
    setPhase('idle');
    setScore(null);
    setLiveTrace([]);
    setLivePath([]);
    setDiagram(defaultDiagram);
    liveSim.current = null;
    frame.current.live = null;
    window.scrollTo(0, 0);
  }, [id, defaultDiagram]);

  useEffect(() => {
    if (!trick || !timeline) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // rAF timestamps can precede the performance.now() taken at start; never let dt go negative
      const realDt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      const dt = realDt * speed;
      let t = timeRef.current;

      if (mode === 'watch') {
        if (playing) {
          t += dt;
          if (t >= timeline.duration) {
            if (loop) t = 0;
            else {
              t = timeline.duration;
              setPlaying(false);
            }
          }
        }
      } else if (phase === 'countdown') {
        t = 0;
        cdRef.current -= realDt;
        setCountdown(Math.ceil(cdRef.current));
        if (cdRef.current <= 0) {
          const s0 = initialState(trick.start);
          liveSim.current = { s: s0, trace: [], path: [s0.pos] };
          setPhase('running');
        }
      } else if (phase === 'running' && liveSim.current) {
        const sticks = getRC().sticks;
        const n = Math.max(1, Math.round(dt * SIM_HZ));
        for (let i = 0; i < n; i++) liveSim.current.s = step(liveSim.current.s, sticks, dt / n);
        t += dt;
        liveSim.current.trace.push({ t: Math.min(t, timeline.duration), sticks: { ...sticks } });
        liveSim.current.path.push(liveSim.current.s.pos);
        frame.current.live = { pos: liveSim.current.s.pos, q: liveSim.current.s.q, throttle: sticks.throttle };
        if (t >= timeline.duration) {
          t = timeline.duration;
          setScore(scoreRun(liveSim.current.trace, timeline.sticksAt, liveSim.current.path, samples));
          setPhase('done');
        }
        setLiveTrace([...liveSim.current.trace]);
        setLivePath([...liveSim.current.path]);
      }

      timeRef.current = t;
      frame.current.ideal = poseAt(samples, t);
      setTime(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [trick, timeline, samples, mode, phase, playing, speed, loop]);

  // keyboard: Space = play/pause, ←/→ = previous/next step
  useEffect(() => {
    if (!timeline) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
      if (mode !== 'watch' || e.metaKey || e.ctrlKey || e.altKey) return;
      const segs = timeline.segments;
      const cur = timeline.segmentAt(timeRef.current);
      const jump = (i: number) => {
        const s = segs[(i + segs.length) % segs.length];
        const t = s.t0 + Math.min(s.d * 0.5, 0.18);
        setPlaying(false);
        timeRef.current = t;
        setTime(t);
      };
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        jump(cur + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        jump(cur - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [timeline, mode]);

  if (!trick || !timeline) {
    return (
      <div className="page-pad">
        <p>Trick not found.</p>
        <Link to="/">Back to all tricks</Link>
      </div>
    );
  }

  const seek = (t: number) => {
    if (mode !== 'watch') return;
    setPlaying(false);
    timeRef.current = t;
    setTime(t);
  };

  const startPractice = () => {
    setMode('practice');
    setScore(null);
    setLiveTrace([]);
    setLivePath([]);
    frame.current.live = { ...frame.current.ideal };
    cdRef.current = 3;
    setCountdown(3);
    setPhase('countdown');
  };

  const backToWatch = () => {
    setMode('watch');
    setPhase('idle');
    frame.current.live = null;
    liveSim.current = null;
    setLivePath([]);
    setLiveTrace([]);
    setPlaying(true);
  };

  const segIdx = timeline.segmentAt(time);
  const idealPose = poseAt(samples, time);
  const seg = timeline.segments[segIdx];
  const target = timeline.sticksAt(time);
  const tier = tierOf(trick.difficulty);
  const idx = Math.max(0, Math.min(samples.length - 1, Math.floor(time * SAMPLES_PER_SEC) || 0));
  const practicing = mode === 'practice';
  const cur = practicing && liveSim.current ? liveSim.current.s : samples[idx];
  const kmh = Math.hypot(...cur.vel) * 3.6;
  const learned = settings.learned.includes(trick.id);
  const prereqs = trick.prerequisites.map(trickById).filter((t): t is NonNullable<typeof t> => !!t);
  const unlocks = TRICKS.filter((t) => t.prerequisites.includes(trick.id));
  const sub = subOf(seg);

  return (
    <div className="trick-page" style={{ ['--tier' as string]: tier.color }}>
      {/* ================= player ================= */}
      <section className="player">
        <div className="player-top">
          <Link to="/" className="icon-btn" aria-label="All tricks">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </Link>
          <h1 className="player-name">{trick.name}</h1>
          <Difficulty value={trick.difficulty} showLabel={false} />
          <div className="player-top-right">
            <div className="seg-group" role="tablist" aria-label="View">
              <button className={viewMode === 'diagram' && diagram === 'side' ? 'on' : ''} onClick={() => (setViewMode('diagram'), setDiagram('side'))}>
                Side
              </button>
              <button className={viewMode === 'diagram' && diagram === 'top' ? 'on' : ''} onClick={() => (setViewMode('diagram'), setDiagram('top'))}>
                Top
              </button>
              <button className={viewMode === '3d' ? 'on' : ''} onClick={() => setViewMode('3d')}>
                3D
              </button>
              <button className={viewMode === 'fpv' ? 'on' : ''} onClick={() => setViewMode('fpv')}>
                FPV
              </button>
            </div>
            <button
              className={`icon-btn ${learned ? 'on' : ''}`}
              onClick={() => settings.toggleLearned(trick.id)}
              title={learned ? 'Learned' : 'Mark as learned'}
              aria-pressed={learned}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </button>
          </div>
        </div>

        <div className="player-view" ref={viewRef}>
          {viewMode === 'diagram' ? (
            viewSize.w > 0 && (
              <Schematic
                samples={samples}
                scene={trick.scene}
                gateAt={trick.gateAt}
                view={diagram}
                progress={idx}
                pose={idealPose}
                livePose={practicing ? frame.current.live : null}
                livePath={practicing ? livePath : undefined}
                callout={stickCallout(target)}
                width={viewSize.w}
                height={viewSize.h}
                insetTop={124}
              />
            )
          ) : webgl ? (
            <ErrorBoundary
              key={trick.id}
              fallback={(err, reset) => (
                <div className="scene-fallback">
                  <b>The 3D view couldn&apos;t start.</b>
                  <code>{err.message}</code>
                  <button className="btn" onClick={reset}>
                    Retry
                  </button>
                </div>
              )}
            >
              <DroneScene
                samples={samples}
                progress={idx}
                livePath={practicing ? livePath : undefined}
                frame={frame}
                camMode={viewMode === 'fpv' ? 'fpv' : 'chase'}
                scene={trick.scene}
                gateAt={trick.gateAt}
                ghostIdeal={practicing}
              />
            </ErrorBoundary>
          ) : (
            <div className="scene-fallback">
              <b>WebGL is turned off in this browser.</b>
            </div>
          )}

          <div className="step-overlay" key={`${trick.id}-${segIdx}`}>
            <span className="step-count">
              {pad2(segIdx + 1)}
              <i>/ {pad2(timeline.segments.length)}</i>
            </span>
            <h2>{seg.title ?? seg.label}</h2>
            {sub && <p>{sub}</p>}
          </div>
          <div className="view-stats">
            {kmh.toFixed(0)} km/h · {cur.pos[1].toFixed(1)} m
          </div>

          {practicing && phase === 'countdown' && (
            <div className="overlay">
              <div className="countdown-num">{countdown}</div>
              <div className="muted">Match the orange dots</div>
            </div>
          )}
          {practicing && phase === 'done' && score && (
            <div className="overlay">
              <div className="score-card">
                <div className="score-big">{score.overall.toFixed(0)}%</div>
                <div className="score-rows">
                  {(['throttle', 'yaw', 'pitch', 'roll'] as const).map((c) => (
                    <div key={c}>
                      <span>{c}</span>
                      <div className="score-bar">
                        <i style={{ width: `${score.channels[c]}%` }} />
                      </div>
                      <b>{score.channels[c].toFixed(0)}</b>
                    </div>
                  ))}
                </div>
                <div className="row center">
                  <button className="btn btn-primary" onClick={startPractice}>
                    Again
                  </button>
                  <button className="btn" onClick={backToWatch}>
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="dock">
          <div className="dock-left">
            {mode === 'watch' ? (
              <button className="play" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause' : 'Play'} title="Space to play or pause, arrow keys to step">
                {playing ? (
                  <svg viewBox="0 0 24 24" width="18" height="18">
                    <rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" />
                    <rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" width="18" height="18">
                    <path d="M7 4.5v15l13-7.5z" fill="currentColor" />
                  </svg>
                )}
              </button>
            ) : (
              <span className="rec-dot" aria-label="Recording" />
            )}
            <div className="timeline">
              {timeline.segments.map((s, i) => {
                const fill = i < segIdx ? 1 : i > segIdx ? 0 : Math.min(1, (time - s.t0) / s.d);
                return (
                  <button
                    key={i}
                    className={i === segIdx ? 'active' : ''}
                    style={{ flexGrow: s.d }}
                    onClick={() => seek(s.t0 + Math.min(s.d * 0.5, 0.18))}
                    disabled={practicing}
                    title={s.title}
                  >
                    <span className="tl-bar">
                      <i style={{ transform: `scaleX(${fill})` }} />
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="dock-controls">
              <div className="seg-group" role="group" aria-label="Speed">
                {[0.25, 0.5, 1].map((s) => (
                  <button key={s} className={speed === s ? 'on' : ''} onClick={() => setSpeed(s)} disabled={phase === 'running'}>
                    {s}×
                  </button>
                ))}
              </div>
              {practicing ? (
                <button className="btn btn-sm" onClick={backToWatch} disabled={phase === 'running'}>
                  Stop
                </button>
              ) : rc.connected ? (
                <button className="btn btn-sm btn-primary" onClick={startPractice}>
                  Practice
                </button>
              ) : (
                <Link to="/controller" className="btn btn-sm" title="Connect your radio to practice">
                  Practice
                </Link>
              )}
            </div>
          </div>
          <div className="dock-sticks">
            <StageSticks target={target} mode={settings.mode} />
            <button className="mode-toggle" onClick={() => settings.setMode(settings.mode === 2 ? 1 : 2)} title="Switch stick mode">
              M{settings.mode}
            </button>
          </div>
        </div>
      </section>

      {/* ================= details ================= */}
      <section className="details">
        <div className="details-grid">
          <div>
            <h3>Tips</h3>
            <ul className="bullets good">
              {trick.tips.slice(0, 3).map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Watch out</h3>
            <ul className="bullets bad">
              {trick.mistakes.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Progression</h3>
            <div className="link-list">
              {prereqs.map((p) => (
                <Link key={p.id} to={`/trick/${p.id}`} className="ghost">
                  ← {p.name}
                </Link>
              ))}
              {unlocks.map((p) => (
                <Link key={p.id} to={`/trick/${p.id}`}>
                  {p.name} →
                </Link>
              ))}
              {!prereqs.length && !unlocks.length && <span className="muted small">Standalone trick.</span>}
            </div>
          </div>
        </div>
        <details className="graph-details">
          <summary>Stick input graph</summary>
          <ChannelGraph
            timeline={timeline}
            time={time}
            live={practicing ? liveTrace : undefined}
            height={168}
            onSeek={mode === 'watch' ? seek : undefined}
          />
        </details>
      </section>
    </div>
  );
}
