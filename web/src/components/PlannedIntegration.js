import { Fragment } from 'react';
import Link from 'next/link';
import DetailHero from './DetailHero';
import Facts from './Facts';
import IntegrationCard from './IntegrationCard';
import Markdown from './Markdown';
import Split from './Split';
import { JsonLd, SITE_URL, translatedBy } from '@/lib/seo';
import { format } from '@/lib/i18n';
import { plainText } from '@/lib/page';

/**
 * The page of a system without a Supertext plugin yet (status roadmap or request): what it is,
 * what a plugin would do, how to translate its content today, and the request button.
 */
export default function PlannedIntegration({ item, locale, t, all, requests = 0 }) {
  const roadmap = item.stage === 'roadmap';
  const system = { system: item.system };
  const requestHref = `/${locale}/support?kind=request&platform=${item.slug}`;
  const pageUrl = `${SITE_URL}/${locale}/integrations/${item.slug}`;
  const sameCategory = all.filter((i) => i.category === item.category && i.slug !== item.slug);
  const available = sameCategory.filter((i) => !i.stage || i.stage === 'live' || i.stage === 'in_development').slice(0, 6);
  const others = sameCategory.filter((i) => i.stage === 'roadmap' || i.stage === 'request');
  const until = ['plannedUntilFiles', 'plannedUntilSdk', 'plannedUntilMcp', 'plannedUntilTeam'];
  // "How to translate it today" (CMS): a lead paragraph, numbered steps and a tip.
  const today = item.translateToday || '';
  const lead = today.split(/\n\s*\n/)[0];
  const steps = today.split('\n').filter((line) => /^\d+\.\s/.test(line)).map((line) => plainText(line.replace(/^\d+\.\s+/, '')));
  // "How can I translate it today?" is only asked when the page has no "How to translate … today" section,
  // which would say the same thing.
  const faq = [
    [format(t, 'plannedFaqExists', system), roadmap ? t.plannedFaqExistsRoadmap : t.plannedFaqExistsRequest],
    ...(today ? [] : [[format(t, 'plannedFaqToday', system), format(t, 'plannedFaqTodayAnswer', system)]]),
  ];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'FAQPage',
        ...translatedBy(locale),
        mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: plainText(a) } })),
      },
      ...(steps.length
        ? [
            {
              '@type': 'HowTo',
              ...translatedBy(locale),
              name: format(t, 'plannedUntilTitle', system),
              description: plainText(lead),
              step: steps.map((text, i) => ({ '@type': 'HowToStep', position: i + 1, text })),
            },
          ]
        : []),
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Supertext', item: `${SITE_URL}/${locale}` },
          { '@type': 'ListItem', position: 2, name: t.allIntegrations, item: `${SITE_URL}/${locale}/integrations` },
          { '@type': 'ListItem', position: 3, name: item.system, item: pageUrl },
        ],
      },
    ],
  };
  const count = requests === 1 ? t.requestCountOne : format(t, 'requestCountMany', { n: requests });

  return (
    <>
      <JsonLd data={jsonLd} />
      <DetailHero
        back={{ href: `/${locale}/integrations`, label: t.allIntegrations }}
        item={item}
        // What the page is (a plugin to come, or how to translate today), not a plugin that seems to exist.
        title={format(t, roadmap ? 'plannedMetaTitleRoadmap' : 'plannedMetaTitleRequest', system)}
        text={format(t, roadmap ? 'plannedLeadRoadmap' : 'plannedLeadRequest', system)}
      >
        <Link href={requestHref} className="btn btn-primary">{t.sendRequest}</Link>
        <Link href={`/${locale}/roadmap`} className="btn btn-secondary">{t.roadmapLink}</Link>
      </DetailHero>
      <Facts
        items={[
          [t.status, (
            <Fragment key="s">
              <Link href={`/${locale}/roadmap#${item.slug}`}>{roadmap ? t.stage_roadmap : t.stage_request}</Link>
              {requests > 0 && format(t, 'plannedCountText', { count })}
            </Fragment>
          )],
          [t.categoryLabel, t[`category_${item.category}`]],
        ]}
      />

      {(item.aboutSystem || item.summary) && (
        <Split title={format(t, 'aboutSystem', system)} text={item.aboutSystem && item.summary}>
          <Markdown locale={locale}>{item.aboutSystem || item.summary}</Markdown>
        </Split>
      )}
      <Split title={format(t, 'plannedUntilTitle', system)}>
        {today && <Markdown locale={locale}>{today}</Markdown>}
        {today && <h3 className="list-title">{t.plannedMoreWays}</h3>}
        <Markdown locale={locale}>{until.map((key) => `- ${t[key]}`).join('\n')}</Markdown>
      </Split>
      <Split title={t.plannedWhatTitle}>
        <ul className="rows">
          {['plannedWhat1', 'plannedWhat2', 'plannedWhat3', 'plannedWhat4'].map((key) => <li key={key} className="single">{format(t, key, system)}</li>)}
        </ul>
      </Split>
      <Split title={t.faqHeading}>
        <div className="faq">
          {faq.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p className="prose">{answer}</p>
            </details>
          ))}
        </div>
      </Split>

      {available.length > 0 && (
        <section className="section">
          <h2>{t.plannedAvailable}</h2>
          <div className="card-grid three">
            {available.map((i) => <IntegrationCard key={i.slug} item={i} locale={locale} t={t} />)}
          </div>
        </section>
      )}
      {others.length > 0 && (
        <Split title={t.plannedAlso}>
          <ul className="link-list">
            {others.map((i) => <li key={i.slug}><Link href={`/${locale}/integrations/${i.slug}`}>{i.system}</Link></li>)}
          </ul>
        </Split>
      )}
    </>
  );
}
