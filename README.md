# clipment.app

The website of Clipment, a clip and screen recorder for Windows. English at `/`, Arabic at `/ar`.

It is a static site built with [Astro](https://astro.build). There is no server, no cookies, no analytics, and nothing is loaded from other websites. The game on the first screen is one small WebGL shader; its clips exist only in the page.

## Work on it

Needs Node.js 22 or newer.

```
npm install
npm run dev      # http://localhost:4321, updates while you edit
npm run build    # checks the types and writes the site to dist/
npm run preview  # shows what is in dist/
```

## Where things are

| What | Where |
|---|---|
| Every word on the first page, in both languages | `src/text.ts` |
| Terms of use and privacy policy | `src/legal/` (one Markdown file for each language) |
| Links, also the one to the Microsoft Store | `src/site.ts` |
| Colors, sizes and layout | `src/styles/global.css` |
| The game, the tape, the word, the mixer and the change of language | `src/scripts/` |
| Screenshots and pictures | `src/assets/` |
| The film, fonts and icons | `public/` |
| The player of the film | `src/components/Film.astro`, `src/scripts/film.ts` |
| The loading screen | `src/components/Load.astro`, `src/scripts/load.ts`, and `src/scripts/load-gate.js`, which decides when it is shown |

**"Install now" leads to the Microsoft Store.** The site offers no file of its own. The page names the version that is in the Store (`facts` in `src/text.ts`): change it when a new version is there.

**When you change the terms or the privacy policy:** change both languages, and the date in `src/text.ts` (`legal.updated`).

**When you change the film:** give the file a new name, because browsers keep the old one for a week. Its player also needs the new length and sound curve (`src/scripts/film-wave.ts`) and the sheet of small pictures, one for every 1.5 seconds (`public/video/clipment-film-store.webp`).

## Publishing

Vercel builds the site by itself after every push to `main`. `vercel.json` holds the clean addresses and the security headers. The headers allow only files from the site itself, so a script or font from another website will be blocked until it is added there.

## Rights

The code is © 2026 Numai Alyamani. The Clipment name and logo stand for Clipment. The fonts Space Grotesk, DM Mono and Alexandria are under the SIL Open Font License; their licenses are in `public/fonts/`. The games in the pictures are made up.
