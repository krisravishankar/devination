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

> Use Devination to read my last six months.

Open the private browser link on the same computer. Choose **1, 3, 6 or 12 months** and the sources to include. Select **Reveal my cards**. Explore your habits and unlock badges, then draw your past, present and future.

Save your favorite card as a 1080 × 1920 PNG or take the full spread at 1800 × 1200. Both include three facts from your sessions and your **Arcana Power**. **Copy caption** includes the score, rank, diamonds and a challenge for your friends. **Remix fortunes** changes the challenge, card quotes and punchlines while keeping your facts, cards and score.

For the demo, close the source picker and choose **Try demo**. It uses fictional sessions.

![Sample reading with 75 Arcana Power, the Archmage rank and three distinct cards](docs/spread.png)

## Arcana Power

Each of the 20 badges earns **5 points** and lights up one diamond. Open **Badges** to see what you’re missing. For example, 15 badges give you 75 points and the rank of Archmage. One more gets you to Oracle.

| Points | Rank |
| --- | --- |
| 0–19 | Apprentice |
| 20–39 | Spellcaster |
| 40–59 | Sorcerer |
| 60–79 | Archmage |
| 80–99 | Oracle |
| 100 | The Chosen One |

Compare readings with friends over the same time window and with the same assistants selected. Some badges need more than one assistant, and Triple Threat needs all three. Scores stay on your device unless you share them. There are no accounts or global leaderboards.

## What the reading measures

| Assistant | Accepted history |
| --- | --- |
| Claude Code | JSONL transcripts under `~/.claude/projects`, honoring `CLAUDE_CONFIG_DIR` |
| GitHub Copilot CLI | `events.jsonl` under `~/.copilot/session-state`, honoring `COPILOT_HOME` |
| Codex | Rollout JSONL in `~/.codex/sessions` and `~/.codex/archived_sessions`, honoring `CODEX_HOME` |
| VS Code Copilot Chat | Manually selected exported JSON with timestamped requests |

- Select **History** to see the first and last observed prompts per source. A gap can mean inactivity, deletion or missing local history. The reading cannot restore prior sessions or include another device's unsynced activity. Cloud-only chats, inline completions, billing and token quotas are outside this version.
- Each user turn is counted once per source, session, timestamp and normalized prompt. The reader skips known system wrappers, assistant replies, tool results and marked sidechain sessions. Local record formats can change. Unsupported records can be skipped. Only import your own session files.
- Each rolling window ends now, starts the selected number of calendar months ago and is split into two equal time spans. A deterministic score combines prompt length, night activity, task keywords, tool hints, technologies and patterns across assistants. The three cards are always distinct. Present takes the top recent match and Past takes the best remaining earlier match. When one half has no prompts the observed half gets first choice and the other draw is labeled symbolic.
- The forecast favors the remaining card with the strongest rising signals. It is a fictional fortune. Keyword scoring favors English, and task indicators include mentions of tests or releases regardless of success. The cards, badges and jokes are for entertainment.
- Night means 10 PM through 4:59 AM local time. A short prompt contains at most eight words. The Council counts distinct normalized prompts of at least six words seen in multiple assistants. Whitespace and case are ignored.
- The 12 cards have six fortunes each. The selected text stays the same while you browse and export. Remix switches all three fortunes, the punchlines and your rank’s challenge.

## Data flow

The desktop integration exposes just one tool, `open_devination`, with a `months` argument. It returns a temporary local URL. Anyone on the machine with the link can reach that reading interface while the server is active. Keep it private. File import operates in browser memory. Automatic discovery streams logs locally and returns aggregate fields to the browser. The app has no analytics, external model calls or data store. Exports contain card text, the selected duration, aggregate counts and playful facts chosen from those counts. They exclude prompt text, file paths and project names. The plugin never returns history to the assistant.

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
