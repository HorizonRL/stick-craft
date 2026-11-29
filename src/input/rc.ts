import { useEffect, useState } from 'react';
import type { Sticks } from '../sim/flight.ts';

/**
 * Radio controller input via the browser Gamepad API.
 * Most FPV radios (DJI FPV Remote Controller 3, EdgeTX/OpenTX radios, etc.) appear as a USB joystick
 * when plugged into a computer, so the browser sees them as a "gamepad" with axes.
 */

export type Channel = 'throttle' | 'yaw' | 'pitch' | 'roll';
export const CHANNELS: Channel[] = ['throttle', 'yaw', 'pitch', 'roll'];

export interface AxisMap {
  axis: number;
  min: number;
  max: number;
  invert: boolean;
}

export type Calibration = Record<Channel, AxisMap>;

export interface RCState {
  connected: boolean;
  name: string;
  index: number;
  axes: number[];
  sticks: Sticks;
  calibrated: boolean;
}

const STORAGE_KEY = 'stickcraft.calibration.v1';
const LEGACY_KEY = 'fpvuni.calibration.v1';

const DEFAULT_CAL: Calibration = {
  roll: { axis: 0, min: -1, max: 1, invert: false },
  pitch: { axis: 1, min: -1, max: 1, invert: true },
  throttle: { axis: 2, min: -1, max: 1, invert: false },
  yaw: { axis: 3, min: -1, max: 1, invert: false },
};

function loadCal(): { cal: Calibration; calibrated: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_KEY);
    if (raw) return { cal: JSON.parse(raw), calibrated: true };
  } catch {
    /* storage unavailable */
  }
  return { cal: DEFAULT_CAL, calibrated: false };
}

let { cal, calibrated } = loadCal();

export function getCalibration() {
  return cal;
}

export function saveCalibration(next: Calibration) {
  cal = next;
  calibrated = true;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

export function resetCalibration() {
  cal = DEFAULT_CAL;
  calibrated = false;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

const DEADBAND = 0.02;

function mapAxis(raw: number, m: AxisMap, centered: boolean): number {
  const span = m.max - m.min || 2;
  let n = (raw - m.min) / span; // 0..1
  if (m.invert) n = 1 - n;
  n = Math.max(0, Math.min(1, n));
  if (!centered) return n;
  let c = n * 2 - 1;
  if (Math.abs(c) < DEADBAND) c = 0;
  return c;
}

export function axesToSticks(axes: number[], c: Calibration = cal): Sticks {
  const get = (ch: Channel) => axes[c[ch].axis] ?? 0;
  return {
    throttle: mapAxis(get('throttle'), c.throttle, false),
    yaw: mapAxis(get('yaw'), c.yaw, true),
    pitch: mapAxis(get('pitch'), c.pitch, true),
    roll: mapAxis(get('roll'), c.roll, true),
  };
}

const EMPTY: RCState = {
  connected: false,
  name: '',
  index: -1,
  axes: [],
  sticks: { throttle: 0, yaw: 0, pitch: 0, roll: 0 },
  calibrated,
};

let state: RCState = EMPTY;
let preferredIndex: number | null = null;
const listeners = new Set<() => void>();
let running = false;

function pickPad(): Gamepad | null {
  const pads = (navigator.getGamepads?.() ?? []).filter(Boolean) as Gamepad[];
  if (!pads.length) return null;
  if (preferredIndex !== null) {
    const p = pads.find((g) => g.index === preferredIndex);
    if (p) return p;
  }
  // prefer something that looks like a radio over a regular game controller
  return pads.find((g) => /dji|radio|edgetx|opentx|frsky|radiomaster|jumper|tbs|fpv|rc/i.test(g.id)) ?? pads[0];
}

function poll() {
  const pad = pickPad();
  if (pad) {
    const axes = Array.from(pad.axes);
    state = {
      connected: true,
      name: pad.id,
      index: pad.index,
      axes,
      sticks: axesToSticks(axes),
      calibrated,
    };
  } else if (state.connected) {
    state = { ...EMPTY, calibrated };
  }
  listeners.forEach((l) => l());
  requestAnimationFrame(poll);
}

function ensureRunning() {
  if (running || typeof window === 'undefined') return;
  running = true;
  requestAnimationFrame(poll);
}

export function getRC(): RCState {
  ensureRunning();
  return state;
}

export function setPreferredPad(index: number | null) {
  preferredIndex = index;
}

export function listPads(): Gamepad[] {
  return (navigator.getGamepads?.() ?? []).filter(Boolean) as Gamepad[];
}

/** Re-renders every animation frame while mounted. Use only in small components. */
export function useRC(): RCState {
  const [s, setS] = useState(getRC);
  useEffect(() => {
    ensureRunning();
    const l = () => setS(state);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return s;
}

/** Re-renders only when connection status changes. */
export function useRCConnected(): { connected: boolean; name: string; calibrated: boolean } {
  const [s, setS] = useState(() => ({ connected: state.connected, name: state.name, calibrated }));
  useEffect(() => {
    ensureRunning();
    const l = () =>
      setS((prev) =>
        prev.connected === state.connected && prev.name === state.name && prev.calibrated === calibrated
          ? prev
          : { connected: state.connected, name: state.name, calibrated },
      );
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return s;
}
