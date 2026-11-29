import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { TRICKS, tierOf, trickById } from '../data/tricks.ts';
import { fly } from '../sim/fly.ts';
import { SIM_HZ, type Quat, type Sample, type Sticks, type Vec3 } from '../sim/flight.ts';
import { stickCallout } from '../sim/sceneLayout.ts';
import { DroneScene, type Pose, type SceneFrame } from '../components/DroneScene.tsx';
import { Schematic, autoView, type SchematicView } from '../components/Schematic.tsx';
import { Gimbals } from '../components/Gimbals.tsx';
import { StickTrainer } from '../components/StickTrainer.tsx';
import { ChannelGraph } from '../components/ChannelGraph.tsx';
import { Difficulty } from '../components/Difficulty.tsx';
import { getRC, useRC, useRCConnected } from '../input/rc.ts';
import { useSettings, type StickMode } from '../state/settings.ts';
import { ErrorBoundary, hasWebGL } from '../components/ErrorBoundary.tsx';
import { SOURCES } from '../data/catalog.ts';
import {
  gradeOf,
  isOnTarget,
  scoreRun,
  timingText,
  type Grade,
  type RunResult,
  type TracePoint,
} from '../practice/scoring.ts';

const webgl = typeof document !== 'undefined' && hasWebGL();
const SAMPLE_EVERY = 4;
const SAMPLES_PER_SEC = SIM_HZ / SAMPLE_EVERY;
/** seconds of lead-in before a single-step drill starts scoring */
const LEAD_IN = 0.8;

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
  const vel = [0, 1, 2].map((j) => a.vel[j] + (b.vel[j] - a.vel[j]) * k) as Vec3;
  return { pos, q: q.map((x) => x / l) as Quat, throttle: a.sticks.throttle, vel, t };
}

type Mode = 'watch' | 'practice';
type Phase = 'countdown' | 'running' | 'done';
type ViewMode = 'diagram' | 'sticks' | '3d' | 'fpv';

/** What is being practiced: the whole trick, or one step (with a short lead-in). */
interface Drill {
  step: number | null;
  from: number; // playback starts here
  scoreFrom: number; // scoring starts here
  to: number;
}

function DockSticks({ target, mode }: { target: Sticks; mode: StickMode }) {
  const rc = useRC();
  return <Gimbals target={target} live={rc.connected ? rc.sticks : null} mode={mode} size={92} readout bare />;
}

function LiveTrainer(props: Omit<Parameters<typeof StickTrainer>[0], 'live'>) {
  const rc = useRC();
  return <StickTrainer {...props} live={rc.connected ? rc.sticks : null} />;
}

function OnTargetPill({ target, mode }: { target: Sticks; mode: StickMode }) {
  const rc = useRC();
  if (!rc.connected) return null;
  const on = isOnTarget(rc.sticks, target, mode);
  return <div className={`on-pill ${on ? 'on' : ''}`}>{on ? 'On it' : 'Off target'}</div>;
}

/** Tracks an element's content size so the views can fill it exactly. */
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
const GRADE_TEXT: Record<Grade, string> = { perfect: 'Perfect', good: 'Good', miss: 'Miss' };

