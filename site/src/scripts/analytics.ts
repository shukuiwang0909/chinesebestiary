import { siteConfig, analyticsTags } from '../config/site';

const GA4_SRC = 'https://www.googletagmanager.com/gtag/js?id=';
const GTM_SRC = 'https://www.googletagmanager.com/gtm.js?id=';
const CLARITY_SRC = 'https://www.clarity.ms/tag/';
const CLOUDFLARE_BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';

type ClarityFunction = ((...args: unknown[]) => void) & { q?: unknown[] };
type PlausibleFunction = (
  eventName: string,
  options?: { props?: Record<string, string | number | boolean> },
) => void;

interface AnalyticsWindow extends Window {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ClarityFunction;
  plausible?: PlausibleFunction;
  __shipsiteAnalyticsInitialized?: boolean;
}

interface AnalyticsConfig {
  ga4?: string;
  gtm?: string;
  clarity?: string;
  cloudflare?: string;
  plausible?: {
    src?: string;
    domain?: string;
  };
}

interface ScriptOptions {
  async?: boolean;
  defer?: boolean;
  attributes?: Record<string, string>;
}

const loadedVendors = new Set<string>();

function pickString(value: unknown, fallback: string | undefined): string {
  if (typeof value === 'string' && value.trim()) return value.trim();
  return typeof fallback === 'string' ? fallback.trim() : '';
}

function hasExistingScript(src: string, vendorKey = src): boolean {
  if (typeof document === 'undefined') return false;
  const scripts = document.scripts ? Array.from(document.scripts) : [];
  return scripts.some((script) => {
    const attr = script.getAttribute('src');
    const value = script.src || attr || '';
    if (!value) return false;
    if (value === src || attr === src) return true;
    switch (vendorKey) {
      case 'ga4':
        return value.includes('googletagmanager.com/gtag/js');
      case 'gtm':
        return value.includes('googletagmanager.com/gtm.js');
      case 'clarity':
        return value.includes('clarity.ms/tag/');
      case 'cloudflare':
        return value.includes('static.cloudflareinsights.com/beacon.min.js');
      case 'plausible':
        return value.includes('plausible');
      default:
        return false;
    }
  });
}

function privacyAllowsAnalytics(w: AnalyticsWindow): boolean {
  const privacyWindow = w as AnalyticsWindow & {
    __shipsitePrivacy?: { analytics?: string | boolean };
    runtimePrivacy?: { analytics?: string | boolean };
    __shipsiteConsent?: { analytics?: boolean } | boolean;
    __shipsiteAnalyticsConsent?: { analytics?: boolean } | boolean;
  };

  const privacyModes = [privacyWindow.__shipsitePrivacy, privacyWindow.runtimePrivacy];
  for (const privacy of privacyModes) {
    if (!privacy) continue;
    if (privacy.analytics === 'none' || privacy.analytics === false) return false;
  }

  const consent = privacyWindow.__shipsiteConsent;
  if (consent === false) return false;
  if (typeof consent === 'object' && consent !== null && consent.analytics === false) return false;

  const explicitConsent = privacyWindow.__shipsiteAnalyticsConsent;
  if (explicitConsent === false) return false;
  if (
    typeof explicitConsent === 'object' &&
    explicitConsent !== null &&
    explicitConsent.analytics === false
  ) {
    return false;
  }

  if (typeof document !== 'undefined') {
    const consentState = document.documentElement?.dataset?.shipsiteAnalyticsConsent;
    if (consentState === 'denied') return false;
  }

  if (typeof navigator !== 'undefined') {
    const navigatorWithGpc = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (navigatorWithGpc.globalPrivacyControl === true) return false;
  }

  return true;
}

function appendScript(src: string, options: ScriptOptions = {}, vendorKey = src): void {
  if (!src) return;
  if (loadedVendors.has(vendorKey)) return;
  if (hasExistingScript(src, vendorKey)) {
    loadedVendors.add(vendorKey);
    return;
  }

  loadedVendors.add(vendorKey);

  try {
    const script = document.createElement('script');
    script.src = src;
    if (options.async) script.async = true;
    if (options.defer) script.defer = true;
    if (options.attributes) {
      for (const [name, value] of Object.entries(options.attributes)) {
        script.setAttribute(name, value);
      }
    }
    script.addEventListener('error', () => {}, { once: true });
    const parent = document.head || document.documentElement;
    if (!parent) {
      loadedVendors.delete(vendorKey);
      return;
    }
    parent.appendChild(script);
  } catch {
    loadedVendors.delete(vendorKey);
  }
}

export function initAnalytics(tags: AnalyticsConfig | undefined = siteConfig.analyticsTags): void {
  if (!import.meta.env.PROD) return;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const w = window as AnalyticsWindow;
  if (w.__shipsiteAnalyticsInitialized) return;
  if (!privacyAllowsAnalytics(w)) return;

  w.__shipsiteAnalyticsInitialized = true;

  const settings = tags ?? siteConfig.analyticsTags;
  const defaults = siteConfig.analyticsTags;
  const staticTags = analyticsTags;
  const ga4Id = pickString(settings?.ga4, pickString(defaults.ga4, staticTags.ga4));
  if (ga4Id) {
    w.dataLayer = w.dataLayer || [];
    const gtag: (...args: unknown[]) => void =
      typeof w.gtag === 'function'
        ? w.gtag
        : function () {
            w.dataLayer!.push(arguments);
          };
    w.gtag = gtag;
    gtag('js', new Date());
    gtag('config', ga4Id, { send_page_view: false });
    appendScript(`${GA4_SRC}${encodeURIComponent(ga4Id)}`, { async: true }, 'ga4');
  }

  const gtmId = pickString(settings?.gtm, pickString(defaults.gtm, staticTags.gtm));
  if (gtmId) {
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    appendScript(`${GTM_SRC}${encodeURIComponent(gtmId)}`, { async: true }, 'gtm');
  }

  const clarityId = pickString(
    settings?.clarity,
    pickString(defaults.clarity, staticTags.clarity),
  );
  if (clarityId) {
    const clarity: ClarityFunction = function () {
      const queue = clarity.q || (clarity.q = []);
      queue.push(arguments);
    };
    w.clarity = w.clarity || clarity;
    appendScript(`${CLARITY_SRC}${encodeURIComponent(clarityId)}`, { async: true }, 'clarity');
  }

  const cloudflareToken = pickString(
    settings?.cloudflare,
    pickString(defaults.cloudflare, staticTags.cloudflare),
  );
  if (cloudflareToken) {
    appendScript(
      CLOUDFLARE_BEACON_SRC,
      {
        defer: true,
        attributes: { 'data-cf-beacon': JSON.stringify({ token: cloudflareToken }) },
      },
      'cloudflare',
    );
  }

  const plausibleSrc = pickString(
    settings?.plausible?.src,
    pickString(defaults.plausible?.src, staticTags.plausible?.src),
  );
  const plausibleDomain = pickString(
    settings?.plausible?.domain,
    pickString(defaults.plausible?.domain, staticTags.plausible?.domain),
  );
  if (plausibleSrc && plausibleDomain) {
    if (!w.plausible) {
      const plausible: PlausibleFunction & { q?: unknown[] } = function (...args: unknown[]) {
        const queue = plausible.q || (plausible.q = []);
        queue.push(args);
      };
      w.plausible = plausible;
    }
    appendScript(
      plausibleSrc,
      {
        defer: true,
        attributes: { 'data-domain': plausibleDomain },
      },
      'plausible',
    );
  }
}
