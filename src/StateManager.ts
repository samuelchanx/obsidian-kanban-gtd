import update from 'immutability-helper';
import { App, Notice, TFile, moment } from 'obsidian';
import { useEffect, useState } from 'preact/compat';

import { KanbanView } from './KanbanView';
import { KanbanSettings, SettingRetrievers } from './Settings';
import { getDefaultDateFormat, getDefaultTimeFormat } from './components/helpers';
import { Board, BoardTemplate, Item } from './components/types';
import { ListFormat } from './parsers/List';
import { BaseFormat, frontmatterKey, shouldRefreshBoard } from './parsers/common';
import { shouldSkipSinkLane, sinkDoneItems } from './filters/boardFilter';
import { DEFAULT_Q_TAG_COLORS } from './gtd/eisenhower';
import {
  archiveFilePath,
  isArchiveLaneTitle,
  itemMarkdown,
  mergeArchiveFile,
} from './gtd/archiveFile';
import { getTaskStatusDone } from './parsers/helpers/inlineMetadata';
import { t } from './lang/helpers';
import { updateEntity } from './dnd/util/data';
import { defaultDateTrigger, defaultMetadataPosition, defaultTimeTrigger } from './settingHelpers';

function mergeQTagColors(
  tagColors: { tagKey: string; color: string; backgroundColor: string }[]
) {
  const have = new Set(tagColors.map((c) => (c.tagKey || '').toLowerCase()));
  const extra = DEFAULT_Q_TAG_COLORS.filter((c) => !have.has(c.tagKey.toLowerCase()));
  return extra.length ? tagColors.concat(extra) : tagColors;
}

export class StateManager {
  onEmpty: () => void;
  getGlobalSettings: () => KanbanSettings;

  stateReceivers: Array<(state: Board) => void> = [];
  settingsNotifiers: Map<keyof KanbanSettings, Array<() => void>> = new Map();

  viewSet: Set<KanbanView> = new Set();
  compiledSettings: KanbanSettings = {};

  app: App;
  state: Board;
  file: TFile;

  parser: BaseFormat;
  private archiveWriteQueue: Promise<void> = Promise.resolve();

  constructor(
    app: App,
    initialView: KanbanView,
    initialData: string,
    onEmpty: () => void,
    getGlobalSettings: () => KanbanSettings
  ) {
    this.app = app;
    this.file = initialView.file;
    this.onEmpty = onEmpty;
    this.getGlobalSettings = getGlobalSettings;
    this.parser = new ListFormat(this);

    this.registerView(initialView, initialData, true);
  }

  getAView(): KanbanView {
    return this.viewSet.values().next().value;
  }

  hasError(): boolean {
    return !!this.state?.data?.errors?.length;
  }

  async registerView(view: KanbanView, data: string, shouldParseData: boolean) {
    if (!this.viewSet.has(view)) {
      this.viewSet.add(view);
    }

    // This helps delay blocking the UI until the the loading indicator is displayed
    await new Promise((res) => activeWindow.setTimeout(res, 10));

    if (shouldParseData) {
      await this.newBoard(view, data);
    } else {
      await view.prerender(this.state);
    }

    view.populateViewState(this.state.data.settings);
  }

  unregisterView(view: KanbanView) {
    if (this.viewSet.has(view)) {
      this.viewSet.delete(view);

      if (this.viewSet.size === 0) {
        this.onEmpty();
      }
    }
  }

  buildSettingRetrievers(): SettingRetrievers {
    return {
      getGlobalSettings: this.getGlobalSettings,
      getGlobalSetting: this.getGlobalSetting,
      getSetting: this.getSetting,
    };
  }

  async newBoard(view: KanbanView, md: string) {
    try {
      const board = this.getParsedBoard(md);
      await view.prerender(board);
      this.setState(board, false);
    } catch (e) {
      this.setError(e);
    }
  }

