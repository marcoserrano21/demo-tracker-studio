import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  GA4_MEASUREMENT_ID,
  buildPageViewParams,
  ga4Config,
  privacyBlocked,
  sanitizePageLocation,
} from './ga4.ts';

describe('ga4 pageviews only', () => {
  it('uses the Demo Drive Hub measurement id', () => {
    assert.equal(GA4_MEASUREMENT_ID, 'G-9H7FXWTBPT');
  });

  it('honors DNT and GPC', () => {
    assert.equal(privacyBlocked({ doNotTrack: '1' }), true);
    assert.equal(privacyBlocked({ globalPrivacyControl: true }), true);
    assert.equal(privacyBlocked({ doNotTrack: '0' }), false);
    assert.equal(privacyBlocked({}), false);
  });

  it('strips query and hash from page location', () => {
    assert.equal(
      sanitizePageLocation('https://demo-tracker-studio.vercel.app', '/privacy?store=ABC#x'),
      'https://demo-tracker-studio.vercel.app/privacy',
    );
  });

  it('page_view carries generic title and no identifying fields', () => {
    const params = buildPageViewParams('https://example.com', '/?vin=SECRET');
    assert.deepEqual(Object.keys(params).sort(), ['page_location', 'page_referrer', 'page_title']);
    assert.equal(params.page_title, 'Demo Drive Hub');
    assert.equal(params.page_location, 'https://example.com/');
    assert.equal(params.page_referrer, '');
    assert.equal(JSON.stringify(params).includes('SECRET'), false);
  });

  it('config disables automatic page view and ad signals', () => {
    assert.deepEqual(ga4Config(), {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
  });

  it('gtag stub pushes the arguments object, never a rest array', () => {
    // Regression: pushing a rest-parameter array made gtag.js load but
    // silently drop js/config/page_view, so GA4 Realtime stayed at zero
    // after a consented visit. Google's snippet requires `arguments`.
    const source = readFileSync(new URL('../components/ga4-consent.tsx', import.meta.url), 'utf8');
    assert.match(source, /dataLayer\?\.push\(arguments\)/);
    assert.equal(/push\(args\)/.test(source), false);
    assert.equal(/window\.gtag = \(\.\.\.args\)/.test(source), false);
  });

  it('component sends no click, form, search, or custom events', () => {
    const source = readFileSync(new URL('../components/ga4-consent.tsx', import.meta.url), 'utf8');
    const events = [...source.matchAll(/gtag\?\.\(\s*'event',\s*'([^']+)'/g)].map((m) => m[1]);
    assert.deepEqual(events, ['page_view']);
    for (const banned of ['advisor', 'storeCode', 'vin', 'booking', 'email']) {
      assert.equal(source.toLowerCase().includes(`'${banned.toLowerCase()}'`), false);
    }
  });
});
