export const HOMEPAGE_SEARCH_HREF = '/creatures/' as const;
export const HOMEPAGE_XINGXING_HREF = '/creatures/xingxing/' as const;

export interface HomepageLink {
  label: string;
  href: string;
  description: string;
}

export interface HomepageFeature {
  label: string;
  description: string;
  href?: string;
}

export interface HomepageFaqItem {
  question: string;
  answer: string;
}

export interface XingxingWorkedExample {
  nameEn: string;
  nameZh: string;
  pinyin: string;
  sourceChapterZh: string;
  sourceChapterEn: string;
  sourcePassageLocation: string;
  originalText: string;
  englishTranslation: string;
  readingGuide: readonly string[];
  entryHref: string;
  storyHref: string;
}

export type HomepageSectionId =
  | 'first-screen-answer'
  | 'scope-and-sources'
  | 'xingxing-example'
  | 'differentiators'
  | 'how-to-start'
  | 'faq';

interface HomepageSectionBase {
  id: HomepageSectionId;
  heading: string;
  paragraphs: readonly string[];
  links?: readonly HomepageLink[];
}

export interface FirstScreenAnswerSection extends HomepageSectionBase {
  id: 'first-screen-answer';
}

export interface ScopeAndSourcesSection extends HomepageSectionBase {
  id: 'scope-and-sources';
  volumes: readonly string[];
  sourceNotes: readonly string[];
}

export interface XingxingExampleSection extends HomepageSectionBase {
  id: 'xingxing-example';
  example: XingxingWorkedExample;
}

export interface DifferentiatorsSection extends HomepageSectionBase {
  id: 'differentiators';
  features: readonly HomepageFeature[];
}

export interface HowToStartSection extends HomepageSectionBase {
  id: 'how-to-start';
  entries: readonly HomepageLink[];
  categoryLinks: readonly HomepageLink[];
}

export interface HomepageFaqSection extends HomepageSectionBase {
  id: 'faq';
  faqs: readonly HomepageFaqItem[];
}

export type HomepageAnswerSection =
  | FirstScreenAnswerSection
  | ScopeAndSourcesSection
  | XingxingExampleSection
  | DifferentiatorsSection
  | HowToStartSection
  | HomepageFaqSection;

export const homepageCategoryLinks = [
  {
    label: 'The Four Perils 四凶',
    href: '/four-perils/',
    description: 'Taotie, Hundun, Qiongqi, and Taowu: the exiled villains and their Shanhaijing beast forms.',
  },
  {
    label: 'The Four Divine 四灵',
    href: '/four-divine/',
    description: 'Qilin, Fenghuang, Tortoise, and Dragon: the benevolent quartet from the Book of Rites.',
  },
  {
    label: 'The Four Symbols 四象',
    href: '/four-symbols/',
    description: 'Azure Dragon, Vermilion Bird, White Tiger, and Black Warrior: guardians of the four directions.',
  },
] as const satisfies readonly HomepageLink[];

export const homepageStartLinks = [
  {
    label: 'Bestiary search tool',
    href: HOMEPAGE_SEARCH_HREF,
    description: 'Search all 72 creatures by name, pinyin, Chinese characters, or alternate name, then open each entry for original text, translation, and 5E stat block.',
  },
  {
    label: 'Browse by volume',
    href: '/creatures/#volume-overview',
    description: 'See how many entries come from each Shanhaijing volume and jump to the volume tables.',
  },
  {
    label: 'Volume-grouped table',
    href: '/creatures/#volume-table',
    description: 'Open every creature row directly from the volume-grouped table.',
  },
  ...homepageCategoryLinks,
] as const satisfies readonly HomepageLink[];

