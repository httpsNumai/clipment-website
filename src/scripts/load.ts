// The loading screen. The ball types the name of the program while the page loads. Then nothing is taken away: the orange wall folds
// into the first screen, the name goes to its place in the header, and the ball comes down on the keyboard, where demo.ts plays on with it.
// The typing is only CSS and starts with the first picture.
import { G } from './tape';

const html = document.documentElement, box = document.querySelector<HTMLElement>('.load');
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const once = (el: EventTarget, names: string[]) => new Promise<void>((r) => names.forEach((n) => el.addEventListener(n, () => r(), { once: true, passive: true })));
// what lies behind the screen stays where it is, or the pieces would land beside their places
const stay = (e: Event) => { if (e.cancelable) e.preventDefault(); }, moves = ['wheel', 'touchmove'];
const end = () => { box?.remove(); delete html.dataset.load; moves.forEach((n) => removeEventListener(n, stay)); document.dispatchEvent(new Event('clipment:land')); };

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
  const get = (s: string) => box.querySelector<HTMLElement>(s)!, paint = get('.paint'), ball = get('.ball'), face = get('.face'), name = get('.letters');
  const typing = box.getAnimations({ subtree: true }) as CSSAnimation[], beat = typing.find((a) => a.animationName === 'wait')!;
  moves.forEach((n) => addEventListener(n, stay, { passive: false }));

  // whoever is in a hurry touches anything, and the rest goes three times as fast
  let rate = 1;
  const hurry = once(window, ['pointerdown', 'keydown', 'wheel', 'touchmove']).then(() => { rate = 3; box.getAnimations({ subtree: true }).forEach((a) => a.updatePlaybackRate(rate)); });
  const run = (e: Element, frames: Keyframe[], o: KeyframeAnimationOptions) => { const a = e.animate(frames, { duration: 760, fill: 'both', ...o }); a.playbackRate = rate; return a.finished; };

  // without the keyboard (no WebGL, or a very slow connection) the page itself is enough
  await Promise.race([Promise.all([document.fonts.ready, Promise.race([drawn(), loaded().then(() => wait(900))])]), hurry, wait(3500)]);
  if (document.hidden || getComputedStyle(box).visibility === 'hidden') return;
  box.style.animation = 'none'; // the way out for a page without this script

  // where everything goes
  const W = box.clientWidth, H = innerHeight, stage = document.querySelector<HTMLElement>('.stage'), still = stage?.querySelector('img'), s = stage?.getBoundingClientRect(), rtl = html.dir === 'rtl';
  const here = !!s && s.top < H * 0.85 && s.bottom > H * 0.2, cut = here && matchMedia('(min-width: 900px)').matches ? s.height * G : 0, far = H * G;
  const shape = (p: number[][]) => ({ clipPath: `polygon(${p.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})` });
  const from = rtl ? [[0, 0], [W + far, 0], [W, H * 1.2], [0, H * 1.2]] : [[0, 0], [W, 0], [W, H * 1.2], [-far, H * 1.2]];
  const to = here ? (rtl ? [[s.left, s.top], [s.right, s.top], [s.right - cut, s.bottom], [s.left, s.bottom]] : [[s.left + cut, s.top], [s.right, s.top], [s.right, s.bottom], [s.left, s.bottom]])
    : rtl ? [[-far, 0], [0, 0], [-far, H * 1.2], [-far, H * 1.2]] : [[W + far, 0], [W + far, 0], [W + far, H * 1.2], [W, H * 1.2]];
  const spot: { ball?: number[] } = {}; if (here) document.dispatchEvent(new CustomEvent('clipment:where', { detail: spot }));
  const q = still?.getBoundingClientRect(), keys = here && still?.naturalWidth && q ? new Image() : null;
  if (keys) {
    keys.src = still!.currentSrc; keys.alt = ''; Object.assign(keys.style, { left: `${q!.left}px`, top: `${q!.top}px`, width: `${q!.width}px`, height: `${q!.height}px`, transform: `translateY(${H - q!.top}px)` });
    paint.append(keys); await Promise.race([keys.decode().catch(() => {}), wait(300)]);
  }

  // the ball leaves when it touches the last letter
  const { delay, duration } = beat.effect!.getComputedTiming() as { delay: number; duration: number }, now = Number(beat.currentTime), go = delay + Math.max(0, Math.ceil((now - delay) / (duration * 2))) * duration * 2;
  while (Number(beat.currentTime) < go) await new Promise(requestAnimationFrame);

  const b = face.getBoundingClientRect(), size = ball.offsetWidth, base = ball.offsetParent!.getBoundingClientRect(), x0 = b.left + b.width / 2 - base.left, y0 = parseFloat(getComputedStyle(ball).top);
  const [x1, y1, r1] = spot.ball ? [spot.ball[0] - base.left, spot.ball[1] - base.top, spot.ball[2]] : [x0 + (rtl ? -1 : 1) * W * 0.12, H * 1.15 - base.top, size / 2];
  const lift = Math.max(H * 0.16, y0 - y1 + H * 0.12), N = 32, mark = face.querySelector('svg')!;
  const a = name.getBoundingClientRect(), c = document.querySelector('.head .logo svg')!.getBoundingClientRect();
  typing.forEach((m) => { const e = (m.effect as KeyframeEffect).target as HTMLElement; if (ball.contains(e)) e.style.animation = 'none'; });
  const fly = Array.from({ length: N + 1 }, (_, i) => { const u = i / N, k = 1 + ((r1 * 2) / size - 1) * u; return { transform: `translate(${(x0 + (x1 - x0) * u).toFixed(2)}px, ${((y1 - y0) * u - lift * 4 * u * (1 - u)).toFixed(2)}px) scale(${k.toFixed(4)})` }; });
  box.dataset.go = '';
  await Promise.all([
    run(ball, fly, {}), run(mark, [{ transform: 'none' }, { transform: `rotate(${rtl ? -1 : 1}turn)` }], {}),
    run(paint, [shape(from), shape(to)], { easing: 'cubic-bezier(.66,0,.16,1)' }),
    // the name is there before the wall uncovers the headline
    run(name, [{ transform: 'none' }, { transform: `translate(${c.left - a.left}px, ${c.top - a.top}px) scale(${c.width / a.width})` }], { duration: 470, easing: 'cubic-bezier(.45,0,.1,1)' }),
    keys && run(keys, [{ transform: `translateY(${H - q!.top}px)` }, { transform: 'none' }], { duration: 600, delay: 60, easing: 'cubic-bezier(.16,1,.3,1)' }),
  ]);
}

if (box && 'load' in html.dataset) play(box).catch(() => {}).finally(end);
else end();
