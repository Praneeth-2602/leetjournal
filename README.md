# ⚡ DSA Pattern Journal

> Your personal DSA brain — log problems, capture intuition, never forget a pattern.

Stop solving problems and losing the insight. DSA Pattern Journal lets you log every problem with your own thinking, tag it with patterns, and surfaces it again exactly when you're about to forget.

---

## Features

- **Quick capture panel** — log a problem in 30 seconds after solving it
- **Pattern tags** — tag with `Sliding Window`, `DP`, `BFS`, etc. with one click
- **Your intuition** — write *why* the pattern fits in plain English
- **Complexity tracking** — time + space per problem
- **Sidebar browser** — browse all problems grouped by pattern
- **Spaced repetition** — SM-2 algorithm (same as Anki) schedules reviews automatically
- **Status bar** — shows how many problems are due for review today
- **Fully local** — no account, no sync, just your data

---

## Usage

| Action | Shortcut (Win/Linux) | Shortcut (Mac) |
|---|---|---|
| Log a problem | `Ctrl+Shift+L` | `Cmd+Shift+L` |
| Show due reviews | `Ctrl+Shift+R` | `Cmd+Shift+R` |

Or use the **DSA Journal icon** in the Activity Bar (left sidebar).

---

## Workflow

1. Finish a problem on LeetCode / Codeforces
2. Hit `Ctrl+Shift+L` in VS Code
3. Fill in: title, URL, difficulty, patterns, your intuition, complexity
4. Save — it's logged forever
5. When a review is due, VS Code shows `⏰ 3 reviews due` in the status bar
6. Hit `Ctrl+Shift+R` → pick a problem → rate how well you remembered

---

## Spaced Repetition

Reviews use the **SM-2 algorithm** (the same one powering Anki):

- **Forgot** → review tomorrow
- **Hard** → review in 3 days
- **Easy** → interval multiplies (gets longer each time)

The more you remember a pattern, the less frequently it resurfaces.

---

## Roadmap

- [ ] Export all problems to Markdown
- [ ] Import from LeetCode history (via API)
- [ ] Statistics panel (problems per pattern, streak, review accuracy)
- [ ] Problem notes synced via GitHub Gist

---

## Contributing

PRs welcome. Open an issue before building something large.

---

## License

MIT
