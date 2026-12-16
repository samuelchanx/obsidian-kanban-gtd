import { Notice } from 'obsidian';
import { useContext, useState } from 'preact/compat';
import type KanbanPlugin from '../main';
import { KanbanContext } from '../components/context';
import { c } from '../components/helpers';
import { t } from 'src/lang/helpers';
import {
  ADDABLE_DESTS,
  cardMarkdown,
  findDestLaneIndex,
  GtdProposal,
  laneInsertPath,
  ProposalDest,
} from './proposals';
import { useGtd } from './store';

const DEST_LABEL: Record<string, string> = {
  inbox: 'Inbox',
  next: 'Next',
  doing: 'Doing',
  focus: 'Focus',
  backlog: 'Backlog',
  waiting: 'Waiting',
  someday: 'Someday',
};

export function ProposalsBell({ plugin }: { plugin: KanbanPlugin }) {
  const gtd = useGtd(plugin);
  const [open, setOpen] = useState(false);
  const count = gtd.proposals.length;
  if (!count && !open) return null;

  return (
    <span className={c('prop-wrap')}>
      <button
        type="button"
        className={c('prop-bell')}
        aria-label={t('Agent proposals')}
        onClick={() => setOpen((v) => !v)}
      >
        🤖
        {count ? <span className={c('prop-badge')}>{count > 99 ? '99+' : count}</span> : null}
      </button>
      {open ? <ProposalsSheet plugin={plugin} onClose={() => setOpen(false)} /> : null}
    </span>
  );
}

function ProposalsSheet({ plugin, onClose }: { plugin: KanbanPlugin; onClose: () => void }) {
  const gtd = useGtd(plugin);
  return (
    <div className={c('prop-sheet')}>
      <div className={c('prop-sheet-head')}>
        <strong>
          {t('Agent proposals')} ({gtd.proposals.length})
        </strong>
        <button type="button" onClick={onClose} aria-label={t('Close')}>
          ✕
        </button>
      </div>
      <div className={c('prop-sheet-body')}>
        {gtd.proposals.map((p) => (
          <ProposalItem key={p.id} proposal={p} plugin={plugin} />
        ))}
        {gtd.proposals.length === 0 ? <p>{t('No pending proposals')}</p> : null}
      </div>
    </div>
  );
}

function ProposalItem({ proposal: p, plugin }: { proposal: GtdProposal; plugin: KanbanPlugin }) {
  const gtd = useGtd(plugin);
  const { stateManager, boardModifiers } = useContext(KanbanContext);
  const [dest, setDest] = useState<ProposalDest>(p.suggestedCol);

  const resolve = async (action: 'adopt' | 'reject' | 'done') => {
    try {
      const { live, dest: used } = await gtd.resolveProposal(p, action, dest);
      if (action === 'adopt' && live.ask === 'add') {
        const lanes = stateManager.state?.children || [];
        const laneIndex = findDestLaneIndex(
          lanes.map((l) => l.data.title),
          used
        );
        if (laneIndex < 0) {
          new Notice(t('Could not find list for proposal'));
          return;
        }
        const cards = live.cards.length ? live.cards : [{ title: live.title }];
        const items = cards.map((card) => stateManager.getNewItem(cardMarkdown(card), ' '));
        boardModifiers.prependItems(laneInsertPath(laneIndex), items);
      } else if (action === 'adopt' && live.ask === 'edit') {
        const needle = (live.needle || live.title).toLowerCase();
        const lanes = stateManager.state?.children || [];
        let found = false;
        for (let i = 0; i < lanes.length; i++) {
          const kids = lanes[i].children;
          for (let j = 0; j < kids.length; j++) {
            const item = kids[j];
            const hay = (item.data.titleSearch || item.data.title || '').toLowerCase();
            if (hay.indexOf(needle) === -1) continue;
            const date = new Date();
            const stamp = `${date.getFullYear()}-${`${date.getMonth() + 1}`.padStart(2, '0')}-${`${date.getDate()}`.padStart(2, '0')}`;
            const next = `${item.data.titleRaw.replace(/\s*$/, '')}\n- ${stamp} ${live.applyText || live.proposal}`;
            boardModifiers.updateItem([i, j], stateManager.updateItemContent(item, next));
            found = true;
            break;
          }
          if (found) break;
        }
        if (!found) new Notice(t('Could not find card for proposal'));
      }
      new Notice(
        action === 'adopt'
          ? t('Proposal adopted')
          : action === 'reject'
            ? t('Proposal rejected')
            : t('Proposal marked done')
      );
    } catch (e) {
      new Notice(String(e));
    }
  };

  return (
    <div className={c('prop-item')}>
      <div className={c('prop-item-head')}>
        <span>{p.ask === 'add' ? '➕' : p.ask === 'edit' ? '📝' : p.ask}</span>
        <span className={c('prop-meta')}>
          {p.date} · {p.agent}
        </span>
      </div>
      <div className={c('prop-title')}>{p.title}</div>
      {p.cards.map((card, i) => (
        <div key={i} className={c('prop-card-line')}>
          {card.title}
        </div>
      ))}
      {p.applyText ? <div className={c('prop-card-line')}>{p.applyText}</div> : null}
      {p.why ? <div className={c('prop-why')}>💡 {p.why}</div> : null}
      <div className={c('prop-actions')}>
        {p.ask === 'add' ? (
          <select
            value={dest}
            onChange={(e) => setDest((e.target as HTMLSelectElement).value as ProposalDest)}
          >
            {ADDABLE_DESTS.map((d) => (
              <option key={d} value={d}>
                {DEST_LABEL[d]}
              </option>
            ))}
          </select>
        ) : null}
        {(p.ask === 'add' || p.ask === 'edit') && (
          <button type="button" onClick={() => resolve('adopt')}>
            ✓ {t('Adopt')}
          </button>
        )}
        <button type="button" onClick={() => resolve('done')}>
          {t('Handled manually')}
        </button>
        <button type="button" onClick={() => resolve('reject')}>
          ✕ {t('Reject')}
        </button>
      </div>
    </div>
  );
}
