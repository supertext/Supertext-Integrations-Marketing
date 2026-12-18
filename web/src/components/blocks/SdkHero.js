import Code from '../Code';
import CmsLink from '../CmsLink';
import CopyButton from '../CopyButton';
import Markdown from '../Markdown';
import Split from '../Split';
import Tabs from '../Tabs';
import { SDK_SAMPLES } from '@/lib/sdk-samples';
import { format } from '@/lib/i18n';
import { neoKeyUrl, neoSignupUrl } from '@/lib/supertextMenu';

const cardFor = (cards, name) => cards?.find((card) => String(card.title).startsWith(name));

/** Whether a CMS block "feature cards" is the list of the SDKs: a card per language, with its install line. */
export const isSdkList = (block) =>
  block?.__component === 'blocks.feature-cards' && SDK_SAMPLES.every(({ name }) => /`[^`]+`/.test(cardFor(block.cards, name)?.text || ''));

/**
 * The opening of the SDK page: the CMS's hero next to a window with the first call in each language and
 * its install line (from the CMS cards of the SDKs), and the three steps to the first translation.
 */
export default function SdkHero({ hero, block, locale, t }) {
  const github = [hero.primaryCta, hero.secondaryCta].map((cta) => /^https:\/\/github\.com\/[^/]+\/[^/]+/.exec(cta?.url || '')?.[0]).find(Boolean);
  return (
    <>
      <section className="dark-panel sdk-hero">
        <div className="sdk-hero-text">
          <h1>{hero.title}</h1>
          {hero.subtitle && <p className="lede">{hero.subtitle}</p>}
          <div className="btn-row">
            <CmsLink link={hero.primaryCta} locale={locale} />
            <CmsLink link={hero.secondaryCta} locale={locale} />
          </div>
        </div>
        <div className="code-window">
          <Tabs label={t.sdkLanguage} names={SDK_SAMPLES.map((s) => s.name)}>
            {SDK_SAMPLES.map(({ name, language, registry, code }) => {
              const text = cardFor(block.cards, name).text;
              const install = /`([^`]+)`/.exec(text)[1].replace(/ \(Maven\)$/, '');
              const unpublished = registry && github && !/^`[^`]+` \(\[/.test(text);
              return (
                <div key={name}>
                  {/* Scrolls sideways: reachable with the keyboard */}
                  <pre tabIndex={0}><Code code={code} language={language} /></pre>
                  <div className="install">
                    <code>{install}</code>
                    {unpublished && <small>{format(t, 'sdkNotPublished', { registry })} <a href={`${github}/releases`} target="_blank" rel="noopener">{t.sdkGetRelease}</a></small>}
                    <CopyButton className="install-copy" text={install} label={format(t, 'sdkCopyInstall', { language: name })} done={t.copied} />
                  </div>
                </div>
              );
            })}
          </Tabs>
        </div>
      </section>
      <Split id="start" title={t.sdkStepsTitle}>
        <ol className="numbered">
          {[['sdkStep1', 'sdkStep1Text'], ['sdkStep2', 'sdkStep2Text'], ['sdkStep3', 'sdkStep3Text']].map(([name, text]) => (
            <li key={name}><b>{t[name]}</b><Markdown locale={locale} className="row-text">{format(t, text, { account: neoSignupUrl(locale), apiKey: neoKeyUrl(locale) })}</Markdown></li>
          ))}
        </ol>
      </Split>
    </>
  );
}
