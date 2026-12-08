import { getImageProps } from 'next/image';
import { ImageType } from './models';

export const convertWysywyg = (rawContent: string) => {
  // const convertedContent = rawContent.replace(/(?:\r\n|\r|\n)/g, '<br />');

  const covertedLinks = rawContent.replace(
    'https://clarkfinance.wordifysites.com',
    '',
  );

  return covertedLinks;
};

export const fetchFeaturedImage = async (imageId: number) => {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_HOST_URL}/api/fetchImage?id=${imageId}`,
    {
      next: {
        revalidate: 86400,
      },
    },
  );
  if (!res.ok) {
    throw new Error('Failed to fetch data');
  }

  const imageData: ImageType = await res.json();

  // Served via /api/wp-image (WordPress is behind basic auth). Keeping the
  // original filename preserves the extension for next/image.
  const filename = imageData.source_url.split('/').pop() || 'image';

  const image = {
    altText: imageData.alt_text,
    source: `/api/wp-image/${imageId}/${encodeURIComponent(filename)}`,
  };

  return image;
};

// Optimised (resized, WebP/AVIF) URL for images used as CSS backgrounds,
// which can't go through <Image>
export const optimisedImageUrl = (src: string, width: number) => {
  if (src.endsWith('.svg')) return src;
  const { props } = getImageProps({
    src,
    alt: '',
    width,
    height: width,
    quality: 75,
  });
  // props.src is the 2x candidate; use the 1x one so `width` is the real size
  return props.srcSet?.split(' ')[0] ?? props.src;
};

export const fetchMenuItems = async () => {
  const res = await fetch('/api/fetchPages');
  if (!res.ok) {
    throw new Error('Failed to fetch data');
  }
  return res.json();
};

export const sanitiseURL = (url: string) => {
  return url.replace('https://clarkfinance.wordifysites.com', '');
};

export const replaceWpURL = (url: string) => {
  return url.replace(
    'https://clarkfinance.wordifysites.com',
    `${process.env.NEXT_PUBLIC_HOST_URL}`,
  );
};

// Yoast returns HTML-encoded strings, which Next.js would encode again in meta tags
export const decodeEntities = (text?: string) => {
  return text
    ?.replace(/&#0?39;|&#8217;|&rsquo;/g, "'")
    .replace(/&quot;|&#8220;|&#8221;/g, '"')
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
};
