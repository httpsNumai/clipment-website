// The other language, without loading the page again: two slashes sweep over the screen and the words behind them have changed.
// Both pages are built from the same parts, so only words, links and pictures are exchanged. The drive goes on, and saved clips stay.
// Without this script, or if anything goes wrong, the link simply opens the other page.
import { calm } from './tape';

const COPY = ['lang', 'hreflang', 'href', 'aria-label', 'alt', 'sizes', 'srcset', 'src', 'data-text'];
const PARTS = ['.skip', '.head', 'main', '.foot'];
const link = document.querySelector<HTMLAnchorElement>('.lang[data-swap]');
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const path = (url: string) => new URL(url, location.href).pathname;

const pages = new Map<string, Promise<Document>>();
function read(p: string) {
  if (!pages.has(p)) {
    const page = fetch(p).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status))))).then((s) => new DOMParser().parseFromString(s, 'text/html'));
    page.catch(() => pages.delete(p));
    pages.set(p, page);
  }
  return pages.get(p)!;
}
/** The letters of the other language, so that they are there when the page turns. */
const letters = (l: string) => Promise.all(l === 'ar' ? [400, 600, 800].map((w) => document.fonts.load(`${w} 20px Alexandria`, 'ا')) : [400, 700].map((w) => document.fonts.load(`${w} 20px "Space Grotesk"`, 'a')));
/** Pictures on the screen that will be exchanged. */
function pictures(next: Document) {
  const to = next.querySelectorAll<HTMLImageElement>('main img');
  return Promise.all([...document.querySelectorAll<HTMLImageElement>('main img:not([data-own] img)')].map((im, i) => {
    const r = im.getBoundingClientRect(), n = to[i];
    if (!n || n.getAttribute('src') === im.getAttribute('src') || r.bottom < 0 || r.top > innerHeight) return;
    const p = new Image(); p.sizes = n.sizes; p.srcset = n.srcset; p.src = n.getAttribute('src')!;
    return p.decode().catch(() => {});
  }));
}

function exchange(a: Element, b: Element) {
  for (const n of COPY) { const v = b.getAttribute(n); if (v !== a.getAttribute(n)) { if (v === null) a.removeAttribute(n); else a.setAttribute(n, v); } }
  if (a.hasAttribute('data-own') || a.nodeName === 'SCRIPT') return;
  const A = [...a.childNodes], B = [...b.childNodes];
  if (A.length === B.length && A.every((n, i) => n.nodeName === B[i].nodeName)) A.forEach((n, i) => { if (n instanceof Element) exchange(n, B[i] as Element); else if (n.nodeValue !== B[i].nodeValue) n.nodeValue = B[i].nodeValue; });
  else if (a.querySelector('[data-own], canvas, video')) throw new Error('the two pages differ');
  else a.replaceChildren(...B.map((n) => document.importNode(n, true)));
}
function change(next: Document, p: string, push: boolean) {
  // the same section stays where the eyes are
  const eye = innerHeight * 0.4, top = scrollY < 8, part = () => [...document.querySelectorAll('main > *, .foot')].filter((e) => e.clientHeight);
  const i = part().findIndex((e) => e.getBoundingClientRect().bottom > eye), was = part()[i]?.getBoundingClientRect(), share = was ? (eye - was.top) / was.height : 0;
  if (push) history.pushState(null, '', p);
  here = p;
  for (const s of PARTS) exchange(document.querySelector(s)!, next.querySelector(s)!);
  const html = document.documentElement;
  html.lang = next.documentElement.lang; html.dir = next.documentElement.dir; document.title = next.title;
  for (const s of ['meta[name=description]', 'link[rel=canonical]']) { const a = document.querySelector(s), b = next.querySelector(s); for (const n of ['content', 'href']) if (a && b?.hasAttribute(n)) a.setAttribute(n, b.getAttribute(n)!); }
  const is = part()[i]?.getBoundingClientRect();
  scrollTo({ top: top || !is ? 0 : scrollY + is.top + share * is.height - eye, behavior: 'instant' });
  document.dispatchEvent(new Event('clipment:language'));
}

let here = location.pathname, busy = false;
async function go(p: string, push: boolean) {
  if (busy) return;
  busy = true;
  try {
    const next = await read(p), to = next.documentElement.lang;
    await Promise.race([Promise.all([letters(to), pictures(next)]), wait(1200)]);
    if (calm() || !document.startViewTransition || document.hidden) change(next, p, push);
    else {
      document.documentElement.dataset.sweep = to;
      const v = document.startViewTransition(() => change(next, p, push));
      v.ready.catch(() => {});
      await v.finished;
    }
  } catch { location.assign(p); }
  delete document.documentElement.dataset.sweep;
  busy = false;
}
if (link) {
  const early = () => { read(path(link.href)).catch(() => {}); letters(link.lang); };
  link.addEventListener('pointerenter', early); link.addEventListener('focus', early);
  link.addEventListener('click', (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return; e.preventDefault(); go(path(link.href), true); });
  addEventListener('popstate', () => { if (location.pathname !== here) go(location.pathname, false); });
}
