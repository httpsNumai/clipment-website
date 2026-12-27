// The player of the film. Its timeline is the tape of the program: the sound of the film, and the two slashes around what has played.
// At the start they stand side by side, as in the logo. The same two slashes are the sign for pause.
import { LENGTH, WAVE } from './film-wave';
import { COLOR, G, calm, fit, slab } from './tape';

type Old = { webkitRequestFullscreen?: () => void; webkitExitFullscreen?: () => void; webkitFullscreenElement?: Element; webkitEnterFullscreen?: () => void };
const root = document.querySelector<HTMLElement>('[data-film]')!;
const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
const video = $<HTMLVideoElement>('video'), start = $<HTMLButtonElement>('.start'), key = $<HTMLButtonElement>('[data-key]'), strip = $<HTMLElement>('.strip'), canvas = $<HTMLCanvasElement>('canvas');
const range = $<HTMLInputElement>('.strip input'), peek = $<HTMLElement>('.peek'), now = $<HTMLElement>('.time b'), mute = $<HTMLButtonElement>('[data-mute]'), volume = $<HTMLInputElement>('.sound input'), wide = $<HTMLButtonElement>('[data-wide]');
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const loud = [...WAVE].map((c) => parseInt(c, 36) / 35);
const say = () => JSON.parse(root.dataset.text!) as Record<'play' | 'pause' | 'again' | 'at' | 'wide' | 'small', string>;

let place = 0, want: number | null = null, drag = false, resume = false, waiting = false, hover: number | null = null, frame = 0;
const playing = () => (drag ? resume : !video.paused && !video.ended);
const full = () => (document.fullscreenElement ?? (document as Old).webkitFullscreenElement) === root;

/** Where time is on the tape: the first slash, second 0, and the width of a second. */
function lay(w: number, h: number) {
  const lean = (G * h) / 2, slash = h < 66 ? 10 : 12, a = lean + slash / 2, x0 = a + slash * 1.5;
  return { lean, slash, a, x0, per: (w - lean - slash / 2 - x0) / LENGTH };
}
function draw(time: number) {
  const { g, w, h } = fit(canvas), { slash, a, x0, per } = lay(w, h), x = x0 + place * per;
  let loaded = 0;
  for (let i = 0; i < video.buffered.length; i++) if (video.buffered.start(i) <= place + 0.5) loaded = Math.max(loaded, video.buffered.end(i));
  g.fillStyle = COLOR.tape; g.fillRect(0, 0, w, h); slab(g, a, x, h, COLOR.kept);
  const count = Math.floor((LENGTH * per) / 5.2), step = (LENGTH * per) / count;
  g.fillStyle = COLOR.chalk;
  for (let i = 0; i < count; i++) {
    const X = x0 + (i + 0.5) * step, t = (i + 0.5) * step / per;
    if (Math.abs(X - x) < slash / 2 + 4) continue;
    let v = 0;
    for (let k = Math.floor((i * loud.length) / count); k <= Math.floor(((i + 1) * loud.length - 1) / count); k++) v = Math.max(v, loud[k] ?? 0);
    const b = Math.max(2, v * h * 0.74), e = (G * b) / 2, c = h / 2;
    g.globalAlpha = X < x ? 1 : t < loaded ? 0.46 : 0.24;
    g.beginPath(); g.moveTo(X + e - 1.2, c - b / 2); g.lineTo(X + e + 1.2, c - b / 2); g.lineTo(X - e + 1.2, c + b / 2); g.lineTo(X - e - 1.2, c + b / 2); g.fill();
  }
  g.globalAlpha = 1;
  if (hover !== null && !drag) slab(g, x0 + hover * per - 1.25, x0 + hover * per + 1.25, h, COLOR.chalk);
  slab(g, a - slash / 2, a + slash / 2, h, COLOR.sig);
  if (waiting) g.globalAlpha = calm() ? 0.5 : 0.35 + 0.65 * Math.abs(Math.cos(time / 260));
  slab(g, x - slash / 2, x + slash / 2, h, COLOR.sig);
  g.globalAlpha = 1;
}
function tick(time: number) {
  frame = 0;
  if (!drag && want === null && video.readyState) place = Math.min(video.currentTime, LENGTH);
  const s = clock(place);
  if (now.textContent !== s) { now.textContent = s; range.value = String(place); range.setAttribute('aria-valuetext', say().at.replace('{a}', s).replace('{b}', clock(LENGTH))); }
  draw(time);
  if (!document.hidden && (playing() || waiting)) paint();
}
function paint() { frame ||= requestAnimationFrame(tick); }

