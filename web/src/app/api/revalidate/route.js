import { revalidateTag } from 'next/cache';

/** Called by the CMS (cms/src/revalidate.js) after every change: drop the cached content right away. */
export async function POST(request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 });
  }
  // expire: 0: the next request fetches fresh content (the 'max' profile would serve the old copy once more).
  revalidateTag('strapi', { expire: 0 });
  return Response.json({ revalidated: true });
}
