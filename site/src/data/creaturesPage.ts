import { CATEGORY_LABELS, CATEGORY_ORDER } from '../utils/taxonomy';

export const sourceChangeRecords = [
  'strat-2026-12-11-929f4750',
  'strat-2026-12-11-486e3768',
] as const;

export type CreaturesSectionId =
  | 'overview'
  | 'categories'
  | 'search'
  | 'entry-contents'
  | 'continue'
  | 'faq';

export interface CreaturesPageSection {
  id: CreaturesSectionId;
  heading: string;
  paragraphs: readonly string[];
}

export const CREATURES_SECTION_HEADINGS = [
  '总目是什么：山海经与这 72 个条目的取舍范围',
  '按类浏览：神兽、凶兽、祥兽、神、异人各多少条',
  '按名称检索与拼音索引（bái hǔ → 白虎）',
  '每个条目包含什么：原文、译文、历史图、跑团数值',
  '从这里继续：星图、四凶四灵、故事与名字生成器',
  '常见问题：山海经是什么、条目收录标准',
] as const;

export const creaturesSections: readonly CreaturesPageSection[] = [
  {
    id: 'overview',
    heading: CREATURES_SECTION_HEADINGS[0],
    paragraphs: [
      '《山海经》不是一本按现代分类编成的动物志，而是一部把山川、神灵、异兽、草木与方国编在同一套地理秩序里的古代文本。本页先说明总目是什么，也说明一个关于 classic of mountains and seas creatures 的站内目录为什么需要明确取舍。',
      '这里的“总目”不是把《山海经》全文逐条搬来，而是围绕可独立检索、可对读原文、可配历史图像、可整理跑团数值的条目建立目录。标题中的数量表示当前站内收录范围；具体条目仍以 creatures 集合为准，不从文案里另行写死。',
      '取舍的目标是让一个条目既能回到经典章节，又能被今天的读者按名称找到。目录保留《山海经》的核心材料，也吸收少量与四灵、四凶、星图叙事关系紧密的早期神话人物；凡属后世改写或现代再创作，条目内部会说明层次。',
    ],
  },
  {
    id: 'categories',
    heading: CREATURES_SECTION_HEADINGS[1],
    paragraphs: [
      '分类标签沿用站内 taxonomy：神兽、凶兽、祥兽、神、异人；若集合中出现混合异兽，页面也应如实显示。分类不是给神话设一道僵硬边界，而是帮助读者快速决定从哪里开始。',
      '每个分类的条数不在本模块写成固定整数。页面渲染时应从 creatures 集合按 taxonomy.category 汇总，再把结果交给分类标签、目录锚点和按类浏览模块。',
      '这样，当新增、合并或调整条目时，按类浏览处的数量会随集合更新，不会出现文案与目录不一致。分类标签负责可读性，集合负责真实数量。',
    ],
  },
  {
    id: 'search',
    heading: CREATURES_SECTION_HEADINGS[2],
    paragraphs: [
      '检索区要同时接受英文名、中文名、拼音、拼音无声调写法与别名。拼音索引示例固定为 bái hǔ → 白虎；读者也可以只输入 bai hu、Bai Hu、白虎，或从分类入口进入。',
      '对寻找 chinese mythical creatures by name 的读者，名称与拼音索引比长段落更直接：先给出匹配结果，再让读者打开条目核对原文与异名。',
      '检索是转化顺序的第一步：访客落在工具上，使用工具，得到结果；结果出现之后，页面才展示升级方案。工具本身保持可见，不能把搜索框藏到长篇说明下面。',
    ],
  },
  {
    id: 'entry-contents',
    heading: CREATURES_SECTION_HEADINGS[3],
    paragraphs: [
      '一个完整条目把原文、译文、历史图与跑团数值分开呈现，让读者知道哪一句来自经典、哪一段是本站新译、哪一张图是后世想象、哪一组数值是桌面游戏改编。',
      '历史图只在版权与出处清楚时使用；跑团数值标明为 SRD 5.1 兼容的改编资料，不冒充古典文本的一部分。这样，读者既能把条目当阅读材料，也能把它当作桌面参考。',
      '每个条目还保留章节出处、异名、分类、元素、文化引用和相关条目，便于从单页继续追踪星图与故事。读者先得到一次完整结果，再决定是否升级或继续探索。',
    ],
  },
  {
    id: 'continue',
    heading: CREATURES_SECTION_HEADINGS[4],
    paragraphs: [
      '读完一个条目后，读者可以继续去星图看关系，去四凶与四灵看组合，去故事页看叙事，或去名字生成器寻找可用名称。每个出口都应有清楚标签，避免把读者困在单一目录页。',
      '这些出口不抢检索工具的主位：先完成一次查找与阅读，再给下一步探索。对第一次到访的人，先找到名称；对已经读完条目的人，再提供星图、组合与生成器。',
      '升级入口也遵循同一顺序：工具 → 结果 → 升级；方案选项由站点 plan contract 提供，本模块只保存步骤标签与放置说明。',
      '相关条目之间保留自然互链，方便从目录直接进入阅读路径；例如水神共工（[gonggong](/creatures/gonggong/)）与九首相柳、女娲补天等条目按故事关系互相指引。',
    ],
  },
  {
    id: 'faq',
    heading: CREATURES_SECTION_HEADINGS[5],
    paragraphs: [
      '常见问题放在页尾，回答读者在检索、阅读与使用条目时最常遇到的基础问题。问题顺序按实际使用路径排列：先认识《山海经》，再理解收录标准，最后处理译文与跑团资料。',
    ],
  },
];

