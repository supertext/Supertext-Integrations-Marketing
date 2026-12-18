import Link from 'next/link';
import CmsLink from './CmsLink';
import LanguageSwitcher from './LanguageSwitcher';
import { withoutHiddenLinks } from '@/lib/hidden-links';
import { SOCIAL, supertextFooter } from '@/lib/supertextMenu';

// A phone number never breaks; on a narrow phone it may go below its country ("DE:"). An email
// address breaks only after the "@", never with a hyphen.
const contact = (label) => {
  const at = label.indexOf('@');
  if (at < 0) return label.replace(/(?<=[\d+]) (?=\d)/g, '\u00a0');
  return <>{label.slice(0, at + 1)}<wbr />{label.slice(at + 1)}</>;
};
const FooterLink = ({ link, locale }) =>
  /^(tel|mailto):/.test(link.url) ? <a href={link.url} className="footer-contact">{contact(link.label)}</a> : <CmsLink link={link} locale={locale} className="" prefetch={false} />;

const Column = ({ label, links, locale }) => (
  <nav className="footer-column" aria-label={label}>
    <h2>{label}</h2>
    <ul>
      {links.map((link) => <li key={link.url}><FooterLink link={link} locale={locale} /></li>)}
    </ul>
  </nav>
);

/**
 * The footer, built like supertext.com's: a dark panel with the logo, columns of links and, on the
 * last line, the language menu, the note and the social networks. The first columns are this
 * site's (CMS footer columns, then the menu's links to other sites as "Resources"); contact, legal
 * and company are supertext.com's, in its own wording (lib/supertextMenu.js).
 */
export default function Footer({ global, navigation, locale, german, t, newsGaps }) {
  const supertext = supertextFooter(locale);
  const own = withoutHiddenLinks(global?.footerColumns || []).filter((column) => column.links?.length);
  const resources = { label: supertext.resources, links: [...navigation.external, { label: 'supertext.com', url: supertext.home }] };
  const columns = [...own, resources, supertext.contact, supertext.legal, supertext.company];
  return (
    <footer className="footer">
      <Link href={`/${locale}`} className="footer-logo" prefetch={false}><span>{global?.siteName || 'Supertext'}</span></Link>
      <div className="footer-columns">
        {columns.map((column) => <Column key={column.label} label={column.label} links={column.links} locale={locale} />)}
      </div>
      <div className="footer-base">
        <LanguageSwitcher locale={locale} german={german} label={t.language} newsGaps={newsGaps} />
        <p>{supertext.note}</p>
        <ul className="footer-social">
          {SOCIAL.map(({ label, icon, url }) => (
            <li key={icon}>
              <a href={url} target="_blank" rel="noopener" aria-label={label}>
                <svg aria-hidden="true" focusable="false"><use href={`/footer-icons.svg#${icon}`} /></svg>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
