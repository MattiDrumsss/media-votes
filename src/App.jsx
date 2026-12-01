import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { LayoutDashboard, BookOpen, BarChart3, Settings as Cog, Plus, CalendarDays } from 'lucide-react';
import Dashboard from './pages/Dashboard.jsx';
import Subjects from './pages/Subjects.jsx';
import SubjectDetail from './pages/SubjectDetail.jsx';
import Calendar from './pages/Calendar.jsx';
import Stats from './pages/Stats.jsx';
import Settings from './pages/Settings.jsx';
import GradeForm from './GradeForm.jsx';
import Auth from './Auth.jsx';
import { Confirm, Splash, Confetti, Tools, SyncBadge } from './ui.jsx';
import QuickTask from './QuickTask.jsx';
import QuickAdd from './QuickAdd.jsx';
import QuickEvent from './QuickEvent.jsx';
import SearchModal from './SearchModal.jsx';
import Wrapped from './Wrapped.jsx';
import { avg } from './utils';
import { getPref } from './theme';
import Seasons from './Seasons.jsx';
import { useStore } from './store.jsx';
import { configured } from './supabase';

const NAV = [['dashboard', 'Dashboard', LayoutDashboard, 'Home', true], ['subjects', 'Materie', BookOpen, 'Materie', true], ['calendar', 'Agenda', CalendarDays, 'Agenda', true], ['stats', 'Statistiche', BarChart3, 'Statistiche', true], ['settings', 'Impostazioni', Cog, 'Impostazioni', false]];
const TABS = NAV.filter((n) => n[4]);
const PAGES = { dashboard: Dashboard, subjects: Subjects, detail: SubjectDetail, calendar: Calendar, stats: Stats, settings: Settings };

