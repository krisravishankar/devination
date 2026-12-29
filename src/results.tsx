import { useState } from 'react'
import { motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  RotateCcw,
  Shuffle,
  Star as Badge,
  LockKeyhole,
  Layers,
  Copy,
} from 'lucide-react'
import type { Reading } from '../core/reading'
import { cards, duration, services, periods, type Period } from '../core/deck'
import { Icon, Star, Tarot } from './visuals'
import { composeEdition } from '../core/fortunes'
import { pointsPerBadge } from '../core/power'
import { exportPng } from './share'
type View = 'story' | 'spread' | 'share'
type Props = {
  r: Reading
  fiction: boolean
  view: View
  setPage: (v: View) => void
  home: () => void
  setup: () => void
  changeDemo: (v: Period) => void
}
const nice = (at: number) =>
  new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
export function Results({ r, fiction, view, setPage, home, setup, changeDemo }: Props) {
  const [flipped, setFlip] = useState<number[]>([])
  const [i, setI] = useState(1)
  const [show, setShow] = useState<'stats' | 'badges' | 'coverage'>('stats')
  const [saved, setSaved] = useState('')
  const [copy, setCopy] = useState(false)
  const s = r.summary,
    role = r.spread[i]
  const [, name, personality, bio, up, rev] = cards[role.id]
  const [edition, setEdition] = useState(() => composeEdition(r))
  const remix = (
    <button
      className="link remix"
      title="New fortunes and punchlines, same cards and stats"
      onClick={() => {
        setEdition(composeEdition(r, edition))
        setSaved('')
        setCopy(false)
      }}
    >
      <Shuffle size={16} />
      Remix fortunes
    </button>
  )
  const find = (n: number) => {
    setSaved('')
    setI(n)
    if (!flipped.includes(n)) setFlip([...flipped, n])
  }
  const { score, rank, diamonds, earned } = r.power
  const power = (
    <div className="power">
      <div className="eyebrow">✦ &nbsp; Arcana Power &nbsp; ✦</div>
      <div className="power-result">
        <strong>
          {score} <small>/ 100</small>
        </strong>
        <span>{rank}</span>
      </div>
      <div
        className="power-meter"
        role="meter"
        aria-label="Badges earned"
        aria-valuemin={0}
        aria-valuenow={earned}
        aria-valuemax={r.badges.length}
      >
        {r.badges.map((badge, j) => (
          <i key={badge.name} className={j < earned ? 'filled' : ''} />
        ))}
      </div>
      <p className="power-remark" aria-live="polite">
        {edition.remark}
      </p>
      {view === 'story' && (
        <p className="small">
          {earned} of {r.badges.length} badges · {pointsPerBadge} points each
        </p>
      )}
    </div>
  )
  const text = [
    'My Devination reading · ' + duration(r.months) + (fiction ? ' (Demo reading)' : ''),
    r.spread.map((t) => cards[t.id][1]).join(' → '),
    '✦ Arcana Power ' + score + ' / 100 · ' + rank + ' ✦',
    diamonds,
    edition.remark,
    edition.quotes[2],
  ].join('\n')
  async function download(full: boolean) {
    setSaved('Preparing image…')
    try {
      await exportPng(r, full ? null : i, fiction, edition)
      setSaved('PNG ready · Check your downloads')
    } catch {
      setSaved('Export failed. Please try again in a current browser.')
    }
  }
  const details = [
    [s.sessions, 'Conversations'],
    [s.maxWords.toLocaleString('en-US'), 'Longest prompt (words)'],
    [s.streak + 'd', 'Longest streak'],
    [s.words, 'Words per prompt'],
  ]
  const drawButtons = (
    <div className="drawrow">
      {r.spread.map((item, j) => (
        <button
          className={'draw ' + (i === j && flipped.includes(j) ? 'chosen' : '')}
          key={j}
          onClick={() => find(j)}
          aria-label={item.title + (flipped.includes(j) ? ' · ' + cards[item.id][1] : ' · Reveal card')}
        >
          <span className="eyebrow">{item.title}</span>
          <span className="flipWrap">
            <motion.span
              className="flip"
              animate={{ rotateY: flipped.includes(j) ? 180 : 0 }}
              transition={{ duration: 0.68, type: 'tween' }}
            >
              <span className="front">
                <Tarot back id={item.id} />
              </span>
              <span className="reverse">
                <Tarot id={item.id} />
              </span>
            </motion.span>
          </span>
        </button>
      ))}
    </div>
  )
  return (
    <main className={'results ' + view}>
      <div className="reportNav">
        <button
          className="link"
          onClick={() => (view === 'story' ? home() : setPage(view === 'share' ? 'spread' : 'story'))}
        >
          <ArrowLeft size={16} />
          {view === 'story' ? 'Home' : view === 'share' ? 'Cards' : 'Recap'}
        </button>
        <div className="eyebrow">
          {fiction ? 'Demo reading' : 'Your reading'} <span>✦</span> {duration(r.months)}
        </div>
        {view === 'story' ? (
          <button className="link" onClick={setup}>
            Edit <RotateCcw size={14} />
          </button>
        ) : (
          <button className="link" onClick={home}>
            Restart <RotateCcw size={14} />
          </button>
        )}
      </div>
      {view === 'story' && (
        <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <h2>
            Your coding <em>rituals</em>
          </h2>
          {fiction && (
            <div className="demoTime">
              <span>Sample data</span>
              {periods.map((m) => (
                <button key={m} onClick={() => changeDemo(m)} aria-pressed={r.months === m}>
                  {m}m
                </button>
              ))}
            </div>
          )}
          <div className="reportPanel">
            {power}
            <div className="analyticsTabs">
              {(['stats', 'badges', 'coverage'] as const).map((k, j) => (
                <button key={k} aria-pressed={k === show} onClick={() => setShow(k)}>
                  {['Overview', 'Badges · ' + earned, 'History'][j]}
                </button>
              ))}
            </div>
            {show === 'stats' ? (
              <>
                <div className="statsTop">
                  <div>
                    <div className="bigNum">{s.n.toLocaleString('en-US')}</div>
                    <p>human prompts</p>
                  </div>
                  <div className="serviceData">
                    {s.dist
                      .filter((d) => r.coverage.some((c) => c.source === d.source))
                      .map((d) => (
                        <div key={d.source}>
                          <span>
                            <Icon s={d.source} />
                            {services[d.source]}
                            <b>{d.total.toLocaleString('en-US')}</b>
                          </span>
                          <div>
                            <motion.i
                              initial={{ width: 0 }}
                              animate={{ width: (d.total / s.n) * 100 + '%' }}
                              transition={{ duration: 0.72 }}
                            />
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
                <div className="miniStats">
                  {details.map(([v, t]) => (
                    <div key={t}>
                      <b>{v}</b>
                      <span>{t}</span>
                    </div>
                  ))}
                </div>
                <div className="quirks">
                  <p>
                    <b>Boss battle</b> {s.maxThread} prompts in your longest thread.{' '}
                    {s.maxThread > 10 ? 'The side quest became the main quest.' : 'Short and sweet.'}
                  </p>
                  <p>
                    <b>Night shift</b> {s.nightCount} prompts between 10 PM and 5 AM.
                  </p>
                  {s.tools.length > 0 && (
                    <p>
                      <b>Stack signals</b>{' '}
                      {s.tools
                        .slice(0, 5)
                        .map((a) => a[0])
                        .join(' · ')}
                    </p>
                  )}
                  {!!s.council && (
                    <p>
                      <b>The council</b> {s.council} distinct prompts repeated across assistants.
                    </p>
                  )}
                </div>
              </>
            ) : show === 'badges' ? (
              <div className="badgegrid">
                {r.badges.map((b) => (
                  <div className={b.earned ? 'earned' : ''} key={b.name}>
                    {b.earned ? <Badge size={17} /> : <LockKeyhole size={16} />}
                    <div>
                      <b>{b.name}</b>
                      <p>{b.rule}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="history">
                <h3>
                  {nice(r.from)} – {nice(r.now)}
                </h3>
                {r.coverage.map((c) => (
                  <div key={c.source}>
                    <Icon s={c.source} />
                    <b>{services[c.source]}</b>
                    <span>{c.total ? nice(c.first!) + ' – ' + nice(c.last!) : 'No dated prompts'}</span>
                  </div>
                ))}
                <p>
                  First and last prompts found in each source. Missing or deleted sessions are not counted.
                  Times use your local timezone.{' '}
                  {r.bad + r.unknown > 0 &&
                    'Skipped ' + r.bad + ' unreadable records and ' + r.unknown + ' unknown files.'}
                </p>
                <p>
                  {r.counts[0]} prompts in the first half and {r.counts[1]} in the second. Task signals use
                  keywords in prompts and recorded tool calls. They don’t prove that a release shipped or a
                  test passed.
                </p>
              </div>
            )}
          </div>
          {!fiction && (
            <button className="coverageNote" onClick={() => setShow('coverage')}>
              {r.coverage
                .map(
                  (c) =>
                    services[c.source] +
                    ' · ' +
                    (c.total ? nice(c.first!) + ' – ' + nice(c.last!) : 'No prompts'),
                )
                .join('   /   ')}{' '}
              {r.bad + r.unknown > 0 ? ' · Some records skipped' : ''}
            </button>
          )}
          <button className="primary" onClick={() => setPage('spread')}>
            Draw my cards <ArrowRight size={17} />
          </button>
        </motion.section>
      )}
      {view === 'spread' && (
        <section>
          <h2>
            {!flipped.length ? 'Choose a card' : flipped.length < 3 ? 'Your reading' : 'Your three cards'}
          </h2>
          <p className="hint">
            {flipped.length === 3
              ? 'Select a card to read its meaning.'
              : 'Turn over the cards in any order.'}
          </p>
          {drawButtons}
          <div className="spreadActions">
            {flipped.length !== 3 ? (
              <button
                className="secondary"
                onClick={() => {
                  setFlip([0, 1, 2])
                  setI(1)
                }}
              >
                <Layers size={18} />
                Reveal all
              </button>
            ) : (
              <button className="primary" onClick={() => setPage('share')}>
                <Download size={17} />
                Save reading
              </button>
            )}
          </div>
          {!!flipped.length && (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="interpretation reportPanel"
            >
              <div className="eyebrow">
                {role.title} · {personality}
              </div>
              <h2>{name}</h2>
              <p>{bio}</p>
              <div className="reason">
                <Star size={15} />
                {role.evidence}
              </div>
              <div className="meanings">
                <p>
                  <b>Upright</b> {up}
                </p>
                <p>
                  <b>Reversed</b> {rev}
                </p>
              </div>
              <blockquote aria-live="polite">{edition.quotes[i]}</blockquote>
              {remix}
            </motion.div>
          )}
        </section>
      )}
      {view === 'share' && (
        <section>
          <h2>
            Keep your <em>fortune.</em>
          </h2>
          <p className="hint">Select your favorite card, or save the full spread.</p>
          {drawButtons}
          <div className="share-buttons">
            <button className="primary" onClick={() => download(false)}>
              <Download size={18} />
              Save {role.title.toLowerCase()} card
            </button>
            <button className="secondary" onClick={() => download(true)}>
              <Layers size={18} />
              Save full spread
            </button>
          </div>
          <span className="save-status" role="status">
            {saved}
          </span>
          <button
            className="link"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text)
                setCopy(true)
              } catch {
                window.prompt('Copy your caption', text)
              }
            }}
          >
            {copy ? <Check size={15} /> : <Copy size={15} />}
            {copy ? 'Caption copied' : 'Copy caption'}
          </button>
          {power}
          <div className="printed-facts">
            {edition.facts.map((fact) => (
              <div key={fact.title}>
                <h4>{fact.title}</h4>
                <p>
                  {fact.detail} {fact.quip}
                </p>
              </div>
            ))}
          </div>
          <div className="quote-preview" aria-live="polite">
            <p>
              <b>{role.title} card</b> “{edition.quotes[i]}”
            </p>
            {i !== 2 && (
              <p>
                <b>Full spread</b> “{edition.quotes[2]}”
              </p>
            )}
          </div>
          {remix}
          <p className="small mt-5">
            PNG · 1080 × 1920 card or 1800 × 1200 spread
            <br />
            Remix changes the jokes and fortunes. Your score, stats and cards stay the same.
          </p>
        </section>
      )}
    </main>
  )
}
