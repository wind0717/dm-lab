// ============================================================
// P0 两项回归验证 —— 错误边界 + 测验进度持久化
// 运行：node scripts/verify-p0.mjs
// 默认连本地 8080（构建产物），可用 BASE=http://localhost:xxxx 覆盖。
// ============================================================
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
import path from 'node:path'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const BASE = process.env.BASE ?? 'http://localhost:8080/'
const SHOT_DIR = path.join(process.cwd(), 'audit-shots', 'p0')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const results = []
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
}

/** 每道题的容器（Quiz 组件里题卡是 div.rounded-lg.border.p-3） */
const QUESTION_CARD = 'div.rounded-lg.border.p-3'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})

try {
  fs.mkdirSync(SHOT_DIR, { recursive: true })

  // ---------- A. 测验进度持久化 ----------
  {
    const page = await browser.newPage()
    await page.setViewport({ width: 1440, height: 900 })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))

    await page.goto(`${BASE}#/tree/quiz`, { waitUntil: 'networkidle2', timeout: 30000 })
    await sleep(600)
    await page.evaluate(() => localStorage.clear()) // 从干净状态开始
    await page.reload({ waitUntil: 'networkidle2' })
    await page.waitForFunction(() => document.body.innerText.includes('随堂测 · 分类'), { timeout: 15000 })

    const pickedCount = () =>
      page.evaluate(
        (sel) =>
          [...document.querySelectorAll(sel)].filter((c) => c.querySelector('button')?.textContent.includes('✓'))
            .length,
        QUESTION_CARD,
      )

    check('初始无已选选项', (await pickedCount()) === 0)

    // 每题选第一个选项
    const clickedN = await page.evaluate((sel) => {
      const cards = [...document.querySelectorAll(sel)]
      let n = 0
      for (const c of cards) {
        const opt = c.querySelector('button')
        if (opt) {
          opt.click()
          n++
        }
      }
      return n
    }, QUESTION_CARD)
    await sleep(300)
    check('已为每题选择一项', clickedN >= 5, `点击 ${clickedN} 题`)
    const beforeReload = await pickedCount()

    // 刷新：进度应当保留
    await page.reload({ waitUntil: 'networkidle2' })
    await page.waitForFunction(() => document.body.innerText.includes('随堂测 · 分类'), { timeout: 15000 })
    await sleep(400)
    const afterReload = await pickedCount()
    check('刷新后作答保留', afterReload === beforeReload && afterReload > 0, `刷新前 ${beforeReload} / 刷新后 ${afterReload}`)
    check(
      '出现「已恢复上次进度」提示',
      await page.evaluate(() => document.body.innerText.includes('已恢复上次进度')),
    )

    const stored = await page.evaluate(() => localStorage.getItem('dm-lab:local:quiz:classify'))
    check('localStorage 已写入存档', typeof stored === 'string' && stored.includes('"sig"'), stored ? `${stored.length} 字节` : 'null')

    // 提交
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('提交并查看解析'))
      if (btn) btn.click()
    })
    await sleep(400)
    check('提交后显示得分', await page.evaluate(() => /分 · /.test(document.body.innerText)))

    // 再刷新：提交状态与得分应保留
    await page.reload({ waitUntil: 'networkidle2' })
    await page.waitForFunction(() => document.body.innerText.includes('随堂测 · 分类'), { timeout: 15000 })
    await sleep(400)
    const stillSubmitted = await page.evaluate((sel) => {
      const text = document.body.innerText
      const optsDisabled = [...document.querySelectorAll(sel)].some((c) => c.querySelector('button')?.disabled)
      return { hasScore: /分 · /.test(text), optsDisabled }
    }, QUESTION_CARD)
    check(
      '刷新后提交状态与得分保留',
      stillSubmitted.hasScore && stillSubmitted.optsDisabled,
      JSON.stringify(stillSubmitted),
    )

    // 重做：清空
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.includes('重做'))
      if (btn) btn.click()
    })
    await sleep(300)
    check('重做后清空作答', (await pickedCount()) === 0)
    await page.reload({ waitUntil: 'networkidle2' })
    await page.waitForFunction(() => document.body.innerText.includes('随堂测 · 分类'), { timeout: 15000 })
    await sleep(300)
    check('重做后刷新仍为空', (await pickedCount()) === 0)

    // 另一份测验互不干扰
    await page.goto(`${BASE}#/theory/quiz`, { waitUntil: 'networkidle2' })
    await sleep(500)
    const other = await page.evaluate(() => localStorage.getItem('dm-lab:local:quiz:theory'))
    check('不同测验存档互相独立', other === null || !other.includes('classify'), other ? '已存在独立存档' : '无存档')

    check('测验流程无页面报错', errors.length === 0, errors[0] ?? '')
    await page.close()
  }

  // ---------- B. 题目变更后旧存档作废 ----------
  {
    const page = await browser.newPage()
    await page.goto(`${BASE}#/cluster/quiz`, { waitUntil: 'networkidle2', timeout: 30000 })
    await sleep(500)
    // 伪造一份「题目指纹对不上」的存档
    await page.evaluate(() => {
      localStorage.setItem(
        'dm-lab:local:quiz:cluster',
        JSON.stringify({ v: 1, sig: 'q1-deadbeef', answers: { c1: [0] }, submitted: true }),
      )
    })
    await page.reload({ waitUntil: 'networkidle2' })
    await page.waitForFunction(() => document.body.innerText.includes('随堂测 · 聚类'), { timeout: 15000 })
    await sleep(400)
    const state = await page.evaluate((sel) => ({
      picked: [...document.querySelectorAll(sel)].filter((c) => c.querySelector('button')?.textContent.includes('✓')).length,
      hasScore: /分 · /.test(document.body.innerText),
      restoredBadge: document.body.innerText.includes('已恢复上次进度'),
    }), QUESTION_CARD)
    check('指纹不符的旧存档被作废', state.picked === 0 && !state.hasScore && !state.restoredBadge, JSON.stringify(state))
    const after = await page.evaluate(() => localStorage.getItem('dm-lab:local:quiz:cluster'))
    check('脏存档已被空白快照覆盖', after !== null && after.includes('"answers":{}'), after ? '已覆盖' : 'null')
    await page.close()
  }

  // ---------- C. 错误边界：分块加载失败 ----------
  {
    const page = await browser.newPage()
    await page.setViewport({ width: 1440, height: 900 })
    await page.setRequestInterception(true)
    page.on('request', (req) => {
      if (/\/assets\/TheoryLab-.*\.js/.test(req.url())) req.abort()
      else req.continue()
    })

    await page.goto(`${BASE}#/theory/map`, { waitUntil: 'domcontentloaded', timeout: 30000 })
    await page.waitForFunction(() => document.body.innerText.includes('没加载出来'), { timeout: 20000 })
    const fb = await page.evaluate(() => ({
      text: document.body.innerText,
      hasHeader: !!document.querySelector('header'),
      hasReload: [...document.querySelectorAll('button')].some((b) => b.textContent.includes('刷新页面')),
      hasHome: [...document.querySelectorAll('button')].some((b) => b.textContent.includes('回首页')),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }))
    check('分块加载失败时显示可读兜底', fb.text.includes('这个模块没加载出来'))
    check('兜底提供「刷新页面」与「回首页」', fb.hasReload && fb.hasHome)
    check('顶部导航仍然可用（未整页白屏）', fb.hasHeader)
    check('兜底页无横向溢出', fb.overflow === 0, `overflow=${fb.overflow}`)
    await page.screenshot({ path: path.join(SHOT_DIR, 'error-boundary-chunk.png') })

    // 换一个模块：边界应随路由复位
    await page.goto(`${BASE}#/assoc`, { waitUntil: 'networkidle2', timeout: 30000 })
    await sleep(600)
    const other = await page.evaluate(() => document.body.innerText)
    check('换页后错误边界自动复位', !other.includes('没加载出来') && other.includes('关联'), other.slice(0, 40))
    await page.close()
  }

  // ---------- D. 错误边界：组件渲染期抛错 ----------
  {
    const page = await browser.newPage()
    await page.setViewport({ width: 1440, height: 900 })
    const pageErrors = []
    const consoleErrors = []
    page.on('pageerror', (e) => pageErrors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text())
    })

    await page.goto(`${BASE}#/theory/map`, { waitUntil: 'networkidle2', timeout: 30000 })
    await sleep(600)

    // 破坏 Math.log（信息论页渲染必用），再用 hash 做客户端跳页触发重渲染
    await page.evaluate(() => {
      Math.log = function () {
        throw new Error('测试用渲染异常')
      }
      window.location.hash = '#/theory/info'
    })
    await page.waitForFunction(() => document.body.innerText.includes('出了点问题'), { timeout: 15000 }).catch(() => {})
    await sleep(300)
    const st = await page.evaluate(() => ({
      text: document.body.innerText,
      hasHeader: !!document.querySelector('header'),
      hasRetry: [...document.querySelectorAll('button')].some((b) => b.textContent.includes('重试')),
      hasHome: [...document.querySelectorAll('button')].some((b) => b.textContent.includes('回首页')),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }))
    const caught = st.text.includes('出了点问题')
    check('渲染期异常被边界捕获（未白屏）', caught && st.hasHeader, caught ? '已显示兜底' : st.text.replace(/\n/g, ' ').slice(0, 60))
    check('兜底提供「重试」与「回首页」', st.hasRetry && st.hasHome)
    check('渲染兜底页无横向溢出', st.overflow === 0, `overflow=${st.overflow}`)
    // 被边界接住的异常不会再冒成 pageerror，React 改为走 console.error；
    // 我们要确认的是「边界确实记录了堆栈」，而不是静默吞掉。
    check(
      '异常由边界记录到控制台（含堆栈）',
      consoleErrors.some((t) => t.includes('[ErrorBoundary]')),
      consoleErrors[0]?.slice(0, 60) ?? '无 console.error',
    )
    check('异常未冒泡成未捕获错误', pageErrors.length === 0, pageErrors[0] ?? '')
    if (caught) await page.screenshot({ path: path.join(SHOT_DIR, 'error-boundary-render.png') })
    await page.close()
  }

  const failed = results.filter((r) => !r.ok)
  console.log(`\n合计 ${results.length} 项，失败 ${failed.length} 项`)
  if (failed.length) {
    console.log('失败项：')
    for (const f of failed) console.log(`  - ${f.name}${f.detail ? `（${f.detail}）` : ''}`)
    process.exitCode = 1
  }
} finally {
  await browser.close()
}
