// quizState 单测：判分规则 + 存档恢复的边界情况
import { describe, expect, it } from 'vitest'
import {
  allAnswered,
  makeSnapshot,
  quizSignature,
  quizStorageKey,
  restoreQuiz,
  sanitizeAnswers,
  scoreQuiz,
  slugifyTitle,
  type QuizQuestion,
} from '@/lib/quizState'

const Q: QuizQuestion[] = [
  {
    id: 'q1',
    type: 'single',
    question: '熵为 0 说明什么？',
    options: [
      { text: '完全确定', correct: true },
      { text: '完全不确定', correct: false },
    ],
    explanation: '熵为 0 表示只有一个类别。',
  },
  {
    id: 'q2',
    type: 'multiple',
    question: '以下哪些是距离度量？',
    options: [
      { text: '欧氏距离', correct: true },
      { text: '曼哈顿距离', correct: true },
      { text: '准确率', correct: false },
    ],
    explanation: '准确率是评估指标，不是距离。',
    goFurther: '去聚类实验切换距离度量看看。',
  },
  {
    id: 'q3',
    type: 'judge',
    question: 'K-Means 需要先标准化。',
    options: [
      { text: '对', correct: true },
      { text: '错', correct: false },
    ],
    explanation: '量纲不一致会主导欧氏距离。',
  },
]

describe('scoreQuiz 判分', () => {
  it('全对得满分', () => {
    expect(scoreQuiz(Q, { q1: [0], q2: [0, 1], q3: [0] })).toBe(3)
  })

  it('多选少选但没错给 0.5 分', () => {
    expect(scoreQuiz(Q, { q1: [0], q2: [1], q3: [0] })).toBe(2.5)
  })

  it('多选选错任一项得 0 分', () => {
    expect(scoreQuiz(Q, { q2: [0, 1, 2] })).toBe(0)
  })

  it('未作答不得分', () => {
    expect(scoreQuiz(Q, {})).toBe(0)
    expect(scoreQuiz(Q, { q1: [] })).toBe(0)
  })

  it('单选题选了错误项得 0 分', () => {
    expect(scoreQuiz(Q, { q1: [1] })).toBe(0)
  })

  it('选了下标但选项不存在时不会崩', () => {
    expect(scoreQuiz(Q, { q1: [9] })).toBe(0)
  })
})

describe('allAnswered', () => {
  it('每题都至少选一项才算全部作答', () => {
    expect(allAnswered(Q, { q1: [0], q2: [0], q3: [0] })).toBe(true)
    expect(allAnswered(Q, { q1: [0], q2: [] })).toBe(false)
    expect(allAnswered(Q, {})).toBe(false)
  })
})

describe('quizSignature 题目指纹', () => {
  it('同一份题目指纹稳定', () => {
    expect(quizSignature(Q)).toBe(quizSignature(Q))
  })

  it('改了正确答案指纹变化（必须作废旧存档）', () => {
    const changed: QuizQuestion[] = [
      { ...Q[0], options: [{ text: '完全确定', correct: false }, { text: '完全不确定', correct: true }] },
      Q[1],
      Q[2],
    ]
    expect(quizSignature(changed)).not.toBe(quizSignature(Q))
  })

  it('调整选项顺序指纹变化', () => {
    const reordered: QuizQuestion[] = [
      { ...Q[0], options: [Q[0].options[1], Q[0].options[0]] },
      Q[1],
      Q[2],
    ]
    expect(quizSignature(reordered)).not.toBe(quizSignature(Q))
  })

  it('只改解析或延伸提示指纹不变（不该作废学生进度）', () => {
    const docChanged: QuizQuestion[] = [
      { ...Q[0], explanation: '换一种说法讲同一件事。' },
      { ...Q[1], goFurther: '换个实验入口。' },
      Q[2],
    ]
    expect(quizSignature(docChanged)).toBe(quizSignature(Q))
  })
})

