import { useEffect, useState } from 'react';
import { X, Check, Sun, Sunrise, CalendarDays, CalendarOff, ArrowLeft, ListPlus, ArrowRight } from 'lucide-react';
import { SubjIcon } from './icons.jsx';
import { useStore } from './store.jsx';
import { today } from './utils';
import { sfx } from './feedback';

const STEPS = ['Compito', 'Materia', 'Scadenza'];
const plus = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA'); };
const short = (d) => new Date(d + 'T00:00').toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });

export default function QuickTask({ onClose }) {
  const { subjects, addTask } = useStore();
  const [step, setStep] = useState(0); const [title, setTitle] = useState(''); const [sid, setSid] = useState('');
  const [date, setDate] = useState(plus(1)); const [dmode, setDmode] = useState('domani'); const [done, setDone] = useState(null);
  useEffect(() => { document.body.classList.add('lock'); return () => document.body.classList.remove('lock'); }, []);
  const cur = subjects.find((s) => s.id === sid);
  const go = (s) => setStep(s);
  const save = () => { addTask({ subjectId: sid, title: title.trim(), due: dmode === 'nessuna' ? '' : date }); sfx('ok'); setDone({ text: title.trim(), color: cur?.color }); setTimeout(onClose, 1500); };
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="qk" style={{ '--c': (done?.color || cur?.color) || 'var(--p)' }}>
        <button className="icon-btn qk-x" onClick={onClose} aria-label="Chiudi"><X size={18} /></button>
        <h3 className="qk-title">Nuovo compito</h3>
        <div className="qk-steps">
          {STEPS.map((l, i) => (
            <span key={l} className="qk-st">
              {i > 0 && <b />}
              <button className={`qk-step ${done || i < step ? 'ok' : i === step ? 'on' : ''}`} disabled={done || i >= step} onClick={() => go(i)}><i>{done || i < step ? <Check size={13} /> : i + 1}</i><span className="lbl">{l}</span></button>
            </span>
          ))}
        </div>
        {done ? (
          <div className="qk-done">
            <div className="qk-check"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="23" /><path d="M14 27l8 8 16-17" /></svg></div>
            <div className="qk-bigv txt">Compito aggiunto</div>
            <p className="muted">{done.text}</p>
          </div>
        ) : (
          <div key={step} className="qk-slide">
            {step === 0 && (<>
              <p className="qk-q">Cosa devi fare?</p>
              <textarea rows={2} maxLength={200} placeholder="es. esercizi pagina 58, studiare il capitolo 4" value={title} onChange={(e) => setTitle(e.target.value)} />
              <div className="qk-foot"><button className="btn" disabled={!title.trim()} onClick={() => go(1)}>Avanti<ArrowRight size={16} /></button></div>
            </>)}
            {step === 1 && (<>
              <p className="qk-q">Per quale materia?</p>
              <div className="qk-subjects">
                <button className={`qk-tile ${!sid ? 'sel' : ''}`} style={{ '--i': 0 }} onClick={() => { setSid(''); go(2); }}><span className="sico" style={{ '--c': '#8b86a3' }}><ListPlus size={24} /></span><span>Nessuna materia</span></button>
                {subjects.map((s, i) => <button key={s.id} className={`qk-tile ${sid === s.id ? 'sel' : ''}`} style={{ '--c': s.color, '--i': i + 1 }} onClick={() => { setSid(s.id); go(2); }}><SubjIcon s={s} size={24} /><span>{s.name}</span></button>)}
              </div>
              <div className="qk-foot"><button className="btn ghost" onClick={() => go(0)}><ArrowLeft size={16} />Indietro</button></div>
            </>)}
            {step === 2 && (<>
              <p className="qk-q">Per quando?</p>
              <div className="qk-dates two">
                <button className={`qk-d ${dmode === 'oggi' ? 'on' : ''}`} onClick={() => { setDmode('oggi'); setDate(today()); }}><Sun size={22} />Oggi<small>{short(today())}</small></button>
                <button className={`qk-d ${dmode === 'domani' ? 'on' : ''}`} onClick={() => { setDmode('domani'); setDate(plus(1)); }}><Sunrise size={22} />Domani<small>{short(plus(1))}</small></button>
                <button className={`qk-d ${dmode === 'altra' ? 'on' : ''}`} onClick={() => { setDmode('altra'); if (dmode !== 'altra') setDate(plus(2)); }}><CalendarDays size={22} />Altra data<small>{dmode === 'altra' ? short(date) : 'scegli'}</small></button>
                <button className={`qk-d ${dmode === 'nessuna' ? 'on' : ''}`} onClick={() => setDmode('nessuna')}><CalendarOff size={22} />Senza scadenza<small>quando puoi</small></button>
              </div>
              {dmode === 'altra' && <input className="qk-date" type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value || plus(1))} />}
              <div className="qk-sum"><span>{title.trim().length > 28 ? title.trim().slice(0, 27) + '…' : title.trim()}</span>{cur && <span>{cur.name}</span>}<span>{dmode === 'nessuna' ? 'Senza scadenza' : dmode === 'oggi' ? 'Oggi' : dmode === 'domani' ? 'Domani' : short(date)}</span></div>
              <div className="qk-foot"><button className="btn ghost" onClick={() => go(1)}><ArrowLeft size={16} />Indietro</button><button className="btn" onClick={save}><ListPlus size={16} />Aggiungi</button></div>
            </>)}
          </div>
        )}
      </div>
    </div>
  );
}
