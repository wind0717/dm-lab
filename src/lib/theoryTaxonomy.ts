// ============================================================
// 理论基础 · 知识分类数据层
// ============================================================
//
// 旧结构：四个平级讲义页（数学基础 / 信息论 / GINI / 模型思维），
//         知识点按"章节"堆放，学生很难回答「熵和 GINI 什么关系」
//         「这个公式该去哪个实验验证」。
//
// 新结构：按「认知依赖」重组成 5 个知识组 → 26 个概念。
//         每个概念都带三件事：一句话定义、生活类比、去哪验证；
//         并能通过 reading 精准回到原讲义的对应小节（一个都没删）。
//
// 这里只放数据与检索逻辑，不 import 任何组件，保证可被测试直接校验。
// ============================================================

import type { PageId } from '@/App'

/** 知识组：按"先懂什么、再懂什么"排序，而不是按教材章节 */
export type GroupId = 'representation' | 'probability' | 'geometry' | 'information' | 'modeling'

/** 难度：1 入门（必须掌握） / 2 进阶（理解算法要用） / 3 拓展（选学、偏数学） */
export type Difficulty = 1 | 2 | 3

/** 讲义页签（不含新增的知识地图与随堂测） */
export const THEORY_READ_TABS = ['math', 'info', 'gini', 'model'] as const
export type TheoryReadTab = (typeof THEORY_READ_TABS)[number]

/** 讲义小节锚点：与四个讲义页里 <div id="..."> 一一对应 */
export const THEORY_ANCHORS = [
  'math-prob', 'math-vector', 'math-distance', 'math-matrix', 'math-bayes', 'math-cov',
  'info-ball', 'info-split', 'info-weather', 'info-kl', 'info-gainratio',
  'gini-gini', 'gini-curves',
  'model-types', 'model-gd', 'model-biasvar', 'model-cv', 'model-pca',
] as const
export type TheoryAnchor = (typeof THEORY_ANCHORS)[number]

export interface TheoryGroup {
  id: GroupId
  index: string
  name: string
  question: string
  desc: string
  /** 静态 tailwind 类串（写全名，便于 JIT 扫描） */
  chip: string
  accent: string
  dot: string
}

export interface VerifyLink {
  label: string
  page: PageId
  subTab?: string
}

export interface ReadingLink {
  tab: TheoryReadTab
  anchor: TheoryAnchor
  label: string
}

export interface TheoryConcept {
  id: string
  name: string
  en?: string
  group: GroupId
  level: Difficulty
  /** 一句话定义：不绕弯、不堆术语 */
  oneLiner: string
  /** 生活类比：面向零基础，尽量用校园 / 生活场景 */
  analogy: string
  /** 公式直觉：纯文本，下标用 Unicode，避免渲染依赖 */
  formula?: string
  /** 为什么本课要学它、在哪个算法里真正用到 */
  why: string
  /** 最常见的一个误区 */
  pitfall: string
  keywords: string[]
  related: string[]
  verify: VerifyLink[]
  reading: ReadingLink
  /** Manim 动画 id，见 src/lib/animClips.ts */
  clipIds?: string[]
}

export const THEORY_GROUPS: TheoryGroup[] = [
  {
    id: 'representation',
    index: '01',
    name: '数据长什么样',
    question: '一张表在算法眼里是什么？',
    desc: '先把数据的"形状"说清楚：行、列、类型、量纲。这一组不过关，后面所有公式都是空中楼阁。',
    chip: 'border-stone-300 bg-stone-100 text-stone-700',
    accent: 'border-stone-300 bg-stone-50',
    dot: 'bg-stone-500',
  },
  {
    id: 'probability',
    index: '02',
    name: '概率与不确定性',
    question: '怎么描述"随机"和"有多大把握"？',
    desc: '从抛硬币到基础概率，建立"用数字描述不确定"的直觉，为熵、朴素贝叶斯和模型评估打底。',
    chip: 'border-amber-300 bg-amber-50 text-amber-800',
    accent: 'border-amber-200 bg-amber-50/60',
    dot: 'bg-amber-500',
  },
  {
    id: 'geometry',
    index: '03',
    name: '相似度与距离',
    question: '怎么判断两条数据"像不像"？',
    desc: '把样本看成空间里的点，用距离或夹角量化相似性——kNN、K-Means、PCA 共用这套语言。',
    chip: 'border-emerald-300 bg-emerald-50 text-emerald-800',
    accent: 'border-emerald-200 bg-emerald-50/60',
    dot: 'bg-emerald-500',
  },
  {
    id: 'information',
    index: '04',
    name: '信息与不纯度',
    question: '怎么衡量"一袋数据有多乱"？',
    desc: '熵、互信息、信息增益、增益率、GINI、交叉熵——决策树选分裂和逻辑回归定损失的同一套尺子。',
    chip: 'border-indigo-300 bg-indigo-50 text-indigo-800',
    accent: 'border-indigo-200 bg-indigo-50/60',
    dot: 'bg-indigo-500',
  },
  {
    id: 'modeling',
    index: '05',
    name: '模型怎么学与怎么评',
    question: '模型是怎么练出来的、怎么知道它靠不靠谱？',
    desc: '梯度下降负责"练"，偏差-方差和交叉验证负责"评"，PCA 负责在维度太高时先减负。',
    chip: 'border-violet-300 bg-violet-50 text-violet-800',
    accent: 'border-violet-200 bg-violet-50/60',
    dot: 'bg-violet-500',
  },
]