export interface CreaturesFaqItem {
  question: string;
  answer: string;
}

export const creaturesFaq: readonly CreaturesFaqItem[] = [
  {
    question: '山海经是什么？',
    answer:
      '《山海经》是中国古代一部以山川地理为骨架、汇集神灵、异兽、草木、方国与神话叙事的文本。它不是现代意义上的动物志，也不是单一作者写成的统一著作；不同篇章形成于不同年代，材料层次复杂。本站把《山海经》当作可对读的经典来源，同时明确区分经文、注释、后世传说与现代改编。',
  },
  {
    question: '这些条目如何收录？',
    answer:
      '收录标准看三件事：是否有可追溯的经典或早期文本依据；是否能形成独立条目并说明出处；是否与本站的星图、四凶四灵、故事或名称检索有清楚关系。一个条目可以不是《山海经》正文中唯一出现的生物，但必须标明它来自哪一层材料。纯现代小说设定会说明为现代再创作，不混入古典引文。',
  },
  {
    question: '为什么说这里是 shan hai jing creatures list，而不是全文索引？',
    answer:
      '因为本站按可检索条目组织内容，而不是把《山海经》每一句、每一座山、每一种草木都拆成独立页面。这样读者能先从 shan hai jing creatures list 进入熟悉的名称，再沿原文、译文、历史图、跑团数值和相关条目继续阅读。全文研究仍应回到版本与注释，本站提供的是面向读者的目录与入口。',
  },
  {
    question: '怎样按名称或拼音找到条目？',
    answer:
      '在检索框输入英文名、中文名、拼音或别名即可；拼音索引示例是 bái hǔ → 白虎。对不熟悉汉字输入的读者，可以先试无声调拼音，如 bai hu；对不熟悉拼音的读者，可以直接粘贴中文名或输入英文名。若一次匹配不到，再尝试分类入口或减少筛选条件。',
  },
  {
    question: '本站与 chinese mythology creatures list 有什么关系？',
    answer:
      '本站是一份以《山海经》为核心、同时连接四灵、四凶、星图与故事的中国神话生物目录。它可以帮助整理 chinese mythology creatures list，但不会把后世小说、游戏或影视中的每个再创作都当作古典条目收录；凡属后世材料，条目会尽量标明来源与层次。',
  },
  {
    question: '英文译文是历史译本吗？',
    answer:
      '不是。页面中的英文译文是为本站制作的现代译文，并与原文、章节出处和必要注释放在一起。读者应把译文当作理解入口，而不是替代原文；涉及异文、疑难词或后世附会时，条目会尽量说明。',
  },
  {
    question: '跑团数值可以直接用于游戏吗？',
    answer:
      '可以，但要把它当作桌面改编资料，而不是经典文本的原始数据。条目中的数值以 SRD 5.1 兼容为目标，方便主持人改编遭遇；挑战等级、能力和动作都应按自己的桌面调整。历史图与跑团数值都要和经典引文分开阅读。',
  },
];