export const homepageAnswerSections = [
  {
    id: 'first-screen-answer',
    heading: 'Chinesebestiary in one line: a searchable 72-entry Chinese bestiary',
    paragraphs: [
      'At chinesebestiary.com, the chinese bestiary is a searchable, citable guide to 72 entries from the Classic of Mountains and Seas (Shanhaijing 山海经). Each entry pairs the original Chinese passage with a fresh English translation, a source chapter, and, where supplied, a D&D 5E stat block.',
      'Use the bestiary search tool to find any of the 72 creatures by English name, pinyin, Chinese characters, or alternate name, then open the entry for its original text, translation, and tabletop reference.',
    ],
    links: [
      {
        label: 'Bestiary search tool: 72 creatures',
        href: HOMEPAGE_SEARCH_HREF,
        description: 'Find creatures by name, pinyin, Chinese characters, or alternate name.',
      },
      {
        label: 'Worked example: Xingxing 狌狌 / 猩猩',
        href: HOMEPAGE_XINGXING_HREF,
        description: 'Open the xingxing entry for original text, translation, and 5E stat block.',
      },
    ],
  },
  {
    id: 'scope-and-sources',
    heading: 'Scope and sources: which Shanhaijing volumes are covered',
    paragraphs: [
      'Scope follows the existing catalogue rule: an entry is included when it has a locatable early chapter and at least one passage that can be quoted and translated. Entries whose fullest source is later than the Shanhaijing are kept but marked as later material.',
      'The catalogue groups entries by the volume of the Classic of Mountains and Seas where each passage is quoted. The site uses the Shanhaijing volumes listed below and files non-Shanhaijing early texts under 其他早期文献 rather than pretending they belong to a Shanhaijing volume.',
      'Original Chinese text comes from the chapter citation and passages recorded in each creature entry. English translations are original translations made for this site, not historical translations; notes distinguish classical wording from later stories and modern interpretation. The repository does not name an individual translator.',
    ],
    volumes: [
      '南山经',
      '西山经',
      '北山经',
      '东山经',
      '中山经',
      '海外南经',
      '海外西经',
      '海外北经',
      '海外东经',
      '海内南经',
      '海内西经',
      '海内北经',
      '海内东经',
      '大荒东经',
      '大荒南经',
      '大荒西经',
      '大荒北经',
      '海内经',
      '其他早期文献',
    ],
    sourceNotes: [
      'Creature entries keep chapter_zh, chapter_en, and quoted passages beside the translation.',
      'The xingxing example is filed under 山海经 · 南次三经 and cites 礼记 · 曲礼上 for the later Book of Rites line.',
      'The site citation policy is linked from About and Sources at /about/.',
    ],
    links: [
      {
        label: 'Volume overview',
        href: '/creatures/#volume-overview',
        description: 'See the volume groups used by the 72-entry catalogue.',
      },
      {
        label: 'How volume citations work',
        href: '/creatures/#volume-citations',
        description: 'Read how the broad volume group and exact chapter citation are shown together.',
      },
      {
        label: 'About and Sources',
        href: '/about/',
        description: 'Read the site citation and source policy.',
      },
    ],
  },
  {
    id: 'xingxing-example',
    heading: 'A verifiable example: xingxing 狌狌 (written 猩猩 in the entry)',
    paragraphs: [
      'The worked example is the xingxing 狌狌, a white-eared ape of the southern mountains. The repository entry spells the creature 猩猩 and files the basic Shanhaijing passage under 南次三经, Mount Mao.',
    ],
    example: {
      nameEn: 'Xingxing',
      nameZh: '狌狌 / 猩猩',
      pinyin: 'xīng xīng',
      sourceChapterZh: '山海经 · 南次三经 / 礼记 · 曲礼上',
      sourceChapterEn: 'Classic of the Mountains: South, Part III; Book of Rites, Summary of the Rules of Propriety',
      sourcePassageLocation: 'Classic of the Mountains: South, Part III (南次三经), Mount Mao — the basic Shanhaijing entry.',
      originalText: '有兽焉，其状如禺，而白耳，伏行人走，其名曰猩猩，食之善走。',
      englishTranslation: 'There is a beast shaped like a禺 (a long-tailed ape), with white ears. It moves on all fours but can run on two legs like a person. It is called Xingxing; eating it makes one run fast.',
      readingGuide: [
        'Start with the chapter citation: 山海经 · 南次三经 (Classic of the Mountains: South, Part III), Mount Mao, where the repository files this Shanhaijing passage.',
        'Read the original Chinese beside the English: 禺 describes the ape-like body, 白耳 the white ears, 伏行 the four-legged movement, and 人走 the two-legged run.',
        'Notice the final formula, 食之善走: eating it is said to make a person run fast. That pharmacological note belongs to the classical entry, not to modern adaptation.',
        'Keep the layers separate: the Book of Rites line 猩猩能言，不离禽兽 and the wine-trap story are later or commentary traditions, not part of the basic 南次三经 passage.',
        'The full entry adds source notes, related links, and a D&D 5E stat block; the wine-trap narrative is linked from the story page.',
      ],
      entryHref: HOMEPAGE_XINGXING_HREF,
      storyHref: '/stories/xingxing-the-wine-trap/',
    },
    links: [
      {
        label: 'Open the xingxing entry',
        href: HOMEPAGE_XINGXING_HREF,
        description: 'Original text, English translation, source notes, related links, and 5E stat block.',
      },
      {
        label: 'Read the xingxing wine-trap story',
        href: '/stories/xingxing-the-wine-trap/',
        description: 'The later name-knowing ape narrative preserved in Tang-Song miscellany.',
      },
    ],
  },
  {
    id: 'differentiators',
    heading: 'What makes this bestiary different',
    paragraphs: [
      'The catalogue does more than list names: it keeps the source, the reading, the imagery, and tabletop reference material on the same entry page.',
    ],
    features: [
      {
        label: 'D&D 5E stat blocks',
        description: 'Selected entries include playable D&D 5E reference blocks adapted from the SRD 5.1 (CC-BY-4.0); they are tabletop interpretations, not classical text.',
        href: '/creatures/#entry-anatomy',
      },
      {
        label: 'Name generator',
        description: 'Generate xianxia-style names, sect names, sword names, and fox-spirit names from the same mythological vocabulary.',
        href: '/name-generator/',
      },
      {
        label: 'Creature versus',
        description: 'Beast battles argued from the original texts, pitting creatures such as Taotie and the nine-tailed fox.',
        href: '/versus/',
      },
    ],
  },
  {
    id: 'how-to-start',
    heading: 'How to start searching',
    paragraphs: [
      'Open the bestiary search tool to find all 72 creatures by English name, pinyin, Chinese characters, or alternate name. Try bái hǔ, bai hu, or 白虎.',
      'From the same catalogue, browse by-volume entries grouped by Shanhaijing volume, or jump straight to the existing category entries for the Four Perils, Four Divine, and Four Symbols.',
    ],
    entries: homepageStartLinks,
    categoryLinks: homepageCategoryLinks,
  },
  {
    id: 'faq',
    heading: 'FAQ: citation, translations, and verification',
    paragraphs: [
      'These answers cover the questions readers ask when citing or checking an entry.',
    ],
    faqs: [
      {
        question: 'Can I cite this bestiary?',
        answer: 'Yes. Each entry is built around a chapter citation and a quoted passage, and the site citation policy is on /about/. Cite the original chapter and the translation together with the entry URL; do not present the modern translation as a historical one.',
      },
      {
        question: 'Who made the translations?',
        answer: 'The English translations are original translations made for this site, not historical translations. The repository does not name an individual translator; notes and source citations help distinguish the classical wording from later stories and modern interpretation.',
      },
      {
        question: 'How are entries verified?',
        answer: 'An entry is included when it has a locatable chapter and a passage that can be quoted. The catalogue keeps the source chapter and original text beside the translation and marks later layers, such as Book of Rites or Tang-Song miscellany, instead of blending them into the classic.',
      },
    ],
  },
] as const satisfies readonly HomepageAnswerSection[];

export const homepageAnswer = {
  sections: homepageAnswerSections,
  categoryLinks: homepageCategoryLinks,
  startLinks: homepageStartLinks,
  searchHref: HOMEPAGE_SEARCH_HREF,
  xingxingHref: HOMEPAGE_XINGXING_HREF,
} as const;
