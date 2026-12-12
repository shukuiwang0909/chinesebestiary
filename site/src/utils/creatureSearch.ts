/**
 * Chinese + pinyin search index for the creature catalogue.
 *
 * The same functions run at build time (Astro) and, via the serialized
 * payload, in the browser. Matching is deterministic and dependency free:
 * every query and every candidate term is reduced to a compact, unaccented
 * lowercase form, so `bái hǔ`, `bai hu`, `bai-hu` and `baihu` all hit 白虎.
 */

export interface CreatureSearchRecord {
  id: string;
  zh: string;
  title: string;
  slug: string;
  pinyin: string;
  pinyinPlain: string;
  aliases: string[];
  category: string;
}

interface RawName {
  en?: string;
  zh_cn?: string;
  zh_tw?: string;
  pinyin?: string;
  pinyin_plain?: string;
  alt_names?: string[];
}

export interface CreatureSearchInput {
  id?: string;
  slug?: string;
  zh?: string;
  title?: string;
  pinyin?: string;
  pinyinPlain?: string;
  pinyin_plain?: string;
  aliases?: string[];
  altNames?: string[];
  category?: string;
  name?: RawName;
  taxonomy?: { category?: string };
  data?: CreatureSearchInput;
}

/**
 * Slugs that are not a romanisation of the Chinese name, mapped to the pinyin
 * the entry should be searchable and indexed under.
 */
export const SLUG_PINYIN_OVERRIDES: Record<string, string> = {
  'nine-tailed-fox': 'jiu wei hu',
  'luan-bird': 'luan niao',
  'queen-mother-of-the-west': 'xi wang mu',
};

const COMBINING_MARKS = /[\u0300-\u036f]/g;
const SEPARATORS = /[\s\-_·•'"‘’.,，、\/\\()（）\[\]]+/g;

/** Remove pinyin tone marks and fold ü to u. */
export function stripToneMarks(value: string): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(COMBINING_MARKS, '')
    .replace(/[üǖǘǚǜ]/gi, 'u')
    .normalize('NFC');
}

/** Comparison form: unaccented, lowercase, no spaces or punctuation. */
export function compactForm(value: string): string {
  return stripToneMarks(value).toLowerCase().replace(SEPARATORS, '');
}

/** Normalise a user query with the same rules used for indexed terms. */
export function normalizeQuery(value: string): string {
  return compactForm(value);
}

/** First letter of every pinyin syllable: `bai hu` -> `bh`. */
export function pinyinInitials(pinyin: string): string {
  return String(pinyin ?? '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((syllable) => stripToneMarks(syllable).charAt(0))
    .join('');
}

function dedupe(values: Array<string | undefined | null>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    const text = String(value ?? '').trim();
    if (!text || seen.has(text)) continue;
    seen.add(text);
    out.push(text);
  }
  return out;
}

/** Accepts a plain record or an Astro content-collection entry. */
export function normalizeCreature(input: CreatureSearchInput | null | undefined): CreatureSearchRecord {
  const source: CreatureSearchInput = (input && input.data ? input.data : input) ?? {};
  const name = source.name ?? {};

  const id = String(source.id ?? input?.id ?? source.slug ?? input?.slug ?? '').trim();
  const slug = String(input?.slug ?? source.slug ?? source.id ?? input?.id ?? id).trim();
  const zh = String(name.zh_cn ?? source.zh ?? '').trim();
  const title = String(name.en ?? source.title ?? id).trim();

  const override = SLUG_PINYIN_OVERRIDES[slug] ?? SLUG_PINYIN_OVERRIDES[id];
  const pinyin = String(name.pinyin ?? source.pinyin ?? override ?? '').trim();
  const plainSource = name.pinyin_plain ?? source.pinyinPlain ?? source.pinyin_plain ?? override ?? pinyin;
  const pinyinPlain = stripToneMarks(String(plainSource ?? ''))
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

  const aliases = dedupe([...(name.alt_names ?? []), ...(source.aliases ?? []), ...(source.altNames ?? [])]);
  const category = String(source.taxonomy?.category ?? source.category ?? '').trim();

  return { id, zh, title, slug, pinyin, pinyinPlain, aliases, category };
}

/** Alias kept for readability at call sites. */
export const toCreatureRecord = normalizeCreature;

export interface SearchKey {
  /** Compact, lowercase, unaccented form. */
  key: string;
  /** Base weight; exact hit = 3x, prefix = 2x, substring = 1x. */
  weight: number;
}

