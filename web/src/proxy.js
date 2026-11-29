import { NextResponse } from 'next/server';
import { DEFAULT_LOCALE, LOCALES, MOVED_LOCALES } from '@/lib/i18n';
import { CSP_REPORT_URL, contentSecurityPolicy, newNonce } from '@/lib/csp';

const strapiUrl = (process.env.STRAPI_PUBLIC_URL || process.env.STRAPI_URL || 'http://localhost:1337').replace(/\/$/, '');

/**
 * Paths without a language go to the visitor's language (Accept-Language), else English.
 * Pages get a fresh nonce and the Content-Security-Policy (src/lib/csp.js).
 */
export function proxy(request) {
  const { pathname, search } = request.nextUrl;
  if (LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))) {
    const nonce = newNonce();
    const csp = contentSecurityPolicy(nonce, { strapiUrl, dev: process.env.NODE_ENV === 'development' });
    const headers = new Headers(request.headers);
    headers.set('x-nonce', nonce);
    headers.set('Content-Security-Policy', csp);
    const response = NextResponse.next({ request: { headers } });
    response.headers.set('Content-Security-Policy', csp);
    response.headers.set('Reporting-Endpoints', `csp="${CSP_REPORT_URL}"`);
    return response;
  }
  // /de/… and /fr/… moved to /de-ch/… and /fr-ch/… (November 2026): permanent redirect, kept for
  // two weeks so search engines and bookmarks follow (docs/DEVELOPER.md → Languages).
  const moved = pathname.match(/^\/(de|fr)(\/.*)?$/);
  if (moved) return NextResponse.redirect(new URL(`/${MOVED_LOCALES[moved[1]]}${moved[2] || ''}${search}`, request.url), 308);
  const wanted = (request.headers.get('accept-language') || '')
    .split(',')
    .map((part) => part.split(';')[0].trim().toLowerCase());
  const locale = wanted.map(siteLocaleFor).find(Boolean) || DEFAULT_LOCALE;
  return NextResponse.redirect(new URL(`/${locale}${pathname === '/' ? '' : pathname}${search}`, request.url));
}

/** The site language for one Accept-Language entry: de-DE → de-de, de or de-CH → de-ch, gsw → gsw-zh. */
function siteLocaleFor(tag) {
  if (LOCALES.includes(tag)) return tag;
  const [language] = tag.split('-');
  if (language === 'gsw') return 'gsw-zh';
  if (language === 'de') return 'de-ch';
  if (language === 'fr') return 'fr-ch';
  return LOCALES.includes(language) ? language : null;
}

export const config = {
  matcher: ['/((?!api|_next|health|favicon.ico|robots.txt|sitemap.xml|.*\\..*).*)'],
};