export function TrickPage() {
  const { id = '' } = useParams();
  const trick = trickById(id);
  const settings = useSettings();
  const rc = useRCConnected();

  const flight = useMemo(() => (trick ? fly(trick.start, trick.segments, SAMPLE_EVERY) : null), [trick]);
  const timeline = flight?.timeline ?? null;
  const samples = useMemo(() => flight?.samples ?? [], [flight]);
  const defaultDiagram = useMemo(() => trick?.diagram ?? autoView(samples), [trick, samples]);

  const [mode, setMode] = useState<Mode>('watch');
  const [phase, setPhase] = useState<Phase>('countdown');
  const [countdown, setCountdown] = useState(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(0.5);
  const [viewMode, setViewMode] = useState<ViewMode>('diagram');
  const [diagram, setDiagram] = useState<SchematicView>(defaultDiagram);
  const [drill, setDrill] = useState<Drill | null>(null);
  const [liveGrades, setLiveGrades] = useState<Record<number, Grade>>({});
  const [result, setResult] = useState<RunResult | null>(null);
  const [traceView, setTraceView] = useState<TracePoint[]>([]);

  const frame = useRef<SceneFrame>({ ideal: { pos: [0, 2, 0], q: [0, 0, 0, 1], throttle: 0 } });
  const trace = useRef<TracePoint[]>([]);
  const lastSeg = useRef(-1);
  const timeRef = useRef(0);
  const cdRef = useRef(0);
  const [viewRef, viewSize] = useElementSize<HTMLDivElement>();

  useEffect(() => {
    setTime(0);
    timeRef.current = 0;
    setPlaying(true);
    setMode('watch');
    setDrill(null);
    setResult(null);
    setLiveGrades({});
    setTraceView([]);
    setDiagram(defaultDiagram);
    setViewMode('diagram');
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
          if (t >= timeline.duration) t = 0;
        }
      } else if (drill && phase === 'countdown') {
        t = drill.from;
        cdRef.current -= realDt;
        setCountdown(Math.ceil(cdRef.current));
        if (cdRef.current <= 0) setPhase('running');
      } else if (drill && phase === 'running') {
        t += dt;
        const sticks = getRC().sticks;
        trace.current.push({ t: Math.min(t, drill.to), sticks: { ...sticks } });
        // grade each step as soon as it finishes
        const si = timeline.segmentAt(Math.min(t, timeline.duration - 1e-6));
        const finished = t >= drill.to ? si : lastSeg.current !== si ? lastSeg.current : -1;
        if (finished >= 0) {
          const s = timeline.segments[finished];
          const pts = trace.current.filter((p) => p.t >= Math.max(s.t0, drill.scoreFrom) && p.t < s.t0 + s.d);
          if (pts.length > 3) {
            const frac = pts.filter((p) => isOnTarget(p.sticks, timeline.sticksAt(p.t), settings.mode)).length / pts.length;
            setLiveGrades((g) => ({ ...g, [finished]: gradeOf(frac) }));
          }
        }
        lastSeg.current = si;
        if (t >= drill.to) {
          t = drill.to;
          setResult(scoreRun(trace.current, timeline.sticksAt, timeline.segments, drill.scoreFrom, drill.to, settings.mode));
          setTraceView([...trace.current]);
          setPhase('done');
        }
      }

      timeRef.current = t;
      frame.current.ideal = poseAt(samples, t);
      setTime(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [trick, timeline, samples, mode, phase, playing, speed, drill, settings.mode]);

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

  const startDrill = (step: number | null) => {
    const segs = timeline.segments;
    const d: Drill =
      step === null
        ? { step: null, from: 0, scoreFrom: 0, to: timeline.duration }
        : {
            step,
            from: Math.max(0, segs[step].t0 - LEAD_IN),
            scoreFrom: segs[step].t0,
            to: segs[step].t0 + segs[step].d,
          };
    trace.current = [];
    lastSeg.current = -1;
    setDrill(d);
    setLiveGrades({});
    setResult(null);
    setTraceView([]);
    setMode('practice');
    cdRef.current = 3;
    setCountdown(3);
    setPhase('countdown');
    timeRef.current = d.from;
    setTime(d.from);
  };

  const stopPractice = () => {
    setMode('watch');
    setDrill(null);
    setResult(null);
    setLiveGrades({});
    setPlaying(true);
  };

  const segIdx = timeline.segmentAt(time);
  const idealPose = poseAt(samples, time);
  const seg = timeline.segments[segIdx];
  const target = timeline.sticksAt(time);
  const tier = tierOf(trick.difficulty);
  const idx = Math.max(0, Math.min(samples.length - 1, Math.floor(time * SAMPLES_PER_SEC) || 0));
  const cur = samples[idx];
  const kmh = Math.hypot(...cur.vel) * 3.6;
  const learned = settings.learned.includes(trick.id);
  const prereqs = trick.prerequisites.map(trickById).filter((t): t is NonNullable<typeof t> => !!t);
  const unlocks = TRICKS.filter((t) => t.prerequisites.includes(trick.id));
  const sub = subOf(seg);
  const practicing = mode === 'practice';
  const showSticks = practicing || viewMode === 'sticks';
  const weakest = result?.steps.length ? [...result.steps].sort((a, b) => a.onTarget - b.onTarget)[0] : null;

  return (
    <div className="trick-page" style={{ ['--tier' as string]: tier.color }}>
      {/* ================= player ================= */}
      <section className={`player ${practicing ? 'practicing' : ''}`}>
        <div className="player-top">
          <Link to="/" className="icon-btn" aria-label="All tricks">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </Link>
          <h1 className="player-name">{trick.name}</h1>
          <Difficulty value={trick.difficulty} showLabel={false} />
          <div className="player-top-right">
            {practicing ? (
              <span className="practice-tag">
                {drill?.step === null ? 'Practice · whole trick' : `Practice · step ${pad2((drill?.step ?? 0) + 1)}`}
              </span>
            ) : (
              <div className="seg-group" role="tablist" aria-label="View">
                <button className={viewMode === 'sticks' ? 'on' : ''} onClick={() => setViewMode('sticks')}>
                  Sticks
                </button>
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
            )}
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
          {showSticks ? (
            viewSize.w > 0 && (
              <LiveTrainer
                sticksAt={timeline.sticksAt}
                time={time}
                duration={timeline.duration}
                mode={settings.mode}
                width={viewSize.w}
                height={viewSize.h}
                insetTop={viewSize.w < 640 ? 118 : 150}
              />
            )
          ) : viewMode === 'diagram' ? (
            viewSize.w > 0 && (
              <Schematic
                samples={samples}
                scene={trick.scene}
                gateAt={trick.gateAt}
                view={diagram}
                progress={idx}
                pose={idealPose}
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
                frame={frame}
                camMode={viewMode === 'fpv' ? 'fpv' : 'chase'}
                scene={trick.scene}
                gateAt={trick.gateAt}
              />
            </ErrorBoundary>
          ) : (
            <div className="scene-fallback">
              <b>WebGL is turned off in this browser.</b>
            </div>
          )}

          {/* small flight diagram while the big sticks take the stage */}
          {showSticks && viewSize.w >= 720 && (
            <div className="mini-diagram">
              <Schematic
                samples={samples}
                scene={trick.scene}
                gateAt={trick.gateAt}
                view={diagram}
                progress={idx}
                pose={idealPose}
                width={220}
                height={130}
                thumb
              />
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
          {showSticks ? (
            practicing && phase === 'running' && <OnTargetPill target={target} mode={settings.mode} />
          ) : (
            viewMode !== 'fpv' && <div className="view-stats">
              {kmh.toFixed(0)} km/h · {cur.pos[1].toFixed(1)} m
            </div>
          )}

          {practicing && phase === 'countdown' && (
            <div className="countdown-pill">
              <b>{countdown}</b>
              <span>{rc.connected ? 'Sticks on the orange dots' : 'No radio: watch only'}</span>
            </div>
          )}
          {practicing && phase === 'done' && result && (
            <div className="overlay">
              <div className="result-card">
                <div className="result-top">
                  <div>
                    <div className="result-big">{Math.round(result.onTarget * 100)}%</div>
                    <div className="muted small">of the time on target</div>
                  </div>
                  <div className={`timing ${Math.abs(result.lagMs) <= 40 ? 'ok' : ''}`}>
                    {/* timing is only meaningful when you were mostly following the sticks */}
                    <b>{result.onTarget >= 0.5 ? timingText(result.lagMs) : '—'}</b>
                    <span className="muted small">{result.onTarget >= 0.5 ? 'your timing' : 'follow closer to measure timing'}</span>
                  </div>
                </div>
                <ol className="result-steps">
                  {result.steps.map((r) => (
                    <li key={r.index}>
                      <span className="rs-num">{pad2(r.index + 1)}</span>
                      <span className="rs-title">{timeline.segments[r.index].title}</span>
                      <span className={`grade ${r.grade}`}>{GRADE_TEXT[r.grade]}</span>
                      <button className="rs-drill" onClick={() => startDrill(r.index)} title="Drill this step">
                        Drill
                      </button>
                    </li>
                  ))}
                </ol>
                <div className="row center">
                  <button className="btn btn-primary" onClick={() => startDrill(drill?.step ?? null)}>
                    Again
                  </button>
                  {weakest && weakest.grade !== 'perfect' && drill?.step === null && (
                    <button className="btn" onClick={() => startDrill(weakest.index)}>
                      Drill weakest step
                    </button>
                  )}
                  {drill?.step !== null && (
                    <button className="btn" onClick={() => startDrill(null)}>
                      Whole trick
                    </button>
                  )}
                  <button className="btn" onClick={stopPractice}>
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
              <span className="rec-dot" aria-label="Practicing" />
            )}
            <div className="timeline">
              {timeline.segments.map((s, i) => {
                const fill = i < segIdx ? 1 : i > segIdx ? 0 : Math.min(1, (time - s.t0) / s.d);
                const g = liveGrades[i];
                const inDrill = !drill || drill.step === null || drill.step === i;
                return (
                  <button
                    key={i}
                    className={`${i === segIdx ? 'active' : ''} ${g ? `g-${g}` : ''} ${inDrill ? '' : 'dim'}`}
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
                  <button key={s} className={speed === s ? 'on' : ''} onClick={() => setSpeed(s)} disabled={phase === 'running' && practicing}>
                    {s}×
                  </button>
                ))}
              </div>
              {practicing ? (
                <button className="btn btn-sm" onClick={stopPractice}>
                  Stop
                </button>
              ) : rc.connected ? (
                <button className="btn btn-sm btn-primary" onClick={() => startDrill(null)}>
                  Practice
                </button>
              ) : (
                <Link to="/controller" className="btn btn-sm" title="Connect your radio to practice">
                  Practice
                </Link>
              )}
            </div>
          </div>
          {!showSticks && (
            <div className="dock-sticks">
              <DockSticks target={target} mode={settings.mode} />
              <button className="mode-toggle" onClick={() => settings.setMode(settings.mode === 2 ? 1 : 2)} title="Switch stick mode">
                M{settings.mode}
              </button>
            </div>
          )}
          {showSticks && (
            <button className="mode-toggle solo" onClick={() => settings.setMode(settings.mode === 2 ? 1 : 2)} title="Switch stick mode">
              Mode {settings.mode}
            </button>
          )}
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
            {trick.source && (
              <a className="enc-src trick-source" href={SOURCES[trick.source].url} target="_blank" rel="noreferrer">
                Definition: {SOURCES[trick.source].name} ↗
              </a>
            )}
          </div>
        </div>
        <details className="graph-details" open={!!traceView.length || undefined}>
          <summary>Stick input graph</summary>
          <ChannelGraph timeline={timeline} time={time} live={traceView.length ? traceView : undefined} height={168} onSeek={mode === 'watch' ? seek : undefined} />
        </details>
      </section>
    </div>
  );
}
