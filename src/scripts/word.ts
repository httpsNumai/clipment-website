// The tape of the microphone. When the word is said, the two slashes jump back past it: the clip ends just before the word.
import { SAYINGS } from './sayings';
import { COLOR, G, calm, fit, level, noise, slab, whileSeen } from './tape';

const BEFORE = 0.3, SHOW = 2.6; // seconds between the end of the clip and the word, and how long "saved" stays
const root = document.querySelector<HTMLElement>('[data-word]')!, canvas = root.querySelector('canvas')!;
const said = root.querySelector<HTMLElement>('[data-said]')!, heard = root.querySelector<HTMLElement>('[data-heard]')!;
const words = () => JSON.parse(root.dataset.text!) as { saved: string; said: string };
const home = () => Math.max(0, SAYINGS.findIndex((s) => s.lang === document.documentElement.lang));
let t = words(), pick = home(), now = 40, at = -99, mode: 'live' | 'word' | 'saved' = 'live', since = 0, back = 0, dirty = true, shown = false;

function put(i: number) { pick = i; said.textContent = SAYINGS[i].text; said.lang = SAYINGS[i].lang; said.dir = SAYINGS[i].lang === 'ar' ? 'rtl' : 'ltr'; }
function speak(i: number) {
  put(i); at = now + 0.06; mode = 'word'; back = 0; dirty = true; heard.textContent = '';
  if (calm()) { now = at + SAYINGS[i].length + 0.1; saved(); back = SAYINGS[i].length + 0.1 + BEFORE; return; }
  said.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)', offset: 0.3 }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
}
function saved() { mode = 'saved'; since = 0; dirty = true; heard.textContent = t.said.replace('{w}', SAYINGS[pick].text); }
root.querySelectorAll<HTMLButtonElement>('[data-tell]').forEach((b, i) => b.addEventListener('click', () => { shown = true; speak(i); }));
document.addEventListener('clipment:language', () => { t = words(); put(home()); at = -99; mode = 'live'; heard.textContent = ''; dirty = true; });
new ResizeObserver(() => { dirty = true; }).observe(canvas);
document.fonts?.ready.then(() => { dirty = true; });

/** The microphone by itself: a few quiet words now and then. */
const talk = (s: number) => level(4, s + 11) * 0.5;
const word = (u: number, s: number) => { let v = 0; for (const [c, k, w] of SAYINGS[pick].beats) v = Math.max(v, k * Math.exp(-(((u - c) / w) ** 2))); return v * (0.8 + 0.2 * noise(s * 40)); };

whileSeen(root, (_, dt) => {
  const long = SAYINGS[pick].length;
  if (!calm()) {
    const r = canvas.getBoundingClientRect();
    if (!shown && r.bottom < innerHeight + 40 && r.top > 0) { shown = true; setTimeout(() => { if (mode === 'live') speak(pick); }, 700); }
    if (mode !== 'saved') now += dt;
    if (mode === 'word' && now > at + long + 0.12) saved();
    if (mode === 'saved' && (since += dt) > SHOW) mode = 'live';
    const goal = mode === 'saved' ? now - at + BEFORE : 0;
    back += (goal - back) * Math.min(1, dt * 15); dirty = true;
  }
  if (!dirty) return;
  dirty = false;
  const { g, w, h } = fit(canvas), KEEP = w > 560 ? 10 : 5, s = (G * h) / 2, A = s + Math.max(18, w * 0.13), B = w - s - (w > 560 ? 40 : 10), per = (B - A) / KEEP, a = A - back * per, b = B - back * per, x0 = B - now * per;
  g.fillStyle = COLOR.tape; g.fillRect(0, 0, w, h); slab(g, a, b, h, COLOR.kept);
  let step = 1 / 64; while (step * per < 5) step *= 2;
  const thick = Math.min(3.2, step * per * 0.46), c = h * 0.54;
  for (let k = Math.floor((now - KEEP * 1.6) / step); k * step <= now; k++) {
    const q = k * step, x = x0 + q * per, u = (q - at) / long, mine = u >= 0 && u <= 1;
    if (!mine && (Math.abs(x - a) < 13 || Math.abs(x - b) < 13)) continue;
    const quiet = Math.abs(q - at - long / 2) < long / 2 + BEFORE, v = mine ? word(u, q) : quiet ? 0.02 : talk(q), y = Math.max(2.4, Math.pow(Math.min(1, v), 1.2) * h * 0.72), e = (G * y) / 2, X = x + G * (h / 2 - c);
    g.globalAlpha = mine || (x > a && x < b) ? 1 : 0.24; g.fillStyle = mine ? COLOR.sig : COLOR.chalk;
    g.beginPath(); g.moveTo(X + e - thick / 2, c - y / 2); g.lineTo(X + e + thick / 2, c - y / 2); g.lineTo(X - e + thick / 2, c + y / 2); g.lineTo(X - e - thick / 2, c + y / 2); g.fill();
  }
  g.globalAlpha = 1; slab(g, a - 8, a + 8, h, COLOR.sig); slab(g, b - 8, b + 8, h, COLOR.sig);
  const ar = document.documentElement.lang === 'ar', done = mode === 'saved';
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.direction = done && ar ? 'rtl' : 'ltr'; g.fillStyle = COLOR.chalk;
  g.font = done ? (ar ? '600 17px Alexandria' : '700 18px "Space Grotesk"') : '400 14px "DM Mono"';
  const say = done ? t.saved : `-00:${String(KEEP).padStart(2, '0')}`, X = a + s - G * 22 + 22;
  g.textAlign = 'left'; if (g.direction === 'rtl') g.textAlign = 'right'; g.fillText(say, g.direction === 'rtl' ? X + g.measureText(say).width : X, 22);
});
