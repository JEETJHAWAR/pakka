/** Small drawings used across the app. All original, all inline SVG. */
const wrap = (inner, box = '0 0 48 48') => `<svg viewBox="${box}" aria-hidden="true">${inner}</svg>`;
const G = '#08764f', L = '#19d597', D = '#06251c', I = '#4353e0', M = '#dcf5ea', S = '#ffb37a';

export const goalArt = {
  bike: `<circle cx="11" cy="33" r="7.5" fill="none" stroke="${D}" stroke-width="3.5"/><circle cx="37" cy="33" r="7.5" fill="none" stroke="${D}" stroke-width="3.5"/><path d="M11 33l8-10h12l6 10" fill="none" stroke="${G}" stroke-width="3.5" stroke-linejoin="round"/><path d="M17 23c2-5 13-6 17-1l-3 5H20z" fill="${L}"/><path d="M8 20h10l3 3H10z" fill="${D}"/><path d="M31 22l-3-8h-5" fill="none" stroke="${D}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="31" r="4.5" fill="${D}"/>`,
  scooter: `<circle cx="11" cy="37" r="5.5" fill="none" stroke="${D}" stroke-width="3.5"/><circle cx="37" cy="37" r="5.5" fill="none" stroke="${D}" stroke-width="3.5"/><path d="M6 32c0-7 5-10 13-10l3 9h7l5-20" fill="none" stroke="${G}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><path d="M5 33c0-7 5-11 14-11l3 11z" fill="${L}"/><path d="M8 19h12" stroke="${D}" stroke-width="4" stroke-linecap="round"/><path d="M30 11h8" stroke="${D}" stroke-width="3" stroke-linecap="round"/>`,
  camera: `<rect x="5" y="14" width="38" height="26" rx="6" fill="${D}"/><path d="M17 14l3-5h8l3 5z" fill="${D}"/><circle cx="24" cy="27" r="9" fill="${L}"/><circle cx="24" cy="27" r="4.5" fill="${D}"/><circle cx="37" cy="20" r="2" fill="${S}"/>`,
  laptop: `<rect x="9" y="10" width="30" height="21" rx="3" fill="${D}"/><rect x="12" y="13" width="24" height="15" fill="${L}"/><path d="M4 34h40l-3 5H7z" fill="${G}"/>`,
  phone: `<rect x="14" y="5" width="20" height="38" rx="5" fill="${D}"/><rect x="17" y="10" width="14" height="25" rx="1.5" fill="${L}"/><circle cx="24" cy="39" r="1.8" fill="#fff"/>`,
  trip: `<circle cx="34" cy="14" r="6" fill="${S}"/><path d="M3 38l13-20 9 13 5-7 15 14z" fill="${G}"/><path d="M16 18l5 7-4 3-3-3-4 2z" fill="#fff"/>`,
  wedding: `<circle cx="18" cy="28" r="11" fill="none" stroke="${G}" stroke-width="4"/><circle cx="31" cy="28" r="11" fill="none" stroke="${L}" stroke-width="4"/><path d="M24 6l4 5-4 5-4-5z" fill="${S}"/>`,
  course: `<path d="M24 9L3 19l21 10 21-10z" fill="${D}"/><path d="M12 25v9c6 6 18 6 24 0v-9l-12 6z" fill="${L}"/><path d="M42 20v12" stroke="${D}" stroke-width="3" stroke-linecap="round"/>`,
  goal: `<circle cx="24" cy="24" r="19" fill="${M}"/><circle cx="24" cy="24" r="12" fill="${L}"/><circle cx="24" cy="24" r="5" fill="${D}"/>`,
};
export const goalIcon = (k) => wrap(goalArt[k] || goalArt.goal);

