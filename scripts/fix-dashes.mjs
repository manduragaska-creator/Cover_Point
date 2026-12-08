/**
 * One-off cleanup: replace long dashes (em/en dash) with plain punctuation.
 * Long dashes are a strong signal that copy was machine generated, so this
 * project avoids them entirely.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const REPLACEMENTS = [
  // --- user facing copy ---
  ['</span> — pre-filled with', '</span>, pre-filled with'],
  ['band — the "closure" strip', 'band, the "closure" strip'],
  ['already uses — Abella keeps', 'already uses. Abella keeps'],
  ['on any board — when a status', 'on any board. When a status'],
  ['No boards yet — create your first one.', 'No boards yet. Create your first one.'],
  ['— {a.payload.column}', ', {a.payload.column}'],
  ['it — automatically.', 'it automatically.'],
  ['— <span className="font-semibold">{a.payload.column}</span>', ', <span className="font-semibold">{a.payload.column}</span>'],
  ['> — {a.payload.name}</span>', '>, {a.payload.name}</span>'],
  ['you work — and how your agents', 'you work and how your agents'],
  ['one place — so nothing ships late', 'one place, so nothing ships late'],
  ["'Spring launch — hero film'", "'Spring launch: hero film'"],
  ["'Hiring — Product Designer'", "'Hiring: Product Designer'"],
  ["'Priya N. — Staff Designer'", "'Priya N., Staff Designer'"],
  ["'Marco L. — Product Designer'", "'Marco L., Product Designer'"],
  ["'Ayana K. — UX Researcher'", "'Ayana K., UX Researcher'"],
  ['reports back — with a full audit trail.', 'reports back, with a full audit trail.'],
  ['dependency — visible to leadership', 'dependency, visible to leadership'],
  ['your work — on one beautiful platform.', 'your work on one beautiful platform.'],
  ['asynchronously — keep the field in sync', 'asynchronously, so keep the field in sync'],
  ['text-ink-300">—</span>', 'text-ink-300">-</span>'],

  // --- server ---
  ['/* Board 1 — Website Redesign */', '/* Board 1: Website Redesign */'],
  ['/* Board 2 — Q1 Content Calendar */', '/* Board 2: Q1 Content Calendar */'],
  ['/* Board 3 — Sales Pipeline */', '/* Board 3: Sales Pipeline */'],
  ['/* Board 4 — Team Rituals */', '/* Board 4: Team Rituals */'],
  ['marketing site — new IA', 'marketing site with a new IA'],
  ['every week — planned', 'every week, planned'],
  ["'Customer story — Northwind'", "'Customer story: Northwind'"],
  ['are done — summary is in the doc.', 'are done, summary is in the doc.'],
  ['was busy — running on', 'was busy, running on'],
  ['is busy — trying ${port + 1}…', 'is busy, trying ${port + 1}...'],
  ['(tried ${port}–${port + 10})', '(tried ${port} to ${port + 10})'],

  // --- html / title ---
  ['Abella — The AI workspace', 'Abella | The AI workspace'],
  ['Abella — the AI workspace', 'Abella | the AI workspace'],

  // --- README ---
  ['**The AI workspace for people and agents** — a full-stack', '**The AI workspace for people and agents**, a full-stack'],
  ['Vite dev client — open this in dev mode', 'Vite dev client, open this in dev mode'],
  ['is therefore safe — the second instance', 'is therefore safe, the second instance'],
  ['- **Scrolling logo marquee** — the Fortune 500 strip', '- **Scrolling logo marquee**: the Fortune 500 strip'],
  ['- **Full-bleed closing marquee** — huge', '- **Full-bleed closing marquee**: huge'],
  ['Live dashboard — stat cards', 'Live dashboard: stat cards'],
  ['The core surface — see below', 'The core surface, see below'],
  ['- **Views** — Table,', '- **Views**: Table,'],
  ['- **Groups** — collapsible', '- **Groups**: collapsible'],
  ['- **Columns** — 10 types', '- **Columns**: 10 types'],
  ['- **Filtering** — per-column', '- **Filtering**: per-column'],
  ['- **Group by** — regroup', '- **Group by**: regroup'],
  ['- **Sort** — ascending', '- **Sort**: ascending'],
  ['- **Drag & drop** — move items', '- **Drag & drop**: move items'],
  ['- **Item drawer** — all column values', '- **Item drawer**: all column values'],
  ['- **Activity feed** — every change', '- **Activity feed**: every change'],
  ['- **Automations** — trigger on status', '- **Automations**: trigger on status'],
  ['**Server** — Node 24', '**Server**: Node 24'],
  ['**Client** — React 18', '**Client**: React 18'],
  ['was deliberately avoided — it needs', 'was deliberately avoided. It needs'],
];

const TARGETS = [
  'server/src',
  'web/src',
  'web/index.html',
  'README.md',
];

const EXT = new Set(['.js', '.ts', '.tsx', '.css', '.html', '.md']);

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (EXT.has(path.extname(entry.name))) yield full;
  }
}

let changedFiles = 0;
let changedSpots = 0;

for (const target of TARGETS) {
  const abs = path.join(root, target);
  if (!fs.existsSync(abs)) continue;
  const files = fs.statSync(abs).isDirectory() ? walk(abs) : [abs];
  for (const file of files) {
    const original = fs.readFileSync(file, 'utf8');
    let next = original;
    for (const [from, to] of REPLACEMENTS) {
      if (!next.includes(from)) continue;
      const parts = next.split(from);
      changedSpots += parts.length - 1;
      next = parts.join(to);
    }
    // Ellipsis is the same family of "smart typography" signals, so normalise it too.
    if (next.includes('\u2026')) {
      const parts = next.split('\u2026');
      changedSpots += parts.length - 1;
      next = parts.join('...');
    }
    if (next !== original) {
      fs.writeFileSync(file, next, 'utf8');
      changedFiles += 1;
      console.log('updated', path.relative(root, file));
    }
  }
}

console.log(`\n${changedSpots} replacement(s) across ${changedFiles} file(s)\n`);

// Report anything left behind
const leftovers = [];
for (const target of TARGETS) {
  const abs = path.join(root, target);
  if (!fs.existsSync(abs)) continue;
  const files = fs.statSync(abs).isDirectory() ? walk(abs) : [abs];
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    text.split('\n').forEach((line, i) => {
      if (/[\u2014\u2013\u2012\u2015\u2026]/.test(line)) {
        leftovers.push(`${path.relative(root, file)}:${i + 1}: ${line.trim()}`);
      }
    });
  }
}

if (leftovers.length) {
  console.log('REMAINING long dashes / ellipses:');
  leftovers.forEach((l) => console.log('  ' + l));
} else {
  console.log('No long dashes or ellipsis characters remain.');
}
