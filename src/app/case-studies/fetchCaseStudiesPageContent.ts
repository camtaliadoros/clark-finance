import { wpGet } from '@/lib/wordpress';
import { notFound } from 'next/navigation';

// While the Case Studies page is unpublished in WordPress, the API returns an
// error instead of content. Treat that as the section being switched off and
// show the 404 page for /case-studies and every case study.
export async function fetchCaseStudiesPageContent() {
  let data;
  try {
    data = await wpGet(
      `/pages/203?_fields=acf.page_title,acf.subheading,yoast_head_json`,
    );
  } catch {
    notFound();
  }
  if (!data?.acf || !data.yoast_head_json) {
    notFound();
  }
  return data;
}
