import { useEffect, useState } from 'react';

/** Small persisted store: stick mode + learned tricks. */

export type StickMode = 1 | 2;

interface Settings {
  mode: StickMode;
  learned: string[];
}

const KEY = 'stickcraft.settings.v1';
const LEGACY_KEY = 'fpvuni.settings.v1';

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY);
    if (raw) return { mode: 2, learned: [], ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return { mode: 2, learned: [] };
}

let settings = load();
const listeners = new Set<() => void>();

function set(next: Partial<Settings>) {
  settings = { ...settings, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function useSettings() {
  const [s, setS] = useState(settings);
  useEffect(() => {
    const l = () => setS(settings);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return {
    ...s,
    setMode: (mode: StickMode) => set({ mode }),
    toggleLearned: (id: string) =>
      set({
        learned: settings.learned.includes(id)
          ? settings.learned.filter((x) => x !== id)
          : [...settings.learned, id],
      }),
  };
}
