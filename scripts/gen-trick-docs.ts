// Generates the trick reference for the docs site: one page per trick (stick inputs per step, sampled
// from the flown simulation) plus an index and the sidebar. Output goes to docs/tricks/ and
// docs/.vitepress/tricks-sidebar.json; both are generated, so don't edit them by hand.
// Usage: npm run docs:tricks
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { TRICKS, TIERS, tierOf, type Trick } from '../src/data/tricks.ts';
import { SOURCES } from '../src/data/catalog.ts';
import { fly } from '../src/sim/fly.ts';

const APP = 'https://horizonrl.github.io/stick-craft/';
const OUT = new URL('../docs/tricks/', import.meta.url);
const byId = new Map(TRICKS.map((t) => [t.id, t]));
const sorted = [...TRICKS].sort((a, b) => a.difficulty - b.difficulty || a.name.localeCompare(b.name));

const pct = (v: number) => Math.round(Math.abs(v) * 100);
const axis = (v: number, neg: string, pos: string) => (Math.abs(v) < 0.05 ? '·' : `${pct(v)}% ${v < 0 ? neg : pos}`);
const esc = (s: string) => s.replace(/\|/g, '\|').replace(/</g, '&lt;');
const pips = (d: number) => '●'.repeat(d) + '○'.repeat(10 - d);
const tagList = (t: Trick) => t.tags.map((x) => `\`${x}\``).join(' ');

function page(t: Trick) {
  const { timeline } = fly(t.start, t.segments, 4);
  const rows = timeline.segments.map((s, i) => {
    const st = timeline.sticksAt(s.t0 + s.d * 0.6);
    return `| ${i + 1} | **${esc(s.title ?? '')}**<br>${esc(s.label ?? '')} | ${s.d.toFixed(2)} s | ${pct(st.throttle)}% | ${axis(st.yaw, 'left', 'right')} | ${axis(st.pitch, 'back', 'fwd')} | ${axis(st.roll, 'left', 'right')} |`;
  });
  const link = (id: string) => {
    const p = byId.get(id);
    return p ? `[${p.name}](./${id})` : id;
  };
  const src = t.source ? SOURCES[t.source] : undefined;
  return `---
title: ${JSON.stringify(t.name)}
description: ${JSON.stringify(t.summary)}
outline: false
pageClass: trick-page
---

# ${t.name}

<p class="trick-meta"><span class="tier" style="--tier:${tierOf(t.difficulty).color}">${tierOf(t.difficulty).name}</span> <span class="pips">${pips(t.difficulty)}</span> ${t.difficulty}/10</p>

${t.aka?.length ? `*Also called: ${t.aka.join(', ')}*\n\n` : ''}${tagList(t)}

${t.description}

<a class="open-in-app" href="${APP}#/trick/${t.id}" target="_blank" rel="noopener">Open in Stickcraft →</a>

## Stick inputs

Mode 2 sticks, sampled from the simulated flight. Throttle is 0–100%; yaw, pitch and roll are deflection from centre.

| # | Step | Time | Throttle | Yaw | Pitch | Roll |
|---|------|-----:|---------:|-----|-------|------|
${rows.join('\n')}

Total: ${timeline.duration.toFixed(2)} s. Starts at ${t.start.altitude} m${t.start.speed ? `, ${Math.abs(t.start.speed)} m/s ${t.start.speed < 0 ? 'backwards' : 'forward'}` : ', from a hover'}.

${t.tips.length ? `## Tips\n\n${t.tips.map((x) => `- ${x}`).join('\n')}\n` : ''}
${t.mistakes.length ? `## Watch out for\n\n${t.mistakes.map((x) => `- ${x}`).join('\n')}\n` : ''}
${t.prerequisites.length ? `## Learn first\n\n${t.prerequisites.map((x) => `- ${link(x)}`).join('\n')}\n` : ''}
${src ? `## Source\n\nDefinition from [${src.name}](${src.url}).\n` : ''}`;
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const t of TRICKS) writeFileSync(new URL(`${t.id}.md`, OUT), page(t));

const index = `---
title: Trick reference
description: Every trick in Stickcraft with its stick inputs, step by step.
---

# Trick reference

All ${TRICKS.length} tricks, easiest first. Each page lists the stick inputs for every step; open any of them in Stickcraft to watch it fly and practise it with your radio.

${TIERS.map((tier) => {
  const list = sorted.filter((t) => tierOf(t.difficulty).name === tier.name);
  return `## ${tier.name} <Badge type="info" text="${list.length}" />

| Trick | Difficulty | Tags | What it is |
|-------|-----------|------|------------|
${list.map((t) => `| [${t.name}](./${t.id}) | ${t.difficulty}/10 | ${tagList(t)} | ${esc(t.summary)} |`).join('\n')}
`;
}).join('\n')}`;
writeFileSync(new URL('index.md', OUT), index);

const sidebar = [
  { text: 'All tricks', link: '/tricks/' },
  ...TIERS.map((tier) => ({
    text: tier.name,
    collapsed: true,
    items: sorted.filter((t) => tierOf(t.difficulty).name === tier.name).map((t) => ({ text: t.name, link: `/tricks/${t.id}` })),
  })),
];
writeFileSync(new URL('../docs/.vitepress/tricks-sidebar.json', import.meta.url), JSON.stringify(sidebar, null, 2));
console.log(`wrote ${TRICKS.length} trick pages`);
