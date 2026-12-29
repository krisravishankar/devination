# Devination

**Your code, foretold.** Discover your developer personality in three tarot cards drawn from your Claude Code, GitHub Copilot CLI and Codex sessions.

![Devination showing the Moon with a vintage terminal, the Hermit with a laptop and the Magician with a floating keyboard](docs/preview.webp)

## Install

Pick **one** assistant. A single installation can read all three tools’ saved sessions on the same computer. You need Git, Node.js 22+ on your PATH and a recent version of your chosen CLI. Run the two commands for that CLI in a terminal.

### Claude Code

```sh
claude plugin marketplace add krisravishankar/devination
claude plugin install devination@devination
```

### GitHub Copilot CLI

```sh
copilot plugin marketplace add krisravishankar/devination
copilot plugin install devination@devination
```

### Codex

```sh
codex plugin marketplace add krisravishankar/devination
codex plugin add devination@devination
```

## Get your reading

Restart your assistant, enable the local MCP server if prompted and ask it

> Use Devination to read my year so far.

Open the private browser link on the same computer. Your reading covers **January 1 through today**. Choose the sources to include. Select **Reveal my cards**. Explore your habits and unlock badges, then draw your past, present and future.

Choose **Save animated GIF** for a looping 1200 × 800 reading. It opens on the full spread with your three facts and fortune. Each card flips in turn to reveal its developer personality and upright and reversed meanings. The GIF leaves badges out. You can see all 20 in the **Badges** tab of your recap.

For printing, save your favorite card as a 1080 × 1920 PNG or the [full spread](docs/spread.png) at 1800 × 1200. **Copy caption** gives you the dates, your three cards and your fortune. **Remix fortunes** changes the quotes and punchlines while keeping your cards and facts.

For the demo, close the source picker and choose **Try demo**. It uses fictional sessions.

![Sample reading showing the three cards flipping to reveal their meanings](docs/reading.gif)

## What the reading measures

| Assistant | Accepted history |
| --- | --- |
| Claude Code | JSONL transcripts under `~/.claude/projects`, honoring `CLAUDE_CONFIG_DIR` |
| GitHub Copilot CLI | `events.jsonl` under `~/.copilot/session-state`, honoring `COPILOT_HOME` |
| Codex | Rollout JSONL in `~/.codex/sessions` and `~/.codex/archived_sessions`, honoring `CODEX_HOME` |
| VS Code Copilot Chat | Manually selected exported JSON with timestamped requests |

- Select **History** to see the first and last observed prompts per source. A gap can mean inactivity, deletion or missing local history. The reading cannot restore prior sessions or include another device's unsynced activity. Cloud-only chats, inline completions, billing and token quotas are outside this version.
- Each user turn is counted once per source, session, timestamp and normalized prompt. The reader skips known system wrappers, assistant replies, tool results and marked sidechain sessions. Local record formats can change. Unsupported records can be skipped. Only import your own session files.
- The reading starts at midnight on January 1 in your local time zone and ends when you run it. Devination divides this time into two equal halves. A deterministic score combines prompt length, night activity, task keywords, tool hints, technologies and patterns across assistants. The three cards are always distinct. Present takes the top recent match and Past takes the best remaining earlier match. When one half has no prompts the observed half gets first choice and the other draw is labeled symbolic.
- The forecast favors the remaining card with the strongest rising signals. It is a fictional fortune. Keyword scoring favors English, and task indicators include mentions of tests or releases regardless of success. The cards, badges and jokes are for entertainment.
- Night means 10 PM through 4:59 AM local time. A short prompt contains at most eight words. The Council counts distinct normalized prompts of at least six words seen in multiple assistants. Whitespace and case are ignored.
- The 12 cards have six fortunes each. The selected text stays the same while you browse and export. Remix switches all three fortunes and the punchlines.

## Data flow

The desktop integration exposes just one tool, `open_devination`, which takes no arguments. It returns a temporary local URL. Anyone on the machine with the link can reach that reading interface while the server is active. Keep it private. File import operates in browser memory. Automatic discovery streams logs locally and returns aggregate fields to the browser. The app has no analytics, external model calls or data store. Exports contain card text, the date range, aggregate counts and playful facts chosen from those counts. They exclude prompt text, file paths and project names. The plugin never returns history to the assistant.

## Development

The repository includes the ready-to-run plugin in `plugins/devination`. For source changes use Node.js 22.12+ and npm.

```sh
npm ci
npm test
npm run build
npm run test:browser
npm start
```

The browser suite uses installed Chrome and synthetic session fixtures. Set `CHROME_CHANNEL` for another Playwright Chromium channel. Use `npm run dev` for Vite. Rebuild and commit the updated plugin runtime with source changes. The build embeds fonts and all twelve card illustrations.

The reader binds to 127.0.0.1 on a random port and expires after an hour of inactivity. Run it on the computer with your session files. In remote or restricted workspaces, the plugin may only see the remote machine.

[Artwork](public/art) · [Illustration prompts](ART.md) · [Third-party notices](plugins/devination/NOTICE.txt)
