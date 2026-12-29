import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig, motion } from 'motion/react'
import {
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  X,
  Check,
  Play,
  LockKeyhole,
  Download,
  Sparkles,
  Menu,
  FolderOpen,
  Copy,
  FilePlus2,
  Eye,
  ShieldCheck,
} from 'lucide-react'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/cinzel/latin-600.css'
import { cards, deck, services, sources, type CardId, type Service } from '../core/deck'
import { demo, reading, type Reading } from '../core/reading'
import { readFiles } from '../core/parse'
import { Fan, Icon, Logo, Ornament, Sky, Tarot } from './visuals'
import { fortune } from '../core/fortunes'
import { Results } from './results'
import './style.css'
const local = !!document.querySelector('meta[name="devination"]')
type Panel = 'how' | 'deck' | 'setup' | 'install' | 'menu' | 'detail'
const guide = [
  [
    FolderOpen,
    'Choose your history',
    'Choose Claude Code, GitHub Copilot CLI or Codex. Your reading covers January 1 through today.',
  ],
  [
    ShieldCheck,
    'Keep your code private',
    'Devination counts human prompts, activity times, task keywords and technology mentions on this device. No history goes to an AI service.',
  ],
  [
    Eye,
    'Read the cards',
    'Your first and second halves determine your past and present. The future is a playful forecast based on the changing signals. Each draw explains its evidence.',
  ],
] as const
function Modal({
  close,
  children,
  wide = false,
}: {
  close: () => void
  children: React.ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = ''
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label="Devination"
      className={wide ? 'wide' : ''}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialogInner">
        <button className="close square" aria-label="Close" onClick={close}>
          <X size={20} />
        </button>
        {children}
      </div>
    </dialog>
  )
}
function Install() {
  const [host, setHost] = useState<Service>('codex')
  const [copied, setCopy] = useState(false)
  const command =
    host +
    ' plugin marketplace add krisravishankar/devination\n' +
    host +
    ' plugin ' +
    (host === 'codex' ? 'add' : 'install') +
    ' devination@devination'
  return (
    <div className="install">
      <Ornament />
      <h2>Install the plugin</h2>
      <p>
        Install in one assistant to read all three on this computer. Requires Node.js 22+ and the selected
        assistant’s CLI.
      </p>
      <div className="tabs">
        {sources.map((s) => (
          <button
            key={s}
            aria-pressed={host === s}
            onClick={() => {
              setHost(s)
              setCopy(false)
            }}
          >
            <Icon s={s} />
            {s === 'copilot' ? 'Copilot' : services[s]}
          </button>
        ))}
      </div>
      <ol>
        <li>
          Run these two commands in your terminal.
          <div className="command">
            <code>{command}</code>
            <button
              aria-label="Copy installation command"
              className="square"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(command)
                  setCopy(true)
                } catch {
                  window.prompt('Copy this command', command)
                }
              }}
            >
              {copied ? <Check size={17} /> : <Copy size={17} />}
            </button>
          </div>
        </li>
        <li>
          Restart {host === 'copilot' ? 'Copilot CLI' : services[host]} and ask{' '}
          <em>“Use Devination to read my year so far.”</em> Confirm the sources in your browser.
        </li>
      </ol>
      <a
        className="link"
        href="https://github.com/krisravishankar/devination"
        target="_blank"
        rel="noreferrer"
      >
        View on GitHub <ArrowRight size={15} />
      </a>
    </div>
  )
}
function Detail({ id, setId, back }: { id: CardId; setId: (v: CardId) => void; back: () => void }) {
  const [, name, role, bio, up, rev] = cards[id]
  const [prediction] = useState(() => fortune(id))
  const nav = (d: number) => setId(deck[(deck.indexOf(id) + d + deck.length) % deck.length])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') nav(-1)
      if (e.key === 'ArrowRight') nav(1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  return (
    <>
      <button className="link topLink" onClick={back}>
        <ArrowLeft size={16} /> The deck
      </button>
      <div className="carddetail">
        <div className="preview">
          <Tarot id={id} />
        </div>
        <div>
          <div className="eyebrow">{role}</div>
          <h2>{name}</h2>
          <p>{bio}</p>
          <div className="meanings">
            <p>
              <b>Upright</b> {up}
            </p>
            <p>
              <b>Reversed</b> {rev}
            </p>
          </div>
          <blockquote>{prediction}</blockquote>
          <div className="detailNav">
            <button aria-label="Previous card" className="square" onClick={() => nav(-1)}>
              <ChevronLeft size={18} />
            </button>
            <span>{deck.indexOf(id) + 1} / 12</span>
            <button aria-label="Next card" className="square" onClick={() => nav(1)}>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
const statusLines = [
  'Looking for patterns in your sessions',
  'Counting the prompts behind the magic',
  'Checking for signs of midnight debugging',
  'Tracing your longest coding streak',
  'Sorting short spells from epic prompts',
  'Looking for the tools you reach for most',
  'Consulting the council of assistants',
  'Following the trail of failing tests',
  'Counting your trips back to the same thread',
  'Checking whether the Hermit is still online',
  'Looking for the hour you hit your stride',
  'Reading between the lines of your prompts',
  'Checking the stars for signs of a refactor',
  'Tracing your release rituals',
  'Looking for those “one more thing” moments',
  'Checking which badges you’ve unlocked',
  'Finding clues in your debugging habits',
  'Comparing your early and recent sessions',
  'Shuffling the developer tarot deck',
  'Looking for a glimpse of your next commit',
]
function ReadingStatus({ demo }: { demo: boolean }) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (demo) return
    const timer = window.setInterval(() => setIndex((n) => (n + 1) % statusLines.length), 2600)
    return () => window.clearInterval(timer)
  }, [demo])
  return <p role="status">{demo ? 'Dealing a sample reading' : statusLines[index]}</p>
}
function App() {
  const [panel, setPanel] = useState<Panel | null>(local && location.hash === '#read' ? 'setup' : null)
  const [id, setId] = useState<CardId>('hermit')
  const [selected, setSelected] = useState<Service[]>(sources)
  const [mode, setMode] = useState<'local' | 'files'>(local ? 'local' : 'files')
  const [error, setError] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [fiction, setFiction] = useState(false)
  const [result, setResult] = useState<Reading | null>(null)
  const [view, setView] = useState<'story' | 'spread' | 'share'>('story')
  const generation = useRef(0)
  const running = useRef<AbortController | undefined>(undefined)
  const choose = (which: CardId) => {
    setId(which)
    setPanel('detail')
  }
  const show = (p: Panel | null) => {
    setError('')
    setPanel(p)
  }
  const home = () => {
    running.current?.abort()
    generation.current++
    setBusy(false)
    show(null)
    setResult(null)
    setView('story')
    setFiles([])
    window.scrollTo(0, 0)
  }
  const setPage = (p: typeof view) => {
    setView(p)
    window.scrollTo(0, 0)
  }
  async function start(example = false) {
    running.current?.abort()
    const controller = (running.current = new AbortController())
    const key = ++generation.current
    setFiction(example)
    setBusy(true)
    setResult(null)
    show(null)
    window.scrollTo(0, 0)
    const wait = new Promise((r) =>
      setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 1350),
    )
    try {
      let res: Reading
      if (example) res = demo()
      else if (mode === 'files') {
        const parsed = await readFiles(files, selected, controller.signal)
        res = reading(parsed.turns, selected, Date.now(), parsed.bad, parsed.unknown)
      } else {
        const r = await fetch('reading', {
          signal: controller.signal,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ selected }),
        })
        if (!r.ok) throw Error('unavailable')
        res = await r.json()
      }
      await wait
      if (generation.current !== key) return
      if (!res.summary.n) {
        setError(
          'No dated prompts found since January 1. Check your sources or choose session files from this year.' +
            (res.bad + res.unknown
              ? ' Skipped ' + (res.bad + res.unknown) + ' unrecognized files or records.'
              : ''),
        )
        setPanel('setup')
      } else {
        setResult(res)
        setPage('story')
      }
    } catch {
      if (generation.current !== key) return
      setError(
        mode === 'local'
          ? 'Reopen Devination from your assistant or terminal. The local reader may have expired.'
          : 'Could not read those files. Choose accessible JSONL session logs or a VS Code chat export.',
      )
      setPanel('setup')
    } finally {
      if (generation.current === key) setBusy(false)
    }
  }
  const toggle = (s: Service) => {
    setSelected((v) => (v.includes(s) ? v.filter((t) => t !== s) : [...v, s]))
    setError('')
  }
  const links = (
    <>
      <button onClick={() => show('deck')}>The deck</button>
      <button onClick={() => show('how')}>How it works</button>
      <button onClick={() => show('install')} className="installBtn">
        <Download size={16} />
        Install plugin
      </button>
    </>
  )
  return (
    <MotionConfig reducedMotion="user">
      <Sky />
      <header>
        <button className="logotype" onClick={home} aria-label="Devination home">
          <Logo size={38} />
          Devination
        </button>
        <nav>{links}</nav>
        <button className="square mobile" onClick={() => show('menu')} aria-label="Open menu">
          <Menu size={24} />
        </button>
      </header>
      {busy ? (
        <motion.main className="waiting" key="wait" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="orbit">
            <Logo size={74} />
          </div>
          <h2 role="status">Reading the stars…</h2>
          <ReadingStatus demo={fiction} />
          <button className="link mt-8" onClick={home}>
            Cancel
          </button>
        </motion.main>
      ) : result ? (
        <motion.div key="report" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Results
            r={result}
            fiction={fiction}
            view={view}
            setPage={setPage}
            home={home}
            setup={() => show('setup')}
          />
        </motion.div>
      ) : (
        <motion.main
          className="home"
          key="home"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.38 }}
        >
          <section className="intro">
            <h1>
              Your code, <em>foretold.</em>
            </h1>
            <p>A personal tarot reading drawn from your AI coding history.</p>
          </section>
          <Fan choose={choose} />
          <section className="actions">
            <div className="buttons">
              <button className="primary" onClick={() => show('setup')}>
                <Sparkles size={20} strokeWidth={1.65} />
                Get my reading
              </button>
              <button className="secondary" onClick={() => start(true)}>
                <Play size={16} strokeWidth={1.8} />
                Try demo
              </button>
            </div>
            <div className="services">
              {(['claude', 'copilot', 'codex'] as Service[]).map((s) => (
                <span key={s}>
                  <Icon s={s} />
                  {services[s]}
                </span>
              ))}
            </div>
          </section>
        </motion.main>
      )}
      {panel && (
        <Modal key={panel} wide={panel === 'detail' || panel === 'deck'} close={() => show(null)}>
          {panel === 'menu' && <div className="mobileMenu">{links}</div>}
          {panel === 'how' && (
            <div className="how">
              <Ornament />
              <h2>How it works</h2>
              {guide.map(([Illustration, title, desc]) => (
                <div className="step" key={title}>
                  <Illustration size={23} />
                  <div>
                    <h3>{title}</h3>
                    <p>{desc}</p>
                  </div>
                </div>
              ))}
              <button className="primary" onClick={() => show('setup')}>
                Get my reading <ArrowRight size={18} />
              </button>
            </div>
          )}
          {panel === 'install' && <Install />}
          {panel === 'deck' && (
            <div className="library">
              <Ornament />
              <h2>The deck</h2>
              <p>Choose a card to explore its meaning.</p>
              <div className="library-grid">
                {deck.map((k) => (
                  <button key={k} onClick={() => choose(k)} aria-label={cards[k][1]}>
                    <Tarot id={k} />
                  </button>
                ))}
              </div>
            </div>
          )}
          {panel === 'detail' && <Detail key={id} id={id} setId={setId} back={() => show('deck')} />}
          {panel === 'setup' && (
            <div className="setup">
              <Ornament />
              <h2>Get your reading</h2>
              <p className="hint">January 1, {new Date().getFullYear()} – Today</p>
              <h4>Include activity from</h4>
              <div className="options">
                {sources.map((s) => (
                  <button
                    key={s}
                    role="checkbox"
                    aria-checked={selected.includes(s)}
                    onClick={() => toggle(s)}
                  >
                    <Icon s={s} />
                    {s === 'copilot' ? 'GitHub Copilot CLI' : services[s]}
                    <span>{selected.includes(s) && <Check size={15} strokeWidth={2.5} />}</span>
                  </button>
                ))}
              </div>
              {local && (
                <div className="tabs compact">
                  {(['local', 'files'] as const).map((k) => (
                    <button
                      key={k}
                      aria-pressed={mode === k}
                      onClick={() => {
                        setError('')
                        setMode(k)
                      }}
                    >
                      {k === 'local' ? 'On this computer' : 'Choose files'}
                    </button>
                  ))}
                </div>
              )}
              {mode === 'files' && (
                <>
                  <label className="files">
                    <FilePlus2 size={19} />
                    {files.length
                      ? files.length + ' files selected · Change files'
                      : 'Choose session files'}
                    <input
                      type="file"
                      accept=".jsonl,.json"
                      multiple
                      onChange={(e) => {
                        setFiles(Array.from(e.target.files || []))
                        setError('')
                      }}
                    />
                  </label>
                  <details>
                    <summary>Where are my session files?</summary>
                    <p>
                      Choose dated JSONL files from <code>~/.claude/projects</code>,{' '}
                      <code>~/.copilot/session-state</code> (events.jsonl) or <code>~/.codex/sessions</code>
                      . Dated VS Code Copilot JSON chat exports also work.
                    </p>
                  </details>
                  {!local && (
                    <button className="link" onClick={() => show('install')}>
                      Install the plugin for automatic discovery <ArrowRight size={14} />
                    </button>
                  )}
                </>
              )}
              <div className="privacy">
                <LockKeyhole size={16} />
                <span>
                  {mode === 'local'
                    ? 'Continue to read saved sessions from these apps on this device. Only available local history counts.'
                    : 'Selected files stay in your browser. Nothing is uploaded.'}
                </span>
              </div>
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
              <button
                className="primary"
                disabled={!selected.length || (mode === 'files' && !files.length)}
                onClick={() => start()}
              >
                <Sparkles size={18} />
                Reveal my cards
              </button>
              <button className="link mt-4" onClick={() => start(true)}>
                Try a demo reading <ArrowRight size={16} />
              </button>
            </div>
          )}
        </Modal>
      )}
    </MotionConfig>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
