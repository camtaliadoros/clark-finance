import { ArticleWrapper } from '@/components/shared/ArticleWrapper';
import { Button } from '@/components/shared/Button';
import { FeaturedArticlesSection } from '@/components/shared/FeaturedArticlesSection';
import { Section } from '@/components/shared/Section';
import { ArticleContentType, GraphItem, YoastHeadJson } from '@/util/models';
import {
  convertWysywyg,
  fetchFeaturedImage,
  replaceWpURL,
  decodeEntities,
} from '@/util/utilFunctions';
import { Metadata } from 'next';
import { wpGet } from '@/lib/wordpress';
import { notFound } from 'next/navigation';

type ArticleData = {
  date: string;
  acf: ArticleContentType;
};

type ArticleParams = {
  slug: string;
};

const fetchArticle = async (slug: string) => {
  return wpGet(`/article?slug=${encodeURIComponent(slug)}&_fields=acf.title,acf.headline,acf.article_body,acf.featured_image,date`);
};

const fetchArticleMetadata = async (slug: string) => {
  return wpGet(`/article?slug=${encodeURIComponent(slug)}&_fields=yoast_head_json`);
};

// Pre-render every published slug at build time; new ones render on first
// request and are then cached
export async function generateStaticParams() {
  try {
    const items = await wpGet<{ slug: string }[]>(`/article?per_page=100&_fields=slug`);
    return items.map(({ slug }) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<ArticleParams>;
}): Promise<Metadata> {
  const { slug } = await params;

  const res = await fetchArticleMetadata(slug);

  if (!res[0]) {
    notFound();
  }

  const metadata: YoastHeadJson = res[0].yoast_head_json;

  const title = metadata.title;
  const description = decodeEntities(
    metadata.schema['@graph'].find(
      (item: GraphItem) => item['@type'] === 'WebSite'
    )?.description,
  );
  const canonical = replaceWpURL(metadata.canonical);
  const robots = metadata.robots;
  const ogTitle = metadata.og_title;
  const ogUrl = replaceWpURL(metadata.og_url);
  const ogSiteName = metadata.og_site_name;
  const ogLocale = metadata.og_locale;
  const twitterCard = metadata.twitter_card;
  const logo = metadata.schema['@graph'].find(
    (item: GraphItem) => item['@type'] === 'Organization'
  )?.logo;
  const imagePreviewType = robots['max-image-preview'].replace(
    'max-image-preview:',
    ''
  ) as 'none' | 'standard' | 'large' | undefined;

  return {
    title,
    description,
    robots: {
      index: robots.index === 'index',
      follow: robots.follow === 'follow',
      'max-snippet': Number(robots['max-snippet'].replace('max-snippet:', '')),
      'max-image-preview': imagePreviewType,
      'max-video-preview': Number(
        robots['max-video-preview'].replace('max-video-preview:', '')
      ),
    },
    openGraph: {
      type: 'website',
      title: ogTitle,
      url: ogUrl,
      siteName: ogSiteName,
      locale: ogLocale,
      images: [
        {
          url:
            logo?.url ||
            'https://clarkfinance.wordifysites.com/wp-content/uploads/2024/10/Clark-Finance-Logo-High-Quality.png',
          width: logo?.width,
          height: logo?.height,
          alt: 'Clark Finance',
        },
      ],
    },
    twitter: {
      card: twitterCard,
      title: ogTitle,
      description,
      images:
        'https://clarkfinance.wordifysites.com/wp-content/uploads/2024/10/Clark-Finance-Logo-High-Quality.png',
    },
    alternates: {
      canonical,
    },
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<ArticleParams>;
}) {
  const { slug } = await params;

  const data = await fetchArticle(slug);

  if (!data[0]) {
    notFound();
  }

  const content: ArticleData = data[0];

  const image = content.acf.featured_image
    ? await fetchFeaturedImage(content.acf.featured_image)
    : null;

  const contentBody = convertWysywyg(content.acf.article_body);

  const date = new Date(content.date);
  const formatedDate = date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  if (!content) {
    return (
      <Section
        type='narrow'
        classes='flex flex-col space-y-16 h-full items-center justify-center bg-chequered-flipped bg-cover bg-top lg:bg-fixed'
      >
        <h2 className='text-ash'>This page does not exist</h2>
        <Button
          title='View other case studies'
          url='/case-studies'
          colour='mediumblue'
        />
      </Section>
    );
  }

  return (
    <>
      <ArticleWrapper
        title={content.acf.title}
        imageUrl={image?.source}
        pageLinkCard1='contactUs'
        pageLinkCard2='services'
      >
        <h5 className='font-normal text-mediumgrey text-base 2xl:text-xl'>
          {formatedDate}
        </h5>
        <h2 className='text-ash text-2xl 2xl:text-3xl font-semibold'>
          {content.acf.headline}
        </h2>
        <div
          dangerouslySetInnerHTML={{ __html: contentBody }}
          className='2xl:text-2xl dynamic-content'
        />
      </ArticleWrapper>
      <FeaturedArticlesSection bgColour='dark' />
    </>
  );
}
