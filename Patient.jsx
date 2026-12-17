import { useState } from 'react';
import { api } from '../api.js';
import { Badge, btn, btn2, Card, DeptIcon, Err, inp, Ok, Tabs, today, usePoll } from '../ui.jsx';
const Chip = ({ c, children }) => <span className={`${c} rounded-full px-3 py-1 text-xs font-semibold`}>{children}</span>;

function ServiceRow({ s, onBooked }) {
  const [date, setDate] = useState(today()), [msg, setMsg] = useState(''), [err, setErr] = useState('');
  const [q] = usePoll(() => api('/queue/' + s.id), 5000, [s.id]);
  const book = async () => {
    setErr(''); setMsg('');
    try { const a = await api('/appointments', { method: 'POST', body: { service_id: s.id, date } }); setMsg(`Booked! Your token is #${a.token_number}`); onBooked(); } catch (e) { setErr(e.message); }
  };
  return (
    <Card className="hover:shadow-md transition">
      <div className="flex gap-3 items-center">
        <DeptIcon name={s.name} />
        <div className="min-w-0"><h3 className="font-extrabold text-lg leading-tight">{s.name}</h3><p className="text-sm text-stone-500">🏥 {s.hospital_name} · {s.city}</p></div>
      </div>
      {s.description && <p className="text-sm text-stone-500 mt-2">{s.description}</p>}
      {q && <div className="flex flex-wrap gap-2 mt-3">
        <Chip c="bg-blue-50 text-blue-800">Now serving: <b>{q.serving ? '#' + q.serving : '—'}</b></Chip>
        <Chip c="bg-amber-50 text-amber-800">{q.waiting} waiting</Chip>
        <Chip c="bg-emerald-50 text-emerald-800">~{q.estimated_wait_mins} min wait today</Chip></div>}
      <div className="flex gap-2 mt-4 items-center flex-wrap">
        <input type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value)} className={inp + ' !w-auto'} />
        <button className={btn} onClick={book}>Book token</button>
      </div>
      <Ok m={msg} /><Err m={err} />
    </Card>);
}
function Find({ onBooked }) {
  const [q, setQ] = useState('');
  const [list, , err] = usePoll(() => api('/services?q=' + encodeURIComponent(q)), 0, [q]);
  return (<div className="space-y-4">
    <div className="relative"><span className="absolute left-3 top-2.5">🔍</span>
      <input className={inp + ' !pl-9 !py-3 !text-base !rounded-2xl shadow-sm'} placeholder="Search hospital, city or department (e.g. Cardiology)…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
    <Err m={err} />
    {list && !list.length && <p className="text-stone-500 text-sm">No services found. Ask your admin to add hospitals and services.</p>}
    <div className="grid md:grid-cols-2 gap-4">{(list || []).map((s) => <ServiceRow key={s.id} s={s} onBooked={onBooked} />)}</div>
  </div>);
}
function Mine({ reloadKey }) {
  const [list, load, err] = usePoll(() => api('/appointments/mine'), 5000, [reloadKey]);
  const [resch, setResch] = useState(null), [date, setDate] = useState(today()), [msg, setMsg] = useState('');
  const act = async (fn) => { setMsg(''); try { await fn(); setResch(null); load(); } catch (e) { setMsg(e.message); } };
  return (<div className="space-y-4"><Err m={err || msg} />
    {list && !list.length && <p className="text-stone-500 text-sm">No tokens yet. Find a department and book one.</p>}
    {(list || []).map((a) => {
      const done = !['waiting', 'called'].includes(a.status);
      return (
        <div key={a.id} className={`flex rounded-2xl overflow-hidden bg-white border border-orange-100 shadow-sm shadow-orange-100 ${done ? 'opacity-70' : ''}`}>
          <div className={`px-5 py-4 flex flex-col items-center justify-center min-w-[92px] text-white ${done ? 'bg-stone-400' : 'bg-gradient-to-b from-orange-500 to-rose-500'}`}>
            <p className="text-[10px] tracking-widest font-bold opacity-80">TOKEN</p><p className="text-4xl font-extrabold">{a.token_number}</p></div>
          <div className="flex-1 p-4 border-l-2 border-dashed border-orange-200 min-w-0">
            <div className="flex justify-between gap-2 items-start"><div><p className="font-extrabold leading-tight">{a.service_name}</p><p className="text-sm text-stone-500">{a.hospital_name} · {a.appt_date}</p></div><Badge s={a.status} /></div>
            {a.status === 'waiting' && <div className="flex flex-wrap gap-2 mt-3 text-xs font-semibold">
              <span className="bg-blue-50 text-blue-800 rounded-full px-3 py-1">Now serving {a.serving ? '#' + a.serving : '—'}</span>
              <span className="bg-amber-50 text-amber-800 rounded-full px-3 py-1">{a.ahead} ahead of you</span>
              <span className="bg-emerald-50 text-emerald-800 rounded-full px-3 py-1">~{a.estimated_wait_mins} min</span></div>}
            {a.status === 'called' && <p className="mt-3 font-bold text-blue-700">🔔 It is your turn. Please go to the counter.</p>}
            {a.status === 'waiting' && <div className="flex gap-2 mt-3 flex-wrap items-center">
              <button className={btn2} onClick={() => confirm('Cancel this token?') && act(() => api(`/appointments/${a.id}/cancel`, { method: 'POST' }))}>Cancel</button>
              {resch === a.id ? <>
                <input type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value)} className={inp + ' !w-auto'} />
                <button className={btn} onClick={() => act(() => api(`/appointments/${a.id}/reschedule`, { method: 'POST', body: { date } }))}>Confirm</button></>
                : <button className={btn2} onClick={() => setResch(a.id)}>Reschedule</button>}
            </div>}
          </div>
        </div>);
    })}
  </div>);
}
function Notifs() {
  const [list, load, err] = usePoll(() => api('/notifications'), 8000);
  return (<div className="space-y-3"><Err m={err} />
    <button className={btn2} onClick={() => api('/notifications/read-all', { method: 'POST' }).then(load)}>Mark all read</button>
    {list && !list.length && <p className="text-stone-500 text-sm">No notifications yet.</p>}
    {(list || []).map((n) => <Card key={n.id} className={`flex gap-3 ${n.is_read ? 'opacity-60' : '!border-orange-300 !bg-orange-50/50'}`}>
      <div className="text-xl">{n.is_read ? '✉️' : '🔔'}</div><div><p className="font-bold text-sm">{n.title}</p><p className="text-sm">{n.message}</p><p className="text-xs text-stone-400 mt-1">{new Date(n.created_at).toLocaleString()}</p></div></Card>)}
  </div>);
}
export default function Patient() {
  const [tab, setTab] = useState(() => new URLSearchParams(window.location.search).get('tab') || 'find'), [k, setK] = useState(0);
  const [n] = usePoll(() => api('/notifications'), 8000);
  const unread = (n || []).filter((x) => !x.is_read).length;
  return (<>
    <h2 className="text-2xl font-extrabold mb-4">Hello 👋 How can we help today?</h2>
    <Tabs tab={tab} setTab={setTab} tabs={[['find', '🔍 Find & book'], ['mine', '🎫 My tokens'], ['notif', `🔔 Notifications${unread ? ` (${unread})` : ''}`]]} />
    {tab === 'find' && <Find onBooked={() => setK(k + 1)} />}
    {tab === 'mine' && <Mine reloadKey={k} />}
    {tab === 'notif' && <Notifs />}
  </>);
}
