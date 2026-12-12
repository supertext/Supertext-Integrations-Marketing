# Installation and operation

The site runs in its own Railway project, **supertext-integrations-site** (not with the CMS demos): two services built from this repository and a Postgres service. Everything runs in the `ams` region.

| Service | Railway domain |
| --- | --- |
| `cms` | https://cms-production-ce14.up.railway.app (admin at `/admin`) |
| `web` | https://web-production-0657be.up.railway.app |

| Service | Dockerfile | Port | Health check |
| --- | --- | --- | --- |
| `cms` (Strapi 5) | `cms/Dockerfile` | 1337 | `/health` |
| `web` (Next.js) | `web/Dockerfile` | 3000 | `/health` |

Both Dockerfiles use the **repository root** as build context. Railway ignores `railway.json`, so set the Dockerfile path (`RAILWAY_DOCKERFILE_PATH`), health check (`/health`; 600 s on `cms`, whose first start runs Strapi's migrations) and restart policy on each service. Deploy in the `ams` region (a service created through the API may land in the US; check its region).

## Requirements

- Node.js 22 (in the images)
- PostgreSQL: the project's own Postgres service. The CMS creates its database on start (`INTEGRATIONS_DB_NAME`).
- A volume on `cms` at `/app/public/uploads` for uploaded images
- A Stripe account for the shop
- A Supertext API key for translating the content

## Variables

Generate each secret with `openssl rand -base64 32`. Never commit values; they live only in Railway.

### `cms`

| Variable | Purpose |
| --- | --- |
| `PORT` | `1337` (Railway's domain points at this port; without it Railway injects its own and the site returns 502) |
| `DATABASE_URL` | Connection string of the Postgres service (`${{Postgres.DATABASE_URL}}`) |
| `INTEGRATIONS_DB_NAME` | This site's database on that server, e.g. `integrations_site`. Created on start if it doesn't exist. |
| `URL` | Public URL of the CMS, e.g. `https://cms-integrations.up.railway.app` |
| `APP_KEYS`, `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `JWT_SECRET`, `ENCRYPTION_KEY` | Strapi secrets (`APP_KEYS` is a comma-separated list of two or more) |
| `CLIENT_URL` | Public URL of the website. The preview pane and CORS allow only this origin. |
| `EARLY_HINTS` | web | Optional. `0` switches off the 103 Early Hints answers (fonts, and the stylesheet when it isn't inlined, announced before the page is ready). Railway doesn't forward 103 to browsers yet. |
| `INLINE_CSS` | web | Optional. `0` keeps the stylesheet as a separate file instead of putting it into each page's `<head>`. |
| `REVALIDATE_SECRET` | The same value as on `web` (on Railway: `${{web.REVALIDATE_SECRET}}`). After every change the CMS tells the website to drop its cached content; without it changes appear within 10 minutes. |
| `PREVIEW_SECRET` | Shared with `web`; turns on the preview pane |
| `STRAPI_API_TOKEN` | Shared with `web`. On every start it becomes the key of the read-only API token "web". |
| `EDITORIAL_CALENDAR_TOKEN` | Optional. Reads the editorial calendar (`GET /api/editorial-calendar`) and nothing else, for planning with Claude. 24+ characters, e.g. `openssl rand -hex 24`. |
| `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD` | Super Admin, created on start if it doesn't exist |
| `DEMO_EDITOR_EMAIL`, `DEMO_EDITOR_PASSWORD` | Editor with access to all languages, created on start if it doesn't exist |
| `SUPERTEXT_API_KEY` | Supertext API key for the Translate panel (see below) |
| `AUTO_TRANSLATE` | Optional: `false` stops the automatic translation of all content into the site's other languages (see below) |
| `STRIPE_SECRET_KEY` | Stripe secret key (`sk_live_…`, or `sk_test_…` for testing) |
| `STRIPE_WEBHOOK_SECRET` | Signing secret of the Stripe webhook endpoint (`whsec_…`) |
| `STRIPE_AUTOMATIC_TAX` | `true` to let Stripe Tax add Swiss VAT (Stripe Tax must be set up in Stripe) |
| `GITHUB_TOKEN` | Optional: read-only token for the GitHub sync (hourly with the token, nightly without it) (latest release, release counts and issues for the statistics page). Recommended: without it GitHub allows 60 requests an hour, and the sync needs two to four per repository. |
| `PLUGIN_REF` | Optional build argument: branch or tag of the Supertext Strapi plugin (default `main`) |
| `GITHUB_ISSUES_TOKEN` | Support: fine-grained token that opens the GitHub issues (see *Support requests*) |
| `GITHUB_WEBHOOK_SECRET` | Support: secret of the organisation webhook that sends labels, answers and closing back |
| `MAIL_SENDGRID_API_KEY` | Support: SendGrid API key (only the *Mail Send* permission) for the emails to senders, sent through SendGrid's Mail Send API like the Web Stack Atlas. Without it emails are only logged. |
| `MAIL_SENDGRID_API_BASE` | Optional: `https://api.eu.sendgrid.com` for an EU-pinned SendGrid account (default `https://api.sendgrid.com`). |
| `SUPPORT_FROM_EMAIL` | Sender of support emails, e.g. `Supertext <support@supertext.com>` |
| `SUPPORT_REPLY_TO` | Optional: where replies to support emails go (a mailbox your team reads) |
| `SUPPORT_FALLBACK_REPO` | Optional: repo for requests without a platform or without a GitHub repo (default `Supertext/Supertext-Integrations-Marketing`) |
| `TURNSTILE_SECRET_KEY` | Optional: Cloudflare Turnstile secret; with it, the support form requires the captcha |

Account passwords need 8+ characters with an upper-case letter, a lower-case letter and a number. A weaker password skips that account with a warning; the CMS still starts. Existing accounts are never changed. Once `DEMO_ADMIN_*` is set, Strapi's "create the first administrator" screen no longer appears.

### `web`

| Variable | Purpose |
| --- | --- |
| `PORT` | `3000` |
| `STRAPI_URL` | CMS address for server requests, e.g. `http://cms.railway.internal:1337` |
| `STRAPI_PUBLIC_URL` | Public URL of the CMS (images, preview). **Also a build argument**: set it before the first build. |
| `STRAPI_API_TOKEN` | Same value as on `cms` (`${{cms.STRAPI_API_TOKEN}}`) |
| `PREVIEW_SECRET` | Same value as on `cms` (`${{cms.PREVIEW_SECRET}}`) |
| `REVALIDATE_SECRET` | Secret the CMS sends to `/api/revalidate` after every change (set the same value on `cms`) |
| `PLUGIN_HEALTH_STATS_TOKEN` | The statistics page's adoption figures: the same value as `COMMANDO_STATS_TOKEN` on Supertext Plugin Health. Without it the page shows only development pace and demand. |
| `PLUGIN_HEALTH_URL` | Optional: Plugin Health's address (default `https://pluginhealth.supertext.com`) |
| `SITE_URL` | Public URL of the website (canonical links, sitemap, structured data) |
| `ALLOW_INDEXING` | `true` lets search engines and AI crawlers index the site (robots.txt, `noindex` tags). Leave unset until the site runs on its real domain with final prices. |
| `GOOGLE_SITE_VERIFICATION` | Google Search Console's HTML tag token (the `content` value; several comma-separated): shown as a meta tag on every page. |
| `GOOGLE_SITE_VERIFICATION_FILE` | Google Search Console's HTML file name, e.g. `google1a2b3c4d.html` (several comma-separated): the site answers it at `/google1a2b3c4d.html`. |
| `BING_SITE_VERIFICATION` | Bing Webmaster Tools' meta tag token (`msvalidate.01`). |
| `STRIPE_PORTAL_URL` | Optional: Stripe customer portal login link, shown after checkout |
| `TURNSTILE_SITE_KEY` | Optional: Cloudflare Turnstile site key for the support form (with `TURNSTILE_SECRET_KEY` on `cms`) |

## First deployment

1. Create the `cms` service from this repo, add the uploads volume, set its variables and deploy. On the first start it creates the accounts, the languages (German, French, Italian), the read token and the starter content: all integrations, example plans, the start, integrations and pricing pages, and the header and footer.
2. Create the `web` service, set its variables (including `STRAPI_PUBLIC_URL` before building) and deploy.
3. Set `CLIENT_URL` on `cms` to the website's URL and redeploy `cms`.
4. Set `REVALIDATE_SECRET` on `cms` to the same value as on `web` (`${{web.REVALIDATE_SECRET}}`). No Strapi webhook is needed: the CMS calls `/api/revalidate` itself after every change (`cms/src/revalidate.js`). Without it, changes appear within 10 minutes.

## Supertext API key

No Supertext account yet? Create one at [supertext.com](https://www.supertext.com/person/en/account/signin). Generate your API key at [supertext.com → Integrations → API](https://www.supertext.com/en/integrations/api) (requires the Admin role). Set it as `SUPERTEXT_API_KEY` on `cms`. Until then, the edit view shows "Supertext is not configured yet".

With the key set, the CMS translates all content into the site's other languages once, in the background after start-up (takes a few hours for all of them; uses Supertext credit), and publishes the language versions. Published translations made by editors are left alone. Review the results in the admin; later changes are translated with the panel as usual. Set `AUTO_TRANSLATE=false` to skip this.

Translations go out with Supertext's codes: `de` as `de-CH`, `fr` as `fr-CH`, `it` as `it-CH`, and `de-DE`, `de-AT`, `fr-FR`, `gsw-u-sd-chzh`, `gsw-u-sd-chbe`, `bg`, `cs`, `da`, `el`, `es` (and the other languages added from December 2026) as they are, in formal address (Swiss German, Romansh, Albanian and Serbian have none). The table of site languages is in the developer guide → *Languages*. Supertext rejects plain `de`/`fr`/`it` as a target ("INVALID_LANGUAGE_PAIR"). To change the variety, edit `locales` in `cms/config/plugins.js`.

The plugin isn't on npm: the Docker build clones [Strapi-Supertext-Translation](https://github.com/Supertext/Strapi-Supertext-Translation), builds it and installs it (`cms/scripts/fetch-plugin.sh`). To pin a version, set the build argument `PLUGIN_REF` to its tag.

## Stripe

1. In Stripe, create one product per plan with a monthly and an annual recurring price in CHF. The annual price is the full year's amount.
2. In Strapi, open the plan under *Service plan* and enter the price IDs (`price_…`) in *stripePriceMonthly* and *stripePriceAnnual*. A plan without a price ID shows "Online checkout for this plan opens soon".
3. Add a webhook endpoint `https://<cms>/api/shop/webhook` with the events `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated` and `customer.subscription.deleted`. Put its signing secret in `STRIPE_WEBHOOK_SECRET`.
4. Optional: activate the customer portal and its login link (Stripe → *Settings → Billing → Customer portal*) and put the link in `STRIPE_PORTAL_URL` on `web`.
5. Optional: set up Stripe Tax for Switzerland and set `STRIPE_AUTOMATIC_TAX=true`.

Test with test keys first: card `4242 4242 4242 4242`, any future date, any CVC.

![Plan cards with monthly and annual prices](images/pricing.png)

## Support requests

The support page (`/support`) sends requests to the CMS (type *Support request*). The CMS opens an issue in the plugin's GitHub repository, without the sender's name, email or company, and with email addresses, phone numbers, keys, passwords and links to customer sites removed from the text. The issue gets the label `support`, which starts the *Support triage* workflow with Claude in that repo. Answers, labels and closing come back through a webhook and are emailed to the sender in their language.

1. **Bot account (recommended):** create a GitHub user such as `supertext-bot`, add it to the Supertext organisation with **write** access to the plugin repos (Claude's workflow only starts when the person adding the label has write access). Issues the CMS opens show this account as the author.
2. **Token:** as that account, create a fine-grained personal access token: resource owner *Supertext*, *All repositories*, permission *Issues: Read and write* (*Metadata: Read* is added), expiry one year. Set it as `GITHUB_ISSUES_TOKEN` on `cms`.
3. **Webhook:** Supertext organisation → *Settings → Webhooks → Add webhook*: payload URL `https://<cms>/api/support/github`, content type `application/json`, a generated secret (also set as `GITHUB_WEBHOOK_SECRET` on `cms`), events *Issues* and *Issue comments*.
4. **Claude:** the Claude GitHub app on the organisation and the organisation secret `ANTHROPIC_API_KEY`, available to **all** repositories (the fallback repo `Supertext-Integrations-Marketing` is private, and general questions, Drupal and plugin requests are triaged there).
5. **Email:** `MAIL_SENDGRID_API_KEY` (a SendGrid API key with only *Mail Send*), `SUPPORT_FROM_EMAIL` and optionally `SUPPORT_REPLY_TO` on `cms`; the from address must be on a domain authenticated in SendGrid (or a verified sender).
6. Optional: Cloudflare Turnstile (`TURNSTILE_SITE_KEY` on `web`, `TURNSTILE_SECRET_KEY` on `cms`). Without it the form is protected by a hidden field, a minimum filling time and a limit of five requests per hour and address.
7. Recommended: in the ruleset "Protect main", require a pull request for changes to `main`, with organisation admins as bypass actors. Claude's workflow only works on branches and opens pull requests, but the rule makes sure nothing reaches `main` without review.

A request that can't be forwarded (no token, GitHub error) stays in the CMS with the status *failed* and the error in *notes*; the sender still gets the confirmation email. The CMS tries failed requests again every hour (at :41) for a week, so they go through once the token works.

## Search engines and AI assistants

- `robots.txt`, `sitemap.xml` (every page and integration in each translated language, with hreflang) and `llms.txt` (a plain-text summary for AI assistants, built from the CMS) are generated on request.
- While `ALLOW_INDEXING` isn't `true`, robots.txt blocks everything and every page carries `noindex`. When you switch it on, AI crawlers (GPTBot, ClaudeBot, PerplexityBot, Google-Extended …) are allowed explicitly.
- **Google Search Console:** on the real domain, add a *Domain* property and verify it with the DNS TXT record Google shows (covers every subdomain and protocol). Before that, a *URL prefix* property for the Railway address works with the HTML file method: set `GOOGLE_SITE_VERIFICATION_FILE` to the file name Google gives you (or the HTML tag method with `GOOGLE_SITE_VERIFICATION`; note that `/` redirects to a language, so use the file method). Then submit `sitemap.xml` under *Sitemaps*: robots.txt names it even before the launch. Google only crawls once `ALLOW_INDEXING=true`.
- After launching on the real domain: set `SITE_URL` and `ALLOW_INDEXING=true` on `web`, then submit `https://<domain>/sitemap.xml` in Google Search Console and Bing Webmaster Tools.

## Updating

Pushes to `main` redeploy both services on Railway. If a push doesn't deploy, check that Railway's GitHub app has access to this repo (https://github.com/organizations/Supertext/settings/installations → Railway → Configure), then reconnect each service's source once. Strapi applies content-model changes when it starts. Back up the database before changing or removing fields that hold content.

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| Website shows errors or empty pages | `STRAPI_API_TOKEN` differs between the services, or `STRAPI_URL` is wrong. The CMS log says `[setup] STRAPI_API_TOKEN is not set` when it is missing. |
| Preview pane stays blank | `CLIENT_URL` (cms), `STRAPI_PUBLIC_URL` (web, at build time) or `PREVIEW_SECRET` don't match. Rebuild `web` after changing `STRAPI_PUBLIC_URL`. On different domains the browser may block the preview cookie; use subdomains of one domain (e.g. `cms.` and `integrations.supertext.com`). |
| "Checkout is not available right now" | `STRIPE_SECRET_KEY` is missing or wrong, or the price ID doesn't exist in that Stripe mode (test vs. live). See the CMS log (`[shop]`). |
| Subscriptions don't appear in Strapi | The Stripe webhook URL or `STRIPE_WEBHOOK_SECRET` is wrong. Stripe → *Webhooks* shows the failed deliveries. |
| Statistics page without the adoption section | `PLUGIN_HEALTH_STATS_TOKEN` is missing or differs from Plugin Health's `COMMANDO_STATS_TOKEN` (the `web` log says `[stats] Plugin Health answered 401`), or there are fewer installations than the block's *minCount*. |
| No version numbers on the integration pages | The sync couldn't reach GitHub (rate limit). Set `GITHUB_TOKEN`. See the log (`[github]`). |
| Support requests stay at *failed* | `GITHUB_ISSUES_TOKEN` is missing, expired or lacks *Issues: write*; see *notes* on the request and the log (`[support]`). *Resource not accessible by personal access token*: the token doesn't cover that repository (choose *All repositories*, including the private Supertext-Integrations-Marketing), or the organisation hasn't approved it yet (Supertext organisation → *Settings → Personal access tokens → Pending requests*). Failed requests are retried every hour. |
| Answers aren't emailed | Webhook not set up or `GITHUB_WEBHOOK_SECRET` differs (GitHub → webhook → *Recent deliveries* shows 401), or `MAIL_SENDGRID_API_KEY` is missing (the log says "No MAIL_SENDGRID_API_KEY"). A refused email logs SendGrid's reason ("SendGrid refused: HTTP 403 …": usually the from address isn't a verified sender). |
| Claude doesn't react to a support issue | The `support` label was added by an account without write access, or `ANTHROPIC_API_KEY` is missing; see the repo's *Actions → Support triage*. |
| "Error loading the plugin supertext" | The plugin isn't in `package.json`: run `npm run plugin` in `cms/`. |
