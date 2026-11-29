import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ALL_TAGS, TIERS, TRICKS, tierOf, type Tag } from '../data/tricks.ts';
import { fly } from '../sim/fly.ts';
import type { Sample } from '../sim/flight.ts';
import { Schematic, autoView } from '../components/Schematic.tsx';
import { Difficulty } from '../components/Difficulty.tsx';
import { useSettings } from '../state/settings.ts';
import { CATALOG, SOURCES, type CatalogEntry } from '../data/catalog.ts';

const ORDERED = [...TRICKS].sort((a, b) => a.difficulty - b.difficulty);
const PATHS = new Map<string, Sample[]>(
  ORDERED.map((t) => {
    return [t.id, fly(t.start, t.segments, 8).samples];
  }),
);
const pad2 = (n: number) => String(n).padStart(2, '0');
const FAMILY_ORDER = [
  'Open Air', 'Powerloops', 'Maverick Loops', 'Matty Flips', 'Split S', 'Pole Dancing', 'Jump Ropes', 'Rewinds',
  'Gaps', 'Proximity', 'Wall Tricks', 'Contact', 'Miscellaneous', 'Race elements', 'Cinematic shots', 'Community',
];
const LEVEL_COLOR: Record<string, string> = {
  Beginner: '#3ddc97', Novice: '#4cc9f0', Intermediate: '#f9c74f', Advanced: '#f8961e', Master: '#f94144',
};

function EncyclopediaEntry({ e }: { e: CatalogEntry }) {
  const src = SOURCES[e.source];
  return (
    <details className="enc-entry" style={{ ['--lvl' as string]: e.level ? LEVEL_COLOR[e.level] : 'var(--line-2)' }}>
      <summary>
        <i className="enc-dot" />
        <span className="enc-name">{e.name}</span>
        {e.level && <span className="enc-level">{e.level}</span>}
      </summary>
      <div className="enc-body">
        <p>{e.description ?? 'Only a name and a video title so far: no written definition in any source we found.'}</p>
        {e.contact && <p className="muted small">Touches a surface, so it can’t be shown as a stick breakdown here.</p>}
        <a href={src.url} target="_blank" rel="noreferrer" className="enc-src">
          Source: {src.name} ↗
        </a>
      </div>
    </details>
  );
}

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

  const encyclopedia = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CATALOG.filter((e) => tags.every((tag) => e.tags.includes(tag))).filter(
      (e) => !q || e.name.toLowerCase().includes(q) || e.description?.toLowerCase().includes(q) || e.family.toLowerCase().includes(q),
    );
  }, [tags, query]);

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
      {!filtered.length && !encyclopedia.length && <p className="muted empty">No tricks match those filters.</p>}

      {encyclopedia.length > 0 && (
        <section className="encyclopedia">
          <div className="tier-head">
            <h2>Still undefined</h2>
            <span className="tier-range">{encyclopedia.length} names with no definition yet</span>
            <span className="tier-line" />
          </div>
          <p className="muted enc-intro">
            These names appear in the community trick index only as video titles, with no written definition anywhere we
            could find. We won’t guess at their stick inputs. Know how one is flown? It gets a full breakdown.
          </p>
          <div className="enc-families">
            {FAMILY_ORDER.map((fam) => {
              const list = encyclopedia.filter((e) => e.family === fam);
              if (!list.length) return null;
              return (
                <div key={fam} className="enc-family">
                  <h3>
                    {fam} <span>{list.length}</span>
                  </h3>
                  {list.map((e) => (
                    <EncyclopediaEntry key={e.name} e={e} />
                  ))}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
