import { useState } from 'react';
import { BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Rocket, ListChecks, Trophy, Crown, Target, Flame, Zap, TrendingUp, Medal, ShieldCheck, Lock, Lightbulb, BookOpen, BarChart3, Scale, LayoutGrid } from 'lucide-react';
import { useStore } from '../store.jsx';
import { avg, byDate, fmt, trendOf, fdate } from '../utils';
import { Chart, Trend, tip, gradeSeries } from '../charts.jsx';
import { achievements } from '../achievements';
import { PeriodBar, Empty } from '../ui.jsx';
import Heatmap from './Heatmap.jsx';

const ax = { stroke: '#8b86a3', fontSize: 12 };
const AI = { Rocket, ListChecks, Trophy, Crown, Target, Flame, Zap, TrendingUp, Medal, ShieldCheck };
const VIEWS = [['trend', 'Andamento', TrendingUp], ['subject', 'Per materia', BookOpen], ['dist', 'Distribuzione', BarChart3], ['comp', 'Confronto', Scale], ['map', 'Mappa', LayoutGrid], ['ach', 'Traguardi', Trophy]];
const col = (v) => (v < 6 ? '#f87171' : v < 7 ? '#fbbf24' : '#34d399');
const Note = ({ t }) => <p className="chartnote"><Lightbulb size={17} /><span>{t}</span></p>;

export default function Stats({ id, openQuick }) {
  const { subjects, grades, allGrades } = useStore();
  const [view, setView] = useState(id === 'mappa' ? 'map' : 'trend'); const [sid, setSid] = useState('');
  const cur = subjects.find((s) => s.id === sid) || subjects[0];
  const sorted = [...grades].sort(byDate); let sum = 0;
  const general = sorted.map((g, i) => { sum += g.value; return { d: new Date(g.date + 'T00:00').toLocaleDateString('it-IT', { day: '2-digit', month: 'short' }), v: +(sum / (i + 1)).toFixed(2) }; });
  const dist = Array.from({ length: 10 }, (_, i) => ({ n: String(i + 1), c: grades.filter((g) => Math.floor(g.value) === i + 1).length }));
  const comp = subjects.map((s) => ({ n: s.name, v: +(avg(grades.filter((g) => g.subjectId === s.id)) ?? 0).toFixed(2) })).filter((x) => x.v > 0);
  const { list, streak, best } = achievements(allGrades, subjects);
  const sg = grades.filter((g) => g.subjectId === cur?.id);

  let note = null;
  if (view === 'trend' && general.length >= 2) { const d = general[general.length - 1].v - general[0].v; note = `La media generale è ${fmt(general[general.length - 1].v)}: ${Math.abs(d) < 0.05 ? 'è stabile' : d > 0 ? `è salita di ${fmt(d)}` : `è scesa di ${fmt(-d)}`} dal ${fdate(sorted[0].date)}.`; }
  if (view === 'subject' && cur && sg.length) { const t = trendOf(sg); note = `${cur.name}: media ${fmt(avg(sg))} in ${sg.length} ${sg.length === 1 ? 'voto' : 'voti'}, il più alto è ${fmt(Math.max(...sg.map((g) => g.value)))}.${t === 'up' ? ' Gli ultimi voti stanno salendo.' : t === 'down' ? ' Gli ultimi voti stanno scendendo.' : ''}`; }
  if (view === 'dist' && grades.length) { const top = dist.reduce((a, b) => (b.c > a.c ? b : a)); note = `Il voto che prendi più spesso è il ${top.n} (${top.c} ${top.c === 1 ? 'volta' : 'volte'}). Il ${Math.round((100 * grades.filter((g) => g.value >= 6).length) / grades.length)}% dei tuoi voti è sufficiente.`; }
  if (view === 'comp' && comp.length >= 2) { const s = [...comp].sort((a, b) => b.v - a.v); note = `La materia più forte è ${s[0].n} (${fmt(s[0].v)}), la più debole è ${s[s.length - 1].n} (${fmt(s[s.length - 1].v)}).`; }

  return (
    <div>
      <header className="top"><div><h1>Statistiche</h1><p className="muted">Scegli cosa vuoi vedere: un grafico alla volta.</p></div></header>
      <div className="chiprow vchips">{VIEWS.map(([k, l, I]) => <button key={k} className={view === k ? 'on' : ''} onClick={() => setView(k)}><I size={16} />{l}</button>)}</div>
      {view !== 'map' && view !== 'ach' && <PeriodBar />}
      <div key={view} className="stab">
        {view === 'map' && <Heatmap />}
        {view === 'ach' && (<>
          <div className="stats"><div className="card"><span className="label">Serie attuale</span><b className="mid">{streak}</b><span className="muted small">voti sufficienti di fila</span></div><div className="card"><span className="label">Serie migliore</span><b className="mid">{best}</b><span className="muted small">il tuo record</span></div></div>
          <div className="grid ach">
            {list.map((a, i) => { const I = AI[a.icon]; return (
              <div key={a.id} className={`card rise ${a.done ? 'got' : 'lock'}`} style={{ '--i': i }}>
                <span className="medal">{a.done ? <I size={22} /> : <Lock size={20} />}</span>
                <b>{a.title}</b><p className="muted small">{a.desc}</p>
                <div className="bar"><i style={{ width: `${(a.cur / a.max) * 100}%` }} /></div>
                <span className="small muted">{a.cur}/{a.max}</span>
              </div>); })}
          </div>
        </>)}
        {view !== 'map' && view !== 'ach' && (!grades.length ? <Empty icon={BarChart3} title="Ancora niente da mostrare" text="Aggiungi un voto per vedere i grafici." label="Aggiungi un voto" onClick={() => openQuick()} /> : (
          <div className="card big-chart rise">
            {view === 'trend' && <Trend data={general} name="Media" h={320} />}
            {view === 'subject' && (<>
              <select className="sel subsel" value={cur?.id} onChange={(e) => setSid(e.target.value)}>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
              <Trend data={gradeSeries(sg)} name={cur?.name} h={300} />
            </>)}
            {view === 'dist' && <Chart h={320}><BarChart data={dist} margin={{ left: -25, top: 8 }}><CartesianGrid stroke="#8b86a32e" vertical={false} /><XAxis dataKey="n" {...ax} /><YAxis allowDecimals={false} {...ax} /><Tooltip {...tip} formatter={(v) => [v, 'Voti']} labelFormatter={(l) => `Da ${l} a ${l},99`} /><Bar dataKey="c" radius={[8, 8, 0, 0]} animationDuration={1400} animationEasing="ease-out">{dist.map((d, i) => <Cell key={i} fill={col(i + 1)} />)}</Bar></BarChart></Chart>}
            {view === 'comp' && <Chart h={320}><BarChart data={comp} margin={{ left: -25, top: 8 }}><CartesianGrid stroke="#8b86a32e" vertical={false} /><XAxis dataKey="n" {...ax} /><YAxis domain={[0, 10]} {...ax} /><Tooltip {...tip} formatter={(v) => [String(v).replace('.', ','), 'Media']} /><Bar dataKey="v" radius={[8, 8, 0, 0]} animationDuration={1400} animationEasing="ease-out">{comp.map((d, i) => <Cell key={i} fill={col(d.v)} />)}</Bar></BarChart></Chart>}
            {note && <Note t={note} />}
          </div>))}
      </div>
    </div>
  );
}
