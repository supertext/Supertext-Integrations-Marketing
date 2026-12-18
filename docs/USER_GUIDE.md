# User guide for editors

Log in to the Strapi admin at `https://<cms>/admin`. All content is under **Content Manager**.

| Content type | What it is |
| --- | --- |
| **Page** | A page of the site, built from blocks. The slug `home` is the start page; `pricing` and `integrations` are the other main pages. |
| **Integration** | One Supertext plugin: its name, category, description and GitHub repository. Each one gets its own page under `/integrations/<slug>`. |
| **Service plan** | A subscription in the shop: name, prices, features and the Stripe price IDs. |
| **Global** | Announcement bar, header menu, header buttons, footer columns and default SEO texts. For the time being, links to *Pricing* are not shown on the website: not in the header menu or footer, and no *See plans* buttons (a call-to-action band whose only button leads to Pricing is left out). Editing them in Strapi still works; they show again once Pricing is switched back on. |
| **GitHub release** | Filled in automatically every hour and on every deploy. Don't edit it. |
| **Subscription** | Orders from the shop, written by Stripe. Stripe is the reference; changes here aren't sent back. |
| **Support request** | Requests from the support page, with the sender's contact details and the linked GitHub issue. |

## Building pages from blocks

A page's **blocks** field holds the sections from top to bottom. *Add a component to blocks* adds one; drag to reorder.

| Block | Use it for |
| --- | --- |
| Hero | Page title, subtitle, up to two buttons, optional image (*centered* or *split*) |
| Plan cards | Pick service plans; shows them as cards with a monthly/annual toggle and checkout |
| Feature cards | Two to four cards with title, text and optional image or link. |
| Use case | A short story with line items and values, like "What that looks like in practice" |
| Comparison table | Columns (plans) and rows. In a row's *cells*, write one value per line, in the column order. |
| Integration grid | All integrations, or one category, with a search field (*showSearch*) and the list of categories (*showFilters*) |
| Logo strip | A row of logos |
| FAQ | Questions with expandable answers |
| Call to action | A coloured band with a title and buttons (*dark*, *accent* or *light*) |
| Rich text | Free text with headings, lists and links |
| Notice | A highlighted box, for example "Getting started" |

![Editing the pricing page](images/edit-blocks.png)

**Pages not launched yet:** tick *noIndex* in a page's *SEO* section. The page is published and reachable at its address, but search engines are told not to index it, and it isn't listed in the sitemap or llms.txt. Untick it when the page goes live and add the links to it (menu, footer, other pages). The **Go-Live Check** page (`/en/go-live-check`, the Go-Live Localization and SEO Check offer) is such a page since December 2026: no links point to it yet, and it is English only (the background translation leaves out the pages in `ENGLISH_ONLY_PAGES` in `cms/src/translate-site.js`; remove its slug there to have it translated).

**Links:** write site links as `/en/pricing` or `/en/integrations?category=pim`. The site turns them into the reader's language automatically. Links to other websites open in a new tab.

## Preview

*Open preview* in the edit view shows the page next to the editor, with your unsaved draft. After *Save*, the preview reloads. The green bar says you're seeing unpublished changes. Visitors only see a change after *Publish*.

![Preview next to the editor](images/preview.png)

## Translating

The site is in English (the source), German (Switzerland), German (Germany), German (Austria), Swiss German (Zurich and Bern), French (Switzerland), French (France), Italian and, since December 2026, Bulgarian, Czech, Danish, Greek, Spanish and Finnish. In Strapi's language menu: `de` is German (Switzerland), `fr` French (Switzerland); the other variants have their own entries (`de-DE`, `de-AT`, `gsw-u-sd-chzh`, `gsw-u-sd-chbe`, `fr-FR`, `bg`, `cs`, `da`, `el`, `es`, `fi`). On the website they are `/de-ch/`, `/de-de/`, `/de-at/`, `/gsw-zh/`, `/gsw-be/`, `/fr-ch/`, `/fr-fr/`, `/it/`, `/bg/`, `/cs/`, `/da/`, `/el/`, `/es/` and `/fi/`.

