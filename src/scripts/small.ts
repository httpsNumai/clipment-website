// The picture that changes its language, and the film.
const turn = document.querySelector<HTMLElement>('[data-turn]');
function show(lang: string) {
  turn!.dataset.turn = lang;
  turn!.querySelectorAll<HTMLElement>('[data-to]').forEach((o) => o.setAttribute('aria-pressed', String(o.dataset.to === lang)));
  turn!.querySelectorAll<HTMLElement>('[data-shot]').forEach((s) => s.setAttribute('aria-hidden', String(s.dataset.shot !== lang)));
}
turn?.querySelectorAll<HTMLElement>('[data-to]').forEach((b) => b.addEventListener('click', () => show(b.dataset.to!)));
if (turn) document.addEventListener('clipment:language', () => show(document.documentElement.lang));

const film = document.querySelector<HTMLElement>('[data-film]'), video = film?.querySelector('video'), play = film?.querySelector('button');
if (film && video && play) {
  play.addEventListener('click', () => { video.controls = true; film.dataset.on = ''; video.play(); video.focus(); });
}