  saveToDisk() {
    if (this.state.data.errors.length > 0) {
      return;
    }

    const view = this.getAView();

    if (view) {
      const fileStr = this.parser.boardToMd(this.state);
      view.requestSaveToDisk(fileStr);

      this.viewSet.forEach((view) => {
        view.data = fileStr;
      });
    }
  }

  softRefresh() {
    this.stateReceivers.forEach((receiver) => receiver({ ...this.state }));
  }

  refreshSettings() {
    this.compileSettings();
    this.settingsNotifiers.forEach((notifiers) => {
      notifiers.forEach((fn) => fn());
    });
    this.viewSet.forEach((view) => view.initHeaderButtons());
  }

  forceRefresh() {
    if (this.state) {
      try {
        this.compileSettings();
        this.state = this.parser.reparseBoard();

        this.stateReceivers.forEach((receiver) => receiver(this.state));
        this.settingsNotifiers.forEach((notifiers) => {
          notifiers.forEach((fn) => fn());
        });
        this.viewSet.forEach((view) => view.initHeaderButtons());
      } catch (e) {
        console.error(e);
        this.setError(e);
      }
    }
  }

  setState(state: Board | ((board: Board) => Board), shouldSave: boolean = true) {
    try {
      const oldSettings = this.state?.data.settings;
      const newState = typeof state === 'function' ? state(this.state) : state;
      const newSettings = newState?.data.settings;

      if (oldSettings && newSettings && shouldRefreshBoard(oldSettings, newSettings)) {
        this.state = update(this.state, {
          data: {
            settings: {
              $set: newSettings,
            },
          },
        });
        this.compileSettings();
        this.state = this.parser.reparseBoard();
      } else {
        this.state = newState;
        this.compileSettings();
      }

      this.viewSet.forEach((view) => {
        view.initHeaderButtons();
        view.validatePreviewCache(newState);
      });

      if (shouldSave) {
        this.saveToDisk();
      }

      this.stateReceivers.forEach((receiver) => receiver(this.state));

      if (oldSettings !== newSettings && newSettings) {
        this.settingsNotifiers.forEach((notifiers, key) => {
          if ((!oldSettings && newSettings) || oldSettings[key] !== newSettings[key]) {
            notifiers.forEach((fn) => fn());
          }
        });
      }
    } catch (e) {
      console.error(e);
      this.setError(e);
    }
  }

  useState(): Board {
    const [state, setState] = useState(this.state);

    useEffect(() => {
      this.stateReceivers.push((state) => setState(state));
      setState(this.state);
      return () => {
        this.stateReceivers.remove(setState);
      };
    }, []);

    return state;
  }

  useSetting<K extends keyof KanbanSettings>(key: K): KanbanSettings[K] {
    const [state, setState] = useState<KanbanSettings[K]>(this.getSetting(key));

    useEffect(() => {
      const receiver = () => setState(this.getSetting(key));

      if (this.settingsNotifiers.has(key)) {
        this.settingsNotifiers.get(key).push(receiver);
      } else {
        this.settingsNotifiers.set(key, [receiver]);
      }

      return () => {
        this.settingsNotifiers.get(key).remove(receiver);
      };
    }, []);

    return state;
  }

