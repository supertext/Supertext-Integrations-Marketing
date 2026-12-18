import Link from 'next/link';
import CmsLink from './CmsLink';
import { Icon } from './Icons';
import LanguageSwitcher from './LanguageSwitcher';
import MenuButton from './MenuButton';
import NavLink from './NavLink';
import { localizeHref, loginUrl } from '@/lib/i18n';
import { supertextFooter } from '@/lib/supertextMenu';

const ICONS = { integrations: 'integrations', sdk: 'sdk', support: 'support', news: 'news', roadmap: 'roadmap' };
const iconFor = ({ url }) => (url.includes('github.com') ? 'code' : ICONS[url.split('/').pop()] || 'docs');
const MENU_ID = 'site-menu';

/**
 * The top bar: logo, this site's pages (CMS navigation, lib/navigation.js), login and "Get your API
 * key". On small screens it is built like supertext.com's: a bar that stays at the top with the logo,
 * the key button and the menu button, and a menu that opens below it over the whole screen, with
 * the pages, the links to the API documentation and GitHub, the language menu and the login.
 */
export default function Header({ global, navigation, locale, german, newsGaps, t }) {
  // Supertext's login page in the reader's language, whatever address the CMS has.
  // Its label is supertext.com's where supertext.com has the reader's language.
  const login = global?.loginLink && {
    href: loginUrl(locale),
    label: supertextFooter(locale).login,
  };
  const loginLink = login && <a className="btn btn-small btn-login" href={login.href} target="_blank" rel="noopener">{login.label}</a>;
  const name = global?.siteName || 'Supertext';
  return (
    <header className="topbar">
      <Link href={`/${locale}`} className="brand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="brand-word" src="/supertext-wordmark.svg" alt={name} width={162} height={30} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="brand-symbol" src="/supertext-symbol.svg" alt={name} width={30} height={30} />
      </Link>
      <div className="site-menu" id={MENU_ID}>
        <nav className="site-nav" aria-label={t.menu}>
          {navigation.pages.map((page) => (
            <NavLink key={page.url} href={localizeHref(page.url, locale)} home={iconFor(page) === 'integrations' ? `/${locale}` : undefined}>
              <Icon name={iconFor(page)} />
              {page.label}
              <Icon name="arrow" className="menu-arrow" />
            </NavLink>
          ))}
        </nav>
        <div className="menu-more">
          <nav className="extra-nav" aria-label={name}>
            {navigation.external.map((link) => (
              <CmsLink key={link.url} link={link} locale={locale} className="">
                {link.label}
                <Icon name="external" className="external" />
              </CmsLink>
            ))}
          </nav>
          <div className="menu-account">
            <LanguageSwitcher locale={locale} german={german} label={t.language} newsGaps={newsGaps} down />
            {loginLink}
          </div>
        </div>
      </div>
      <div className="bar-actions">
        {loginLink}
        <CmsLink link={global?.headerCta} locale={locale} className="btn btn-small btn-mint" />
        <MenuButton label={t.menu} closeLabel={t.closeMenu} menuId={MENU_ID} />
      </div>
    </header>
  );
}
