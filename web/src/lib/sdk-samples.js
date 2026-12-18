// The same first call in every SDK, shown at the top of the SDK page. They belong to the CMS cards
// of the same name, whose texts have the install line. `registry` is named while the package isn't
// published there: as soon as the card links the package, the note goes away.
export const SDK_SAMPLES = [
  {
    name: 'TypeScript',
    language: 'ts',
    registry: 'npm',
    code: `import { SupertextClient } from 'supertext-sdk/v1'

const client = new SupertextClient(process.env.SUPERTEXT_API_KEY ?? '')

const german = await client.translateTexts(
  {
    title: 'Hello & welcome',
    body: {
      text: '<p>Our <b>new</b> shop opens on Monday.</p>',
      html: true,
    },
  },
  'de-CH',
  { sourceLang: 'en' },
)

german.title // 'Hallo und willkommen'`,
  },
  {
    name: 'PHP',
    language: 'php',
    code: `use Supertext\\Sdk\\V1\\Client;
use Supertext\\Sdk\\V1\\Segment;

$client = new Client(getenv('SUPERTEXT_API_KEY'));

$german = $client->translateTexts([
    'title' => 'Hello & welcome',
    'body'  => Segment::html(
        '<p>Our <b>new</b> shop opens on Monday.</p>'
    ),
], targetLang: 'de-CH', sourceLang: 'en');

$german['title']; // 'Hallo und willkommen'`,
  },
  {
    name: 'Python',
    language: 'python',
    code: `import os
from supertext.v1 import Segment, SupertextClient

client = SupertextClient(os.environ["SUPERTEXT_API_KEY"])

texts = {
    "title": "Hello & welcome",
    "body": Segment("<p>Our <b>new</b> shop opens on Monday.</p>", html=True),
}

german = client.translate_texts(
    texts,
    target_lang="de-CH",
    source_lang="en",
)

german["title"]  # "Hallo und willkommen"`,
  },
  {
    name: '.NET',
    language: 'csharp',
    code: `using Supertext.Sdk.V1;

var client = new SupertextClient(
    Environment.GetEnvironmentVariable("SUPERTEXT_API_KEY"));

var german = await client.TranslateTextsAsync(
    new Dictionary<string, Segment>
    {
        ["title"] = "Hello & welcome",
        ["body"] = new Segment(
            "<p>Our <b>new</b> shop opens on Monday.</p>",
            Html: true),
    },
    targetLang: "de-CH", sourceLang: "en");

german["title"]; // "Hallo und willkommen"`,
  },
  {
    name: 'Java',
    language: 'java',
    registry: 'Maven Central',
    code: `import com.supertext.sdk.v1.*;

SupertextClient client = SupertextClient
        .builder(System.getenv("SUPERTEXT_API_KEY"))
        .build();

Map<String, Segment> texts = new LinkedHashMap<>();
texts.put("title", Segment.text("Hello & welcome"));
texts.put("body", Segment.html(
        "<p>Our <b>new</b> shop opens on Monday.</p>"));

Map<String, String> german = client.translateTexts(
        texts, "de-CH", "en");

german.get("title"); // "Hallo und willkommen"`,
  },
  {
    name: 'Kotlin',
    language: 'kotlin',
    registry: 'Maven Central',
    code: `import com.supertext.sdk.v1.*

val client = SupertextClient(System.getenv("SUPERTEXT_API_KEY"))

val german = client.translateTexts(
    mapOf(
        "title" to Segment.text("Hello & welcome"),
        "body" to Segment.html(
            "<p>Our <b>new</b> shop opens on Monday.</p>",
        ),
    ),
    targetLang = "de-CH",
    sourceLang = "en",
)

german["title"] // "Hallo und willkommen"`,
  },
];
