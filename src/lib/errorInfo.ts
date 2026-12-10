// ============================================================
// errorInfo —— 把渲染异常翻译成学生看得懂的说明（纯函数）
// ============================================================
//
// 教学平台最怕「白屏」：学生只会看到一片空白，不知道是网络问题、
// 浏览器问题还是页面本身坏了。这里把常见异常归类，给出可执行的建议。

export interface ErrorBrief {
  /** 一句话结论 */
  title: string
  /** 具体原因（可能为空） */
  detail: string
  /** 是否为代码分块加载失败（发版后旧页面请求已不存在的 chunk 时常见） */
  isChunkError: boolean
}

/** 识别 Vite / Webpack 的动态导入加载失败 */
function looksLikeChunkError(err: unknown): boolean {
  if (!(err instanceof Error)) return false
  const text = `${err.name} ${err.message}`
  return (
    err.name === 'ChunkLoadError' ||
    /Failed to fetch dynamically imported module/i.test(text) ||
    /Importing a module script failed/i.test(text) ||
    /Loading chunk \d+ failed/i.test(text) ||
    /error loading dynamically imported module/i.test(text)
  )
}

/** 把任意 catch 到的东西转成可展示的说明 */
export function describeError(err: unknown): ErrorBrief {
  const isChunkError = looksLikeChunkError(err)
  const detail = err instanceof Error ? err.message : typeof err === 'string' ? err : ''

  if (isChunkError) {
    return {
      title: '这个模块没加载出来',
      detail: '平台刚更新过版本，旧页面还在请求已经下线的文件。刷新一下就能恢复。',
      isChunkError: true,
    }
  }
  return {
    title: '这个页面出了点问题',
    detail,
    isChunkError: false,
  }
}
