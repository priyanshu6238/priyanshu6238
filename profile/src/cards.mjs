// SVG card renderers. Each card is rendered twice, once per theme.
// Fonts (SIL OFL, see profile/assets/fonts/LICENSE.md) are embedded so the cards look the same everywhere.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const fontDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'fonts');
const font = (family, file, weight) =>
  `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(path.join(fontDir, file)).toString('base64')}) format('woff2')}`;
const FONTS = [
  font('PSDisplay', 'display-700.woff2', 700),
  font('PSSans', 'sans-500.woff2', 500),
  font('PSSans', 'sans-700.woff2', 700),
  font('PSMono', 'mono-500.woff2', 500),
].join('');

export const THEMES = {
  dark: {
    card: '#101318', line: '#20252e', text: '#f3f1ec', muted: '#9a9fa8', faint: '#5d636d',
    accent: '#ff7849', onAccent: '#1a0c05', blue: '#7cc4ff', blueCard: '#0f1d3a', blueLine: '#1d3363',
    chip: '#181c23', dot: '#2a3039',
    heat: ['#181c23', '#5a2a1c', '#9c4227', '#d95e36', '#ff7849'],
  },
  light: {
    card: '#ffffff', line: '#e7e4de', text: '#16130f', muted: '#68625a', faint: '#a8a299',
    accent: '#f2602d', onAccent: '#ffffff', blue: '#1f5fd1', blueCard: '#eaf2ff', blueLine: '#cfe0fb',
    chip: '#f4f2ee', dot: '#e3dfd8',
    heat: ['#efece7', '#ffd6c4', '#ffa77f', '#f9783f', '#d94b18'],
  },
};

const DISPLAY = `'PSDisplay','Arial Black',sans-serif`;
const SANS = `'PSSans','Segoe UI',Helvetica,Arial,sans-serif`;
const MONO = `'PSMono',Consolas,monospace`;
const M = 6; // outer margin so cards tile with a gap

export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = n => Number(n).toLocaleString('en-US');
const RATIO = { sans: 0.56, mono: 0.6, display: 0.6 };
const textW = (s, size, kind = 'sans') => String(s).length * size * RATIO[kind];

function clip(s, maxW, size, kind = 'sans') {
  s = String(s);
  if (textW(s, size, kind) <= maxW) return s;
  const n = Math.max(1, Math.floor(maxW / (size * RATIO[kind])) - 1);
  return s.slice(0, n).trimEnd() + '…';
}

function wrap(s, maxW, size, lines = 2) {
  const out = [''];
  for (const w of String(s).split(/\s+/)) {
    const cur = out[out.length - 1];
    const next = cur ? `${cur} ${w}` : w;
    if (textW(next, size) <= maxW || !cur) out[out.length - 1] = next;
    else out.push(w);
  }
  if (out.length > lines) { out.length = lines; out[lines - 1] = clip(out[lines - 1] + ' …', maxW, size); }
  return out;
}

function ago(iso, now) {
  const d = Math.floor((now - new Date(iso)) / 86400000);
  if (d < 1) return 'today';
  if (d < 30) return `${d}d ago`;
  if (d < 365) return `${Math.floor(d / 30)}mo ago`;
  return `${Math.floor(d / 365)}y ago`;
}

const t = (x, y, s, { size = 14, fill, weight = 500, kind = 'sans', anchor = 'start', ls, cls, delay } = {}) =>
  `<text x="${x}" y="${y}" font-family="${kind === 'mono' ? MONO : kind === 'display' ? DISPLAY : SANS}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${ls != null ? ` letter-spacing="${ls}"` : ''}${cls ? ` class="${cls}"` : ''}${delay != null ? ` style="animation-delay:${delay}s"` : ''}>${esc(s)}</text>`;

// Uppercase mono kicker used at the top of cards.
const kicker = (x, y, s, fill, opts = {}) => t(x, y, String(s).toUpperCase(), { size: 11, fill, kind: 'mono', ls: 1.6, ...opts });

const plus = (x, y, c, s = 6) => `<path d="M${x - s} ${y}H${x + s}M${x} ${y - s}V${y + s}" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`;

