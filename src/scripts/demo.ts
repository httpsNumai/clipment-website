// The first screen: type, and whatever just happened can be saved. It works like Clipment itself, a memory that always holds the last seconds.
// What is typed here stays in this page: it is drawn, and forgotten when the page is closed.
import { Ball, KEYS, Picture, RATE, ROW, keyAt, type Kind } from './keys';
import { COLOR, G, calm, fit, lanes, level, noise, slab, whileSeen } from './tape';

const KEEP = 10; // seconds a press saves
const HOLD = 24; // seconds the tape remembers
const VOICES = 30; // sound levels a second
type Word = { at: number; done: number; s: string; hand: boolean }; // from the first letter to the last, in steps
type Say = { at: number; s: string }; // what stood on the wall from this step on
type Clip = { rows: Float32Array; sounds: Float32Array; from: number; to: number; words: Word[]; wall: Say[] };
type Text = Record<string, string> & { auto: string[] };

const root = document.querySelector<HTMLElement>('[data-demo]')!;
const get = <T extends HTMLElement>(n: string) => root.querySelector<T>(`[data-${n}]`)!;
const read = () => JSON.parse(root.dataset.text!) as Text;
let t = read(), rtl = document.documentElement.dir === 'rtl';
const stage = get('stage'), canvas = get<HTMLCanvasElement>('picture'), tape = get<HTMLCanvasElement>('tape'), key = get<HTMLButtonElement>('save'), still = stage.querySelector('img')!, wall = get('wall');
const say = get('say'), small = get('small'), big = get('big'), label = get('label'), pause = get<HTMLButtonElement>('pause'), flash = get('flash'), shelf = get('shelf'), list = get('list'), what = get('what');

const ball = new Ball(), SAVE = keyAt('SAVE'), SPACE = keyAt('SPACE'), BACK = keyAt('bksp');
const rows = new Float32Array((KEEP + 1) * RATE * ROW), sounds = new Float32Array(HOLD * VOICES * 5);
const nRows = rows.length / ROW, nSounds = sounds.length / 5;
let typed: Word[] = [], said: Say[] = [], lastLetter = -1e9, lastHand = -1e9, lastHit = -1e9;
let mode: 'live' | 'closing' | 'watch' = 'live', since = 0, left = 0, clip: Clip | null = null, paused = calm(), count = 0;
let picture: Picture | null = null, owed = 0, hintUntil = 0, dirty = true;

// ---------- letters
const on = () => said[said.length - 1]?.s ?? '';
function show(s: string) { said.push({ at: ball.steps, s }); said = said.filter((_, i, all) => i === all.length - 1 || ball.steps - all[i + 1].at < HOLD * RATE); }
function letter(ch: string, hand: boolean) {
  let w = typed[typed.length - 1];
  if (!w || w.hand !== hand || !on() || ball.steps - lastLetter > RATE * 1.6 || w.s.length >= 12) {
    if (ch === ' ') return;
    typed.push((w = { at: ball.steps, done: ball.steps, s: '', hand })); typed = typed.filter((q) => ball.steps - q.done < HOLD * RATE);
  }
  if (ch === ' ' && w.s.endsWith(' ')) return;
  w.s += ch; w.done = lastLetter = ball.steps; show(w.s);
}
function erase() {
  const w = typed[typed.length - 1]; if (!w || !on() || !w.hand) return;
  w.s = w.s.slice(0, -1); lastLetter = ball.steps; show(w.s); if (!w.s) typed.pop();
}
/** A key was pressed by the visitor. */
function hand(i: number, ch = '') {
  if (auto?.i) { typed.pop(); show(''); } // the ball leaves its own word unfinished
  lastHand = ball.steps; auto = null; ball.press(i);
  if (i === BACK) erase(); else letter(i === SPACE ? ' ' : (ch || (rtl && KEYS[i].ar) || KEYS[i].en).toUpperCase(), true);
}
// Nobody types: the ball writes something by itself.
let auto: { s: string; i: number; key: number } | null = null, next = 0, turn = 0;
function alone() {
  if (ball.steps < next || ball.steps - lastHand < RATE * 5) return;
  auto ??= { s: t.auto[turn++ % t.auto.length], i: 0, key: -1 };
  const ch = auto.s[auto.i]; auto.key = ch === ' ' ? SPACE : KEYS.findIndex((k) => k.en === ch || k.ar === ch);
  ball.to(auto.key, auto.i ? 0.3 : 0.44); next = ball.steps + (auto.i ? 20 : 29);
}
ball.onHit = (i) => {
  lastHit = ball.steps;
  if (!auto || auto.key !== i) return;
  letter(auto.s[auto.i], false); auto.key = -1;
  if (++auto.i >= auto.s.length) { auto = null; next = ball.steps + RATE * 2.1; }
};

