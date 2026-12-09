// ============================================================
// 理论归类重构 —— 浏览器端回归验证
// 运行：node scripts/verify-theory.mjs
// 默认连本地 8080（构建产物），可用 BASE=http://localhost:xxxx 覆盖。
// 检查：知识地图渲染 / 搜索与路径 / 讲义精准定位 / 旧 URL 兼容。
// ============================================================
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
import path from 'node:path'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const BASE = process.env.BASE ?? 'http://localhost:8080/'
const SHOT_DIR = path.join(process.cwd(), 'audit-shots', 'theory-map')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const results = []
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
}

async function goto(page, hash) {
  await page.goto(`${BASE}#${hash}`, { waitUntil: 'networkidle2', timeout: 30000 })
  await sleep(400)
}

async function overflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})

try {
  const page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900 })
  fs.mkdirSync(SHOT_DIR, { recursive: true })

  // 1. 知识地图
  await goto(page, '/theory/map')
  await page.waitForFunction(() => document.body.innerText.includes('理论知识地图'), { timeout: 15000 })
  const cards = await page.$$eval('[id^="concept-"]', (els) => els.length)
  check('知识地图渲染 26 张概念卡', cards === 26, `实际 ${cards} 张`)
  check('1440 视口无横向溢出', (await overflow(page)) <= 2)
  await page.screenshot({ path: path.join(SHOT_DIR, 'map-1440.png'), fullPage: false })

  // 2. 搜索
  await page.type('input[aria-label="搜索理论概念"]', '熵')
  await sleep(350)
  const searched = await page.$$eval('[id^="concept-"]', (els) => els.length)
  check('搜索「熵」能过滤概念', searched > 0 && searched < 26, `命中 ${searched} 张`)

  // 3. 学习路径
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.innerText.includes('决策树专题路线'))
    btn?.click()
  })
  await sleep(350)
  const pathCards = await page.$$eval('[id^="concept-"]', (els) => els.length)
  const hasStep = await page.evaluate(() => document.body.innerText.includes('第 1/7 步'))
  check('学习路径按序展示 7 步', pathCards === 7 && hasStep, `实际 ${pathCards} 张 / 步骤标记 ${hasStep}`)

  // 4. 概念卡 → 讲义精准定位
  await goto(page, '/theory/info?focus=gain-ratio')
  const banner = await page.evaluate(() => document.body.innerText.includes('来自知识地图'))
  const anchorOk = await page.evaluate(() => Boolean(document.getElementById('info-gainratio')))
  await sleep(700)
  const highlighted = await page.evaluate(() =>
    document.getElementById('info-gainratio')?.classList.contains('theory-focus') ?? false,
  )
  const scrolled = await page.evaluate(() => window.scrollY)
  check('focus 提示条 + 锚点存在', banner && anchorOk)
  check('滚动定位并高亮目标小节', highlighted && scrolled > 0, `scrollY=${scrolled}`)
  await page.screenshot({ path: path.join(SHOT_DIR, 'focus-1440.png'), fullPage: false })

  // 5. 旧 URL 兼容
  await goto(page, '/theory/math')
  check('旧 URL /theory/math 仍可用', await page.evaluate(() => document.body.innerText.includes('① 概率与统计直觉')))
  await goto(page, '/theory/quiz')
  check('旧 URL /theory/quiz 仍可用', await page.evaluate(() => document.body.innerText.includes('随堂测 · 理论基础')))

  // 6. 窄屏
  await page.setViewport({ width: 768, height: 900 })
  await goto(page, '/theory/map')
  check('768 视口无横向溢出', (await overflow(page)) <= 2, `差值 ${await overflow(page)}`)
  await page.screenshot({ path: path.join(SHOT_DIR, 'map-768.png'), fullPage: false })

  const failed = results.filter((r) => !r.ok)
  console.log(`\n合计 ${results.length} 项，通过 ${results.length - failed.length}，失败 ${failed.length}`)
  console.log(`截图：${SHOT_DIR}`)
  process.exitCode = failed.length ? 1 : 0
} finally {
  await browser.close()
}
