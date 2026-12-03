import CmsLink from './CmsLink';
import LanguageSwitcher from './LanguageSwitcher';
import { siteLanguage } from '@/lib/i18n';
import { SOCIAL, hasSupertextWording, supertextFooter } from '@/lib/supertextMenu';

/** A text with [links](https://…): links open in a new tab. */
function WithLinks({ text }) {
  const parts = String(text || '').split(/(\[[^\]]+\]\([^)\s]+\))/);
  return parts.map((part, i) => {
    const m = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    return m ? <a key={i} href={m[2]} target="_blank" rel="noopener">{m[1]}</a> : part;
  });
}

const SwissFlag = () => (
  <svg className="swiss-flag" width="14" height="14" viewBox="0 0 32 32" role="img" aria-label="🇨🇭">
    <rect width="32" height="32" rx="2" fill="#da291c" />
    <path d="M13 6h6v7h7v6h-7v7h-6v-7H6v-6h7z" fill="#fff" />
  </svg>
);

const SOCIAL_ICONS = {
  YouTube: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1C24 15.9 24 12 24 12s0-3.9-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" /></svg>
  ),
  Meetup: (
    <svg viewBox="0 0 30 30" fill="currentColor" aria-hidden="true"><path d="M6.04511 3.88815C10.3096 2.13063 18.1315 0.111606 23.6504 1.68069C26.4887 2.48758 29.0651 5.54155 29.559 8.79502C29.9681 11.491 28.9225 14.5732 27.4774 16.133C27.3713 16.2473 27.3149 16.399 27.3256 16.5547C27.3293 16.6096 27.342 16.6655 27.3618 16.7167C29.3583 21.8499 26.226 24.3292 22.657 25.0256C19.0022 25.7387 15.4334 26.9624 12.001 28.3921H12.0007L12.0005 28.3922C8.48255 29.8603 3.44249 28.3458 1.7404 24.5748C0.778175 22.4427 1.45798 19.3413 2.23411 17.1454C2.32851 16.8784 2.27443 16.5821 2.10222 16.3573C1.46331 15.5233 0.961164 14.532 0.648624 13.414C-0.579032 9.02149 2.15003 5.49338 6.04511 3.88815ZM18.5955 9.7126C17.585 8.5954 15.798 8.4161 14.4449 9.66807C14.1826 9.91088 13.7017 9.85481 13.45 9.60081C12.6415 8.78483 11.1617 8.6135 9.91839 9.11237C8.89077 9.52475 8.06536 10.4694 7.56808 11.9191C7.56808 11.9191 6.66691 15.3887 5.89581 17.5001C4.6753 21.1155 10.0088 22.157 11.0586 18.7684L12.5722 13.4594C12.8112 12.6894 13.1728 12.0273 13.8991 12.2118C14.6255 12.3964 14.6644 13.1426 14.3784 13.9451L13.6701 16.8745C13.0223 19.214 16.3125 19.8456 17.0089 17.7013L18.1448 13.4594C18.3709 12.644 18.7775 12.1657 19.366 12.2886C19.9546 12.4115 20.1334 12.9161 19.9008 13.7303L19.2748 16.2017C18.8634 17.6231 19.2347 18.8045 20.667 19.0342C22.2286 19.2845 23.2097 18.6284 23.5441 18.351C23.6319 18.2785 23.6829 18.1743 23.7018 18.0619C23.7393 17.8398 23.5675 17.6405 23.343 17.6341C22.7515 17.6181 22.3889 17.5275 22.2579 17.1462C22.1577 16.8548 22.1225 16.5397 22.3032 15.9055C22.4601 15.3547 22.8588 13.9226 23.151 12.8708C23.4772 11.6966 23.9309 10.3558 22.8456 9.4276C21.9344 8.64825 20.5162 8.87202 19.4071 9.78684C19.1708 9.98196 18.8012 9.94006 18.5955 9.7126H18.5955ZM20.4022 29.2924C24.8327 29.1779 26.0336 26.467 25.0017 26.2647C22.187 25.7127 10.4051 29.5512 20.4022 29.2924ZM5.1621 0.742309C2.11271 0.979731 1.17034 3.99866 1.90605 3.99866C3.85915 3.99866 11.8284 0.223579 5.16222 0.742309H5.1621Z" /></svg>
  ),
  LinkedIn: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05a3.73 3.73 0 0 1 3.36-1.85c3.6 0 4.26 2.37 4.26 5.45v6.29zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zm1.78 13.02H3.55V9h3.57v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45C23.21 24 24 23.23 24 22.27V1.73C24 .77 23.21 0 22.22 0z" /></svg>
  ),
};

/**
 * The footer in supertext.com's layout: logo, then this site's columns from the CMS (Integrations,
 * Get started) and supertext.com's Contact, Legal and Company columns in supertext.com's own wording
 * (lib/supertextMenu.js), then the language menu, the note and the social links.
 */
export default function Footer({ global, locale, t }) {
  const supertext = supertextFooter(locale);
  // The note in supertext.com's wording where it has the language, otherwise the CMS's translation.
  const note = hasSupertextWording(locale) ? supertext.note : String(global?.footerNote || '').replace(/\s*🇨🇭\s*$/u, '');
  const columns = [...(global?.footerColumns || []), ...supertext.columns];
  return (
    <footer className="footer">
      <div className="container footer-inner">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <span className="logo"><img src="/supertext-logo.svg" alt={global?.siteName || 'Supertext'} width={180} height={32} /></span>
        <div className="footer-cols">
          {columns.map((col) => (
            <div key={col.id ?? col.label}>
              <h4>{col.label}</h4>
              <ul>
                {(col.links || []).map((link) => (
                  <li key={link.id ?? link.url}>
                    {/^(tel|mailto):/.test(link.url) ? <a href={link.url}>{link.label}</a> : <CmsLink link={link} locale={locale} className="" />}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {/* Languages without a reviewed interface table are machine translations of the English site. */}
        {!siteLanguage(locale).strings && t.machineTranslated && (
          <p className="footer-translated"><WithLinks text={t.machineTranslated} /></p>
        )}
        <div className="footer-bottom">
          <LanguageSwitcher locale={locale} label={t.language} icon />
          {note && <span className="footer-note">{note} <SwissFlag /></span>}
          <ul className="footer-social">
            {SOCIAL.map((s) => (
              <li key={s.label}><a href={s.url} target="_blank" rel="noopener" aria-label={s.label}>{SOCIAL_ICONS[s.label]}</a></li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