// ---------- the memory
function step() {
  alone(); ball.step();
  if (on() && ball.steps - lastLetter > RATE * 2.6) show('');
  rows.set(ball.row, (ball.steps % nRows) * ROW);
  if (ball.steps % (RATE / VOICES)) return;
  const s = ball.steps / RATE, i = (Math.round(s * VOICES) % nSounds) * 5, w = typed[typed.length - 1], e = w && w.s.length > 2 ? s - w.done / RATE : 99, hit = s - lastHit / RATE;
  const after = (a: number, b: number) => (e > a && e < b ? 0.72 + 0.28 * noise(s * 11 + a) : 0);
  sounds[i] = Math.max(0.05 + 0.07 * noise(s * 9), hit < 1 ? 0.98 * Math.exp(-hit * 9) : 0);
  sounds[i + 1] = Math.max(level(1, s) * 0.72, after(0.45, 1.5));
  sounds[i + 2] = level(2, s);
  sounds[i + 3] = level(3, s) * 0.7;
  sounds[i + 4] = Math.max(level(4, s) * 0.68, after(0.15, 0.9));
}
for (let i = 0; i < 20 * RATE && (i < 13 * RATE || auto || !ball.still); i++) step(); // the tape is not empty when somebody comes

// ---------- the tape
function drawTape() {
  const { g, w, h } = fit(tape), top = 28, s = (G * h) / 2, lane = (h - top) / 5;
  let a = s + Math.max(16, w * 0.1), b = w - s - (w > 560 ? 50 : 8);
  const c = mode === 'watch' ? clip : null, end = c ? c.to : ball.steps / RATE, per = (b - a) / KEEP, x0 = b - end * per, A = a, B = b;
  if (mode === 'closing') { const q = Math.min(1, since / 0.24), k = q * q * (3 - 2 * q), mid = (a + b) / 2; a += (mid - 9 - a) * k; b += (mid + 9 - b) * k; }
  else if (c && since < 0.36) { const k = Math.pow(1 - since / 0.36, 4), mid = (a + b) / 2; a += (mid - 9 - a) * k; b += (mid + 9 - b) * k; }
  g.fillStyle = COLOR.tape; g.fillRect(0, 0, w, h);
  slab(g, a, b, h, COLOR.kept);
  const src = c ? c.sounds : sounds, first = end - HOLD + 0.2;
  lanes(g, { w, h, x0, per, from: Math.max(0, first), to: end, a, b }, [0, 1, 2, 3, 4].map((i) => ({ y: top + i * lane, h: lane, vol: 1, get: (q) => src[((Math.floor(q * VOICES) % nSounds) + nSounds) % nSounds * 5 + i] })));
  g.textBaseline = 'middle'; g.font = rtl ? '600 13px Alexandria, "Space Grotesk"' : '700 13px "Space Grotesk", Alexandria'; g.textAlign = 'left'; g.direction = 'ltr';
  const used: number[][] = [[-1e9, A + s + 72], [B + s - 14, 1e9]]; // the newest word gets its place first
  for (const m of [...(c ? c.words : typed)].reverse()) {
    const x = x0 + (m.at / RATE) * per, lean = (y: number) => x + G * (h / 2 - y);
    if (x < A + 4 || x > B - 4 || mode === 'closing') continue;
    g.strokeStyle = 'rgba(255,84,38,.75)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(lean(6), 6); g.lineTo(lean(h), h); g.stroke();
    const word = m.s.trim(), W = g.measureText(word).width, X = [lean(14) + 9, lean(14) - 9 - W].find((q) => used.every(([l, r]) => q > r || q + W < l));
    if (X !== undefined) { g.fillStyle = COLOR.chalk; g.fillText(word, X, 15); used.push([X - 12, X + W + 12]); }
  }
  if (c) { const x = A + (B - A) * Math.min(1, left / Math.max(1, c.rows.length / ROW - 1)); slab(g, x - 1.25, x + 1.25, h, COLOR.chalk); }
  slab(g, a - 7, a + 7, h, COLOR.sig); slab(g, b - 7, b + 7, h, COLOR.sig);
  if (mode !== 'closing') {
    g.font = '400 13px "DM Mono"'; g.fillStyle = COLOR.chalk; g.fillText(`-00:${KEEP}`, a + s + 14, 15);
    if (w > 560 && !c) { g.font = rtl ? '400 13px Alexandria' : '400 13px "DM Mono"'; g.fillStyle = COLOR.dim; g.direction = rtl ? 'rtl' : 'ltr'; g.fillText(t.now, b + s + 12, 15); }
  }
}

