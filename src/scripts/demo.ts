// The first screen: drive, and whatever just happened can be saved. It works like Clipment itself, a memory that always holds the last seconds.
import { Drive, Picture, RATE, ROW, type Moment } from './game';
import { COLOR, G, calm, fit, lanes, level, noise, slab, whileSeen } from './tape';

const KEEP = 10; // seconds a press saves
const HOLD = 24; // seconds the tape remembers
const VOICES = 30; // sound levels a second
type Clip = { rows: Float32Array; sounds: Float32Array; from: number; to: number; moments: Moment[] };

const root = document.querySelector<HTMLElement>('[data-demo]')!;
const get = <T extends HTMLElement>(n: string) => root.querySelector<T>(`[data-${n}]`)!;
const words = () => JSON.parse(root.dataset.text!) as Record<string, string>;
let t = words(), rtl = document.documentElement.dir === 'rtl';
const stage = get('stage'), canvas = get<HTMLCanvasElement>('picture'), tape = get<HTMLCanvasElement>('tape'), key = get<HTMLButtonElement>('save');
const shout = get('shout'), say = get('say'), small = get('small'), big = get('big'), label = get('label'), pause = get<HTMLButtonElement>('pause'), flash = get('flash'), shelf = get('shelf'), list = get('list'), what = get('what');

const drive = new Drive();
const rows = new Float32Array((KEEP + 1) * RATE * ROW), sounds = new Float32Array(HOLD * VOICES * 5);
const nRows = rows.length / ROW, nSounds = sounds.length / 5;
let moments: Moment[] = [], last: Moment | null = null, shown = -1e9, driving = false, left = 0;
let mode: 'live' | 'closing' | 'watch' = 'live', since = 0, clip: Clip | null = null, paused = calm(), count = 0;
let picture: Picture | null = null, owed = 0, hintUntil = 0, dirty = true;
const now = () => drive.steps / RATE;

drive.onMoment = (m) => {
  // while nobody drives, only now and then: the car passes others closely all the time
  if (m.kind === 'close' && !driving && m.at - shown < RATE * 9) return;
  shown = m.at; last = m; moments.push(m); moments = moments.filter((q) => m.at - q.at < HOLD * RATE);
  if (mode === 'live' && root.dataset.ready) tell(m);
};
function step() {
  drive.step();
  rows.set(drive.row, (drive.steps % nRows) * ROW);
  if (drive.steps % (RATE / VOICES)) return;
  const s = now(), i = (Math.round(s * VOICES) % nSounds) * 5, e = last ? s - last.at / RATE : 99, r = drive.row;
  const after = (a: number, b: number) => (e > a && e < b ? 0.72 + 0.28 * noise(s * 11 + a) : 0);
  sounds[i] = Math.max(level(0, s) * 0.85 + Math.min(0.2, Math.abs(r[3]) * 2), r[5]);
  sounds[i + 1] = Math.max(level(1, s) * 0.72, after(0.35, last?.kind === 'crash' ? 2 : 1.3));
  sounds[i + 2] = level(2, s);
  sounds[i + 3] = level(3, s) * 0.7;
  sounds[i + 4] = Math.max(level(4, s) * 0.68, after(0.1, 0.8));
}
for (let i = 0; i < 13 * RATE; i++) step(); // the tape is not empty when somebody comes

