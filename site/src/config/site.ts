// Owner-configured measurement ids for this site. No other analytics ids, hosts, or defaults are defined anywhere else.

export interface PlausibleAnalyticsTag {
  src: string;
  domain: string;
}

export interface AnalyticsTags {
  ga4: string;
  gtm?: string;
  clarity?: string;
  cloudflare?: string;
  plausible: PlausibleAnalyticsTag;
}

export interface SiteConfig {
  analyticsTags: AnalyticsTags;
}

export const siteConfig: SiteConfig = {
  analyticsTags: {
    ga4: 'G-8D19N0VGQP',
    clarity: 'zv9f1ln8aq',
    cloudflare: '91e4fe2bd4ba43478e5b15818d22b8d6',
    plausible: {
      src: 'https://plausible.shipsolo.io/js/script.js',
      domain: 'chinesebestiary.com',
    },
  },
};

// Static production ids used by the analytics loaders when the settings API is unavailable.
export const analyticsTags: AnalyticsTags = {
  ga4: 'G-8D19N0VGQP',
  clarity: 'zv9f1ln8aq',
  gtm: 'GTM-MDTVZB2F',
  cloudflare: '91e4fe2bd4ba43478e5b15818d22b8d6',
  plausible: {
    src: 'https://plausible.shipsolo.io/js/script.js',
    domain: 'chinesebestiary.com',
  },
};
