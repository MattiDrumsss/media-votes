import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from './supabase';
import { today, periodOf } from './utils';
import { COLORS, ICONS } from './icons.jsx';

const Ctx = createContext();
export const useStore = () => useContext(Ctx);
const mapG = (g) => ({ id: g.id, subjectId: g.subject_id, value: Number(g.value), date: g.date, type: g.type, note: g.note || '' });
const mapE = (e) => ({ id: e.id, subjectId: e.subject_id, date: e.date, kind: e.kind, note: e.note || '' });
const mapT = (t) => ({ id: t.id, subjectId: t.subject_id || '', title: t.title, due: t.due || '', done: !!t.done });
const dbG = (g) => ({ subject_id: g.subjectId, value: g.value, date: g.date, type: g.type, note: g.note || '' });
const dbE = (e) => ({ subject_id: e.subjectId, date: e.date, kind: e.kind, note: e.note || '' });
const dbT = (t) => ({ subject_id: t.subjectId || null, title: t.title, due: t.due || null, done: !!t.done });
const MAP = { grades: mapG, events: mapE, tasks: mapT };
const DEFAULTS = [['Italiano', 'book', COLORS[0]], ['Matematica', 'calc', COLORS[2]], ['Inglese', 'lang', COLORS[4]], ['Storia', 'history', COLORS[5]]];
const okColor = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : COLORS[0]);
const okIcon = (i) => (ICONS[i] ? i : 'book');
const FAIL = 'Operazione non riuscita';
const fail = (e) => FAIL + ': ' + (e?.message || 'errore sconosciuto');
const isNet = (e) => !navigator.onLine || /fetch|network|abort|timeout|offline|load failed/i.test(e?.message || '');
const tmpId = () => 'tmp_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
const isTmp = (id) => String(id).startsWith('tmp_');
const SUB = 'id,name,color,icon';
const NEED = 'Serve la connessione per modificare le materie.';
const readJ = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };

