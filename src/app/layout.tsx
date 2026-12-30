import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { RelayIdentity } from '@/lib/relay/RelayIdentity';
import { SiteChrome, WhatsappButton } from '@/components/layout';
import { getSiteChrome } from '@/components/layout/chrome';
import { DeferredPopupHost } from '@/components/popups/DeferredPopupHost';
import { TooltipProvider } from '@/components/ui';
import { ClarityScript } from '@/lib/analytics/ClarityScript';
import { GtmScript } from '@/lib/analytics/GtmScript';
import { DEFER_LANDING_TRACKERS_HEADER } from '@/lib/analytics/trackerLoader';
import { baseCurrency, getDisplayCurrencies, type DisplayCurrencyList } from '@/lib/api';
import { CURRENCY_COOKIE } from '@/lib/currency/constants';
import { cookieValue, countryFromHeaders, resolveInitialCurrency } from '@/lib/currency/resolve';
import { serverHttp } from '@/lib/api/http.server';
import { getSeoDefaults, getSiteSettings, imageUrl } from '@/lib/cms';
import { MetaPixel } from '@/lib/metaPixel/MetaPixel';
import { directionOf, LOCALE_HEADER, parseLocale } from '@/lib/i18n/locale';
import { KidsFooter } from '@/components/kids/KidsFooter';
import { KidsHeader } from '@/components/kids/KidsHeader';
import { mainSiteHref } from '@/lib/main-site';
import { SITE_URL } from '@/lib/seo/canonical';
import { siteJsonLd } from '@/lib/seo/json-ld';
import { cairo, inter } from './fonts';
import { Providers, type CurrencyBootstrap } from './providers';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoDefaults();
  const ogImage = imageUrl(seo?.ogImage, { width: 1200, height: 630 });
  const verification = seo?.searchConsoleVerification?.trim();

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: 'الرئيسية - My-Communication',
      template: '%s - My-Communication',
    },
    description:
      seo?.defaultDescription?.trim() ||
      'أكاديمية My Communication هي الأكاديمية الأولى من نوعها في الوطن العربي، إذ تقدم دورات تدريبية في هندسة الاتصالات خصيصًا.',
    icons: {
      icon: [
        { url: '/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
        { url: '/favicon.ico', sizes: 'any', type: 'image/x-icon' },
      ],
      apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
    },
    ...(ogImage
      ? {
          openGraph: { images: [{ url: ogImage, width: 1200, height: 630 }] },
          twitter: { card: 'summary_large_image', images: [ogImage] },
        }
      : {}),
    ...(verification ? { verification: { google: verification } } : {}),
  };
}

async function resolveCurrency(
  requestHeaders: { get(name: string): string | null },
): Promise<CurrencyBootstrap> {
  let list: DisplayCurrencyList | null = null;
  try {
    list = await getDisplayCurrencies((method, path, options) =>
      serverHttp(method, path, { ...options, next: { revalidate: 3600 } }),
    );
  } catch {
    list = null;
  }

  const base = (list?.baseCurrency ?? baseCurrency()).toUpperCase();
  const currencies = list?.currencies ?? [];
  const { code, source } = resolveInitialCurrency({
    saved: cookieValue(requestHeaders.get('cookie'), CURRENCY_COOKIE),
    country: countryFromHeaders((name) => requestHeaders.get(name)),
    priced: currencies.map((currency) => currency.code),
    base,
  });
  return { code, source, base, currencies };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const requestHeaders = await headers();
  const [currency, chrome, settings] = await Promise.all([
    resolveCurrency(requestHeaders),
    getSiteChrome(),
    getSiteSettings(),
  ]);
  const nonce = requestHeaders.get('x-nonce') ?? undefined;
  const locale = parseLocale(requestHeaders.get(LOCALE_HEADER));
  const dir = directionOf(locale);
  const deferTrackers = requestHeaders.get(DEFER_LANDING_TRACKERS_HEADER) === '1';
  const footerLegal = chrome.footerLegal.map((link) => ({ ...link, href: mainSiteHref(link.href) }));

  return (
    <html lang={locale} dir={dir} className={`${cairo.variable} ${inter.variable} h-full`}>
      <body className="flex min-h-full flex-col bg-background text-foreground antialiased">
        <script
          type="application/ld+json"
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: siteJsonLd(chrome, settings) }}
        />
        <GtmScript defer={deferTrackers} />
        <MetaPixel defer={deferTrackers} />
        <ClarityScript defer={deferTrackers} />
        <Providers currency={currency} dir={dir}>
          <RelayIdentity />
          <TooltipProvider delayDuration={200}>
            <SiteChrome
              header={<KidsHeader />}
              footer={<KidsFooter chrome={{ ...chrome, footerLegal }} />}
              whatsapp={<WhatsappButton number={chrome.whatsappNumber} revealOnScroll={false} />}
            >
              {children}
            </SiteChrome>
          </TooltipProvider>
          <DeferredPopupHost />
        </Providers>
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script
          src="https://widget.agentic-bot.tech/widget.js"
          data-site-id="site_pqelAUWm78aJ86CNhTdqXVtD"
          nonce={nonce}
        />
      </body>
    </html>
  );
}
