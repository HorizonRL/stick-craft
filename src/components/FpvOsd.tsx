import { useEffect, useRef, type MutableRefObject } from 'react';
import type { SceneFrame } from './DroneScene.tsx';

/**
 * Goggle-style OSD drawn over the FPV view: recording dot and flight timer, battery, crosshair,
 * altitude, ground speed and a throttle bar. Values are written straight to the DOM every frame
 * (no React re-render).
 */
export function FpvOsd({ frame }: { frame: MutableRefObject<SceneFrame> }) {
  const time = useRef<HTMLSpanElement>(null);
  const volt = useRef<HTMLSpanElement>(null);
  const alt = useRef<HTMLSpanElement>(null);
  const spd = useRef<HTMLSpanElement>(null);
  const thr = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    let sag = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      const p = frame.current.ideal;
      const t = p.t ?? 0;
      const v = p.vel ? Math.hypot(p.vel[0], p.vel[1], p.vel[2]) : 0;
      // the pack sags under throttle and recovers when you let off
      sag += ((p.throttle ?? 0) * 1.6 - sag) * Math.min(1, dt * 6);
      const m = Math.floor(t / 60);
      const s = t - m * 60;
      if (time.current) time.current.textContent = `${m}:${s.toFixed(1).padStart(4, '0')}`;
      if (volt.current) volt.current.textContent = `${(16.6 - sag - t * 0.01).toFixed(1)}V`;
      if (alt.current) alt.current.textContent = `${p.pos[1].toFixed(1)}`;
      if (spd.current) spd.current.textContent = `${Math.round(v * 3.6)}`;
      const pct = Math.round(Math.max(0, Math.min(1, p.throttle)) * 100);
      if (thr.current) thr.current.textContent = `${pct}`;
      if (bar.current) bar.current.style.transform = `scaleX(${pct / 100})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [frame]);

  return (
    <div className="osd" aria-hidden>
      <div className="osd-tr">
        <span className="osd-rec">
          <i /> REC <span ref={time}>0:00.0</span>
        </span>
        <span>
          <span ref={volt}>16.6V</span> <em>4S</em>
        </span>
      </div>
      <svg className="osd-cross" viewBox="-20 -10 40 20">
        <path d="M-18 0 H-6 M6 0 H18 M0 -6 V-2 M0 2 V6" />
        <circle r="1.2" />
      </svg>
      <div className="osd-bl">
        <em>ALT</em> <span ref={alt}>0.0</span>
        <em>m</em>
      </div>
      <div className="osd-bc">
        <em>THR</em> <span ref={thr}>0</span>
        <em>%</em>
        <div className="osd-bar">
          <div ref={bar} />
        </div>
      </div>
      <div className="osd-br">
        <span ref={spd}>0</span> <em>km/h</em>
      </div>
    </div>
  );
}