function show() {
  const on = playing(), t = say();
  root.toggleAttribute('data-playing', on);
  key.setAttribute('aria-label', on ? t.pause : video.ended ? t.again : t.play);
  wide.setAttribute('aria-label', full() ? t.small : t.wide);
  paint();
}
function play() {
  if (video.error) video.load();
  root.removeAttribute('data-fault');
  if (!('on' in root.dataset)) { root.dataset.on = ''; if (document.activeElement === start) key.focus({ preventScroll: true }); root.scrollIntoView({ block: 'nearest', behavior: calm() ? 'instant' : 'smooth' }); }
  video.play().catch(() => {}).then(show);
}
const toggle = () => { if (playing()) video.pause(); else play(); };

// Only one jump at a time: the next one starts when the picture of the last one is there.
function jump() { if (want !== null && video.readyState && !video.seeking) { video.currentTime = want; } }
function seek(t: number) { place = want = clamp(t, 0, LENGTH - 0.05); jump(); paint(); }
video.addEventListener('loadedmetadata', jump);
video.addEventListener('playing', () => { root.dataset.seen = ''; });   // until then the poster stays
video.addEventListener('seeked', () => { if (want !== null && Math.abs(want - video.currentTime) > 0.04) jump(); else want = null; if ('on' in root.dataset) root.dataset.seen = ''; paint(); });

start.addEventListener('click', play);
key.addEventListener('click', toggle);
video.addEventListener('click', () => { if (!(full() && wake() && touch)) toggle(); });
video.addEventListener('dblclick', () => stretch());
for (const e of ['play', 'pause', 'ended', 'playing', 'canplay', 'waiting', 'progress']) video.addEventListener(e, () => { waiting = e === 'waiting' ? true : e === 'progress' ? waiting : false; if (e !== 'progress') show(); else paint(); });
video.addEventListener('error', () => { waiting = false; root.dataset.fault = ''; show(); });

// The tape: press or drag anywhere. It leans, so the place depends on the height, too.
function at(e: PointerEvent) {
  const r = strip.getBoundingClientRect(), { x0, per } = lay(r.width, r.height), y = clamp(e.clientY - r.top, 0, r.height);
  return clamp((e.clientX - r.left - G * (r.height / 2 - y) - x0) / per, 0, LENGTH);
}
function look(t: number | null) {
  hover = t;
  peek.toggleAttribute('data-on', t !== null);
  if (t !== null) {
    const { lean, x0, per } = lay(strip.clientWidth, strip.clientHeight), half = peek.offsetWidth / 2, r = strip.getBoundingClientRect(), all = root.getBoundingClientRect(), n = Math.min(61, Math.floor(t / 1.5));
    peek.style.left = `${clamp(x0 + t * per + lean, all.left - r.left + half + 8, all.right - r.left - half - 8)}px`;
    (peek.firstElementChild as HTMLElement).style.backgroundPosition = `${((n % 8) / 7) * 100}% ${(Math.floor(n / 8) / 7) * 100}%`;
    peek.lastElementChild!.textContent = clock(t);
  }
  paint();
}
strip.addEventListener('pointerdown', (e) => {
  if (e.button) return;
  resume = playing() || !('on' in root.dataset); drag = true; strip.setPointerCapture(e.pointerId);
  if (!('on' in root.dataset)) play(); else if (resume) video.pause();
  range.focus({ preventScroll: true }); e.preventDefault();
  const t = at(e); look(t); seek(t);
});
strip.addEventListener('pointermove', (e) => { if (drag) { const t = at(e); look(t); seek(t); } else if (e.pointerType === 'mouse') look(at(e)); });
const drop = (e: PointerEvent) => { if (!drag) return; drag = false; if (resume) play(); if (e.pointerType !== 'mouse') look(null); show(); };
strip.addEventListener('pointerup', drop); strip.addEventListener('pointercancel', drop);
strip.addEventListener('pointerleave', () => { if (!drag) look(null); });
range.addEventListener('input', () => seek(Number(range.value)));

