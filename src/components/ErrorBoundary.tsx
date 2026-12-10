// ============================================================
// ErrorBoundary —— 别让一个实验页的异常把整站变成白屏
// ============================================================
//
// 没有错误边界时：某个实验页抛异常 → React 卸载整棵树 → 学生只看到空白，
// 既不知道出了什么事，也没法点导航离开。
//
// 这里做三件事：
//   1. 把异常拦在页面区域内，顶部导航与页脚照常可用；
//   2. 把异常翻译成学生能懂的话（分块加载失败 / 页面自身出错）；
//   3. 给出可执行的动作：重试、刷新、回首页。
//
// 用法上配合 key={location.pathname}：换页时自动复位，
// 避免「上一个页面的错误」挡住下一个页面的正常渲染。
import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, Home, RefreshCw, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { describeError } from '@/lib/errorInfo'

interface Props {
  children: ReactNode
  /** 兜底文案里的模块名，如「分类实验」；不传则不显示 */
  scope?: string
}

interface State {
  /** 捕获到的异常；null 表示当前正常 */
  error: unknown
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  /** 渲染期抛错时由 React 调用，把异常写进 state 以便渲染兜底 UI */
  static getDerivedStateFromError(error: unknown): State {
    return { error }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    // 保留完整堆栈，方便排查；学生侧只看兜底文案
    console.error('[ErrorBoundary] 渲染异常', error, info.componentStack)
  }

  private retry = () => this.setState({ error: null })

  private reload = () => window.location.reload()

  private goHome = () => {
    window.location.hash = '#/'
    this.setState({ error: null })
  }

  render() {
    const { error } = this.state
    if (error === null) return this.props.children

    const brief = describeError(error)

    return (
      <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-6 py-12 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <AlertTriangle className="h-5 w-5" />
        </span>

        <h2 className="mt-4 text-base font-bold text-stone-800">
          {this.props.scope ? `${this.props.scope} · ` : ''}
          {brief.title}
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-stone-600">
          {brief.detail || '页面在渲染时抛出了异常，其他模块不受影响。'}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {brief.isChunkError ? (
            <Button onClick={this.reload}>
              <RefreshCw className="mr-1 h-3.5 w-3.5" />
              刷新页面
            </Button>
          ) : (
            <Button onClick={this.retry}>
              <RotateCcw className="mr-1 h-3.5 w-3.5" />
              重试
            </Button>
          )}
          <Button variant="outline" onClick={this.goHome}>
            <Home className="mr-1 h-3.5 w-3.5" />
            回首页
          </Button>
        </div>

        <p className="mt-4 text-xs text-stone-400">
          顶部导航仍然可用，可以直接切到别的模块继续学习。
        </p>
      </div>
    )
  }
}
