import { useMemo, useState } from 'preact/compat';
import { RefObject } from 'preact';
import { Platform } from 'obsidian';
import { StateManager } from 'src/StateManager';
import { t } from 'src/lang/helpers';

import {
  BoardFilterState,
  QUADS,
  chipFilterCount,
  collectBoardTags,
  defaultFilterState,
  filterIsActive,
  parsePinnedTags,
} from '../filters/boardFilter';
import { quadLabel } from '../gtd/eisenhower';
import { c } from './helpers';
import { Board } from './types';
import { BOARD_THEMES, BOARD_THEME_LABELS, parseBoardTheme } from '../gtd/themes';
import { ProposalsBell } from '../gtd/ProposalsPanel';
import { useGtd } from '../gtd/store';

export function FilterBar({
  board,
  stateManager,
  state,
  onChange,
  inputRef,
  shown,
  total,
}: {
  board: Board;
  stateManager: StateManager;
  state: BoardFilterState;
  onChange: (next: BoardFilterState) => void;
  inputRef: RefObject<HTMLInputElement>;
  shown: number;
  total: number;
}) {
  const showQuads = stateManager.useSetting('filter-show-quadrants') !== false;
  const pinned = parsePinnedTags(stateManager.useSetting('filter-pinned-tags'));
  const tags = useMemo(() => {
    const lists = board.children.map((lane) => {
      const tags: string[] = [];
      for (const item of lane.children) {
        const itemTags = item.data.metadata.tags;
        if (itemTags) tags.push(...itemTags);
      }
      return tags;
    });
    return collectBoardTags(lists, pinned).slice(0, 16);
  }, [board, pinned.join('|')]);

  const active = filterIsActive(state);
  const chipCount = chipFilterCount(state);
  const isMobile = Platform.isMobile;
  const [filtersOpen, setFiltersOpen] = useState(!isMobile);
  const showChips = !isMobile || filtersOpen;
  const patch = (p: Partial<BoardFilterState>) => onChange({ ...state, ...p });
  const plugin = stateManager.getAView().plugin;
  const gtd = useGtd(plugin);
  const theme = parseBoardTheme(gtd.theme);
  const toggleTag = (tag: string) => {
    const tagsNext = state.tags.includes(tag)
      ? state.tags.filter((x) => x !== tag)
      : [...state.tags, tag];
    patch({ tags: tagsNext });
  };

  const themePicker = (
    <label className={c('theme-picker')}>
      <span className={c('theme-picker-label')}>{t('Theme')}</span>
      <select
        aria-label={t('Theme')}
        value={theme}
        onChange={(e) => gtd.setTheme(parseBoardTheme((e.target as HTMLSelectElement).value))}
      >
        {BOARD_THEMES.map((id) => (
          <option key={id} value={id}>
            {BOARD_THEME_LABELS[id]}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className={c('filter-bar') + (filtersOpen ? ' is-open' : '')}>
      <div className={c('filter-row')}>
        <input
          ref={inputRef}
          type="search"
          value={state.q}
          className={c('filter-input')}
          placeholder={t('Search...')}
          onChange={(e) => patch({ q: (e.target as HTMLInputElement).value })}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              onChange(defaultFilterState());
              (e.target as HTMLInputElement).blur();
            }
          }}
        />
        <button
          type="button"
          className={c('filter-today') + (gtd.focus === 'today' ? ' is-active' : '')}
          aria-pressed={gtd.focus === 'today'}
          onClick={() => gtd.setFocus(gtd.focus === 'today' ? '' : 'today')}
        >
          {t('Today')}
        </button>
        <span className={c('filter-stats')}>
          {active
            ? isMobile
              ? `${shown}/${total}`
              : t('Filtered cards').replace('%1', String(shown)).replace('%2', String(total))
            : `${total}`}
        </span>
        {isMobile && (
          <button
            type="button"
            className={
              c('filter-toggle') +
              (filtersOpen ? ' is-open' : '') +
              (chipCount ? ' has-filters' : '')
            }
            aria-expanded={filtersOpen}
            aria-controls="kanban-gtd-filter-chips"
            onClick={() => setFiltersOpen((v) => !v)}
          >
            {t('Filters')}
            {chipCount > 0 ? <span className={c('filter-toggle-count')}>{chipCount}</span> : null}
          </button>
        )}
        {(!isMobile || active) && (
          <button type="button" className={c('filter-clear')} onClick={() => onChange(defaultFilterState())}>
            {t('Clear filter')}
          </button>
        )}
        <ProposalsBell plugin={plugin} />
        {!isMobile && themePicker}
      </div>
      {showChips && (
        <div className={c('filter-chips')} id="kanban-gtd-filter-chips">
          {showQuads &&
            QUADS.map((q) => (
              <button
                type="button"
                key={q}
                data-q={q}
                title={quadLabel(q, 'full')}
                className={c('filter-chip') + (state.quadrant === q ? ' is-active' : '')}
                onClick={() => patch({ quadrant: state.quadrant === q ? '' : q })}
              >
                {quadLabel(q)}
              </button>
            ))}
          {tags.map((tag) => (
            <button
              type="button"
              key={tag}
              className={c('filter-chip') + (state.tags.includes(tag) ? ' is-active' : '')}
              onClick={() => toggleTag(tag)}
            >
              #{tag}
            </button>
          ))}
          <button
            type="button"
            className={c('filter-chip') + (state.hideDone ? ' is-active' : '')}
            onClick={() => patch({ hideDone: !state.hideDone })}
          >
            {t('Hide completed')}
          </button>
          {isMobile && themePicker}
        </div>
      )}
    </div>
  );
}
