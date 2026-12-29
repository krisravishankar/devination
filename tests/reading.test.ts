import { arcanaPower, rankFor } from '../core/power'
import { printFacts } from '../core/facts'
import test from 'node:test'
import { strict as assert } from 'node:assert'
import { mkdir, mkdtemp, writeFile, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Reader, turn } from '../core/parse'
import { demo, reading, startAt } from '../core/reading'
import { composeEdition, fortunes } from '../core/fortunes'
import { sources, periods, deck, cards } from '../core/deck'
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

test('even identical halves, missing halves and tiny histories produce three different cards', () => {
  const first = turn('claude', 'day1', +new Date(2026, 11, 4, 23), 'Debug this issue')
  const last = turn('claude', 'day2', +new Date(2026, 11, 28, 23), 'Debug this issue')
  for (const events of [[first, last], [first], [last], []]) {
    const r = reading(events, 1, sources, now)
    assert.equal(new Set(r.spread.map((x) => x.id)).size, 3)
    if (events.length) assert.equal(r.spread[events.includes(last) ? 1 : 0].id, 'tower')
  }
})
test('Arcana Power ranks span the full range and award one diamond per badge', () => {
  const tiers = ['Apprentice', 'Spellcaster', 'Sorcerer', 'Archmage', 'Oracle', 'The Chosen One']
  for (const [i, rank] of tiers.entries()) {
    assert.equal(rankFor(20 * i), rank)
    if (i < 5) assert.equal(rankFor(20 * i + 19), rank)
  }
  for (let n = 0; n <= 20; n++) {
    const badges = Array.from({ length: 20 }, (_, i) => ({ earned: i >= 20 - n }))
    const power = arcanaPower(badges)
    assert.equal(power.score, n * 5)
    assert.equal(power.diamonds, '◆'.repeat(n) + '◇'.repeat(20 - n))
    const r = { ...reading([], 1, sources, now), power }
    const edition = composeEdition(r)
    assert.ok(edition.remark)
    assert.notEqual(composeEdition(r, edition).remark, edition.remark)
  }
})

test('Power uses only badges earned in the selected history, including zero and perfect scores', () => {
  const empty = reading([], 1, sources, now)
  assert.deepEqual(empty.power, { earned: 0, score: 0, rank: 'Apprentice', diamonds: '◇'.repeat(20) })
  const events = Array.from({ length: 100 }, (_, i) => {
    const time = +new Date(2026, 10, 1 + (i % 10), 23, 0, i)
    const msg =
      i < 25
        ? 'fix bug'
        : 'Please refactor CSS, test, debug, deploy API design in React Python TypeScript SQL Rust Docker ' +
          'detail '.repeat(200)
    return turn(i < 25 ? 'codex' : sources[i % 3], i < 25 ? 'thread' : String(i), time, msg)
  })
  const perfect = reading(events, 3, sources, now)
  assert.equal(perfect.badges.length, 20)
  assert.ok(perfect.badges.every((b) => b.earned))
  assert.deepEqual(perfect.power, {
    earned: 20,
    score: 100,
    rank: 'The Chosen One',
    diamonds: '◆'.repeat(20),
  })
  assert.deepEqual(reading(events, 1, sources, now).power, empty.power)
  assert.ok(reading(events, 3, ['codex'], now).power.score < 100)
})
test('mixing changes the three quotes and quips, never the facts or underlying card scores', () => {
  const all = deck.flatMap((id) => [cards[id][6], ...fortunes[id]])
  assert.equal(all.length, 72)
  assert.equal(new Set(all).size, 72)
  for (const m of periods) {
    const r = demo(m, sources, now)
    assert.equal(r.power.score, r.badges.filter((b) => b.earned).length * 5)
    const original = structuredClone(r)
    let before = composeEdition(r)
    for (let pass = 0; pass < 12; pass++) {
      const after = composeEdition(r, before)
      assert.notEqual(after.remark, before.remark)
      for (const [i, slot] of r.spread.entries()) {
        assert.notEqual(after.quotes[i], before.quotes[i])
        assert.ok([cards[slot.id][6], ...fortunes[slot.id]].includes(after.quotes[i]))
        assert.notEqual(after.facts[i].quip, before.facts[i].quip)
        assert.equal(after.facts[i].detail, before.facts[i].detail)
      }
      before = after
    }
    assert.deepEqual(r, original)
  }
})