function Shell() {
  const { error, loading, allGrades } = useStore();
  const [route, setRoute] = useState({ page: 'dashboard', id: null });
  const [form, setForm] = useState(null);
  const [conf, setConf] = useState(null);
  const [burst, setBurst] = useState(0);
  const [quick, setQuick] = useState(null);
  const [qev, setQev] = useState(false);
  const [qtask, setQtask] = useState(false);
  const [agTab, setAgTab] = useState('verifiche');
  const [search, setSearch] = useState(false);
  const [wrapped, setWrapped] = useState(false);
  const [pt, setPt] = useState(0);
  useEffect(() => { const f = () => setPt((n) => n + 1); window.addEventListener('mv-pref', f); return () => window.removeEventListener('mv-pref', f); }, []);
  useEffect(() => {
    const a = avg(allGrades), r = document.documentElement.style;
    const col = getPref('mv-mood', 'on') !== 'on' || a == null ? null : a >= 7.5 ? '#10b981' : a >= 6.5 ? null : a >= 6 ? '#f59e0b' : '#ef4444';
    if (col) r.setProperty('--mc', col); else r.removeProperty('--mc');
  }, [allGrades, pt]);
  const [toast, setToast] = useState(null); const toastT = useRef();
  const action = useRef(new URLSearchParams(location.search).get('action'));
  useEffect(() => {
    const a = action.current;
    if (a) { history.replaceState(null, '', location.pathname); if (a === 'quick') setQuick({}); if (a === 'calendar') go('calendar'); if (a === 'heatmap') go('stats', 'mappa'); }
    const f = (e) => { const d = typeof e.detail === 'string' ? { text: e.detail } : e.detail; setToast(d); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast(null), d.label ? 5500 : 2400); };
    window.addEventListener('mv-toast', f); return () => window.removeEventListener('mv-toast', f);
  }, []);
  useEffect(() => { const f = () => { setBurst(Date.now()); setTimeout(() => setBurst(0), 2400); }; window.addEventListener('mv-confetti', f); return () => window.removeEventListener('mv-confetti', f); }, []);
  const go = (page, id = null) => {
    const change = () => { setRoute({ page, id }); window.scrollTo(0, 0); };
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.documentElement.classList.add('vt');
      document.startViewTransition(() => flushSync(change)).finished.finally(() => document.documentElement.classList.remove('vt'));
    } else change();
  };
  const ui = { go, openAdd: (subjectId, eventId) => setForm({ subjectId, eventId }), openEdit: (grade) => setForm({ grade }), openQuick: (subjectId) => setQuick({ subjectId }), openEvent: () => setQev(true), openTask: () => setQtask(true), tab: agTab, setTab: setAgTab, openSearch: () => setSearch(true), openWrapped: () => setWrapped(true), ask: setConf };
  const active = route.page === 'detail' ? 'subjects' : route.page;
  const idx = TABS.findIndex((n) => n[0] === active);
  const Page = PAGES[route.page];
  return (
    <div className="shell">
      <aside className="side">
        <img src="/logo.png" className="logo" alt="Media Votes" />
        <nav>{NAV.map(([k, l, I]) => <button key={k} className={active === k ? 'on' : ''} onClick={() => go(k)}><I size={19} />{l}</button>)}</nav>
        <button className="btn" onClick={() => ui.openQuick()}><Plus size={18} />AGGIUNGI VOTO</button>
      </aside>
      <main>
        {error && <div className="card err">{error}</div>}
        {!['settings', 'detail'].includes(route.page) && <Tools go={go} openSearch={ui.openSearch} />}
        {loading ? <div className="skels">{[0, 1, 2, 3].map((i) => <div key={i} className="skel card" style={{ '--i': i }} />)}</div> : <div className="page" key={route.page + route.id}><Page {...ui} id={route.id} /></div>}
      </main>
      <nav className={`tabs ${idx < 0 ? 'none' : ''}`} style={{ '--idx': Math.max(0, idx), '--n': TABS.length }}>
        <span className="glass-ind" />
        {TABS.map(([k, l, I, s]) => <button key={k} className={active === k ? 'on' : ''} onClick={() => go(k)} aria-label={l}><I size={20} /><span>{s}</span></button>)}
      </nav>
      <button className="fab" onClick={() => (route.page === 'calendar' ? (agTab === 'compiti' ? ui.openTask() : ui.openEvent()) : ui.openQuick())} aria-label="Aggiungi"><Plus size={26} /></button>
      <SyncBadge />
      <Confetti burst={burst} />
      {toast && <div className="toast">{toast.text}{toast.label && <button onClick={() => { toast.fn(); setToast(null); }}>{toast.label}</button>}</div>}
      {wrapped && <Wrapped onClose={() => setWrapped(false)} />}
      {search && <SearchModal onClose={() => setSearch(false)} onPick={(id) => { setSearch(false); go('detail', id); }} />}
      {qtask && <QuickTask onClose={() => setQtask(false)} />}
      {qev && <QuickEvent onClose={() => setQev(false)} />}
      {quick && <QuickAdd subjectId={quick.subjectId} onClose={() => setQuick(null)} onFull={(p) => { setQuick(null); setForm(p); }} />}
      {form && <GradeForm {...form} onClose={() => setForm(null)} />}
      {conf && <Confirm c={conf} onClose={() => setConf(null)} />}
    </div>
  );
}

export default function App() {
  const { session } = useStore();
  const [min, setMin] = useState(false);
  useEffect(() => { const t = setTimeout(() => setMin(true), 1700); return () => clearTimeout(t); }, []);
  const waiting = configured && session === undefined;
  let body = null;
  if (!configured) body = <div className="authwrap"><div className="card auth"><h3>Configurazione mancante</h3><p className="muted">Aggiungi SUPABASE_URL e SUPABASE_ANON_KEY nelle variabili d'ambiente e pubblica di nuovo.</p></div></div>;
  else if (!waiting) body = session ? <Shell /> : <Auth />;
  return <><Splash hide={min && !waiting} /><Seasons />{body}</>;
}
