import { useMemo, useRef, useState } from 'react';
import { X, Share2 } from 'lucide-react';
import { useStore } from './store.jsx';
import { avg, fmt, tone, fdate } from './utils';
import { achievements } from './achievements';
import { CountUp, Ring } from './ui.jsx';
import { SubjIcon } from './icons.jsx';
import { acc } from './theme';

const DOW = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const TXT = { high: 'Un anno da applausi.', mid: 'Solida e in regola.', low: 'C\'è margine per risalire.', none: '' };

async function shareCard(d) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  try { await document.fonts.load('800 100px Sora'); } catch { /* ok */ }
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1e1b4b'); g.addColorStop(1, acc()); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(255,255,255,.07)'; x.beginPath(); x.arc(930, 180, 330, 0, 7); x.fill(); x.beginPath(); x.arc(100, 1220, 400, 0, 7); x.fill();
  x.textAlign = 'center'; x.fillStyle = '#fff';
  x.font = '700 46px Sora, sans-serif'; x.fillText('IL MIO ANNO IN VOTI', W / 2, 150);
  x.font = '800 340px Sora, sans-serif'; x.fillText(fmt(d.gen), W / 2, 560);
  x.font = '500 42px Inter, sans-serif'; x.fillStyle = 'rgba(255,255,255,.75)'; x.fillText('media generale', W / 2, 625);
  const rows = [['Materia migliore', d.best ? d.best.s.name : '-'], ['Voto più alto', d.top ? fmt(d.top.value) : '-'], ['Serie record', `${d.streak} voti`], ['Voti registrati', String(d.n)]];
  rows.forEach(([l, v], i) => { const y = 760 + i * 120; x.fillStyle = 'rgba(255,255,255,.65)'; x.font = '500 36px Inter, sans-serif'; x.fillText(l, W / 2, y); x.fillStyle = '#fff'; x.font = '800 56px Sora, sans-serif'; x.fillText(v, W / 2, y + 58); });
  x.fillStyle = 'rgba(255,255,255,.6)'; x.font = '700 34px Sora, sans-serif'; x.fillText('MEDIA VOTES', W / 2, 1290);
  c.toBlob(async (b) => {
    const f = new File([b], 'il-mio-anno.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch { return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'il-mio-anno.png'; a.click(); URL.revokeObjectURL(a.href);
  });
}

