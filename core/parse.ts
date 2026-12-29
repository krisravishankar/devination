import type { Service } from './deck'
const tests = {
  test: /\b(test(s|ing)?|specs?|qa|coverage|edge case|assert(ion)?|jest|vitest|pytest|playwright|cypress|unit test|e2e)\b/i,
  bug: /\b(debug(ging)?|bug(s)?|error(s)?|broken|crash(e[sd])?|fix(ing|ed)?|failing|failure|exception|traceback|investigate)\b/i,
  ship: /\b(ship(ping)?|deploy(ment|ing)?|publish|production|merge|release|launch|go live|pull request)\b/i,
  redo: /\b(refactor(ing)?|rewrite|remove|delete|simplify|clean ?up|prune|deprecate|migrate|replace)\b/i,
  plan: /\b(architecture|infra(structure)?|microservices?|scal(e|ing)|schema|system design|database|api design|data model|service boundaries|diagram)\b/i,
  start:
    /\b(new (app|project|site|repo|feature)|start|build|create|scaffold|prototype|brainstorm|idea(s)?|try out|mvp|explore|from scratch)\b/i,
  visual:
    /\b(ui|ux|layout|font|colour|color|visual|style|spacing|pixel|animate|css|dark mode|responsive|pretty|beautiful)\b/i,
  polite: /\b(please|thanks?|thank you|kindly)\b/i,
}
export type Task = keyof typeof tests
const tech: Record<string, RegExp> = {
  TypeScript: /\b(typescript|tsx?)\b/i,
  Python: /\b(python|django|flask|fastapi|py)\b/i,
  JavaScript: /\b(javascript|jsx?|node\.js|nodejs)\b/i,
  React: /\breact(js)?\b/i,
  'Next.js': /\bnext\.?js\b/i,
  Vue: /\bvue(js)?\b/i,
  Svelte: /\bsvelte(kit)?\b/i,
  Angular: /\bangular\b/i,
  Rust: /\b(rust|cargo)\b|\.rs\b/i,
  Go: /\b(golang|go mod)\b|\.go\b/i,
  Swift: /\bswift(ui)?\b/i,
  Java: /\b(java|spring boot)\b/i,
  Docker: /\bdocker(file)?\b/i,
  Kubernetes: /\b(kubernetes|k8s)\b/i,
  AWS: /\b(aws|lambda|dynamodb|ec2)\b/i,
  SQL: /\b(sql|mysql|postgres(ql)?|sqlite)\b/i,
  Tailwind: /\btailwind(css)?\b/i,
  Ruby: /\b(ruby|rails)\b/i,
  PHP: /\b(php|laravel)\b/i,
  Flutter: /\b(flutter|dart)\b/i,
  'C++': /c\+\+|\.cpp\b/i,
  'C#': /c#|\.cs\b|\.net\b/i,
}
// Only record the index of an allowlisted phrase. Never retain the matched source text.
export const comebacks = [
  'Keep going',
  'Try again',
  'One more thing',
  'Go ahead',
  'Do it',
  'Continue',
  'Fix it',
  'Make it work',
  'Still broken',
  'That didn’t work',
  'Make it simpler',
  'Make it better',
  'Looks good',
  'Ship it',
  'Run the tests',
  'Start over',
  'What if',
  'Are you sure',
  'Why',
  'Undo that',
  'Yes',
  'No',
  'Thanks',
  'Thank you',
  'Explain that',
  'Proceed',
  'Can we',
  'Let’s do it',
  'Now what',
  'Show me',
  'What about',
  'Not quite',
  'Almost there',
  'Perfect',
  'Wait',
  'Go on',
  'Make it faster',
  'Quick question',
  'One last thing',
] as const
function opening(text: string) {
  const match = text
    .slice(0, 80)
    .toLowerCase()
    .replaceAll("'", '’')
    .replace(/^please[ ,]+/, '')
  return comebacks.findIndex((phrase) => {
    if (!match.startsWith(phrase.toLowerCase())) return false
    const tail = match.slice(phrase.length)
    return !tail || /^[.,!?…—]/.test(tail) || (phrase.includes(' ') && tail.startsWith(' '))
  })
}
export type Turn = {
  s: Service
  id: string
  at: number
  words: number
  tags: Task[]
  tools: string[]
  opening: number
  finger: string
  actions: number
}
export type ParseState = { bad: number; unknown: number }
function signals(input: string) {
  const sample = input.slice(0, 16000)
  return {
    tags: (Object.keys(tests) as Task[]).filter((key) => tests[key].test(sample)),
    tools: Object.keys(tech).filter((key) => tech[key].test(sample)),
  }
}
// This short-lived fingerprint is only used to deduplicate turns within the process.
function fingerprint(text: string) {
  let a = 5381,
    b = 131
  for (const c of text) {
    a = (Math.imul(a, 33) ^ c.charCodeAt(0)) >>> 0
    b = (Math.imul(b, 31) + c.charCodeAt(0)) >>> 0
  }
  return a.toString(36) + '-' + b.toString(36)
}
export function turn(s: Service, id: string, at: number, text: string): Turn {
  const normalized = text.trim().replace(/\s+/g, ' ')
  return {
    s,
    id,
    at,
    words: normalized ? normalized.split(' ').length : 0,
    ...signals(normalized),
    opening: opening(normalized),
    finger: fingerprint(normalized.toLowerCase()),
    actions: 0,
  }
}
function asTime(value: unknown) {
  if (typeof value === 'number') return value < 1e11 ? value * 1000 : value
  return typeof value === 'string' ? Date.parse(value) : NaN
}
function content(data: any): string {
  if (typeof data === 'string') return data
  if (Array.isArray(data))
    return data
      .filter((t) => t?.type === 'text' || t?.type === 'input_text')
      .map((t) => t.text)
      .join(' ')
  return ''
}
function isMeta(text: string) {
  return /^\s*(<environment_context>|<permissions instructions>|<local-command-(stdout|caveat)>|<turn_aborted>|<system-reminder>|<task-notification>|<subagent_notification>|<user_instructions>|# AGENTS\.md instructions for )/i.test(
    text,
  )
}
export class Reader {
  #turns: Turn[] = []
  #fallback: Turn[] = []
  #last?: Turn
  #id: string
  #subagent = false
  #source?: Service
  issues: ParseState = { bad: 0, unknown: 0 }
  constructor(id: string) {
    this.#id = id
  }
  #push(s: Service, when: any, txt: string, fallback = false) {
    if (!txt.trim() || isMeta(txt) || this.#subagent) return
    const at = asTime(when)
    if (!Number.isFinite(at) || !Number.isFinite(+new Date(at))) {
      this.issues.bad++
      return
    }
    const t = turn(s, this.#id, at, txt)
    if (fallback) this.#fallback.push(t)
    else this.#turns.push(t)
    this.#last = t
  }
  #action(data: unknown) {
    if (!this.#last) return
    const t = this.#last
    t.actions++
    const sig = signals((typeof data === 'string' ? data : JSON.stringify(data ?? '')).slice(0, 2000))
    t.tools = [...new Set([...t.tools, ...sig.tools])]
    t.tags = [...new Set([...t.tags, ...sig.tags.filter((v) => v === 'test' || v === 'ship')])]
  }
  read(line: string) {
    if (!line.trim()) return
    try {
      const obj = JSON.parse(line)
      if (!obj || typeof obj !== 'object') throw new Error()
      const { type, payload: p, data: d, timestamp } = obj
      if (type === 'session_meta' && p) {
        this.#source = 'codex'
        this.#id = p.id || this.#id
        this.#subagent = !!p.source?.subagent
      } else if (type === 'event_msg' && p?.type === 'user_message') {
        this.#source = 'codex'
        this.#push('codex', timestamp, content(p.message))
      } else if (type === 'response_item' && p) {
        this.#source = 'codex'
        if (p.role === 'user' && p.type === 'message')
          this.#push('codex', timestamp, content(p.content), true)
        if (['function_call', 'custom_tool_call'].includes(p.type)) {
          // The same user message can appear in both event and response records.
          const actual = this.#turns.at(-1)
          if (actual && actual.finger === this.#last?.finger) this.#last = actual
          this.#action(p.arguments || p.input)
        }
      } else if (type === 'session.start' && d) {
        this.#source = 'copilot'
        this.#id = d.sessionId || this.#id
      } else if (type === 'user.message' && d) {
        this.#source = 'copilot'
        if (!d.agentId && !d.source?.includes?.('system'))
          this.#push('copilot', timestamp, content(d.content))
      } else if (type === 'tool.execution_start') {
        this.#action(d?.arguments)
      } else if (Array.isArray(obj.requests)) {
        this.#source = 'copilot'
        this.#id = obj.sessionId || this.#id
        for (const q of obj.requests)
          this.#push('copilot', q.timestamp ?? q.createdAt, content(q.message?.text ?? q.message))
      } else if (obj.message && obj.sessionId && !obj.isSidechain && !obj.isMeta) {
        this.#source = 'claude'
        this.#id = obj.sessionId
        if (type === 'user' && obj.message.role === 'user')
          this.#push('claude', timestamp, content(obj.message.content))
        if (type === 'assistant' && Array.isArray(obj.message.content))
          for (const part of obj.message.content) if (part?.type === 'tool_use') this.#action(part.input)
      }
    } catch {
      this.issues.bad++
    }
  }
  finish() {
    if (!this.#source) this.issues.unknown++
    return this.#turns.length ? this.#turns : this.#fallback
  }
}
export async function readFiles(files: File[], allow: Service[], signal?: AbortSignal) {
  const turns: Turn[] = []
  let bad = 0,
    unknown = 0
  for (const [idx, f] of files.entries()) {
    signal?.throwIfAborted()
    if (!/\.(jsonl|json)$/i.test(f.name)) {
      unknown++
      continue
    }
    const reader = new Reader(String(idx))
    if (f.name.toLowerCase().endsWith('.json')) reader.read(await f.text())
    else {
      const stream = f.stream().pipeThrough(new TextDecoderStream()).getReader()
      let buf = ''
      while (true) {
        if (signal?.aborted) {
          await stream.cancel()
          signal.throwIfAborted()
        }
        const { done, value } = await stream.read()
        if (done) break
        const lines = (buf + value).split('\n')
        buf = lines.pop()!
        for (const l of lines) reader.read(l)
      }
      reader.read(buf)
    }
    for (const t of reader.finish()) if (allow.includes(t.s)) turns.push(t)
    bad += reader.issues.bad
    unknown += reader.issues.unknown
  }
  return { turns, bad, unknown }
}
