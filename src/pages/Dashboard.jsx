import { useState } from 'react';
import { Mic, CalendarDays, Trophy, AlertTriangle, TrendingUp, TrendingDown, Clock, Sparkles, Plus, Flame, SlidersHorizontal, ArrowUp, ArrowDown, Eye, EyeOff, RotateCcw, Check } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, YAxis } from 'recharts';
import { useStore } from '../store.jsx';
import { avg, fmt, tone, daysUntil, byDate, fdate } from '../utils';
import { achievements } from '../achievements';
import { Bar, SubjectGrid, PeriodBar, CountUp, Legend, Empty } from '../ui.jsx';
import { EventRow } from './Calendar.jsx';
import { TaskRow } from './Tasks.jsx';
import { SubjIcon } from '../icons.jsx';
import { acc } from '../theme';
import { insights } from '../insights';
import { toast } from '../toast';
const IC = { Mic, CalendarDays, Trophy, AlertTriangle, TrendingUp, TrendingDown, Clock };

const DEF = [['stats', true], ['insights', true], ['wrapped', true], ['pending', true], ['tasks', true], ['last', true], ['next', true], ['subjects', true], ['streak', false], ['trend', false]];
const ESS = ['stats', 'pending', 'tasks', 'next', 'subjects'];
const TITLES = { stats: 'Media e numeri', insights: 'Per te', wrapped: 'Il tuo Wrapped', pending: 'Da registrare', tasks: 'Compiti in scadenza', last: 'Ultimo voto', next: 'Prossime verifiche', subjects: 'Le mie materie', streak: 'Serie di voti', trend: 'Andamento della media' };
const defLayout = () => DEF.map(([id, on]) => ({ id, on }));
const load = () => {
  try {
    const a = JSON.parse(localStorage.getItem('mv-dash'));
    if (Array.isArray(a)) { const base = a.filter((x) => TITLES[x.id]); DEF.forEach(([id, on]) => { if (!base.some((x) => x.id === id)) base.push({ id, on }); }); return base; }
  } catch { /* predefinito */ }
  return defLayout();
};

