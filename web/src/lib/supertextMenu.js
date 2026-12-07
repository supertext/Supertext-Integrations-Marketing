/**
 * The wording and addresses of www.supertext.com (neo site, December 2026), so both sites say the
 * same: the hamburger menu, the footer's Contact, Legal and Company columns, the footer note, the
 * login label and supertext.com's localized paths. Texts are supertext.com's own (not machine
 * translations); update them here when supertext.com changes.
 *
 * supertext.com has English, Swiss German (/de-CH), German for Germany (/de-DE, same wording and
 * paths), French and Italian. Other site languages use the closest one (baseLanguage: Swiss German
 * dialects → de-CH, all others → English).
 */
import { baseLanguage, siteLanguage } from './i18n.js';

const BASE = 'https://www.supertext.com';

const TEXTS = {
  en: {
    promo: 'Supertext lets companies translate better, faster, cheaper and more securely. From 0 to 100% automated.',
    promoLink: ['Learn more', '/enterprise'],
    main: [['Translator', '#translator'], ['Pricing', '/subscriptions'], ['Enterprise', '/enterprise'], ['Contact', '/contact']],
    side: [['Why Supertext?', '/why-supertext'], ['AI technology', '/technology'], ['Linguistic expertise', '/language-expertise'], ['About us', '/about-supertext'], ['Work at Supertext', '/work-at-supertext']],
    login: 'Log in',
    footer: [
      ['Contact', [['CH: +41 43 500 33 80', 'tel:+41435003380'], ['DE: +49 30 201 696 100', 'tel:+4930201696100'], ['hello@supertext.com', 'mailto:hello@supertext.com']]],
      ['Legal', [['Legal notice', '/imprint'], ['T&Cs', '/neo/gtc'], ['Privacy policy', '/neo/privacy']]],
      ['Company', [['About us', '/about-supertext'], ['Work at Supertext', '/work-at-supertext'], ['Contact', '/contact'], ['Register as a freelancer', 'https://supertext.com/services/en/startapplication']]],
    ],
    note: 'Proudly built and hosted in Switzerland',
  },
  de: {
    promo: 'Mit Supertext übersetzen Unternehmen besser, schneller, günstiger und sicherer. Von 0 % bis 100 % automatisiert.',
    promoLink: ['Mehr erfahren', '/enterprise'],
    main: [['Übersetzer', '#translator'], ['Preise', '/abos'], ['Für Unternehmen', '/enterprise'], ['Kontakt', '/kontakt']],
    side: [['Warum Supertext?', '/warum-supertext'], ['KI-Technologie', '/technologie'], ['Sprachexpertise', '/sprachexpertise'], ['Über uns', '/ueber-supertext'], ['Arbeiten bei Supertext', '/arbeiten-bei-supertext']],
    login: 'Anmelden',
    footer: [
      ['Kontakt', [['CH: +41 43 500 33 80', 'tel:+41435003380'], ['DE: +49 30 201 696 100', 'tel:+4930201696100'], ['hello@supertext.com', 'mailto:hello@supertext.com']]],
      ['Rechtliches', [['Impressum', '/impressum'], ['AGB', '/neo/agb'], ['Datenschutzerklärung', '/neo/datenschutz']]],
      ['Unternehmen', [['Über uns', '/ueber-supertext'], ['Arbeiten bei Supertext', '/arbeiten-bei-supertext'], ['Kontakt', '/kontakt'], ['Als Freelancer:in registrieren', 'https://supertext.com/services/de/startapplication']]],
    ],
    note: 'Mit Stolz in der Schweiz entwickelt und gehostet',
  },
  fr: {
    // supertext.com has "et et" here; the duplicate is left out.
    promo: 'Avec Supertext, les entreprises obtiennent des traductions de meilleure qualité, et ce, de manière plus rapide, plus économique et plus sécurisée. Processus automatisés de 0% à 100%.',
    promoLink: ['En savoir plus', '/enterprise'],
    main: [['Traducteur', '#translator'], ['Tarifs', '/abonnements'], ['Pour les entreprises', '/enterprise'], ['Contact', '/contact']],
    side: [['Pourquoi Supertext?', '/pourquoi-supertext'], ['Technologie IA', '/technologie'], ['Expertise linguistique', '/langue-expertise'], ['À propos de nous', '/a-propos-supertext'], ['Travailler chez Supertext', '/travailler-chez-supertext']],
    login: 'Se connecter',
    footer: [
      ['Contact', [['CH: +41 43 500 33 80', 'tel:+41435003380'], ['DE: +49 30 201 696 100', 'tel:+4930201696100'], ['hello@supertext.com', 'mailto:hello@supertext.com']]],
      ['Informations juridiques', [['Mentions légales', '/mentions-legales'], ['CGV', '/neo/cgv'], ['Déclaration de protection des données', '/neo/confidentialite']]],
      ['Entreprise', [['À propos de nous', '/a-propos-supertext'], ['Travailler chez Supertext', '/travailler-chez-supertext'], ['Contact', '/contact'], ['S’inscrire en tant que freelance', 'https://supertext.com/services/fr/startapplication']]],
    ],
    note: 'Fièrement développé et hébergé en Suisse',
  },
  it: {
    promo: 'Supertext offre alle aziende traduzioni migliori, più rapide, più convenienti e più sicure. Il tutto automatizzato dallo 0 al 100%.',
    promoLink: ['Scopri di più', '/enterprise'],
    main: [['Traduttore', '#translator'], ['Prezzi', '/abbonamenti'], ['Per le aziende', '/enterprise'], ['Contatti', '/contatto']],
    side: [['Perché Supertext?', '/perche-supertext'], ['Tecnologia IA', '/tecnologia'], ['Competenze linguistiche', '/linguaggio-esperti'], ['Chi siamo', '/supertext-sul-web'], ['Lavora da Supertext', '/lavorare-da-supertext']],
    login: 'Accedi',
    footer: [
      ['Contatti', [['CH: +41 43 500 33 80', 'tel:+41435003380'], ['DE: +49 30 201 696 100', 'tel:+4930201696100'], ['hello@supertext.com', 'mailto:hello@supertext.com']]],
      ['Note legali', [['Colophon', '/imprint'], ['CGC', '/neo/cg'], ['Informativa sulla protezione dei dati', '/neo/privacy']]],
      ['Azienda', [['Chi siamo', '/supertext-sul-web'], ['Lavora da Supertext', '/lavorare-da-supertext'], ['Contatti', '/contatto'], ['Registrati come freelance', 'https://supertext.com/services/it/startapplication']]],
    ],
    note: 'Sviluppo e hosting 100% svizzeri',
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

/** supertext.com's locale prefix for a site language: en, de-CH, de-DE, fr, it. */
export function supertextLocale(locale) {
  const base = baseLanguage(locale);
  if (base !== 'de') return base;
  return /^de-(DE|AT)$/i.test(siteLanguage(locale).lang) ? 'de-DE' : 'de-CH';
}

/** True where supertext.com has the reader's language itself (not only the closest one). */
export const hasSupertextWording = (locale) => siteLanguage(locale).lang.split('-')[0] === baseLanguage(locale);

const texts = (locale) => TEXTS[baseLanguage(locale)] || TEXTS.en;

/** Full addresses and tel:/mailto: links stay as they are; paths go to supertext.com in the reader's language. */
const ABSOLUTE = ['http:', 'https:', 'tel:', 'mailto:'];
const href = (path, locale) => (ABSOLUTE.some((prefix) => path.startsWith(prefix)) ? path : `${BASE}/${supertextLocale(locale)}${path}`);
const link = ([label, path], locale) => ({ label, url: href(path, locale) });

/**
 * A www.supertext.com/en/… address in the reader's language, where supertext.com has that page
 * (PATHS); other addresses are returned unchanged.
 */
export function localizeSupertextUrl(url, locale) {
  const m = /^https:\/\/www\.supertext\.com\/en\/([^?#]+?)\/?([?#].*)?$/.exec(url || '');
  if (!locale || !m || !(m[1] in PATHS)) return url;
  const base = baseLanguage(locale);
  const path = PATHS[m[1]][base] ?? m[1];
  return `${BASE}/${supertextLocale(locale)}/${path}${m[2] || ''}`;
}

export function supertextMenu(locale) {
  const m = texts(locale);
  return {
    promo: m.promo,
    promoLink: link(m.promoLink, locale),
    main: m.main.map((l) => link(l, locale)),
    side: m.side.map((l) => link(l, locale)),
  };
}

/** The footer's Contact, Legal and Company columns, the footer note and the login label. */
export function supertextFooter(locale) {
  const m = texts(locale);
  return {
    columns: m.footer.map(([label, links]) => ({ label, links: links.map((l) => link(l, locale)) })),
    note: m.note,
    login: m.login,
  };
}

export const SOCIAL = [
  { label: 'YouTube', url: 'https://www.youtube.com/@supertext' },
  { label: 'Meetup', url: 'https://www.meetup.com/language-ai-meetup/' },
  { label: 'LinkedIn', url: 'https://www.linkedin.com/company/supertext-group' },
];
