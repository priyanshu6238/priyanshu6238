// SVG card renderers. Each card is rendered twice, once per theme.

export const THEMES = {
  dark: {
    card: '#121821', line: '#232c38', text: '#e8edf3', muted: '#8a96a6', faint: '#5a6676',
    accent: '#ff8a3d', accent2: '#3dd6b5', chip: '#1a222d',
    heat: ['#1a222d', '#123d38', '#16695c', '#22a08a', '#3dd6b5'],
  },
  light: {
    card: '#f7f9fb', line: '#e3e8ee', text: '#101828', muted: '#5d6b7e', faint: '#98a3b3',
    accent: '#e0570f', accent2: '#0e8f78', chip: '#eaeef2',
    heat: ['#e6eaef', '#b6e6da', '#6fcfb9', '#25a98e', '#0e7a66'],
  },
};

const SANS = `-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif`;
const MONO = `ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`;
const M = 6; // outer margin so cards tile with a gap

export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = n => n.toLocaleString('en-US');
const textW = (s, size, mono = false) => String(s).length * size * (mono ? 0.6 : 0.55);

function clip(s, maxW, size, mono) {
  s = String(s);
  if (textW(s, size, mono) <= maxW) return s;
  const n = Math.max(1, Math.floor(maxW / (size * (mono ? 0.6 : 0.55))) - 1);
  return s.slice(0, n).trimEnd() + '…';
}

function wrap(s, maxW, size, lines = 2) {
  const words = String(s).split(/\s+/);
  const out = [''];
  for (const w of words) {
    const cur = out[out.length - 1];
    const next = cur ? `${cur} ${w}` : w;
    if (textW(next, size) <= maxW || !cur) out[out.length - 1] = next;
    else out.push(w);
  }
  if (out.length > lines) {
    out.length = lines;
    out[lines - 1] = clip(out[lines - 1] + ' …', maxW, size);
  }
  return out;
}

function ago(iso, now) {
  const d = Math.floor((now - new Date(iso)) / 86400000);
  if (d < 1) return 'today';
  if (d < 30) return `${d}d ago`;
  if (d < 365) return `${Math.floor(d / 30)}mo ago`;
  return `${Math.floor(d / 365)}y ago`;
}

const t = (x, y, s, { size = 14, fill, weight = 400, mono = false, anchor = 'start', ls } = {}) =>
  `<text x="${x}" y="${y}" font-family="${mono ? MONO : SANS}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${ls ? ` letter-spacing="${ls}"` : ''}>${esc(s)}</text>`;

