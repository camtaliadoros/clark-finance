import { CaseStudiesSection } from '@/components/home/CaseStudiesSection';
import { ArticleWrapper } from '@/components/shared/ArticleWrapper';
import { Button } from '@/components/shared/Button';
import { Section } from '@/components/shared/Section';
import {
  CaseStudyContent,
  GraphItem,
  MetadataProps,
  YoastHeadJson,
} from '@/util/models';
import {
  convertWysywyg,
  fetchFeaturedImage,
  replaceWpURL,
  decodeEntities,
} from '@/util/utilFunctions';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { fetchCaseStudiesPageContent } from '../fetchCaseStudiesPageContent';
import { wpGet } from '@/lib/wordpress';

type CaseStudyParams = {
  slug: string;
};

const fetchCaseStudy = async (slug: string) => {
  return wpGet(`/case-study?slug=${encodeURIComponent(slug)}&_fields=acf.case_study_title,acf.loan_value,acf.location,acf.the_requirement,acf.the_interesting_stuff,acf.how_we_helped,acf.featured_image`);
};

const fetchCaseStudyMetadata = async (slug: string) => {
  return wpGet(`/case-study?slug=${encodeURIComponent(slug)}&_fields=yoast_head_json`);
};

export async function generateMetadata({
  params,
}: MetadataProps): Promise<Metadata> {
  const { slug } = await params;

  await fetchCaseStudiesPageContent();
  const res = await fetchCaseStudyMetadata(slug);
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
    title: title,
    description: description,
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
      description: description,
      images:
        'https://clarkfinance.wordifysites.com/wp-content/uploads/2024/10/Clark-Finance-Logo-High-Quality.png',
    },
    alternates: {
      canonical: canonical,
    },
  };
}

// Pre-render every published slug at build time; new ones render on first
// request and are then cached
export async function generateStaticParams() {
  try {
    const items = await wpGet<{ slug: string }[]>(`/case-study?per_page=100&_fields=slug`);
    return items.map(({ slug }) => ({ slug }));
  } catch {
    return [];
  }
}

export default async function CaseStudyDetailPage({
  params,
}: {
  params: Promise<CaseStudyParams>;
}) {
  const { slug } = await params;
  await fetchCaseStudiesPageContent();
  const data = await fetchCaseStudy(slug);
  if (!data[0]) {
    notFound();
  }

  const content: CaseStudyContent = data[0].acf;
  const image = await fetchFeaturedImage(content.featured_image);

  const theRequirementContent = convertWysywyg(content.the_requirement);
  const theInterestingStuffContent = convertWysywyg(
    content.the_interesting_stuff
  );
  const howWeHelpedContent = convertWysywyg(content.how_we_helped);

  if (!content) {
    return (
      <Section
        type='narrow'
        classes='flex flex-col space-y-16 h-full items-center justify-center bg-chequered-flipped bg-cover bg-top lg:bg-fixed'
      >
        <h2 className='text-ash'>This page does not exist</h2>
        <Button
          title='View other case studies'
          url={'/case-studies'}
          colour='mediumblue'
        />
      </Section>
    );
  }

  return (
    <>
      <ArticleWrapper
        imageUrl={image.source}
        title={content.case_study_title}
        pageLinkCard1='services'
        pageLinkCard2='contactUs'
      >
        <div className='space-y-6'>
          <h2 className='text-ash font-semibold text-xl 2xl:text-3xl'>
            Loan Value: {content.loan_value}
          </h2>
          <h2 className='text-ash font-semibold text-xl 2xl:text-3xl'>
            Location: {content.location}
          </h2>
        </div>
        <div className='space-y-4'>
          <h3 className='text-xl font-semibold 2xl:text-3xl'>
            The Requirement
          </h3>
          <div
            dangerouslySetInnerHTML={{ __html: theRequirementContent }}
            className='2xl:text-2xl'
          />
        </div>
        <div className='space-y-4'>
          <h3 className='text-xl  2xl:text-3xl font-semibold'>
            The Interesting Stuff
          </h3>
          <div
            dangerouslySetInnerHTML={{ __html: theInterestingStuffContent }}
            className='2xl:text-2xl'
          />
        </div>
        <div className='space-y-4'>
          <h3 className='text-xl font-semibold 2xl:text-3xl'>How We Helped</h3>
          <div
            dangerouslySetInnerHTML={{ __html: howWeHelpedContent }}
            className='2xl:text-2xl'
          />
        </div>
      </ArticleWrapper>
      <CaseStudiesSection bgColour='dark' />
    </>
  );
}
