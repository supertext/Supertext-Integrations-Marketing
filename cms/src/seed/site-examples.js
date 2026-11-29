'use strict';

// "See it on this site": the site's own language versions as examples in the articles about
// Swiss Standard German and Swiss German (absolute links, so they aren't turned into the reader's language).

const U = 'https://integrations.supertext.com';
module.exports = {
  en: `**See it on this site:** these pages are themselves translated with Supertext. Compare the start page in [Swiss Standard German](${U}/de-ch), [German for Germany](${U}/de-de) with “ß”, [Zurich German](${U}/gsw-zh) and [Bernese German](${U}/gsw-be).`,
  de: `**So sieht das aus:** Diese Website ist selbst mit Supertext übersetzt. Vergleichen Sie die Startseite auf [Schweizer Hochdeutsch](${U}/de-ch), auf [Deutsch für Deutschland](${U}/de-de) mit «ß», auf [Zürichdeutsch](${U}/gsw-zh) und auf [Berndeutsch](${U}/gsw-be).`,
  fr: `**À voir sur ce site :** ces pages sont elles-mêmes traduites avec Supertext. Comparez la page d’accueil en [allemand standard suisse](${U}/de-ch), en [allemand d’Allemagne](${U}/de-de) avec le « ß », en [zurichois](${U}/gsw-zh) et en [bernois](${U}/gsw-be).`,
  it: `**Da vedere su questo sito:** anche queste pagine sono tradotte con Supertext. Confronti la pagina iniziale in [tedesco standard svizzero](${U}/de-ch), in [tedesco di Germania](${U}/de-de) con la «ß», in [zurighese](${U}/gsw-zh) e in [bernese](${U}/gsw-be).`,
  // Appended to the «Schweizer Hochdeutsch» box of the German-only articles.
  deBox: ` So sieht das aus: diese Website auf [Schweizer Hochdeutsch](${U}/de-ch), auf [Deutsch für Deutschland](${U}/de-de) mit «ß», auf [Zürichdeutsch](${U}/gsw-zh) und auf [Berndeutsch](${U}/gsw-be).`,
};