function frame(w, h, th, body, title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<rect x="${M}" y="${M}" width="${w - 2 * M}" height="${h - 2 * M}" rx="14" fill="${th.card}" stroke="${th.line}"/>
${body}
</svg>`;
}

// Small mono heading used at the top of most cards: "// label".
const label = (x, y, s, th) => `${t(x, y, '//', { size: 12, fill: th.accent, mono: true, weight: 600 })}${t(x + 22, y, s.toUpperCase(), { size: 12, fill: th.muted, mono: true, weight: 600, ls: 1.2 })}`;

function streaks(days) {
  const today = days.at(-1);
  let cur = 0;
  // Today with zero contributions does not break the streak yet.
  let i = days.length - 1;
  if (today && today.contributionCount === 0) i--;
  for (; i >= 0 && days[i].contributionCount > 0; i--) cur++;
  let best = 0, run = 0;
  for (const d of days) { run = d.contributionCount > 0 ? run + 1 : 0; best = Math.max(best, run); }
  return { cur, best, active: days.filter(d => d.contributionCount > 0).length };
}

const W = 880, HALF = 440, THIRD = 293;

export function hero(p, s, th) {
  const h = 250;
  // Mini heatmap of the last 14 weeks, real data, as a decorative block on the right.
  const weeks = s.weeks.slice(-14);
  const max = Math.max(1, ...weeks.flat());
  let grid = '';
  weeks.forEach((wk, x) => wk.forEach((c, y) => {
    const lvl = c === 0 ? 0 : Math.min(4, 1 + Math.floor((c / max) * 3.99));
    grid += `<rect x="${612 + x * 17}" y="${46 + y * 17}" width="13" height="13" rx="3" fill="${th.heat[lvl]}"/>`;
  }));
  let chips = '', cx = 40;
  for (const m of p.meta) {
    const cw = textW(m, 12, true) + 20;
    chips += `<rect x="${cx}" y="192" width="${cw}" height="26" rx="13" fill="${th.chip}" stroke="${th.line}"/>${t(cx + 10, 209, m, { size: 12, fill: th.muted, mono: true })}`;
    cx += cw + 8;
  }
  const tag = wrap(p.tagline, 520, 15, 2);
  const body = `
<rect x="${M}" y="${M + 18}" width="4" height="64" rx="2" fill="${th.accent}"/>
${t(40, 48, `~/${p.login} $ whoami`, { size: 13, fill: th.accent2, mono: true })}
${t(38, 98, p.name, { size: 44, weight: 800, fill: th.text, ls: -1 })}
${t(40, 128, p.role, { size: 17, weight: 600, fill: th.accent })}
${tag.map((l, i) => t(40, 156 + i * 21, l, { size: 15, fill: th.muted })).join('')}
${chips}
${grid}
${t(848, 186, `${fmt(s.lastYearTotal)} contributions · last 12 months`, { size: 11, fill: th.faint, mono: true, anchor: 'end' })}`;
  return frame(W, h, th, body, `${p.name}, ${p.role}`);
}

export function stats(p, s, th) {
  const h = 200;
  const all = Object.values(s.perYear).reduce((a, b) => a + b, 0);
  const repos = new Set(s.prs.map(x => x.repo)).size;
  const since = new Date(s.createdAt).getFullYear();
  const cols = [[fmt(s.lastYearTotal), 'last 12 months'], [fmt(s.prs.length), 'PRs merged'], [fmt(repos), 'repos shipped to']];
  const body = `
${label(30, 40, 'contributions', th)}
${t(30, 98, fmt(all), { size: 46, weight: 800, fill: th.text, ls: -1.5 })}
${t(32, 122, `all-time, since ${since}`, { size: 13, fill: th.muted })}
<line x1="30" y1="140" x2="${HALF - 30}" y2="140" stroke="${th.line}"/>
${cols.map(([v, l], i) => t(30 + i * 128, 168, v, { size: 20, weight: 700, fill: i === 1 ? th.accent : th.text }) + t(30 + i * 128, 184, l, { size: 11, fill: th.muted })).join('')}`;
  return frame(HALF, h, th, body, `${fmt(all)} contributions since ${since}, ${s.prs.length} pull requests merged`);
}

export function streak(p, s, th) {
  const h = 200;
  const { cur, best, active } = streaks(s.days);
  const pct = active / s.days.length;
  const r = 44, c = 2 * Math.PI * r;
  const body = `
${label(30, 40, 'streak', th)}
${t(30, 98, `${cur}`, { size: 46, weight: 800, fill: th.accent, ls: -1.5 })}
${t(32 + textW(cur, 46) + 8, 98, cur === 1 ? 'day' : 'days', { size: 18, weight: 600, fill: th.text })}
${t(32, 122, 'current streak', { size: 13, fill: th.muted })}
<line x1="30" y1="140" x2="250" y2="140" stroke="${th.line}"/>
${t(30, 168, `${best}`, { size: 20, weight: 700, fill: th.text })}${t(30, 184, 'longest (12 mo)', { size: 11, fill: th.muted })}
${t(150, 168, `${active}`, { size: 20, weight: 700, fill: th.text })}${t(150, 184, 'active days', { size: 11, fill: th.muted })}
<g transform="translate(340 106)">
<circle r="${r}" fill="none" stroke="${th.chip}" stroke-width="10"/>
<circle r="${r}" fill="none" stroke="${th.accent2}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(c * pct).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90)"/>
${t(0, 6, `${Math.round(pct * 100)}%`, { size: 20, weight: 700, fill: th.text, anchor: 'middle' })}
${t(0, 72, 'days active', { size: 11, fill: th.muted, anchor: 'middle' })}
</g>`;
  return frame(HALF, h, th, body, `${cur}-day current streak, active on ${active} of the last ${s.days.length} days`);
}

export function heatmap(p, s, th) {
  const h = 186, cell = 12, gap = 3, x0 = 52, y0 = 66;
  const counts = s.days.map(d => d.contributionCount).filter(c => c > 0).sort((a, b) => a - b);
  const q = f => counts[Math.floor(f * (counts.length - 1))] ?? 1;
  const cuts = [q(0.25), q(0.5), q(0.75)];
  const level = c => (c === 0 ? 0 : c <= cuts[0] ? 1 : c <= cuts[1] ? 2 : c <= cuts[2] ? 3 : 4);
  let g = '', months = '', lastM = -1, lastX = -99;
  const weeks = [];
  for (const d of s.days) {
    const dow = new Date(d.date + 'T00:00:00Z').getUTCDay();
    if (dow === 0 || !weeks.length) weeks.push([]);
    weeks.at(-1)[dow] = d;
  }
  weeks.forEach((wk, wx) => {
    const first = wk.find(Boolean);
    const m = new Date(first.date + 'T00:00:00Z').getUTCMonth();
    if (m !== lastM && wx < weeks.length - 2 && wx - lastX >= 3) {
      months += t(x0 + wx * (cell + gap), y0 - 10, new Date(first.date).toLocaleString('en', { month: 'short', timeZone: 'UTC' }), { size: 11, fill: th.muted });
      lastM = m; lastX = wx;
    }
    wk.forEach((d, dy) => { if (d) g += `<rect x="${x0 + wx * (cell + gap)}" y="${y0 + dy * (cell + gap)}" width="${cell}" height="${cell}" rx="2.5" fill="${th.heat[level(d.contributionCount)]}"><title>${d.date}: ${d.contributionCount}</title></rect>`; });
  });
  const days = ['Mon', 'Wed', 'Fri'].map((d, i) => t(x0 - 8, y0 + (1 + i * 2) * (cell + gap) + 10, d, { size: 10, fill: th.faint, anchor: 'end' })).join('');
  const legend = th.heat.map((c, i) => `<rect x="${760 + i * 15}" y="34" width="${cell}" height="${cell}" rx="2.5" fill="${c}"/>`).join('');
  const body = `
${label(30, 40, `${fmt(s.lastYearTotal)} contributions in the last year`, th)}
${t(752, 44, 'less', { size: 10, fill: th.faint, anchor: 'end' })}${legend}${t(840, 44, 'more', { size: 10, fill: th.faint })}
${months}${days}${g}`;
  return frame(W, h, th, body, `${fmt(s.lastYearTotal)} contributions in the last 12 months`);
}

export function openSource(p, s, th) {
  const by = {};
  for (const pr of s.prs) by[pr.repo] = (by[pr.repo] ?? 0) + 1;
  const rows = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const max = Math.max(1, ...rows.map(r => r[1]));
  const h = 96 + rows.length * 34;
  const body = `
${label(30, 40, 'open source · merged into repos I don\'t own', th)}
${t(850, 42, `${fmt(s.prs.length)} PRs · ${Object.keys(by).length} repos`, { size: 13, weight: 700, fill: th.accent, anchor: 'end' })}
${rows.map(([repo, n], i) => {
    const y = 78 + i * 34, bw = Math.max(6, (n / max) * 460);
    return `${t(30, y + 13, clip(repo, 270, 13, true), { size: 13, fill: th.text, mono: true })}
<rect x="320" y="${y}" width="460" height="18" rx="5" fill="${th.chip}"/>
<rect x="320" y="${y}" width="${bw.toFixed(1)}" height="18" rx="5" fill="${i === 0 ? th.accent : th.accent2}" opacity="${i === 0 ? 1 : 0.85 - i * 0.08}"/>
${t(850, y + 14, n, { size: 14, weight: 700, fill: th.text, anchor: 'end' })}`;
  }).join('')}`;
  return frame(W, h, th, body, `${s.prs.length} pull requests merged into ${Object.keys(by).length} repositories: ${rows.map(([r, n]) => `${r} ${n}`).join(', ')}`);
}

export function recent(p, s, th, now) {
  const list = s.prs.filter(pr => !/^revert\b/i.test(pr.title)).slice(0, 6);
  const h = 76 + list.length * 40;
  const body = `
${label(30, 40, 'latest merged pull requests', th)}
${list.map((pr, i) => {
    const y = 72 + i * 40;
    return `${i ? `<line x1="30" y1="${y - 14}" x2="850" y2="${y - 14}" stroke="${th.line}"/>` : ''}
<circle cx="36" cy="${y + 7}" r="5" fill="none" stroke="${th.accent2}" stroke-width="2"/>
${t(52, y + 4, clip(pr.title, 640, 14), { size: 14, weight: 600, fill: th.text })}
${t(52, y + 20, `${pr.repo}  +${fmt(pr.additions)} −${fmt(pr.deletions)}`, { size: 11, fill: th.muted, mono: true })}
${t(850, y + 4, ago(pr.mergedAt, now), { size: 12, fill: th.faint, mono: true, anchor: 'end' })}`;
  }).join('')}`;
  return frame(W, h, th, body, `Latest merged pull requests: ${list.map(pr => `${pr.title} (${pr.repo})`).join('; ')}`);
}

export function languages(p, s, th) {
  const by = {};
  const color = {};
  for (const pr of s.prs) { by[pr.lang] = (by[pr.lang] ?? 0) + 1; color[pr.lang] = pr.color; }
  const total = Math.max(1, s.prs.length);
  const rows = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const h = 220;
  let x = 30, bar = '';
  rows.forEach(([l, n], i) => {
    const w = (n / total) * 380;
    bar += `<rect x="${x.toFixed(1)}" y="64" width="${Math.max(2, w - 2).toFixed(1)}" height="12" rx="3" fill="${color[l]}"/>`;
    x += w;
  });
  const legend = rows.map(([l, n], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const lx = 30 + col * 200, ly = 112 + row * 30;
    return `<circle cx="${lx + 5}" cy="${ly - 4}" r="5" fill="${color[l]}"/>${t(lx + 18, ly, l, { size: 13, weight: 600, fill: th.text })}${t(lx + 170, ly, `${Math.round((n / total) * 100)}%`, { size: 12, fill: th.muted, mono: true, anchor: 'end' })}`;
  }).join('');
  const body = `${label(30, 40, 'what my merged PRs are written in', th)}${bar}${legend}`;
  return frame(HALF, h, th, body, `Languages of merged pull requests: ${rows.map(([l, n]) => `${l} ${Math.round((n / total) * 100)}%`).join(', ')}`);
}

export function history(p, s, th) {
  const h = 220;
  const ys = Object.entries(s.perYear).slice(-5);
  const max = Math.max(1, ...ys.map(y => y[1]));
  const bw = Math.min(56, 340 / ys.length - 16);
  const step = 380 / ys.length;
  const body = `${label(30, 40, 'contributions per year', th)}
${ys.map(([y, n], i) => {
    const bh = Math.max(3, (n / max) * 110), cx = 30 + i * step + step / 2;
    const last = i === ys.length - 1;
    return `<rect x="${(cx - bw / 2).toFixed(1)}" y="${(184 - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="5" fill="${last ? th.accent : th.accent2}" opacity="${last ? 1 : 0.7}"/>
${t(cx, 176 - bh, fmt(n), { size: 12, weight: 700, fill: th.text, anchor: 'middle' })}
${t(cx, 202, y, { size: 11, fill: th.muted, mono: true, anchor: 'middle' })}`;
  }).join('')}`;
  return frame(HALF, h, th, body, `Contributions per year: ${ys.map(([y, n]) => `${y} ${n}`).join(', ')}`);
}

export function now(p, s, th, nowDate) {
  const rows = p.now;
  const latest = s.prs[0];
  const all = latest ? [...rows, ['Latest merge', `${latest.title} (${latest.repo}, ${ago(latest.mergedAt, nowDate)})`]] : rows;
  const h = 70 + all.length * 32;
  const body = `${label(30, 40, 'now', th)}
${all.map(([k, v], i) => {
    const y = 76 + i * 32;
    return `${t(30, y, k, { size: 13, fill: i === all.length - 1 && latest ? th.accent2 : th.accent, mono: true, weight: 600 })}${t(170, y, clip(v, 670, 14), { size: 14, fill: th.text })}`;
  }).join('')}`;
  return frame(W, h, th, body, `Now: ${all.map(([k, v]) => `${k}: ${v}`).join('; ')}`);
}

export function stack(p, s, th) {
  const rows = p.stack;
  const h = 72 + rows.length * 40;
  const body = `${label(30, 40, 'stack', th)}
${rows.map(([k, items], i) => {
    const y = 64 + i * 40;
    let x = 150, out = t(30, y + 18, k, { size: 13, fill: th.muted, mono: true, weight: 600 });
    for (const it of items) {
      const w = textW(it, 13) + 22;
      if (x + w > 852) break;
      out += `<rect x="${x}" y="${y}" width="${w}" height="26" rx="7" fill="${th.chip}" stroke="${th.line}"/>${t(x + 11, y + 18, it, { size: 13, fill: th.text, weight: 600 })}`;
      x += w + 8;
    }
    return out;
  }).join('')}`;
  return frame(W, h, th, body, `Stack: ${rows.map(([k, v]) => `${k}: ${v.join(', ')}`).join('; ')}`);
}

const LANG_COLORS = { Elixir: '#6e4a7e', TypeScript: '#3178c6', JavaScript: '#f1e05a', Python: '#3572A5', Java: '#b07219', Kotlin: '#A97BFF', 'C++': '#f34b7d' };

export function project(proj, th) {
  const h = 170;
  const tagW = textW(proj.tag, 10, true) + 16;
  const desc = wrap(proj.desc, 240, 13, 2);
  const body = `
${t(24, 44, clip(proj.name, 245 - tagW, 17), { size: 17, weight: 700, fill: th.text })}
<rect x="${THIRD - 24 - tagW}" y="29" width="${tagW}" height="20" rx="10" fill="none" stroke="${proj.tag === 'CONTRIBUTOR' ? th.accent : th.accent2}"/>
${t(THIRD - 24 - tagW / 2, 43, proj.tag, { size: 10, weight: 700, fill: proj.tag === 'CONTRIBUTOR' ? th.accent : th.accent2, mono: true, anchor: 'middle' })}
${desc.map((l, i) => t(24, 76 + i * 19, l, { size: 13, fill: th.muted })).join('')}
<circle cx="29" cy="136" r="5" fill="${LANG_COLORS[proj.lang] ?? th.faint}"/>
${t(40, 140, proj.lang, { size: 12, fill: th.muted })}
${t(THIRD - 24, 140, 'open →', { size: 12, weight: 600, fill: th.accent2, anchor: 'end', mono: true })}`;
  return frame(THIRD, h, th, body, `${proj.name} (${proj.tag}): ${proj.desc}`);
}

export function footer(p, s, th) {
  const h = 130;
  const body = `
${t(W / 2, 62, 'Let’s build something useful together.', { size: 24, weight: 800, fill: th.text, anchor: 'middle', ls: -0.5 })}
${t(W / 2, 92, p.links.map(l => `${l[0].toLowerCase()} · ${l[1]}`).join('\u2003\u2003│\u2003\u2003'), { size: 13, fill: th.muted, mono: true, anchor: 'middle' })}`;
  return frame(W, h, th, body, 'Let’s build something useful together.');
}
