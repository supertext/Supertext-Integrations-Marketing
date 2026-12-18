import { NextResponse } from 'next/server';
import { LOCALES, localeFor, preferredLocale } from '@/lib/i18n';
import { CSP_REPORT_URL, contentSecurityPolicy, newNonce } from '@/lib/csp';

const strapiUrl = (process.env.STRAPI_PUBLIC_URL || process.env.STRAPI_URL || 'http://localhost:1337').replace(/\/$/, '');
/** The visitor's language choice, as on supertext.com (same name; for the browser session, this site only). */
const LOCALE_COOKIE = 'NEXT_LOCALE';
/** The German last read (de-DE or de-CH): "Deutsch" in the language menu of the other languages leads there (germanFor). */
export const GERMAN_COOKIE = 'NEXT_LOCALE_GERMAN';

/**
 * Languages work as on www.supertext.com: /en, /de-DE, /de-CH, /fr, /it.
 * - A page in one of them gets a fresh nonce and the Content-Security-Policy (src/lib/csp.js), and
 *   the language is remembered (cookie) for the next address without one.
 * - An address in an old code or another spelling (/de-ch, /fr-ch, /gsw-zh, /es, /EN) moved for
 *   good: 308 to today's code (lib/i18n.js → MOVED_LOCALES).
 * - An address without a language goes to the visitor's: the remembered one, else the browser's
 *   (Accept-Language), else Swiss German (preferredLocale).
 */
export function proxy(request) {
  const { pathname, search } = request.nextUrl;
  const [, first = '', ...more] = pathname.split('/');
  const rest = more.length ? `/${more.join('/')}` : '';
  const remembered = request.cookies.get(LOCALE_COOKIE)?.value;
  if (LOCALES.includes(first)) {
    const nonce = newNonce();
    const csp = contentSecurityPolicy(nonce, { strapiUrl, dev: process.env.NODE_ENV === 'development' });
    const headers = new Headers(request.headers);
    headers.set('x-nonce', nonce);
    headers.set('x-locale', first);
    headers.set('Content-Security-Policy', csp);
    const response = NextResponse.next({ request: { headers } });
    response.headers.set('Content-Security-Policy', csp);
    response.headers.set('Reporting-Endpoints', `csp="${CSP_REPORT_URL}"`);
    if (remembered !== first) response.cookies.set(LOCALE_COOKIE, first, { path: '/', sameSite: 'lax' });
    if (first.startsWith('de-') && request.cookies.get(GERMAN_COOKIE)?.value !== first) {
      response.cookies.set(GERMAN_COOKIE, first, { path: '/', sameSite: 'lax' });
    }
    return response;
  }
  const moved = localeFor(first);
  if (moved) return NextResponse.redirect(new URL(`/${moved}${rest}${search}`, request.url), 308);
  const locale = preferredLocale(request.headers.get('accept-language'), remembered);
  return NextResponse.redirect(new URL(`/${locale}${pathname === '/' ? '' : pathname}${search}`, request.url));
}

export const config = {
  matcher: ['/((?!api|_next|health|favicon.ico|robots.txt|sitemap.xml|.*\\..*).*)'],
};
