// Requests every prerendered page and every resized size of its preloaded
// WordPress images, so the first real visitor after a deploy doesn't wait for
// Netlify to resize them (each deploy starts the image cache empty).

// Browsers send different Accept headers and Netlify caches per format, so
// warm both families (Chromium/Firefox, Safari).
const ACCEPT_HEADERS = [
  'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
  'image/webp,image/avif,image/jxl,image/heic,image/heic-sequence,video/*;q=0.8,image/png,image/svg+xml,image/*;q=0.8,*/*;q=0.5',
];
const CONCURRENCY = 8;

const decode = (s) => s.replaceAll('&amp;', '&');

const runPool = async (items, worker) => {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (queue.length) await worker(queue.shift());
    }),
  );
};

const timed = async (url, headers) => {
  const start = Date.now();
  try {
    const res = await fetch(url, { headers });
    const body = await res.text();
    return { ok: res.ok, status: res.status, ms: Date.now() - start, body };
  } catch (error) {
    return { ok: false, status: String(error), ms: Date.now() - start };
  }
};

// Image URLs from <link rel="preload" as="image" imageSrcSet="..."> that point
// at WordPress media (the heroes); skips the logo and other static images.
export const preloadedWpImages = (html) => {
  const urls = new Set();
  for (const [, srcset] of html.matchAll(/<link[^>]+as="image"[^>]+imageSrcSet="([^"]+)"/g)) {
    for (const candidate of decode(srcset).split(',')) {
      const url = candidate.trim().split(/\s+/)[0];
      if (url.includes('wp-image')) urls.add(url);
    }
  }
  return [...urls];
};

export const warmSite = async (baseUrl, routes, log = console.log) => {
  const images = new Set();
  let pageFailures = 0;

  await runPool(routes, async (route) => {
    const res = await timed(`${baseUrl}${route}`);
    if (!res.ok) {
      pageFailures++;
      log(`page ${route} -> ${res.status}`);
      return;
    }
    preloadedWpImages(res.body).forEach((url) => images.add(url));
  });

  const jobs = [...images].flatMap((url) => ACCEPT_HEADERS.map((accept) => ({ url, accept })));
  const times = [];
  let imageFailures = 0;
  await runPool(jobs, async ({ url, accept }) => {
    const res = await timed(`${baseUrl}${url}`, { Accept: accept });
    if (res.ok) times.push(res.ms);
    else {
      imageFailures++;
      log(`image ${url} -> ${res.status}`);
    }
  });

  const slowest = times.length ? Math.max(...times) : 0;
  const summary = `Warmed ${routes.length - pageFailures}/${routes.length} pages and ${times.length}/${jobs.length} image variants (slowest ${slowest}ms).`;
  log(summary);
  return { pageFailures, imageFailures, summary };
};