export default function Dashboard({ go, openQuick, openAdd, openWrapped }) {
  const { subjects, grades, allGrades, events, tasks, deleteEvent, addEvent } = useStore();
  const [layout, setLayout] = useState(load); const [edit, setEdit] = useState(false); const [moved, setMoved] = useState(null);
  const save = (l) => { setLayout(l); try { localStorage.setItem('mv-dash', JSON.stringify(l)); } catch { /* ok */ } };
  const move = (i, d) => { const l = [...layout]; const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; save(l); setMoved(l[j].id); setTimeout(() => setMoved(null), 650); };
  const toggle = (i) => save(layout.map((b, k) => (k === i ? { ...b, on: !b.on } : b)));
  const preset = (k) => save(layout.map((b) => ({ ...b, on: k === 'ess' ? ESS.includes(b.id) : true })));
  const isEss = layout.every((b) => b.on === ESS.includes(b.id)); const isFull = layout.every((b) => b.on);

  const gen = avg(grades); const { streak, best } = achievements(allGrades, subjects);
  const next = [...events].filter((e) => daysUntil(e.date) >= 0).sort(byDate).slice(0, 3);
  const pending = [...events].filter((e) => { const n = daysUntil(e.date); return n < 0 && n >= -14; }).sort(byDate).reverse().slice(0, 3);
  const last = [...allGrades].sort(byDate).pop(); const lastS = last && subjects.find((s) => s.id === last.subjectId);
  let sum = 0; const series = [...grades].sort(byDate).map((g, i) => { sum += g.value; return { v: +(sum / (i + 1)).toFixed(2) }; });
  const c = acc(); const ins = insights(allGrades, subjects, events);
  const delEvent = (e) => { deleteEvent(e.id); toast('Prova eliminata', 'Annulla', () => addEvent({ subjectId: e.subjectId, date: e.date, kind: e.kind, note: e.note || '' })); };

  const R = {
    stats: () => (
      <section className="stats">
        <div className={`card hero rise ${tone(gen)}`}><span className="label">Media generale</span><b className="big"><CountUp value={gen} /></b><Bar value={gen} /></div>
        <div className="card rise" style={{ '--i': 1 }}><span className="label">Voti totali</span><b className="mid"><CountUp value={grades.length} dec={0} /></b></div>
        <div className="card rise" style={{ '--i': 2 }}><span className="label">Materie attive</span><b className="mid"><CountUp value={subjects.length} dec={0} /></b></div>
      </section>),
    insights: () => ins.length ? <div><h2>Per te</h2><div className="insrow">{ins.map((x, i) => { const I = IC[x.icon] || Sparkles; return <div key={x.title} className={`card ins rise ${x.tone}`} style={{ '--i': i }}><span className="insic"><I size={20} /></span><b>{x.title}</b><p className="muted small">{x.text}</p></div>; })}</div></div> : null,
    wrapped: () => <button className="card wrapcard rise" disabled={allGrades.length < 3} onClick={openWrapped}><Sparkles size={26} /><div className="grow"><b>Il tuo Wrapped</b><span>{allGrades.length < 3 ? 'Servono almeno 3 voti' : 'La storia dei tuoi voti, da guardare e condividere'}</span></div></button>,
    pending: () => pending.length ? (
      <div><h2>Hai preso il voto?</h2><div className="list">{pending.map((e) => <EventRow key={e.id} e={e} onRegister={() => openAdd(e.subjectId, e.id)} onDelete={() => delEvent(e)} />)}</div></div>) : null,
    tasks: () => { const due = tasks.filter((t) => !t.done && t.due && daysUntil(t.due) <= 1).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 4); return due.length ? <div><h2>Compiti in scadenza</h2><div className="list">{due.map((t) => <TaskRow key={t.id} t={t} compact />)}</div></div> : null; },
    last: () => lastS ? (
      <button className={`card item grade lastcard rise ${tone(last.value)}`} onClick={() => go('detail', lastS.id)}>
        <SubjIcon s={lastS} /><div className="grow"><span className="label">Ultimo voto</span><div className="gline"><b>{lastS.name}</b><span className="pill">{last.type}</span></div><p className="muted small">{fdate(last.date)}</p></div><div className="gval">{fmt(last.value)}</div>
      </button>) : null,
    next: () => next.length ? <div><h2>Prossime verifiche</h2><div className="list">{next.map((e) => <EventRow key={e.id} e={e} compact />)}</div></div> : null,
    subjects: () => <div><h2>Le mie materie</h2><Legend /><SubjectGrid go={go} /></div>,
    streak: () => <div className="card streakcard rise"><Flame size={30} /><div className="grow"><b className="mid"><CountUp value={streak} dec={0} /></b><span className="muted small"> voti sufficienti di fila</span></div><span className="muted small">Record: {best}</span></div>,
    trend: () => series.length >= 2 ? (
      <div className="card rise"><span className="label">Andamento della media</span>
        <div style={{ height: 110, marginTop: 8 }}><ResponsiveContainer width="100%" height="100%"><AreaChart data={series}><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={c} stopOpacity={0.5} /><stop offset="100%" stopColor={c} stopOpacity={0} /></linearGradient></defs><YAxis hide domain={['dataMin - 0.5', 'dataMax + 0.5']} /><Area type="monotone" dataKey="v" stroke={c} strokeWidth={2.5} fill="url(#sg)" animationDuration={1600} /></AreaChart></ResponsiveContainer></div>
      </div>) : null,
  };

  return (
    <div>
      <header className="top">
        <img src="/logo.png" className="logo mobile-logo" alt="Media Votes" />
        <div><h1>Bentornato</h1><p className="muted">Ecco come stanno andando i tuoi voti.</p></div>
        <div className="row">
          {streak > 0 && <span className="streak"><Flame size={16} />{streak}</span>}
          <button className={`icon-btn wide ${edit ? 'actv' : ''}`} title="Personalizza la dashboard" onClick={() => setEdit(!edit)} aria-label="Personalizza dashboard"><SlidersHorizontal size={20} /><span>Personalizza</span></button>
          <button className="btn" onClick={() => openQuick()}><Plus size={18} />AGGIUNGI VOTO</button>
        </div>
      </header>
      {edit && (
        <div className="card editbar">
          <div><b>Personalizza</b><p className="muted small">Sposta i blocchi con le frecce, nascondili con l'occhio.</p></div>
          <div className="row"><button className="icon-btn" title="Ripristina" onClick={() => save(defLayout())} aria-label="Ripristina"><RotateCcw size={18} /></button><button className="btn sm" onClick={() => setEdit(false)}><Check size={16} />Fatto</button></div>
        </div>)}
      <div className="dtools">
        <PeriodBar />
        <div className="seg presets"><button className={isEss ? 'on' : ''} onClick={() => preset('ess')}>Essenziale</button><button className={isFull ? 'on' : ''} onClick={() => preset('full')}>Completa</button></div>
      </div>
      {allGrades.length === 0 && <Empty icon={Plus} title="Aggiungi il tuo primo voto" text="Bastano pochi secondi: scegli la materia e tocca il voto." label="Aggiungi un voto" onClick={() => openQuick()} />}
      {layout.map((b, i) => {
        if (!edit && !b.on) return null;
        const body = R[b.id](); if (!edit && !body) return null;
        return (
          <div key={b.id} className={`dblock ${edit ? 'editing' : ''} ${edit && !b.on ? 'off' : ''} ${moved === b.id ? 'moved' : ''}`}>
            {edit && <div className="dbar"><b>{TITLES[b.id]}</b><div className="row"><button className="icon-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Su" title="Sposta su"><ArrowUp size={16} /></button><button className="icon-btn" disabled={i === layout.length - 1} onClick={() => move(i, 1)} aria-label="Giù" title="Sposta giù"><ArrowDown size={16} /></button><button className="icon-btn" onClick={() => toggle(i)} aria-label={b.on ? 'Nascondi' : 'Mostra'} title={b.on ? 'Nascondi' : 'Mostra'}>{b.on ? <Eye size={16} /> : <EyeOff size={16} />}</button></div></div>}
            <div className="dbody">{body || <div className="card empty">Niente da mostrare adesso</div>}</div>
          </div>);
      })}
    </div>
  );
}
