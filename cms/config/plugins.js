// The Supertext translation plugin is installed from its GitHub repo at build time
// (scripts/fetch-plugin.sh); without it the CMS still runs, just without the Translate panel.
let hasSupertext = false;
try {
  require.resolve('strapi-plugin-supertext-translation/package.json');
  hasSupertext = true;
} catch {
  hasSupertext = false;
}

module.exports = ({ env }) => ({
  'users-permissions': {
    config: { jwtSecret: env('JWT_SECRET') },
  },
  // /uploads is served by the upload plugin (koa-static), not strapi::public. Uploads get a new file
  // name (hash) when they change, so browsers may keep them for 30 days.
  upload: {
    config: { providerOptions: { localServer: { maxage: 30 * 24 * 60 * 60 * 1000 } } },
  },
  ...(hasSupertext && {
    supertext: {
      enabled: true,
      config: {
        // apiKey and endpoint come from SUPERTEXT_API_KEY / SUPERTEXT_API_ENDPOINT (plugin defaults).
        contentTypes: ['api::interface-text.interface-text', 'api::page.page', 'api::integration.integration', 'api::service-plan.service-plan', 'api::global.global', 'api::roadmap-item.roadmap-item', 'api::article.article'],
        // CMS locale → Supertext target. de and fr are the Swiss versions; Swiss German has no
        // formal/informal setting (Supertext refuses politeness for gsw).
        locales: {
          de: { code: 'de-CH', politeness: 'more' },
          'de-DE': { code: 'de-DE', politeness: 'more' },
          'de-AT': { code: 'de-AT', politeness: 'more' },
          'gsw-u-sd-chzh': { code: 'gsw-u-sd-chzh' },
          'gsw-u-sd-chbe': { code: 'gsw-u-sd-chbe' },
          fr: { code: 'fr-CH', politeness: 'more' },
          'fr-FR': { code: 'fr-FR', politeness: 'more' },
          it: { code: 'it-CH', politeness: 'more' },
          bg: { code: 'bg', politeness: 'more' },
          cs: { code: 'cs', politeness: 'more' },
          da: { code: 'da', politeness: 'more' },
          el: { code: 'el', politeness: 'more' },
          es: { code: 'es', politeness: 'more' },
        },
      },
    },
  }),
});
