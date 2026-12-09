// ============================================================
// 理论知识地图：按"认知依赖"归类，而不是按教材章节平铺
// ============================================================
// 交互：分组标签 / 关键词搜索 / 难度筛选 / 学习路径 / 概念卡展开
// 每张概念卡都能跳回原讲义小节，或直达对应实验动手验证。
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { BookOpen, FlaskConical, Lightbulb, RotateCcw, Route, Search, X } from 'lucide-react'
import ConceptCard from '@/components/theory/ConceptCard'
import {
  THEORY_GROUPS, THEORY_CONCEPTS, LEARNING_PATHS, DIFFICULTY_META,
  searchConcepts, conceptById, taxonomyStats,
  type GroupId, type TheoryConcept, type Difficulty,
} from '@/lib/theoryTaxonomy'

const LEVELS: Array<'all' | Difficulty> = ['all', 1, 2, 3]

interface Section {
  id: string
  index: string
  title: string
  question: string
  desc: string
  items: TheoryConcept[]
  isPath: boolean
}

export default function TheoryMap() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<'all' | GroupId>('all')
  const [level, setLevel] = useState<'all' | Difficulty>('all')
  const [pathId, setPathId] = useState<string>('all')
  const [openIds, setOpenIds] = useState<Set<string>>(new Set())

  const stats = useMemo(() => taxonomyStats(), [])
  const path = LEARNING_PATHS.find((p) => p.id === pathId)

  /** 路径模式按既定顺序走；普通模式按搜索结果 + 分组 + 难度过滤 */
  const filtered = useMemo(() => {
    const base: TheoryConcept[] = path
      ? path.conceptIds.map((id) => conceptById(id)).filter((c): c is TheoryConcept => Boolean(c))
      : searchConcepts(query)
    return base.filter(
      (c) =>
        (Boolean(path) || group === 'all' || c.group === group) &&
        (Boolean(path) || level === 'all' || c.level === level),
    )
  }, [path, query, group, level])

  /** 渲染分区：普通模式按五个知识组，路径模式单列一条路线 */
  const sections: Section[] = useMemo(() => {
    if (path) {
      return [{
        id: path.id,
        index: '↗',
        title: `学习路线 · ${path.name}`,
        question: `共 ${filtered.length} 步，按建议顺序从上往下读`,
        desc: path.desc,
        items: filtered,
        isPath: true,
      }]
    }
    return THEORY_GROUPS
      .filter((g) => group === 'all' || group === g.id)
      .map((g) => ({
        id: g.id,
        index: g.index,
        title: g.name,
        question: g.question,
        desc: g.desc,
        items: filtered.filter((c) => c.group === g.id),
        isPath: false,
      }))
      .filter((s) => s.items.length > 0)
  }, [path, filtered, group])

  const toggle = (id: string) =>
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  /** 点关联概念：先解除所有筛选保证目标卡可见，再展开并滚过去 */
  const focusConcept = (id: string) => {
    if (!conceptById(id)) return
    setPathId('all')
    setGroup('all')
    setQuery('')
    setLevel('all')
    setOpenIds((prev) => new Set(prev).add(id))
    window.setTimeout(() => {
      document.getElementById(`concept-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 120)
  }

  const reset = () => {
    setQuery('')
    setGroup('all')
    setLevel('all')
    setPathId('all')
  }

  const choosePath = (id: string) => {
    setPathId((prev) => (prev === id ? 'all' : id))
    setGroup('all')
    setLevel('all')
    setQuery('')
  }

  const hasFilter = query !== '' || group !== 'all' || level !== 'all' || pathId !== 'all'

  return (
    <div className="space-y-6">
      {/* 导语 */}
      <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-5 py-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <BookOpen className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-indigo-900">理论知识地图</h2>
            <p className="mt-1 text-[13px] leading-6 text-indigo-900/80">
              原来四份讲义按"章节"堆放，容易学完就忘、也不知道彼此什么关系。这里按
              <b className="text-indigo-900">先懂什么、再懂什么</b>重新归类成 {stats.groups} 组、
              {stats.concepts} 个概念：每个都用一句话说清、一个类比记住、一个实验验证。
              原来的四份完整讲义一页没删，随时可以从概念卡跳回去。
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-indigo-200/70 pt-2.5 text-[12px] text-indigo-900/70">
          <span>{stats.concepts} 个概念</span>
          <span>{stats.groups} 个知识组</span>
          <span>{stats.paths} 条学习路线</span>
          <span>{stats.clips} 段动画</span>
          <span>{stats.verifyLinks} 个实验验证入口</span>
        </div>
      </div>

      {/* 检索条 */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜概念、公式、误区…例如「熵」「过拟合」「标准化」「赌徒谬误」"
            className="h-10 border-stone-200 bg-white pl-9 pr-9 text-sm"
            aria-label="搜索理论概念"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
              aria-label="清空搜索"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* 知识组标签 */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setGroup('all')}
            className={`rounded-full border px-3 py-1 text-[12px] transition-colors ${
              group === 'all'
                ? 'border-indigo-600 bg-indigo-600 text-white'
                : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-100'
            }`}
          >
            全部 <span className="ml-1 opacity-70">{THEORY_CONCEPTS.length}</span>
          </button>
          {THEORY_GROUPS.map((g) => {
            const count = THEORY_CONCEPTS.filter((c) => c.group === g.id).length
            const active = group === g.id
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setGroup(active ? 'all' : g.id)}
                className={`rounded-full border px-3 py-1 text-[12px] transition-colors ${
                  active ? g.chip : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-100'
                }`}
              >
                <span className="mr-1 font-mono text-[11px] opacity-60">{g.index}</span>
                {g.name} <span className="ml-1 opacity-70">{count}</span>
              </button>
            )
          })}
          {hasFilter && (
            <Button variant="ghost" size="sm" className="h-7 px-2 text-[11px] text-stone-500" onClick={reset}>
              <RotateCcw className="mr-1 h-3 w-3" /> 重置筛选
            </Button>
          )}
        </div>

        {/* 难度筛选 */}
        <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
          <span className="mr-1 text-stone-400">难度</span>
          {LEVELS.map((lv) => (
            <button
              key={String(lv)}
              type="button"
              onClick={() => setLevel(lv)}
              className={`rounded border px-2 py-0.5 transition-colors ${
                level === lv
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                  : 'border-stone-200 bg-white text-stone-500 hover:bg-stone-100'
              }`}
            >
              {lv === 'all' ? '全部' : DIFFICULTY_META[lv].label}
            </button>
          ))}
        </div>
      </div>

      {/* 学习路径 */}
      <div>
        <div className="mb-2 flex items-center gap-2">
          <Route className="h-4 w-4 text-indigo-600" />
          <h3 className="text-sm font-semibold text-stone-700">不知道从哪开始？选一条路线</h3>
          {path && (
            <button type="button" onClick={() => setPathId('all')} className="ml-auto text-[12px] text-indigo-600 hover:underline">
              退出路线
            </button>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {LEARNING_PATHS.map((p) => {
            const active = pathId === p.id
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => choosePath(p.id)}
                className={`rounded-lg border px-3 py-2.5 text-left transition-all ${
                  active
                    ? 'border-indigo-400 bg-indigo-50 ring-1 ring-indigo-300'
                    : 'border-stone-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-stone-800">{p.name}</span>
                  <span className="shrink-0 rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] text-stone-500">
                    {p.conceptIds.length} 步
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-5 text-stone-500">{p.desc}</p>
              </button>
            )
          })}
        </div>
      </div>

      {/* 概念分区 */}
      {sections.length === 0 ? (
        <div className="rounded-lg border border-dashed border-stone-300 bg-white px-5 py-10 text-center">
          <p className="text-sm text-stone-600">没有匹配的概念</p>
          <p className="mt-1 text-[12px] text-stone-400">换个关键词，或清空筛选再试</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={reset}>清空筛选</Button>
        </div>
      ) : (
        sections.map((s) => (
          <section key={s.id}>
            <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-xs text-stone-400">{s.index}</span>
              <h3 className="text-lg font-bold text-stone-800">{s.title}</h3>
              <span className="text-[13px] text-stone-500">{s.question}</span>
              <span className="ml-auto text-[11px] text-stone-400">{s.items.length} 个概念</span>
            </div>
            <p className="mb-3 text-[12px] leading-5 text-stone-500">{s.desc}</p>
            <div className="grid gap-4 md:grid-cols-2">
              {s.items.map((c) => (
                <ConceptCard
                  key={c.id}
                  concept={c}
                  open={openIds.has(c.id)}
                  step={s.isPath ? s.items.indexOf(c) + 1 : undefined}
                  stepTotal={s.isPath ? s.items.length : undefined}
                  onToggle={() => toggle(c.id)}
                  onGo={(p) => navigate(p)}
                  onRelated={focusConcept}
                />
              ))}
            </div>
          </section>
        ))
      )}

      {/* 用法说明 */}
      <div className="grid gap-3 rounded-xl border border-stone-200 bg-white px-5 py-4 sm:grid-cols-3">
        <div className="flex gap-2">
          <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
          <p className="text-[12px] leading-5 text-stone-600">
            <b className="text-stone-700">一句话定义</b>：先记住它"是什么"，不堆术语。
          </p>
        </div>
        <div className="flex gap-2">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p className="text-[12px] leading-5 text-stone-600">
            <b className="text-stone-700">生活类比</b>：把公式挂到一个见过的场景上。
          </p>
        </div>
        <div className="flex gap-2">
          <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <p className="text-[12px] leading-5 text-stone-600">
            <b className="text-stone-700">去哪验证</b>：点按钮进实验亲手调参数，看结论怎么变。
          </p>
        </div>
      </div>
    </div>
  )
}
