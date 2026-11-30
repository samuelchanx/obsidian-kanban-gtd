# 0.1.0

Public fork of mgmeyers/obsidian-kanban 2.0.51. New plugin id `kanban-gtd`. Existing boards keep `kanban-plugin: board` frontmatter and open without conversion.

## Added
- Always-on filter bar: search, Q1–Q4 chips, pinned tags, hide completed
- Move completed cards to the bottom of their lane (Habits / Done / complete lanes skipped)
- Calmer dragging: 14px mouse threshold (was 5px); optional grip-only drag
- Card menu: Move to list submenu
- Settings: pinned filter tags, Q1–Q4 chips, drag-handle-only, show sink-done command

## Install
Disable the original Kanban plugin first. Copy `main.js`, `manifest.json`, and `styles.css` into `<vault>/.obsidian/plugins/kanban-gtd/`, or add this repo in BRAT.
