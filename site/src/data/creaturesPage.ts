/**
 * Ordered copy for the /creatures catalogue page.
 *
 * This module is the single source of truth for the page's six sections in
 * their fixed order, its FAQ, its category-browse labels, its continuation
 * links, and the conversion-step labels (tool -> result -> upgrade).
 *
 * It carries no prices: any price the page shows must be rendered elsewhere
 * from the site's plan contract. Category counts are always derived from the
 * creature collection at build time, never written as fixed totals.
 */

import { CATEGORY_LABELS, CATEGORY_ORDER } from '../utils/taxonomy';

export { CATEGORY_LABELS, CATEGORY_ORDER };

/** Minimal creature shape this module needs to derive category counts. */
export interface CatalogueCreature {
  data: {
    taxonomy: {
      category: string;
    };
  };
}

export interface CreaturePageSection {
  id: string;
  heading: string;
  paragraphs: string[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface ContinuationLink {
  href: string;
  label: string;
  description: string;
}

export interface CategoryCount {
  key: string;
  label: string;
  count: number;
}

export interface ConversionStepLabels {
  tool: string;
  result: string;
  upgrade: string;
}

/**
 * The six section headings, in the exact order fixed by the two /creatures
 * rework records. Indexes below refer to these positions.
 */
export const SECTION_HEADINGS = [
  '总目是什么：山海经与这 72 个条目的取舍范围',
  '按类浏览：神兽、凶兽、祥兽、神、异人各多少条',
  '按名称检索与拼音索引（bái hǔ → 白虎）',
  '每个条目包含什么：原文、译文、历史图、跑团数值',
  '从这里继续：星图、四凶四灵、故事与名字生成器',
  '常见问题：山海经是什么、条目收录标准',
] as const;

export type SectionHeading = (typeof SECTION_HEADINGS)[number];

/**
 * Derive per-category counts from the live collection. Keys and labels follow
 * the shared taxonomy so the page never drifts from the content model.
 */
export function deriveCategoryCounts(
  creatures: ReadonlyArray<CatalogueCreature>,
): CategoryCount[] {
  const totals = new Map<string, number>();
  for (const creature of creatures) {
    const key = creature.data.taxonomy.category;
    totals.set(key, (totals.get(key) ?? 0) + 1);
  }
  return CATEGORY_ORDER.map(key => ({
    key,
    label: CATEGORY_LABELS[key] ?? key,
    count: totals.get(key) ?? 0,
  }));
}

/** Render the derived counts as a single readable browse line. */
export function buildCategoryBrowseLine(
  counts: ReadonlyArray<CategoryCount>,
): string {
  return counts.map(c => `${c.label} ${c.count} 条`).join(' · ');
}

/** Continuation links that carry a single entry back into the wider bestiary. */
export const CONTINUATION_LINKS: ContinuationLink[] = [
  {
    href: '/constellation/',
    label: '星图 Constellation Map',
    description: '把整个总目摊成一张关系连线图，看清哪些条目彼此相连。',
  },
  {
    href: '/four-divine/',
    label: '四灵 Four Divine',
    description: '麒麟、凤凰、龟、龙——仁政临世的四种祥瑞。',
  },
  {
    href: '/four-perils/',
    label: '四凶 Four Perils',
    description: '混沌、穷奇、梼杌、饕餮——被放逐到四方的四种恶。',
  },
  {
    href: '/stories/',
    label: '故事 Stories',
    description: '从条目走进完整的叙事，看神话如何被讲出来。',
  },
  {
    href: '/name-generator/',
    label: '名字生成器 Name Generator',
    description: '按五行与意象，为角色取一个中文神兽名。',
  },
];

/**
 * Conversion-step labels describing the intended journey:
 * land on the tool -> use it -> see a result -> offered the upgrade.
 * Deliberately price-free; pricing is rendered from the plan contract.
 */
export const CONVERSION_STEP_LABELS: ConversionStepLabels = {
  tool: '先挑一只：用名称或拼音检索总目',
  result: '看到结果：原文、译文、历史图与跑团数值',
  upgrade: '想更深入：解锁完整图鉴与跑团扩展',
};

/** FAQ items. Kept separate so the page can render them as an accordion. */
export const FAQ_ITEMS: FaqItem[] = [
  {
    question: '山海经是什么？',
    answer:
      '《山海经》(Classic of Mountains and Seas) 是先秦至汉代逐步成书的中国地理博物志，以山川为序，记录神祇、异兽、异人与草木矿物。它既是 classic of mountains and seas creatures 的源头，也是后世 chinese mythology creatures list 的底本。',
  },
  {
    question: '条目收录标准是什么？为什么是这 72 条？',
    answer:
      '收录以山海经原文可考为第一条；其次要求在图像或神话中形象独立；再次要求条目之间能互相引证、连线成网。这是一份取舍过的 shan hai jing creatures list，而不是全文照搬。',
  },
  {
    question: '拼音索引怎么用？（bái hǔ → 白虎）',
    answer:
      '用拼音检索即可，声调可有可无：输入 bái hǔ 得到 白虎，输入 hu 列出拼音含 hu 的全部条目。这是真正的 chinese mythical creatures by name——只记得读音，也能按名字找到条目。',
  },
  {
    question: '名称与读音可靠吗？',
    answer:
      '每个名称都标注拼音与威妥玛拼写，原文段落取自山海经或条目实际所引古籍。不同古籍对同一异兽的记载可能互相矛盾，我们并列呈现并注明出处，让读者自行判断。',
  },
  {
    question: '这就是一份完整的 chinese mythology creatures list 吗？',
    answer:
      '部分是。本页以山海经为主体，同时收入少量进入 chinese mythology creatures list 的核心人物（如女娲、蚩尤、刑天）。凡不属于山海经者，条目内会标明真实出处。',
  },
];

/**
 * Build all six sections in the required order. Category counts are computed
 * from the passed collection, so no total is ever hardcoded here.
 */
export function buildPageSections(
  creatures: ReadonlyArray<CatalogueCreature>,
): CreaturePageSection[] {
  const counts = deriveCategoryCounts(creatures);
  const total = counts.reduce((sum, c) => sum + c.count, 0);

  return [
    {
      id: 'overview',
      heading: SECTION_HEADINGS[0],
      paragraphs: [
        '《山海经》(Classic of Mountains and Seas) 是这批条目的骨架：一部以山川为序、把神祇、异兽、异人与草木矿物一并记下的先秦博物志。本页把它整理成一份可检索的 classic of mountains and seas creatures 总目。',
        '所谓“72 条”并非山海经的全部，而是我们当前的取舍范围：以原文确有其名者为主，再收入少量却绕不开的 Chinese mythology 人物（如女娲、蚩尤、刑天）。这使本页既是 shan hai jing creatures list 的主干，也保留了成网所需的故事人物。',
        '取舍遵循三条：原文可考、形象独立、彼此可证。凡不属于山海经的条目，都会在详情页标明实际出处。',
      ],
    },
    {
      id: 'browse',
      heading: SECTION_HEADINGS[1],
      paragraphs: [
        `当前总目共 ${total} 条，按类分布如下：`,
        buildCategoryBrowseLine(counts),
        '类别取自共享 taxonomy：神兽、凶兽、祥兽、神、异人，另有少量混合异兽。这些数字由藏品实时统计得出，不写死。',
      ],
    },
    {
      id: 'search',
      heading: SECTION_HEADINGS[2],
      paragraphs: [
        '检索框接受两种输入：中文名或拼音（声调可有可无）。输入 bái hǔ 会命中 白虎；输入 hu 会列出拼音含 hu 的全部条目。',
        '这是一份真正的 chinese mythical creatures by name 索引——按名字进入，而不是逐页翻找。索引按拼音首字母分组，每个条目一键直达详情页。',
        '不确定汉字就用拼音；只记得英文译名就用 English 名搜索。名称、别名、拼音与威妥玛拼写都会参与匹配。',
      ],
    },
    {
      id: 'anatomy',
      heading: SECTION_HEADINGS[3],
      paragraphs: [
        '每个条目尽量保持同一副骨架，让读者从原文一路走到“可以拿去用”：',
        '原文 — 摘自《山海经》（或条目实际所引古籍）的段落，附篇章出处。',
        '译文 — 现代汉语与英文对照的直译，专名保留拼音读法。',
        '历史图 — 明清刻本或馆藏文物的公有领域插图，注明底本。',
        '跑团数值 — D&D 5E 的 CR、属性与招牌能力，随插随用。',
      ],
    },
    {
      id: 'continue',
      heading: SECTION_HEADINGS[4],
      paragraphs: [
        '读完一个条目，最自然的下一步往往是被它带到别处——一张更大的关系网，或一段更完整的故事。下面这些去处把单个条目接回整座图鉴：',
      ],
    },
    {
      id: 'faq',
      heading: SECTION_HEADINGS[5],
      paragraphs: [
        '收录、分类、读音、出处——最常被问到的几个问题，答案都在下面。',
      ],
    },
  ];
}
