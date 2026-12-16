const ENDPOINT = '/api/_site/events';
const SID_KEY = 'shipsite_sid';

type EventProps = Record<string, string | number | boolean | null | undefined>;

type MeasurementWindow = Window & {
  __shipsitePageViewReported?: boolean;
};

let memorySid = '';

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

function getSid(): string {
  if (typeof window === 'undefined') {
    if (!memorySid) memorySid = randomHex(16);
    return memorySid;
  }

  try {
    const storage = window.sessionStorage;
    const existing = storage.getItem(SID_KEY);

    if (existing && /^[0-9a-f]{16}$/.test(existing)) {
      memorySid = existing;
      return existing;
    }

    const sid = randomHex(16);
    memorySid = sid;
    storage.setItem(SID_KEY, sid);
    return sid;
  } catch {
    if (!memorySid) memorySid = randomHex(16);
    return memorySid;
  }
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

      const utmSource = new URLSearchParams(window.location.search).get('utm_source');
      if (utmSource) props.utm_source = utmSource;
    }
  } catch {
    // Measurement must never interrupt the page.
  }

  return props;
}

export function trackEvent(name: string, props: EventProps = {}): void {
  try {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const payload = {
      id: `evt_${randomHex(16)}`,
      name,
      path: window.location.pathname,
      props: props ?? {},
      occurred_at: new Date().toISOString(),
      sid: getSid(),
    };
    const body = JSON.stringify(payload);

    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const queued = navigator.sendBeacon(
        ENDPOINT,
        new Blob([body], { type: 'application/json' }),
      );
      if (queued) return;
    }

    void fetch(ENDPOINT, {
      method: 'POST',
      keepalive: true,
      headers: { 'content-type': 'application/json' },
      body,
    }).catch(() => {});
  } catch {
    // Measurement must never interrupt the page.
  }
}

export function initEvents(): void {
  try {
    if (typeof window === 'undefined') return;

    const measurementWindow = window as MeasurementWindow;
    if (measurementWindow.__shipsitePageViewReported) return;
    measurementWindow.__shipsitePageViewReported = true;

    trackEvent('page_view', getPageViewProps());
  } catch {
    // Measurement must never interrupt the page.
  }
}