const STYLE = `
.r{animation:rise .7s cubic-bezier(.2,.7,.2,1) both}
.f{animation:fade 1s ease both}
.g{transform-box:fill-box;transform-origin:left;animation:grow 1.1s cubic-bezier(.2,.7,.2,1) both}
.gy{transform-box:fill-box;transform-origin:bottom;animation:growy 1s cubic-bezier(.2,.7,.2,1) both}
.blink{animation:blink 1.1s steps(1) infinite}
@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes fade{from{opacity:0}to{opacity:1}}
@keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes growy{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@keyframes blink{50%{opacity:0}}
@media (prefers-reduced-motion:reduce){.r,.f,.g,.gy,.blink{animation:none}}`;

function frame(w, h, th, body, title, { fill = th.card, stroke = th.line, defs = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<defs><style>${FONTS}${STYLE}</style>${defs}</defs>
<rect x="${M}" y="${M}" width="${w - 2 * M}" height="${h - 2 * M}" rx="22" fill="${fill}" stroke="${stroke}"/>
${body}
</svg>`;
}

function streaks(days) {
  let cur = 0, i = days.length - 1;
  if (days[i] && days[i].contributionCount === 0) i--; // today without contributions does not break it yet
  for (; i >= 0 && days[i].contributionCount > 0; i--) cur++;
  let best = 0, run = 0;
  for (const d of days) { run = d.contributionCount > 0 ? run + 1 : 0; best = Math.max(best, run); }
  return { cur, best, active: days.filter(d => d.contributionCount > 0).length };
}

const W = 880, HALF = 440, THIRD = 293;
const dots = (id, c) => `<pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.4" fill="${c}"/></pattern>`;

export function hero(p, s, th) {
  const h = 340;
  // Last 14 weeks of real contributions, drawn large on a dot grid.
  const weeks = s.weeks.slice(-14);
  const max = Math.max(1, ...weeks.flat());
  let grid = '';
  weeks.forEach((wk, x) => {
    let col = '';
    wk.forEach((c, y) => {
      const lvl = c === 0 ? 0 : Math.min(4, 1 + Math.floor((c / max) * 3.99));
      col += `<rect x="${590 + x * 17}" y="${92 + y * 17}" width="13" height="13" rx="4" fill="${th.heat[lvl]}"/>`;
    });
    grid += `<g class="r" style="animation-delay:${(0.3 + x * 0.04).toFixed(2)}s">${col}</g>`;
  });
  let chips = '', cx = 40;
  p.meta.forEach((m, i) => {
    const cw = textW(m, 11, 'mono') + 22;
    chips += `<g class="r" style="animation-delay:${0.5 + i * 0.08}s"><rect x="${cx}" y="276" width="${cw}" height="28" rx="14" fill="none" stroke="${th.line}"/>${t(cx + 11, 294, m, { size: 11, fill: th.muted, kind: 'mono' })}</g>`;
    cx += cw + 8;
  });
  const pillW = p.status.length * 7.3 + 28;
  const tag = wrap(p.tagline, 900, 14, 1);
  const first = p.name.split(' ')[0], rest = p.name.split(' ').slice(1).join(' ');
  const body = `
<rect x="560" y="${M + 1}" width="${W - 560 - M - 1}" height="${h - 2 * M - 2}" fill="url(#hd)" class="f"/>
${plus(572, 70, th.faint)}${plus(846, 300, th.accent, 8)}
${kicker(40, 50, `${p.login} $ whoami`, th.muted, { cls: 'r' })}<rect x="${40 + `${p.login} $ whoami`.length * 8.2 + 4}" y="40" width="7" height="13" fill="${th.accent}" class="blink"/>
<g class="r" style="animation-delay:.1s"><rect x="${W - 40 - pillW}" y="34" width="${pillW}" height="26" rx="13" fill="${th.accent}"/>
${t(W - 40 - pillW / 2, 51, p.status.toUpperCase(), { size: 10.5, fill: th.onAccent, kind: 'mono', anchor: 'middle', ls: 1, weight: 500 })}</g>
${t(36, 122, first, { size: 64, weight: 700, kind: 'display', fill: th.text, ls: -2.5, cls: 'r', delay: 0.05 })}
${t(36, 180, rest, { size: 64, weight: 700, kind: 'display', fill: th.text, ls: -2.5, cls: 'r', delay: 0.12 })}
<circle cx="${40 + textW(rest, 64, 'display') * 0.94}" cy="172" r="8" fill="${th.accent}" class="r" style="animation-delay:.2s"/>
${t(40, 216, p.role, { size: 15, weight: 700, fill: th.accent, cls: 'r', delay: 0.2 })}
${tag.map((l, i) => t(40, 242 + i * 21, l, { size: 14, fill: th.muted, cls: 'r', delay: 0.25 + i * 0.05 })).join('')}
${chips}
${grid}
${t(828, 232, `last 14 weeks`, { size: 10, fill: th.faint, kind: 'mono', anchor: 'end', cls: 'f', delay: 0.8 })}`;
  return frame(W, h, th, body, `${p.name}, ${p.role}`, { defs: dots('hd', th.dot) });
}

export function stats(p, s, th) {
  const h = 240;
  const all = Object.values(s.perYear).reduce((a, b) => a + b, 0);
  const repos = new Set(s.prs.map(x => x.repo)).size;
  const since = new Date(s.createdAt).getFullYear();
  const on = th.onAccent;
  const cols = [[fmt(s.lastYearTotal), 'last 12 months'], [fmt(s.prs.length), 'PRs merged'], [fmt(repos), 'repos shipped to']];
  const body = `
<rect x="${HALF - 150}" y="${M}" width="${150 - M}" height="120" fill="url(#sd)" opacity=".35"/>
${kicker(32, 44, `contributions · since ${since}`, on, { cls: 'r' })}
${t(28, 128, fmt(all), { size: 78, weight: 700, kind: 'display', fill: on, ls: -3.5, cls: 'r', delay: 0.08 })}
${t(32, 154, 'all-time on GitHub', { size: 13, fill: on, cls: 'r', delay: 0.14 })}
<line x1="32" y1="174" x2="${HALF - 32}" y2="174" stroke="${on}" stroke-opacity=".25"/>
${cols.map(([v, l], i) => `<g class="r" style="animation-delay:${0.2 + i * 0.07}s">${t(32 + i * 128, 204, v, { size: 22, weight: 700, kind: 'display', fill: on })}${t(32 + i * 128, 222, l, { size: 11, fill: on })}</g>`).join('')}`;
  return frame(HALF, h, th, body, `${fmt(all)} contributions since ${since}, ${s.prs.length} pull requests merged into ${repos} repositories`,
    { fill: th.accent, stroke: th.accent, defs: dots('sd', on) });
}

export function streak(p, s, th) {
  const h = 240;
  const { cur, best, active } = streaks(s.days);
  const pct = active / s.days.length;
  const r = 50, c = 2 * Math.PI * r;
  const body = `
${kicker(32, 44, 'streak', th.blue, { cls: 'r' })}
${t(28, 128, cur, { size: 78, weight: 700, kind: 'display', fill: th.text, ls: -3, cls: 'r', delay: 0.08 })}
${t(36 + textW(cur, 78, 'display') * 0.9, 128, cur === 1 ? 'day' : 'days', { size: 20, weight: 700, fill: th.blue, cls: 'r', delay: 0.12 })}
${t(32, 154, 'current streak', { size: 13, fill: th.muted, cls: 'r', delay: 0.14 })}
<line x1="32" y1="174" x2="262" y2="174" stroke="${th.blueLine}"/>
<g class="r" style="animation-delay:.2s">${t(32, 204, best, { size: 22, weight: 700, kind: 'display', fill: th.text })}${t(32, 222, 'longest · 12 mo', { size: 11, fill: th.muted })}</g>
<g class="r" style="animation-delay:.27s">${t(160, 204, active, { size: 22, weight: 700, kind: 'display', fill: th.text })}${t(160, 222, 'active days', { size: 11, fill: th.muted })}</g>
<g transform="translate(342 120)">
<circle r="${r}" fill="none" stroke="${th.blueLine}" stroke-width="12"/>
<circle r="${r}" fill="none" stroke="${th.blue}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(c * pct).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90)" class="f" style="animation-delay:.3s"/>
${t(0, 4, `${Math.round(pct * 100)}%`, { size: 24, weight: 700, kind: 'display', fill: th.text, anchor: 'middle' })}
${t(0, 22, 'of days', { size: 10, fill: th.muted, kind: 'mono', anchor: 'middle' })}
</g>
${plus(398, 40, th.blue)}`;
  return frame(HALF, h, th, body, `${cur}-day current streak, active on ${active} of the last ${s.days.length} days`,
    { fill: th.blueCard, stroke: th.blueLine });
}

export function heatmap(p, s, th) {
  const h = 196, cell = 12, gap = 3, x0 = 56, y0 = 74;
  const counts = s.days.map(d => d.contributionCount).filter(c => c > 0).sort((a, b) => a - b);
  const q = f => counts[Math.floor(f * (counts.length - 1))] ?? 1;
  const cuts = [q(0.25), q(0.5), q(0.75)];
  const level = c => (c === 0 ? 0 : c <= cuts[0] ? 1 : c <= cuts[1] ? 2 : c <= cuts[2] ? 3 : 4);
  const weeks = [];
  for (const d of s.days) {
    const dow = new Date(d.date + 'T00:00:00Z').getUTCDay();
    if (dow === 0 || !weeks.length) weeks.push([]);
    weeks.at(-1)[dow] = d;
  }
  let g = '', months = '', lastM = -1, lastX = -99;
  weeks.forEach((wk, wx) => {
    const first = wk.find(Boolean);
    const dt = new Date(first.date + 'T00:00:00Z');
    if (dt.getUTCMonth() !== lastM && wx < weeks.length - 2 && wx - lastX >= 3) {
      months += t(x0 + wx * (cell + gap), y0 - 10, dt.toLocaleString('en', { month: 'short', timeZone: 'UTC' }), { size: 10, fill: th.muted, kind: 'mono' });
      lastM = dt.getUTCMonth(); lastX = wx;
    }
    let col = '';
    wk.forEach((d, dy) => { if (d) col += `<rect x="${x0 + wx * (cell + gap)}" y="${y0 + dy * (cell + gap)}" width="${cell}" height="${cell}" rx="3" fill="${th.heat[level(d.contributionCount)]}"><title>${d.date}: ${d.contributionCount}</title></rect>`; });
    g += `<g class="f" style="animation-delay:${(wx * 0.015).toFixed(3)}s">${col}</g>`;
  });
  const days = ['Mon', 'Wed', 'Fri'].map((d, i) => t(x0 - 10, y0 + (1 + i * 2) * (cell + gap) + 10, d, { size: 10, fill: th.faint, kind: 'mono', anchor: 'end' })).join('');
  const legend = th.heat.map((c, i) => `<rect x="${752 + i * 15}" y="36" width="${cell}" height="${cell}" rx="3" fill="${c}"/>`).join('');
  const body = `
${kicker(32, 46, 'the last 12 months', th.muted)}
${t(190, 47, `${fmt(s.lastYearTotal)} contributions`, { size: 15, weight: 700, kind: 'display', fill: th.text })}
${t(744, 46, 'less', { size: 10, fill: th.faint, kind: 'mono', anchor: 'end' })}${legend}${t(832, 46, 'more', { size: 10, fill: th.faint, kind: 'mono' })}
${months}${days}${g}`;
  return frame(W, h, th, body, `${fmt(s.lastYearTotal)} contributions in the last 12 months`);
}

export function section(title, note, th) {
  const h = 84;
  const body = `
<circle cx="40" cy="${h / 2}" r="7" fill="${th.accent}" class="r"/>
${t(60, h / 2 + 10, title, { size: 28, weight: 700, kind: 'display', fill: th.text, ls: -1, cls: 'r', delay: 0.05 })}
<line x1="${76 + textW(title, 28, 'display') * 0.92}" y1="${h / 2}" x2="${W - 48 - textW(note, 11, 'mono') - 16}" y2="${h / 2}" stroke="${th.line}" stroke-dasharray="2 6" stroke-linecap="round" class="f" style="animation-delay:.2s"/>
${kicker(W - 40, h / 2 + 4, note, th.muted, { anchor: 'end', cls: 'r', delay: 0.1 })}`;
  return frame(W, h, th, body, title, { fill: 'none', stroke: 'none' });
}

export function openSource(p, s, th) {
  const by = {};
  for (const pr of s.prs) by[pr.repo] = (by[pr.repo] ?? 0) + 1;
  const rows = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const max = Math.max(1, ...rows.map(r => r[1]));
  const h = Math.max(270, 74 + rows.length * 34);
  const body = `
<rect x="${M}" y="${M}" width="300" height="${h - 2 * M}" rx="22" fill="${th.accent}"/>
<rect x="${M + 280}" y="${M}" width="20" height="${h - 2 * M}" fill="${th.accent}"/>
<rect x="${M}" y="${M}" width="300" height="${h - 2 * M}" fill="url(#od)" opacity=".3"/>
${kicker(32, 46, 'merged into repos I don\'t own', th.onAccent, { cls: 'r' })}
${t(28, 150, fmt(s.prs.length), { size: 104, weight: 700, kind: 'display', fill: th.onAccent, ls: -5, cls: 'r', delay: 0.08 })}
${t(32, 184, 'pull requests merged', { size: 16, weight: 700, fill: th.onAccent, cls: 'r', delay: 0.14 })}
${t(32, 206, `across ${Object.keys(by).length} repositories`, { size: 13, fill: th.onAccent, cls: 'r', delay: 0.18 })}
${plus(282, 238, th.onAccent)}
${rows.map(([repo, n], i) => {
    const y = (h - rows.length * 34) / 2 + 6 + i * 34, bw = Math.max(8, (n / max) * 260);
    return `<g class="r" style="animation-delay:${0.15 + i * 0.06}s">${t(340, y + 13, clip(repo, 200, 12, 'mono'), { size: 12, fill: th.text, kind: 'mono' })}</g>
<rect x="560" y="${y}" width="260" height="16" rx="8" fill="${th.chip}"/>
<rect x="560" y="${y}" width="${bw.toFixed(1)}" height="16" rx="8" fill="${i === 0 ? th.accent : th.blue}" opacity="${i === 0 ? 1 : 0.9 - i * 0.1}" class="g" style="animation-delay:${0.2 + i * 0.06}s"/>
${t(850, y + 13, n, { size: 14, weight: 700, kind: 'display', fill: th.text, anchor: 'end' })}`;
  }).join('')}`;
  return frame(W, h, th, body, `${s.prs.length} pull requests merged into ${Object.keys(by).length} repositories: ${rows.map(([r, n]) => `${r} ${n}`).join(', ')}`,
    { defs: dots('od', th.onAccent) });
}

export function recent(p, s, th, now) {
  const list = s.prs.filter(pr => !/^revert\b/i.test(pr.title)).slice(0, 6);
  const h = 84 + list.length * 46;
  const body = `
${kicker(32, 46, 'latest merged pull requests', th.muted)}
${list.map((pr, i) => {
    const y = 84 + i * 46;
    return `<g class="r" style="animation-delay:${0.05 + i * 0.06}s">${i ? `<line x1="32" y1="${y - 18}" x2="848" y2="${y - 18}" stroke="${th.line}"/>` : ''}
<rect x="32" y="${y - 12}" width="22" height="22" rx="7" fill="${th.chip}"/>
<path d="M38 ${y - 1}l3.5 3.5 6.5-7" fill="none" stroke="${th.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
${t(68, y + 3, clip(pr.title, 640, 14.5), { size: 14.5, weight: 700, fill: th.text })}
${t(68, y + 21, `${pr.repo}   +${fmt(pr.additions)} −${fmt(pr.deletions)}`, { size: 10.5, fill: th.muted, kind: 'mono' })}
${t(848, y + 3, ago(pr.mergedAt, now), { size: 11, fill: th.faint, kind: 'mono', anchor: 'end' })}</g>`;
  }).join('')}`;
  return frame(W, h, th, body, `Latest merged pull requests: ${list.map(pr => `${pr.title} (${pr.repo})`).join('; ')}`);
}

export function languages(p, s, th) {
  const by = {}, color = {};
  for (const pr of s.prs) { by[pr.lang] = (by[pr.lang] ?? 0) + 1; color[pr.lang] = pr.color; }
  const total = Math.max(1, s.prs.length);
  const rows = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const h = 240;
  let x = 32, bar = '';
  rows.forEach(([l, n], i) => {
    const w = (n / total) * 376;
    bar += `<rect x="${x.toFixed(1)}" y="70" width="${Math.max(3, w - 3).toFixed(1)}" height="18" rx="5" fill="${color[l]}" class="g" style="animation-delay:${0.1 + i * 0.08}s"/>`;
    x += w;
  });
  const legend = rows.map(([l, n], i) => {
    const ly = 126 + i * 26;
    return `<g class="r" style="animation-delay:${0.2 + i * 0.06}s"><rect x="32" y="${ly - 10}" width="12" height="12" rx="3" fill="${color[l]}"/>${t(54, ly, l, { size: 14, weight: 700, fill: th.text })}${t(408, ly, `${Math.round((n / total) * 100)}%`, { size: 12, fill: th.muted, kind: 'mono', anchor: 'end' })}</g>`;
  }).join('');
  const body = `${kicker(32, 46, 'languages of my merged PRs', th.muted)}${bar}${legend}`;
  return frame(HALF, h, th, body, `Languages of merged pull requests: ${rows.map(([l, n]) => `${l} ${Math.round((n / total) * 100)}%`).join(', ')}`);
}

export function history(p, s, th) {
  const h = 240;
  const ys = Object.entries(s.perYear).slice(-5);
  const max = Math.max(1, ...ys.map(y => y[1]));
  const step = 376 / ys.length, bw = Math.min(52, step - 18);
  const body = `${kicker(32, 46, 'contributions per year', th.muted)}
${ys.map(([y, n], i) => {
    const bh = Math.max(4, (n / max) * 120), cx = 32 + i * step + step / 2;
    const last = i === ys.length - 1;
    return `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(200 - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="8" fill="${last ? th.accent : th.blue}" opacity="${last ? 1 : 0.55}" class="gy" style="animation-delay:${0.1 + i * 0.08}s"/>
${t(cx, 192 - bh, fmt(n), { size: 13, weight: 700, kind: 'display', fill: th.text, anchor: 'middle', cls: 'f', delay: 0.5 + i * 0.08 })}
${t(cx, 220, y, { size: 10, fill: th.muted, kind: 'mono', anchor: 'middle' })}`;
  }).join('')}`;
  return frame(HALF, h, th, body, `Contributions per year: ${ys.map(([y, n]) => `${y} ${n}`).join(', ')}`);
}

export function now(p, s, th, nowDate) {
  const latest = s.prs.find(pr => !/^revert\b/i.test(pr.title));
  const all = latest ? [...p.now, ['Latest merge', `${latest.title} · ${latest.repo}, ${ago(latest.mergedAt, nowDate)}`]] : p.now;
  const h = 80 + all.length * 38;
  const body = `
${kicker(32, 46, 'right now', th.muted)}
<circle cx="${32 + textW('RIGHT NOW', 11, 'mono') * 1.25 + 12}" cy="42" r="4" fill="${th.accent}" class="blink"/>
${all.map(([k, v], i) => {
    const y = 88 + i * 38;
    const isLatest = latest && i === all.length - 1;
    return `<g class="r" style="animation-delay:${0.05 + i * 0.06}s">${i ? `<line x1="32" y1="${y - 24}" x2="848" y2="${y - 24}" stroke="${th.line}" stroke-dasharray="2 5"/>` : ''}
${kicker(32, y, k, isLatest ? th.blue : th.accent)}${t(190, y + 1, clip(v, 650, 15), { size: 15, weight: 700, fill: th.text })}</g>`;
  }).join('')}`;
  return frame(W, h, th, body, `Now: ${all.map(([k, v]) => `${k}: ${v}`).join('; ')}`);
}

export function stack(p, s, th) {
  const rows = p.stack;
  const h = 76 + rows.length * 44;
  const body = `${kicker(32, 46, 'tech stack', th.muted)}
${rows.map(([k, items], i) => {
    const y = 68 + i * 44;
    let x = 160, out = kicker(32, y + 19, k, th.accent);
    items.forEach((it, j) => {
      const w = textW(it, 13) + 26;
      if (x + w > 850) return;
      out += `<g class="r" style="animation-delay:${(0.05 + i * 0.06 + j * 0.03).toFixed(2)}s"><rect x="${x}" y="${y}" width="${w}" height="30" rx="15" fill="${th.chip}" stroke="${th.line}"/>${t(x + 13, y + 20, it, { size: 13, weight: 700, fill: th.text })}</g>`;
      x += w + 8;
    });
    return out;
  }).join('')}`;
  return frame(W, h, th, body, `Stack: ${rows.map(([k, v]) => `${k}: ${v.join(', ')}`).join('; ')}`);
}

const LANG_COLORS = { Elixir: '#6e4a7e', TypeScript: '#3178c6', JavaScript: '#f1e05a', Python: '#3572A5', Java: '#b07219', Kotlin: '#A97BFF', 'C++': '#f34b7d' };

export function project(proj, i, th) {
  const h = 200;
  const contrib = proj.tag === 'CONTRIBUTOR';
  const tagW = textW(proj.tag, 9.5, 'mono') + 18;
  const desc = wrap(proj.desc, 240, 13, 2);
  const body = `
${t(24, 46, String(i + 1).padStart(2, '0'), { size: 11, fill: th.faint, kind: 'mono' })}
<rect x="${THIRD - 24 - tagW}" y="31" width="${tagW}" height="20" rx="10" fill="${contrib ? th.accent : 'none'}" stroke="${contrib ? th.accent : th.blue}"/>
${t(THIRD - 24 - tagW / 2, 45, proj.tag, { size: 9.5, fill: contrib ? th.onAccent : th.blue, kind: 'mono', anchor: 'middle', ls: 0.6 })}
${t(22, 92, clip(proj.name, 250, 22, 'display'), { size: 22, weight: 700, kind: 'display', fill: th.text, ls: -0.6, cls: 'r' })}
${desc.map((l, k) => t(24, 120 + k * 19, l, { size: 13, fill: th.muted, cls: 'r', delay: 0.06 + k * 0.04 })).join('')}
<line x1="24" y1="152" x2="${THIRD - 24}" y2="152" stroke="${th.line}"/>
<circle cx="30" cy="174" r="5" fill="${LANG_COLORS[proj.lang] ?? th.faint}"/>
${t(42, 178, proj.lang, { size: 12, fill: th.muted, kind: 'mono' })}
<circle cx="${THIRD - 36}" cy="174" r="12" fill="${th.chip}"/>
<path d="M${THIRD - 40} ${178}l8-8M${THIRD - 38} ${170}h6v6" fill="none" stroke="${th.text}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  return frame(THIRD, h, th, body, `${proj.name} (${proj.tag}): ${proj.desc}`);
}

export function link([name, handle], i, th) {
  const h = 104;
  const body = `
${kicker(26, 42, name, th.muted)}
${t(24, 76, clip(handle, HALF - 110, 20, 'display'), { size: 20, weight: 700, kind: 'display', fill: th.text, ls: -0.5, cls: 'r', delay: i * 0.06 })}
<circle cx="${HALF - 44}" cy="${h / 2}" r="18" fill="${i === 0 ? th.accent : th.blue}"/>
<path d="M${HALF - 50} ${h / 2 + 6}l12-12M${HALF - 47} ${h / 2 - 6}h9v9" fill="none" stroke="${i === 0 ? th.onAccent : th.blueCard}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  return frame(HALF, h, th, body, `${name}: ${handle}`);
}

export function footer(p, s, th) {
  const h = 200;
  const body = `
<rect x="${M}" y="${M}" width="${W - 2 * M}" height="${h - 2 * M}" rx="22" fill="url(#fd)" opacity=".5"/>
${kicker(W / 2, 62, 'open to collaborate', th.muted, { anchor: 'middle', cls: 'r' })}
${t(W / 2, 118, 'Let’s build something useful.', { size: 44, weight: 700, kind: 'display', fill: th.text, anchor: 'middle', ls: -1.8, cls: 'r', delay: 0.08 })}
<rect x="${W / 2 - 24}" y="140" width="48" height="5" rx="2.5" fill="${th.accent}" class="g" style="animation-delay:.3s"/>
${plus(60, 150, th.accent, 8)}${plus(820, 50, th.blue)}`;
  return frame(W, h, th, body, 'Let’s build something useful.', { defs: dots('fd', th.dot) });
}
