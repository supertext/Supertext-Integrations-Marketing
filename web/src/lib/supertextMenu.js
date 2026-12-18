/**
 * The wording and addresses of www.supertext.com (neo site, December 2026), so both sites say the
 * same: the footer's contact, legal and company columns, the footer note, the login label and
 * supertext.com's localized paths. Texts are supertext.com's own; update them here when
 * supertext.com changes.
 *
 * supertext.com has the same five languages as this site, under the same codes: /en, /de-DE,
 * /de-CH (same German wording and paths in both), /fr and /it.
 */
import { baseLanguage, siteLanguage } from './i18n.js';

const BASE = 'https://www.supertext.com';
/** The Neo platform (production), where accounts and API keys are made; same five locale codes as this site. */
export const NEO_PLATFORM = 'https://platform.supertext.com';
/** supertext.com's Classic pages for an account and an API key, still linked by the CMS texts. */
export const CLASSIC_KEY_URL = 'https://www.supertext.com/en/integrations/api';
export const CLASSIC_ACCOUNT_URL = 'https://www.supertext.com/person/en/account/signin';
// nosemgrep: node_api_key -- public page addresses, not keys
const NEO_PATHS = { [CLASSIC_KEY_URL]: '/settings/integrations/api-keys', [CLASSIC_ACCOUNT_URL]: '/signup' };
/** The Neo platform's API key page or sign-up page in the reader's language. */
export const neoKeyUrl = (locale) => `${NEO_PLATFORM}/${siteLanguage(locale).code}/settings/integrations/api-keys`;
export const neoSignupUrl = (locale) => `${NEO_PLATFORM}/${siteLanguage(locale).code}/signup`;
const CONTACT = [['CH: +41 43 500 33 80', 'tel:+41435003380'], ['DE: +49 30 201 696 100', 'tel:+4930201696100'], ['hello@supertext.com', 'mailto:hello@supertext.com']];

// Per language: the column headings and links of supertext.com's footer (Contact, Legal, Company),
// its "Resources" heading, the login label and the footer note.
const TEXTS = {
  en: {
    login: 'Log in',
    note: 'Proudly built and hosted in Switzerland',
    resources: 'Resources',
    contact: 'Contact',
    legal: ['Legal', [['Legal notice', '/imprint'], ['T&Cs', '/neo/gtc'], ['Privacy policy', '/neo/privacy']]],
    company: ['Company', [['About us', '/about-supertext'], ['Work at Supertext', '/work-at-supertext'], ['Contact', '/contact'], ['Register as a freelancer', 'https://supertext.com/services/en/startapplication']]],
  },
  de: {
    login: 'Anmelden',
    note: 'Mit Stolz in der Schweiz entwickelt und gehostet',
    resources: 'Ressourcen',
    contact: 'Kontakt',
    legal: ['Rechtliches', [['Impressum', '/impressum'], ['AGB', '/neo/agb'], ['Datenschutzerklärung', '/neo/datenschutz']]],
    company: ['Unternehmen', [['Über uns', '/ueber-supertext'], ['Arbeiten bei Supertext', '/arbeiten-bei-supertext'], ['Kontakt', '/kontakt'], ['Als Freelancer:in registrieren', 'https://supertext.com/services/de/startapplication']]],
  },
  fr: {
    login: 'Se connecter',
    note: 'Fièrement développé et hébergé en Suisse',
    resources: 'Ressources',
    contact: 'Contact',
    legal: ['Informations juridiques', [['Mentions légales', '/mentions-legales'], ['CGV', '/neo/cgv'], ['Déclaration de protection des données', '/neo/confidentialite']]],
    company: ['Entreprise', [['À propos de nous', '/a-propos-supertext'], ['Travailler chez Supertext', '/travailler-chez-supertext'], ['Contact', '/contact'], ['S’inscrire en tant que freelance', 'https://supertext.com/services/fr/startapplication']]],
  },
  it: {
    login: 'Accedi',
    note: 'Sviluppo e hosting 100% svizzeri',
    resources: 'Risorse',
    contact: 'Contatti',
    legal: ['Note legali', [['Colophon', '/imprint'], ['CGC', '/neo/cg'], ['Informativa sulla protezione dei dati', '/neo/privacy']]],
    company: ['Azienda', [['Chi siamo', '/supertext-sul-web'], ['Lavora da Supertext', '/lavorare-da-supertext'], ['Contatti', '/contatto'], ['Registrati come freelance', 'https://supertext.com/services/it/startapplication']]],
  },
};

