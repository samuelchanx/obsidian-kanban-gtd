import type KanbanPlugin from '../main';
import { c } from '../components/helpers';
import { t } from 'src/lang/helpers';
import { WORK_MS, countFor, formatRemaining } from './pomodoro';
import { useGtd } from './store';

export function PomodoroBar({
  plugin,
  always,
}: {
  plugin: KanbanPlugin;
  always?: boolean;
}) {
  const gtd = useGtd(plugin);
  const pom = gtd.pomodoro;
  if (pom.phase === 'idle' && !always) return null;
  const idle = pom.phase === 'idle';
  const n = pom.title ? countFor(pom, pom.title) : 0;
  return (
    <div className={c('pom-bar')} data-phase={pom.phase}>
      <span className={c('pom-remaining')}>
        {idle ? formatRemaining(WORK_MS) : gtd.remainingLabel()}
      </span>
      <span className={c('pom-title')}>
        {idle ? t('Pick a task') : pom.phase === 'break' ? t('Break') : pom.title}
        {n > 0 ? ` 🍅×${n}` : ''}
      </span>
      {!idle && (
        <span className={c('pom-actions')}>
          {pom.paused ? (
            <button type="button" onClick={() => gtd.pomodoroAction('resume')}>
              ▶
            </button>
          ) : (
            <button type="button" onClick={() => gtd.pomodoroAction('pause')}>
              ⏸
            </button>
          )}
          {pom.phase === 'work' ? (
            <button type="button" onClick={() => gtd.pomodoroAction('break')}>
              ☕
            </button>
          ) : (
            <button type="button" onClick={() => gtd.pomodoroAction('work')}>
              ▶ {t('Next pomodoro')}
            </button>
          )}
          <button type="button" onClick={() => gtd.pomodoroAction('stop')}>
            ⏹
          </button>
        </span>
      )}
    </div>
  );
}
