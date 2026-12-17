import type { Metadata } from 'next';

// One place for everything a crawler or a link preview reads: host, localized
// titles and descriptions, canonical URLs and hreflang pairs. The locale
// layout, the About / Privacy / Terms pages, robots.ts and sitemap.ts all read
// from here so the four cannot drift apart.

export const SITE_URL = 'https://www.bakerhub.app';
export const SITE_LOCALES = ['en', 'fr'] as const;
export type SiteLocale = (typeof SITE_LOCALES)[number];

// Indexable pages, as paths without the locale prefix ('' is the home page).
export const SITE_PAGES = ['', '/about', '/how-it-works', '/neapolitan-pizza', '/biga-and-poolish', '/flour-guide', '/sourdough', '/pizza-party', '/privacy', '/terms'] as const;

// The public guides (round 74), in reading order: the Menu, About and each page's own list link them.
export type GuideSlug = 'how-it-works' | 'neapolitan-pizza' | 'biga-and-poolish' | 'flour-guide' | 'sourdough' | 'pizza-party';
export const SITE_GUIDES: { slug: GuideSlug; en: string; fr: string }[] = [
  { slug: 'how-it-works', en: 'How Baker Hub calculates', fr: 'Comment Baker Hub calcule' },
  { slug: 'neapolitan-pizza', en: 'Neapolitan pizza at home', fr: 'La pizza napolitaine à la maison' },
  { slug: 'biga-and-poolish', en: 'Biga and poolish', fr: 'Biga et poolish' },
  { slug: 'flour-guide', en: 'Choosing a flour', fr: 'Choisir sa farine' },
  { slug: 'sourdough', en: 'Planning a sourdough bake', fr: 'Planifier une fournée au levain' },
  { slug: 'pizza-party', en: 'Hosting a pizza party', fr: 'Organiser une soirée pizza' },
];
export function guideHref(locale: string, slug: GuideSlug): string {
  return locale === 'fr' ? `/fr/${slug}` : `/${slug}`;
}
export type SitePage = (typeof SITE_PAGES)[number];

type PageCopy = { title: string; description: string };

export const SITE_META: Record<SiteLocale, Record<SitePage, PageCopy>> = {
  en: {
    '': {
      title: 'Baker Hub — pizza and bread dough planned around your day',
      description:
        'Tell Baker Hub when you want to bake. It works backwards through your day and tells you when ' +
        'everything will be ready: the pizza or bread recipe, and every step at its time.',
    },
    '/about': {
      title: 'About Baker Hub — a dough planner for home bakers',
      description:
        'Why Baker Hub exists, what it calculates and what it estimates, who builds it, ' +
        'and the guides to Neapolitan pizza, biga and poolish, flour, sourdough and pizza parties.',
    },
    '/how-it-works': {
      title: 'How Baker Hub calculates yeast, timing, water and starter',
      description:
        'What Baker Hub calculates exactly, what it estimates from fermentation models fitted to published data, ' +
        'the sources behind each number, and what the models leave out.',
    },
    '/neapolitan-pizza': {
      title: 'Neapolitan pizza at home, classic and contemporary — Baker Hub',
      description:
        'The Naples reference for hydration, fermentation and baking, and how Baker Hub adapts a classic or contemporary ' +
        'Neapolitan dough to a home oven and your kitchen temperature.',
    },
    '/biga-and-poolish': {
      title: 'Biga and poolish: when to make them, how much yeast — Baker Hub',
      description:
        'How long a poolish or a biga ferments in the fridge, at room temperature or in a cool spot, how its yeast is ' +
        'dosed to peak at the mix, and how long it stays usable.',
    },
    '/flour-guide': {
      title: 'Choosing a flour: W, protein, type and water — Baker Hub',
      description:
        'What a flour changes in a dough: the water follows the flour type, the fermentation time follows its strength. ' +
        'How the flour catalogue labels each figure by its source.',
    },
    '/sourdough': {
      title: 'Planning a sourdough bake: feeds and readiness — Baker Hub',
      description:
        'How a starter’s peak is estimated from the kitchen temperature, the feed ratio and its rest, when it counts as ready, ' +
        'how a fridge starter is revived, and one jar for two bakes.',
    },
    '/pizza-party': {
      title: 'Hosting a pizza party: toppings, prep and bake order — Baker Hub',
      description:
        'Toppings scaled to your pizzas, one shopping list with the dough, prep timed back from the bake, and a bake order and pace for six pizzas or more.',
    },
    '/privacy': {
      title: 'Privacy Policy — Baker Hub',
      description:
        'What Baker Hub collects, who processes it, and how to have it deleted. ' +
        'No analytics, no advertising, no tracking.',
    },
    '/terms': {
      title: 'Terms of Service — Baker Hub',
      description:
        'The terms for using Baker Hub: your content stays yours, schedules are ' +
        'estimates, and baking judgement remains with the baker.',
    },
  },
  fr: {
    '': {
      title: 'Baker Hub — vos pâtes à pizza et à pain, planifiées autour de votre journée',
      description:
        'Dites à Baker Hub quand vous voulez enfourner. Il remonte le fil de votre journée et vous dit quand ' +
        'tout sera prêt : la recette de pizza ou de pain, et chaque étape à son heure.',
    },
    '/about': {
      title: 'À propos de Baker Hub — un planificateur de pâte pour boulangers amateurs',
      description:
        'Pourquoi Baker Hub existe, ce qu’il calcule et ce qu’il estime, qui le construit, et les guides de la pizza ' +
        'napolitaine, de la biga et du poolish, de la farine, du levain et des soirées pizza.',
    },
    '/how-it-works': {
      title: 'Comment Baker Hub calcule la levure, les horaires, l’eau et le levain',
      description:
        'Ce que Baker Hub calcule exactement, ce qu’il estime à partir de modèles de fermentation ajustés sur des données publiées, ' +
        'les sources de chaque chiffre et ce que les modèles laissent de côté.',
    },
    '/neapolitan-pizza': {
      title: 'La pizza napolitaine à la maison, classique et contemporaine — Baker Hub',
      description:
        'La référence de Naples pour l’hydratation, la fermentation et la cuisson, et comment Baker Hub adapte ' +
        'une napolitaine classique ou contemporaine à un four domestique et à votre cuisine.',
    },
    '/biga-and-poolish': {
      title: 'Biga et poolish : quand les préparer, combien de levure — Baker Hub',
      description:
        'Combien de temps un poolish ou une biga fermente au frigo, à température ambiante ou au frais, comment sa levure ' +
        'est dosée pour être à point au pétrissage, et jusqu’à quand il reste utilisable.',
    },
    '/flour-guide': {
      title: 'Choisir sa farine : W, protéines, type et eau — Baker Hub',
      description:
        'Ce qu’une farine change dans une pâte : l’eau suit le type de farine, le temps de fermentation suit sa force. ' +
        'Comment le catalogue de farines indique la source de chaque valeur.',
    },
    '/sourdough': {
      title: 'Planifier une fournée au levain : rafraîchis et maturité — Baker Hub',
      description:
        'Comment le pic d’un levain est estimé selon la température de la cuisine, le rafraîchi et son repos, quand il est prêt, ' +
        'comment réveiller un levain du frigo, et un bocal pour deux fournées.',
    },
    '/pizza-party': {
      title: 'Organiser une soirée pizza : garnitures, préparation, cuisson — Baker Hub',
      description:
        'Des garnitures à la mesure de vos pizzas, une seule liste de courses avec la pâte, une préparation calée sur la cuisson, ' +
        'et un ordre et un rythme de cuisson à partir de six pizzas.',
    },
    '/privacy': {
      title: 'Politique de confidentialité — Baker Hub',
      description:
        'Ce que Baker Hub collecte, qui le traite et comment le faire supprimer. ' +
        'Ni mesure d’audience, ni publicité, ni suivi.',
    },
    '/terms': {
      title: 'Conditions d’utilisation — Baker Hub',
      description:
        'Les conditions d’utilisation de Baker Hub : vos contenus restent les vôtres, les plannings sont ' +
        'des estimations, et le jugement du boulanger reste le sien.',
    },
  },
};

