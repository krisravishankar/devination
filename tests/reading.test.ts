import { printFacts } from '../core/facts'
import test from 'node:test'
import { strict as assert } from 'node:assert'
import { mkdir, mkdtemp, writeFile, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Reader, turn } from '../core/parse'
import { demo, reading, startAt } from '../core/reading'
import { sources, periods, deck } from '../core/deck'
import { scan } from '../app/scan'

const now = +new Date(2026, 11, 29, 16)
const stamp = new Date(now - 86400000).toISOString()
const at = Date.parse(stamp)
const confidential = 'Do not surface PRIVATE_CODE_08435 from /Users/alice/project-X'
const codex = [
  { type: 'session_meta', payload: { id: 'repo-private-1' } },
  {
    timestamp: stamp,
    type: 'response_item',
    payload: {
      role: 'user',
      type: 'message',
      content: [{ type: 'input_text', text: '<environment_context>private</environment_context>' }],
    },
  },
  {
    timestamp: stamp,
    type: 'response_item',
    payload: { role: 'user', type: 'message', content: [{ type: 'input_text', text: confidential }] },
  },
  { timestamp: stamp, type: 'event_msg', payload: { type: 'user_message', message: confidential } },
  {
    timestamp: stamp,
    type: 'response_item',
    payload: { type: 'function_call', arguments: 'pytest private_file.py' },
  },
  { timestamp: stamp, type: 'event_msg', payload: { type: 'agent_message', message: 'very private' } },
]
const claude = [
  {
    sessionId: 'repo-private',
    timestamp: stamp,
    type: 'user',
    message: { role: 'user', content: [{ type: 'text', text: confidential }] },
  },
  {
    sessionId: 'repo-private',
    timestamp: stamp,
    type: 'assistant',
    message: { role: 'assistant', content: [{ type: 'tool_use', input: { file_path: 'secret.tsx' } }] },
  },
  {
    sessionId: 'repo-private',
    timestamp: stamp,
    type: 'user',
    message: { role: 'user', content: [{ type: 'tool_result', content: confidential }] },
  },
  {
    sessionId: 'repo-private',
    timestamp: stamp,
    type: 'user',
    isSidechain: true,
    message: { role: 'user', content: confidential },
  },
]
const copilot = [
  { type: 'session.start', data: { sessionId: 'repo-private' } },
  { type: 'user.message', timestamp: stamp, data: { content: confidential } },
  { type: 'assistant.message', timestamp: stamp, data: { content: 'ignore me' } },
]
function parse(lines: unknown[]) {
  const reader = new Reader('fixture')
  for (const line of lines) reader.read(JSON.stringify(line))
  return reader.finish()
}
test('each host counts one user message and ignores system records', () => {
  const c = parse(codex),
    a = parse(claude),
    b = parse(copilot)
  assert.deepEqual([c.length, a.length, b.length], [1, 1, 1])
  assert.equal(c[0].actions, 1)
  assert.ok(c[0].tags.includes('test'))
  assert.ok(a[0].tools.includes('TypeScript'))
  assert.equal(parse(codex.slice(0, 3)).length, 1)
})
test('structured VS Code export and malformed or missing dates', () => {
  assert.equal(
    parse([{ requests: [{ timestamp: at, message: { text: 'hi' } }, { message: 'no time' }] }]).length,
    1,
  )
  const reader = new Reader('x')
  reader.read('{')
  reader.read('42')
  assert.equal(reader.finish().length, 0)
  assert.equal(reader.issues.bad, 2)
})
test('dedupes duplicate files but keeps repeats across hosts and never emits source text', () => {
  const all = [...parse(codex), ...parse(claude), ...parse(copilot), ...parse(codex)]
  const result = reading(all, 3, sources, now)
  assert.equal(result.summary.n, 3)
  assert.equal(result.summary.council, 1)
  assert.deepEqual(result.counts, [0, 3])
  assert.match(result.spread[0].evidence, /symbolic/)
  assert.doesNotMatch(
    JSON.stringify(result),
    /PRIVATE_CODE|alice|project-X|repo-private|private_file|finger|secret.tsx/,
  )
  assert.equal(reading(all, 1, ['claude'], now).summary.n, 1)
})
test('periods clamp month ends, reject future events and filter by prompt timestamp', () => {
  const march = +new Date(2024, 2, 31, 12)
  assert.equal(startAt(march, 1), +new Date(2024, 1, 29, 12))
  for (const m of periods) {
    const from = startAt(now, m),
      a = [from - 1, from, now, now + 1].map((t) => turn('claude', '1', t, 'Test the page'))
    assert.deepEqual(reading(a, m, ['claude'], now).counts, [1, 1])
  }
})
test('actual signals, sparse sessions, reproducible scoring and full demo', () => {
  const when = +new Date(2026, 11, 27, 23)
  const r = reading([turn('codex', 'a', when, 'Please keep going')], 1, ['codex'], now)
  assert.equal(r.spread[1].id, 'hermit')
  assert.equal(
    reading([turn('codex', 'b', when, 'Please investigate this bug')], 1, ['codex'], now).spread[1].id,
    'tower',
  )
  assert.equal(reading([], 12, sources, now).summary.n, 0)
  assert.equal(deck.length, 12)
  for (const m of periods) {
    const a = demo(m, sources, now)
    assert.deepEqual(a, demo(m, sources, now))
    assert.equal(a.badges.length, 20)
    assert.ok(a.spread.every((x) => deck.includes(x.id)))
    assert.equal(a.spread[1].id, 'hermit')
  }
})
test('local scan respects selected sources and ignores unrelated logs and symlinks', async (t) => {
  const tmp = await mkdtemp(join(tmpdir(), 'devination-'))
  t.after(() => rm(tmp, { recursive: true, force: true }))
  const roots = {
    codex: [join(tmp, 'codex')],
    claude: [join(tmp, 'claude')],
    copilot: [join(tmp, 'copilot')],
  }
  for (const s of sources) await mkdir(roots[s][0])
  for (const [name, lines] of [
    ['codex/rollout-a', codex],
    ['claude/chat', claude],
    ['copilot/events', copilot],
    ['copilot/discard', copilot],
  ] as const) {
    await writeFile(join(tmp, name + '.jsonl'), lines.map((x) => JSON.stringify(x)).join('\n'))
  }
  await symlink(join(tmp, 'claude/chat.jsonl'), join(tmp, 'codex/rollout-alias.jsonl'))
  assert.equal((await scan(12, sources, now, roots)).summary.n, 3)
  assert.equal((await scan(3, ['copilot'], now, roots)).summary.n, 1)
})

test('print facts reflect filtered history and never echo prompt content', () => {
  const midnight = +new Date(2026, 11, 26, 23)
  const events = [
    turn('codex', 'a', midnight, confidential),
    turn('codex', 'a', midnight + 1000, 'One more'),
    turn('claude', 'b', midnight + 2000, confidential),
  ]
  const full = reading(events, 1, sources, now).summary
  assert.equal('active' in full, false)
  const facts = printFacts(full)
  assert.equal(facts.length, 3)
  assert.match(facts[0].detail, /2 prompts/)
  assert.match(facts[1].detail, /3 prompts/)
  assert.match(facts[2].detail, /1 prompt sent to multiple AIs/)
  assert.doesNotMatch(JSON.stringify(facts), /PRIVATE_CODE|alice|active days/i)
  const solo = printFacts(reading(events, 1, ['claude'], now).summary)
  assert.equal(solo.length, 3)
  assert.ok(!solo.some((f) => f.title === 'The council'))
  assert.equal(solo[0].title, 'One and done')
  assert.deepEqual(printFacts(reading([], 1, sources, now).summary), [])
})
