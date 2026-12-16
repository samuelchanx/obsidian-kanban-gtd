import { Notice, TFile } from 'obsidian';
import { useEffect, useState } from 'preact/compat';
import type KanbanPlugin from '../main';
import {
  applyAction,
  emptyPomodoro,
  formatRemaining,
  hydratePomodoro,
  PomodoroAction,
  PomodoroState,
  startWork,
  tick,
} from './pomodoro';
import {
  DEFAULT_PROPOSALS_PATH,
  GtdProposal,
  parsePendingProposals,
  ProposalDest,
  ResolveAction,
  resolveProposalText,
} from './proposals';
import { BoardTheme, DEFAULT_BOARD_THEME, parseBoardTheme } from './themes';

export class GtdStore {
  plugin: KanbanPlugin;
  pomodoro: PomodoroState = emptyPomodoro();
  proposals: GtdProposal[] = [];
  focus: 'today' | '' = '';
  private listeners = new Set<() => void>();
  private timer: number | null = null;

  constructor(plugin: KanbanPlugin) {
    this.plugin = plugin;
  }

  get theme(): BoardTheme {
    return parseBoardTheme(this.plugin.settings['gtd-theme'] as string);
  }

  get proposalsPath(): string {
    return (
      (this.plugin.settings['gtd-proposals-file'] as string) || DEFAULT_PROPOSALS_PATH
    );
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  emit() {
    this.listeners.forEach((fn) => fn());
  }

  async onload() {
    this.pomodoro = hydratePomodoro(this.plugin.settings['gtd-pomodoro']);
    this.focus = this.plugin.settings['gtd-today-view'] ? 'today' : '';
    this.startTimer();
    await this.refreshProposals();
    this.plugin.registerEvent(
      this.plugin.app.vault.on('modify', (file) => {
        if (file.path === this.proposalsPath) this.refreshProposals();
      })
    );
  }

  onunload() {
    if (this.timer != null) window.clearInterval(this.timer);
  }

  async setTheme(theme: BoardTheme) {
    this.plugin.settings['gtd-theme'] = theme;
    await this.plugin.saveSettings();
    this.emit();
  }

  setFocus(focus: 'today' | '') {
    this.focus = focus;
    this.plugin.settings['gtd-today-view'] = focus === 'today';
    this.plugin.saveSettings();
    this.emit();
  }

  startFocus(title: string) {
    this.pomodoro = startWork(this.pomodoro, title);
    this.persistPom();
    this.emit();
    new Notice(`🍅 ${title}`);
  }

  pomodoroAction(action: PomodoroAction) {
    this.pomodoro = applyAction(this.pomodoro, action);
    this.persistPom();
    this.emit();
  }

  remainingLabel() {
    return formatRemaining(this.pomodoro.remainingMs);
  }

  private startTimer() {
    this.timer = window.setInterval(() => {
      const { state, completed } = tick(this.pomodoro);
      if (!completed && state.remainingMs === this.pomodoro.remainingMs) return;
      this.pomodoro = state;
      this.emit();
      if (completed) {
        this.persistPom();
        if (completed === 'work') new Notice('🍅 完成一節 — 休息 5 分鐘');
        if (completed === 'break') new Notice('▶ 休息完');
      }
    }, 1000);
  }

  private persistPom() {
    this.plugin.settings['gtd-pomodoro'] = this.pomodoro;
    this.plugin.saveSettings();
  }

  async refreshProposals() {
    try {
      const file = this.plugin.app.vault.getAbstractFileByPath(this.proposalsPath);
      if (!(file instanceof TFile)) {
        this.proposals = [];
        this.emit();
        return;
      }
      const text = await this.plugin.app.vault.read(file);
      this.proposals = parsePendingProposals(text);
    } catch {
      this.proposals = [];
    }
    this.emit();
  }

  async resolveProposal(proposal: GtdProposal, action: ResolveAction, dest?: ProposalDest) {
    const file = this.plugin.app.vault.getAbstractFileByPath(this.proposalsPath);
    if (!(file instanceof TFile)) throw new Error('Proposals file missing');
    const text = await this.plugin.app.vault.read(file);
    const live = parsePendingProposals(text).find(
      (p) => p.date === proposal.date && p.title === proposal.title && p.agent === proposal.agent
    );
    if (!live) throw new Error('Proposal already resolved');
    const next = resolveProposalText(text, live, action);
    await this.plugin.app.vault.modify(file, next);
    await this.refreshProposals();
    return { live, dest: dest || live.suggestedCol };
  }
}

export function useGtd(plugin: KanbanPlugin): GtdStore {
  const store = plugin.gtd;
  const [, setRev] = useState(0);
  useEffect(() => store.subscribe(() => setRev((n) => n + 1)), [store]);
  return store;
}
