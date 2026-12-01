import { Trash2, CalendarPlus } from 'lucide-react';
import { useStore } from '../store.jsx';
import { fdate, daysUntil, dayLabel, byDate } from '../utils';
import { SubjIcon } from '../icons.jsx';
import { Empty } from '../ui.jsx';
import { toast } from '../toast';
import Tasks from './Tasks.jsx';

export function EventRow({ e, compact, onRegister, onDelete }) {
  const { subjects } = useStore(); const s = subjects.find((x) => x.id === e.subjectId); if (!s) return null;
  const n = daysUntil(e.date);
  return (
    <div className={`card event rise ${n < 0 ? 'past' : ''}`}>
      <SubjIcon s={s} />
      <div className="grow"><b>{s.name}</b> <span className="pill">{e.kind}</span><p className="muted small">{fdate(e.date)} – {dayLabel(n)}{e.note ? ` – ${e.note}` : ''}</p></div>
      {!compact && n <= 0 && <button className="btn ghost sm" onClick={onRegister}>Registra voto</button>}
      {!compact && <button className="icon-btn red" onClick={onDelete} aria-label="Elimina" title="Elimina"><Trash2 size={17} /></button>}
    </div>
  );
}

function Exams({ openAdd, openEvent }) {
  const { events, deleteEvent, addEvent } = useStore();
  const sorted = [...events].sort(byDate);
  const up = sorted.filter((e) => daysUntil(e.date) >= 0); const past = sorted.filter((e) => daysUntil(e.date) < 0).reverse();
  const del = (e) => { deleteEvent(e.id); toast('Prova eliminata', 'Annulla', () => addEvent({ subjectId: e.subjectId, date: e.date, kind: e.kind, note: e.note || '' })); };
  const row = (e) => <EventRow key={e.id} e={e} onRegister={() => openAdd(e.subjectId, e.id)} onDelete={() => del(e)} />;
  return (
    <div>
      <h2>In arrivo</h2>
      {up.length ? <div className="list">{up.map(row)}</div> : <Empty icon={CalendarPlus} title="Nessuna verifica in programma" text="Segna la prossima prova per non dimenticartela." label="Aggiungi una verifica" onClick={openEvent} />}
      {past.length > 0 && <><h2>Passate, senza voto</h2><div className="list">{past.map(row)}</div></>}
    </div>
  );
}

export default function Calendar({ openAdd, openEvent, openTask, tab = 'verifiche', setTab }) {
  const { events, tasks } = useStore();
  const nEv = events.filter((e) => daysUntil(e.date) >= 0).length; const nTk = tasks.filter((t) => !t.done).length;
  const compiti = tab === 'compiti';
  return (
    <div>
      <header className="top"><div><h1>Agenda</h1><p className="muted">Verifiche e compiti, in un posto solo.</p></div><button className="btn" onClick={compiti ? openTask : openEvent}><CalendarPlus size={18} />{compiti ? 'AGGIUNGI COMPITO' : 'AGGIUNGI VERIFICA'}</button></header>
      <div className="seg agseg"><button className={!compiti ? 'on' : ''} onClick={() => setTab('verifiche')}>Verifiche{nEv ? ` (${nEv})` : ''}</button><button className={compiti ? 'on' : ''} onClick={() => setTab('compiti')}>Compiti{nTk ? ` (${nTk})` : ''}</button></div>
      <div key={tab} className="stab">{compiti ? <Tasks openTask={openTask} /> : <Exams openAdd={openAdd} openEvent={openEvent} />}</div>
    </div>
  );
}
