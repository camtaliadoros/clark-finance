// Serves a WordPress media item through this site. The WordPress install is
// behind basic auth, so browsers can't load its uploads directly; previously
// images were inlined as base64, which bloated every page by hundreds of KB.
// The [filename] segment only carries the original extension, so next/image
// can tell SVGs apart and skip optimising them.

type RouteParams = {
  params: Promise<{ id: string; filename: string }>;
};

const notFound = () => new Response('Not found', { status: 404 });

export async function GET(_req: Request, { params }: RouteParams) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return notFound();

  const authorization = `Basic ${btoa(`${process.env.WP_CREDENTIALS}`)}`;

  const metaRes = await fetch(
    `${process.env.WP_ROUTE}/media/${id}?_fields=source_url`,
    {
      headers: { Authorization: authorization },
      next: { revalidate: 86400 },
    },
  );
  if (!metaRes.ok) return notFound();

  const { source_url: sourceUrl }: { source_url?: string } =
    await metaRes.json();
  if (!sourceUrl) return notFound();

  const imageRes = await fetch(sourceUrl, {
    headers: { Authorization: authorization },
    cache: 'no-store',
  });
  const contentType = imageRes.headers.get('content-type') ?? '';

  // Only images: the media library may hold documents that aren't meant to be public
  if (!imageRes.ok || !imageRes.body || !contentType.startsWith('image/')) {
    return notFound();
  }

  return new Response(imageRes.body, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=86400',
      // Netlify's CDN keeps it for a week and refreshes in the background
      'Netlify-CDN-Cache-Control':
        'public, durable, s-maxage=604800, stale-while-revalidate=86400',
      'X-Content-Type-Options': 'nosniff',
      // Stops script inside an uploaded SVG from running if opened directly
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