// ---------- the word on the wall, behind the ball
let written = '';
function write(s: string) {
  s = s.trim(); if (s === written) return; written = s;
  wall.textContent = s; wall.style.setProperty('--n', String(Math.max(4, [...s].length)));
}
const wallAt = (q: Say[], step: number) => { let s = ''; for (const v of q) if (v.at <= step) s = v.s; return s; };

// ---------- saving and watching
function save() {
  if (mode === 'watch') return live();
  if (mode !== 'live') return;
  const to = ball.steps, n = Math.min(KEEP * RATE, to), r = new Float32Array(n * ROW);
  for (let i = 0; i < n; i++) { const k = (to - n + 1 + i) % nRows; r.set(rows.subarray(k * ROW, k * ROW + ROW), i * ROW); }
  clip = { rows: r, sounds: sounds.slice(), from: (to - n) / RATE, to: to / RATE, words: typed.filter((m, i) => m.done > to - n && m.s.trim() && !(auto?.i && i === typed.length - 1)).map((m) => ({ ...m })), wall: said.slice() };
  mode = 'closing'; since = 0; hintUntil = 0; delete root.dataset.hint; root.dataset.mode = 'closing'; ball.releaseAll(); ball.row[10 + SAVE] = 1;
  if (!calm()) flash.animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: 380, easing: 'ease-out' });
  add(clip);
}
function watch(c: Clip) { clip = c; mode = 'watch'; since = 0; left = 0; root.dataset.mode = 'watch'; labels(); }
function live() { mode = 'live'; clip = null; root.dataset.mode = 'live'; labels(); dirty = true; }
const coarse = matchMedia('(pointer: coarse)');
function labels() {
  const w = mode === 'watch';
  small.textContent = w ? t.saved : t.last; big.textContent = w ? t.yours.replace('{n}', String(KEEP)) : t.seconds; label.textContent = w ? t.back : t.save; what.textContent = w ? t.replay : coarse.matches ? t.tap : t.drive;
}
const saved = new Map<HTMLElement, { n: number; s: string }>();
function name(li: HTMLElement) {
  const { n, s } = saved.get(li)!, word = s || t.calm;
  li.querySelector('button')!.setAttribute('aria-label', t.watch.replace('{n}', String(n)).replace('{what}', word));
  li.querySelector('span')!.textContent = word; li.querySelector('small')!.textContent = t.seconds;
}
/** One moment of a clip as a small picture. */
function frame(c: Clip, i: number) {
  const k = document.createElement('canvas'), g = k.getContext('2d')!; k.width = 384; k.height = 216;
  g.fillStyle = getComputedStyle(stage).backgroundColor; g.fillRect(0, 0, 384, 216);
  const s = wallAt(c.wall, c.from * RATE + 1 + i).trim(); g.fillStyle = COLOR.chalk; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let z = 64; s; z -= 4) { g.font = `${rtl ? 800 : 700} ${z}px ${rtl ? 'Alexandria, "Space Grotesk"' : '"Space Grotesk", Alexandria'}`; if (g.measureText(s).width < 224 || z < 20) { g.fillText(s, 230, 44); break; } }
  picture!.draw(c.rows, i * ROW); const z = 384 / canvas.width; g.drawImage(canvas, 0, 216 - canvas.height * z, 384, canvas.height * z); dirty = true;
  return k.toDataURL('image/jpeg', 0.88);
}
function add(c: Clip) {
  const n = c.rows.length / ROW, m = [...c.words].reverse().find((q) => q.hand) ?? c.words[c.words.length - 1], i = m ? Math.max(0, Math.min(n - 1, m.done - Math.round(c.from * RATE) + 2)) : Math.floor(n / 2);
  const li = document.createElement('li'), b = document.createElement('button'), im = document.createElement('img');
  b.type = 'button'; im.alt = ''; im.width = 384; im.height = 216; im.src = picture ? frame(c, i) : still.currentSrc;
  b.append(im, document.createElement('span'), document.createElement('small')); b.addEventListener('click', () => { watch(c); stage.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); });
  li.append(b); saved.set(li, { n: ++count, s: m?.s.trim() ?? '' }); name(li);
  list.prepend(li); while (list.children.length > 5) { saved.delete(list.lastElementChild as HTMLElement); list.lastElementChild!.remove(); }
  shelf.dataset.open = '';
  say.textContent = `${t.saved}. ${t.savedText.replace('{n}', String(KEEP)).replace('{what}', m?.s.trim() || t.calm)}`;
}