export default function Wrapped({ onClose }) {
  const { subjects, allGrades } = useStore();
  const [idx, setIdx] = useState(0); const [hold, setHold] = useState(false); const t0 = useRef(0);
  const d = useMemo(() => {
    const gs = allGrades; const gen = avg(gs);
    const subs = subjects.map((s) => ({ s, a: avg(gs.filter((g) => g.subjectId === s.id)), n: gs.filter((g) => g.subjectId === s.id).length })).filter((x) => x.a != null).sort((a, b) => b.a - a.a);
    const top = [...gs].sort((a, b) => b.value - a.value || b.date.localeCompare(a.date))[0]; const topS = top && subjects.find((s) => s.id === top.subjectId);
    const dw = {}; gs.forEach((g) => { const k = new Date(g.date + 'T00:00').getDay(); (dw[k] ||= []).push(g); });
    const bd = Object.entries(dw).filter(([, v]) => v.length >= 2).map(([k, v]) => [+k, avg(v)]).sort((a, b) => b[1] - a[1])[0];
    return { n: gs.length, days: new Set(gs.map((g) => g.date)).size, gen, best: subs[0], top, topS, streak: achievements(gs, subjects).best, bd };
  }, [allGrades, subjects]);
  const now = new Date(); const y = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  const R = (n, c, t) => <div className={c} style={{ '--i': n }}>{t}</div>;
  const slides = [
    { bg: ['#1e1b4b', '#7c3aed'], el: <>{R(0, 'wt', 'Il tuo anno in voti')}<img src="/logo.png" className="logo wlogo rise" style={{ '--i': 1 }} alt="" />{R(2, 'wh', `${y}/${String(y + 1).slice(2)}`)}{R(3, 'wt', 'Tocca per continuare')}</> },
    { bg: ['#0f172a', '#2563eb'], el: <>{R(0, 'wt', 'Hai registrato')}{R(1, 'wbig', <CountUp value={d.n} dec={0} />)}{R(2, 'wh', d.n === 1 ? 'voto' : 'voti')}{R(3, 'wt', `in ${d.days} ${d.days === 1 ? 'giorno diverso' : 'giorni diversi'}`)}</> },
    { bg: ['#064e3b', '#10b981'], el: <>{R(0, 'wt', 'La tua media generale')}<div className="rise" style={{ '--i': 1 }}><Ring value={d.gen} t={tone(d.gen)} size={230} stroke={18}><span className="wring"><CountUp value={d.gen} /></span></Ring></div>{R(2, 'wh', TXT[tone(d.gen)])}</> },
  ];
  if (d.best) slides.push({ bg: ['#312e81', d.best.s.color || '#a855f7'], el: <>{R(0, 'wt', 'La tua materia migliore')}<div className="rise wico" style={{ '--i': 1 }}><SubjIcon s={d.best.s} size={46} /></div>{R(2, 'wh', d.best.s.name)}{R(3, 'wbig sm', <CountUp value={d.best.a} />)}{R(4, 'wt', `di media in ${d.best.n} ${d.best.n === 1 ? 'voto' : 'voti'}`)}</> });
  if (d.top) slides.push({ bg: ['#78350f', '#f59e0b'], el: <>{R(0, 'wt', 'Il tuo voto più alto')}{R(1, 'wbig', <CountUp value={d.top.value} />)}{R(2, 'wh', d.topS?.name || '')}{R(3, 'wt', fdate(d.top.date))}</> });
  if (d.streak > 1) slides.push({ bg: ['#7f1d1d', '#f97316'], el: <>{R(0, 'wt', 'La tua serie record')}{R(1, 'wbig', <CountUp value={d.streak} dec={0} />)}{R(2, 'wh', 'voti sufficienti di fila')}{R(3, 'wt', 'Quando sei in serie, sei inarrestabile')}</> });
  if (d.bd) slides.push({ bg: ['#134e4a', '#06b6d4'], el: <>{R(0, 'wt', 'Il tuo giorno migliore')}{R(1, 'wh', `Il ${DOW[d.bd[0]]}`)}{R(2, 'wbig sm', <CountUp value={d.bd[1]} />)}{R(3, 'wt', 'di media: è il giorno in cui vai più forte')}</> });
  slides.push({ bg: ['#1e1b4b', acc()], last: true, el: <>{R(0, 'wt', 'Il tuo anno, in breve')}
    <div className="wcard rise" style={{ '--i': 1 }}><div><span>Media</span><b>{fmt(d.gen)}</b></div><div><span>Voti</span><b>{d.n}</b></div><div><span>Materia top</span><b>{d.best?.s.name || '-'}</b></div><div><span>Serie record</span><b>{d.streak}</b></div></div>
    <button className="btn rise" style={{ '--i': 2 }} onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={() => shareCard(d)}><Share2 size={18} />Salva o condividi</button></> });
  const last = slides.length - 1;
  const next = () => (idx < last ? setIdx(idx + 1) : null); const prev = () => (idx > 0 ? setIdx(idx - 1) : null);
  const down = () => { t0.current = Date.now(); setHold(true); };
  const up = (e) => { setHold(false); if (Date.now() - t0.current < 250) (e.clientX / window.innerWidth < 0.3 ? prev() : next()); };
  const sl = slides[idx];
  return (
    <div className={`wrap ${hold ? 'hold' : ''}`} onPointerDown={down} onPointerUp={up} onPointerLeave={() => setHold(false)}>
      <div className="wbg" style={{ background: `linear-gradient(160deg, ${sl.bg[0]}, ${sl.bg[1]})` }} />
      <span className="wblob" style={{ width: 340, height: 340, top: -90, right: -90, background: sl.bg[1] }} /><span className="wblob" style={{ width: 300, height: 300, bottom: -80, left: -80, background: '#fff', opacity: 0.18, animationDelay: '-4s' }} />
      <div className="wprog">{slides.map((_, i) => <b key={i}>{i < idx || (i === idx && sl.last) ? <i className="full" /> : i === idx ? <i key={idx} className="run" onAnimationEnd={next} /> : null}</b>)}</div>
      <button className="icon-btn wclose" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()} onClick={onClose} aria-label="Chiudi"><X size={18} /></button>
      <div className="wslide" key={idx}>{sl.el}</div>
    </div>
  );
}
