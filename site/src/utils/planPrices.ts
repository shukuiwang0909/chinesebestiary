/**
 * Plan-price resolver.
 *
 * The site's plan/payment contract lives somewhere under `src/config` or
 * `src/data`. This module discovers it at build time and returns the plan
 * names and prices exactly as the contract declares them. It never authors a
 * price of its own: if the repository has no plan contract, the resolver
 * returns `null` and callers must render without any price at all.
 */

export interface PlanPrice {
  id: string;
  name: string;
  price: string;
  href: string | null;
}

export interface PlanCatalog {
  plans: PlanPrice[];
  entrypoint: string | null;
  source: string;
}

type Bag = Record<string, unknown>;

/** Fields that can carry a human plan name. */
const NAME_KEYS = ['name', 'label', 'title', 'planName', 'plan'] as const;

/** Fields that can carry a price value (number or pre-formatted string). */
const PRICE_KEYS = [
  'price',
  'priceLabel',
  'displayPrice',
  'amount',
  'monthlyPrice',
  'yearlyPrice',
  'monthly',
  'yearly',
] as const;

/** Fields that can carry a link to the plan/payment entrypoint. */
const LINK_KEYS = [
  'href',
  'url',
  'checkoutUrl',
  'paymentUrl',
  'upgradeUrl',
  'ctaHref',
] as const;

const CURRENCY_KEYS = ['currency', 'currencyCode'] as const;
const ID_KEYS = ['id', 'slug', 'sku', 'key'] as const;

/** Object fields commonly used to hold the list of plans. */
const LIST_KEYS = ['plans', 'tiers', 'products', 'packages', 'offerings'] as const;

const MAX_DEPTH = 6;

function isBag(value: unknown): value is Bag {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function firstString(bag: Bag, keys: readonly string[]): string | null {
  for (const key of keys) {
    const value = bag[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return null;
}

function firstScalar(bag: Bag, keys: readonly string[]): unknown {
  for (const key of keys) {
    const value = bag[key];
    if (typeof value === 'number' || typeof value === 'string') return value;
  }
  return null;
}

/**
 * Renders a contract price for display. Numbers are formatted with Intl using
 * the contract's currency code; strings pass through untouched.
 */
function formatPrice(value: unknown, currency: string | null): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    if (currency) {
      try {
        return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);
      } catch {
        return new Intl.NumberFormat('en-US').format(value);
      }
    }
    return new Intl.NumberFormat('en-US').format(value);
  }
  if (typeof value === 'string' && value.trim()) return value.trim();
  return null;
}

function readPlan(candidate: unknown, fallbackId: string): PlanPrice | null {
  if (!isBag(candidate)) return null;
  const name = firstString(candidate, NAME_KEYS);
  const price = formatPrice(firstScalar(candidate, PRICE_KEYS), firstString(candidate, CURRENCY_KEYS));
  if (!name || !price) return null;
  return {
    id: firstString(candidate, ID_KEYS) ?? fallbackId,
    name,
    price,
    href: firstString(candidate, LINK_KEYS),
  };
}

/** Returns the plans when every element of the array is a plan-shaped entry. */
function collectPlans(value: unknown): PlanPrice[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const plans: PlanPrice[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const plan = readPlan(value[index], `plan-${index + 1}`);
    if (!plan) return null;
    plans.push(plan);
  }
  return plans;
}

function firstPlanHref(plans: PlanPrice[]): string | null {
  for (const plan of plans) {
    if (plan.href) return plan.href;
  }
  return null;
}

function findCatalog(
  value: unknown,
  source: string,
  depth: number,
  seen: Set<unknown>,
): PlanCatalog | null {
  if (depth > MAX_DEPTH) return null;

  if (Array.isArray(value)) {
    const plans = collectPlans(value);
    if (plans) return { plans, entrypoint: firstPlanHref(plans), source };
    for (const item of value) {
      if (typeof item !== 'object' || item === null) continue;
      const found = findCatalog(item, source, depth + 1, seen);
      if (found) return found;
    }
    return null;
  }

  if (!isBag(value)) return null;
  if (seen.has(value)) return null;
  seen.add(value);

  for (const key of LIST_KEYS) {
    const plans = collectPlans(value[key]);
    if (plans) {
      return {
        plans,
        entrypoint: firstString(value, LINK_KEYS) ?? firstPlanHref(plans),
        source,
      };
    }
  }

  for (const key of Object.keys(value)) {
    const child = value[key];
    if (typeof child !== 'object' || child === null) continue;
    const found = findCatalog(child, source, depth + 1, seen);
    if (found) return found;
  }

  return null;
}

const contractModules = import.meta.glob(
  ['/src/config/**/*.{ts,js,mjs,json}', '/src/data/**/*.{ts,js,mjs,json}'],
  { eager: true },
) as Record<string, unknown>;

/**
 * Resolves the site's plan catalogue from the repository's plan/payment
 * contract. Returns `null` when no such contract is present.
 */
export function resolvePlanCatalog(): PlanCatalog | null {
  for (const [path, module] of Object.entries(contractModules)) {
    const found = findCatalog(module, path, 0, new Set<unknown>());
    if (found) return found;
  }
  return null;
}
