import { useEffect, useState } from 'react';
import { Bell, CalendarClock, Sun, CheckCircle2, Clock, Send } from 'lucide-react';
import { supabase } from './supabase';
import { useStore } from './store.jsx';
import { VAPID, pushSupported, getSub, enablePush, disablePush, sendTest } from './push';
import { Switch, Row, Group } from './Switch.jsx';

const DEF = { notify_before: true, notify_same: true, notify_after: true, notify_time: '07:00' };

export default function PushCard() {
  const { session } = useStore();
  const [on, setOn] = useState(false); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(''); const [p, setP] = useState(DEF);
  const ok = pushSupported() && VAPID;
  const loadPrefs = async () => {
    const s = await getSub(); if (!s) return;
    const { data } = await supabase.from('push_subs').select('notify_before,notify_same,notify_after,notify_time').eq('endpoint', s.endpoint).maybeSingle();
    if (data) setP(data);
  };
  useEffect(() => {
    if (!ok) return;
    getSub().then((s) => { const v = !!s && Notification.permission === 'granted'; setOn(v); if (v) loadPrefs(); }).catch(() => {});
  }, [ok]);
  const run = (fn) => async () => { setBusy(true); setMsg(''); try { await fn(); } catch (e) { setMsg(e.message || 'Operazione non riuscita.'); } setBusy(false); };
  const toggle = run(async () => { if (on) { await disablePush(); setOn(false); } else { await enablePush(); setOn(true); await loadPrefs(); } });
  const test = run(async () => setMsg(await sendTest(session.access_token)));
  const save = async (n) => {
    setP(n);
    if (!n.notify_before && !n.notify_same && !n.notify_after) return setMsg('Scegli almeno un momento per la notifica.');
    if (!/^\d\d:\d\d$/.test(n.notify_time)) return;
    const s = await getSub();
    const { error } = await supabase.from('push_subs').update(n).eq('endpoint', s.endpoint);
    setMsg(error ? error.message : 'Preferenze salvate.');
  };
  return (
    <>
      <Group title="Questo dispositivo">
        <Row icon={Bell} title="Notifiche sulle verifiche" desc={ok ? (on ? 'Attive su questo dispositivo.' : 'Spente: attivale per ricevere gli avvisi.') : 'Non disponibili qui.'}>
          {ok && <Switch on={on} disabled={busy} onChange={() => toggle()} label="Notifiche" />}
        </Row>
        {!pushSupported() && <Row col><p className="muted small">Su iPhone le notifiche funzionano solo dopo aver aggiunto l'app alla schermata Home (iOS 16.4 o successivo): apri l'app dalla Home e torna qui.</p></Row>}
        {pushSupported() && !VAPID && <Row col><p className="err">Chiave notifiche mancante: aggiungi VAPID_PUBLIC_KEY su Vercel.</p></Row>}
      </Group>
      {ok && on && (
        <>
          <Group title="Quando avvisarmi">
            <Row icon={CalendarClock} title="Il giorno prima" desc="Un promemoria la sera o la mattina prima."><Switch on={p.notify_before} onChange={(v) => save({ ...p, notify_before: v })} label="Giorno prima" /></Row>
            <Row icon={Sun} title="Il giorno stesso" desc="Il mattino della verifica."><Switch on={p.notify_same} onChange={(v) => save({ ...p, notify_same: v })} label="Giorno stesso" /></Row>
            <Row icon={CheckCircle2} title="Il giorno dopo" desc="Per ricordarti di registrare il voto."><Switch on={p.notify_after} onChange={(v) => save({ ...p, notify_after: v })} label="Giorno dopo" /></Row>
            <Row icon={Clock} title="A che ora" desc="Orario italiano."><input className="stime" type="time" value={p.notify_time} onChange={(e) => save({ ...p, notify_time: e.target.value })} /></Row>
          </Group>
          <Group title="Controllo">
            <Row icon={Send} title="Notifica di prova" desc="Controlla che tutto funzioni."><button className="btn ghost sm" onClick={() => test()} disabled={busy}>Invia</button></Row>
          </Group>
        </>
      )}
      {msg && <p className="muted smsg">{msg}</p>}
    </>
  );
}