  compileSettings(suppliedSettings?: KanbanSettings) {
    const globalKeys = this.getGlobalSetting('metadata-keys') || [];
    const localKeys = this.getSettingRaw('metadata-keys', suppliedSettings) || [];
    const metadataKeys = Array.from(new Set([...globalKeys, ...localKeys]));

    const dateFormat =
      this.getSettingRaw('date-format', suppliedSettings) || getDefaultDateFormat(this.app);
    const dateDisplayFormat =
      this.getSettingRaw('date-display-format', suppliedSettings) || dateFormat;

    const timeFormat =
      this.getSettingRaw('time-format', suppliedSettings) || getDefaultTimeFormat(this.app);

    const archiveDateFormat =
      this.getSettingRaw('archive-date-format', suppliedSettings) || `${dateFormat} ${timeFormat}`;

    this.compiledSettings = {
      [frontmatterKey]: this.getSettingRaw(frontmatterKey, suppliedSettings) || 'board',
      'date-format': dateFormat,
      'date-display-format': dateDisplayFormat,
      'date-time-display-format': dateDisplayFormat + ' ' + timeFormat,
      'date-trigger': this.getSettingRaw('date-trigger', suppliedSettings) || defaultDateTrigger,
      'inline-metadata-position':
        this.getSettingRaw('inline-metadata-position', suppliedSettings) || defaultMetadataPosition,
      'time-format': timeFormat,
      'time-trigger': this.getSettingRaw('time-trigger', suppliedSettings) || defaultTimeTrigger,
      'link-date-to-daily-note': this.getSettingRaw('link-date-to-daily-note', suppliedSettings),
      'move-dates': this.getSettingRaw('move-dates', suppliedSettings),
      'move-tags': this.getSettingRaw('move-tags', suppliedSettings),
      'move-task-metadata': this.getSettingRaw('move-task-metadata', suppliedSettings),
      'metadata-keys': metadataKeys,
      'archive-date-separator': this.getSettingRaw('archive-date-separator') || '',
      'archive-date-format': archiveDateFormat,
      'show-add-list': this.getSettingRaw('show-add-list', suppliedSettings) ?? true,
      'show-archive-all': this.getSettingRaw('show-archive-all', suppliedSettings) ?? true,
      'show-view-as-markdown':
        this.getSettingRaw('show-view-as-markdown', suppliedSettings) ?? true,
      'show-board-settings': this.getSettingRaw('show-board-settings', suppliedSettings) ?? true,
      'show-search': this.getSettingRaw('show-search', suppliedSettings) ?? true,
      'show-sink-done': this.getSettingRaw('show-sink-done', suppliedSettings) ?? true,
      'filter-pinned-tags': this.getSettingRaw('filter-pinned-tags', suppliedSettings) ?? '',
      'filter-show-quadrants':
        this.getSettingRaw('filter-show-quadrants', suppliedSettings) ?? true,
      'drag-handle-only': this.getSettingRaw('drag-handle-only', suppliedSettings) ?? false,
      'gtd-show-matrix': this.getSettingRaw('gtd-show-matrix', suppliedSettings) ?? true,
      'gtd-theme': this.getSettingRaw('gtd-theme', suppliedSettings) ?? 'obsidian',
      'gtd-proposals-file':
        this.getSettingRaw('gtd-proposals-file', suppliedSettings) ??
        '0 - Bullets/_agent-inbox/gtd-proposals.md',
      'archive-file': this.getSettingRaw('archive-file', suppliedSettings) ?? '',
      'gtd-goal-enabled': this.getGlobalSetting('gtd-goal-enabled') ?? true,
      'gtd-goal-title': this.getGlobalSetting('gtd-goal-title') ?? '',
      'gtd-goal-subtitle': this.getGlobalSetting('gtd-goal-subtitle') ?? '',
      'gtd-goal-start': this.getGlobalSetting('gtd-goal-start') ?? '',
      'gtd-goal-deadline': this.getGlobalSetting('gtd-goal-deadline') ?? '',
      'gtd-goal-note': this.getGlobalSetting('gtd-goal-note') ?? '',
      'gtd-goal-collapsed': this.getGlobalSetting('gtd-goal-collapsed') ?? false,
      'show-set-view': this.getSettingRaw('show-set-view', suppliedSettings) ?? true,
      'tag-colors': mergeQTagColors(this.getSettingRaw('tag-colors', suppliedSettings) ?? []),
      'tag-sort': this.getSettingRaw('tag-sort', suppliedSettings) ?? [],
      'date-colors': this.getSettingRaw('date-colors', suppliedSettings) ?? [],
      'tag-action': this.getSettingRaw('tag-action', suppliedSettings) ?? 'obsidian',
    };
  }