// ---------- the tape
function drawTape() {
  const { g, w, h } = fit(tape), top = 28, s = (G * h) / 2, lane = (h - top) / 5;
  let a = s + Math.max(16, w * 0.1), b = w - s - (w > 560 ? 50 : 8);
  const c = mode === 'watch' ? clip : null, end = c ? c.to : now(), per = (b - a) / KEEP, x0 = b - end * per, A = a, B = b;
  if (mode === 'closing') { const q = Math.min(1, since / 0.24), k = q * q * (3 - 2 * q), mid = (a + b) / 2; a += (mid - 9 - a) * k; b += (mid + 9 - b) * k; }
  else if (c && since < 0.36) { const k = Math.pow(1 - since / 0.36, 4), mid = (a + b) / 2; a += (mid - 9 - a) * k; b += (mid + 9 - b) * k; }
  g.fillStyle = COLOR.tape; g.fillRect(0, 0, w, h);
  slab(g, a, b, h, COLOR.kept);
  const src = c ? c.sounds : sounds, first = end - HOLD + 0.2;
  lanes(g, { w, h, x0, per, from: Math.max(0, first), to: end, a, b }, [0, 1, 2, 3, 4].map((i) => ({ y: top + i * lane, h: lane, vol: 1, get: (q) => src[((Math.floor(q * VOICES) % nSounds) + nSounds) % nSounds * 5 + i] })));
  g.textBaseline = 'middle';
  for (const m of c ? c.moments : moments) {
    const x = x0 + (m.at / RATE) * per, lean = (y: number) => x + G * (h / 2 - y);
    if (x < A + 4 || x > B - 4 || mode === 'closing') continue;
    g.strokeStyle = 'rgba(255,84,38,.75)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(lean(6), 6); g.lineTo(lean(h), h); g.stroke();
    const word = t[m.kind]; g.font = rtl ? '600 13px Alexandria' : '700 13px "Space Grotesk"'; g.direction = rtl ? 'rtl' : 'ltr'; g.textAlign = 'left';
    const W = g.measureText(word).width, X = lean(14) + 9;
    if (X - (A + s) > 74 && X + W < B + s - 14) { g.fillStyle = COLOR.chalk; g.fillText(word, X, 15); }
  }
  if (c) { const x = A + (B - A) * Math.min(1, left / Math.max(1, c.rows.length / ROW - 1)); slab(g, x - 1.25, x + 1.25, h, COLOR.chalk); }
  slab(g, a - 7, a + 7, h, COLOR.sig); slab(g, b - 7, b + 7, h, COLOR.sig);
  if (mode !== 'closing') {
    g.font = '400 13px "DM Mono"'; g.direction = 'ltr'; g.textAlign = 'left'; g.fillStyle = COLOR.chalk; g.fillText(`-00:${KEEP}`, a + s + 14, 15);
    if (w > 560 && !c) { g.font = rtl ? '400 13px Alexandria' : '400 13px "DM Mono"'; g.fillStyle = COLOR.dim; g.direction = rtl ? 'rtl' : 'ltr'; g.fillText(t.now, b + s + 12, 15); }
  }
}

// ---------- saving and watching
function save() {
  if (mode === 'watch') return live();
  if (mode !== 'live') return;
  const to = drive.steps, n = Math.min(KEEP * RATE, to), r = new Float32Array(n * ROW);
  for (let i = 0; i < n; i++) { const k = (to - n + 1 + i) % nRows; r.set(rows.subarray(k * ROW, k * ROW + ROW), i * ROW); }
  clip = { rows: r, sounds: sounds.slice(), from: (to - n) / RATE, to: to / RATE, moments: moments.filter((m) => m.at > to - n).map((m) => ({ ...m })) };
  mode = 'closing'; since = 0; hintUntil = 0; root.dataset.mode = 'closing';
  if (!calm()) flash.animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: 380, easing: 'ease-out' });
  add(clip);
}
function watch(c: Clip) { clip = c; mode = 'watch'; since = 0; left = 0; root.dataset.mode = 'watch'; write(); }
function live() { mode = 'live'; clip = null; root.dataset.mode = 'live'; write(); dirty = true; }
function write() {
  const w = mode === 'watch';
  small.textContent = w ? t.saved : t.last; big.textContent = w ? t.yours.replace('{n}', String(KEEP)) : t.seconds; label.textContent = w ? t.back : t.save; what.textContent = w ? t.replay : t.drive;
}
function tell(m: Moment) {
  shout.textContent = t[m.kind];
  shout.getAnimations().forEach((a) => a.cancel());
  shout.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none', offset: 0.12 }, { opacity: 1, transform: 'none', offset: 0.75 }, { opacity: 0, transform: 'none' }], { duration: 1500, easing: 'ease-out' });
  small.textContent = m.kind === 'crash' ? t.keepCrash : t.keep; root.dataset.hint = ''; hintUntil = drive.steps + RATE * 4;
}
const saved = new Map<HTMLElement, { n: number; kind: string }>();
function name(li: HTMLElement) {
  const { n, kind } = saved.get(li)!;
  li.querySelector('button')!.setAttribute('aria-label', t.watch.replace('{n}', String(n)).replace('{what}', t[kind]));
  li.querySelector('span')!.textContent = t[kind]; li.querySelector('small')!.textContent = t.seconds;
}
function add(c: Clip) {
  const m = c.moments[c.moments.length - 1], n = c.rows.length / ROW;
  const li = document.createElement('li'), b = document.createElement('button'), im = document.createElement('img');
  const at = m ? Math.max(0, Math.min(n - 1, m.at - Math.round(c.from * RATE) - 4)) : Math.floor(n / 2);
  b.type = 'button'; im.alt = ''; im.width = 384; im.height = 216; im.src = picture ? picture.still(c.rows, at * ROW) : stage.querySelector('img')?.currentSrc ?? '';
  b.append(im, document.createElement('span'), document.createElement('small')); b.addEventListener('click', () => { watch(c); stage.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); });
  li.append(b); saved.set(li, { n: ++count, kind: m?.kind ?? 'calm' }); name(li);
  list.prepend(li); while (list.children.length > 5) { saved.delete(list.lastElementChild as HTMLElement); list.lastElementChild!.remove(); }
  shelf.dataset.open = '';
  say.textContent = `${t.saved}. ${t.savedText.replace('{n}', String(KEEP))}`;
}

