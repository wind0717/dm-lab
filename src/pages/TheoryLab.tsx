// 模块一：理论基础
//
// 结构（重构后）：
//   「知识地图」= 归类检索层（新增，默认落地页）
//   math / info / gini / model = 四份完整讲义（原样保留，一个字没删）
//   quiz = 随堂测
//
// 概念卡通过 /theory/<tab>?focus=<conceptId|anchor> 跳回讲义，
// 本页读取 focus 后滚动到对应小节并高亮；旧的 /theory/math 等
// URL 全部继续有效，收藏夹和课件里的链接不会失效。
import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ArrowLeft, Map } from 'lucide-react'
import TheoryMap from '@/components/theory/TheoryMap'
import MathBasics from '@/pages/theory/MathBasics'
import InfoTheory from '@/pages/theory/InfoTheory'
import GiniFamily from '@/pages/theory/GiniFamily'
import ModelThinking from '@/pages/theory/ModelThinking'
import Quiz from '@/components/Quiz'
import { theoryQuiz } from '@/lib/quizzes'
import { anchorOfFocus, conceptById } from '@/lib/theoryTaxonomy'
import type { PageId, TheoryTab } from '@/App'

type TabId = TheoryTab

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'map', label: '知识地图' },
  { id: 'math', label: '数学基础急救包' },
  { id: 'info', label: '信息论全家桶' },
  { id: 'gini', label: 'GINI 与不纯度家族' },
  { id: 'model', label: '模型思维实验室' },
  { id: 'quiz', label: '随堂测' },
]

const VALID: TabId[] = TABS.map((t) => t.id)

export default function TheoryLab({
  onNavigate,
  routeTab = 'map',
}: {
  onNavigate?: (p: PageId, subTab?: string) => void
  routeTab?: TabId
}) {
  const routerNavigate = useNavigate()
  const location = useLocation()
  // 兜底非法子页签（如手输 #/theory/xxx）
  const tab: TabId = VALID.includes(routeTab) ? routeTab : 'map'
  const focus = new URLSearchParams(location.search).get('focus')
  const focusConcept = focus ? conceptById(focus) : undefined
  const anchor = anchorOfFocus(focus)

  // 切换子页签时回到顶部，避免从长页签底部切过来后落在半中腰
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab])

  // 从知识地图跳来的：等讲义渲染完，滚到对应小节并短暂高亮
  useEffect(() => {
    if (tab === 'map' || !anchor) return
    let clearTimer = 0
    const timer = window.setTimeout(() => {
      const el = document.getElementById(anchor)
      if (!el) return
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      el.classList.remove('theory-focus')
      window.requestAnimationFrame(() => {
        el.classList.add('theory-focus')
        clearTimer = window.setTimeout(() => el.classList.remove('theory-focus'), 2600)
      })
    }, 180)
    return () => {
      window.clearTimeout(timer)
      window.clearTimeout(clearTimer)
    }
  }, [tab, anchor, focus])

  return (
    <div>
      {/* 子页签 —— 由 URL 驱动，链接可直达、刷新不丢 */}
      <div className="mx-auto max-w-5xl px-6 pt-6">
        <div className="inline-flex flex-wrap rounded-lg border border-stone-200 bg-white p-1 shadow-sm">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => routerNavigate(`/theory/${t.id}`)}
              className={`rounded-md px-4 py-1.5 text-sm transition-colors ${
                tab === t.id ? 'bg-indigo-600 font-medium text-white' : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-6 py-6">
        {/* 从知识地图跳转时的"我在哪"提示，避免学生迷路 */}
        {anchor && tab !== 'map' && (
          <div className="mb-5 flex flex-wrap items-center gap-3 rounded-lg border border-indigo-200 bg-indigo-50/70 px-4 py-2.5">
            <Map className="h-4 w-4 shrink-0 text-indigo-600" />
            <p className="min-w-0 flex-1 text-[13px] leading-6 text-indigo-900">
              {focusConcept ? (
                <>
                  来自知识地图 · <b>{focusConcept.name}</b>：已定位到「{focusConcept.reading.label}」，往下滑看完整推导与可操作实验。
                </>
              ) : (
                <>来自知识地图 · 已定位到对应讲义小节。</>
              )}
            </p>
            <button
              type="button"
              onClick={() => routerNavigate('/theory/map')}
              className="inline-flex items-center gap-1 rounded border border-indigo-300 bg-white px-2 py-1 text-[12px] text-indigo-700 hover:bg-indigo-100"
            >
              <ArrowLeft className="h-3 w-3" />
              返回知识地图
            </button>
          </div>
        )}

        {tab === 'map' && <TheoryMap />}
        {tab === 'math' && <MathBasics onNavigate={onNavigate} />}
        {tab === 'info' && <InfoTheory onNavigate={onNavigate} />}
        {tab === 'gini' && <GiniFamily onNavigate={onNavigate} />}
        {tab === 'model' && <ModelThinking onNavigate={onNavigate} />}
        {tab === 'quiz' && <Quiz quizId="theory" title="随堂测 · 理论基础" subtitle="共 6 题 · 建议 8 分钟" questions={theoryQuiz} />}
      </div>
    </div>
  )
}