  getSetting = <K extends keyof KanbanSettings>(
    key: K,
    suppliedLocalSettings?: KanbanSettings
  ): KanbanSettings[K] => {
    if (suppliedLocalSettings?.[key] !== undefined) {
      return suppliedLocalSettings[key];
    }

    if (this.compiledSettings?.[key] !== undefined) {
      return this.compiledSettings[key];
    }

    return this.getSettingRaw(key);
  };

  getSettingRaw = <K extends keyof KanbanSettings>(
    key: K,
    suppliedLocalSettings?: KanbanSettings
  ): KanbanSettings[K] => {
    if (suppliedLocalSettings?.[key] !== undefined) {
      return suppliedLocalSettings[key];
    }

    if (this.state?.data?.settings?.[key] !== undefined) {
      return this.state.data.settings[key];
    }

    return this.getGlobalSetting(key);
  };

  getGlobalSetting = <K extends keyof KanbanSettings>(key: K): KanbanSettings[K] => {
    const globalSettings = this.getGlobalSettings();

    if (globalSettings?.[key] !== undefined) {
      return globalSettings[key];
    }

    return null;
  };

  getParsedBoard(data: string) {
    const trimmedContent = data.trim();

    let board: Board = {
      ...BoardTemplate,
      id: this.file.path,
      children: [],
      data: {
        archive: [],
        settings: { [frontmatterKey]: 'board' },
        frontmatter: {},
        isSearching: false,
        errors: [],
      },
    };

    try {
      if (trimmedContent) {
        board = this.parser.mdToBoard(trimmedContent);
      }
    } catch (e) {
      console.error(e);

      board = update(board, {
        data: {
          errors: {
            $push: [{ description: e.toString(), stack: e.stack }],
          },
        },
      });
    }

    return board;
  }

  setError(e: Error) {
    this.setState(
      update(this.state, {
        data: {
          errors: {
            $push: [{ description: e.toString(), stack: e.stack }],
          },
        },
      }),
      false
    );
  }

  onFileMetadataChange() {
    this.reparseBoardFromMd();
  }

  async reparseBoardFromMd() {
    try {
      this.setState(this.getParsedBoard(this.getAView().data), false);
    } catch (e) {
      console.error(e);
      this.setError(e);
    }
  }

  getArchiveFilePath(): string {
    return archiveFilePath(this.getSetting('archive-file'));
  }

  private async ensureArchiveFile(path: string): Promise<TFile> {
    const existing = this.app.vault.getAbstractFileByPath(path);
    if (existing instanceof TFile) return existing;
    if (existing) throw new Error(`Archive path is a folder: ${path}`);
    const parts = path.split('/');
    let acc = '';
    for (let i = 0; i < parts.length - 1; i++) {
      acc = acc ? `${acc}/${parts[i]}` : parts[i];
      if (!this.app.vault.getAbstractFileByPath(acc)) {
        await this.app.vault.createFolder(acc);
      }
    }
    return this.app.vault.create(path, '');
  }

  async exportItemsToArchiveFile(items: Item[]): Promise<void> {
    const path = this.getArchiveFilePath();
    if (!path) throw new Error(t('Set an archive file in board settings first'));
    if (path === this.file.path) throw new Error(t('Could not write archive file'));
    if (!items.length) return;
    const useTab = !!(this.app.vault as any).getConfig?.('useTab');
    const cards = items.map((item) =>
      itemMarkdown(
        item.data.titleRaw,
        item.data.checkChar ?? (item.data.checked ? 'x' : ' '),
        useTab
      )
    );
    const run = async () => {
      const file = await this.ensureArchiveFile(path);
      const existing = await this.app.vault.read(file);
      const next = mergeArchiveFile(existing, cards);
      if (next !== existing) await this.app.vault.modify(file, next);
    };
    this.archiveWriteQueue = this.archiveWriteQueue.then(run, run);
    await this.archiveWriteQueue;
  }

