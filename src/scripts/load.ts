// The loading screen. The two slashes of the brand open like a clip while the page loads, close on it like "Save clip", and the page is what is between them.
// The first part is only CSS and starts with the first picture. This finishes it as soon as the page is ready.
import { G } from './tape';

const html = document.documentElement, box = document.querySelector<HTMLElement>('.load');
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const once = (el: EventTarget, names: string[]) => new Promise<void>((r) => names.forEach((n) => el.addEventListener(n, () => r(), { once: true, passive: true })));
const end = () => { box?.remove(); delete html.dataset.load; };

/** The keyboard on the first screen has drawn its first picture. */
function drawn() {
  const demo = document.querySelector<HTMLElement>('[data-demo]');
  return new Promise<void>((r) => {
    if (!demo || 'ready' in demo.dataset) return r();
    new MutationObserver((_, o) => { if ('ready' in demo.dataset) { o.disconnect(); r(); } }).observe(demo, { attributes: true, attributeFilter: ['data-ready'] });
  });
}
const loaded = () => (document.readyState === 'complete' ? Promise.resolve() : once(window, ['load']));

async function play(box: HTMLElement) {
  const all = (s: string) => [...box.querySelectorAll<HTMLElement>(s)];
  const left = all('.l'), right = all('.r'), room = all('.room')[0], word = all('.word')[0], slash = left.find((e) => e.matches('.slash'))!;
  const at = () => Math.abs(new DOMMatrix(getComputedStyle(slash).transform).m41);
  const x = (n: number) => `translateX(${n}px)`;

  // whoever is in a hurry touches anything, and the rest goes three times as fast
  let rate = 1;
  const hurry = once(window, ['pointerdown', 'keydown', 'wheel', 'touchmove']).then(() => { rate = 3; box.getAnimations({ subtree: true }).forEach((a) => a.updatePlaybackRate(rate)); });
  const run = (e: Element, frames: Keyframe[], duration: number) => { const a = e.animate(frames, { duration, fill: 'forwards' }); a.playbackRate = rate; return a.finished; };

  // without the keyboard (no WebGL, or a link to a place further down) the page itself is enough
  const ready = Promise.all([document.fonts.ready, Promise.race([drawn(), loaded().then(() => wait(500))])]);
  const since = Number(slash.getAnimations()[0]?.currentTime ?? 0);
  await Promise.race([Promise.all([ready, wait(Math.max(0, 450 - since))]), hurry, wait(5000)]);
  if (document.hidden || getComputedStyle(box).visibility === 'hidden') return;
  box.style.animation = 'none'; // the way out for a page without this script

  // open to the end, hold the name for a moment, and close
  const size = slash.offsetHeight, wide = slash.offsetWidth, open = box.querySelector<HTMLElement>('.kept')!.offsetWidth / 2, from = at();
  const way = (s: number) => [{ transform: x(s * from), offset: 0, easing: 'cubic-bezier(.2,.4,.2,1)' }, { transform: x(s * open), offset: 0.5, easing: 'linear' }, { transform: x(s * open), offset: 0.74, easing: 'cubic-bezier(.7,0,.85,.5)' }, { transform: x(s * closed(size)), offset: 1 }];
  await Promise.all([...left.map((e) => run(e, way(-1), 900)), ...right.map((e) => run(e, way(1), 900)), run(word, [{ opacity: 1, offset: 0 }, { opacity: 1, offset: 0.95 }, { opacity: 0, offset: 0.995 }, { opacity: 0, offset: 1 }], 900)]);

  // the mark grows until the page fits between its slashes
  const W = box.clientWidth, H = box.clientHeight, tall = Math.max(H * 1.12, size * 1.2), far = W / 2 + (G * H) / 2 + 12, N = 36;
  const frames = Array.from({ length: N + 1 }, (_, i) => {
    const u = i / N, grow = 1 - Math.pow(1 - Math.min(1, u / 0.62), 2.6), part = Math.max(0, (u - 0.1) / 0.9), q = part * part * (3 - 2 * part);
    const h = size * Math.pow(tall / size, grow), gap = GAP * h + (far - GAP * tall) * q, w = wide * (h / size) * (1 - 0.5 * q);
    return { h, gap, w, x: gap + w / 2 };
  });
  const polygon = (f: (typeof frames)[number]) => {
    const g = f.gap + f.w * 0.4, t = f.h / 2, l = G * t, X = W / 2, Y = H / 2, p = (a: number, b: number) => `${a.toFixed(1)}px ${b.toFixed(1)}px`;
    return `polygon(evenodd, 0 0, ${W}px 0, ${W}px ${H}px, 0 ${H}px, 0 0, ${p(X - g + l, Y - t)}, ${p(X + g + l, Y - t)}, ${p(X + g - l, Y + t)}, ${p(X - g - l, Y + t)}, ${p(X - g + l, Y - t)})`;
  };
  await Promise.all([
    run(room, frames.map((f) => ({ clipPath: polygon(f) })), 780),
    ...all('.slash').map((e) => run(e, frames.map((f) => ({ transform: `${x((e.matches('.l') ? -1 : 1) * f.x)} scale(${f.w / wide}, ${f.h / size})` })), 780)),
  ]);
}
const GAP = G / 4; // half of the gap in the mark, for a mark that is 1 high
const closed = (size: number) => (GAP + G / 2) * size;

if (box && 'load' in html.dataset) play(box).catch(() => {}).finally(end);
else end();
