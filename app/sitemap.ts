import type { MetadataRoute } from 'next';
import { SITE_LOCALES, SITE_PAGES, absoluteUrl, languageAlternates, localizedPath } from './lib/siteMeta';

// Every public page in both languages, each pointing at its twin: home, About, How Baker Hub calculates,
// the five guides, Privacy and Terms.
const LEGAL = new Set<string>(['/privacy', '/terms']);
export default function sitemap(): MetadataRoute.Sitemap {
  return SITE_PAGES.flatMap((page) =>
    SITE_LOCALES.map((locale) => ({
      url: absoluteUrl(localizedPath(locale, page)),
      changeFrequency: page === '' ? ('weekly' as const) : ('monthly' as const),
      priority: page === '' ? 1 : LEGAL.has(page) ? 0.3 : 0.7,
      alternates: { languages: languageAlternates(page) },
    })),
  );
}
