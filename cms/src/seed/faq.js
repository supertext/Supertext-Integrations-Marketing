'use strict';

// The integrations FAQ (November 2026): questions that apply to every Supertext integration, on
// one page. Each integration's page keeps only the questions about its own system and links here.
// German, French and Italian come from the background translation.

const link = (label, url, style = 'primary', newTab = false) => ({ label, url, style, newTab });

const ACCOUNT_URL = 'https://www.supertext.com/person/en/account/signin';
const KEY_PAGE_URL = 'https://www.supertext.com/en/integrations/api';
const DEMO_URL = 'https://calendar.app.google/KGTKqfmc7FxoN6Xn7';

const faqPage = {
  title: 'FAQ',
  slug: 'faq',
  seo: {
    metaTitle: 'Supertext integrations FAQ: languages, glossaries, costs',
    metaDescription:
      'Answers that apply to every Supertext translation plugin: languages and regional variants, glossaries, translation review, your own translators, costs and demos.',
  },
  blocks: [
    {
      __component: 'blocks.hero',
      layout: 'centered',
      eyebrow: 'FAQ',
      title: 'Questions about the Supertext integrations',
      subtitle:
        'Answers that apply to every integration. Questions about one system, such as drafts or updates, are on its own page.',
      primaryCta: link('Browse integrations', '/en/integrations'),
      secondaryCta: link('Book a demo', DEMO_URL, 'secondary', true),
    },
    {
      __component: 'blocks.faq',
      title: 'Languages and quality',
      items: [
        {
          question: 'Which languages can we translate into?',
          answer:
            'All Supertext languages, with regional variants such as Swiss German (de-CH), French (fr-CH) and Italian (it-CH) and, where the language has one, formal or informal address. Where a language of your system has several possible variants, your administrator chooses the Supertext language for it once, in the plugin’s settings. [See all languages on supertext.com](https://www.supertext.com/en/faq).',
        },
        {
          question: 'Can translations target a regional variant, such as European Spanish (es-ES) rather than generic or Latin American Spanish?',
          answer:
            'For German, French, Italian, English and Portuguese, regional variants such as Swiss German (de-CH) are supported out of the box. For other languages, our AI translation produces a neutral variety of the language rather than a regional one. For European Spanish, we can train an engine on your content and terminology. Our human translators work with the locale in mind, so their translations follow the local conventions in vocabulary, spelling and style.',
        },
        {
          question: 'Can we import our company glossary and apply it to all translations?',
          answer:
            'Yes. We add your existing glossary to your Supertext account, and every translation made with your account then uses your terms, in every integration you use. Send it to us as a spreadsheet; we help you set it up and keep it up to date as your terminology grows.',
        },
        {
          question: 'Can people review the translations?',
          answer:
            'Yes. Editors check and correct the translations in their own system, as with any other change. With *Translation review*, which your administrator turns on per language in the plugin’s settings, reviewers (your colleagues or Supertext linguists) also check and correct the translations on your website. Their corrections come into your system the next time you translate, and texts reviewed once keep their corrected wording in later translations.',
        },
        {
          question: 'Can we use our own translators or translation tools?',
          answer:
            'Yes. Instead of Supertext AI, every plugin can export the texts as a file (XLIFF 1.2 for translation tools such as Trados, memoQ or Phrase, or HTML) and import the translated file again. The import puts the texts back with their formatting, the same way an AI translation is saved. You can also upload the file to Supertext’s web app for a professional translation.',
        },
      ],
    },
    {
      __component: 'blocks.faq',
      title: 'Costs and getting started',
      items: [
        {
          question: 'Are the plugins free?',
          answer:
            'Yes. The plugins are free and open source. Translations are done with your Supertext account. Support and localization services are available as [subscriptions](/en/pricing).',
        },
        {
          question: 'What does a large translation project cost?',
          answer:
            'That depends on the volume and the languages. See our [pricing](https://www.supertext.com/en/subscriptions) or [talk to our sales team](https://www.supertext.com/en/contact).',
        },
        {
          question: 'What do we need to get started?',
          answer: `A Supertext account and an API key. No Supertext account yet? [Create one at supertext.com](${ACCOUNT_URL}). Generate your API key at [supertext.com → Integrations → API](${KEY_PAGE_URL}) (requires the Admin role). Then install the plugin for your system: its page has the steps.`,
        },
        {
          question: 'Can we get a demo or a trial?',
          answer: `Absolutely. [Book a demo](${DEMO_URL}) and we show you the integration for your system.`,
        },
      ],
    },
    {
      __component: 'blocks.cta-band',
      title: 'Find the plugin for your system',
      text: 'Each integration’s page answers the questions about that system: drafts, updates and what is translated.',
      primaryCta: link('Browse integrations', '/en/integrations'),
    },
  ],
};

/** The last question of every integration's FAQ: where the questions for all integrations are. */
const faqLinkQuestion = {
  question: 'Where are the answers about languages, glossaries and costs?',
  answer: 'They apply to every integration, so they are in our [integrations FAQ](/en/faq): regional variants, glossaries, translation review, your own translators, costs and demos.',
};

/** In the footer's Integrations column, after Pricing. */
const footerFaq = {
  url: '/en/faq',
  label: { en: 'FAQ', de: 'Häufige Fragen', fr: 'FAQ', it: 'Domande frequenti' },
};

module.exports = { faqPage, faqLinkQuestion, footerFaq };
