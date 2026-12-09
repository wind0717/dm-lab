// ============================================================
// 理论知识分类数据层 —— 完整性 / 引用一致性 / 检索逻辑 测试
//
// 这一层的数据会被知识地图、讲义锚点、跨模块跳转三处共同消费，
// 任何一个坏引用都会变成"点了没反应"或"滚到错地方"，因此做静态校验。
// ============================================================
import { describe, it, expect } from 'vitest'
import {
  THEORY_GROUPS,
  THEORY_CONCEPTS,
  THEORY_READ_TABS,
  THEORY_ANCHORS,
  LEARNING_PATHS,
  conceptById,
  conceptsByGroup,
  searchConcepts,
  anchorOfFocus,
  taxonomyStats,
  type GroupId,
} from '@/lib/theoryTaxonomy'
import { infoTheoryClips, mathBasicsClips } from '@/lib/animClips'

const ALL_CLIP_IDS = new Set([...infoTheoryClips, ...mathBasicsClips].map((c) => c.id))

/** 各实验模块允许的子页签（与 App.tsx 的路由定义保持一致） */
const VALID_SUB_TABS: Record<string, string[]> = {
  theory: ['map', 'math', 'info', 'gini', 'model', 'quiz'],
  tree: ['workbench', 'dtree', 'logreg', 'knn', 'nb', 'svm', 'rf', 'xgb', 'quiz'],
  cluster: ['kmeans', 'dbscan', 'hier', 'workbench', 'quiz'],
  prep: [],
  assoc: [],
  home: [],
}

describe('知识分类数据完整性', () => {
  it('概念 id 唯一，且至少覆盖 5 个知识组', () => {
    const ids = THEORY_CONCEPTS.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(THEORY_CONCEPTS.length).toBeGreaterThanOrEqual(20)
    expect(new Set(THEORY_CONCEPTS.map((c) => c.group)).size).toBe(THEORY_GROUPS.length)
  })

  it('知识组 id 唯一、每个组都有概念', () => {
    const ids = THEORY_GROUPS.map((g) => g.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const g of THEORY_GROUPS) {
      expect(conceptsByGroup(g.id as GroupId).length, `${g.name} 不应为空`).toBeGreaterThan(0)
    }
  })

  it('每个概念的必填文案都非空，且难度合法', () => {
    for (const c of THEORY_CONCEPTS) {
      for (const key of ['name', 'oneLiner', 'analogy', 'why', 'pitfall', 'group'] as const) {
        expect(String(c[key]).trim().length, `${c.id}.${key} 不应为空`).toBeGreaterThan(0)
      }
      expect([1, 2, 3], `${c.id}.level 不合法`).toContain(c.level)
      expect(c.keywords.length, `${c.id} 至少要有关键词`).toBeGreaterThan(0)
      expect(c.verify.length, `${c.id} 至少要有一个去哪验证`).toBeGreaterThan(0)
    }
  })

  it('讲义定位指向真实存在的页签与锚点', () => {
    for (const c of THEORY_CONCEPTS) {
      expect(THEORY_READ_TABS, `${c.id}.reading.tab`).toContain(c.reading.tab)
      expect(THEORY_ANCHORS, `${c.id}.reading.anchor`).toContain(c.reading.anchor)
      expect(c.reading.label.trim().length, `${c.id}.reading.label`).toBeGreaterThan(0)
    }
  })

  it('每个讲义锚点至少被一个概念引用（不留死锚点）', () => {
    const used = new Set(THEORY_CONCEPTS.map((c) => c.reading.anchor))
    for (const a of THEORY_ANCHORS) {
      expect(used.has(a), `讲义锚点 ${a} 没有概念引用`).toBe(true)
    }
  })

  it('去哪验证的跳转目标都是合法路由', () => {
    for (const c of THEORY_CONCEPTS) {
      for (const v of c.verify) {
        expect(VALID_SUB_TABS, `${c.id} 指向了未知模块 ${v.page}`).toHaveProperty(v.page)
        expect(v.label.trim().length, `${c.id}.verify.label`).toBeGreaterThan(0)
        if (v.subTab) {
          expect(VALID_SUB_TABS[v.page], `${c.id} → ${v.page}/${v.subTab} 子页签不存在`).toContain(v.subTab)
        }
      }
    }
  })

  it('关联概念互相存在、不含自引用', () => {
    const ids = new Set(THEORY_CONCEPTS.map((c) => c.id))
    for (const c of THEORY_CONCEPTS) {
      expect(c.related.length, `${c.id} 建议给关联概念`).toBeGreaterThan(0)
      for (const r of c.related) {
        expect(ids.has(r), `${c.id} 关联了不存在的 ${r}`).toBe(true)
        expect(r, `${c.id} 不应关联自己`).not.toBe(c.id)
      }
    }
  })

  it('引用的动画都在离线渲染清单里', () => {
    for (const c of THEORY_CONCEPTS) {
      for (const clip of c.clipIds ?? []) {
        expect(ALL_CLIP_IDS.has(clip), `${c.id} 引用了不存在的动画 ${clip}`).toBe(true)
      }
    }
    // 8 段成品动画应全部被知识地图用上，不遗漏
    expect(taxonomyStats().clips).toBe(ALL_CLIP_IDS.size)
  })

  it('学习路径里的概念都真实存在且不重复', () => {
    const ids = new Set(THEORY_CONCEPTS.map((c) => c.id))
    for (const p of LEARNING_PATHS) {
      expect(p.conceptIds.length, `${p.name} 路径不应为空`).toBeGreaterThan(0)
      expect(new Set(p.conceptIds).size, `${p.name} 路径内有重复概念`).toBe(p.conceptIds.length)
      for (const id of p.conceptIds) expect(ids.has(id), `${p.name} 引用了不存在的 ${id}`).toBe(true)
    }
  })
})

describe('查询与检索', () => {
  it('conceptById 能命中、对未知 id 返回 undefined', () => {
    expect(conceptById('entropy')?.name).toBe('熵')
    expect(conceptById('not-exist')).toBeUndefined()
  })

  it('空查询返回全部，非空查询按全字段匹配', () => {
    expect(searchConcepts('')).toHaveLength(THEORY_CONCEPTS.length)
    expect(searchConcepts('   ')).toHaveLength(THEORY_CONCEPTS.length)
    expect(searchConcepts('熵').some((c) => c.id === 'entropy')).toBe(true)
    expect(searchConcepts('ENTROPY').some((c) => c.id === 'entropy')).toBe(true) // 英文大小写不敏感
    expect(searchConcepts('赌徒谬误').some((c) => c.id === 'probability')).toBe(true) // 命中误区字段
    expect(searchConcepts('一个绝不存在的词zzz')).toHaveLength(0)
  })

  it('focus 既支持概念 id 也支持讲义锚点', () => {
    expect(anchorOfFocus('gain-ratio')).toBe('info-gainratio')
    expect(anchorOfFocus('math-cov')).toBe('math-cov')
    expect(anchorOfFocus(null)).toBeUndefined()
    expect(anchorOfFocus('unknown')).toBeUndefined()
  })

  it('统计数字与数据一致', () => {
    const s = taxonomyStats()
    expect(s.concepts).toBe(THEORY_CONCEPTS.length)
    expect(s.groups).toBe(THEORY_GROUPS.length)
    expect(s.paths).toBe(LEARNING_PATHS.length)
    expect(s.verifyLinks).toBe(THEORY_CONCEPTS.reduce((n, c) => n + c.verify.length, 0))
  })
})
