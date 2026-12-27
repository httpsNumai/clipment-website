// The sounds of a saved clip. The tape shows at once what a slider does.
import { COLOR, G, calm, fit, lanes, level, noise, slab, whileSeen } from './tape';

const root = document.querySelector<HTMLElement>('[data-mixer]')!;
const canvas = root.querySelector('canvas')!, SECONDS = 12;
const rows = [...root.querySelectorAll<HTMLElement>('[data-row]')].map((el) => ({
  el, range: el.querySelector<HTMLInputElement>('input')!, mute: el.querySelector<HTMLButtonElement>('button')!, out: el.querySelector('output')!, vol: 0, muted: false,
}));
let dirty = true, head = 3;
// the friend who screams, five seconds in
const loud = (i: number, s: number) => (i === 1 && s > 5 && s < 7.6 ? 0.82 + 0.18 * noise(s * 13) : i === 1 ? level(1, s + 9) * 0.55 : i === 0 ? level(0, s + 21) : level(i, s + 14));
const goal = (r: (typeof rows)[0]) => (r.muted ? 0 : Number(r.range.value) / 100);
function show(r: (typeof rows)[0]) {
  r.range.style.setProperty('--v', `${r.range.value}%`); r.out.textContent = `${r.range.value}%`;
  r.mute.setAttribute('aria-pressed', String(r.muted)); r.el.toggleAttribute('data-muted', r.muted); dirty = true;
}
rows.forEach((r) => {
  r.vol = goal(r); show(r);
  r.range.addEventListener('input', () => { if (Number(r.range.value) > 0) r.muted = false; show(r); });
  r.mute.addEventListener('click', () => { r.muted = !r.muted; show(r); });
});
root.querySelectorAll<HTMLButtonElement>('[data-mix]').forEach((b) => b.addEventListener('click', () => {
  rows.forEach((r, i) => { r.muted = b.dataset.mix === 'only' && i !== 0; if (!r.muted && Number(r.range.value) < 5) r.range.value = '100'; show(r); });
}));
new ResizeObserver(() => { dirty = true; }).observe(canvas);

whileSeen(root, (_, dt) => {
  for (const r of rows) { const g = goal(r); if (Math.abs(g - r.vol) > 0.002) { r.vol = calm() ? g : r.vol + (g - r.vol) * Math.min(1, dt * 11); dirty = true; } }
  if (!calm()) { head = (head + dt) % (SECONDS + 0.6); dirty = true; }
  if (!dirty) return;
  dirty = false;
  const { g, w, h } = fit(canvas), s = (G * h) / 2, a = s + 14, b = w - s - 14, per = (b - a) / SECONDS, lane = h / 5;
  g.fillStyle = COLOR.tape; g.fillRect(0, 0, w, h); slab(g, a, b, h, COLOR.kept);
  lanes(g, { w, h, x0: a, per, from: 0, to: SECONDS, a, b }, rows.map((r, i) => ({ y: i * lane, h: lane, vol: r.vol, get: (q) => loud(i, q) })));
  if (head < SECONDS) { const x = a + head * per; slab(g, x - 1.25, x + 1.25, h, COLOR.chalk); }
  slab(g, a - 7, a + 7, h, COLOR.sig); slab(g, b - 7, b + 7, h, COLOR.sig);
});