// The page has changed its language (turn.ts). The ball plays on.
document.addEventListener('clipment:language', () => {
  const was = t.auto; t = read(); rtl = document.documentElement.dir === 'rtl'; auto = null;
  // the words of the ball change too, those of the visitor stay
  const other = (q: string) => t.auto[was.indexOf(q)] ?? '';
  if (on() && !typed[typed.length - 1]?.hand) show(other(on()));
  typed = typed.map((w) => (w.hand ? w : { ...w, s: other(w.s) })).filter((w) => w.s);
  hintUntil = 0; delete root.dataset.hint; say.textContent = '';
  labels(); setPause(paused); saved.forEach((_, li) => name(li)); size();
});

// ---------- hands
const CODES: Record<string, string> = { Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Space: 'SPACE', Backspace: 'bksp' };
const codes = new Map(KEYS.map((k, i) => [/^[A-Z]$/.test(k.id) ? `Key${k.id}` : /^\d$/.test(k.id) ? `Digit${k.id}` : Object.keys(CODES).find((c) => CODES[c] === k.id) ?? '', i]));
const seen = () => { const r = stage.getBoundingClientRect(); return Math.min(r.bottom, innerHeight) - Math.max(r.top, 64) > Math.min(r.height, innerHeight) * 0.35; };
key.addEventListener('click', save);
addEventListener('keydown', (e) => {
  if (e.key === 'F10' && e.altKey && !e.repeat) { const r = root.getBoundingClientRect(); if (r.bottom < 80 || r.top > innerHeight - 80) return; e.preventDefault(); key.classList.add('down'); setTimeout(() => key.classList.remove('down'), 160); save(); return; }
  if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing || paused || away || !picture || !seen()) return;
  const el = e.target as HTMLElement, i = codes.get(e.code), enter = e.code === 'Enter', typing = ball.steps - lastHand < RATE * 2.5 && mode === 'live';
  if (el.closest?.('input, textarea, select, [contenteditable]') || (i === undefined && !enter)) return;
  // these keys do something else on a page, unless somebody is in the middle of a word
  if (enter || i === SPACE || i === BACK) { if (!typing || el.closest?.('a, button, summary')) return; e.preventDefault(); }
  else if (typing && (e.key === '/' || e.key === "'")) e.preventDefault();
  if (e.repeat) return;
  if (enter) return save(); // the orange key lies where Enter is
  if (mode === 'watch') live();
  if (mode === 'live') hand(i!, e.key.length < 3 ? e.key : '');
});
addEventListener('keyup', (e) => { const i = codes.get(e.code); if (i !== undefined) ball.release(i); });
addEventListener('blur', () => ball.releaseAll());
let finger = -1;
const under = (e: PointerEvent) => { if (!picture || (e.target as HTMLElement).closest('button')) return -1; const r = stage.getBoundingClientRect(); return picture.hit(e.clientX - r.left, e.clientY - r.top); };
stage.addEventListener('pointerdown', (e) => {
  const i = under(e); if (i < 0 || e.button) return;
  if (paused) setPause(false);
  if (i === SAVE) return save();
  if (mode === 'watch') live();
  if (mode === 'live') { finger = i; hand(i); }
});
stage.addEventListener('pointermove', (e) => {
  const i = under(e); if (e.pointerType === 'mouse') stage.style.cursor = i < 0 ? '' : 'pointer';
  if (finger < 0 || i < 0 || i === finger || i === SAVE || mode !== 'live') return;
  ball.release(finger); finger = i; hand(i);
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (finger >= 0) ball.release(finger); finger = -1; });
function setPause(p: boolean) { paused = p; pause.setAttribute('aria-pressed', String(p)); pause.setAttribute('aria-label', p ? t.play : t.pause); dirty = true; }
pause.addEventListener('click', () => { setPause(!paused); if (mode === 'watch') live(); });