**More languages** (from December 2026): every four days one more of Supertext's languages is added (every two days until 7 December) (Bulgarian first, then Czech, Danish, Greek, Spanish, Finnish …). They are machine-translated from English in the background like the regional variants, indexed by search engines, carry the footer note about the automatic translation, and show the English news articles.

1. Open the English entry and choose the target language in the language menu at the top right.
2. In the **Supertext translation** panel, translate the entry. Check the result and publish it.

The first German, French and Italian versions of all pages and integrations were made with Supertext and then rewritten by translators (Swiss spelling, formal address), and published. Review them and correct what needs it; your changes are never overwritten. When you change the English text later, translate again with the panel.

**German in Switzerland**: in running text, write **Swiss Standard German** (*Schweizer Hochdeutsch*, *allemand standard suisse*, *tedesco standard svizzero*) for the written standard, code de-CH, and **Swiss German** (*Schweizerdeutsch*, *suisse allemand*, *svizzero tedesco*) for the spoken dialect, as Zurich or Bernese German. In lists of languages (tables, language pickers, a plugin's settings), use the name from Supertext's language list: **German (Switzerland)** (*Deutsch (Schweiz)*, *allemand (Suisse)*, *tedesco (Svizzera)*). Labels quoted from another system's screens stay as that system shows them.

**Regional variants** (German (Germany), German (Austria), Swiss German, French (France)), added in November 2026: every page, integration, plan, roadmap item and the interface texts were translated with Supertext in the background and published (Swiss German from the German (Switzerland) version, the others from English). A first review followed: German (Germany), German (Austria) and French (France) take over the reviewed Swiss wording, adapted to the country (ß, „“, no Swiss words), and the menus, home, integrations and pricing pages and interface texts of the two Swiss German dialects were written by hand. Their footer says that the page was translated automatically from English with Supertext (interface text `machineTranslated`; the four original languages don't show it). The two Swiss German dialects are kept out of search engines (noindex): they are machine translations, and Google has no search language for them; visitors reach them through the language menu. News is not translated into them: their news pages show the German (Switzerland) or French (Switzerland) articles. Correct what needs it in Strapi, but know that the variants count as machine translations: when the reviewed wording in the code changes, it is applied again over texts it covers (an unpublished draft you are working on is left alone).

**Interface texts** (*Interface texts* in the content manager: buttons, labels, form texts of the website): English, German (Switzerland), French (Switzerland) and Italian come from the website code and are reviewed there. For the regional variants Strapi holds the Supertext translation of each text (key and text); correct a text there and the site shows it right after saving. When the English texts change, the variants are translated again and such corrections are replaced. A translated text that lost a placeholder (`{system}`) or a link is shown in English instead.

Not translated yet? Visitors see the English version of that page or integration. Names, categories, repositories, prices and Stripe IDs are shared by all languages and only edited in English.

## SDK page

**Search words.** The search on the start page finds an integration by everything on its card (name, summary, versions, category) and by its type of integration and technology, and by the words in its field **searchTerms** (comma-separated, all languages in one field, not shown on the site), e.g. *WooCommerce* for WordPress or *Onlineshop, boutique, negozio* for the shops. Add the names people might type: products built on the system, other names, generic words. A search without a result offers *Request …* with the typed system filled in.

The Supertext SDKs have a permanent place on the site: the page **sdk** (`/sdk`, built from blocks like any page), the **SDK** item in the main menu, and a *Build your own* card at the end of the integrations on the start page. The card's texts are part of the website (all four languages); everything else is edited in the CMS.

## Support requests

Visitors ask questions, report problems or suggest ideas on the **Support** page (`/support`, linked in the menu, the footer and on every integration page). Each request is stored under **Support request** and becomes an issue in the plugin's GitHub repository, without name, email or company. Claude then sorts it:

| Status | What happened | The sender gets |
| --- | --- | --- |
| *forwarded* | Issue created, Claude is looking at it | A confirmation with the reference (SR-…) and the issue link |
| *answered* | Claude (or someone from the team) answered | The answer by email, in their language |
| *bug* | Claude found a bug and opened a pull request with the fix | "We're fixing it"; later "closed" when the fix is merged |
| *feature_request* | An idea; the issue has the label `feature-request` for the product owner | "Thanks for the idea" |
| *closed* | The issue was closed | A short note (none right after an answer) |
| *failed* | The issue couldn't be created (see *notes*) | Only the confirmation; follow up by hand |

**Answering yourself:** comment on the GitHub issue as a member of the Supertext organisation; the comment is emailed to the sender. Comments containing `<!-- internal -->` stay internal. **Bug fixes** arrive as pull requests: review and merge them; the issue closes with the merge. **Feature requests:** filter the issues by the label `feature-request`.

**Attachments:** senders can add up to 5 screenshots or files (5 MB each: images, PDF, text and log files, XLIFF; questions and problems only). They land in the Media Library folder *Support attachments*, renamed to the reference (`SR-0012-1.png`, original names can contain personal data), and in the request's *attachments* field. The GitHub issue shows them only if the sender ticked that they may be public; otherwise it says how many there are and that they are in the CMS.

**Plugin requests:** the support form's fourth option, *A plugin for a system you don't support yet*, asks only for the system (from the systems without a plugin, or typed in), an optional description and the email address. Requests for the same system share one issue in this site's repository with the label `plugin-request` (later ones are added as comments; Claude doesn't triage them), so the issue list doubles as a vote count, and the roadmap page shows the number per system. The sender is emailed when the system's *stage* changes to `in_development` and again at `live` (as soon as the integration is published). Commenting on the issue as a team member emails everyone who asked for that system.

## News

**News article** entries make up `/news` (menu "News", footer, RSS feed per language at `/<lang>/news/feed.xml`). Fields: *title*, *excerpt* (the teaser on the card and the lead of the article), *body* (Markdown), *date* (sorts the list; shown on the article; **a date in the future schedules the article**: published in Strapi, it stays off the website, the feed and the sitemap until that minute, and the preview shows it before), *category* (`plugins`, `guides`, `website`, `roadmap`: the filter on the list), *systems* (integration slugs, comma-separated, e.g. `typo3,contao`: their logos or screenshot on the card, their cards below the article, and the article under *News about …* on each of their integration pages, the newest three) and an optional *cover* image (one for all languages; otherwise the first system's screenshot, else the logos; most articles got a cover chosen for them, which you can replace or remove in Strapi and it stays that way). Markdown in the *body* includes tables (`| a | b |` rows under a `| --- | --- |` line), `~~strikethrough~~` and images (`![alt text](/news/…/chart-800x420.svg)`; a size at the end of the file name becomes the image's width and height, so the page doesn't shift while it loads). Links to `/en/...` are adapted to the reader's language. **Example addresses** in a text (also in FAQ answers) get a neutral domain, `example.com/de-ch/about-us`, never a bare `/de-ch/about-us`: Google reads a bare path that starts with one of this site's languages as a page here and reports it as not found. New articles are translated like other content after the next start; publish the language versions you have checked.

## Editorial calendar

*Editorial calendar* in the admin's main menu (calendar icon) is the plan for news posts and improvements to the site. Only signed-in editors see it; nothing on it is public.

- **Ideas** and **In progress** side by side. *New idea* creates a calendar entry: a title, the type (*news* or *improvement*), the stage (*idea*, *in progress* or *done*), a date if there is one, and notes. Move it along by changing its stage; *done* moves it to the list at the bottom.
- Draft news articles show up under *In progress* by themselves, with the languages they have so far (green: published, orange: published with unpublished changes, grey: draft).
- **Scheduled articles**: published with a date still to come. The site shows them from that date.
- **Done and published**: finished entries and published articles, newest first.

Click a title to open it.

## Roadmap page

The page **roadmap** (`/roadmap`, linked in the menu) is built by its *Roadmap* block from the integrations' *stage*: **In development** (`in_development`), **On the roadmap** (`roadmap`, with a "Request the plugin" link and the request count) and **Request a plugin** (`request`, grouped by category, most-requested first), plus plugins released in the last four months. *Roadmap items* (their own content type) add things that aren't integrations, in the column of their *phase* (`now`, `next`, `later`); three are prepared as drafts: publish the ones you want to show. To move a system along, change its *stage* and publish.

## Statistics page

The page **statistics** (`/statistics`, in the footer next to the roadmap) is built by its *Statistics* block. Everything on it updates by itself:

- **Adoption** from Supertext Plugin Health (refreshed hourly): installations, how many run the latest plugin version, installations per month, per plugin the most used system versions, and the most translated languages (from the sites that sent their language settings). Test sites on local addresses don't count.
- **Development pace** from the plugins' GitHub repositories (synced every hour): live plugins, in development and on the roadmap (from the integrations' *stage*), releases in the last 30 and 90 days, issues closed and open and the median time to close one (automated ones from the weekly broken-link check count too, and the page says how many), and the latest releases.
- **Demand and support** from this site: the ten most requested systems, support requests answered and the median time to the first answer.

*minCount* (default 10) keeps small numbers off the page so no single site can be recognised: a plugin with fewer installations shows *new*, and the adoption section and the support figures appear only from that number up. *showAdoption*, *showPace* and *showDemand* switch the sections. *includeLocal* counts test and development installations (localhost, `.test` and similar) too, shows each plugin's installation count even below *minCount*, and shows a note saying so; it is on for now, while few live sites report. When you switch it off, also change the FAQ answer *Do test and development sites count?* back to *No*.

## FAQ page

The page **faq** (`/faq`, in the footer after *Pricing*) has the questions that apply to every integration: languages and regional variants, glossaries, translation review, your own translators and translation tools, costs, getting started and demos. Each integration's page keeps only the questions about its own system (how translations are saved, what happens when the original changes, and so on) and ends with *Where are the answers about languages, glossaries and costs?*, which links here. A question that applies to every integration goes on this page, not on an integration's page.

## Comparison page

The page **compare** (`/compare`) compares Supertext with DeepL and Google Translate: what sets Supertext apart, a side-by-side table, questions. It's linked from the footer and from every integration page. The facts are as of October 2026 (sources in the project document *comparison-research*); check them when you change the page, as DeepL and Google change quickly.

## Announcement bar

The light green bar at the very top of every page, for short-lived news like the SDK launch. Untick *enabled* once the news is old; the SDK stays on the site through the SDK page and menu. Edit it in **Global → announcement**: a short *label* ("New"), the *text* and a *link*. Untick *enabled* to hide it. It's translated like the rest of Global.

## Integrations

- *category* decides the group on the start page; *order* the position in it.
- *supportedVersions*, *technology* and *license* (shared by all languages) appear on the integration's page: versions and licence in the row of facts under its top panel, the technology next to *How it works*.
- *description* ("How it works"), *features* ("What Supertext does in …") and *aboutSystem* ("About …") are the sections of the integration's page, translated per language.
- *stage* is the status: `live` (label "Live"), `in_development` ("In development", not in the platform list at checkout), `roadmap` ("On the roadmap") or `request` (not built yet). These two are listed on the roadmap page, not on the start page; the search on the start page points to them. Systems with `roadmap` or `request` need only *system*, *category*, *summary* and, for their page, *aboutSystem* and *translateToday*: the page shows the status, what the system is, how to translate its content today (*translateToday*: a lead paragraph, numbered steps and a tip, in Markdown; the lead is also the FAQ answer and the steps become HowTo structured data), what a plugin would do, two FAQ and the request button (with the number of requests). They are in the sitemap, but stay out of the checkout and the support form's plugin list. The 54 systems without a plugin come from openloc.com/integrations (November 2026, without other translation engines; Claude, ChatGPT and Copilot are covered by the live *Claude, ChatGPT and Copilot* integration, the Supertext Translation MCP).
- *repo* is the GitHub repository (`Supertext/<name>`). It links the guides and brings in the latest version every hour.
- *screenshot*: the image at the top of the integration's page: a full-screen view of the system with Supertext in it. Where a plugin's repo has no full-screen view yet, the best screenshot from its guides stands in until one exists. Integrations listed in `cms/src/seed/screenshots.js` get one automatically from their plugin's repo; replace it any time in the admin (your upload is never overwritten). Without a screenshot, the page shows the system's logo instead.
- *demoVideo* and *installVideo* (shared by all languages): the YouTube video id (e.g. `z-kyu9i-jOs`) or link of the plugin's demo and of its install and configuration video. They appear in the section *See it in action* after *How it works*, side by side (stacked on phones), marked "(English)" on German, French and Italian pages; leave both empty to hide the section. Visitors see a picture from the video with a play button (our own image, made by `scripts/video-posters.py`); the video is loaded from YouTube (youtube-nocookie.com) only when they click it. New videos listed in `cms/src/seed/videos.js` are filled in automatically after the next deploy, but only into empty fields: your own value, or a field you emptied, is never changed.
- *logo*: without one, the site shows the initials.
- *builtInTranslation*: the section *Compared with built-in translation*: what the system offers for translation itself and what Supertext adds (Markdown, translated per language), with a link to the comparison page.
- *security*: the section *Security and privacy* (Markdown, translated per language): who can use the plugin or app, what it may do in the system, which data it stores and where, how it is deleted and protected. Shown when filled in; the HubSpot page has one (`2026-11-hubspot-security`).
- *fileFormats*, *fileReleased*, *fileDocs* (shared) and *fileIntro*, *fileExport*, *fileImport*, *fileKeeps*, *fileLimits* (per language): the page *XLIFF and HTML export* (`/integrations/<slug>/files`) about translating with your own agency or CAT tool. It exists when *fileExport* is filled in; the integration's page links to it. *fileReleased* switches "With the next plugin release" to "In the current release"; *fileDocs* is the guide's path in the plugin repo (e.g. `docs/USER_GUIDE.md#…`).
- *blocks*: optional extra sections on the integration's page. Each integration starts with a *Questions about Supertext for …* block (requirements, what's translated, languages, cost), shown on the page and to search engines; edit or extend it freely.

![An integration page](images/integration.png)

## Service plans and the shop

- Prices are in CHF per month. *priceAnnual* is the monthly price when paid yearly; the toggle only appears if a plan's annual price differs.
- *highlight* adds the green frame; *badge* the label above it ("Most popular").
- *askPlatform* asks the buyer to pick a platform at checkout. *platforms* limits that list (empty = all live integrations).
- *contactOnly* shows a contact button instead of checkout (enter *contactUrl*). A price of 0 shows *Free* with a button to *contactUrl*.
- Without Stripe price IDs, the button explains that online checkout opens soon.

After paying, the customer lands on a thank-you page and the order appears under **Subscription**, with plan, platform, status and the end of the current period.

## Articles in one language only

An article can exist in German (or any other language) without an English version: create it in that language only. It appears on that language's news page, feed and sitemap, and nowhere else. The German-first guides (`typo3-automatisch-uebersetzen` and others) work this way. The background translation only translates from English, so it leaves these articles alone.

The comparison articles `weglot-alternative` and `wpml-alternative` are drafts: check what they say about the other products against the vendors' current documentation, then publish them.
