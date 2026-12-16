import { useMemo } from 'preact/compat';
import { t } from 'src/lang/helpers';
import { Board, Item } from '../components/types';
import { c } from '../components/helpers';
import { buildEisenhower, QUAD_LABELS, Quadrant } from './eisenhower';

export function EisenhowerLane({ board }: { board: Board }) {
  const rows = useMemo(() => {
    return buildEisenhower(
      board.children.map((lane) => ({
        title: lane.data.title,
        items: lane.children.map((item) => ({
          item,
          checked: !!item.data.checked,
          tags: item.data.metadata.tags,
        })),
      }))
    );
  }, [board]);

  const grouped: Record<Quadrant, Item[]> = { Q1: [], Q2: [], Q3: [], Q4: [] };
  for (let i = 0; i < rows.length; i++) grouped[rows[i].quadrant].push(rows[i].item);

  return (
    <div className={c('lane') + ' ' + c('matrix-lane')}>
      <div className={c('lane-header-wrapper')}>
        <div className={c('lane-header')}>
          <span className={c('lane-title')}>
            <strong>{t('Matrix')}</strong>
          </span>
          <span className={c('lane-header-count')}>{rows.length}</span>
        </div>
      </div>
      <div className={c('lane-items')}>
        {(['Q1', 'Q2', 'Q3', 'Q4'] as Quadrant[]).map((q) =>
          grouped[q].length ? (
            <div key={q} className={c('matrix-group')} data-q={q}>
              <div className={c('matrix-group-title')} title={QUAD_LABELS[q].full}>
                {QUAD_LABELS[q].short}
              </div>
              {grouped[q].map((item) => (
                <div key={item.id} className={c('matrix-card')}>
                  {item.data.title}
                </div>
              ))}
            </div>
          ) : null
        )}
        {rows.length === 0 ? <div className={c('lane-empty')}>{t('Empty')}</div> : null}
      </div>
    </div>
  );
}
