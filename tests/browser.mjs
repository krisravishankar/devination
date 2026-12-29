import { strict as assert } from 'node:assert'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtemp, writeFile, readFile, rm } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import sharp from 'sharp'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'

const dir = await mkdtemp(join(tmpdir(), 'devination-smoke-'))
const shots = process.env.DEVINATION_SHOTS || dir
const out = resolve('plugins/devination')
const clients = {
  ...process.env,
  DEVINATION_NO_OPEN: '1',
  HOME: dir,
  CODEX_HOME: join(dir, 'cx'),
  CLAUDE_CONFIG_DIR: join(dir, 'cl'),
  COPILOT_HOME: join(dir, 'gh'),
}
const stamp = new Date().toISOString()
const secret = 'SENSITIVE_XYZ_000'
const sourceData = [
  [
    'cx/sessions/2026/rollout-x.jsonl',
    {
      type: 'event_msg',
      timestamp: stamp,
      payload: { type: 'user_message', message: 'write tests for ' + secret },
    },
  ],
  [
    'cl/projects/foo/session.jsonl',
    { type: 'user', timestamp: stamp, sessionId: 'abcx', message: { role: 'user', content: secret } },
  ],
  [
    'gh/session-state/id123/events.jsonl',
    { type: 'user.message', timestamp: stamp, data: { content: secret } },
  ],
]
for (const [path, event] of sourceData) {
  const file = join(dir, path)
  await mkdir(resolve(file, '..'), { recursive: true })
  await writeFile(file, JSON.stringify(event) + '\n')
}
const bin = join(out, 'devination.cjs')
const web = spawn(process.execPath, [bin, '--read'], {
  env: clients,
  stdio: ['ignore', 'pipe', 'inherit'],
})
const url = (await once(web.stdout, 'data'))[0].toString().trim()
const b = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
const page = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
page.setDefaultTimeout(6500)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (e) => {
  if (e.type() === 'error' && !e.text().includes('404')) errors.push(e.text().slice(0, 220))
})
page.on('request', (r) => {
  if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== new URL(url).origin)
    errors.push('Unexpected network access')
})
const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
const shot = async (name) => {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(200)
  await page.screenshot({ path: join(shots, name + '.png'), fullPage: true })
}
try {
  await page.goto(url)
  await page.getByText(/January 1, .*Today/).waitFor()
  assert.equal(await page.getByRole('button', { name: /months?/i }).count(), 0)
  await shot('setup')
  assert.equal(
    (
      await fetch(new URL('reading', url), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      })
    ).status,
    404,
  )
  // Hold one response long enough to observe a status update, then check cleanup.
  await page.route(
    '**/reading',
    async (route) => {
      const response = await route.fetch()
      await new Promise((resolve) => setTimeout(resolve, 3200))
      await route.fulfill({ response })
    },
    { times: 1 },
  )
  await click('Reveal my cards')
  await page.getByText('Looking for patterns in your sessions').waitFor()
  await page.getByText('Counting the prompts behind the magic').waitFor()
  await shot('waiting')
  await page.getByText('human prompts').waitFor()
  assert.equal(await page.locator('.bigNum').innerText(), '3')
  assert(!(await page.content()).includes(secret))
  await click('Edit')
  await page.getByRole('checkbox', { name: 'Claude Code' }).click()
  await click('Reveal my cards')
  await page.getByText('human prompts').waitFor()
  await page.locator('.bigNum').filter({ hasText: /^2$/ }).waitFor()
  assert.equal(await page.locator('.bigNum').innerText(), '2')
  console.log('Local consent, scan and source filtering passed')
  await page.goto(pathToFileURL(join(out, 'Devination.html')).href)
  await page.getByText('Try demo').waitFor()
  for (const [w, h] of [
    [1440, 900],
    [1280, 720],
    [768, 1024],
    [390, 844],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    const rect = await page.getByText('Try demo').boundingBox()
    assert(rect.y + rect.height <= h, 'Hero actions below fold at ' + w)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), w)
    if (w === 1440 || w === 390) await shot('home' + w)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await click('The deck')
  assert.equal(await page.locator('.library-grid button').count(), 12)
  await page.locator('.library-grid img').evaluateAll((els) => Promise.all(els.map((i) => i.decode())))
  await click('Justice')
  await click('Next card')
  await page.getByRole('heading', { name: 'Death' }).waitFor()
  await click('Close')
  await click('Install plugin')
  for (const host of ['codex', 'claude', 'copilot']) {
    await page.locator('.install .tabs button').nth(['claude', 'copilot', 'codex'].indexOf(host)).click()
    const cmd = await page.locator('.command code').innerText()
    assert(cmd.includes(host + ' plugin marketplace add krisravishankar/devination'))
    assert(cmd.endsWith('devination@devination'))
  }
  await click('Close')
  await click('Get my reading')
  await page.locator('input[type=file]').setInputFiles(sourceData.map(([path]) => join(dir, path)))
  await click('Reveal my cards')
  await page.getByText('human prompts').waitFor()
  assert.equal(await page.locator('.bigNum').innerText(), '3')
  await click('Home')
  console.log('Deck, GitHub install commands, history import and responsive checks passed')
  await click('Try demo')
  await page.getByText('human prompts').waitFor()
  const removed = /active days|arcana power|comeback line|[◆◇]/i
  assert.doesNotMatch(await page.locator('body').innerText(), removed)
  await shot('stats')
  await page.getByText(/Badges ·/).click()
  const badgeNames = await page.locator('.badgegrid b').allTextContents()
  assert.equal(badgeNames.length, 20)
  await click('History')
  await click('Draw my cards')
  await shot('draw')
  await click('Past · Reveal card')
  await click('Reveal all')
  await page.locator('.interpretation').waitFor()
  await shot('reading')
  await click('Save reading')
  const activeCards = () => page.locator('.drawrow .caption').allTextContents()
  const selectedCards = await activeCards()
  assert.doesNotMatch(await page.locator('body').innerText(), removed)
  const before = await page.locator('.quote-preview').innerText()
  await click('Remix fortunes')
  assert.notEqual(before, await page.locator('.quote-preview').innerText())
  assert.deepEqual(await activeCards(), selectedCards)
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text) => {
          window.caption = text
        },
      },
    })
  })
  await click('Copy caption')
  const caption = await page.evaluate(() => window.caption)
  const quotes = await page.locator('.quote-preview p').allTextContents()
  assert.doesNotMatch(caption, removed)
  assert.match(caption, /Jan 1 – /)
  assert.equal(caption.split('\n').length, 3)
  assert.ok(caption.endsWith(quotes[1].split('“')[1].split('”')[0]))
  const titles = await page.locator('.printed-facts h4').allTextContents()
  assert.equal(titles.length, 3)
  await page.evaluate(() => {
    const original = CanvasRenderingContext2D.prototype.fillText
    window.drawnText = []
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      window.drawnText.push(args[0])
      return original.apply(this, args)
    }
  })
  for (const [action, width, height] of [
    ['Save present card', 1080, 1920],
    ['Save full spread', 1800, 1200],
  ]) {
    const job = page.waitForEvent('download')
    await click(action)
    const download = await job
    const buf = await readFile(await download.path())
    const drawn = await page.evaluate(() => window.drawnText.splice(0))
    for (const title of titles) assert(drawn.includes(title.toUpperCase()))
    assert.doesNotMatch(drawn.join(' '), removed)
    const words = quotes[width === 1080 ? 0 : 1].split('“')[1].split('”')[0]
    assert(drawn.join(' ').includes(words))
    if (process.env.DEVINATION_SHOTS) await writeFile(join(shots, 'full' + width + '.png'), buf)
    const meta = await sharp(buf).metadata()
    assert.equal(meta.width, width)
    assert.equal(meta.height, height)
    await sharp(buf)
      .resize({ width: 640, height: 700, fit: 'inside' })
      .png()
      .toFile(join(shots, 'sample' + width + '.png'))
  }
  const gifJob = page.waitForEvent('download', { timeout: 30000 })
  await click('Save animated GIF')
  const animation = await gifJob
  assert.equal(animation.suggestedFilename(), 'Devination-reading.gif')
  const bytes = await readFile(await animation.path())
  const drawn = await page.evaluate(() => window.drawnText.splice(0))
  assert.doesNotMatch(drawn.join(' '), removed)
  for (const title of titles) assert(drawn.includes(title.toUpperCase()))
  for (const label of ['UPRIGHT', 'REVERSED']) assert.equal(drawn.filter((v) => v === label).length, 3)
  assert.doesNotMatch(drawn.join(' '), /badges?|\d+ of 20 earned/i)
  for (const name of badgeNames) assert(!drawn.includes(name))
  const info = await sharp(bytes, { animated: true }).metadata()
  assert.equal(info.format, 'gif')
  assert.equal(info.loop, 0)
  assert.equal(info.width, 1200)
  assert.equal(info.pageHeight, 800)
  const holds = info.delay.flatMap((ms, i) => (ms >= 4000 ? [i] : []))
  assert.equal(holds.length, 2)
  assert.equal(holds[0], 0)
  assert.equal(holds[1], info.pages - 1)
  assert(holds[1] > 12)
  console.log('GIF verified', info.pages, 'frames', bytes.length, 'bytes')
  if (process.env.DEVINATION_SHOTS) {
    await writeFile(join(shots, 'reading.gif'), bytes)
    for (const frame of [...holds, 5, 15]) {
      await sharp(bytes, { page: frame })
        .resize(850)
        .png()
        .toFile(join(shots, 'frame' + frame + '.png'))
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
  await shot('share390')
  console.log('Card flip, badge browser, history and GIF and PNG exports passed')
  const mcp = new Client({ name: 'test-client', version: '1' })
  const stdio = new StdioClientTransport({ command: process.execPath, args: [bin, '--mcp'], env: clients })
  try {
    await mcp.connect(stdio)
    const tools = await mcp.listTools()
    assert.deepEqual(
      tools.tools.map((t) => t.name),
      ['open_devination'],
    )
    assert.deepEqual(Object.keys(tools.tools[0].inputSchema.properties ?? {}), [])
    const result = await mcp.callTool({ name: 'open_devination', arguments: {} })
    const launch = result.content[0].text
    assert(launch.includes('#read') && !launch.includes(secret))
    const link = launch.match(/http:\/\/127\.0\.0\.1:\d+\/\w+\/#read/)[0]
    assert.equal((await fetch(link)).status, 200)
    console.log('MCP initialization and private reading launch passed')
  } finally {
    await mcp.close()
  }
  assert.deepEqual(errors, [])
} finally {
  if (errors.length) console.error(errors)
  await b.close()
  web.kill()
  await rm(dir, { recursive: true, force: true })
}
