import { siteConfig, type AnalyticsTags } from '../config/site';

const ENDPOINT = '/api/_site/events';

type EventProps = Record<string, string | number | boolean | null | undefined>;
type CleanEventProps = Record<string, string | number | boolean>;

interface EventPayload {
  id: string;
  name: string;
  path: string;
  props: CleanEventProps;
  occurred_at: string;
  sid: string;
}

type PlausibleFunction = (
  eventName: string,
  options?: { props?: CleanEventProps },
) => void;

type MeasurementWindow = Window & {
  __shipsitePageViewReported?: boolean;
  __shipsiteEventsBound?: boolean;
  __shipsiteEvents?: Array<{ name: string; path: string; at: string }>;
  gtag?: (...args: unknown[]) => void;
  plausible?: PlausibleFunction;
  clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
};

let activeAnalyticsTags: AnalyticsTags = siteConfig.analyticsTags;

function randomHex(length: number): string {
  const bytes = new Uint8Array(Math.ceil(length / 2));
  const webCrypto = typeof crypto !== 'undefined' ? crypto : undefined;

  if (webCrypto && typeof webCrypto.getRandomValues === 'function') {
    webCrypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += (bytes[i] ?? 0).toString(16).padStart(2, '0');
  }
  return hex.slice(0, length);
}

function sanitizeProps(props: EventProps): CleanEventProps {
  const clean: CleanEventProps = {};
  for (const [key, value] of Object.entries(props || {})) {
    if (typeof value === 'string') {
      clean[key] = value.slice(0, 200);
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      clean[key] = value;
    } else if (typeof value === 'boolean') {
      clean[key] = value;
    }
  }
  return clean;
}

function getPageViewProps(): EventProps {
  const props: EventProps = {};

  try {
    const navEntries =
      typeof performance !== 'undefined' && typeof performance.getEntriesByType === 'function'
        ? performance.getEntriesByType('navigation')
        : [];
    const navigation = navEntries[0] as PerformanceNavigationTiming | undefined;
    const isReload = navigation?.type === 'reload';
    const rawReferrer = typeof document !== 'undefined' ? document.referrer : '';

    let referrerHost = '';
    if (rawReferrer) {
      try {
        referrerHost = new URL(rawReferrer).hostname;
      } catch {
        referrerHost = '';
      }
    }

    const isExternalReferrer = Boolean(
      referrerHost && referrerHost !== window.location.hostname,
    );
    const isEntrance = !isReload && (!rawReferrer || isExternalReferrer);

    if (isEntrance) {
      props.entrance = true;
      if (isExternalReferrer) props.referrer = referrerHost;

      const params = new URLSearchParams(window.location.search);
      const utmSource = params.get('utm_source');
      const utmMedium = params.get('utm_medium');
      const utmCampaign = params.get('utm_campaign');
      const utmContent = params.get('utm_content');
      if (utmSource && utmSource.length <= 100) props.utm_source = utmSource;
      if (utmMedium && utmMedium.length <= 100) props.utm_medium = utmMedium;
      if (utmCampaign && utmCampaign.length <= 100) props.utm_campaign = utmCampaign;
      if (utmContent && utmContent.length <= 100) props.utm_content = utmContent;
    }
  } catch {
    // Measurement must never interrupt the page.
  }

  return props;
}

function sendToPlatforms(name: string, props: CleanEventProps): void {
  if (!import.meta.env.PROD) return;
  if (typeof window === 'undefined') return;

  const w = window as MeasurementWindow;

  if (activeAnalyticsTags.ga4 && typeof w.gtag === 'function') {
    w.gtag('event', name, props);
  }

  if (activeAnalyticsTags.plausible?.domain && typeof w.plausible === 'function') {
    w.plausible(name, { props });
  }

  // Clarity calls must be literal and must never throw or block the POST.
  try {
    window.clarity?.("event", name);
    window.clarity?.("set", "funnel_step", name);
  } catch {
    // Clarity absent or failing must not interrupt measurement.
  }
}

function postEvent(payload: EventPayload): void {
  const body = JSON.stringify(payload);

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const queued = navigator.sendBeacon(
        ENDPOINT,
        new Blob([body], { type: 'application/json' }),
      );
      if (queued) return;
    }
  } catch {
    // Fall through to fetch.
  }

  void fetch(ENDPOINT, {
    method: 'POST',
    keepalive: true,
    headers: { 'content-type': 'application/json' },
    body,
  }).catch(() => {});
}

export function trackEvent(name: string, props: EventProps = {}): void {
  try {
    window.clarity?.('event', name);
    window.clarity?.('set', 'funnel_step', name);

    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (!/^[a-z][a-z0-9_]{1,39}$/.test(name)) return;

    const w = window as MeasurementWindow;

    if (name === 'page_view') {
      if (w.__shipsitePageViewReported) return;
      w.__shipsitePageViewReported = true;
    }

    const path = w.location.pathname;
    const at = new Date().toISOString();
    const cleanProps = sanitizeProps(props);

    const events = w.__shipsiteEvents || (w.__shipsiteEvents = []);
    events.push({ name, path, at });

    sendToPlatforms(name, cleanProps);

    postEvent({
      id: `evt_${randomHex(16)}`,
      name,
      path,
      props: cleanProps,
      occurred_at: at,
      sid: '',
    });
  } catch {
    // Measurement must never interrupt the page.
  }
}

function bindInteractionEvents(): void {
  const w = window as MeasurementWindow;
  if (w.__shipsiteEventsBound) return;
  w.__shipsiteEventsBound = true;

  document.addEventListener(
    'click',
    (event) => {
      try {
        const target = event.target;
        if (!(target instanceof Element)) return;

        const exportTarget = target.closest('a[download], [data-shipsite-export]');
        if (exportTarget) {
          trackEvent('export');
          return;
        }

        const ctaTarget = target.closest('[data-shipsite-cta], [data-shipsite-checkout]');
        if (!ctaTarget) return;

        const ctaProps: EventProps = {};
        const moment = ctaTarget.getAttribute('data-shipsite-moment');
        const offer = ctaTarget.getAttribute('data-shipsite-offer');
        const variant = ctaTarget.getAttribute('data-shipsite-variant');

        if (moment) ctaProps.moment = moment;
        if (offer) ctaProps.offer_id = offer;
        if (variant) ctaProps.variant = variant;

        trackEvent('cta_click', ctaProps);
      } catch {
        // Measurement must never interrupt the page.
      }
    },
    true,
  );
}

export function initEvents(tags: AnalyticsTags = siteConfig.analyticsTags): void {
  try {
    if (typeof window === 'undefined') return;

    activeAnalyticsTags = tags;
    const measurementWindow = window as MeasurementWindow;

    if (!measurementWindow.__shipsitePageViewReported) {
      trackEvent('page_view', getPageViewProps());
    }

    bindInteractionEvents();
  } catch {
    // Measurement must never interrupt the page.
  }
}
