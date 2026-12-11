/// <reference types="vite/client" />

/**
 * Plan price resolver.
 *
 * The bestiary never authors a price. Every amount an upgrade CTA shows is read
 * from the site's own plan / payment contract: a module under
 * `site/src/config/**` or `site/src/data/**` that exports a plan catalogue
 * carrying a price-ish field (price, amount, priceCents, unitAmount, ...).
 *
 * If the repository has no such contract, `getPlanContract()` returns `null` and
 * callers render a price-less upgrade block instead of inventing a catalogue.
 */

export interface PlanPrice {
  /** Stable identifier taken from the contract (export key / object key / id). */
  id: string;
  /** Human readable plan name taken from the contract. */
  name: string;
  /** Amount as published by the contract, normalised out of minor units. */
  price: number;
  /** ISO-4217 code when the contract supplies one, otherwise null. */
  currency: string | null;
  /** Billing interval when the contract supplies one (e.g. "month", "year"). */
  interval: string | null;
  /** Optional per-plan checkout link supplied by the contract. */
  href: string | null;
  /** Module the plan was read from, kept for debugging only. */
  source: string;
}

export interface PlanContract {
  plans: PlanPrice[];
  /** Existing plan / payment entrypoint, when the contract exposes one. */
  entrypoint: string | null;
}

interface PriceField {
  field: string;
  /** Minor-unit divisor: 1 for major units, 100 for cents. */
  scale: number;
}

const PRICE_FIELDS: readonly PriceField[] = [
  { field: 'price', scale: 1 },
  { field: 'amount', scale: 1 },
  { field: 'monthlyPrice', scale: 1 },
  { field: 'yearlyPrice', scale: 1 },
  { field: 'priceCents', scale: 100 },
  { field: 'amountCents', scale: 100 },
  { field: 'unitAmount', scale: 100 },
  { field: 'cents', scale: 100 },
];

const NAME_FIELDS: readonly string[] = [
  'name',
  'title',
  'label',
  'planName',
  'displayName',
  'plan',
  'id',
  'slug',
  'key',
];

const ID_FIELDS: readonly string[] = ['id', 'slug', 'key'];

const CURRENCY_FIELDS: readonly string[] = ['currency', 'currencyCode', 'currency_code'];

const INTERVAL_FIELDS: readonly string[] = [
  'interval',
  'billingInterval',
  'billing_interval',
  'period',
  'cadence',
];

const PLAN_HREF_FIELDS: readonly string[] = [
  'href',
  'url',
  'link',
  'checkoutUrl',
  'checkoutHref',
  'upgradeUrl',
];

const ENTRYPOINT_FIELDS: readonly string[] = [
  'entrypoint',
  'entryPoint',
  'checkoutUrl',
  'checkoutHref',
  'upgradeUrl',
  'upgradeHref',
  'pricingUrl',
  'pricingHref',
  'subscribeUrl',
  'payUrl',
  'paymentUrl',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLink(value: string): boolean {
  return value.startsWith('/') || value.startsWith('http://') || value.startsWith('https://');
}

function readString(record: Record<string, unknown>, fields: readonly string[]): string | null {
  for (const field of fields) {
    const value = record[field];
    if (typeof value === 'string' && value.trim() !== '') return value.trim();
  }
  return null;
}

function readNumber(record: Record<string, unknown>, fields: readonly PriceField[]): number | null {
  for (const { field, scale } of fields) {
    const value = record[field];
    if (typeof value === 'number' && Number.isFinite(value) && value >= 0) {
      return scale === 1 ? value : value / scale;
    }
    if (typeof value === 'string' && /^\d+(?:\.\d+)?$/.test(value.trim())) {
      const parsed = Number(value.trim());
      return scale === 1 ? parsed : parsed / scale;
    }
  }
  return null;
}

function normalisePlan(value: unknown, fallbackId: string, source: string): PlanPrice | null {
  if (!isRecord(value)) return null;

  const price = readNumber(value, PRICE_FIELDS);
  if (price === null) return null;

  const id = readString(value, ID_FIELDS) ?? fallbackId;
  const name = readString(value, NAME_FIELDS) ?? fallbackId;

  const rawCurrency = readString(value, CURRENCY_FIELDS);
  const currency = rawCurrency && /^[A-Za-z]{3}$/.test(rawCurrency) ? rawCurrency.toUpperCase() : null;

  const interval = readString(value, INTERVAL_FIELDS);
  const rawHref = readString(value, PLAN_HREF_FIELDS);
  const href = rawHref && isLink(rawHref) ? rawHref : null;

  return { id, name, price, currency, interval, href, source };
}

/**
 * Walks an exported value looking for plan-like records. Nesting is bounded so a
 * large config module can never turn this into an unbounded scan.
 */
function collectPlans(
  node: unknown,
  idHint: string,
  source: string,
  out: PlanPrice[],
  depth = 0,
): void {
  if (node === null || node === undefined || depth > 4) return;

  if (Array.isArray(node)) {
    node.forEach((entry, index) => {
      const plan = normalisePlan(entry, `${idHint}[${index}]`, source);
      if (plan) out.push(plan);
      else collectPlans(entry, `${idHint}[${index}]`, source, out, depth + 1);
    });
    return;
  }

  if (!isRecord(node)) return;

  for (const [key, entry] of Object.entries(node)) {
    const plan = normalisePlan(entry, key, source);
    if (plan) {
      out.push(plan);
      continue;
    }
    collectPlans(entry, key, source, out, depth + 1);
  }
}

function readEntrypoint(module: unknown): string | null {
  const sources: Record<string, unknown>[] = [];

  if (isRecord(module)) {
    sources.push(module);
    if (isRecord(module.default)) sources.push(module.default);
  }

  for (const source of sources) {
    const link = readString(source, ENTRYPOINT_FIELDS);
    if (link && isLink(link)) return link;
  }

  return null;
}

function contractModules(): Record<string, unknown> {
  return {
    ...import.meta.glob('../config/**/*.{ts,js,mjs,cjs,json}', { eager: true }),
    ...import.meta.glob('../data/**/*.{ts,js,mjs,cjs,json}', { eager: true }),
  };
}

/**
 * Returns the site's plan catalogue, or `null` when the repository has no plan /
 * payment contract to read from.
 */
export function getPlanContract(): PlanContract | null {
  const modules = contractModules();
  const found: PlanPrice[] = [];
  let entrypoint: string | null = null;

  for (const [path, module] of Object.entries(modules)) {
    collectPlans(module, path, path, found);
    entrypoint = entrypoint ?? readEntrypoint(module);
  }

  const seen = new Set<string>();
  const plans = found.filter((plan) => {
    const key = [plan.source, plan.id, plan.name, plan.price, plan.currency, plan.interval].join('|');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  if (plans.length === 0) return null;

  return { plans, entrypoint };
}
