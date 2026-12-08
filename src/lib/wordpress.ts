import { unstable_cache } from 'next/cache';

// Server-side access to the WordPress REST API.
//
// Pages used to fetch this site's own /api/* routes over HTTP, which meant
// they couldn't be rendered at build time (no server running) and so every
// page was force-dynamic. Calling WordPress directly lets pages be statically
// generated and cached by the CDN, refreshed every REVALIDATE_SECONDS or on
// demand via /api/revalidate.

export const REVALIDATE_SECONDS = 3600;
export const WP_CACHE_TAG = 'wordpress';

// The WordPress host's nginx caches REST responses for 5 minutes and ignores
// no-cache request headers, so a rebuild triggered right after a save would
// read the old content. When /api/revalidate expires the WordPress tag, this
// version changes too, so the rebuild requests new URLs that the host hasn't
// cached. Between saves the URLs stay the same, so the host's cache keeps
// shielding WordPress (bypassing it on every request overloads the server).
const getContentVersion = unstable_cache(
  async () => Date.now().toString(36),
  ['wordpress-content-version'],
  { tags: [WP_CACHE_TAG] },
);

const wpRequest = async (path: string) => {
  let url = `${process.env.WP_ROUTE}${path}`;
  // A fresh build already rebuilds everything; leave its URLs untouched
  if (process.env.NEXT_PHASE !== 'phase-production-build') {
    const separator = path.includes('?') ? '&' : '?';
    url += `${separator}_v=${await getContentVersion()}`;
  }
  const res = await fetch(url, {
    headers: {
      Authorization: `Basic ${btoa(`${process.env.WP_CREDENTIALS}`)}`,
    },
    next: { revalidate: REVALIDATE_SECONDS, tags: [WP_CACHE_TAG] },
  });
  if (!res.ok) {
    throw new Error(`WordPress request failed (${res.status}): ${path}`);
  }
  return res;
};

export const wpGet = async <T = any>(path: string): Promise<T> => {
  const res = await wpRequest(path);
  return res.json();
};

// For paginated collections; matches what the old /api routes returned
export const wpGetPaged = async <T = any>(path: string) => {
  const res = await wpRequest(path);
  const pageData: T = await res.json();
  const totalPages = Number(res.headers.get('X-WP-TotalPages') ?? 0);
  return { pageData, totalPages };
};
