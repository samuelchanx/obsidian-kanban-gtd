import { App, Modal, Notice, Setting, TextComponent } from 'obsidian';

import { isValidIsoDate, parseIsoDateUtcMs, readGoalBannerData } from '../goal/goalBanner';
import { t } from '../lang/helpers';
import type KanbanPlugin from '../main';
import { c } from './helpers';

export class GoalBannerModal extends Modal {
  private plugin: KanbanPlugin;

  constructor(app: App, plugin: KanbanPlugin) {
    super(app);
    this.plugin = plugin;
  }

  onOpen() {
    const { contentEl, modalEl } = this;
    const initial = readGoalBannerData(this.plugin.settings);

    let enabled = initial.enabled;
    let title = initial.title;
    let subtitle = initial.subtitle;
    let start = initial.start;
    let deadline = initial.deadline;
    let note = initial.note;

    modalEl.addClass(c('goal-modal'));
    this.titleEl.setText(t('Edit Big Goal Banner'));
    contentEl.empty();

    const submit = async () => {
      const nextStart = start.trim();
      const nextDeadline = deadline.trim();

      if (nextStart && !isValidIsoDate(nextStart)) {
        new Notice(t('Please enter a valid YYYY-MM-DD date.'));
        return;
      }

      if (nextDeadline && !isValidIsoDate(nextDeadline)) {
        new Notice(t('Please enter a valid YYYY-MM-DD date.'));
        return;
      }

      if (nextStart && nextDeadline) {
        const startMs = parseIsoDateUtcMs(nextStart);
        const deadlineMs = parseIsoDateUtcMs(nextDeadline);
        if (startMs !== null && deadlineMs !== null && startMs > deadlineMs) {
          new Notice(t('Start date cannot be after deadline.'));
          return;
        }
      }

      await this.plugin.updateGoalSettings({
        'gtd-goal-enabled': enabled,
        'gtd-goal-title': title.trim(),
        'gtd-goal-subtitle': subtitle.trim(),
        'gtd-goal-start': nextStart,
        'gtd-goal-deadline': nextDeadline,
        'gtd-goal-note': note.trim(),
      });

      this.close();
    };

    const handleEnterSubmit = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        void submit();
      }
    };

    new Setting(contentEl)
      .setName(t('Show Big Goal banner'))
      .setDesc(t('Display the Big Goal banner at the top of Kanban boards.'))
      .addToggle((toggle) => {
        toggle.setValue(enabled);
        toggle.onChange((val) => {
          enabled = val;
        });
      });

    let titleInput: TextComponent | null = null;
    new Setting(contentEl)
      .setName(t('Goal title'))
      .setDesc(t('Main objective or North Star goal.'))
      .addText((text) => {
        titleInput = text;
        text.setPlaceholder('Ship v1.0 & hit 1,000 active users');
        text.setValue(title);
        text.inputEl.addClass(c('goal-modal-input'));
        text.inputEl.addEventListener('keydown', handleEnterSubmit);
        text.onChange((val) => {
          title = val;
        });
      });

    new Setting(contentEl)
      .setName(t('Goal subtitle'))
      .setDesc(t('Optional key metrics or checkpoint criteria.'))
      .addTextArea((area) => {
        area.setPlaceholder('Weekly retention > 40% · 0 P0 bugs');
        area.setValue(subtitle);
        area.inputEl.rows = 2;
        area.inputEl.addClass(c('goal-modal-textarea'));
        area.onChange((val) => {
          subtitle = val;
        });
      });

    new Setting(contentEl)
      .setName(t('Start date'))
      .setDesc(t('Optional YYYY-MM-DD start date for the time-window progress bar.'))
      .then((setting) => {
        let dateInput: TextComponent;
        setting
          .addText((text) => {
            dateInput = text;
            text.inputEl.type = 'date';
            text.setValue(start);
            text.onChange((val) => {
              start = val;
            });
          })
          .addExtraButton((btn) => {
            btn
              .setIcon('lucide-x')
              .setTooltip(t('Dismiss'))
              .onClick(() => {
                start = '';
                dateInput.setValue('');
              });
          });
      });

    new Setting(contentEl)
      .setName(t('Deadline'))
      .setDesc(t('Optional YYYY-MM-DD target date for the countdown badge.'))
      .then((setting) => {
        let dateInput: TextComponent;
        setting
          .addText((text) => {
            dateInput = text;
            text.inputEl.type = 'date';
            text.setValue(deadline);
            text.onChange((val) => {
              deadline = val;
            });
          })
          .addExtraButton((btn) => {
            btn
              .setIcon('lucide-x')
              .setTooltip(t('Dismiss'))
              .onClick(() => {
                deadline = '';
                dateInput.setValue('');
              });
          });
      });

    new Setting(contentEl)
      .setName(t('Linked note'))
      .setDesc(t('Optional note name or [[wikilink]] opened when clicking the goal title.'))
      .addText((text) => {
        text.setPlaceholder('[[North Star]]');
        text.setValue(note);
        text.inputEl.addClass(c('goal-modal-input'));
        text.inputEl.addEventListener('keydown', handleEnterSubmit);
        text.onChange((val) => {
          note = val;
        });
      });

    const footer = contentEl.createDiv({ cls: c('goal-modal-footer') });
    new Setting(footer)
      .addButton((btn) => {
        btn.setButtonText(t('Cancel')).onClick(() => {
          this.close();
        });
      })
      .addButton((btn) => {
        btn
          .setButtonText(t('Save'))
          .setCta()
          .onClick(() => {
            void submit();
          });
      });

    if (titleInput) {
      titleInput.inputEl.focus();
    }
  }

  onClose() {
    this.contentEl.empty();
  }
}