export const DIFFICULTY_META: Record<Difficulty, { label: string; chip: string }> = {
  1: { label: '入门', chip: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  2: { label: '进阶', chip: 'border-amber-200 bg-amber-50 text-amber-700' },
  3: { label: '拓展', chip: 'border-stone-300 bg-stone-100 text-stone-600' },
}

export const THEORY_CONCEPTS: TheoryConcept[] = [
  // ── 01 数据长什么样 ────────────────────────────────────────
  {
    id: 'table-matrix',
    name: '表格 ↔ 矩阵',
    en: 'Data Matrix',
    group: 'representation',
    level: 1,
    oneLiner: '一张 Excel 表就是矩阵 X：一行一个样本，一列一个特征，答案单独放在 y 里。',
    analogy: '成绩表：每行一个学生、每列一门课。算法读表时不认表头，只认"第几行第几列的数字"。',
    formula: 'X ∈ ℝ^(n×d)，n = 样本数，d = 特征数；y = 每行的标签',
    why: '六个模块共同的地基。写成矩阵后，"一次算完所有样本"才成为可能，距离、损失、降维都建立在 X 之上。',
    pitfall: '把"学号""姓名"这类标识列也当特征喂进去，模型会去背编号，考场上换个学号就不会了。',
    keywords: ['矩阵', 'Excel', '特征', '样本', 'X', 'y', '表头'],
    related: ['data-types', 'vector', 'standardization'],
    verify: [
      { label: '上传 CSV 看行列怎么被拆开', page: 'prep' },
      { label: '在分类工作台看特征与标签', page: 'tree', subTab: 'workbench' },
    ],
    reading: { tab: 'math', anchor: 'math-matrix', label: '④ 矩阵与表格的对应' },
  },
  {
    id: 'data-types',
    name: '四种测量尺度',
    en: 'Nominal / Ordinal / Interval / Ratio',
    group: 'representation',
    level: 1,
    oneLiner: '定类、定序、定距、定比——列的类型决定它能做哪些运算。',
    analogy: '"专业名称"只能数个数；"满意度 1~5 星"能比大小但不能说 5 星比 1 星"多 4 个单位"；"金额"才真的能加减乘除。',
    formula: '定类：只能判等 / 定序：可比较 / 定距：可相减 / 定比：可相除（有绝对零点）',
    why: '决定怎么编码、能不能算距离、能不能画散点图。类型判错，后面所有数值结果都失去意义。',
    pitfall: '把定类的"专业编号 1/2/3"当连续值算距离，等于凭空宣布"3 号专业比 1 号大两倍"。',
    keywords: ['定类', '定序', '定距', '定比', '编码', '类别特征', '独热'],
    related: ['table-matrix', 'standardization', 'distance-metrics'],
    verify: [
      { label: '去预处理看类别列怎么编码', page: 'prep' },
      { label: '在分类工作台换特征试效果', page: 'tree', subTab: 'workbench' },
    ],
    reading: { tab: 'model', anchor: 'model-types', label: '数据类型辨析（含随堂小测）' },
  },
  {
    id: 'standardization',
    name: '标准化与量纲',
    en: 'Standardization',
    group: 'representation',
    level: 1,
    oneLiner: '把每一列拉到同一把尺子上（减均值、除标准差），否则数字大的列会压过别的列。',
    analogy: '用"年收入（万元）"和"年龄（岁）"直接算距离，几万的收入会把几十岁的年龄彻底淹没；都换成"偏离平均值几个标准差"才公平。',
    formula: 'z = (x − μ) / σ，标准化后每列均值 0、标准差 1',
    why: 'kNN、K-Means、SVM、逻辑回归、PCA 全都依赖距离或梯度，量纲不统一，结论就被单位绑架。',
    pitfall: '把测试集也拿来一起算 μ 和 σ，等于偷偷让模型瞄到了考试卷（数据泄漏）。',
    keywords: ['标准化', '归一化', '量纲', 'z-score', '均值', '标准差', '数据泄漏'],
    related: ['distance-metrics', 'pca', 'table-matrix'],
    verify: [
      { label: '在预处理里做标准化', page: 'prep' },
      { label: '对比标准化前后的 kNN 边界', page: 'tree', subTab: 'knn' },
      { label: '看标准化对 K-Means 的影响', page: 'cluster', subTab: 'kmeans' },
    ],
    reading: { tab: 'math', anchor: 'math-vector', label: '② 向量与高维空间' },
  },
  {
    id: 'vector',
    name: '向量与特征空间',
    en: 'Feature Vector',
    group: 'representation',
    level: 1,
    oneLiner: '一条数据就是一个坐标点；有 d 个特征，它就住在 d 维空间里。',
    analogy: '用"身高、体重"两个数字，就能把一个人画成平面上的一个点；再加"年龄"，就变成空间里的点。',
    formula: 'x = (x₁, x₂, …, x_d)',
    why: '一旦把样本看成点，"距离""夹角""投影""分界线"这些几何工具就全都能用了。',
    pitfall: '以为高维只是"二维的加长版"——维度一高，直觉几乎全部失效（见维度灾难）。',
    keywords: ['向量', '特征空间', '坐标', '维度', '点'],
    related: ['table-matrix', 'dot-cosine', 'highdim'],
    verify: [
      { label: '拖动两个向量看点积怎么变', page: 'tree', subTab: 'knn' },
      { label: '在聚类工作台看点的分布', page: 'cluster', subTab: 'workbench' },
    ],
    reading: { tab: 'math', anchor: 'math-vector', label: '② 向量与高维空间' },
  },

  // ── 02 概率与不确定性 ─────────────────────────────────────
  {
    id: 'probability',
    name: '概率与频率收敛',
    en: 'Probability & Law of Large Numbers',
    group: 'probability',
    level: 1,
    oneLiner: '抛得越多，正面频率越贴近真实概率；概率描述的是长期频率，不是"下一次会怎样"。',
    analogy: '抛 10 次可能 7 次正面，抛 1000 次几乎一定在 500 次上下——次数越多，偶然越被摊薄。',
    formula: 'P(A) ≈ n_A / n （n → ∞）',
    why: '先验、似然、熵、各类评估指标，全都是"用频率估计概率"这一件事的变体。',
    pitfall: '"连开 5 次红，下次该出黑了"——赌徒谬误。独立事件没有记忆，也不会自我修正。',
    keywords: ['概率', '频率', '大数定律', '抛硬币', '随机', '独立事件'],
    related: ['normal', 'bayes', 'entropy'],
    verify: [{ label: '亲手抛硬币看频率曲线收敛', page: 'theory', subTab: 'math' }],
    reading: { tab: 'math', anchor: 'math-prob', label: '① 概率与统计直觉 · 抛硬币实验' },
    clipIds: ['math-central-limit'],
  },
  {
    id: 'normal',
    name: '正态分布与 3σ',
    en: 'Normal Distribution',
    group: 'probability',
    level: 1,
    oneLiner: '大量微小随机因素叠加后，数据会堆成一口钟：中间多、两边少，且离均值越远越罕见。',
    analogy: '全班身高：特别矮和特别高的都少，大多数人挤在平均值附近。',
    formula: 'μ±1σ 约 68% ；μ±2σ 约 95% ；μ±3σ 约 99.7%',
    why: '朴素贝叶斯用钟形曲线估计"这个特征值在某一类里有多典型"，异常值检测也靠 3σ 划界。',
    pitfall: '不管什么数据都假设正态：收入、交易金额常常右偏，硬套 3σ 会把正常大客户全判成异常。',
    keywords: ['正态', '高斯', '钟形', '3σ', '标准差', '中心极限'],
    related: ['probability', 'mean-median-std', 'bayes'],
    verify: [
      { label: '调 μ 和 σ 看钟形曲线', page: 'theory', subTab: 'math' },
      { label: '看高斯朴素贝叶斯怎么估概率', page: 'tree', subTab: 'nb' },
    ],
    reading: { tab: 'math', anchor: 'math-prob', label: '① 概率与统计直觉 · 正态分布' },
    clipIds: ['math-normal-3sigma'],
  },
  {
    id: 'mean-median-std',
    name: '均值 / 中位数 / 标准差',
    en: 'Mean, Median & Std',
    group: 'probability',
    level: 1,
    oneLiner: '均值说"大概多少"，中位数说"中间那个人"，标准差说"大家差得有多开的"。',
    analogy: '班级成绩：均值会被一个满分学霸拉高，中位数纹丝不动——它对离群点不敏感。',
    formula: 'μ = Σxᵢ / n ；σ = √( Σ(xᵢ − μ)² / n )',
    why: '标准化直接用到 μ 和 σ；预处理里补缺失值、判异常值，第一步就是这三个数。',
    pitfall: '只看均值不看标准差：两个班平均分都是 75，一个班人人 70~80，另一个班一半 40 一半 100，完全不是一回事。',
    keywords: ['均值', '中位数', '标准差', '离群点', '稳健', '描述统计'],
    related: ['normal', 'standardization', 'covariance'],
    verify: [
      { label: '拖一个离群点看三个统计量怎么变', page: 'theory', subTab: 'math' },
      { label: '在预处理里做异常值检测', page: 'prep' },
    ],
    reading: { tab: 'math', anchor: 'math-prob', label: '① 概率与统计直觉 · 均值中位数' },
  },
  {
    id: 'bayes',
    name: '贝叶斯定理与基础概率',
    en: 'Bayes Theorem',
    group: 'probability',
    level: 2,
    oneLiner: '用新证据去更新旧判断：后验 = 先验 × 证据带来的修正。',
    analogy: '体检阳性不等于真患病——如果这病本来就极罕见，绝大多数阳性其实是误报。那个"本来就极罕见"就是基础概率。',
    formula: 'P(病|+) = P(+|病)·P(病) / P(+)',
    why: '朴素贝叶斯分类器的全部数学；也是理解"类别不均衡""误报代价"的关键。',
    pitfall: '把 P(阳性|患病) 当成 P(患病|阳性)，两个条件概率方向相反，数值可以差几十倍。',
    keywords: ['贝叶斯', '先验', '后验', '基础概率', '阳性', '条件概率', '朴素贝叶斯'],
    related: ['probability', 'normal', 'table-matrix'],
    verify: [
      { label: '调患病率看阳性报告的可信度', page: 'theory', subTab: 'math' },
      { label: '去朴素贝叶斯推演看先验怎么起作用', page: 'tree', subTab: 'nb' },
    ],
    reading: { tab: 'math', anchor: 'math-bayes', label: '⑤ 贝叶斯定理' },
  },
  {
    id: 'covariance',
    name: '协方差与相关系数',
    en: 'Covariance & Correlation',
    group: 'probability',
    level: 2,
    oneLiner: '两个变量"同涨同跌"的量化方式；相关系数 r 把协方差压到 −1~1，方便跨数据比较。',
    analogy: '复习时长和分数：一起涨就是正相关；复习越久、娱乐时间越少就是负相关。',
    formula: 'r = Cov(X,Y) / (σ_X · σ_Y) ∈ [−1, 1]',
    why: '特征选择（去掉高度重复的两列）、PCA 降维（找方差最大的方向）都从协方差矩阵出发。',
    pitfall: '以为 r ≈ 0 就代表"没关系"：圆环、U 形这类非线性关系 r 也接近 0，必须先看散点图。',
    keywords: ['协方差', '相关系数', 'r', '正相关', '散点', '特征选择'],
    related: ['correlation-causality', 'pca', 'mean-median-std'],
    verify: [
      { label: '切四种预设看 r 与散点形状', page: 'theory', subTab: 'math' },
      { label: '看 PCA 怎么挑方差最大的方向', page: 'theory', subTab: 'model' },
    ],
    reading: { tab: 'math', anchor: 'math-cov', label: '⑥ 协方差与相关系数' },
  },
  {
    id: 'correlation-causality',
    name: '相关 ≠ 因果',
    en: 'Correlation is not Causation',
    group: 'probability',
    level: 2,
    oneLiner: '两列数字一起动，只能说明"一起动"，不能说明"谁导致谁"。',
    analogy: '冰淇淋销量和溺水人数夏天一起涨，真凶是气温——那个没被记进表里的共同原因。',
    formula: '观察到 Corr(X,Y) ≠ 0，无法推出 X → Y（可能存在混杂变量 Z）',
    why: '审计与业务分析里最容易翻车的一步：模型只负责预测，因果结论必须靠实验设计或业务机理。',
    pitfall: '把预测模型里"权重最大的特征"直接当成"业绩下滑的原因"拿去汇报。',
    keywords: ['因果', '相关', '混杂变量', '离群点', '伪相关', '散点图'],
    related: ['covariance', 'bias-variance', 'pca'],
    verify: [{ label: '拖一个离群点看 r 怎么被"造"出来', page: 'theory', subTab: 'math' }],
    reading: { tab: 'math', anchor: 'math-cov', label: '⑥ 协方差与相关系数' },
    clipIds: ['math-covariance'],
  },

  // ── 03 相似度与距离 ───────────────────────────────────────
  {
    id: 'dot-cosine',
    name: '点积与余弦相似度',
    en: 'Dot Product & Cosine Similarity',
    group: 'geometry',
    level: 2,
    oneLiner: '点积衡量两个向量"方向合不合"，余弦相似度只比方向、不管长短。',
    analogy: '两份课程成绩单：一个学生分数普遍高、一个普遍低，但"擅长科目"的顺序一样——余弦相似度仍然接近 1。',
    formula: 'a·b = Σ aⱼbⱼ ；cosθ = (a·b) / (|a|·|b|) ∈ [−1, 1]',
    why: '文本、推荐这类"长短不重要、偏好才重要"的场景用余弦；也是理解线性模型 w·x 的入口。',
    pitfall: '把余弦相似度当成距离直接喂给 K-Means——它不满足距离的三条公理，簇中心的"均值"就没有意义了。',
    keywords: ['点积', '余弦', '夹角', '相似度', '方向', '向量'],
    related: ['vector', 'distance-metrics', 'course-sim'],
    verify: [
      { label: '拖箭头看点积与夹角变化', page: 'theory', subTab: 'math' },
      { label: '看 kNN 用的是哪种远近', page: 'tree', subTab: 'knn' },
    ],
    reading: { tab: 'math', anchor: 'math-vector', label: '② 向量与高维空间 · 点积' },
  },
  {
    id: 'distance-metrics',
    name: '三种距离度量',
    en: 'Euclidean / Manhattan / Chebyshev',
    group: 'geometry',
    level: 2,
    oneLiner: '"多远"不止一种量法：欧氏是直线、曼哈顿是走街区、切比雪夫只看差得最大的那一维。',
    analogy: '打车走直线、走路绕街区、下棋看最慢那颗棋子——路线不同，"距离"就不同。',
    formula: '欧氏 √(ΣΔⱼ²) ；曼哈顿 Σ|Δⱼ| ；切比雪夫 max|Δⱼ|',
    why: '换一种距离，kNN 的邻居和 K-Means 的簇就会变；这是"参数影响结论"最直观的例子。',
    pitfall: '默认用欧氏就不管了：特征量纲没统一时，欧氏距离基本由数值最大的那一列说了算。',
    keywords: ['欧氏距离', '曼哈顿', '切比雪夫', 'L1', 'L2', 'kNN', 'K-Means'],
    related: ['standardization', 'dot-cosine', 'highdim'],
    verify: [
      { label: '切换三种距离看等距线形状', page: 'theory', subTab: 'math' },
      { label: '在聚类工作台换距离试簇形', page: 'cluster', subTab: 'workbench' },
    ],
    reading: { tab: 'math', anchor: 'math-distance', label: '③ 距离度量对比' },
    clipIds: ['math-vector-projection'],
  },
  {
    id: 'course-sim',
    name: '成绩表里的相似度',
    en: 'Similarity on a Grade Sheet',
    group: 'geometry',
    level: 1,
    oneLiner: '把两个学生的五门课成绩当向量，就能算出谁和谁"学习画像"最像。',
    analogy: '找学习搭子：不看谁分高，看哪两个人的强项弱项排布最一致。',
    formula: '两个 5 维成绩向量的 cosθ 越接近 1，画像越像',
    why: '把抽象的"向量相似度"落到学生天天见的表上，是从公式走到直觉的桥。',
    pitfall: '忘记先标准化：一门课全班都 90 分、另一门课 40~95 分，后者会主导全部结论。',
    keywords: ['成绩', '相似度', '余弦', '课程', '画像'],
    related: ['dot-cosine', 'vector', 'standardization'],
    verify: [{ label: '改两行成绩看相似度实时变化', page: 'theory', subTab: 'math' }],
    reading: { tab: 'math', anchor: 'math-vector', label: '② 向量与高维空间 · 成绩相似度' },
  },
  {
    id: 'highdim',
    name: '维度灾难',
    en: 'Curse of Dimensionality',
    group: 'geometry',
    level: 3,
    oneLiner: '特征多到一定程度，所有点之间的距离都差不多，"最近邻"这个概念就失效了。',
    analogy: '在操场上找"离你最近的人"很容易；如果给每个人记录 100 个属性，几乎所有人看起来都同样"不相似"。',
    formula: '维度 d 增大时，dist_max / dist_min → 1，距离对比度消失',
    why: '解释为什么 kNN 怕高维、为什么需要特征选择和 PCA，而不是"特征越多越好"。',
    pitfall: '拿到数据就把能收集的字段全塞进模型，还奇怪为什么加特征反而变差。',
    keywords: ['维度灾难', '高维', '特征选择', '降维', '稀疏', 'kNN'],
    related: ['distance-metrics', 'pca', 'vector'],
    verify: [
      { label: '看 100 维时的距离分布', page: 'theory', subTab: 'math' },
      { label: '用 PCA 把维度降下来', page: 'theory', subTab: 'model' },
    ],
    reading: { tab: 'math', anchor: 'math-vector', label: '② 向量与高维空间 · 高维提示卡' },
  },

  // ── 04 信息与不纯度 ───────────────────────────────────────
  {
    id: 'entropy',
    name: '熵',
    en: 'Entropy',
    group: 'information',
    level: 2,
    oneLiner: '熵衡量"一袋数据有多难猜"：全是一种 = 0（毫无悬念），均匀混杂 = 最大。',
    analogy: '袋里全是红球，闭眼摸必定红，不用猜，熵 = 0；红蓝各一半，最没底，熵最大。',
    formula: 'H = − Σ pᵢ · log₂ pᵢ （单位 bit）；二分类时 p = 0.5 处 H = 1',
    why: '决策树用熵的下降量挑分裂；交叉熵损失是它的近亲；整组信息论概念都从这里长出来。',
    pitfall: '把熵理解成"混乱程度"就止步了——它精确的含义是"平均还需要多少信息才能确定结果"。',
    keywords: ['熵', '不确定性', '信息量', 'log2', '摸球', '纯度'],
    related: ['conditional-entropy', 'information-gain', 'gini', 'cross-entropy-kl'],
    verify: [
      { label: '拖红蓝球比例看熵曲线', page: 'theory', subTab: 'info' },
      { label: '在决策树里切 entropy 看分裂', page: 'tree', subTab: 'dtree' },
    ],
    reading: { tab: 'info', anchor: 'info-ball', label: '信息论 · 摸球建立熵直觉' },
    clipIds: ['info-entropy-intuition', 'info-entropy-two-ways'],
  },
  {
    id: 'conditional-entropy',
    name: '条件熵',
    en: 'Conditional Entropy',
    group: 'information',
    level: 2,
    oneLiner: '已知某个条件之后，还剩多少不确定性——"按天气分组后，出游还猜不猜得准"。',
    analogy: '不看天气猜出游，很没底；先告诉你"今天晴"，再猜就笃定多了。少掉的那部分没底，就是信息增益。',
    formula: 'H(Y|X) = Σ p(x) · H(Y|X=x)',
    why: '信息增益就是"分裂前的熵 − 分裂后的加权条件熵"，决策树每一步都在算它。',
    pitfall: '把各子节点的熵直接相加而不是按样本数加权：一个只有 1 个样本却极纯的分叉会被高估。',
    keywords: ['条件熵', '加权', '分裂', '天气', '出游', '决策树'],
    related: ['entropy', 'information-gain', 'mutual-information'],
    verify: [
      { label: '拖分裂点看加权条件熵', page: 'theory', subTab: 'info' },
      { label: '去决策树逐步推演看每次分裂', page: 'tree', subTab: 'dtree' },
    ],
    reading: { tab: 'info', anchor: 'info-split', label: '信息论 · 一次分裂减少多少不确定' },
  },
  {
    id: 'mutual-information',
    name: '互信息',
    en: 'Mutual Information',
    group: 'information',
    level: 3,
    oneLiner: '知道 X 之后，对 Y 的不确定性减少了多少；它和"信息增益"其实是同一个量。',
    analogy: '知道"天气"能让你少猜多少"是否出游"，这个"少猜的量"就是两者的互信息。',
    formula: 'I(X;Y) = H(Y) − H(Y|X) = H(X) − H(X|Y) ≥ 0',
    why: '把"特征有没有用"变成可计算的数，可用于特征选择；也解释了为什么互信息能抓非线性关系。',
    pitfall: '以为互信息大就等于"X 导致 Y"——它只度量统计依赖，方向性和因果仍要另外论证。',
    keywords: ['互信息', 'MI', '2×2 列联表', '信息增益', '特征选择', '依赖'],
    related: ['entropy', 'conditional-entropy', 'information-gain', 'correlation-causality'],
    verify: [
      { label: '改 2×2 列联表看互信息变化', page: 'theory', subTab: 'info' },
      { label: '看互信息怎么指导分裂', page: 'tree', subTab: 'dtree' },
    ],
    reading: { tab: 'info', anchor: 'info-weather', label: '信息论 · 天气与出游列联表' },
    clipIds: ['info-mutual-information'],
  },
  {
    id: 'information-gain',
    name: '信息增益',
    en: 'Information Gain',
    group: 'information',
    level: 2,
    oneLiner: '一次分裂让熵下降了多少；决策树在所有候选切法里，挑下降最多的那一刀。',
    analogy: '玩"二十个问题"：先问一个能把人群干净劈成两半的问题，比问一个几乎没人答"是"的问题划算得多。',
    formula: 'IG = H(父) − Σ (nᵢ/n) · H(子ᵢ)',
    why: 'ID3 决策树的分裂准则，也是"贪心"最典型的例子：每步只看眼前这一刀。',
    pitfall: '偏向取值多的特征：极端情况下用"学号"切，每个叶子只有一个样本，增益最大却什么也没学到。',
    keywords: ['信息增益', 'IG', 'ID3', '分裂', '贪心', '取值多'],
    related: ['entropy', 'conditional-entropy', 'gain-ratio', 'mutual-information'],
    verify: [
      { label: '拖动分裂点看 IG 曲线', page: 'theory', subTab: 'info' },
      { label: '在决策树里逐个特征比增益', page: 'tree', subTab: 'dtree' },
    ],
    reading: { tab: 'info', anchor: 'info-split', label: '信息论 · 信息增益' },
    clipIds: ['info-information-gain'],
  },
  {
    id: 'gain-ratio',
    name: '增益率',
    en: 'Gain Ratio',
    group: 'information',
    level: 3,
    oneLiner: '给信息增益除以"这个特征本身分得有多碎"，惩罚那些靠取值多刷出来的高增益。',
    analogy: '同样考 90 分，一份卷子只有 1 道题、另一份有 100 道题——后者含金量更高；增益率就是那个"除以题数"。',
    formula: 'GainRatio = IG / SplitInfo，SplitInfo = − Σ (nᵢ/n)·log₂(nᵢ/n)',
    why: 'C4.5 决策树用它修正 ID3 的偏好多值特征问题，是"指标要带惩罚项"的经典范式。',
    pitfall: '矫枉过正：分裂本身很均匀时 SplitInfo 大，增益率反而可能偏低，所以 C4.5 还要先筛一遍 IG。',
    keywords: ['增益率', 'GainRatio', 'C4.5', 'SplitInfo', '惩罚', '多值特征'],
    related: ['information-gain', 'entropy'],
    verify: [
      { label: '调节切分数看 IG 与 GainRatio 谁更稳', page: 'theory', subTab: 'info' },
      { label: '在决策树里换分裂准则对比', page: 'tree', subTab: 'dtree' },
    ],
    reading: { tab: 'info', anchor: 'info-gainratio', label: '信息论 · 增益率曲线对比' },
  },
  {
    id: 'gini',
    name: 'GINI 不纯度',
    en: 'Gini Impurity',
    group: 'information',
    level: 2,
    oneLiner: '从袋里随机摸两次，两次类别不一样的概率；越纯越小，全一类时为 0。',
    analogy: '袋里红蓝各半，连摸两次很容易不一样；全是红球，怎么摸都一致。',
    formula: 'Gini = 1 − Σ pᵢ² ；二分类 p = 0.5 处 Gini = 0.5',
    why: 'CART 决策树默认分裂准则，不用算对数所以更快；与熵的结论九成九一致。',
    pitfall: '纠结"gini 还是 entropy"：真正改变树形状的是最大深度、最小叶样本这些刹车参数，不是这把尺子。',
    keywords: ['GINI', '基尼', 'CART', '不纯度', 'p²', '分裂准则'],
    related: ['entropy', 'misclassification', 'information-gain'],
    verify: [
      { label: '切换 gini / entropy 看树形', page: 'tree', subTab: 'dtree' },
      { label: '看三条不纯度曲线同框', page: 'theory', subTab: 'gini' },
    ],
    reading: { tab: 'gini', anchor: 'gini-gini', label: 'GINI 与不纯度家族 · ①' },
  },
  {
    id: 'misclassification',
    name: '误分类误差',
    en: 'Misclassification Error',
    group: 'information',
    level: 3,
    oneLiner: '直接押多数类会错的比例：1 − max(pᵢ)；它是一条折线，对纯度改善反应迟钝。',
    analogy: '不管袋里 51% 红还是 99% 红，只要押"红"，错的比例只看少数派——中段变化它几乎看不见。',
    formula: 'Err = 1 − max(p, 1−p)',
    why: '解释为什么决策树不用它挑分裂（不敏感），只用它在叶子上定类别、以及算准确率。',
    pitfall: '把"准确率"当成分裂指标：它在 p 从 0.5 到 0.7 之间几乎不动，梯度信息太少。',
    keywords: ['误分类误差', '准确率', '折线', '叶子', '多数类'],
    related: ['gini', 'entropy', 'bias-variance'],
    verify: [{ label: '三条曲线同框，把 p 从 0.5 拖到 0.7', page: 'theory', subTab: 'gini' }],
    reading: { tab: 'gini', anchor: 'gini-curves', label: 'GINI 与不纯度家族 · ② 三曲线同框' },
  },
  {
    id: 'cross-entropy-kl',
    name: '交叉熵与 KL 散度',
    en: 'Cross-Entropy & KL Divergence',
    group: 'information',
    level: 3,
    oneLiner: '用错误的分布 Q 去给真实分布 P 编码，平均要多付多少代价；多出来的那部分就是 KL 散度。',
    analogy: '骰子其实灌了铅（P），你却按均匀骰子（Q）下注——长期多输的钱，就是"以为错了"的代价。',
    formula: 'H(P,Q) = −Σ P·log Q ；D_KL(P‖Q) = H(P,Q) − H(P) ≥ 0',
    why: '逻辑回归与神经网络的损失函数就是交叉熵；KL 散度给出"模型分布离真相多远"的严格解释。',
    pitfall: '把 KL 散度当距离：它不对称（D(P‖Q) ≠ D(Q‖P)），不满足三角不等式。',
    keywords: ['交叉熵', 'KL 散度', '损失函数', '逻辑回归', '骰子', '分布'],
    related: ['entropy', 'gradient-descent', 'bayes'],
    verify: [
      { label: '拖动两个分布看交叉熵与 KL', page: 'theory', subTab: 'info' },
      { label: '看逻辑回归的交叉熵损失下降', page: 'tree', subTab: 'logreg' },
    ],
    reading: { tab: 'info', anchor: 'info-kl', label: '信息论 · KL 散度与交叉熵' },
  },

  // ── 05 模型怎么学与怎么评 ─────────────────────────────────
  {
    id: 'gradient-descent',
    name: '梯度下降',
    en: 'Gradient Descent',
    group: 'modeling',
    level: 2,
    oneLiner: '每次沿"让损失变小最快的方向"挪一小步，反复走，慢慢走到谷底。',
    analogy: '蒙眼下山：用脚探一探哪边更低，往那边迈一步，再探、再迈——步子太大可能跨过谷底。',
    formula: 'w ← w − η · ∂L/∂w （η = 学习率）',
    why: '逻辑回归、神经网络、XGBoost 的"学习"本质都是它；损失函数是地图，梯度是坡度。',
    pitfall: '学习率太大来回震荡甚至发散，太小慢到像没动；特征没标准化时坡度会歪得厉害。',
    keywords: ['梯度下降', '学习率', '损失函数', '收敛', '逻辑回归', '下山'],
    related: ['cross-entropy-kl', 'standardization', 'bias-variance'],
    verify: [
      { label: '调学习率看损失曲线收敛 / 震荡', page: 'theory', subTab: 'model' },
      { label: '看逻辑回归每轮权重怎么挪', page: 'tree', subTab: 'logreg' },
    ],
    reading: { tab: 'model', anchor: 'model-gd', label: '模型思维 · 梯度下降' },
  },
  {
    id: 'bias-variance',
    name: '偏差与方差（过拟合）',
    en: 'Bias–Variance Tradeoff',
    group: 'modeling',
    level: 2,
    oneLiner: '模型太简单就"没学会"（偏差大），太复杂就"把噪声背下来了"（方差大），总误差是条 U 形曲线。',
    analogy: '备考：只背了三道题，考场全不会（欠拟合）；把往年卷子连印刷错误一起背，换个题型就崩（过拟合）。',
    formula: '总误差 ≈ 偏差² + 方差 + 不可约噪声',
    why: '解释"为什么训练集 100 分、测试集 60 分"，也是限制树深、加正则、做交叉验证的统一理由。',
    pitfall: '以为模型越复杂越好；训练集上的准确率从来不是能力的证据，没见过的样本才是。',
    keywords: ['偏差', '方差', '过拟合', '欠拟合', '泛化', 'U 形', '树深'],
    related: ['cross-validation', 'gradient-descent', 'highdim'],
    verify: [
      { label: '调模型复杂度看 U 形误差曲线', page: 'theory', subTab: 'model' },
      { label: '调决策树深度看过拟合', page: 'tree', subTab: 'dtree' },
    ],
    reading: { tab: 'model', anchor: 'model-biasvar', label: '模型思维 · 偏差与方差打靶' },
  },
  {
    id: 'cross-validation',
    name: '交叉验证与训练/测试划分',
    en: 'Cross-Validation',
    group: 'modeling',
    level: 2,
    oneLiner: '把数据轮流当"练习卷"和"考卷"，用没见过的样本估计模型真实水平。',
    analogy: '不能拿课后题的答案检验学习效果，得留一份从没做过的卷子；k 折就是轮流留不同的一份。',
    formula: 'k 折：训练 k 次，每次用 k−1 折训练、剩 1 折验证，取平均',
    why: '调参、选模型、比算法的唯一公平依据；也是防数据泄漏的最后一道关。',
    pitfall: '先在全部数据上做标准化 / 特征选择再划分，等于让练习卷偷看了考卷（泄漏）。',
    keywords: ['交叉验证', 'k 折', '训练集', '测试集', '调参', '数据泄漏', '泛化'],
    related: ['bias-variance', 'standardization', 'gradient-descent'],
    verify: [
      { label: '看 k 折怎么轮流留验证集', page: 'theory', subTab: 'model' },
      { label: '在分类工作台划分训练/测试', page: 'tree', subTab: 'workbench' },
    ],
    reading: { tab: 'model', anchor: 'model-cv', label: '模型思维 · 交叉验证' },
  },
  {
    id: 'pca',
    name: 'PCA 降维',
    en: 'Principal Component Analysis',
    group: 'modeling',
    level: 3,
    oneLiner: '找数据"摊得最开"的几个方向，把点投影过去，用更少的列保留尽量多的差异。',
    analogy: '给一群人拍合照：选一个角度看过去大家分得最开，这个角度就是第一主成分；侧面照可能全叠在一起。',
    formula: '求协方差矩阵的特征向量，按特征值（方差）从大到小取前 k 个方向',
    why: '应对维度灾难、可视化高维数据、去掉高度相关的冗余列；标准化是它的前置条件。',
    pitfall: '没标准化就做 PCA，数值大的列会独占第一主成分；另外主成分往往不好解释业务含义。',
    keywords: ['PCA', '主成分', '降维', '方差', '投影', '协方差矩阵', '可解释性'],
    related: ['covariance', 'highdim', 'standardization'],
    verify: [
      { label: '旋转投影方向看保留了多少方差', page: 'theory', subTab: 'model' },
      { label: '在高维数据上对比降维前后', page: 'cluster', subTab: 'workbench' },
    ],
    reading: { tab: 'model', anchor: 'model-pca', label: '模型思维 · PCA 投影' },
  },
]

// ============================================================
// 学习路径：把概念串成"先学什么、再学什么"的路线
// ============================================================
export interface LearningPath {
  id: string
  name: string
  desc: string
  conceptIds: string[]
}

export const LEARNING_PATHS: LearningPath[] = [
  {
    id: 'starter',
    name: '零基础入门路线',
    desc: '第一次接触数据挖掘：先认清数据长什么样，再建立"远近"和"乱不乱"的直觉。',
    conceptIds: [
      'table-matrix', 'data-types', 'vector', 'standardization',
      'probability', 'mean-median-std', 'distance-metrics',
      'entropy', 'information-gain', 'gini',
    ],
  },
  {
    id: 'tree',
    name: '决策树专题路线',
    desc: '把"树到底怎么挑分裂"彻底打通，从熵一路走到增益率和工程选型。',
    conceptIds: [
      'entropy', 'conditional-entropy', 'mutual-information',
      'information-gain', 'gain-ratio', 'gini', 'misclassification',
    ],
  },
  {
    id: 'cluster',
    name: '聚类与降维路线',
    desc: '所有"物以类聚"的算法，本质都在比距离；这条线解释为什么标准化和降维绕不开。',
    conceptIds: [
      'vector', 'standardization', 'dot-cosine', 'distance-metrics',
      'course-sim', 'highdim', 'covariance', 'pca',
    ],
  },
  {
    id: 'evaluate',
    name: '建模与评估路线',
    desc: '从概率到损失、再到怎么客观评价一个模型，适合准备做课程实验报告的同学。',
    conceptIds: [
      'probability', 'bayes', 'normal', 'cross-entropy-kl',
      'gradient-descent', 'bias-variance', 'cross-validation',
    ],
  },
]

// ============================================================
// 检索与查询辅助
// ============================================================

/** 按 id 取概念（找不到返回 undefined，便于显式兜底） */
export function conceptById(id: string): TheoryConcept | undefined {
  return THEORY_CONCEPTS.find((c) => c.id === id)
}

/** 按知识组取概念，保持数据层里的原始顺序（即建议学习顺序） */
export function conceptsByGroup(group: GroupId): TheoryConcept[] {
  return THEORY_CONCEPTS.filter((c) => c.group === group)
}

/** 全字段模糊检索：名称 / 英文 / 定义 / 类比 / 公式 / 误区 / 关键词 */
export function searchConcepts(query: string): TheoryConcept[] {
  const q = query.trim().toLowerCase()
  if (!q) return THEORY_CONCEPTS
  return THEORY_CONCEPTS.filter((c) => {
    const haystack = [
      c.name, c.en ?? '', c.oneLiner, c.analogy, c.formula ?? '',
      c.why, c.pitfall, ...c.keywords,
    ].join(' ').toLowerCase()
    return haystack.includes(q)
  })
}

/** 把 focus 参数（概念 id 或讲义锚点）解析成真正要滚动到的锚点 */
export function anchorOfFocus(focus: string | null | undefined): TheoryAnchor | undefined {
  if (!focus) return undefined
  const concept = conceptById(focus)
  if (concept) return concept.reading.anchor
  return (THEORY_ANCHORS as readonly string[]).includes(focus) ? (focus as TheoryAnchor) : undefined
}

/** 统计信息（页面顶部摘要条用） */
export function taxonomyStats() {
  return {
    concepts: THEORY_CONCEPTS.length,
    groups: THEORY_GROUPS.length,
    clips: new Set(THEORY_CONCEPTS.flatMap((c) => c.clipIds ?? [])).size,
    paths: LEARNING_PATHS.length,
    verifyLinks: THEORY_CONCEPTS.reduce((n, c) => n + c.verify.length, 0),
  }
}