export type ConversionStepId = 'tool' | 'result' | 'upgrade';

export interface ConversionStep {
  id: ConversionStepId;
  label: string;
  detail: string;
}

export const conversionSteps: readonly ConversionStep[] = [
  {
    id: 'tool',
    label: '检索工具',
    detail: '访客先看到名称、拼音与分类检索工具，并知道它可以立即使用。',
  },
  {
    id: 'result',
    label: '匹配结果',
    detail: '提交检索后先显示匹配条目与简短说明，让读者打开完整条目。',
  },
  {
    id: 'upgrade',
    label: '结果后的升级方案',
    detail: '结果出现之后再展示升级选项；方案信息由站点 plan contract 渲染，本模块不保存方案金额。',
  },
];

export const conversionStepLabels: Record<ConversionStepId, string> = {
  tool: '检索工具',
  result: '匹配结果',
  upgrade: '结果后的升级方案',
};

export const upgradePlacement = {
  after: 'result',
  source: 'plan-contract',
} as const;

export interface ContinuationLink {
  label: string;
  href: string;
  description: string;
}

export const continuationLinks: readonly ContinuationLink[] = [
  {
    label: '星图',
    href: '/constellation/',
    description: '沿关系边查看共享故事、相关条目与对战关系。',
  },
  {
    label: '四凶',
    href: '/four-perils/',
    description: '把凶兽组合放回经典与后世叙述中的对照位置。',
  },
  {
    label: '四灵',
    href: '/four-divine/',
    description: '从祥瑞组合进入四灵的来源、领域与图像。',
  },
  {
    label: '故事',
    href: '/stories/',
    description: '阅读带原文引用的英文重述与相关生物链接。',
  },
  {
    label: '名字生成器',
    href: '/name-generator/',
    description: '从名称、音节与意象出发寻找可用的角色名。',
  },
];

export const CATEGORY_COUNT_SOURCE = 'creatures-collection' as const;

export interface CategoryLabelDescriptor {
  category: string;
  label: string;
  countSource: typeof CATEGORY_COUNT_SOURCE;
}

export const creatureCategoryLabels: readonly CategoryLabelDescriptor[] =
  CATEGORY_ORDER.map((category) => ({
    category,
    label: CATEGORY_LABELS[category] ?? category,
    countSource: CATEGORY_COUNT_SOURCE,
  }));

export interface CategoryCountPlaceholder {
  category: string;
  label: string;
  countSource: typeof CATEGORY_COUNT_SOURCE;
  countFrom: 'creatures';
}

export const categoryCountPlaceholders: readonly CategoryCountPlaceholder[] =
  CATEGORY_ORDER.map((category) => ({
    category,
    label: CATEGORY_LABELS[category] ?? category,
    countSource: CATEGORY_COUNT_SOURCE,
    countFrom: 'creatures',
  }));

export interface CreatureCollectionEntry {
  data?: {
    taxonomy?: {
      category?: string | null;
    } | null;
  } | null;
}

export interface DerivedCategoryCount {
  category: string;
  label: string;
  count: number;
  countSource: typeof CATEGORY_COUNT_SOURCE;
}

export function deriveCategoryCounts(
  entries: readonly CreatureCollectionEntry[],
): readonly DerivedCategoryCount[] {
  const counts = new Map<string, number>();

  for (const entry of entries) {
    const category = entry.data?.taxonomy?.category;
    if (!category) continue;
    counts.set(category, (counts.get(category) ?? 0) + 1);
  }

  const knownCategories = new Set<string>(CATEGORY_ORDER);
  const orderedCategories = [
    ...CATEGORY_ORDER,
    ...[...counts.keys()].filter((category) => !knownCategories.has(category)),
  ];

  return orderedCategories
    .filter((category) => counts.has(category))
    .map((category) => ({
      category,
      label: CATEGORY_LABELS[category] ?? category,
      count: counts.get(category) ?? 0,
      countSource: CATEGORY_COUNT_SOURCE,
    }));
}
