# Kanban GTD

Obsidian plugin fork of mgmeyers/obsidian-kanban (GPL-3).

- Plugin id: `kanban-gtd`. View type: `kanban-gtd`.
- Keep reading frontmatter key `kanban-plugin` so existing boards open.
- Do not relicense. Credit mgmeyers in README/NOTICE.
- Filter/sink logic lives in `src/filters/boardFilter.ts` (pure, unit-tested).
- Eisenhower / pomodoro / proposals / themes live in `src/gtd/`.
- Build: `npm run build`. Tests: `npm test`.
- Vault plugin folder is real files (not a symlink) so Obsidian Sync can reach mobile. After a production build: `npm run install-vault`.
