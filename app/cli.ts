import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { scan } from './scan'
import { periods, type Period } from '../core/deck'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
const web = () => readFileSync(join(__dirname, 'Devination.html'), 'utf8')
const argv = process.argv.slice(2)
function browse(url: string) {
  if (argv.includes('--no-open') || process.env.DEVINATION_NO_OPEN === '1') return
  const command =
    process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'rundll32' : 'xdg-open'
  const args = process.platform === 'win32' ? ['url.dll,FileProtocolHandler', url] : [url]
  const child = spawn(command, args, { stdio: 'ignore', detached: true })
  child.on('error', () => {})
  child.unref()
}
function serve() {
  const token = randomBytes(24).toString('hex')
  const path = '/' + token + '/'
  let origin = '',
    busy = false
  let timer: ReturnType<typeof setTimeout>
  function renew() {
    clearTimeout(timer)
    timer = setTimeout(() => server.close(), 60 * 60 * 1000)
    timer.unref()
  }
  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    )
    const fail = (status = 404) => {
      res.writeHead(status)
      res.end()
    }
    if ('http://' + req.headers.host !== origin) return fail()
    if (req.url === path && req.method === 'GET') {
      renew()
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(web().replace('<head>', '<head><meta name="devination" content="local">'))
      return
    }
    if (
      req.method !== 'POST' ||
      req.url !== path + 'reading' ||
      req.headers.origin !== origin ||
      req.headers['content-type'] !== 'application/json'
    )
      return fail()
    if (busy) return fail(429)
    busy = true
    try {
      let body = ''
      for await (const chunk of req) {
        body += chunk
        if (body.length > 1024) return fail(413)
      }
      const parsed = z
        .object({
          months: z.union([z.literal(1), z.literal(3), z.literal(6), z.literal(12)]),
          selected: z
            .array(z.enum(['claude', 'codex', 'copilot']))
            .min(1)
            .max(3),
        })
        .strict()
        .safeParse(JSON.parse(body))
      if (!parsed.success) return fail(400)
      const aborter = new AbortController()
      res.on('close', () => aborter.abort())
      const data = await scan(
        parsed.data.months,
        [...new Set(parsed.data.selected)],
        Date.now(),
        undefined,
        aborter.signal,
      )
      renew()
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(data))
    } catch {
      fail(400)
    } finally {
      busy = false
    }
  })
  server.listen(0, '127.0.0.1', () => {
    const address = server.address()
    if (!address || typeof address === 'string') throw Error('Cannot open local reading')
    origin = 'http://127.0.0.1:' + address.port
    const m = Number(argv.find((v) => v.startsWith('--months='))?.split('=')[1]) as Period
    const url = origin + path + (periods.includes(m) ? '#read-' + m : '')
    console.log(url)
    browse(url)
    renew()
  })
}
async function mcp() {
  const mcp = new McpServer({ name: 'devination', version: '1.0.0' })
  mcp.registerTool(
    'open_devination',
    {
      description:
        'Open a private local developer tarot reading in the browser. The user chooses sources and confirms there. No transcripts or reading data are returned.',
      inputSchema: {
        months: z.union([z.literal(1), z.literal(3), z.literal(6), z.literal(12)]).default(3),
      },
    },
    async ({ months }) => {
      const url = await new Promise<string>((resolve, reject) => {
        const child = spawn(process.execPath, [process.argv[1], '--months=' + months], {
          stdio: ['ignore', 'pipe', 'ignore'],
          detached: true,
        })
        const timer = setTimeout(() => reject(Error('Unable to start local reading')), 15000)
        child.once('error', (e) => {
          clearTimeout(timer)
          reject(e)
        })
        child.stdout.once('data', (chunk) => {
          clearTimeout(timer)
          resolve(String(chunk).trim())
          child.stdout.destroy()
          child.unref()
        })
      })
      return {
        content: [
          {
            type: 'text',
            text:
              'Choose your sources and confirm in the local browser. If it did not open, use this private link on this computer: ' +
              url,
          },
        ],
      }
    },
  )
  await mcp.connect(new StdioServerTransport())
}
if (argv.includes('--mcp'))
  mcp().catch(() => {
    process.exitCode = 1
  })
else serve()
