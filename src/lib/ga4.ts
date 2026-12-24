export const GA4_MEASUREMENT_ID = 'G-9H7FXWTBPT';
export const GA4_CONSENT_KEY = 'ddh-ga4-consent';
export const GA4_DISMISSED_KEY = 'ddh-ga4-dismissed';
export const GA4_RESET_EVENT = 'ddh-ga4-reset';
export const GA4_PAGE_TITLE = 'Demo Drive Hub';

export type Ga4Consent = 'accepted' | 'declined' | null;

interface PrivacySignals {
  doNotTrack?: string | null;
  globalPrivacyControl?: boolean;
}

export function privacyBlocked(nav: PrivacySignals): boolean {
  return nav.doNotTrack === '1' || nav.globalPrivacyControl === true;
}

/** Origin + pathname only. Query strings and hashes never leave the device. */
export function sanitizePageLocation(origin: string, pathname: string): string {
  const path = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${origin.replace(/\/$/, '')}${path.split(/[?#]/)[0]}`;
}

/**
 * The only event this app ever sends to GA4. Generic title, sanitized
 * location, no referrer, and no advisor, store, vehicle, or booking fields.
 */
export function buildPageViewParams(origin: string, pathname: string) {
  return {
    page_title: GA4_PAGE_TITLE,
    page_location: sanitizePageLocation(origin, pathname),
    page_referrer: '',
  };
}

export function ga4Config() {
  return {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  };
}