// The loading screen (load.ts) uses the same ball. Until it lands here, nothing moves.
let away = 'load' in document.documentElement.dataset;
document.addEventListener('clipment:where', (e) => { if (!picture) return; const r = stage.getBoundingClientRect(), [x, y, s] = picture.spot(ball.row); (e as CustomEvent).detail.ball = [r.left + x, r.top + y, s]; });
document.addEventListener('clipment:land', () => { if (!away) return; away = false; if (paused) return; root.dataset.landed = ''; setTimeout(() => { delete root.dataset.landed; }, 700); lastLetter = ball.steps; next = Math.max(next, ball.steps + RATE * 2.1); ball.land(); }); // the word stays a moment, and the next one is a word of its own

// ---------- drawing
const upright = matchMedia('(max-width: 640px) and (orientation: portrait)'); // the same rule as in Demo.astro
let slow = 0, shrink = 1;
function size() { picture?.size(stage.clientWidth, stage.clientHeight, Math.min(devicePixelRatio || 1, 2) * shrink, { x: still.offsetLeft, y: still.offsetTop, w: still.offsetWidth, h: still.offsetHeight }); dirty = true; }
async function open() {
  const kind: Kind = upright.matches ? 'tall' : 'wide';
  await picture?.load(kind, kind === 'tall' ? stage.querySelector('source')!.srcset : still.src); size();
}
const fail = () => { picture = null; delete root.dataset.ready; };
const start = () => { try { picture = new Picture(canvas); open().then(() => { root.dataset.ready = ''; }).catch(fail); } catch { fail(); } };
if (away) requestAnimationFrame(() => setTimeout(start)); else start(); // the loading screen is on the screen first, this takes a moment
upright.addEventListener('change', () => { open().catch(fail); });
canvas.addEventListener('webglcontextlost', fail);
new ResizeObserver(size).observe(stage);
new ResizeObserver(() => { dirty = true; }).observe(tape);
document.fonts?.ready.then(() => { dirty = true; });
setPause(paused); labels();

whileSeen(root, (_, dt) => {
  since += dt;
  if (mode === 'closing' && since > 0.34) watch(clip!);
  if (mode === 'live' && !paused && !away) {
    owed = Math.min(owed + dt * RATE, 8);
    while (owed >= 1) { step(); owed--; }
    const w = typed[typed.length - 1], rest = w ? ball.steps - w.done : 0;
    if (w?.hand && w.s.length > 2 && rest > RATE * 0.7 && rest < RATE && !hintUntil) { small.textContent = t.keep; root.dataset.hint = ''; hintUntil = ball.steps + RATE * 4; }
    if (hintUntil && ball.steps > hintUntil) { hintUntil = 0; delete root.dataset.hint; small.textContent = t.last; }
  } else if (mode === 'live' && !dirty) return;
  dirty = false;
  if (mode === 'watch' && clip) {
    const n = clip.rows.length / ROW; if (since > 0.36) left += dt * RATE;
    const i = Math.min(n - 1, Math.floor(left)); picture?.draw(clip.rows, i * ROW); write(wallAt(clip.wall, clip.from * RATE + 1 + i));
    if (left > n + RATE * 0.5) live();
  } else { picture?.draw(ball.row); write(on()); }
  // a PC that cannot keep up gets a smaller picture
  slow = dt > 0.04 ? slow + 1 : Math.max(0, slow - 0.5);
  if (slow > 24 && shrink > 0.45) { shrink *= 0.7; slow = 0; size(); }
  drawTape();
});
