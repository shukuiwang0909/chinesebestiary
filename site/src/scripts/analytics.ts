import { siteConfig } from '../config/site';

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

function appendScript(src: string, options: ScriptOptions = {}): void {
  const script = document.createElement('script');
  script.src = src;
  if (options.async) script.async = true;
  if (options.defer) script.defer = true;
  if (options.attributes) {
    for (const [name, value] of Object.entries(options.attributes)) {
      script.setAttribute(name, value);
    }
  }
  document.head.appendChild(script);
}

export function initAnalytics(tags: AnalyticsConfig | undefined = siteConfig.analyticsTags): void {
  if (!import.meta.env.PROD) return;
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const w = window as AnalyticsWindow;
  if (w.__shipsiteAnalyticsInitialized) return;
  w.__shipsiteAnalyticsInitialized = true;

  if (!tags) return;

  if (tags.ga4) {
    w.dataLayer = w.dataLayer || [];
    const gtag: (...args: unknown[]) => void = function () {
      w.dataLayer!.push(arguments);
    };
    w.gtag = gtag;
    gtag('js', new Date());
    gtag('config', tags.ga4, { send_page_view: false });
    appendScript(`${GA4_SRC}${encodeURIComponent(tags.ga4)}`, { async: true });
  }

  if (tags.gtm) {
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    appendScript(`${GTM_SRC}${encodeURIComponent(tags.gtm)}`, { async: true });
  }

  if (tags.clarity) {
    const clarity: ClarityFunction = function () {
      const queue = clarity.q || (clarity.q = []);
      queue.push(arguments);
    };
    w.clarity = w.clarity || clarity;
    appendScript(`${CLARITY_SRC}${encodeURIComponent(tags.clarity)}`, { async: true });
  }

  if (tags.cloudflare) {
    appendScript(CLOUDFLARE_BEACON_SRC, {
      defer: true,
      attributes: { 'data-cf-beacon': JSON.stringify({ token: tags.cloudflare }) },
    });
  }

  if (tags.plausible?.src && tags.plausible?.domain) {
    if (!w.plausible) {
      const plausible: PlausibleFunction & { q?: unknown[] } = function (...args: unknown[]) {
        const queue = plausible.q || (plausible.q = []);
        queue.push(args);
      };
      w.plausible = plausible;
    }
    appendScript(tags.plausible.src, {
      defer: true,
      attributes: { 'data-domain': tags.plausible.domain },
    });
  }
}
