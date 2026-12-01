import { Trash2, ListChecks, PartyPopper } from 'lucide-react';
import { useStore } from '../store.jsx';
import { daysUntil, dayLabel } from '../utils';
import { SubjIcon } from '../icons.jsx';
import { Empty } from '../ui.jsx';
import { toast } from '../toast';
import { sfx } from '../feedback';

export function TaskRow({ t, compact }) {
  const { subjects, tasks, toggleTask, deleteTask, addTask } = useStore();
  const s = subjects.find((x) => x.id === t.subjectId); const n = t.due ? daysUntil(t.due) : null;
  const tick = () => {
    toggleTask(t.id);
    if (!t.done) { sfx('ok'); const rest = tasks.filter((x) => !x.done && x.id !== t.id && x.due && daysUntil(x.due) <= 0).length; if (t.due && n <= 0 && rest === 0) window.dispatchEvent(new Event('mv-confetti')); }
  };
  const del = () => { deleteTask(t.id); toast('Compito eliminato', 'Annulla', () => addTask({ subjectId: t.subjectId, title: t.title, due: t.due })); };
  return (
    <div className={`card task rise ${t.done ? 'done' : ''} ${n != null && n < 0 && !t.done ? 'late' : ''}`}>
      <button className={`tick ${t.done ? 'on' : ''}`} onClick={tick} aria-label={t.done ? 'Segna come da fare' : 'Segna come fatto'}><svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" /></svg></button>
      <div className="grow"><b className="ttitle">{t.title}</b>
        <p className="muted small">{s && <span className="tsub"><SubjIcon s={s} size={12} />{s.name}</span>}{t.due ? `${s ? ' – ' : ''}${dayLabel(n)}` : !s ? 'Senza scadenza' : ''}</p></div>
      {!compact && <button className="icon-btn red" onClick={del} aria-label="Elimina" title="Elimina"><Trash2 size={17} /></button>}
    </div>
  );
}

export default function Tasks({ openTask }) {
  const { tasks } = useStore();
  const open = tasks.filter((t) => !t.done); const done = tasks.filter((t) => t.done).slice(-8).reverse();
  const by = (f) => open.filter(f).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
  const d = (t) => daysUntil(t.due);
  const groups = [['Scaduti', by((t) => t.due && d(t) < 0)], ['Oggi', by((t) => t.due && d(t) === 0)], ['Domani', by((t) => t.due && d(t) === 1)], ['Questa settimana', by((t) => t.due && d(t) >= 2 && d(t) <= 7)], ['Più avanti', by((t) => t.due && d(t) > 7)], ['Senza scadenza', by((t) => !t.due)]];
  if (!tasks.length) return <Empty icon={ListChecks} title="Nessun compito" text="Aggiungi un compito con la scadenza e spuntalo quando l'hai finito." label="Aggiungi un compito" onClick={openTask} />;
  return (
    <div>
      {!open.length && <Empty icon={PartyPopper} title="Tutto fatto!" text="Non hai compiti da fare. Goditi il tempo libero." />}
      {groups.map(([l, list]) => list.length > 0 && <div key={l}><p className="mgroup">{l}</p><div className="list">{list.map((t) => <TaskRow key={t.id} t={t} />)}</div></div>)}
      {done.length > 0 && <div><p className="mgroup">Completati</p><div className="list">{done.map((t) => <TaskRow key={t.id} t={t} />)}</div></div>}
    </div>
  );
}
