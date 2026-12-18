import { CmsPage, pageMetadata } from '@/lib/page';

export async function generateMetadata({ params, searchParams }) {
  const { locale } = await params;
  return pageMetadata('home', locale, await searchParams);
}

export default async function Home({ params, searchParams }) {
  const { locale } = await params;
  return <CmsPage slug="home" locale={locale} searchParams={await searchParams} />;
}