function hear() { const v = video.muted ? 0 : Math.round(video.volume * 100); volume.value = String(v); volume.style.setProperty('--v', `${v}%`); mute.setAttribute('aria-pressed', String(!v)); }
const loudness = (v: number) => { video.volume = clamp(v, 0, 1); video.muted = video.volume === 0; };
volume.addEventListener('input', () => loudness(Number(volume.value) / 100));
mute.addEventListener('click', () => { if (video.muted || !video.volume) { video.muted = false; if (!video.volume) video.volume = 1; } else video.muted = true; });
video.addEventListener('volumechange', hear);

// The whole screen. There the bar lies on the film and leaves while nobody moves. An iPhone only knows its own player for that.
function stretch() {
  const old = root as Old, page = document as Old;
  if (full()) (document.exitFullscreen ?? page.webkitExitFullscreen)?.call(document);
  else if (root.requestFullscreen) root.requestFullscreen().then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.('landscape').catch(() => {})).catch(() => {});
  else if (old.webkitRequestFullscreen) old.webkitRequestFullscreen();
  else { if (!('on' in root.dataset)) play(); (video as Old).webkitEnterFullscreen?.(); }
}
wide.addEventListener('click', stretch);
let rest = 0, touch = false;
/** Shows the bar again. Says whether it was gone. */
function wake() {
  const was = root.hasAttribute('data-idle');
  root.removeAttribute('data-idle'); clearTimeout(rest);
  if (full()) rest = window.setTimeout(() => { if (playing() && !drag && !root.querySelector('.bar :focus-visible')) root.setAttribute('data-idle', ''); }, 2400);
  return was;
}
root.addEventListener('pointerdown', (e) => { touch = e.pointerType !== 'mouse'; root.dataset.hand = ''; }, true);
root.addEventListener('keydown', () => { delete root.dataset.hand; }, true);   // the frame around what is chosen is for the keyboard
root.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') wake(); });
for (const e of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(e, () => { root.toggleAttribute('data-full', full()); look(null); wake(); show(); });
video.addEventListener('play', wake); video.addEventListener('pause', wake);

root.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const on = e.target as HTMLElement, button = on instanceof HTMLButtonElement, k = e.key.toLowerCase();
  if (on === volume && k.startsWith('arrow')) return;
  const back = k === 'arrowleft' || (on === range && k === 'arrowdown'), ahead = k === 'arrowright' || (on === range && k === 'arrowup');
  if (back || ahead) seek(place + (back ? -5 : 5));
  else if (on === range && (k === 'home' || k === 'end')) seek(k === 'home' ? 0 : LENGTH);
  else if (full() && (k === 'arrowup' || k === 'arrowdown')) loudness((video.muted ? 0 : video.volume) + (k === 'arrowup' ? 0.1 : -0.1));
  else if (k === 'k' || (k === ' ' && !button)) toggle();
  else if (k === 'm') mute.click();
  else if (k === 'f') stretch();
  else { wake(); return; }
  if (!('on' in root.dataset)) play();
  e.preventDefault(); wake();
});

// a phone that keeps the volume to itself needs no slider
const probe = document.createElement('video'); probe.volume = 0.5;
root.toggleAttribute('data-fixed', probe.volume !== 0.5);
document.addEventListener('clipment:language', () => { now.textContent = ''; show(); });
document.addEventListener('visibilitychange', paint);
new ResizeObserver(paint).observe(canvas);