/** supertext.com's paths per language, for the English paths the CMS links to. */
const PATHS = {
  'about-supertext': { de: 'ueber-supertext', fr: 'a-propos-supertext', it: 'supertext-sul-web' },
  contact: { de: 'kontakt', it: 'contatto' },
  subscriptions: { de: 'abos', fr: 'abonnements', it: 'abbonamenti' },
  enterprise: {},
  'integrations/api': {},
  'documentation/api': { en: 'neo/documentation/api', de: 'neo/dokumentation/api', fr: 'neo/documentation/api', it: 'neo/documentazione/api' },
  'neo/documentation/api': { de: 'neo/dokumentation/api', it: 'neo/documentazione/api' },
  imprint: { de: 'impressum', fr: 'mentions-legales' },
  gtc: { en: 'neo/gtc', de: 'neo/agb', fr: 'neo/cgv', it: 'neo/cg' },
  privacy: { en: 'neo/privacy', de: 'neo/datenschutz', fr: 'neo/confidentialite', it: 'neo/privacy' },
};

/** supertext.com's locale prefix for a site language: the same code. */
export const supertextLocale = (locale) => siteLanguage(locale).code;

const texts = (locale) => TEXTS[baseLanguage(locale)] || TEXTS.en;

/** Full addresses and tel:/mailto: links stay as they are; paths go to supertext.com in the reader's language. */
const ABSOLUTE = ['http:', 'https:', 'tel:', 'mailto:'];
const href = (path, locale) => (ABSOLUTE.some((prefix) => path.startsWith(prefix)) ? path : `${BASE}/${supertextLocale(locale)}${path}`);
const column = ([label, links], locale) => ({ label, links: links.map(([text, path]) => ({ label: text, url: href(path, locale) })) });

/**
 * A www.supertext.com/en/… address in the reader's language, where supertext.com has that page
 * (PATHS); other addresses are returned unchanged. supertext.com's Classic account and API key
 * pages become the Neo platform's (sign-up, Settings → Integrations → API keys), where keys are
 * made now; `classic` keeps them, for the integrations that work with Classic API keys only.
 */
export function localizeSupertextUrl(url, locale, { classic = false } = {}) {
  const neo = !classic && locale && NEO_PATHS[String(url || '').replace(/\/$/, '')];
  if (neo) return `${NEO_PLATFORM}/${siteLanguage(locale).code}${neo}`;
  const m = /^https:\/\/www\.supertext\.com\/en\/([^?#]+?)\/?([?#].*)?$/.exec(url || '');
  if (!locale || !m || !(m[1] in PATHS)) return url;
  const path = PATHS[m[1]][baseLanguage(locale)] ?? m[1];
  return `${BASE}/${supertextLocale(locale)}/${path}${m[2] || ''}`;
}

/** supertext.com's footer columns (contact, legal, company), its home page, the footer note and the login label. */
export function supertextFooter(locale) {
  const m = texts(locale);
  return {
    home: `${BASE}/${supertextLocale(locale)}`,
    resources: m.resources,
    contact: column([m.contact, CONTACT], locale),
    legal: column(m.legal, locale),
    company: column(m.company, locale),
    note: m.note,
    login: m.login,
  };
}

export const SOCIAL = [
  { label: 'YouTube', icon: 'youtube', url: 'https://www.youtube.com/@supertext' },
  { label: 'Meetup', icon: 'meetup', url: 'https://www.meetup.com/language-ai-meetup/' },
  { label: 'LinkedIn', icon: 'linkedin', url: 'https://www.linkedin.com/company/supertext-group' },
];
