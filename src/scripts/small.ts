// The picture that changes its language.
const turn = document.querySelector<HTMLElement>('[data-turn]');
function show(lang: string) {
  turn!.dataset.turn = lang;
  turn!.querySelectorAll<HTMLElement>('[data-to]').forEach((o) => o.setAttribute('aria-pressed', String(o.dataset.to === lang)));
  turn!.querySelectorAll<HTMLElement>('[data-shot]').forEach((s) => s.setAttribute('aria-hidden', String(s.dataset.shot !== lang)));
}
turn?.querySelectorAll<HTMLElement>('[data-to]').forEach((b) => b.addEventListener('click', () => show(b.dataset.to!)));
if (turn) document.addEventListener('clipment:language', () => show(document.documentElement.lang));

// Clips sorted by game, or all of them in one folder.
const sort = document.querySelector<HTMLElement>('[data-sort]');
sort?.querySelectorAll<HTMLElement>('[data-by]').forEach((b, _, all) => b.addEventListener('click', () => {
  sort.dataset.sort = b.dataset.by;
  all.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
}));
