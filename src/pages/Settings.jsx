import { useRef, useState } from 'react';
import { Palette, GraduationCap, Bell, Database, Moon, Sun, Monitor, Pencil, Trash2, Download, Upload, FileText, Sparkles, LogOut, Check, Waves, Volume2, Vibrate, LayoutDashboard, RotateCcw, Snowflake } from 'lucide-react';
import { useStore } from '../store.jsx';
import { SubjIcon, COLORS, ICONS } from '../icons.jsx';
import { makePagella } from '../pdf';
import { PERIODS } from '../utils';
import { ACCENTS, getPref, setPref } from '../theme';
import { sfx } from '../feedback';
import PushCard from '../PushCard.jsx';
import { Switch, Row, Group } from '../Switch.jsx';

const TABS = [['look', 'Aspetto', Palette], ['school', 'Scuola', GraduationCap], ['notif', 'Notifiche', Bell], ['data', 'Dati', Database]];

export default function Settings({ ask, openWrapped, id }) {
  const { subjects, allGrades, events, addSubject, updateSubject, deleteSubject, importData, session, signOut, mode, setMode } = useStore();
  const [tab, setTab] = useState(id === 'school' ? 'school' : 'look'); const [, force] = useState(0); const [msg, setMsg] = useState(''); const file = useRef();
  const [name, setName] = useState(''); const [err, setErr] = useState(''); const [edit, setEdit] = useState(null); const [ed, setEd] = useState({}); const [eerr, setEerr] = useState('');
  const flag = (k) => getPref(k, 'on') === 'on';
  const setFlag = (k, v) => { setPref(k, v ? 'on' : 'off'); force((n) => n + 1); };
  const pick = (k, v) => { setPref(k, v); force((n) => n + 1); };
  const email = session?.user?.email || ''; const theme = getPref('mv-theme', 'dark'); const accent = getPref('mv-accent', 'viola');
  const add = async (e) => { e.preventDefault(); const r = await addSubject(name); setErr(r || ''); if (!r) setName(''); };
  const save = async () => { const r = await updateSubject(edit, ed); setEerr(r || ''); if (!r) setEdit(null); };
  const del = (s) => { const n = allGrades.filter((g) => g.subjectId === s.id).length; ask({ title: 'Elimina materia', text: n ? `La materia "${s.name}" contiene ${n} ${n === 1 ? 'voto' : 'voti'}: eliminandola verranno eliminati anche i voti associati.` : `Eliminare la materia "${s.name}"?`, onOk: () => deleteSubject(s.id) }); };
  const exp = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ subjects, grades: allGrades, events }, null, 2)], { type: 'application/json' })); a.download = `media-votes-backup-${new Date().toLocaleDateString('en-CA')}.json`; a.click(); URL.revokeObjectURL(a.href); };
  const imp = (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const r = new FileReader();
    r.onload = () => { let obj; try { obj = JSON.parse(r.result); } catch { return setMsg('File non valido.'); } ask({ title: 'Importa backup', ok: 'Importa', text: 'I dati attuali verranno sostituiti con quelli del backup. Continuare?', onOk: async () => setMsg((await importData(obj)) || 'Backup importato.') }); };
    r.readAsText(f);
  };
  return (
    <div>
      <section className="card shero">
        <span className="avatar">{(email[0] || '?').toUpperCase()}</span>
        <div className="grow"><b>{email.split('@')[0]}</b><span className="muted small">{email}</span>
          <div className="smini"><span><b>{allGrades.length}</b> voti</span><span><b>{subjects.length}</b> materie</span><span><b>{events.length}</b> verifiche</span></div></div>
        <button className="btn ghost sm" onClick={signOut}><LogOut size={15} />Esci</button>
      </section>
      <nav className="stabs">{TABS.map(([k, l, I]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setMsg(''); }}><I size={17} /><span>{l}</span></button>)}</nav>
      <div key={tab} className="stab">
        {tab === 'look' && (<>
          <Group title="Tema">
            <Row col><div className="seg three">{[['dark', 'Scuro', Moon], ['light', 'Chiaro', Sun], ['auto', 'Automatico', Monitor]].map(([k, l, I]) => <button key={k} className={theme === k ? 'on' : ''} onClick={() => pick('mv-theme', k)}><I size={16} />{l}</button>)}</div></Row>
          </Group>
          <Group title="Colore principale">
            <Row col><div className="ctiles">{Object.entries(ACCENTS).map(([k, [c]]) => <button key={k} className={`ctile ${accent === k ? 'on' : ''}`} onClick={() => pick('mv-accent', k)}><i style={{ background: c }}>{accent === k && <Check size={18} />}</i>{k}</button>)}</div></Row>
          </Group>
          <Group title="Atmosfera">
            <Row icon={Snowflake} title="Tema stagionale" desc="Foglie, neve, petali o scintille sullo sfondo." col><div className="chiprow">{[['auto', 'Automatico'], ['off', 'Spento'], ['autunno', 'Autunno'], ['inverno', 'Inverno'], ['primavera', 'Primavera'], ['estate', 'Estate'], ['natale', 'Natale']].map(([k, l]) => <button key={k} className={getPref('mv-season', 'auto') === k ? 'on' : ''} onClick={() => pick('mv-season', k)}>{l}</button>)}</div></Row>
            <Row icon={Waves} title="Sfondo che reagisce" desc="I colori dietro le pagine cambiano con la tua media."><Switch on={flag('mv-mood')} onChange={(v) => setFlag('mv-mood', v)} label="Sfondo che reagisce" /></Row>
          </Group>
          <Group title="Suoni e vibrazione">
            <Row icon={Volume2} title="Suoni" desc="Un tocco leggero e una melodia per i voti alti."><Switch on={flag('mv-sound')} onChange={(v) => setFlag('mv-sound', v)} label="Suoni" /></Row>
            <Row icon={Vibrate} title="Vibrazione" desc="Funziona solo su Android."><Switch on={flag('mv-vibe')} onChange={(v) => setFlag('mv-vibe', v)} label="Vibrazione" /></Row>
            <Row title="Prova l'effetto"><button className="btn ghost sm" onClick={() => sfx('high')}>Prova</button></Row>
          </Group>
          <Group title="Dashboard">
            <Row icon={LayoutDashboard} title="Ripristina la disposizione" desc="Rimette i blocchi come all'inizio."><button className="btn ghost sm" onClick={() => { try { localStorage.removeItem('mv-dash'); } catch { /* ok */ } setMsg('Dashboard ripristinata.'); }}><RotateCcw size={15} />Ripristina</button></Row>
          </Group>
        </>)}
        {tab === 'school' && (<>
          <Group title="Anno scolastico">
            <Row col title="Come divide l'anno la tua scuola?" desc={mode === 'quad' ? '1° quadrimestre: settembre–gennaio. 2° quadrimestre: febbraio–agosto.' : 'Trimestre: settembre–dicembre. Pentamestre: gennaio–agosto.'}>
              <div className="seg"><button className={mode === 'quad' ? 'on' : ''} onClick={() => setMode('quad')}>Quadrimestri</button><button className={mode === 'tri' ? 'on' : ''} onClick={() => setMode('tri')}>Trimestre + pentamestre</button></div></Row>
          </Group>
          <Group title="Le tue materie">
            <Row col><form className="row" onSubmit={add}><input className="grow" placeholder="Nuova materia" value={name} onChange={(e) => setName(e.target.value)} /><button className="btn" type="submit">Aggiungi</button></form>{err && <p className="err">{err}</p>}</Row>
            {subjects.map((s) => edit === s.id ? (
              <div key={s.id} className="srow col"><div className="editbox">
                <input autoFocus value={ed.name} onChange={(e) => setEd({ ...ed, name: e.target.value })} />
                <div className="swatches">{COLORS.map((c) => <button key={c} type="button" className={`sw ${ed.color === c ? 'on' : ''}`} style={{ background: c }} onClick={() => setEd({ ...ed, color: c })} aria-label={`Colore ${c}`} />)}</div>
                <div className="icopick">{Object.entries(ICONS).map(([k, I]) => <button key={k} type="button" className={ed.icon === k ? 'on' : ''} onClick={() => setEd({ ...ed, icon: k })} aria-label={k}><I size={18} /></button>)}</div>
                {eerr && <p className="err">{eerr}</p>}
                <div className="row"><button className="btn" onClick={save}>Salva</button><button className="btn ghost" onClick={() => { setEdit(null); setEerr(''); }}>Annulla</button></div></div></div>
            ) : (
              <div key={s.id} className="srow"><SubjIcon s={s} /><div className="stext"><b>{s.name}</b><span>{allGrades.filter((g) => g.subjectId === s.id).length} voti</span></div>
                <div className="row"><button className="icon-btn" onClick={() => { setEdit(s.id); setEd({ name: s.name, color: s.color, icon: s.icon }); setEerr(''); }} aria-label="Modifica materia"><Pencil size={17} /></button><button className="icon-btn red" onClick={() => del(s)} aria-label="Elimina materia"><Trash2 size={17} /></button></div></div>
            ))}
          </Group>
        </>)}
        {tab === 'notif' && <PushCard />}
        {tab === 'data' && (<>
          <Group title="Il tuo anno">
            <Row icon={Sparkles} title="Il tuo Wrapped" desc="La storia dei tuoi voti, da condividere."><button className="btn sm" onClick={openWrapped}>Guarda</button></Row>
          </Group>
          <Group title="Pagella">
            <Row icon={FileText} title="Pagella in PDF" desc={`Voti arrotondati per ${PERIODS[mode].full[0]} e ${PERIODS[mode].full[1]}.`}><button className="btn sm" onClick={() => makePagella({ subjects, grades: allGrades, mode, email })}>Scarica</button></Row>
          </Group>
          <Group title="Backup">
            <Row icon={Download} title="Esporta backup" desc="Un file con voti, materie e verifiche."><button className="btn ghost sm" onClick={exp}>Esporta</button></Row>
            <Row icon={Upload} title="Importa backup" desc="Sostituisce i dati attuali."><button className="btn ghost sm" onClick={() => file.current.click()}>Importa</button></Row>
          </Group>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={imp} />
        </>)}
        {msg && <p className="muted smsg">{msg}</p>}
      </div>
    </div>
  );
}