describe('sanitizeAnswers 清洗', () => {
  it('丢弃未知题目与越界下标', () => {
    const r = sanitizeAnswers(Q, { q1: [0], qX: [1], q2: [0, 99] })
    expect(r.answers).toEqual({ q1: [0], q2: [0] })
    expect(r.changed).toBe(true)
  })

  it('丢弃非整数、负数、非数字下标', () => {
    const r = sanitizeAnswers(Q, { q1: [0.5, -1, '1', null, 0] })
    expect(r.answers).toEqual({ q1: [0] })
    expect(r.changed).toBe(true)
  })

  it('去重并升序排列', () => {
    const r = sanitizeAnswers(Q, { q2: [1, 0, 1] })
    expect(r.answers).toEqual({ q2: [0, 1] })
    expect(r.changed).toBe(true)
  })

  it('单选题多选只保留第一项并标记为已修正', () => {
    const r = sanitizeAnswers(Q, { q1: [0, 1] })
    expect(r.answers).toEqual({ q1: [0] })
    expect(r.changed).toBe(true)
  })

  it('合法存档不标记为已修正', () => {
    const r = sanitizeAnswers(Q, { q1: [0], q2: [0, 1] })
    expect(r.changed).toBe(false)
  })
})

describe('restoreQuiz 存档恢复', () => {
  it('完整可信的存档原样恢复', () => {
    const snap = makeSnapshot(Q, { q1: [0], q2: [0, 1], q3: [0] }, true)
    expect(restoreQuiz(Q, snap)).toEqual({
      answers: { q1: [0], q2: [0, 1], q3: [0] },
      submitted: true,
    })
  })

  it('未提交的存档保留作答但不提交', () => {
    const snap = makeSnapshot(Q, { q1: [0] }, false)
    expect(restoreQuiz(Q, snap)).toEqual({ answers: { q1: [0] }, submitted: false })
  })

  it('无存档 / 非法结构返回 null', () => {
    expect(restoreQuiz(Q, null)).toBeNull()
    expect(restoreQuiz(Q, undefined)).toBeNull()
    expect(restoreQuiz(Q, 'oops')).toBeNull()
    expect(restoreQuiz(Q, [])).toBeNull()
    expect(restoreQuiz(Q, { v: 1, sig: quizSignature(Q), answers: [], submitted: false })).toBeNull()
    expect(restoreQuiz(Q, { v: 1, sig: quizSignature(Q), answers: {}, submitted: 'yes' })).toBeNull()
  })

  it('存档版本不符返回 null', () => {
    const snap = makeSnapshot(Q, { q1: [0] }, false)
    expect(restoreQuiz(Q, { ...snap, v: 2 })).toBeNull()
  })

  it('题目改过后整份存档作废（绝不拿旧下标算新题）', () => {
    const snap = makeSnapshot(Q, { q1: [0], q2: [0, 1], q3: [0] }, true)
    const changed: QuizQuestion[] = [
      { ...Q[0], options: [{ text: '完全确定', correct: false }, { text: '完全不确定', correct: true }] },
      Q[1],
      Q[2],
    ]
    expect(restoreQuiz(changed, snap)).toBeNull()
  })

  it('存档被改坏时强制回到未提交状态', () => {
    const snap = makeSnapshot(Q, { q1: [0], q2: [0, 1], q3: [0] }, true)
    // 手动塞一个越界下标：答案被修正 → 不再信任 submitted
    const tampered = { ...snap, answers: { ...snap.answers, q2: [0, 1, 42] } }
    const restored = restoreQuiz(Q, tampered)
    expect(restored).not.toBeNull()
    expect(restored?.submitted).toBe(false)
    expect(restored?.answers.q2).toEqual([0, 1])
  })

  it('已提交但题目未答全 → 回到未提交（提交按钮要求答全）', () => {
    const snap = makeSnapshot(Q, { q1: [0] }, true)
    expect(restoreQuiz(Q, snap)).toEqual({ answers: { q1: [0] }, submitted: false })
  })
})

describe('makeSnapshot / key 生成', () => {
  it('写入前清洗脏答案', () => {
    const snap = makeSnapshot(Q, { q1: [0, 1], qX: [0] }, false)
    expect(snap.answers).toEqual({ q1: [0] })
    expect(snap.sig).toBe(quizSignature(Q))
  })

  it('存档 key 带 quiz 前缀且各测验互不覆盖', () => {
    expect(quizStorageKey('theory')).toBe('quiz:theory')
    expect(quizStorageKey('theory')).not.toBe(quizStorageKey('cluster'))
  })

  it('标题兜底 key 稳定且去掉空白与特殊符号', () => {
    expect(slugifyTitle('随堂测 · 分类')).toBe('随堂测-分类')
    expect(slugifyTitle('  ')).toBe('default')
  })
})