const stroke = (d, c = 'currentColor', w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const icon = {
  date: wrap(`<rect x="6" y="9" width="36" height="33" rx="7" fill="${M}"/><path d="M6 19h36" stroke="${G}" stroke-width="4"/><path d="M15 5v9M33 5v9" stroke="${D}" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="31" r="4.5" fill="${G}"/>`),
  saved: wrap(`<ellipse cx="24" cy="36" rx="17" ry="6" fill="${G}"/><ellipse cx="24" cy="28" rx="17" ry="6" fill="#0ea56f"/><ellipse cx="24" cy="20" rx="17" ry="6" fill="${L}"/><ellipse cx="24" cy="12" rx="17" ry="6" fill="${D}"/>`),
  monthly: wrap(`<circle cx="24" cy="24" r="18" fill="${M}"/>${stroke('M24 14v20M14 24h20', G, 5)}`),
  rise: wrap(`<rect x="4" y="4" width="40" height="40" rx="11" fill="#fdebe2"/>${stroke('M12 33l9-9 6 5 10-14M29 14h9v9', '#a93a14', 4)}`),
  dip: wrap(`<rect x="2" y="2" width="44" height="44" rx="13" fill="#fdebe2"/>${stroke('M10 14l10 9 6-4 12 14M29 34h10V24', '#a93a14', 4)}`),
  rally: wrap(`<rect x="2" y="2" width="44" height="44" rx="13" fill="${M}"/>${stroke('M10 34l10-10 6 5 12-15M29 13h10v10', G, 4)}`),
  price: wrap(`<rect x="2" y="2" width="44" height="44" rx="13" fill="#fff1e3"/><path d="M11 24L25 10h12v12L23 36z" fill="${S}"/><circle cx="31" cy="16" r="2.6" fill="${D}"/>`),
  tax: wrap(`<rect x="2" y="2" width="44" height="44" rx="13" fill="${M}"/>${stroke('M15 33l18-18', G, 4)}<circle cx="17" cy="17" r="4" fill="none" stroke="${G}" stroke-width="4"/><circle cx="31" cy="31" r="4" fill="none" stroke="${G}" stroke-width="4"/>`),
  rate: wrap(`<rect x="2" y="2" width="44" height="44" rx="13" fill="#e9ebff"/><path d="M9 20l15-9 15 9z" fill="${I}"/><path d="M14 23v9M24 23v9M34 23v9M10 36h28" stroke="${I}" stroke-width="4" stroke-linecap="round"/>`),
  pause: wrap(`<rect x="2" y="2" width="44" height="44" rx="13" fill="#fff1e3"/><path d="M18 15v18M30 15v18" stroke="#b5600f" stroke-width="6" stroke-linecap="round"/>`),
  raise: wrap(`<rect x="2" y="2" width="44" height="44" rx="13" fill="${M}"/><rect x="9" y="16" width="30" height="18" rx="4" fill="${G}"/><circle cx="24" cy="25" r="5" fill="${L}"/>`),
  payday: wrap(`<rect x="3" y="9" width="42" height="32" rx="8" fill="${L}"/><path d="M3 18h42" stroke="${D}" stroke-width="5"/><path d="M14 31c5-7 9 5 20-4" fill="none" stroke="${D}" stroke-width="4" stroke-linecap="round"/>`),
  yes: wrap(`<circle cx="24" cy="24" r="22" fill="${G}"/>${stroke('M14 25l7 7 13-15', '#fff', 5)}`),
  no: wrap(`<circle cx="24" cy="24" r="22" fill="#a93a14"/>${stroke('M17 17l14 14M31 17L17 31', '#fff', 5)}`),
  t_goal: wrap(`<circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="24" cy="24" r="6" fill="currentColor"/>`),
  t_plan: wrap(stroke('M8 14h20M8 24h32M8 34h14M34 9v10M18 19v10M28 29v10', 'currentColor', 4)),
  t_track: wrap(stroke('M6 36l12-13 8 7 15-19', 'currentColor', 4)),
  t_check: wrap(stroke('M24 5l16 6v12c0 10-7 17-16 20C15 40 8 33 8 23V11zM16 23l6 6 11-12', 'currentColor', 4)),
  mic: wrap(`<rect x="17" y="5" width="14" height="24" rx="7" fill="currentColor"/>${stroke('M10 23c0 8 6 14 14 14s14-6 14-14M24 37v7', 'currentColor', 4)}`),
};

/** Savings path against the goal, for the dark header. */
export function pathChart({ run, before, month, w = 344, h = 158, mark }) {
  const n = Math.max(run.months, before?.months || 0);
  const top = Math.max(run.target, run.end, before?.target || 0) * 1.1;
  const L0 = 6, R = w - 8, T = 22, B = h - 22;
  const x = (k) => L0 + (k / n) * (R - L0), y = (v) => B - (v / top) * (B - T);
  const line = (rows) => rows.map((r) => `${x(r.k).toFixed(1)},${y(r.total).toFixed(1)}`).join(' ');
  const g = run.rows, last = g[g.length - 1];
  const short = run.gap > 0;
  const yT = y(run.target), yE = y(last.total), xE = x(run.months);
  const col = short ? '#ffb37a' : '#19d597';
  const safeX = x(run.months - 3);
  const dot = month != null ? g[Math.min(month, run.months)] : null;
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Savings grow to ${Math.round(last.total)} rupees by month ${run.months}. The goal is ${Math.round(run.target)} rupees.">
  <defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#19d597" stop-opacity=".42"/><stop offset="1" stop-color="#19d597" stop-opacity=".02"/></linearGradient></defs>
  <rect x="${safeX}" y="${T}" width="${xE - safeX}" height="${B - T}" fill="#effaf4" opacity=".09"/>
  <polygon points="${x(0)},${B} ${line(g)} ${xE},${B}" fill="url(#fill)"/>
  ${before ? `<polyline points="${line(before.rows)}" fill="none" stroke="#7fae9c" stroke-width="2.5" stroke-dasharray="3 6" stroke-linecap="round"/>` : ''}
  <line x1="${L0}" x2="${R}" y1="${yT}" y2="${yT}" stroke="#aab4ff" stroke-width="2.5" stroke-dasharray="8 6"/>
  <text x="${L0}" y="${yT - 7}" fill="#c3caff" font-size="16" font-weight="650">Price ₹${Math.round(run.target).toLocaleString('en-IN')}</text>
  <polyline points="${line(g)}" fill="none" stroke="#19d597" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
  ${short ? `<line x1="${xE}" x2="${xE}" y1="${yT}" y2="${yE}" stroke="${col}" stroke-width="6"/>` : ''}
  ${dot ? `<line x1="${x(dot.k)}" x2="${x(dot.k)}" y1="${T}" y2="${B}" stroke="#effaf4" stroke-width="1.5" opacity=".5"/><circle cx="${x(dot.k)}" cy="${y(dot.total)}" r="8" fill="#fff" stroke="#052e24" stroke-width="3"/>` : `<circle cx="${xE}" cy="${yE}" r="7" fill="${col}" stroke="#052e24" stroke-width="3"/>`}
  ${(mark || []).map((e) => `<circle cx="${x(e)}" cy="${B}" r="5" fill="#ffb37a"/>`).join('')}
  <text x="${L0}" y="${h - 3}" fill="#b9dccd" font-size="15">Today</text><text x="${xE}" y="${h - 3}" fill="#b9dccd" font-size="15" text-anchor="end">Month ${run.months}</text>
</svg>`;
}

/** Where the money sits each month, as shares of the total. */
export function splitChart(run, w = 344, h = 128) {
  const n = run.months, B = h - 22, bw = w / (n + 1);
  const cols = run.rows.map((r) => {
    const t = r.total || 1, d = (r.debt / t) * B, s = (r.savings / t) * B, e = (r.equity / t) * B;
    const X = (r.k * bw + 0.75).toFixed(1), W = (bw - 1.5).toFixed(1);
    return `${d ? `<rect x="${X}" y="${(B - d).toFixed(1)}" width="${W}" height="${d.toFixed(1)}" fill="#08764f"/>` : ''}${s ? `<rect x="${X}" y="${(B - s).toFixed(1)}" width="${W}" height="${s.toFixed(1)}" fill="#8fe3c2"/>` : ''}${e ? `<rect x="${X}" y="0" width="${W}" height="${e.toFixed(1)}" fill="#4353e0"/>` : ''}`;
  }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="The split month by month, from today to month ${n}">${cols}<text x="0" y="${h - 4}" fill="#44665a" font-size="15">Today</text><text x="${w}" y="${h - 4}" fill="#44665a" font-size="15" text-anchor="end">Month ${n}</text></svg>`;
}
