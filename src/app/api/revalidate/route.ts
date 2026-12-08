import { revalidateTag } from 'next/cache';
import { WP_CACHE_TAG } from '@/lib/wordpress';

// Lets WordPress push changes live immediately instead of waiting up to an
// hour: point a "post saved" webhook at
//   POST /api/revalidate?secret=<REVALIDATE_SECRET>
export async function POST(req: Request) {
  const secret = new URL(req.url).searchParams.get('secret');
  if (!process.env.REVALIDATE_SECRET || secret !== process.env.REVALIDATE_SECRET) {
    return Response.json({ revalidated: false }, { status: 401 });
  }

  // Expire immediately: 'max' would serve stale data on the next render, so
  // the page would be rebuilt with the old content
  revalidateTag(WP_CACHE_TAG, { expire: 0 });
  return Response.json({ revalidated: true });
}
