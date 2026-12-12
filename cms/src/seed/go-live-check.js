'use strict';

// The Go-Live Localization and SEO Check (December 2026): a fixed-price check of a website's new
// language versions before launch. Not linked from the menu, the footer or other pages yet, and
// kept out of search engines, the sitemap and llms.txt (seo.noIndex) until it is launched.
// English only for now: the background translation leaves it out (ENGLISH_ONLY_PAGES in translate-site.js).

const link = (label, url, style = 'primary', newTab = false) => ({ label, url, style, newTab });

const BOOK_URL = 'https://calendar.app.google/KGTKqfmc7FxoN6Xn7';

// The Technical card before images and compression were added (2026-12-go-live-check-speed).
const TECHNICAL_V1 =
  '- Broken links and redirects, internal and external\n- Missing images, scripts and downloads\n- Pages that return errors or load slowly\n- Mixed content and certificate problems';

// The Technical card with compression (2026-12-go-live-check-speed) and the SEO card before Brotli moved there (2026-12-go-live-check-brotli).
const TECHNICAL_V2 =
  '- Broken links and redirects, internal and external\n- Missing images, scripts and downloads\n- Pages that return errors or load slowly\n- Images too large for where they are shown, or not in a modern format (WebP, AVIF)\n- Text files sent without compression (gzip, Brotli)\n- Mixed content and certificate problems';
const SEO_V1 =
  '- Titles, meta descriptions and headings in every language\n- Canonical tags and hreflang that point both ways\n- Pages blocked by robots.txt or noindex by mistake\n- Sitemap complete for every language';

