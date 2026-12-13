import Image from 'next/image';
import { preload } from 'react-dom';
import bakedHeroes from '@/generated/hero-images.json';

type HeroBackgroundProps = {
  src: string;
  alt?: string;
};

// Widths baked into public/heroes/ at build time, by WordPress media ID
// (see scripts/bake-hero-images.mjs)
const baked: Record<string, number[]> = bakedHeroes;

const SIZES = '100vw';
const wrapperClasses = 'absolute inset-0 lg:fixed';
const imageClasses = 'object-cover object-center';

// Full-bleed header image, preloaded at high priority with a size that suits
// the screen.
//
// Baked images are plain static files served from Netlify's edge, so they load
// fast on the first visit. An image added in WordPress since the last deploy
// isn't baked yet and goes through next/image and the proxy instead.
//
// Keeps the desktop parallax of `background-attachment: fixed`: on large
// screens the image is pinned to the viewport, and the parent's clip-path
// (`[clip-path:inset(0)]`) crops it to the header. The parent must also be
// `relative`, and this must be its first child so overlays paint above it.
export const HeroBackground = ({ src, alt = '' }: HeroBackgroundProps) => {
  const mediaId = src.match(/\/api\/wp-image\/(\d+)\//)?.[1];
  const widths = mediaId ? baked[mediaId] : undefined;

  if (!mediaId || !widths?.length) {
    return (
      <div className={wrapperClasses} aria-hidden={alt ? undefined : true}>
        <Image
          src={src}
          alt={alt}
          fill
          preload
          fetchPriority='high'
          sizes={SIZES}
          className={imageClasses}
        />
      </div>
    );
  }

  const url = (width: number) => `/heroes/${mediaId}-${width}.webp`;
  const srcSet = widths.map((w) => `${url(w)} ${w}w`).join(', ');
  const fallback = url(widths.find((w) => w >= 1080) ?? widths[widths.length - 1]);

  preload(fallback, {
    as: 'image',
    imageSrcSet: srcSet,
    imageSizes: SIZES,
    fetchPriority: 'high',
  });

  return (
    <div className={wrapperClasses} aria-hidden={alt ? undefined : true}>
      {/* eslint-disable-next-line @next/next/no-img-element -- already resized at build time */}
      <img
        src={fallback}
        srcSet={srcSet}
        sizes={SIZES}
        alt={alt}
        fetchPriority='high'
        decoding='async'
        className={`absolute inset-0 h-full w-full ${imageClasses}`}
      />
    </div>
  );
};