  async flushArchiveToFile(): Promise<number> {
    const path = this.getArchiveFilePath();
    if (!path) {
      new Notice(t('Set an archive file in board settings first'));
      return 0;
    }
    const board = this.state;
    const laneItems: Item[] = [];
    board.children.forEach((lane) => {
      if (isArchiveLaneTitle(lane.data.title)) laneItems.push(...lane.children);
    });
    const hidden = board.data.archive || [];
    const all = laneItems.concat(hidden);
    if (!all.length) {
      new Notice(t('Nothing to move to the archive file'));
      return 0;
    }
    try {
      await this.exportItemsToArchiveFile(all);
      this.setState((current) => {
        let next = current;
        for (let i = 0; i < next.children.length; i++) {
          if (isArchiveLaneTitle(next.children[i].data.title)) {
            next = updateEntity(next, [i], { children: { $set: [] } });
          }
        }
        return update(next, { data: { archive: { $set: [] } } });
      });
      new Notice(t('Moved %1 cards to the archive file').replace('%1', String(all.length)));
      return all.length;
    } catch (e) {
      new Notice(`${t('Could not write archive file')}: ${e}`);
      this.setError(e);
      return 0;
    }
  }

  async archiveCompletedCards() {
    const board = this.state;

    const archived: Item[] = [];
    const shouldAppendArchiveDate = !!this.getSetting('archive-with-date');
    const archiveDateSeparator = this.getSetting('archive-date-separator');
    const archiveDateFormat = this.getSetting('archive-date-format');
    const archiveDateAfterTitle = this.getSetting('append-archive-date');

    const appendArchiveDate = (item: Item) => {
      const newTitle = [moment().format(archiveDateFormat)];

      if (archiveDateSeparator) newTitle.push(archiveDateSeparator);

      newTitle.push(item.data.titleRaw);

      if (archiveDateAfterTitle) newTitle.reverse();

      const titleRaw = newTitle.join(' ');

      return this.parser.updateItemContent(item, titleRaw);
    };

    const lanes = board.children.map((lane) => {
      return update(lane, {
        children: {
          $set: lane.children.filter((item) => {
            const isComplete = item.data.checked && item.data.checkChar === getTaskStatusDone();
            if (lane.data.shouldMarkItemsComplete || isComplete) {
              archived.push(item);
            }

            return !isComplete && !lane.data.shouldMarkItemsComplete;
          }),
        },
      });
    });

    const prepared = shouldAppendArchiveDate
      ? archived.map((item) => appendArchiveDate(item))
      : archived;
    const dest = this.getArchiveFilePath();

    try {
      if (dest && prepared.length) {
        await this.exportItemsToArchiveFile(prepared);
        this.setState(
          update(board, {
            children: {
              $set: lanes,
            },
          })
        );
        return;
      }
      this.setState(
        update(board, {
          children: {
            $set: lanes,
          },
          data: {
            archive: {
              $push: prepared,
            },
          },
        })
      );
    } catch (e) {
      this.setError(e);
      new Notice(`${t('Could not write archive file')}: ${e}`);
    }
  }

  sinkCompletedCards() {
    const board = this.state;
    const nextLanes = board.children.map((lane) => {
      if (shouldSkipSinkLane(lane.data.title, lane.data.shouldMarkItemsComplete)) {
        return lane;
      }
      const sunk = sinkDoneItems(lane.children.map((item) => ({ item, checked: item.data.checked })));
      const children = sunk.map((row) => row.item);
      const changed = children.some((item, i) => item !== lane.children[i]);
      if (!changed) return lane;
      return update(lane, { children: { $set: children } });
    });

    try {
      this.setState(
        update(board, {
          children: {
            $set: nextLanes,
          },
        })
      );
    } catch (e) {
      this.setError(e);
    }
  }

  getNewItem(content: string, checkChar: string, forceEdit?: boolean) {
    return this.parser.newItem(content, checkChar, forceEdit);
  }

  updateItemContent(item: Item, content: string) {
    return this.parser.updateItemContent(item, content);
  }
}
