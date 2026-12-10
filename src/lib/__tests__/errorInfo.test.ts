// errorInfo 单测：把异常翻译成学生看得懂的说明
import { describe, expect, it } from 'vitest'
import { describeError } from '@/lib/errorInfo'

describe('describeError', () => {
  it('分块加载失败 → 提示刷新', () => {
    const err = new Error('Failed to fetch dynamically imported module: /assets/TheoryLab-abc.js')
    const brief = describeError(err)
    expect(brief.isChunkError).toBe(true)
    expect(brief.title).toContain('没加载出来')
  })

  it('识别 ChunkLoadError 名称', () => {
    const err = new Error('Loading chunk 12 failed')
    err.name = 'ChunkLoadError'
    expect(describeError(err).isChunkError).toBe(true)
  })

  it('识别 Safari 的导入失败文案', () => {
    expect(describeError(new Error('Importing a module script failed.')).isChunkError).toBe(true)
  })

  it('普通渲染异常 → 提示重试并带上原始信息', () => {
    const brief = describeError(new TypeError('Cannot read properties of undefined'))
    expect(brief.isChunkError).toBe(false)
    expect(brief.title).toBe('这个页面出了点问题')
    expect(brief.detail).toContain('Cannot read properties of undefined')
  })

  it('非 Error 值也能安全处理', () => {
    expect(describeError('boom').detail).toBe('boom')
    expect(describeError(undefined).detail).toBe('')
    expect(describeError({ nope: true }).isChunkError).toBe(false)
  })
})
