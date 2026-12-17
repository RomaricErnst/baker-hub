import createMiddleware from 'next-intl/middleware';
import { NextRequest } from 'next/server';
import { routing } from './i18n/routing';

const intl = createMiddleware(routing);

// Round 74: a crawler or link preview gets the page at the address it asked for. A French Accept-Language (or a
// NEXT_LOCALE cookie) redirected "/" to "/fr" for every client, crawlers included, so a French-speaking fetcher
// never saw the English page its hreflang names. Readers keep the redirect: only requests whose user agent names a
// bot, crawler, spider or preview service are passed on without those two headers.
const CRAWLER = /bot\b|bot\/|crawler|crawl|spider|slurp|facebookexternalhit|embedly|preview|ia_archiver|lighthouse|claude-user|python-requests|curl\//i;

export default function proxy(request: NextRequest) {
  if (CRAWLER.test(request.headers.get('user-agent') ?? '')) {
    const headers = new Headers(request.headers);
    headers.delete('accept-language');
    headers.delete('cookie');
    return intl(new NextRequest(request.url, { headers, method: request.method }));
  }
  return intl(request);
}

export const config = {
  matcher: ['/((?!api|auth|trpc|_next|_vercel|.*\\..*).*)']
};
