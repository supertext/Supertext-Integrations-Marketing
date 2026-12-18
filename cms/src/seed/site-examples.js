'use strict';

// "See it on this site": the site's own language versions as examples in the articles about
// Swiss Standard German and Swiss German (absolute links, so they aren't turned into the reader's language).

const U = 'https://integrations.supertext.com';
// Until December 2026 the site also had Zurich and Bernese German (/gsw-zh, /gsw-be); since then it
// has the languages of www.supertext.com, so the examples compare German (Switzerland) and German (Germany).
const CURRENT = {
  en: `**See it on this site:** these pages are themselves translated with Supertext. Compare the start page in [German (Switzerland)](${U}/de-CH) with [German (Germany)](${U}/de-DE), where it has “ß”.`,
  de: `**So sieht das aus:** Diese Website ist selbst mit Supertext übersetzt. Vergleichen Sie die Startseite auf [Deutsch (Schweiz)](${U}/de-CH) mit der auf [Deutsch (Deutschland)](${U}/de-DE), wo sie «ß» hat.`,
  fr: `**À voir sur ce site :** ces pages sont elles-mêmes traduites avec Supertext. Comparez la page d’accueil en [allemand (Suisse)](${U}/de-CH) avec celle en [allemand (Allemagne)](${U}/de-DE), qui a le « ß ».`,
  it: `**Da vedere su questo sito:** anche queste pagine sono tradotte con Supertext. Confronti la pagina iniziale in [tedesco (Svizzera)](${U}/de-CH) con quella in [tedesco (Germania)](${U}/de-DE), che ha la «ß».`,
  // Appended to the «Schweizer Hochdeutsch» box of the German-only articles.
  deBox: ` So sieht das aus: diese Website auf [Deutsch (Schweiz)](${U}/de-CH) und auf [Deutsch (Deutschland)](${U}/de-DE) mit «ß».`,
};
// The examples as first written (November 2026), replaced in the articles by content-updates.js.
const NOVEMBER = {
  en: `**See it on this site:** these pages are themselves translated with Supertext. Compare the start page in [Swiss Standard German](${U}/de-ch), [German for Germany](${U}/de-de) with “ß”, [Zurich German](${U}/gsw-zh) and [Bernese German](${U}/gsw-be).`,
  de: `**So sieht das aus:** Diese Website ist selbst mit Supertext übersetzt. Vergleichen Sie die Startseite auf [Schweizer Hochdeutsch](${U}/de-ch), auf [Deutsch für Deutschland](${U}/de-de) mit «ß», auf [Zürichdeutsch](${U}/gsw-zh) und auf [Berndeutsch](${U}/gsw-be).`,
  fr: `**À voir sur ce site :** ces pages sont elles-mêmes traduites avec Supertext. Comparez la page d’accueil en [allemand standard suisse](${U}/de-ch), en [allemand d’Allemagne](${U}/de-de) avec le « ß », en [zurichois](${U}/gsw-zh) et en [bernois](${U}/gsw-be).`,
  it: `**Da vedere su questo sito:** anche queste pagine sono tradotte con Supertext. Confronti la pagina iniziale in [tedesco standard svizzero](${U}/de-ch), in [tedesco di Germania](${U}/de-de) con la «ß», in [zurighese](${U}/gsw-zh) e in [bernese](${U}/gsw-be).`,
  deBox: ` So sieht das aus: diese Website auf [Schweizer Hochdeutsch](${U}/de-ch), auf [Deutsch für Deutschland](${U}/de-de) mit «ß», auf [Zürichdeutsch](${U}/gsw-zh) und auf [Berndeutsch](${U}/gsw-be).`,
};
module.exports = { ...CURRENT, NOVEMBER };