export function StoreProvider({ children }) {
  const [session, setSession] = useState(undefined);
  const [subjects, setSubjects] = useState([]); const [allGrades, setAll] = useState([]); const [events, setEvents] = useState([]); const [tasks, setTasks] = useState([]);
  const [pf, setPf] = useState('all'); const [loading, setLoading] = useState(false); const [error, setError] = useState('');
  const [online, setOnline] = useState(navigator.onLine); const [pending, setPending] = useState(0); const [ready, setReady] = useState(false);
  const qRef = useRef([]); const flushing = useRef(false); const inflight = useRef(null);
  const SET = { grades: setAll, events: setEvents, tasks: setTasks };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const uid = session?.user?.id;
  const mode = session?.user?.user_metadata?.period === 'tri' ? 'tri' : 'quad';
  const grades = useMemo(() => (pf === 'all' ? allGrades : allGrades.filter((g) => periodOf(g.date, mode) === pf)), [allGrades, pf, mode]);

  const persistQ = () => { try { localStorage.setItem('mv-queue:' + uid, JSON.stringify(qRef.current)); } catch { /* ok */ } setPending(qRef.current.length); };

  async function refetch(hasCache) {
    const [s, g, e, t] = await Promise.all([supabase.from('subjects').select(SUB).order('created_at'), supabase.from('grades').select('*'), supabase.from('events').select('*'), supabase.from('tasks').select('*')]);
    if (s.error || g.error) { if (!hasCache) setError('Impossibile caricare i dati: ' + (s.error || g.error).message); setLoading(false); return; }
    let subs = s.data; const flag = 'mv-seeded:' + uid;
    if (!subs.length && !g.data.length && !localStorage.getItem(flag)) {
      const r = await supabase.from('subjects').insert(DEFAULTS.map(([name, icon, color]) => ({ name, icon, color }))).select(SUB);
      if (!r.error) { subs = r.data; localStorage.setItem(flag, '1'); }
    }
    setSubjects(subs); setAll(g.data.map(mapG)); setEvents(e.error ? [] : e.data.map(mapE)); setTasks(t.error ? [] : t.data.map(mapT)); setError(''); setLoading(false); setReady(true);
  }

  async function flush() {
    if (flushing.current || !uid) return; flushing.current = true; let bad = false;
    try {
      while (qRef.current.length && navigator.onLine) {
        const op = qRef.current[0]; inflight.current = op; let r;
        if (op.op === 'ins') r = await supabase.from(op.table).insert(op.data).select().single();
        else if (isTmp(op.id)) r = { error: null };
        else if (op.op === 'upd') r = await supabase.from(op.table).update(op.data).eq('id', op.id);
        else r = await supabase.from(op.table).delete().eq('id', op.id);
        inflight.current = null;
        if (r.error && isNet(r.error)) break;
        if (r.error) { setError(fail(r.error)); bad = true; }
        qRef.current = qRef.current.filter((o) => o !== op);
        if (!r.error && op.op === 'ins') { const row = MAP[op.table](r.data); SET[op.table]((l) => l.map((x) => (x.id === op.id ? row : x))); qRef.current.forEach((o) => { if (o.id === op.id) o.id = row.id; }); }
        persistQ();
      }
    } finally { inflight.current = null; flushing.current = false; persistQ(); }
    if (bad) refetch(true);
  }

  function enqueue(op) {
    const q = qRef.current;
    if (isTmp(op.id)) {
      const i = q.findIndex((o) => o.op === 'ins' && o.id === op.id && o !== inflight.current);
      if (i >= 0) { if (op.op === 'del') q.splice(i, 1); else if (op.op === 'upd') q[i].data = { ...q[i].data, ...op.data }; persistQ(); return; }
    }
    q.push(op); persistQ(); flush();
  }

  useEffect(() => {
    if (!uid) { setSubjects([]); setAll([]); setEvents([]); setTasks([]); setReady(false); return; }
    let off = false; qRef.current = readJ('mv-queue:' + uid, []); setPending(qRef.current.length);
    const c = readJ('mv-cache:' + uid, null);
    if (c) { setSubjects(c.subjects || []); setAll(c.grades || []); setEvents(c.events || []); setTasks(c.tasks || []); setLoading(false); setReady(true); } else setLoading(true);
    (async () => { await flush(); if (off) return; if (qRef.current.length) { setLoading(false); return; } await refetch(!!c); })();
    const on = () => { setOnline(true); flush().then(() => { if (!qRef.current.length) refetch(true); }); };
    const offl = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', offl);
    return () => { off = true; window.removeEventListener('online', on); window.removeEventListener('offline', offl); };
  }, [uid]);

  useEffect(() => {
    if (!uid || !ready) return;
    try { localStorage.setItem('mv-cache:' + uid, JSON.stringify({ subjects, grades: allGrades, events, tasks })); } catch { /* ok */ }
  }, [subjects, allGrades, events, tasks, uid, ready]);

  const check = (name, except) => {
    name = name.trim();
    if (!name) return 'Inserisci un nome.';
    if (subjects.some((s) => s.id !== except && s.name.toLowerCase() === name.toLowerCase())) return 'Esiste già una materia con questo nome.';
    return null;
  };

  const api = {
    session, subjects, grades, allGrades, events, tasks, loading, error, pf, setPf, mode, online, pending,
    setMode: (m) => supabase.auth.updateUser({ data: { period: m } }),
    signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
    signUp: (email, password) => supabase.auth.signUp({ email, password }),
    signOut: async () => { if (!qRef.current.length) { try { localStorage.removeItem('mv-cache:' + uid); } catch { /* ok */ } } return supabase.auth.signOut(); },
    async addSubject(name) {
      if (!navigator.onLine) return NEED;
      const e = check(name); if (e) return e;
      const r = await supabase.from('subjects').insert({ name: name.trim(), color: COLORS[subjects.length % COLORS.length], icon: 'book' }).select(SUB).single();
      if (r.error) return fail(r.error);
      setSubjects((s) => [...s, r.data]);
    },
    async updateSubject(id, { name, color, icon }) {
      if (!navigator.onLine) return NEED;
      const e = check(name, id); if (e) return e;
      const r = await supabase.from('subjects').update({ name: name.trim(), color, icon }).eq('id', id);
      if (r.error) return fail(r.error);
      setSubjects((s) => s.map((x) => (x.id === id ? { ...x, name: name.trim(), color, icon } : x)));
    },
    async deleteSubject(id) {
      if (!navigator.onLine) return setError(NEED);
      const r = await supabase.from('subjects').delete().eq('id', id);
      if (r.error) return setError(fail(r.error));
      setSubjects((s) => s.filter((x) => x.id !== id)); setAll((g) => g.filter((x) => x.subjectId !== id)); setEvents((v) => v.filter((x) => x.subjectId !== id)); setTasks((v) => v.filter((x) => x.subjectId !== id));
    },
    saveGrade(g) {
      if (g.id) { SET.grades((a) => a.map((x) => (x.id === g.id ? { ...x, ...g } : x))); enqueue({ op: 'upd', table: 'grades', id: g.id, data: dbG(g) }); }
      else { const id = tmpId(); SET.grades((a) => [...a, { ...g, id, note: g.note || '' }]); enqueue({ op: 'ins', table: 'grades', id, data: dbG(g) }); }
    },
    deleteGrade(id) { SET.grades((a) => a.filter((x) => x.id !== id)); enqueue({ op: 'del', table: 'grades', id }); },
    addEvent(e) { const id = tmpId(); SET.events((a) => [...a, { ...e, id, note: e.note || '' }]); enqueue({ op: 'ins', table: 'events', id, data: dbE(e) }); },
    deleteEvent(id) { SET.events((a) => a.filter((x) => x.id !== id)); enqueue({ op: 'del', table: 'events', id }); },
    addTask(t) { const id = tmpId(); const n = { id, subjectId: t.subjectId || '', title: t.title, due: t.due || '', done: false }; SET.tasks((a) => [...a, n]); enqueue({ op: 'ins', table: 'tasks', id, data: dbT(n) }); },
    toggleTask(id) {
      const t = tasks.find((x) => x.id === id); if (!t) return; const done = !t.done;
      SET.tasks((a) => a.map((x) => (x.id === id ? { ...x, done } : x))); enqueue({ op: 'upd', table: 'tasks', id, data: { done, done_at: done ? new Date().toISOString() : null } });
    },
    deleteTask(id) { SET.tasks((a) => a.filter((x) => x.id !== id)); enqueue({ op: 'del', table: 'tasks', id }); },
    async importData(obj) {
      if (!navigator.onLine) return 'Serve la connessione per importare un backup.';
      if (!obj || !Array.isArray(obj.subjects) || !Array.isArray(obj.grades)) return 'File non valido.';
      const map = {}; const subs = [];
      for (const s of obj.subjects) {
        const n = typeof s?.name === 'string' ? s.name.trim() : '';
        if (s?.id && n && !subs.some((x) => x.name.toLowerCase() === n.toLowerCase())) { const id = crypto.randomUUID(); map[String(s.id)] = id; subs.push({ id, name: n, color: okColor(s.color), icon: okIcon(s.icon) }); }
      }
      const gr = obj.grades.filter((g) => g && map[String(g.subjectId)] && Number(g.value) >= 1 && Number(g.value) <= 10)
        .map((g) => ({ subject_id: map[String(g.subjectId)], value: Number(g.value), date: g.date || today(), type: ['scritto', 'orale', 'pratico'].includes(g.type) ? g.type : 'scritto', note: g.note || '' }));
      const ev = (Array.isArray(obj.events) ? obj.events : []).filter((e) => e && map[String(e.subjectId)] && e.date)
        .map((e) => ({ subject_id: map[String(e.subjectId)], date: e.date, kind: e.kind === 'interrogazione' ? 'interrogazione' : 'verifica', note: e.note || '' }));
      const d = await supabase.from('subjects').delete().eq('user_id', uid);
      if (d.error) return fail(d.error);
      let ns = [], ng = [], ne = [];
      if (subs.length) { const r = await supabase.from('subjects').insert(subs).select(SUB); if (r.error) return fail(r.error); ns = r.data; }
      if (gr.length) { const r = await supabase.from('grades').insert(gr).select(); if (r.error) return fail(r.error); ng = r.data; }
      if (ev.length) { const r = await supabase.from('events').insert(ev).select(); if (!r.error) ne = r.data; }
      setSubjects(ns); setAll(ng.map(mapG)); setEvents(ne.map(mapE)); setTasks([]); return null;
    },
  };
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