export function asSiteLocale(locale: string): SiteLocale {
  return locale === 'fr' ? 'fr' : 'en';
}

// English lives at the root, French under /fr (next-intl `as-needed`).
export function localizedPath(locale: SiteLocale, page: string): string {
  if (locale === 'en') return page === '' ? '/' : page;
  return `/fr${page}`;
}

export function absoluteUrl(path: string): string {
  return path === '/' ? SITE_URL : `${SITE_URL}${path}`;
}

export function languageAlternates(page: string): Record<string, string> {
  return {
    en: absoluteUrl(localizedPath('en', page)),
    fr: absoluteUrl(localizedPath('fr', page)),
    'x-default': absoluteUrl(localizedPath('en', page)),
  };
}

const OG_IMAGE: Record<SiteLocale, { url: string; alt: string }> = {
  en: { url: '/og-en.png', alt: 'Baker Hub — pizza and bread dough planned around your day' },
  fr: { url: '/og-fr.png', alt: 'Baker Hub — vos pâtes à pizza et à pain, planifiées autour de votre journée' },
};

// Complete metadata for one address. Next merges metadata shallowly, so a page
// that sets only a title would keep the home page's canonical URL and share
// card text; building every field here avoids that.
export function metadataFor(localeInput: string, page: string, copy: PageCopy): Metadata {
  const locale = asSiteLocale(localeInput);
  const url = absoluteUrl(localizedPath(locale, page));
  const image = { ...OG_IMAGE[locale], width: 1200, height: 630 };
  return {
    title: copy.title,
    description: copy.description,
    alternates: { canonical: url, languages: languageAlternates(page) },
    openGraph: {
      type: 'website',
      siteName: 'Baker Hub',
      title: copy.title,
      description: copy.description,
      url,
      locale: locale === 'fr' ? 'fr_FR' : 'en_US',
      alternateLocale: locale === 'fr' ? ['en_US'] : ['fr_FR'],
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title: copy.title,
      description: copy.description,
      images: [image.url],
    },
  };
}

export function pageMetadata(localeInput: string, page: SitePage): Metadata {
  return metadataFor(localeInput, page, SITE_META[asSiteLocale(localeInput)][page]);
}

// The 404 page, in both languages.
export const NOT_FOUND_COPY: Record<SiteLocale, { title: string; body: string; back: string; metaTitle: string }> = {
  en: {
    title: 'This page is out of the oven',
    body: 'We couldn’t find what you were looking for.',
    back: 'Back to Baker Hub',
    metaTitle: 'Page not found — Baker Hub',
  },
  fr: {
    title: 'Cette page est déjà sortie du four',
    body: 'Nous n’avons pas trouvé ce que vous cherchiez.',
    back: 'Retour à Baker Hub',
    metaTitle: 'Page introuvable — Baker Hub',
  },
};
