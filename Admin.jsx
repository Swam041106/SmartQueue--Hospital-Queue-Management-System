import { useState } from 'react';
import { api } from '../api.js';
import { btn, btn2, Card, Err, inp, Stat, Tabs, today, usePoll } from '../ui.jsx';
const Th = ({ h }) => <thead><tr className="text-left text-slate-500 border-b">{h.map((x) => <th key={x} className="py-2 pr-3 font-medium">{x}</th>)}</tr></thead>;
const Scroll = ({ children }) => <div className="overflow-x-auto"><table className="w-full text-sm">{children}</table></div>;
function useForm(init, path, reload) {
  const [f, setF] = useState(init), [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => { e.preventDefault(); setErr(''); try { await api(path, { method: 'POST', body: f }); setF(init); reload(); } catch (x) { setErr(x.message); } };
  return { f, set, submit, err };
}
function Hospitals() {
  const [rows, load] = usePoll(() => api('/admin/hospitals'), 0);
  const { f, set, submit, err } = useForm({ name: '', city: '', address: '', phone: '' }, '/admin/hospitals', () => load());
  return (<div className="space-y-4"><Card><form onSubmit={submit} className="grid sm:grid-cols-5 gap-2">
    <input className={inp} placeholder="Hospital name" value={f.name} onChange={set('name')} required /><input className={inp} placeholder="City" value={f.city} onChange={set('city')} required />
    <input className={inp} placeholder="Address" value={f.address} onChange={set('address')} /><input className={inp} placeholder="Phone" value={f.phone} onChange={set('phone')} /><button className={btn}>Add hospital</button></form><Err m={err} /></Card>
    <Card><Scroll><Th h={['Name', 'City', 'Active', '']} /><tbody>{(rows || []).map((h) => <tr key={h.id} className="border-b"><td className="py-2">{h.name}</td><td>{h.city}</td><td>{h.is_active ? 'Yes' : 'No'}</td>
      <td><button className={btn2} onClick={() => api('/admin/hospitals/' + h.id, { method: 'PUT', body: { is_active: !h.is_active } }).then(load)}>{h.is_active ? 'Deactivate' : 'Activate'}</button></td></tr>)}</tbody></Scroll></Card></div>);
}
function Services() {
  const [rows, load] = usePoll(() => api('/admin/services'), 0);
  const [hs] = usePoll(() => api('/admin/hospitals'), 0);
  const { f, set, submit, err } = useForm({ hospital_id: '', name: '', description: '', avg_service_mins: 10, daily_token_limit: 100 }, '/admin/services', () => load());
  return (<div className="space-y-4"><Card><form onSubmit={submit} className="grid sm:grid-cols-3 gap-2">
    <select className={inp} value={f.hospital_id} onChange={set('hospital_id')} required><option value="">Hospital…</option>{(hs || []).map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select>
    <input className={inp} placeholder="Service (e.g. Cardiology OPD)" value={f.name} onChange={set('name')} required /><input className={inp} placeholder="Description" value={f.description} onChange={set('description')} />
    <input className={inp} type="number" min="1" title="Avg minutes per patient" placeholder="Avg mins/patient" value={f.avg_service_mins} onChange={set('avg_service_mins')} />
    <input className={inp} type="number" min="1" placeholder="Daily token limit" value={f.daily_token_limit} onChange={set('daily_token_limit')} /><button className={btn}>Add service</button></form><Err m={err} /></Card>
    <Card><Scroll><Th h={['Service', 'Hospital', 'Mins', 'Limit', 'Active', '']} /><tbody>{(rows || []).map((s) => <tr key={s.id} className="border-b"><td className="py-2">{s.name}</td><td>{s.hospital_name}</td><td>{s.avg_service_mins}</td><td>{s.daily_token_limit}</td><td>{s.is_active ? 'Yes' : 'No'}</td>
      <td><button className={btn2} onClick={() => api('/admin/services/' + s.id, { method: 'PUT', body: { is_active: !s.is_active } }).then(load)}>{s.is_active ? 'Deactivate' : 'Activate'}</button></td></tr>)}</tbody></Scroll></Card></div>);
}
function Users() {
  const [rows, load] = usePoll(() => api('/admin/users'), 0);
  const [svc] = usePoll(() => api('/admin/services'), 0);
  const [asg, loadA] = usePoll(() => api('/admin/assignments'), 0);
  const { f, set, submit, err } = useForm({ name: '', email: '', password: '', role: 'staff' }, '/admin/users', () => load());
  const [a, setA] = useState({ user_id: '', service_id: '' }), [e2, setE2] = useState('');
  const patch = (u, body) => api('/admin/users/' + u.id, { method: 'PATCH', body }).then(load).catch((x) => setE2(x.message));
  const assign = async (e) => { e.preventDefault(); setE2(''); try { await api('/admin/assignments', { method: 'POST', body: a }); loadA(); } catch (x) { setE2(x.message); } };
  const staff = (rows || []).filter((u) => u.role === 'staff');
  return (<div className="space-y-4">
    <Card><h3 className="font-semibold mb-2">Create staff / admin account</h3><form onSubmit={submit} className="grid sm:grid-cols-5 gap-2">
      <input className={inp} placeholder="Name" value={f.name} onChange={set('name')} required /><input className={inp} type="email" placeholder="Email" value={f.email} onChange={set('email')} required />
      <input className={inp} type="password" minLength={8} placeholder="Password" value={f.password} onChange={set('password')} required />
      <select className={inp} value={f.role} onChange={set('role')}><option>staff</option><option>admin</option></select><button className={btn}>Create</button></form><Err m={err} /></Card>
    <Card><h3 className="font-semibold mb-2">Assign staff to a service counter</h3><form onSubmit={assign} className="grid sm:grid-cols-3 gap-2">
      <select className={inp} value={a.user_id} onChange={(e) => setA({ ...a, user_id: e.target.value })} required><option value="">Staff…</option>{staff.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
      <select className={inp} value={a.service_id} onChange={(e) => setA({ ...a, service_id: e.target.value })} required><option value="">Service…</option>{(svc || []).map((s) => <option key={s.id} value={s.id}>{s.hospital_name} — {s.name}</option>)}</select><button className={btn}>Assign</button></form>
      <Err m={e2} /><div className="mt-3 flex flex-wrap gap-2">{(asg || []).map((x) => <span key={x.user_id + '-' + x.service_id} className="text-xs bg-slate-100 rounded-full px-3 py-1">{x.staff_name} → {x.service_name}
        <button className="ml-2 text-rose-600" onClick={() => api(`/admin/assignments/${x.user_id}/${x.service_id}`, { method: 'DELETE' }).then(loadA)}>✕</button></span>)}</div></Card>
    <Card><Scroll><Th h={['Name', 'Email', 'Role', 'Active', '']} /><tbody>{(rows || []).map((u) => <tr key={u.id} className="border-b"><td className="py-2">{u.name}</td><td>{u.email}</td>
      <td><select className="border rounded px-1" value={u.role} onChange={(e) => patch(u, { role: e.target.value })}><option>patient</option><option>staff</option><option>admin</option></select></td><td>{u.is_active ? 'Yes' : 'No'}</td>
      <td><button className={btn2} onClick={() => patch(u, { is_active: !u.is_active })}>{u.is_active ? 'Disable' : 'Enable'}</button></td></tr>)}</tbody></Scroll></Card></div>);
}
function Reports() {
  const [r, setR] = useState({ from: today(), to: today() });
  const [d, load, err] = usePoll(() => api(`/admin/reports?from=${r.from}&to=${r.to}`), 0, [r.from, r.to]);
  return (<div className="space-y-4">
    {d && <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">{Object.entries(d.totals).map(([k, v]) => <Stat key={k} label={k} value={v} />)}</div>}
    <Card><div className="flex gap-2 items-center flex-wrap mb-3">From <input type="date" className={inp + ' !w-auto'} value={r.from} onChange={(e) => setR({ ...r, from: e.target.value })} />
      to <input type="date" className={inp + ' !w-auto'} value={r.to} onChange={(e) => setR({ ...r, to: e.target.value })} /><button className={btn2} onClick={load}>Refresh</button></div><Err m={err} />
      <Scroll><Th h={['Hospital', 'Service', 'Total', 'Served', 'Skipped', 'Absent', 'Cancelled', 'Walk-ins', 'Avg consult (min)', 'Avg walk-in wait (min)']} /><tbody>
        {(d ? d.rows : []).map((x, i) => <tr key={i} className="border-b"><td className="py-2">{x.hospital}</td><td>{x.service}</td><td>{x.total}</td><td>{x.served}</td><td>{x.skipped}</td><td>{x.absent}</td><td>{x.cancelled}</td><td>{x.walkins}</td><td>{x.avg_service_mins ?? '—'}</td><td>{x.avg_walkin_wait_mins ?? '—'}</td></tr>)}</tbody></Scroll>
      {d && !d.rows.length && <p className="text-sm text-slate-500 mt-2">No appointments in this range.</p>}</Card></div>);
}
export default function Admin() {
  const [tab, setTab] = useState(
  () => new URLSearchParams(window.location.search).get('tab') || 'reports'
);
  return (<><Tabs tab={tab} setTab={setTab} tabs={[['reports', 'Reports'], ['hospitals', 'Hospitals'], ['services', 'Services'], ['users', 'Users & staff']]} />
    {tab === 'reports' && <Reports />}{tab === 'hospitals' && <Hospitals />}{tab === 'services' && <Services />}{tab === 'users' && <Users />}</>);
}
