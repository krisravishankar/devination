import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const b = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome' })
try {
  const page = await b.newPage({
    viewport: { width: 1300, height: 1838 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  await page.goto(pathToFileURL(resolve('dist/Devination.html')).href)
  await page.getByRole('button', { name: 'The deck', exact: true }).click()
  await page.addStyleTag({
    content: `
  header, main, .close,.glisten,.spark {display:none!important}
  .sky{background-size:100% 100%; background-color:#12091b;background-blend-mode:luminosity}
  dialog.wide[open] {margin:25px;max-height:none;height:1788px;width:1250px;border-radius:16px;border:1px solid #c5a46d;background:radial-gradient(ellipse at top,#2e1939cc, transparent 65%),#130a1db8;box-shadow:none;animation:none;overflow:hidden}
  dialog::backdrop{background:transparent;backdrop-filter:none}
  .dialogInner {padding:35px 58px 0;box-shadow:inset 0 0 0 6px #1d102a,inset 0 0 0 6.75px #765d42;height:100%;border-radius:16px}
  .library h2{font:600 86px/1 var(--serif);letter-spacing:-.045em}
  .library p{color:#edcd91;font:600 18px/1.35 var(--caps);letter-spacing:.28em;margin:10px 0 36px;text-transform:uppercase}
  .library-grid {gap:42px 40px;margin-top:36px}
  .library-grid button {pointer-events:none}
  .library .ornament{margin:5px auto 8px;transform:scale(1.4)}
  .foot{font:italic 500 37px/1.3 var(--serif);color:#f2d596;margin-top:42px;text-align:center}
`,
  })
  await page.evaluate(async () => {
    document.querySelector('.library h2').textContent = 'Devination'
    document.querySelector('.library p').textContent = 'The developer tarot deck'
    const foot = document.createElement('div')
    foot.className = 'foot'
    foot.textContent = 'The cards are drawn. The logs don’t lie.'
    document.querySelector('.library').append(foot)
    await Promise.all([...document.images].map((im) => im.decode()))
    await document.fonts.ready
  })
  await page.waitForTimeout(350)
  await page.screenshot({ path: 'dist/Devination-Deck.png' })
} finally {
  await b.close()
}