// The page has changed its language (turn.ts). The drive goes on.
document.addEventListener('clipment:language', () => {
  t = words(); rtl = document.documentElement.dir === 'rtl';
  hintUntil = 0; delete root.dataset.hint; shout.textContent = ''; say.textContent = '';
  write(); setPause(paused); saved.forEach((_, li) => name(li)); off = side(); picture?.lean(off); size();
});

// ---------- hands
key.addEventListener('click', save);
addEventListener('keydown', (e) => {
  if (e.key === 'F10' && e.altKey && !e.repeat) { const r = root.getBoundingClientRect(); if (r.bottom < 80 || r.top > innerHeight - 80) return; e.preventDefault(); key.classList.add('down'); setTimeout(() => key.classList.remove('down'), 160); save(); return; }
  if (e.target instanceof HTMLInputElement || e.altKey || e.ctrlKey || e.metaKey) return;
  const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
  if (!d || mode !== 'live') return;
  const r = stage.getBoundingClientRect(); if (r.bottom < innerHeight * 0.2 || r.top > innerHeight * 0.8) return;
  e.preventDefault(); aim(Math.max(-1.3, Math.min(1.3, (drive.aim ?? drive.row[2]) + d * 0.22)));
});
let idle = 0;
function aim(x: number) { drive.aim = x; driving = true; root.dataset.driven = ''; clearTimeout(idle); idle = window.setTimeout(() => { drive.aim = null; driving = false; }, 2600); }
const steer = (e: PointerEvent) => {
  if (!picture || (e.target as HTMLElement).closest('button')) return;
  const r = stage.getBoundingClientRect(); aim(((e.clientX - r.left) / r.width * 2 - 1) * picture.aspect - off * picture.aspect);
};
stage.addEventListener('pointermove', steer);
stage.addEventListener('pointerdown', steer);
function setPause(p: boolean) { paused = p; pause.setAttribute('aria-pressed', String(p)); pause.setAttribute('aria-label', p ? t.play : t.pause); dirty = true; }
pause.addEventListener('click', () => { setPause(!paused); if (mode === 'watch') live(); });

// ---------- drawing
const wide = matchMedia('(min-width: 900px)');
let off = 0, slow = 0, shrink = 1;
const side = () => (wide.matches ? (rtl ? -0.1 : 0.1) : 0); // on wide screens a slash cuts one corner off, so the road moves out of its way
off = side();
try { picture = new Picture(canvas, off); } catch { picture = null; }
wide.addEventListener('change', () => { off = side(); picture?.lean(off); size(); });
canvas.addEventListener('webglcontextlost', () => { picture = null; delete root.dataset.ready; });
const size = () => { picture?.size(stage.clientWidth * shrink, stage.clientHeight * shrink); if (picture) drive.limit = Math.min(1.3, picture.aspect * (1 - Math.abs(off)) - 0.36); dirty = true; };
new ResizeObserver(size).observe(stage);
new ResizeObserver(() => { dirty = true; }).observe(tape);
document.fonts?.ready.then(() => { dirty = true; });
setPause(paused);

whileSeen(root, (_, dt) => {
  since += dt;
  if (mode === 'closing' && since > 0.34) { watch(clip!); }
  if (mode === 'live' && !paused) {
    owed = Math.min(owed + dt * RATE, 8);
    while (owed >= 1) { step(); owed--; }
    if (hintUntil && drive.steps > hintUntil) { hintUntil = 0; delete root.dataset.hint; small.textContent = t.last; }
  } else if (mode === 'live' && !dirty) return;
  dirty = false;
  if (picture) {
    if (mode === 'watch' && clip) {
      const n = clip.rows.length / ROW; if (since > 0.36) left += dt * RATE;
      picture.draw(clip.rows, Math.min(n - 1, Math.floor(left)) * ROW);
      if (left > n + RATE * 0.5) live();
    } else picture.draw(drive.row);
    if (!root.dataset.ready) root.dataset.ready = '';
    // a PC that cannot keep up gets a smaller picture
    slow = dt > 0.04 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 24 && shrink > 0.45) { shrink *= 0.7; slow = 0; size(); }
  } else if (mode === 'watch' && clip) { left += dt * RATE; if (left > clip.rows.length / ROW + 30) live(); }
  drawTape();
});
