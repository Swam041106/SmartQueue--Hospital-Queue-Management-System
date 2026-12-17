import { useState } from 'react';
import { api } from '../api.js';
import { btn, btnW, btn2, Card, Err, inp, Stat, usePoll } from '../ui.jsx';
export default function Staff() {
  const [services, , e0] = usePoll(() => api('/staff/services'), 0);
  const [sid, setSid] = useState(''), [err, setErr] = useState(''), [w, setW] = useState({ name: '', phone: '' });
  const id = sid || (services && services[0] && services[0].id) || '';
  const [data, load, e1] = usePoll(() => (id ? api('/staff/queue/' + id) : Promise.resolve(null)), 4000, [id]);
  const run = async (fn) => { setErr(''); try { await fn(); await load(); } catch (e) { setErr(e.message); } };
  const called = data && data.active.find((a) => a.status === 'called');
  const waiting = data ? data.active.filter((a) => a.status === 'waiting') : [];
  const mark = (a, status) => run(() => api(`/staff/appointments/${a.id}/status`, { method: 'POST', body: { status } }));
  if (services && !services.length) return <p className="text-stone-500">You are not assigned to any service yet. Ask an admin to assign you.</p>;
  return (<div className="space-y-4">
    <select className={inp} value={id} onChange={(e) => setSid(e.target.value)}>{(services || []).map((s) => <option key={s.id} value={s.id}>{s.hospital_name} — {s.name}</option>)}</select>
    <Err m={err || e0 || e1} />
    {data && <>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-sm">
        {[['Waiting', waiting.length], ['Served', data.counts.served || 0], ['Skipped', data.counts.skipped || 0], ['Absent', data.counts.absent || 0]].map(([l, v]) => <Stat key={l} label={l} value={v} />)}
      </div>
      <Card className="!bg-gradient-to-br !from-orange-500 !to-rose-500 !border-0 text-white">
  <p className="text-xs tracking-widest font-bold text-orange-100">NOW SERVING</p>
  {called ? <><p className="text-5xl font-extrabold text-white">#{called.token_number} <span className="text-xl font-bold text-orange-50">{called.patient_name}</span></p>
    <div className="flex gap-2 mt-3 flex-wrap"><button className={btnW} onClick={() => mark(called, 'served')}>Mark served</button>
      <button className={btnW} onClick={() => mark(called, 'skipped')}>Skip</button><button className={btnW} onClick={() => mark(called, 'absent')}>Absent</button></div></>
    : <><p className="text-orange-50 mb-3">No patient at the counter.</p><button className={btnW} disabled={!waiting.length} onClick={() => run(() => api('/staff/call-next', { method: 'POST', body: { service_id: Number(id) } }))}>Call next token</button></>}
</Card>
      <Card>
        <h3 className="font-semibold mb-2">Add walk-in patient</h3>
        <form className="flex gap-2 flex-wrap" onSubmit={(e) => { e.preventDefault(); run(async () => { const a = await api('/staff/walkin', { method: 'POST', body: { service_id: Number(id), ...w } }); setW({ name: '', phone: '' }); alert('Token #' + a.token_number); }); }}>
          <input className={inp + ' sm:!w-56'} placeholder="Patient name" value={w.name} onChange={(e) => setW({ ...w, name: e.target.value })} required />
          <input className={inp + ' sm:!w-40'} placeholder="Phone" value={w.phone} onChange={(e) => setW({ ...w, phone: e.target.value })} />
          <button className={btn}>Issue token</button></form>
      </Card>
      <Card>
        <h3 className="font-semibold mb-2">Waiting list</h3>
        {!waiting.length && <p className="text-sm text-stone-500">Nobody waiting.</p>}
        {waiting.map((a) => <div key={a.id} className="flex items-center justify-between py-2 border-t first:border-0 text-sm gap-2">
          <span className="font-bold w-12">#{a.token_number}</span><span className="flex-1">{a.patient_name} {a.appt_type === 'walkin' && <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-violet-100 text-violet-800">Walk-in</span>} <span className="text-slate-400">{a.phone}</span></span>
          <button className={btn2} onClick={() => mark(a, 'skipped')}>Skip</button><button className={btn2} onClick={() => mark(a, 'absent')}>Absent</button></div>)}
      </Card></>}
  </div>);
}