/** Every matchable form of one creature, highest weight per distinct key. */
export function buildSearchKeys(record: CreatureSearchRecord): SearchKey[] {
  const weights = new Map<string, number>();

  const add = (value: string | undefined, weight: number) => {
    const key = compactForm(value ?? '');
    if (!key) return;
    const current = weights.get(key) ?? 0;
    if (weight > current) weights.set(key, weight);
  };

  add(record.zh, 100);
  add(record.pinyin, 90);
  add(record.pinyinPlain, 85);
  add(record.title, 75);
  add(record.slug, 70);
  add(pinyinInitials(record.pinyinPlain), 60);
  add(pinyinInitials(record.pinyin), 58);
  for (const alias of record.aliases) add(alias, 65);

  const override = SLUG_PINYIN_OVERRIDES[record.slug] ?? SLUG_PINYIN_OVERRIDES[record.id];
  if (override) {
    add(override, 80);
    add(pinyinInitials(override), 56);
  }

  return [...weights.entries()]
    .map(([key, weight]) => ({ key, weight }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

/** Score one query against one key. 0 means no match. */
export function scoreKey(query: string, key: SearchKey): number {
  if (!query || !key.key) return 0;
  if (key.key === query) return key.weight * 3;
  if (key.key.startsWith(query)) return key.weight * 2;
  if (key.key.includes(query)) return key.weight;
  return 0;
}

export interface CreatureSearchOptions {
  category?: string;
  limit?: number;
}

/** Server-side (build-time) search used by pages and tests. */
export function searchCreatures(
  records: CreatureSearchRecord[],
  query: string,
  options: CreatureSearchOptions = {},
): CreatureSearchRecord[] {
  const target = normalizeQuery(query);
  const scored: Array<{ record: CreatureSearchRecord; score: number }> = [];

  for (const record of records) {
    if (options.category && record.category !== options.category) continue;
    if (!target) {
      scored.push({ record, score: 0 });
      continue;
    }
    let best = 0;
    for (const key of buildSearchKeys(record)) {
      const score = scoreKey(target, key);
      if (score > best) best = score;
    }
    if (best > 0) scored.push({ record, score: best });
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      a.record.zh.localeCompare(b.record.zh, 'zh') ||
      a.record.id.localeCompare(b.record.id),
  );

  const limited = typeof options.limit === 'number' ? scored.slice(0, options.limit) : scored;
  return limited.map((entry) => entry.record);
}

export interface PinyinIndexEntry {
  id: string;
  zh: string;
  title: string;
  pinyin: string;
  pinyinPlain: string;
  category: string;
}

export interface PinyinIndexGroup {
  letter: string;
  entries: PinyinIndexEntry[];
}

/** Alphabetical pinyin index (bái hǔ → 白虎) covering every record. */
export function buildPinyinIndex(records: CreatureSearchRecord[]): PinyinIndexGroup[] {
  const groups = new Map<string, PinyinIndexEntry[]>();

  for (const record of records) {
    const plain = stripToneMarks(record.pinyinPlain || record.pinyin || '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
    const letter = /^[a-z]/.test(plain) ? plain.charAt(0) : '#';
    const entry: PinyinIndexEntry = {
      id: record.id,
      zh: record.zh || record.title,
      title: record.title,
      pinyin: record.pinyin || plain,
      pinyinPlain: plain,
      category: record.category,
    };
    const list = groups.get(letter) ?? [];
    list.push(entry);
    groups.set(letter, list);
  }

  return [...groups.entries()]
    .sort(([a], [b]) => (a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b)))
    .map(([letter, entries]) => ({
      letter,
      entries: entries.sort(
        (a, b) =>
          a.pinyinPlain.localeCompare(b.pinyinPlain, 'en') ||
          a.zh.localeCompare(b.zh, 'zh') ||
          a.id.localeCompare(b.id),
      ),
    }));
}

export interface CreatureSearchEntry {
  id: string;
  zh: string;
  title: string;
  pinyin: string;
  pinyinPlain: string;
  slug: string;
  category: string;
}

export interface CreatureSearchPayload {
  entries: CreatureSearchEntry[];
  keys: Record<string, SearchKey[]>;
  categories: string[];
  pinyinIndex: PinyinIndexGroup[];
}

/** Everything CreatureSearch.astro serialises for the browser. */
export function buildCreatureSearchPayload(sources: CreatureSearchInput[]): CreatureSearchPayload {
  const records = (sources ?? []).map(normalizeCreature).filter((record) => record.id !== '');
  const keys: Record<string, SearchKey[]> = {};
  const categories: string[] = [];

  for (const record of records) {
    keys[record.id] = buildSearchKeys(record);
    if (record.category && !categories.includes(record.category)) categories.push(record.category);
  }

  return {
    entries: records.map((record) => ({
      id: record.id,
      zh: record.zh,
      title: record.title,
      pinyin: record.pinyin,
      pinyinPlain: record.pinyinPlain,
      slug: record.slug,
      category: record.category,
    })),
    keys,
    categories,
    pinyinIndex: buildPinyinIndex(records),
  };
}
