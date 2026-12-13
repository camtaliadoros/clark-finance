import Script from 'next/script';

// Loads Google Analytics once the page has finished loading (lazyOnload), so
// the ~185KB gtag.js doesn't compete with the hero image and fonts on mobile.
// Page views are still recorded: gtag sends the initial one when it loads, and
// the History API listener in GA4 enhanced measurement picks up navigations.
export const Analytics = ({ gaId }: { gaId: string }) => (
  <>
    <Script id='ga-init' strategy='lazyOnload'>
      {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${gaId}');`}
    </Script>
    <Script
      id='ga'
      strategy='lazyOnload'
      src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
    />
  </>
);
