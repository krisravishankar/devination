import { createReadStream } from 'node:fs'
import { opendir, lstat } from 'node:fs/promises'
import { join, basename } from 'node:path'
import { homedir } from 'node:os'
import { createInterface } from 'node:readline'
import { Reader, type Turn } from '../core/parse'
import { reading } from '../core/reading'
import type { Period, Service } from '../core/deck'
export function locations(home = homedir()) {
  const codex = process.env.CODEX_HOME || join(home, '.codex')
  return {
    codex: [join(codex, 'sessions'), join(codex, 'archived_sessions')],
    claude: [join(process.env.CLAUDE_CONFIG_DIR || join(home, '.claude'), 'projects')],
    copilot: [join(process.env.COPILOT_HOME || join(home, '.copilot'), 'session-state')],
  }
}
export async function scan(
  months: Period,
  selected: Service[],
  now = Date.now(),
  roots = locations(),
  signal?: AbortSignal,
) {
  let bad = 0,
    unknown = 0
  const turns: Turn[] = []
  async function walk(source: Service, dir: string, depth = 0) {
    if (depth > 5 || signal?.aborted) return
    try {
      const status = await lstat(dir)
      if (!status.isDirectory() || status.isSymbolicLink()) return
      for await (const entry of await opendir(dir)) {
        if (signal?.aborted) return
        const name = entry.name,
          path = join(dir, name)
        if (entry.isSymbolicLink()) continue
        if (entry.isDirectory()) {
          if (name !== 'subagents' && !name.startsWith('.')) await walk(source, path, depth + 1)
          continue
        }
        if (!entry.isFile() || !name.endsWith('.jsonl')) continue
        if (source === 'copilot' && name !== 'events.jsonl') continue
        if (source === 'codex' && !name.startsWith('rollout-')) continue
        if (source === 'claude' && name.startsWith('agent-')) continue
        const reader = new Reader(source === 'copilot' ? basename(dir) : name)
        try {
          const stream = createReadStream(path)
          try {
            for await (const line of createInterface({ input: stream, crlfDelay: Infinity })) {
              if (signal?.aborted) return
              reader.read(line)
            }
          } finally {
            stream.destroy()
          }
          for (const t of reader.finish()) if (t.s === source) turns.push(t)
          bad += reader.issues.bad
          unknown += reader.issues.unknown
        } catch {
          bad++
        }
      }
    } catch (e: any) {
      if (e.code !== 'ENOENT') bad++
    }
  }
  for (const source of selected) for (const dir of roots[source]) await walk(source, dir)
  return reading(turns, months, selected, now, bad, unknown)
}
