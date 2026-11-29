import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ALL_TAGS, TIERS, TRICKS, tierOf, type Tag } from '../data/tricks.ts';
import { buildTimeline } from '../sim/timeline.ts';
import { simulate, type Sample } from '../sim/flight.ts';
import { Schematic, autoView } from '../components/Schematic.tsx';
import { Difficulty } from '../components/Difficulty.tsx';
import { useSettings } from '../state/settings.ts';

const ORDERED = [...TRICKS].sort((a, b) => a.difficulty - b.difficulty);
const PATHS = new Map<string, Sample[]>(
  ORDERED.map((t) => {
    const tl = buildTimeline(t.segments);
    return [t.id, simulate(t.start, tl.duration, tl.sticksAt, 8)];
  }),
);
const pad2 = (n: number) => String(n).padStart(2, '0');

export function Library() {
  const [tags, setTags] = useState<Tag[]>([]);
  const [query, setQuery] = useState('');
  const [hideLearned, setHideLearned] = useState(false);
  const { learned } = useSettings();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ORDERED.filter((t) => tags.every((tag) => t.tags.includes(tag)))
      .filter((t) => !hideLearned || !learned.includes(t.id))
      .filter(
        (t) =>
          !q ||
          t.name.toLowerCase().includes(q) ||
          t.aka?.some((a) => a.toLowerCase().includes(q)) ||
          t.summary.toLowerCase().includes(q),
      );
  }, [tags, query, hideLearned, learned]);

  const toggle = (tag: Tag) => setTags((cur) => (cur.includes(tag) ? cur.filter((x) => x !== tag) : [...cur, tag]));
  const pct = Math.round((learned.length / TRICKS.length) * 100);

  return (
    <div className="library">
      <section className="hero">
        <h1>
          Every trick. <span className="accent">Stick by stick.</span>
        </h1>
        <div className="hero-progress" title="Tricks marked as learned">
          <div className="ring" style={{ ['--p' as string]: `${pct}%` }}>
            <b>{learned.length}</b>
          </div>
          <span>
            of {TRICKS.length}
            <br />
            learned
          </span>
        </div>
      </section>

      <section className="filters">
        <div className="search-wrap">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            className="search"
            placeholder="Search tricks"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search tricks"
          />
        </div>
        <div className="chips">
          {ALL_TAGS.map((tag) => (
            <button key={tag} className={`chip ${tags.includes(tag) ? 'on' : ''}`} onClick={() => toggle(tag)}>
              {tag}
            </button>
          ))}
        </div>
        <label className="check">
          <input type="checkbox" checked={hideLearned} onChange={(e) => setHideLearned(e.target.checked)} />
          Hide learned
        </label>
      </section>

      {TIERS.map((tier) => {
        const list = filtered.filter((t) => tierOf(t.difficulty).name === tier.name);
        if (!list.length) return null;
        return (
          <section key={tier.name} className="tier-section" style={{ ['--tier' as string]: tier.color }}>
            <div className="tier-head">
              <h2>{tier.name}</h2>
              <span className="tier-line" />
            </div>
            <div className="grid">
              {list.map((t) => {
                const samples = PATHS.get(t.id)!;
                const n = ORDERED.indexOf(t) + 1;
                return (
                  <Link key={t.id} to={`/trick/${t.id}`} className="card">
                    <div className="card-thumb">
                      <Schematic samples={samples} scene={t.scene} gateAt={t.gateAt} view={t.diagram ?? autoView(samples)} thumb width={320} height={170} />
                      <span className="card-num">#{pad2(n)}</span>
                      {learned.includes(t.id) && (
                        <span className="learned-badge" aria-label="Learned">
                          ✓
                        </span>
                      )}
                    </div>
                    <div className="card-body">
                      <h3>{t.name}</h3>
                      <Difficulty value={t.difficulty} showLabel={false} />
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
      {!filtered.length && <p className="muted empty">No tricks match those filters.</p>}
    </div>
  );
}
