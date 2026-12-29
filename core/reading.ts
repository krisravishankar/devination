import { deck, services, sources, type CardId, type Period, type Service } from './deck'
import { comebacks, turn, type Task, type Turn } from './parse'
export function startAt(end: number, months: Period) {
  const date = new Date(end)
  const day = date.getDate()
  date.setDate(1)
  date.setMonth(date.getMonth() - months)
  date.setDate(Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()))
  return +date
}
function day(at: number) {
  const d = new Date(at)
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
}
const count = (ts: Turn[], fn: (t: Turn) => boolean) => ts.filter(fn).length
const percent = (n: number, total: number) => Math.round((n * 100) / Math.max(total, 1))
const night = (t: Turn) => {
  const h = new Date(t.at).getHours()
  return h >= 22 || h < 5
}
function stats(ts: Turn[]) {
  const n = ts.length
  const tagged = (key: Task) => count(ts, (t) => t.tags.includes(key))
  const nightCount = count(ts, night)
  const long = count(ts, (t) => t.words >= 45)
  const short = count(ts, (t) => t.words <= 8)
  const byTool = new Map<string, number>()
  const bySession = new Map<string, number>()
  const days = new Map<number, Set<Service>>()
  const repeated = new Map<string, Set<Service>>()
  const hours = Array<number>(24).fill(0)
  let maxWords = 0
  for (const t of ts) {
    hours[new Date(t.at).getHours()]++
    maxWords = Math.max(maxWords, t.words)
    for (const tech of t.tools) byTool.set(tech, (byTool.get(tech) || 0) + 1)
    const id = t.s + '/' + t.id
    bySession.set(id, (bySession.get(id) || 0) + 1)
    const date = day(t.at)
    if (!days.has(date)) days.set(date, new Set())
    days.get(date)!.add(t.s)
    if (t.words >= 6) {
      if (!repeated.has(t.finger)) repeated.set(t.finger, new Set())
      repeated.get(t.finger)!.add(t.s)
    }
  }
  const tools = [...byTool.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  const maxThread = [...bySession.values()].reduce((a, b) => Math.max(a, b), 0)
  const council = [...repeated.values()].filter((x) => x.size > 1).length
  const blends = [...days.values()].filter((x) => x.size > 1).length
  let streak = 0,
    run = 0,
    last = -Infinity
  for (const d of days.keys()) {
    run = d === last + 1 ? run + 1 : 1
    last = d
    streak = Math.max(run, streak)
  }
  const dist = sources
    .map((source) => ({ source, total: count(ts, (t) => t.s === source) }))
    .sort((a, b) => b.total - a.total)
  const mix = dist.filter((v) => v.total > 0).length
  const tags = {
    bug: tagged('bug'),
    test: tagged('test'),
    redo: tagged('redo'),
    ship: tagged('ship'),
    plan: tagged('plan'),
    visual: tagged('visual'),
    start: tagged('start'),
    polite: tagged('polite'),
  }
  const sessions = bySession.size
  const peakCount = Math.max(...hours)
  const words = Math.round(ts.reduce((sum, t) => sum + t.words, 0) / Math.max(1, n))
  const actions = ts.reduce((sum, t) => sum + t.actions, 0)
  return {
    n,
    nightCount,
    long,
    short,
    tools,
    maxThread,
    council,
    blends,
    streak,
    dist,
    mix,
    tags,
    sessions,
    blendRate: blends / Math.max(days.size, 1),
    maxWords,
    peakCount,
    peakHour: hours.indexOf(peakCount),
    words,
    actions,
  }
}
type Stats = ReturnType<typeof stats>
function profiles(s: Stats) {
  const { n, tags: t, nightCount, long, short, tools, maxThread, sessions, blends, blendRate, council } = s
  const ratio = (amount: number) => amount / Math.max(1, n)
  const hits = (v: number, key: string) => v + ' of ' + n + ' prompts matched ' + key + ' signals.'
  const scores: Record<CardId, [number, string]> = {
    fool: [
      0.18 + ratio(t.start) * 1.75,
      t.start
        ? hits(t.start, 'project or exploration')
        : sessions + ' sessions with ' + n + ' prompts to explore.',
    ],
    magician: [0.1 + ratio(long) * 1.7, long + ' prompts contained at least 45 words.'],
    emperor: [ratio(t.plan) * 2, hits(t.plan, 'architecture')],
    lovers: [
      0.86 * blendRate + Math.min(0.65, council * 0.25),
      blends + ' days with multiple assistants and ' + council + ' prompts repeated across them.',
    ],
    hermit: [ratio(nightCount) * 1.6, percent(nightCount, n) + '% of prompts came between 10 PM and 5 AM.'],
    wheel: [
      Math.min(1.2, Math.max(0, tools.length - 2) * 0.13),
      tools.length + ' technologies appeared across your sessions.',
    ],
    justice: [ratio(t.test) * 1.9, hits(t.test, 'testing')],
    death: [ratio(t.redo) * 2, hits(t.redo, 'refactoring')],
    devil: [
      Math.min(1.4, maxThread / 50 + n / Math.max(sessions, 1) / 40),
      maxThread + ' prompts in your longest conversation.',
    ],
    tower: [ratio(t.bug) * 1.85, hits(t.bug, 'debugging')],
    moon: [
      ratio(short) * 0.61 + ratio(t.visual) * 1.35,
      short + ' short prompts and ' + t.visual + ' with visual design cues.',
    ],
    world: [ratio(t.ship) * 2.15, hits(t.ship, 'release or deployment')],
  }
  return scores
}
const best = (scores: Record<CardId, [number, string]>, omit: CardId[] = []) =>
  deck.filter((id) => !omit.includes(id)).sort((a, b) => scores[b][0] - scores[a][0])[0]
function badges(s: Stats) {
  const v: [string, string, boolean][] = [
    ['404 Sleep Not Found', 'Send 10 prompts between 10 PM and 5 AM', s.nightCount >= 10],
    ['The Council', 'Repeat a prompt of 6+ words across assistants', s.council > 0],
    ['Triple Threat', 'Use all three assistants', s.mix === 3],
    ['Seven-Day Spell', 'Prompt on 7 consecutive days', s.streak >= 7],
    ['Centurion', 'Send 100 prompts', s.n >= 100],
    ['Bug Whisperer', 'Ask about debugging 10 times', s.tags.bug >= 10],
    ['Professional Overthinker', 'Write 5 prompts of 45+ words', s.long >= 5],
    ['CSS Survivor', 'Explore design 8 times', s.tags.visual >= 8],
    ['Release Ritual', 'Discuss shipping 5 times', s.tags.ship >= 5],
    ['The Archivist', 'Accumulate 25 conversations', s.sessions >= 25],
    ['In Good Company', 'Use two assistants on the same day', s.blends > 0],
    ['It Worked Yesterday', 'Ask about debugging 25 times', s.tags.bug >= 25],
    ['Just One More Thing', 'Send 20 prompts in a single thread', s.maxThread >= 20],
    ['Stack Collector', 'Work with 6 technologies', s.tools.length >= 6],
    ['Green Checks', 'Explore tests 10 times', s.tags.test >= 10],
    ['Clean Slate', 'Discuss refactoring 10 times', s.tags.redo >= 10],
    ['The Diplomat', 'Say please or thanks 5 times', s.tags.polite >= 5],
    ['Architect’s Seal', 'Explore architecture 5 times', s.tags.plan >= 5],
    ['Few Words, Much Power', 'Send 20 prompts of at most 8 words', s.short >= 20],
    ['The Novelist', 'Write a prompt of 200 words or more', s.maxWords >= 200],
  ]
  return v.map(([name, rule, earned]) => ({ name, rule, earned }))
}
// Only count follow-ups inside one assistant, thread and selected window.
function highlight(turns: Turn[]) {
  const latest = new Map<string, number>()
  const counts = comebacks.map(() => 0)
  let fastest = Infinity,
    words = 0
  for (const t of turns) {
    words += t.words
    const key = t.s + '/' + t.id
    const prev = latest.get(key)
    if (prev !== undefined) {
      if (t.opening >= 0 && t.opening < counts.length) counts[t.opening]++
      if (t.at > prev) fastest = Math.min(fastest, t.at - prev)
    }
    latest.set(key, t.at)
  }
  const hits = Math.max(...counts)
  if (hits >= 2) {
    const phrase = comebacks[counts.indexOf(hits)]
    return {
      title: 'Your comeback line',
      detail: '“' + phrase + '” opened ' + hits.toLocaleString('en-US') + ' follow-ups.',
    }
  }
  if (fastest < 3600000) {
    const seconds = Math.round(fastest / 1000)
    const gap =
      seconds === 0
        ? 'under a second'
        : seconds < 60
          ? seconds + ' second' + (seconds === 1 ? '' : 's')
          : Math.floor(seconds / 60) + ' min ' + (seconds % 60) + ' sec'
    return { title: 'Quick draw', detail: 'Your fastest follow-up took ' + gap + '.' }
  }
  return {
    title: 'Your collected works',
    detail:
      words >= 500
        ? 'About ' +
          Math.round(words / 250).toLocaleString('en-US') +
          ' pages of prompts at 250 words a page.'
        : words + ' word' + (words === 1 ? '' : 's') + ' of prompts. Every epic starts somewhere.',
  }
}
export function reading(
  raw: Turn[],
  months: Period,
  selected: Service[],
  now = Date.now(),
  bad = 0,
  unknown = 0,
) {
  const from = startAt(now, months),
    mid = Math.floor((from + now) / 2)
  const seen = new Set<string>()
  const turns = raw
    .filter((t) => {
      if (!selected.includes(t.s) || t.at < from || t.at > now) return false
      const key = [t.s, t.id, t.at, t.finger].join('#')
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .sort((a, b) => a.at - b.at)
  const coverage = selected.map((source) => {
    const subset = turns.filter((t) => t.s === source)
    return { source, first: subset.at(0)?.at, last: subset.at(-1)?.at, total: subset.length }
  })
  const summary = stats(turns)
  const past = stats(turns.filter((t) => t.at < mid)),
    present = stats(turns.filter((t) => t.at >= mid))
  const earlier = profiles(past.n ? past : summary),
    newer = profiles(present.n ? present : summary)
  // Reserve the strongest card for the present. When only past history exists,
  // let the observed half choose first and label the other draw as symbolic.
  const b = best(newer, !present.n ? [best(earlier)] : [])
  const a = best(earlier, [b])
  const forecast = profiles(summary)
  for (const id of deck) forecast[id][0] = newer[id][0] + 0.65 * (newer[id][0] - earlier[id][0])
  const c = best(forecast, [a, b])
  const enough = past.n > 0 && present.n > 0
  const spread = [
    {
      id: a,
      title: 'Past',
      evidence: past.n
        ? (best(earlier) === b
            ? 'Your strongest pattern continues in the present. Another past signal — '
            : '') + earlier[a][1]
        : 'No prompts in the first half. A symbolic draw from the available history.',
    },
    {
      id: b,
      title: 'Present',
      evidence: present.n
        ? newer[b][1]
        : 'No prompts in the second half. A symbolic draw from another pattern in your history.',
    },
    {
      id: c,
      title: 'Future',
      evidence:
        (enough
          ? 'A playful prediction from your changing habits. '
          : 'A playful prediction from limited history. ') +
        (newer[c][0] > 0.2 ? newer[c][1] : 'An invitation to try a different path.'),
    },
  ]
  return {
    months,
    from,
    mid,
    now,
    bad,
    unknown,
    summary,
    spread,
    highlight: highlight(turns),
    badges: badges(summary),
    coverage,
    counts: [past.n, present.n],
  }
}
export type Reading = ReturnType<typeof reading>
export function demo(months: Period, selected: Service[] = sources, now = Date.now()) {
  const turns: Turn[] = []
  const from = startAt(now, months)
  const assistants: Service[] = ['copilot', 'claude', 'codex', 'claude', 'codex', 'codex', 'claude']
  const phrases = [
    'Please debug this TypeScript problem',
    'Make it a little brighter',
    'Consider a small patch',
    'Try a different approach',
    'Keep going',
    'Can we simplify the React component?',
    'Use this screenshot for the layout',
    'Add tests with Playwright',
    'Fix the failing unit test',
    'Use the previous approach and show the result',
  ]
  for (let i = 1; i < Math.floor((now - from) / 86400000); i++) {
    if (i % 13 === 0) continue
    const when = new Date(from + i * 86400000),
      early = +when < (now + from) / 2
    when.setHours(early ? 10 + (i % 7) : i % 5 === 1 ? 15 : 22, 2 + (i % 16), 0, 0)
    const service = assistants[i % 7]
    const len = i % 8 === 1 ? 24 : 3 + (i % 7)
    for (let j = 0; j < len; j++) {
      const msg =
        early && j % 2 === 0
          ? 'Build a new project prototype with React'
          : !early && j % 5 === 0
            ? 'Deploy the release with Docker'
            : phrases[(i + j) % phrases.length]
      turns.push(turn(service, String(i), +when + j * 59000, msg))
    }
  }
  return reading(turns, months, selected, now)
}
export const serviceLabel = (s: Service) => services[s]
