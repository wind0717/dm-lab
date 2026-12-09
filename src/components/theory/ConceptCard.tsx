// ============================================================
// 概念卡：一句话定义 / 生活类比 / 去哪验证
// ============================================================
// 默认只露"定义 + 类比 + 去哪验证"三层，公式、误区、关联概念
// 收在折叠区里 —— 保持页面安静，学生想深挖再展开。
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  ArrowRight, BookOpen, ChevronDown, ChevronUp, FlaskConical,
  Lightbulb, Play, TriangleAlert, Link2, Sigma,
} from 'lucide-react'
import {
  DIFFICULTY_META, THEORY_GROUPS, conceptById,
  type TheoryConcept, type VerifyLink,
} from '@/lib/theoryTaxonomy'
import { infoTheoryClips, mathBasicsClips } from '@/lib/animClips'
import type { DemoClip } from '@/components/ManimDemo'

const ALL_CLIPS: Record<string, DemoClip> = Object.fromEntries(
  [...mathBasicsClips, ...infoTheoryClips].map((c) => [c.id, c]),
)

/** 跨模块跳转：把 (page, subTab) 翻译成 HashRouter 路径 */
export function verifyPath(v: VerifyLink): string {
  const base: Record<VerifyLink['page'], string> = {
    home: '/',
    theory: '/theory/map',
    prep: '/prep',
    tree: '/tree/workbench',
    cluster: '/cluster/kmeans',
    assoc: '/assoc',
  }
  if (!v.subTab) return base[v.page]
  return base[v.page].replace(/\/[^/]+$/, `/${v.subTab}`)
}

/** 讲义定位：带 focus 参数，TheoryLab 会滚到对应的小节并高亮 */
export function readingPath(c: TheoryConcept): string {
  return `/theory/${c.reading.tab}?focus=${encodeURIComponent(c.id)}`
}

interface Props {
  concept: TheoryConcept
  open: boolean
  /** 学习路径模式下的第几步（1 起）；普通模式为 undefined */
  step?: number
  stepTotal?: number
  onToggle: () => void
  onGo: (path: string) => void
  /** 点击关联概念：让父级展开并滚动到那张卡 */
  onRelated: (id: string) => void
}

