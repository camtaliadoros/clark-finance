import { ArticleContentType, CaseStudyFeatureTypes } from '@/util/models';
import { ArticleFeatureCard } from '../insights/ArticleFeatureCard';
import { CaseStudyFeature } from './CaseStudyFeature';
import { FeaturedCardsWrapper } from './FeaturedCardsWrapper';
import { Pagination } from './Pagination';
import { wpGetPaged } from '@/lib/wordpress';

type ArticleListingProp = {
  currentPage: number;
  type: 'news' | 'case studies';
};

export type ArticleDataType = {
  date: string;
  slug: string;
  acf: ArticleContentType;
};

export const fetchArticlesByPage = async (pageNumber: number) => {
  return wpGetPaged(`/article?page=${pageNumber}&per_page=6&_fields=acf.title,acf.headline,acf.featured_image,date,slug`);
};

export async function fetchCaseStudiesByPage(
  pageNumber: number,
  items: number
) {
  return wpGetPaged(`/case-study?page=${pageNumber}&per_page=${items}&_fields=acf.case_study_title,acf.case_study_excerpt,acf.loan_value,acf.location,acf.featured_image,slug,link`);
}

export const ArticleListing = async ({
  currentPage,
  type,
}: ArticleListingProp) => {
  let articles;

  if (type === 'case studies') {
    const res = await fetchCaseStudiesByPage(currentPage, 6);
    articles = res.pageData;

    const numberOfPages: number = res.totalPages;

    return (
      <>
        <FeaturedCardsWrapper>
          {articles.map((content: CaseStudyFeatureTypes) => (
            <CaseStudyFeature
              key={content.slug}
              slug={content.slug}
              content={content.acf}
              colourScheme='dark'
            />
          ))}
        </FeaturedCardsWrapper>
        <Pagination totalPages={numberOfPages} />
      </>
    );
  } else if (type === 'news') {
    const res = await fetchArticlesByPage(currentPage);

    const numberOfPages: number = res.totalPages;

    articles = res.pageData;

    return (
      <>
        <FeaturedCardsWrapper>
          {articles.map((content: ArticleDataType) => (
            <ArticleFeatureCard
              articleData={content}
              key={content.slug}
              colourScheme='dark'
            />
          ))}
        </FeaturedCardsWrapper>
        <Pagination totalPages={numberOfPages} />
      </>
    );
  }
};
