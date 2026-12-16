# Kanban GTD

Markdown-backed Kanban boards for [Obsidian](https://obsidian.md), with a filter bar, sink-done, calmer dragging, and move-to-list.

This is a GPL-3 fork of [mgmeyers/obsidian-kanban](https://github.com/mgmeyers/obsidian-kanban) (2.0.51). Boards keep the original `kanban-plugin: board` frontmatter, so existing files open without conversion.

Disable the original **Kanban** plugin before enabling this one.

## Features added in this fork

- Always-on filter bar: search, urgency / importance chips, pinned tags, hide completed
- **Move completed to bottom** — keeps done cards in the list, sunk under open cards (Habits / Done lanes are skipped)
- Calmer drag — desktop drag starts after 14px instead of 5px; optional grip-only dragging
- **Move to list** on the card menu
- Eisenhower **Matrix** column from `#Q1`–`#Q4` tags (shown as Urgent / Important); set priority from the card menu
- Local 25/5 **pomodoro** (card menu → Start pomodoro; bottom bar)
- **Agent proposals** from `gtd-proposals.md` (bell in the filter bar)
- Board **themes** (Ink, Paper, …) plus follow-Obsidian

## Install

**BRAT:** add `samuelchanx/obsidian-kanban-gtd`.

**Manual:** copy `main.js`, `manifest.json`, and `styles.css` from a [release](https://github.com/samuelchanx/obsidian-kanban-gtd/releases) into `<vault>/.obsidian/plugins/kanban-gtd/`.

## Settings

- **Pinned filter tags** — comma-separated tags shown first (example: `admin, life, trading`)
- **Show urgency / importance chips**
- **Drag cards from handle only**

## Develop

```sh
npm install
npm test
npm run build
```

`npm run dev` watches and rebuilds.

## License

GNU GPL v3. See `LICENSE.md` and `NOTICE`.
