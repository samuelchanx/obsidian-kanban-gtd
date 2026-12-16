import { useCallback, useContext, useState } from 'preact/compat';
import { Path } from 'src/dnd/types';
import { t } from 'src/lang/helpers';
import { ItemCheckbox } from '../components/Item/ItemCheckbox';
import { ItemForm } from '../components/Item/ItemForm';
import { useItemMenu } from '../components/Item/ItemMenu';
import { KanbanContext, SearchContext } from '../components/context';
import { c } from '../components/helpers';
import { Board, EditState, EditingState, Item } from '../components/types';
import { countFor, countTotal, pomodoroTitle } from './pomodoro';
import { findTodayLaneIndex, todayFaceTitle } from './today';
import { useGtd } from './store';

function TodayRow({ item, path }: { item: Item; path: Path }) {
  const { stateManager, boardModifiers, view, pomodoro } = useContext(KanbanContext);
  const gtd = useGtd(view.plugin);
  const [, setEditState] = useState<EditState>(EditingState.cancel);
  const showItemMenu = useItemMenu({
    boardModifiers,
    item,
    setEditState,
    stateManager,
    path,
  });
  const key = pomodoroTitle(item.data.titleRaw || item.data.title);
  const n = pomodoro ? countFor(pomodoro, key) : 0;
  const total = pomodoro ? countTotal(pomodoro, key) : 0;
  const active = !!(pomodoro && pomodoro.phase !== 'idle' && pomodoro.title === key);
  const onTomato = useCallback(() => {
    if (active) {
      gtd.pomodoroAction(pomodoro.paused ? 'resume' : 'pause');
    } else {
      gtd.startFocus(key);
    }
  }, [active, gtd, key, pomodoro]);

  return (
    <div
      className={
        c('today-row') +
        (active ? ' is-active' : '') +
        (item.data.checked ? ' is-checked' : '')
      }
      onContextMenu={showItemMenu}
    >
      <ItemCheckbox
        boardModifiers={boardModifiers}
        item={item}
        path={path}
        shouldMarkItemsComplete={false}
        stateManager={stateManager}
      />
      <span className={c('today-title')}>
        {todayFaceTitle(item.data.titleRaw || item.data.title)}
      </span>
      <span className={c('today-pom')} title={total > n ? `${n} today · ${total} all` : `${n} today`}>
        🍅×{n}
      </span>
      <button
        type="button"
        className={c('today-start')}
        aria-label={t('Start pomodoro')}
        onClick={onTomato}
      >
        {active ? (pomodoro.paused ? '▶' : '⏸') : '🍅'}
      </button>
    </div>
  );
}

export function TodayView({ board }: { board: Board }) {
  const { boardModifiers } = useContext(KanbanContext);
  const search = useContext(SearchContext);
  const [editState, setEditState] = useState<EditState>(EditingState.cancel);
  const laneIndex = findTodayLaneIndex(board.children.map((lane) => lane.data.title));
  const lane = laneIndex >= 0 ? board.children[laneIndex] : null;

  const addItems = useCallback(
    (items: Item[]) => {
      if (laneIndex < 0) return;
      const dest = Math.max(0, (lane?.children.length || 1) - 1);
      boardModifiers.appendItems([laneIndex, dest], items);
    },
    [boardModifiers, lane, laneIndex]
  );

  if (!lane) {
    return <div className={c('today-empty')}>{t('No Today list')}</div>;
  }

  const open = lane.children.filter((item) => !item.data.checked).length;

  return (
    <div className={c('today')}>
      <div className={c('today-head')}>
        <span className={c('today-head-title')}>{t('Today')}</span>
        <span className={c('today-head-count')}>{open}</span>
      </div>
      <div className={c('today-list')}>
        {lane.children.map((item, i) =>
          search?.active && !search.items.has(item) ? null : (
            <TodayRow key={item.id} item={item} path={[laneIndex, i]} />
          )
        )}
      </div>
      <div className={c('today-add')}>
        <ItemForm addItems={addItems} editState={editState} setEditState={setEditState} />
      </div>
    </div>
  );
}
