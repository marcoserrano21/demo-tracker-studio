'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  GA4_CONSENT_KEY,
  GA4_DISMISSED_KEY,
  GA4_MEASUREMENT_ID,
  GA4_RESET_EVENT,
  buildPageViewParams,
  ga4Config,
  privacyBlocked,
  type Ga4Consent,
} from '@/lib/ga4';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function loadGtag() {
  if (window.gtag) return;
  window.dataLayer = window.dataLayer || [];
  // gtag.js only processes dataLayer entries that are `arguments` objects.
  // Pushing a rest-parameter array loads the script but silently drops
  // every queued command, so no collect request is ever sent.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer?.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA4_MEASUREMENT_ID, ga4Config());
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_MEASUREMENT_ID}`;
  document.head.appendChild(script);
}

export function Ga4Consent() {
  const pathname = usePathname() || '/';
  const [choice, setChoice] = useState<Ga4Consent>(null);
  const [blocked, setBlocked] = useState(true);
  const [dismissed, setDismissed] = useState(true);
  const lastSent = useRef<string | null>(null);

  const readState = useCallback(() => {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    setBlocked(privacyBlocked(nav));
    const stored = window.localStorage.getItem(GA4_CONSENT_KEY);
    setChoice(stored === 'accepted' || stored === 'declined' ? stored : null);
    setDismissed(window.sessionStorage.getItem(GA4_DISMISSED_KEY) === '1');
  }, []);

  useEffect(() => {
    readState();
    window.addEventListener(GA4_RESET_EVENT, readState);
    return () => window.removeEventListener(GA4_RESET_EVENT, readState);
  }, [readState]);

  const showBanner = !blocked && choice === null && !dismissed;

  useEffect(() => {
    if (!showBanner) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        window.sessionStorage.setItem(GA4_DISMISSED_KEY, '1');
        setDismissed(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showBanner]);

  useEffect(() => {
    if (blocked || choice !== 'accepted') return;
    loadGtag();
    if (lastSent.current === pathname) return;
    lastSent.current = pathname;
    window.gtag?.(
      'event',
      'page_view',
      buildPageViewParams(window.location.origin, pathname),
    );
  }, [blocked, choice, pathname]);

  if (!showBanner) return null;

  const decide = (value: 'accepted' | 'declined') => {
    window.localStorage.setItem(GA4_CONSENT_KEY, value);
    setChoice(value);
  };

  return (
    <div
      role="region"
      aria-label="Analytics choice"
      className="fixed inset-x-4 bottom-4 z-[120] mx-auto max-w-xl rounded-2xl bg-card p-5 text-card-foreground shadow-2xl sm:inset-x-6 sm:bottom-6"
    >
      <p className="text-sm leading-6">
        Optional analytics: if you accept, Google Analytics counts page views only.
        No names, store codes, vehicles, bookings, form entries, or clicks are sent.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => decide('accepted')}
          className="min-h-11 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Accept page views
        </button>
        <button
          type="button"
          onClick={() => decide('declined')}
          className="min-h-11 rounded-full bg-muted px-5 py-2 text-sm font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Decline
        </button>
      </div>
    </div>
  );
}

export function Ga4ChoiceControl() {
  const [status, setStatus] = useState('Checking your current choice.');

  const refresh = useCallback(() => {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (privacyBlocked(nav)) {
      setStatus(
        'Your browser sends a Do Not Track or Global Privacy Control signal, so analytics stays off and no banner is shown. That signal always wins.',
      );
      return;
    }
    const stored = window.localStorage.getItem(GA4_CONSENT_KEY);
    setStatus(
      stored === 'accepted'
        ? 'Current choice: accepted. Page views only.'
        : stored === 'declined'
          ? 'Current choice: declined. Analytics is off.'
          : 'Current choice: none yet. Analytics is off until you accept.',
    );
  }, []);

  useEffect(refresh, [refresh]);

  return (
    <div className="space-y-3 rounded-lg bg-muted/30 p-5">
      <p aria-live="polite" className="text-sm text-foreground">
        {status}
      </p>
      <button
        type="button"
        onClick={() => {
          window.localStorage.removeItem(GA4_CONSENT_KEY);
          window.sessionStorage.removeItem(GA4_DISMISSED_KEY);
          window.dispatchEvent(new Event(GA4_RESET_EVENT));
          refresh();
        }}
        className="min-h-11 w-full rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-auto"
      >
        Change analytics choice
      </button>
    </div>
  );
}
