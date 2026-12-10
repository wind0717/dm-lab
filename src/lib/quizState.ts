// ============================================================
// quizState —— 随堂测的判分与存档逻辑（纯函数，不依赖 React / DOM）
// ============================================================
//
// 为什么单独抽出来：
//   1. 判分规则（多选少选给 0.5 分）必须可单测，不能只藏在组件里；
//   2. 存档恢复必须做**内容校验**——题目改了、选项顺序调了，
//      旧存档里的「选项下标」就会指到错误答案上，静默算错分比丢进度更糟。
//
// 存档策略：
//   存 { v, sig, answers, submitted }，sig 是题目内容指纹。
//   指纹对不上（题目/选项/正确答案任一变化）→ 整份存档作废，从头作答。
// ============================================================

export interface QuizOption {
  /** 选项文本 */
  text: string
  /** 是否为正确答案 */
  correct: boolean
  /** 选错时显示的解释（可选） */
  hint?: string
}

export interface QuizQuestion {
  id: string
  type: 'single' | 'multiple' | 'judge'
  question: string
  options: QuizOption[]
  /** 答错时展示的解析 */
  explanation: string
  /** 答对后的延伸提示（可选） */
  goFurther?: string
}

/** qid -> 选中的选项下标数组（存数字下标，不是字符串） */
export type AnswerState = Record<string, number[]>

/** 写入 localStorage 的存档结构 */
export interface QuizSnapshot {
  /** 存档格式版本，结构变更时递增 */
  v: 1
  /** 题目内容指纹 */
  sig: string
  answers: AnswerState
  submitted: boolean
}

export interface SanitizeResult {
  answers: AnswerState
  /** 存档是否被修正过（丢弃了未知题目 / 越界下标 / 单选题多选） */
  changed: boolean
}

/** 存档格式版本 */
export const SNAPSHOT_VERSION = 1 as const

/** FNV-1a 32 位哈希：够短、够稳，题目指纹用 */
function hash(input: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

/**
 * 题目内容指纹。
 * 只覆盖会影响「作答与判分」的部分：题目 id / 题型 / 题干 / 选项文本与正误。
 * 解析（explanation）、延伸提示（goFurther）改了不该作废学生进度，所以不计入。
 */
export function quizSignature(questions: QuizQuestion[]): string {
  const payload = questions
    .map((q) => `${q.id}|${q.type}|${q.question}|${q.options.map((o) => `${o.text}:${o.correct ? 1 : 0}`).join(',')}`)
    .join('\n')
  return `q${SNAPSHOT_VERSION}-${hash(payload)}`
}

/**
 * 判分：答对 1 分；多选「少选但一个没错」给 0.5 分；选错或未答 0 分。
 * 与 UI 展示用同一份逻辑，避免「显示的分数」和「实际判分」不一致。
 */
export function scoreQuiz(questions: QuizQuestion[], answers: AnswerState): number {
  let got = 0
  for (const q of questions) {
    const sel = answers[q.id] ?? []
    if (sel.length === 0) continue
    const correctSet = new Set<number>(q.options.flatMap((o, i) => (o.correct ? [i] : [])))
    if (sel.some((i) => !correctSet.has(i))) continue // 选错不得分
    if (sel.length === correctSet.size) got += 1
    else if (sel.length < correctSet.size) got += 0.5 // 少选但没错
  }
  return got
}

/** 是否每道题都至少选了一项 */
export function allAnswered(questions: QuizQuestion[], answers: AnswerState): boolean {
  return questions.every((q) => (answers[q.id]?.length ?? 0) > 0)
}

/**
 * 清洗答案：丢掉未知题目、越界 / 非整数 / 重复下标，
 * 单选与判断题只保留第一项，并统一升序排列。
 */
export function sanitizeAnswers(questions: QuizQuestion[], raw: Record<string, unknown>): SanitizeResult {
  const byId = new Map(questions.map((q) => [q.id, q]))
  const answers: AnswerState = {}
  let changed = false

  for (const [qid, val] of Object.entries(raw)) {
    const q = byId.get(qid)
    if (!q || !Array.isArray(val)) {
      changed = true
      continue
    }
    const picked: number[] = []
    for (const v of val) {
      if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v >= q.options.length) {
        changed = true
        continue
      }
      if (picked.includes(v)) {
        changed = true
        continue
      }
      picked.push(v)
    }
    // 单选 / 判断只允许一个答案：多出来的按「存档被改坏」处理
    if (q.type !== 'multiple' && picked.length > 1) {
      picked.length = 1
      changed = true
    }
    if (picked.length === 0) continue
    answers[qid] = [...picked].sort((a, b) => a - b)
  }

  return { answers, changed }
}

/**
 * 从存档恢复。返回 null 表示存档不可用（无存档 / 版本不符 / 题目已改 / 结构损坏），
 * 调用方应回退到「空白作答」。
 *
 * 关键约束：`submitted` 只在存档**完全可信**且每题都已作答时才保留，
 * 否则学生可能看到一份「分数与当前题目对不上」的结果。
 */
export function restoreQuiz(
  questions: QuizQuestion[],
  raw: unknown,
): { answers: AnswerState; submitted: boolean } | null {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return null
  const snap = raw as Partial<QuizSnapshot>
  if (snap.v !== SNAPSHOT_VERSION) return null
  if (snap.sig !== quizSignature(questions)) return null
  if (!snap.answers || typeof snap.answers !== 'object' || Array.isArray(snap.answers)) return null
  if (typeof snap.submitted !== 'boolean') return null

  const { answers, changed } = sanitizeAnswers(questions, snap.answers as Record<string, unknown>)
  return { answers, submitted: snap.submitted && !changed && allAnswered(questions, answers) }
}

/** 生成可写入存储的快照（写入前同样做一次清洗，避免把脏数据存回去） */
export function makeSnapshot(
  questions: QuizQuestion[],
  answers: AnswerState,
  submitted: boolean,
): QuizSnapshot {
  return {
    v: SNAPSHOT_VERSION,
    sig: quizSignature(questions),
    answers: sanitizeAnswers(questions, answers).answers,
    submitted,
  }
}

/** 存档 key（localStorage 里带 dm-lab 命名空间前缀，由 usePersistedState 负责拼） */
export function quizStorageKey(quizId: string): string {
  return `quiz:${quizId}`
}

/** 兜底标识：未显式传 quizId 时，用标题生成稳定 key */
export function slugifyTitle(title: string): string {
  const slug = title
    .replace(/\s+/g, '-')
    .replace(/[^\w\u4e00-\u9fa5-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return slug || 'default'
}