const goLiveCheckPage = {
  title: 'Go-Live Check',
  slug: 'go-live-check',
  seo: {
    metaTitle: 'Go-Live Localization and SEO Check for multilingual websites',
    metaDescription:
      'Before a new language goes live, we check every page: links, SEO, translations, images and locale formats, plus a human review of your key pages. Fixed price, report in five working days.',
    noIndex: true,
  },
  blocks: [
    {
      __component: 'blocks.hero',
      layout: 'centered',
      eyebrow: 'Go-Live Localization and SEO Check',
      title: 'Launch your new languages without broken links or untranslated text',
      subtitle:
        'Before your website goes live in a new language, we check every page of every language version: links, SEO, translations, images and formats, plus a review of your key pages by a Supertext linguist. You get a clear list of what to fix, sorted by priority, within five working days.',
      primaryCta: link('Book a call', BOOK_URL, 'primary', true),
    },
    {
      __component: 'blocks.feature-cards',
      title: 'What we check',
      subtitle: 'Automated checks on every page, and people where judgement matters.',
      columns: 'four',
      cards: [
        {
          title: 'Technical',
          text:
            '- Broken links and redirects, internal and external\n- Missing images, scripts and downloads\n- Pages that return errors or load slowly\n- Images too large for where they are shown, or not in a modern format (WebP, AVIF)\n- Mixed content and certificate problems',
        },
        {
          title: 'SEO',
          text:
            '- Titles, meta descriptions and headings in every language\n- Canonical tags and hreflang that point both ways\n- Pages blocked by robots.txt or noindex by mistake\n- Sitemap complete for every language\n- Pages and files compressed with Brotli, not just gzip, for faster loading',
        },
        {
          title: 'Localization',
          text:
            '- Every page exists in every language\n- Links lead to the page in the same language\n- No text left in the source language, down to buttons and form messages\n- Images, alt texts and file names localized\n- Dates, numbers, currencies and phone numbers in the local format',
        },
        {
          title: 'Human review',
          text:
            'A Supertext linguist reads your key pages in each language, in context on the website: home page, product pages, checkout or contact. Wording, tone, terminology and anything a machine can’t judge.',
        },
      ],
    },
    {
      __component: 'blocks.use-case',
      title: 'How it works',
      storyTitle: 'From kick-off to report in five working days',
      intro: 'Your staging site or your live site, whichever is closer to launch.',
      items: [
        { label: 'Kick-off', detail: 'We agree on the languages, the pages for the human review and access to staging.', value: 'Day 1' },
        { label: 'Automated crawl', detail: 'Every page of every language version, checked against the source language.', value: 'Days 1–2' },
        { label: 'Human review', detail: 'A linguist reviews the selected pages in context, in each language.', value: 'Days 2–4' },
        { label: 'Report', detail: 'Findings by severity, with the page, what’s wrong and how to fix it.', value: 'Day 5' },
        { label: 'Re-check', detail: 'Once you have fixed the findings, we run the check again.', value: 'Included' },
      ],
      footnote: 'Larger sites and more languages take longer; we agree the date at the kick-off.',
    },
    {
      __component: 'blocks.feature-cards',
      title: 'What you get',
      columns: 'three',
      cards: [
        {
          title: 'A report you can act on',
          text:
            'Every finding with its page, the problem and the fix, as a web page to share with your team and as a PDF. Grouped so that developers, editors and translators each see their part.',
        },
        {
          title: 'Clear priorities',
          text:
            '**Blocker:** fix before launch (broken pages, wrong-language links, missing translations).\n\n**Important:** fix soon after launch.\n\n**Improvement:** worth doing when there is time.',
        },
        {
          title: 'A re-check before you launch',
          text:
            'After your fixes we check again and show what is solved and what is still open, so you go live knowing every language is ready.',
        },
      ],
    },
    {
      __component: 'blocks.comparison-table',
      title: 'Packages',
      columns: [
        { heading: 'Starter', subheading: 'Smaller sites', cta: link('Book a call', BOOK_URL, 'secondary', true) },
        { heading: 'Business', subheading: 'Most company websites', badge: 'Most chosen', highlight: true, cta: link('Book a call', BOOK_URL, 'secondary', true) },
        { heading: 'Enterprise', subheading: 'Large and complex sites', cta: link('Book a call', BOOK_URL, 'secondary', true) },
      ],
      rows: [
        { label: 'Pages per language', cells: 'Up to 100\nUp to 1,000\nNo limit' },
        { label: 'Languages', cells: 'Up to 3\nUp to 6\nAll Supertext languages' },
        { label: 'Human review', cells: '3 pages per language\n10 pages per language\nAgreed per site' },
        { label: 'Re-checks', cells: '1\n1\n2' },
        { label: 'Report', cells: 'Web page and PDF\nWeb page and PDF\nWeb page and PDF, walkthrough call' },
      ],
      footnote: 'Fixed price, quoted before we start. One check a year is included in the Localization Service.',
    },
    {
      __component: 'blocks.feature-cards',
      title: 'Options: we solve it too',
      subtitle: 'The check finds the problems. If you like, we fix them as well, so you don’t need a second supplier.',
      columns: 'two',
      cards: [
        {
          title: 'We fix it for you',
          text:
            'We work through the findings in your CMS: we translate missing pages and texts, correct links that point to the wrong language, and add titles, meta descriptions, alt texts and hreflang. With a Supertext plugin we write straight into your CMS; changes are saved as drafts where your CMS allows it, for you to approve. Then we run the re-check.',
        },
        {
          title: 'We localize the images',
          text:
            'Every image with text in the source language (banners, infographics, screenshots of your product) we translate and rebuild for each language, from your source files (Figma, Photoshop, InDesign) or over a cleaned image. Uploaded with a localized alt text and file name. Screenshots are retaken on your localized site.',
        },
      ],
    },
    {
      __component: 'blocks.faq',
      title: 'Questions',
      items: [
        {
          question: 'Do we need to use Supertext for our translations?',
          answer:
            'No. We check your website whoever translated it: your own team, another agency or Supertext. If you use a Supertext plugin, fixing the findings is quicker, because the corrections go straight into your CMS.',
        },
        {
          question: 'Can you check a staging site behind a password?',
          answer:
            'Yes. Give us a login for the check; we use it only for the crawl and the review, and you can remove it as soon as the report is out.',
        },
        {
          question: 'Which systems do you support?',
          answer:
            'Any website we can open in a browser: WordPress, TYPO3, Drupal, Shopify, headless sites and custom builds alike. The fixing option works best with the systems on our [integrations page](/en/integrations).',
        },
        {
          question: 'When is the right time for the check?',
          answer:
            'Two to three weeks before launch, once the translations are in the CMS. That leaves time to fix the findings and run the re-check.',
        },
      ],
    },
    {
      __component: 'blocks.cta-band',
      title: 'Going live in a new language soon?',
      text: 'Tell us about your website and your launch date, and we’ll send you a fixed-price offer.',
      primaryCta: link('Book a call', BOOK_URL, 'primary', true),
      tone: 'accent',
    },
  ],
};

module.exports = { goLiveCheckPage, TECHNICAL_V1, TECHNICAL_V2, SEO_V1 };
