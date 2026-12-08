import { REVALIDATE_SECONDS, wpGet } from '@/lib/wordpress';

// Called from the browser by the menu drawer; cached like the pages
export const revalidate = 3600;

export async function GET() {
  const data = await wpGet(
    `/pages?per_page=30&_fields=slug,id,acf.menu_location,acf.menu_position,acf.service_card.homepage_order,acf.page_title,parent`,
  );
  return Response.json(data, {
    headers: {
      'Cache-Control': `public, max-age=0, s-maxage=${REVALIDATE_SECONDS}, stale-while-revalidate=86400`,
    },
  });
}
