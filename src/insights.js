import { avg, byDate, trendOf, daysUntil, fmt } from './utils';
const DOW = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];

export function insights(grades, subjects, events) {
  const out = []; if (grades.length < 3) return out;
  const o = grades.filter((g) => g.type === 'orale'), s = grades.filter((g) => g.type === 'scritto');
  if (o.length >= 2 && s.length >= 2) {
    const d = avg(o) - avg(s);
    if (Math.abs(d) >= 0.3) out.push({ icon: 'Mic', tone: d > 0 ? 'up' : 'down', title: d > 0 ? "Vai meglio all'orale" : 'Vai meglio allo scritto', text: `Media ${fmt(Math.max(avg(o), avg(s)))} contro ${fmt(Math.min(avg(o), avg(s)))}: ${fmt(Math.abs(d))} di differenza.` });
  }
  const ss = subjects.map((x) => { const gs = grades.filter((g) => g.subjectId === x.id); return { x, gs, a: avg(gs), t: trendOf(gs) }; }).filter((r) => r.gs.length >= 2);
  const risk = ss.filter((r) => r.a < 6).sort((a, b) => a.a - b.a)[0];
  if (risk) out.push({ icon: 'AlertTriangle', tone: 'down', title: `${risk.x.name} è sotto il 6`, text: `Media ${fmt(risk.a)}: servono un paio di voti alti per risalire.` });
  const up = ss.filter((r) => r.t === 'up').sort((a, b) => b.a - a.a)[0];
  if (up) out.push({ icon: 'TrendingUp', tone: 'up', title: `${up.x.name} è in crescita`, text: 'I voti recenti sono più alti dei precedenti. Continua così.' });
  const down = ss.filter((r) => r.t === 'down' && r.a >= 6)[0];
  if (down) out.push({ icon: 'TrendingDown', tone: 'down', title: `${down.x.name} sta calando`, text: 'Gli ultimi voti sono più bassi di quelli di prima.' });
  const best = [...ss].sort((a, b) => b.a - a.a)[0];
  if (best && ss.length > 1) out.push({ icon: 'Trophy', tone: 'up', title: `La tua materia migliore è ${best.x.name}`, text: `Media ${fmt(best.a)} in ${best.gs.length} voti.` });
  const days = {}; grades.forEach((g) => { const d = new Date(g.date + 'T00:00').getDay(); (days[d] ||= []).push(g); });
  const ds = Object.entries(days).filter(([, v]) => v.length >= 3).map(([d, v]) => [+d, avg(v)]).sort((a, b) => a[1] - b[1]);
  if (ds.length >= 2 && ds[ds.length - 1][1] - ds[0][1] >= 0.5) out.push({ icon: 'CalendarDays', tone: 'down', title: `Di ${DOW[ds[0][0]]} prendi i voti più bassi`, text: `Media ${fmt(ds[0][1])}, contro ${fmt(ds[ds.length - 1][1])} del ${DOW[ds[ds.length - 1][0]]}.` });
  if (grades.length >= 8) {
    const sorted = [...grades].sort(byDate), last = sorted.slice(-5), prev = sorted.slice(-10, -5);
    if (prev.length >= 3) { const d = avg(last) - avg(prev); if (Math.abs(d) >= 0.3) out.push({ icon: d > 0 ? 'TrendingUp' : 'TrendingDown', tone: d > 0 ? 'up' : 'down', title: d > 0 ? 'Gli ultimi voti vanno meglio' : 'Gli ultimi voti sono più bassi', text: `Ultimi 5 voti: media ${fmt(avg(last))}, ${d > 0 ? '+' : '−'}${fmt(Math.abs(d))} rispetto ai 5 prima.` }); }
  }
  const nx = [...events].filter((e) => { const n = daysUntil(e.date); return n >= 0 && n <= 3; }).sort(byDate)[0];
  if (nx) { const sub = subjects.find((x) => x.id === nx.subjectId); const a = avg(grades.filter((g) => g.subjectId === nx.subjectId)); if (sub) out.unshift({ icon: 'Clock', tone: 'warn', title: `${daysUntil(nx.date) === 0 ? 'Oggi' : daysUntil(nx.date) === 1 ? 'Domani' : `Tra ${daysUntil(nx.date)} giorni`}: ${nx.kind} di ${sub.name}`, text: a != null ? `Parti da una media di ${fmt(a)}.` : 'Non hai ancora voti in questa materia.' }); }
  return out.slice(0, 6);
}