export default function ConceptCard({
  concept: c, open, step, stepTotal, onToggle, onGo, onRelated,
}: Props) {
  const group = THEORY_GROUPS.find((g) => g.id === c.group)!
  const diff = DIFFICULTY_META[c.level]
  const clips = (c.clipIds ?? []).map((id) => ALL_CLIPS[id]).filter(Boolean)

  return (
    <Card
      id={`concept-${c.id}`}
      className={`scroll-mt-24 border-stone-200 bg-white shadow-sm transition-shadow hover:shadow-md ${open ? 'ring-1 ring-indigo-200' : ''}`}
    >
      <div className="p-4 sm:p-5">
        {/* 标题行：点击整块折叠 */}
        <button type="button" onClick={onToggle} className="block w-full text-left" aria-expanded={open}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {step !== undefined && (
                  <span className="rounded bg-indigo-600 px-1.5 py-0.5 font-mono text-[11px] font-medium text-white">
                    第 {step}/{stepTotal} 步
                  </span>
                )}
                <h3 className="text-base font-semibold text-stone-800">{c.name}</h3>
                {c.en && <span className="text-[11px] text-stone-400">{c.en}</span>}
              </div>
              <p className="mt-2 text-[13px] leading-6 text-stone-700">{c.oneLiner}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span className={`rounded border px-1.5 py-0.5 text-[11px] ${diff.chip}`}>{diff.label}</span>
              {open ? (
                <ChevronUp className="h-4 w-4 text-stone-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-stone-400" />
              )}
            </div>
          </div>
        </button>

        {/* 生活类比：始终可见，零基础学生最先看这块 */}
        <div className={`mt-3 flex gap-2 rounded-lg border px-3 py-2.5 ${group.accent}`}>
          <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-500" />
          <p className="text-[13px] leading-6 text-stone-700">
            <span className="font-medium text-stone-500">打个比方：</span>
            {c.analogy}
          </p>
        </div>

        {/* 标签行：动画 / 关键词 */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className={`rounded border px-1.5 py-0.5 text-[11px] ${group.chip}`}>{group.name}</span>
          {clips.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[11px] text-stone-600">
              <Play className="h-2.5 w-2.5" />
              {clips.length} 段动画
            </span>
          )}
          {c.keywords.slice(0, 3).map((k) => (
            <span key={k} className="rounded bg-stone-100 px-1.5 py-0.5 text-[11px] text-stone-500">{k}</span>
          ))}
        </div>

        {/* 折叠区：想深挖再展开 */}
        {open && (
          <div className="mt-4 space-y-3 border-t border-stone-100 pt-4 text-[13px] leading-6">
            {c.formula && (
              <div className="flex gap-2 rounded-lg bg-stone-50 px-3 py-2.5 ring-1 ring-stone-200">
                <Sigma className="mt-1 h-3.5 w-3.5 shrink-0 text-indigo-600" />
                <div>
                  <p className="text-[11px] font-medium text-stone-500">公式直觉</p>
                  <p className="mt-0.5 font-mono text-[12px] leading-5 text-indigo-800">{c.formula}</p>
                </div>
              </div>
            )}
            <div>
              <p className="text-[11px] font-medium text-stone-500">在这门课里用在哪</p>
              <p className="mt-0.5 text-stone-700">{c.why}</p>
            </div>
            <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2.5">
              <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <div>
                <p className="text-[11px] font-medium text-amber-800">最容易踩的坑</p>
                <p className="mt-0.5 text-stone-700">{c.pitfall}</p>
              </div>
            </div>
            {clips.length > 0 && (
              <div>
                <p className="text-[11px] font-medium text-stone-500">配套动画（在对应讲义页展开观看）</p>
                <ul className="mt-1 space-y-0.5">
                  {clips.map((clip) => (
                    <li key={clip.id} className="flex items-center gap-1.5 text-[12px] text-stone-600">
                      <Play className="h-2.5 w-2.5 text-indigo-500" />
                      {clip.desc}
                      <span className="text-stone-400">· {clip.duration}s</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div>
              <p className="flex items-center gap-1 text-[11px] font-medium text-stone-500">
                <Link2 className="h-3 w-3" /> 相关概念（点击直达）
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {c.related.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onRelated(id) }}
                    className="rounded border border-indigo-200 bg-white px-2 py-0.5 text-[11px] text-indigo-700 hover:bg-indigo-50"
                  >
                    {conceptById(id)?.name ?? id}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 行动区：看讲义 + 去实验验证 */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3">
          <Button
            size="sm"
            variant="outline"
            className="h-7 border-indigo-200 px-2.5 text-[11px] text-indigo-700 hover:bg-indigo-50"
            onClick={() => onGo(readingPath(c))}
            title={c.reading.label}
          >
            <BookOpen className="mr-1 h-3 w-3" />
            看讲义 · {c.reading.label}
            <ArrowRight className="ml-1 h-3 w-3" />
          </Button>
          {c.verify.map((v) => (
            <Button
              key={v.label}
              size="sm"
              variant="ghost"
              className="h-7 px-2 text-[11px] text-stone-600 hover:bg-stone-100 hover:text-stone-800"
              onClick={() => onGo(verifyPath(v))}
            >
              <FlaskConical className="mr-1 h-3 w-3" />
              {v.label}
              <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          ))}
          <button
            type="button"
            onClick={onToggle}
            className="ml-auto text-[11px] text-stone-400 hover:text-indigo-600"
          >
            {open ? '收起详情' : '展开详情'}
          </button>
        </div>
      </div>
    </Card>
  )
}
