import { useMemo } from 'preact/compat';
import { RefObject } from 'preact';
import { StateManager } from 'src/StateManager';
import { t } from 'src/lang/helpers';

import {
  BoardFilterState,
  QUADS,
  collectBoardTags,
  defaultFilterState,
  filterIsActive,
  parsePinnedTags,
} from '../filters/boardFilter';
import { c } from './helpers';
import { Board } from './types';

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
  const patch = (p: Partial<BoardFilterState>) => onChange({ ...state, ...p });
  const toggleTag = (tag: string) => {
    const tagsNext = state.tags.includes(tag)
      ? state.tags.filter((x) => x !== tag)
      : [...state.tags, tag];
    patch({ tags: tagsNext });
  };

  return (
    <div className={c('filter-bar')}>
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
        <span className={c('filter-stats')}>
          {active ? t('Filtered cards').replace('%1', String(shown)).replace('%2', String(total)) : `${total}`}
        </span>
        <button type="button" className={c('filter-clear')} onClick={() => onChange(defaultFilterState())}>
          {t('Clear filter')}
        </button>
      </div>
      <div className={c('filter-chips')}>
        {showQuads &&
          QUADS.map((q) => (
            <button
              type="button"
              key={q}
              className={c('filter-chip') + (state.quadrant === q ? ' is-active' : '')}
              onClick={() => patch({ quadrant: state.quadrant === q ? '' : q })}
            >
              {q}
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
      </div>
    </div>
  );
}
