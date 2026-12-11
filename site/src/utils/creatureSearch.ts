/**
 * Deterministic Chinese / pinyin search for the creature catalogue.
 *
 * Pure functions only: they run during the Astro build (pinyin index) and in the
 * browser (live filtering). Records are plain JSON-serializable objects, so both
 * `getCollection('creatures')` entries and the JSON payload embedded by
 * CreatureSearch.astro can be passed in unchanged.
 */

/** Slugs that are not a pinyin transcription of the Chinese title. */
export const SLUG_PINYIN_OVERRIDES: Record<string, string> = {
  'queen-mother-of-the-west': 'xi wangmu',
  'nine-tailed-fox': 'jiu wei hu',
  'luan-bird': 'luan niao',
};

export interface CreatureSearchName {
  zh_cn?: string;
  en?: string;
  pinyin?: string;
  pinyin_plain?: string;
  alt_names?: string[];
}

export interface CreatureSearchInput {
  id: string;
  slug?: string;
  title?: string;
  pinyin?: string;
  pinyinPlain?: string;
  aliases?: string[];
  category?: string;
  href?: string;
  data?: {
    title?: string;
    slug?: string;
    pinyin?: string;
    pinyinPlain?: string;
    aliases?: string[];
    category?: string;
    name?: CreatureSearchName;
    taxonomy?: { category?: string };
  };
}

export interface CreatureSearchEntry {
  id: string;
  slug: string;
  title: string;
  titleEn: string;
  pinyin: string;
  pinyinPlain: string;
  category: string;
  href: string;
  aliases: string[];
  normalized: {
    title: string;
    pinyinPlain: string;
    pinyinCompact: string;
    initials: string;
    slug: string;
    slugCompact: string;
    aliases: string[];
    aliasesCompact: string[];
  };
}

export interface PinyinIndexRow {
  id: string;
  slug: string;
  href: string;
  title: string;
  pinyin: string;
}

export interface PinyinIndexGroup {
  letter: string;
  rows: PinyinIndexRow[];
}

export interface SearchOptions {
  category?: string;
}

const CJK = /[\u3400-\u9fff]/;

/** Remove tone marks and diacritics: `bái hǔ` -> `bai hu`. */
export function stripTones(value: unknown): string {
  return String(value === undefined || value === null ? '' : value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC');
}

/** Lowercase, strip accents, and collapse punctuation to single spaces. */
export function normalizeSearchText(value: unknown): string {
  return stripTones(value)
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc'`\u00b4]/g, ' ')
    .replace(/[^a-z0-9\u3400-\u9fff]+/g, ' ')
    .trim();
}

/** Normalized form with all separators removed: `bai-hu` -> `baihu`. */
export function compactSearchText(value: unknown): string {
  return normalizeSearchText(value).replace(/\s+/g, '');
}

/** First letters of each pinyin syllable/word: `bai hu` -> `bh`. */
export function pinyinInitials(value: unknown): string {
  return normalizeSearchText(value)
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0))
    .join('');
}

function toAliasList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => String(item === undefined || item === null ? '' : item).trim())
    .filter(Boolean);
}

function slugOverride(slug: string): string {
  const key = slug.toLowerCase();
  return SLUG_PINYIN_OVERRIDES[key] ?? SLUG_PINYIN_OVERRIDES[key.replace(/_/g, '-')] ?? '';
}

/** Normalize one raw record into a search entry. */
export function toSearchEntry(raw: CreatureSearchInput): CreatureSearchEntry {
  const data = raw.data ?? {};
  const name = data.name ?? {};
  const slug = String(raw.slug ?? data.slug ?? raw.id ?? '').trim();
  const id = String(raw.id ?? slug).trim();
  const title = String(raw.title ?? data.title ?? name.zh_cn ?? id).trim();
  const titleEn = String(name.en ?? '').trim();

  const pinyinRaw = String(raw.pinyin ?? data.pinyin ?? name.pinyin ?? '').trim();
  const override = slugOverride(slug);
  const plainRaw = String(raw.pinyinPlain ?? data.pinyinPlain ?? name.pinyin_plain ?? '').trim();
  const fallbackPlain = pinyinRaw ? stripTones(pinyinRaw) : override || slug.replace(/[-_]+/g, ' ');
  const pinyinPlainSource = plainRaw || fallbackPlain;

  const pinyin = pinyinRaw || override || slug.replace(/[-_]+/g, ' ');
  const pinyinPlain = normalizeSearchText(pinyinPlainSource || pinyin);
  const aliases = toAliasList(raw.aliases ?? data.aliases ?? name.alt_names);
  const category = String(raw.category ?? data.category ?? data.taxonomy?.category ?? '').trim();
  const href = String(raw.href ?? `/creatures/${slug}/`).trim();

  return {
    id,
    slug,
    title,
    titleEn,
    pinyin,
    pinyinPlain,
    category,
    href,
    aliases,
    normalized: {
      title: normalizeSearchText(title),
      pinyinPlain,
      pinyinCompact: compactSearchText(pinyinPlain),
      initials: pinyinInitials(pinyinPlainSource || pinyin),
      slug: normalizeSearchText(slug),
      slugCompact: compactSearchText(slug),
      aliases: aliases.map((alias) => normalizeSearchText(alias)).filter(Boolean),
      aliasesCompact: aliases.map((alias) => compactSearchText(alias)).filter(Boolean),
    },
  };
}

