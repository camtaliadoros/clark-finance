// The home/services banner photo, as a real <img> rather than a CSS background
// so the browser finds it straight from the HTML. Phones get a centre crop
// (that's all they show of the wide image); desktop keeps the fixed parallax.
// The parent needs `relative [clip-path:inset(0)]`, like HeroBackground.
export const BannerImage = ({ position }: { position: string }) => (
  <div className='absolute inset-0 lg:fixed' aria-hidden>
    <picture>
      <source
        media='(max-width: 767px)'
        srcSet='/images/home-hero/home-mobile-900.webp'
      />
      <source
        srcSet='/images/home-hero/home-1080.webp 1080w, /images/home-hero/home-1440.webp 1440w, /images/home-banner-raw.webp 1800w'
        sizes='100vw'
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static files */}
      <img
        src='/images/home-banner-raw.webp'
        alt=''
        fetchPriority='high'
        decoding='async'
        className={`absolute inset-0 h-full w-full object-cover ${position}`}
      />
    </picture>
    <div className='absolute inset-0 bg-banner-overlay' />
  </div>
);
