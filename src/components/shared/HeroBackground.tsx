import Image from 'next/image';

type HeroBackgroundProps = {
  src: string;
  alt?: string;
};

// Full-bleed header image. Rendered with <Image> rather than a CSS background
// so the browser preloads it at high priority and picks a size that suits the
// screen (phones no longer download the 1920px version).
//
// Keeps the desktop parallax of `background-attachment: fixed`: on large
// screens the image is pinned to the viewport, and the parent's clip-path
// (`[clip-path:inset(0)]`) crops it to the header. The parent must also be
// `relative`, and this must be its first child so overlays paint above it.
export const HeroBackground = ({ src, alt = '' }: HeroBackgroundProps) => (
  <div className='absolute inset-0 lg:fixed' aria-hidden={alt ? undefined : true}>
    <Image
      src={src}
      alt={alt}
      fill
      preload
      fetchPriority='high'
      sizes='100vw'
      className='object-cover object-center'
    />
  </div>
);
