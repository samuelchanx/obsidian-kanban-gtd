import classcat from 'classcat';
import { Keymap } from 'obsidian';
import { useEffect, useState } from 'preact/compat';
import { KanbanView } from 'src/KanbanView';
import { StateManager } from 'src/StateManager';
import { t } from 'src/lang/helpers';

import {
  computeGoalCountdown,
  computeGoalProgress,
  formatLocalIsoDate,
  normalizeGoalNoteTarget,
} from '../goal/goalBanner';
import { GoalBannerModal } from './GoalBannerModal';
import { Icon } from './Icon/Icon';
import { c } from './helpers';

export function GoalBanner({
  stateManager,
  view,
}: {
  stateManager: StateManager;
  view: KanbanView;
}) {
  const enabled = stateManager.useSetting('gtd-goal-enabled') ?? true;
  const title = (stateManager.useSetting('gtd-goal-title') ?? '').trim();
  const subtitle = (stateManager.useSetting('gtd-goal-subtitle') ?? '').trim();
  const start = (stateManager.useSetting('gtd-goal-start') ?? '').trim();
  const deadline = (stateManager.useSetting('gtd-goal-deadline') ?? '').trim();
  const note = stateManager.useSetting('gtd-goal-note') ?? '';
  const collapsed = stateManager.useSetting('gtd-goal-collapsed') ?? false;

  const [todayKey, setTodayKey] = useState<string>(() => formatLocalIsoDate());

  useEffect(() => {
    const win = view.getWindow();
    const syncDate = () => {
      const next = formatLocalIsoDate();
      setTodayKey((prev) => (prev === next ? prev : next));
    };

    const intervalId = win.setInterval(syncDate, 60_000);
    win.addEventListener('focus', syncDate);

    return () => {
      win.clearInterval(intervalId);
      win.removeEventListener('focus', syncDate);
    };
  }, [view]);

  if (!enabled) {
    return null;
  }

  const openModal = () => {
    new GoalBannerModal(view.app, view.plugin).open();
  };

  const dismissPrompt = () => {
    void view.plugin.updateGoalSettings({ 'gtd-goal-enabled': false });
  };

  const toggleCollapsed = () => {
    void view.plugin.updateGoalSettings({ 'gtd-goal-collapsed': !collapsed });
  };

  if (!title) {
    return (
      <div className={c('goal-banner-wrap')}>
        <div className={c('goal-prompt')}>
          <div className={c('goal-prompt-label')}>
            <Icon name="lucide-target" className={c('goal-icon')} />
            <span>{t('No Big Goal set')}</span>
          </div>
          <div className={c('goal-prompt-actions')}>
            <button type="button" className={c('goal-set-btn')} onClick={openModal}>
              {t('Set Big Goal')}
            </button>
            <button
              type="button"
              className={`clickable-icon ${c('goal-icon-btn')}`}
              aria-label={t('Dismiss')}
              title={t('Dismiss')}
              onClick={dismissPrompt}
            >
              <Icon name="lucide-x" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Re-evaluate against current calendar date whenever todayKey rolls over at midnight
  void todayKey;
  const now = new Date();
  const countdown = computeGoalCountdown(deadline, now);
  const progress = computeGoalProgress(start, deadline, now);
  const noteTarget = normalizeGoalNoteTarget(note);

  const openLinkedNote = (evt: MouseEvent) => {
    if (!noteTarget) return;
    evt.preventDefault();
    view.app.workspace.openLinkText(noteTarget, view.file?.path || '', Keymap.isModEvent(evt));
  };

  const titleNode = noteTarget ? (
    <button
      type="button"
      className={c('goal-title-link')}
      title={noteTarget}
      onClick={openLinkedNote}
    >
      <span className={c('goal-title-text')}>{title}</span>
      <Icon name="lucide-external-link" className={c('goal-note-icon')} />
    </button>
  ) : (
    <span className={c('goal-title-text')}>{title}</span>
  );

  const countdownNode = countdown ? (
    <span
      className={classcat([c('goal-countdown'), `is-${countdown.status}`])}
      title={countdown.deadline}
    >
      {countdown.label}
    </span>
  ) : null;

  if (collapsed) {
    return (
      <div className={c('goal-banner-wrap')}>
        <div className={classcat([c('goal-banner'), 'is-collapsed'])}>
          <div className={c('goal-banner-identity')}>
            <Icon name="lucide-target" className={c('goal-icon')} />
            {titleNode}
          </div>
          <div className={c('goal-banner-actions')}>
            {countdownNode}
            <button
              type="button"
              className={`clickable-icon ${c('goal-icon-btn')}`}
              aria-label={t('Edit Big Goal Banner')}
              title={t('Edit Big Goal Banner')}
              onClick={openModal}
            >
              <Icon name="lucide-pencil" />
            </button>
            <button
              type="button"
              className={`clickable-icon ${c('goal-icon-btn')}`}
              aria-label={t('Expand Big Goal banner')}
              title={t('Expand Big Goal banner')}
              onClick={toggleCollapsed}
            >
              <Icon name="lucide-chevron-down" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={c('goal-banner-wrap')}>
      <div className={c('goal-banner')}>
        <div className={c('goal-banner-main')}>
          <div className={c('goal-banner-identity')}>
            <Icon name="lucide-target" className={c('goal-icon')} />
            {titleNode}
          </div>
          <div className={c('goal-banner-actions')}>
            {countdownNode}
            <button
              type="button"
              className={`clickable-icon ${c('goal-icon-btn')}`}
              aria-label={t('Edit Big Goal Banner')}
              title={t('Edit Big Goal Banner')}
              onClick={openModal}
            >
              <Icon name="lucide-pencil" />
            </button>
            <button
              type="button"
              className={`clickable-icon ${c('goal-icon-btn')}`}
              aria-label={t('Collapse Big Goal banner')}
              title={t('Collapse Big Goal banner')}
              onClick={toggleCollapsed}
            >
              <Icon name="lucide-chevron-up" />
            </button>
          </div>
        </div>

        {subtitle ? <div className={c('goal-subtitle')}>{subtitle}</div> : null}

        {progress ? (
          <div
            className={c('goal-progress-track')}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress.percent}
            title={`${progress.percent}% (${progress.elapsedDays}/${progress.totalDays}d)`}
          >
            <div
              className={classcat([c('goal-progress-fill'), { 'is-overdue': progress.isOverdue }])}
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
