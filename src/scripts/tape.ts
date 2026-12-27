// The tape: one lane of slanted lines for each sound, and the two slashes of the brand around the part that is kept.
export const G = 0.6180339887; // how far everything leans
export const COLOR = { sig: '#FF5426', ink: '#111114', chalk: '#F7F6F1', tape: '#17171A', kept: '#28282D', dim: '#A7A6AC' };
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const noise = (x: number) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return rnd(i) + (rnd(i + 1) - rnd(i)) * u; };

/** How loud a sound is by itself: 0 game, 1 voice chat, 2 music, 3 browser, 4 microphone. */
export function level(lane: number, t: number) {
  if (lane === 0) { const q = clamp((0.55 * noise(t * 0.9 + 231) + 0.45 * noise(t * 2.3 + 161.7) - 0.2) * 1.7); return clamp(0.22 + 0.6 * q * q * (0.7 + 0.42 * noise(t * 8)) + 0.12 * noise(t * 15)); }
  if (lane === 2) return clamp(0.26 + 0.6 * Math.exp(-((((t * 2) % 1) + 1) % 1) * 2.6) + 0.1 * noise(t * 9));
  const on = [0, 0.46, 0, 0.62, 0.5][lane];
  return noise(t * 0.7 + 60 * lane) > on ? clamp(0.26 + 0.6 * noise(t * 6 + 30 * lane)) : 0.02;
}

export type Lane = { y: number; h: number; vol: number; get: (t: number) => number };
type View = { w: number; h: number; x0: number; per: number; from: number; to: number; a: number; b: number; rest?: number };

/** A slanted bar with the whole height of the tape. */
export function slab(g: CanvasRenderingContext2D, a: number, b: number, h: number, color: string) {
  const s = (G * h) / 2;
  g.beginPath(); g.moveTo(a + s, 0); g.lineTo(b + s, 0); g.lineTo(b - s, h); g.lineTo(a - s, h); g.fillStyle = color; g.fill();
}

/** x0 is where second 0 is, per the width of a second. a and b are the middles of the slashes. */
export function lanes(g: CanvasRenderingContext2D, v: View, rows: Lane[]) {
  let dt = 1 / 64;
  while (dt * v.per < 4.4) dt *= 2;
  const step = dt * v.per, thick = Math.min(2.4, step * 0.46);
  rows.forEach((r, i) => {
    const c = r.y + r.h / 2, lean = G * (v.h / 2 - c);
    g.fillStyle = 'rgba(247,246,241,.07)';
    if (i) g.fillRect(0, Math.round(r.y), v.w, 1);
    g.fillStyle = COLOR.chalk;
    const i0 = Math.max(Math.ceil(v.from / dt), Math.floor((-lean - 60 - v.x0) / v.per / dt)), i1 = Math.min(Math.floor(v.to / dt), Math.ceil((v.w - lean + 60 - v.x0) / v.per / dt));
    for (let k = i0; k <= i1; k++) {
      const x = v.x0 + k * step;
      if (Math.abs(x - v.a) < 11 || Math.abs(x - v.b) < 11) continue;
      const inside = x > v.a && x < v.b;
      g.globalAlpha = r.vol <= 0.001 ? 0.16 : inside ? 1 : v.rest ?? 0.24;
      const loud = r.vol <= 0.001 ? 0 : r.get(k * dt) * Math.pow(r.vol, 0.8), h = Math.max(1.8, Math.pow(clamp(loud), 1.25) * r.h * 0.84), X = x + lean, e = (G * h) / 2;
      g.beginPath(); g.moveTo(X + e - thick / 2, c - h / 2); g.lineTo(X + e + thick / 2, c - h / 2); g.lineTo(X - e + thick / 2, c + h / 2); g.lineTo(X - e - thick / 2, c + h / 2); g.fill();
    }
  });
  g.globalAlpha = 1;
}

/** A canvas that is as sharp as the display. Returns its size in CSS pixels. */
export function fit(c: HTMLCanvasElement) {
  const k = Math.min(window.devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight, W = Math.round(w * k), H = Math.round(h * k);
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  const g = c.getContext('2d')!;
  g.setTransform(k, 0, 0, k, 0, 0);
  return { g, w, h };
}

/** Calls draw for every picture while the element can be seen, and stops the work when it cannot. */
export function whileSeen(el: Element, draw: (now: number, dt: number) => void) {
  let seen = false, id = 0, last = 0;
  const tick = (now: number) => { id = requestAnimationFrame(tick); draw(now, Math.min(0.1, (now - (last || now)) / 1000)); last = now; };
  const set = () => { const go = seen && !document.hidden; if (go && !id) { last = 0; id = requestAnimationFrame(tick); } else if (!go && id) { cancelAnimationFrame(id); id = 0; } };
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; set(); }).observe(el);
  document.addEventListener('visibilitychange', set);
}
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
