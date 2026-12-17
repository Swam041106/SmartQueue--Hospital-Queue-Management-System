import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import { btn, Card, Err, inp } from '../ui.jsx';
const perks = [['🎫', 'Book a token', 'Pick a hospital and department in seconds', 'bg-rose-100'], ['⏱️', 'Live queue', 'See who is being served right now', 'bg-amber-100'], ['🔔', 'Get notified', 'We alert you when your turn is near', 'bg-emerald-100']];
export default function Login() {
  const { login } = useAuth();
  const [mode, setMode] = useState('login'), [f, setF] = useState({ name: '', email: '', phone: '', password: '' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await login(mode === 'login' ? '/auth/login' : '/auth/register', f); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div className="rounded-3xl bg-gradient-to-br from-amber-100 via-orange-100 to-rose-100 p-6 sm:p-10 grid md:grid-cols-2 gap-8 items-center mt-2">
      <div>
        <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight text-stone-800">Skip the <span className="text-orange-600">waiting room.</span></h1>
        <p className="text-stone-600 mt-3 text-lg">Book your token online, follow the queue live and walk in only when it is your turn.</p>
        <div className="mt-6 space-y-3">{perks.map(([e, t, d, c]) => (
          <div key={t} className="flex items-center gap-3"><div className={`${c} w-11 h-11 rounded-2xl grid place-items-center text-xl`}>{e}</div><div><p className="font-bold leading-tight">{t}</p><p className="text-sm text-stone-600">{d}</p></div></div>))}</div>
      </div>
      <Card className="!border-0 !shadow-xl !shadow-orange-200/60">
        <div className="flex mb-4 bg-orange-50 rounded-xl p-1 text-sm font-bold">
          {['login', 'register'].map((m) => <button key={m} onClick={() => setMode(m)} className={`flex-1 py-2 rounded-lg transition ${mode === m ? 'bg-white shadow text-orange-700' : 'text-stone-500'}`}>{m === 'login' ? 'Login' : 'Patient sign-up'}</button>)}
        </div>
        <form onSubmit={submit} className="space-y-3">
          {mode === 'register' && <><input className={inp} placeholder="Full name" value={f.name} onChange={set('name')} required />
            <input className={inp} placeholder="Phone (optional)" value={f.phone} onChange={set('phone')} /></>}
          <input className={inp} type="email" placeholder="Email" value={f.email} onChange={set('email')} required />
          <input className={inp} type="password" placeholder="Password (min 8 characters)" minLength={8} value={f.password} onChange={set('password')} required />
          <Err m={err} />
          <button className={btn + ' w-full !py-2.5'} disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Login' : 'Create account'}</button>
        </form>
      </Card>
    </div>);
}