/** Normalize a list of raw records, de-duplicating by id. */
export function toSearchEntries(creatures: CreatureSearchInput[]): CreatureSearchEntry[] {
  const seen = new Set<string>();
  const entries: CreatureSearchEntry[] = [];
  for (const raw of creatures ?? []) {
    if (!raw) continue;
    const entry = toSearchEntry(raw);
    if (!entry.id || seen.has(entry.id)) continue;
    seen.add(entry.id);
    entries.push(entry);
  }
  return entries;
}

/**
 * Score one entry against one query. 0 means "no match".
 * Higher is a better match; ties are broken deterministically by the caller.
 */
export function scoreEntry(entry: CreatureSearchEntry, query: string): number {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return 0;
  const compactQuery = compactSearchText(query);
  const n = entry.normalized;
  let score = 0;
  const bump = (value: number) => {
    if (value > score) score = value;
  };

  if (CJK.test(normalizedQuery)) {
    if (n.title === normalizedQuery) bump(220);
    else if (n.title.startsWith(normalizedQuery)) bump(190);
    else if (n.title.includes(normalizedQuery)) bump(170);
    for (const alias of n.aliases) {
      if (alias === normalizedQuery) bump(160);
      else if (alias.includes(normalizedQuery)) bump(130);
    }
    return score;
  }

  if (!compactQuery) return score;

  if (n.pinyinPlain === normalizedQuery) bump(210);
  if (n.pinyinCompact === compactQuery) bump(205);
  if (n.slug === normalizedQuery) bump(200);
  if (n.slugCompact === compactQuery) bump(198);
  if (compactQuery.length >= 2 && n.initials === compactQuery) bump(195);
  if (n.pinyinPlain.startsWith(normalizedQuery + ' ')) bump(175);
  if (n.pinyinCompact.startsWith(compactQuery)) bump(170);
  if (n.slug.startsWith(normalizedQuery)) bump(165);
  if (n.slugCompact.startsWith(compactQuery)) bump(160);
  if (compactQuery.length >= 2 && n.initials.startsWith(compactQuery)) bump(155);
  if (n.pinyinPlain.includes(normalizedQuery)) bump(145);
  if (n.pinyinCompact.includes(compactQuery)) bump(140);
  if (n.slugCompact.includes(compactQuery)) bump(125);
  for (const alias of n.aliases) {
    if (alias === normalizedQuery) bump(185);
    else if (alias.startsWith(normalizedQuery)) bump(150);
    else if (alias.includes(normalizedQuery)) bump(115);
  }
  for (const alias of n.aliasesCompact) {
    if (alias === compactQuery) bump(180);
    else if (alias.startsWith(compactQuery)) bump(148);
    else if (alias.includes(compactQuery)) bump(112);
  }
  return score;
}

function compareEntries(a: CreatureSearchEntry, b: CreatureSearchEntry): number {
  return (
    a.pinyinPlain.localeCompare(b.pinyinPlain, 'en') ||
    a.title.localeCompare(b.title, 'zh-Hans-CN') ||
    a.id.localeCompare(b.id, 'en')
  );
}

/**
 * Filter and rank the catalogue.
 *
 * - `bái hǔ`, `bai hu`, `baihu`, `bai-hu`, `bh` and `bai-hu` all resolve to 白虎.
 * - `queen mother of the west` resolves through the slug override to 西王母.
 */
export function searchCreatures(
  creatures: CreatureSearchInput[],
  query: string,
  options: SearchOptions = {},
): CreatureSearchEntry[] {
  const entries = toSearchEntries(creatures);
  const category = options.category && options.category !== 'all' ? options.category : '';
  const normalizedQuery = normalizeSearchText(query);
  const scored: Array<{ entry: CreatureSearchEntry; score: number }> = [];

  for (const entry of entries) {
    if (category && entry.category !== category) continue;
    if (!normalizedQuery) {
      scored.push({ entry, score: 0 });
      continue;
    }
    const score = scoreEntry(entry, query);
    if (score > 0) scored.push({ entry, score });
  }

  scored.sort((a, b) => b.score - a.score || compareEntries(a.entry, b.entry));
  return scored.map((item) => item.entry);
}

/** Count entries per taxonomy category. */
export function countByCategory(creatures: CreatureSearchInput[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const entry of toSearchEntries(creatures)) {
    if (!entry.category) continue;
    counts[entry.category] = (counts[entry.category] ?? 0) + 1;
  }
  return counts;
}

function indexLetter(plain: string): string {
  const first = plain.charAt(0);
  return /^[a-z]$/.test(first) ? first.toUpperCase() : '#';
}

/**
 * Alphabetically grouped pinyin index (`bái hǔ -> 白虎` rows) covering the
 * entire collection. Built at build time, so every entry is enumerable.
 */
export function buildPinyinIndex(creatures: CreatureSearchInput[]): PinyinIndexGroup[] {
  const groups = new Map<string, PinyinIndexRow[]>();

  for (const entry of toSearchEntries(creatures)) {
    const plain = entry.pinyinPlain || entry.normalized.pinyinPlain;
    const letter = indexLetter(plain);
    const rows = groups.get(letter) ?? [];
    rows.push({
      id: entry.id,
      slug: entry.slug,
      href: entry.href,
      title: entry.title,
      pinyin: entry.pinyin || plain,
    });
    groups.set(letter, rows);
  }

  return Array.from(groups.keys())
    .sort((a, b) => (a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b, 'en')))
    .map((letter) => ({
      letter,
      rows: (groups.get(letter) ?? []).sort(
        (a, b) =>
          stripTones(a.pinyin).toLowerCase().localeCompare(stripTones(b.pinyin).toLowerCase(), 'en') ||
          a.title.localeCompare(b.title, 'zh-Hans-CN') ||
          a.id.localeCompare(b.id, 'en'),
      ),
    }));
}
