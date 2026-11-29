import { tierOf } from '../data/tricks.ts';

export function Difficulty({ value, showLabel = true }: { value: number; showLabel?: boolean }) {
  const tier = tierOf(value);
  return (
    <span className="difficulty" style={{ ['--tier' as string]: tier.color }}>
      <span className="pips">
        {Array.from({ length: 10 }, (_, i) => (
          <i key={i} className={i < value ? 'on' : ''} />
        ))}
      </span>
      {showLabel && (
        <span className="tier-name">
          {tier.name} · {value}
        </span>
      )}
    </span>
  );
}
