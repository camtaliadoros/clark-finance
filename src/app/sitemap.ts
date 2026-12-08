import type { MetadataRoute } from 'next';
import { wpGet } from '@/lib/wordpress';

// Must be a literal; matches REVALIDATE_SECONDS. The revalidate webhook refreshes it sooner.
export const revalidate = 3600;

const siteUrl = (process.env.NEXT_PUBLIC_HOST_URL ?? 'https://clarkfinance.co.uk').replace(/\/$/, '');

const STATIC_ROUTES = [
  '',
  '/about-us',
  '/services',
  '/news',
  '/contact-us',
  '/credit-search',
  '/decision-in-principle',
  '/privacy-policy',
  '/terms-and-conditions',
];

type WpItem = { slug: string; modified_gmt: string };

// A WordPress hiccup drops that section from the sitemap rather than failing it.
const wpEntries = async (path: string, prefix: string): Promise<MetadataRoute.Sitemap> => {
  try {
    const items = await wpGet<WpItem[]>(`${path}${path.includes('?') ? '&' : '?'}per_page=100&_fields=slug,modified_gmt`);
    return items.map(({ slug, modified_gmt }) => ({
      url: `${siteUrl}${prefix}/${slug}`,
      lastModified: new Date(`${modified_gmt}Z`),
    }));
  } catch {
    return [];
  }
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Case studies are left out: that section is unpublished in WordPress and returns 404.
  const [services, news] = await Promise.all([
    wpEntries('/pages?parent=249', '/services'),
    wpEntries('/article', '/news'),
  ]);

  return [
    ...STATIC_ROUTES.map((route) => ({ url: `${siteUrl}${route}` })),
    ...services,
    ...news,
  ];
}
