import type { APIRoute } from 'astro';
import { home, page, type Lang } from '../text';

const pages = [home, (l: Lang) => page(l, 'patch-notes'), (l: Lang) => page(l, 'terms'), (l: Lang) => page(l, 'privacy')];
export const GET: APIRoute = ({ site }) => {
  const at = (p: string) => new URL(p, site).href;
  const one = (p: (l: Lang) => string, l: Lang) =>
    `<url><loc>${at(p(l))}</loc>${(['en', 'ar'] as Lang[]).map((o) => `<xhtml:link rel="alternate" hreflang="${o}" href="${at(p(o))}"/>`).join('')}</url>`;
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${pages.flatMap((p) => [one(p, 'en'), one(p, 'ar')]).join('')}</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
