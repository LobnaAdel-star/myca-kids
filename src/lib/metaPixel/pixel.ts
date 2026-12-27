type FbqParams = Record<string, unknown>;

type Fbq = ((command: 'track' | 'trackCustom', event: string, params?: FbqParams, options?: { eventID: string }) => void) & {
  disablePushState?: boolean;
};

declare global {
  interface Window {
    fbq?: Fbq;
  }
}

const PIXEL_ID_PATTERN = /^\d{10,20}$/;

export function metaPixelId(): string | null {
  const id = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim();
  return id && PIXEL_ID_PATTERN.test(id) ? id : null;
}

export function metaPixelSnippet(pixelId: string, schedule = 'function(load){load()}'): string {
  const id = JSON.stringify(pixelId);
  return `!function(f,b,e,v,schedule){if(f.fbq)return;var n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];schedule(function(){var t=b.createElement(e),s=b.getElementsByTagName(e)[0];t.async=!0;t.src=v;s.parentNode.insertBefore(t,s)})}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js',${schedule});fbq.disablePushState=true;fbq('init',${id});fbq('track','PageView');`;
}

export function metaPixelNoscriptUrl(pixelId: string): string {
  return `https://www.facebook.com/tr?id=${encodeURIComponent(pixelId)}&ev=PageView&noscript=1`;
}

function loadedFbq(): Fbq | null {
  if (typeof window === 'undefined' || metaPixelId() === null) return null;
  return typeof window.fbq === 'function' ? window.fbq : null;
}

export function metaPixelReady(): boolean {
  return loadedFbq() !== null;
}

export function sendMetaEvent(event: string, params?: FbqParams, eventID?: string): boolean {
  const fbq = loadedFbq();
  if (!fbq) return false;
  try {
    if (eventID) fbq('track', event, params ?? {}, { eventID });
    else fbq('track', event, params);
    return true;
  } catch {
    return false;
  }
}

export function sendMetaCustomEvent(event: string, params?: FbqParams): boolean {
  const fbq = loadedFbq();
  if (!fbq) return false;
  try {
    fbq('trackCustom', event, params);
    return true;
  } catch {
    return false;
  }
}
