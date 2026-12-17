import { useCallback, useEffect, useState } from 'react';
export const btn = 'px-4 py-2 rounded-xl bg-orange-600 text-white text-sm font-bold shadow-sm hover:bg-orange-700 active:scale-95 disabled:opacity-50 transition';
export const btnW = 'px-4 py-2 rounded-xl bg-white text-orange-700 text-sm font-bold shadow-sm hover:bg-orange-50 active:scale-95 disabled:opacity-50 transition';
export const btn2 = 'px-4 py-2 rounded-xl bg-white border border-stone-300 text-stone-700 text-sm font-semibold hover:bg-orange-50 hover:border-orange-300 disabled:opacity-50 transition';
export const inp = 'border border-stone-300 rounded-xl px-3 py-2 text-sm w-full bg-white placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400';
export const Card = ({ children, className = '' }) => <div className={`bg-white rounded-2xl border border-orange-100 shadow-sm shadow-orange-100 p-4 ${className}`}>{children}</div>;
export const Err = ({ m }) => (m ? <p className="text-sm text-rose-600 mt-1 font-semibold">{m}</p> : null);
export const Ok = ({ m }) => (m ? <p className="text-sm text-emerald-600 mt-1 font-semibold">{m}</p> : null);
export const today = () => new Date().toLocaleDateString('en-CA');
export const Tabs = ({ tabs, tab, setTab }) => (
  <div className="flex gap-2 overflow-x-auto mb-5 pb-1">
    {tabs.map(([k, label]) => <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition ${tab === k ? 'bg-orange-600 text-white shadow' : 'bg-white text-stone-600 border border-stone-200 hover:bg-orange-50'}`}>{label}</button>)}
  </div>);
const colors = { waiting: 'bg-amber-100 text-amber-800', called: 'bg-blue-100 text-blue-800', served: 'bg-emerald-100 text-emerald-800', skipped: 'bg-orange-100 text-orange-800', absent: 'bg-rose-100 text-rose-800', cancelled: 'bg-stone-200 text-stone-600' };
export const Badge = ({ s }) => <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${colors[s] || 'bg-stone-100'}`}>{s}</span>;
const stat = { waiting: 'bg-amber-50 text-amber-700', served: 'bg-emerald-50 text-emerald-700', skipped: 'bg-orange-50 text-orange-700', absent: 'bg-rose-50 text-rose-700', patients: 'bg-blue-50 text-blue-700', staff: 'bg-violet-50 text-violet-700', hospitals: 'bg-pink-50 text-pink-700', services: 'bg-lime-50 text-lime-700' };
export const Stat = ({ label, value }) => (
  <div className={`rounded-2xl p-4 text-center ${stat[label.toLowerCase()] || 'bg-stone-100 text-stone-700'}`}><p className="text-3xl font-extrabold">{value}</p><p className="text-sm font-semibold capitalize opacity-80">{label}</p></div>);
const icons = [['cardio', '❤️', 'bg-rose-100'], ['ortho', '🦴', 'bg-amber-100'], ['paed', '🧒', 'bg-blue-100'], ['gynae', '🤰', 'bg-pink-100'], ['derma', '🧴', 'bg-yellow-100'], ['ent', '👂', 'bg-purple-100'],
  ['ophthal', '👁️', 'bg-indigo-100'], ['neuro', '🧠', 'bg-fuchsia-100'], ['gastro', '🍽️', 'bg-orange-100'], ['uro', '💧', 'bg-blue-100'], ['pulmo', '🫁', 'bg-red-100'], ['psych', '🧘', 'bg-violet-100'],
  ['dental', '🦷', 'bg-stone-100'], ['patho', '🧪', 'bg-lime-100'], ['radio', '🩻', 'bg-stone-200'], ['onco', '🎗️', 'bg-pink-100'], ['general', '🩺', 'bg-emerald-100']];
export function DeptIcon({ name }) {
  const [, e, c] = icons.find(([k]) => name.toLowerCase().includes(k)) || [0, '🏥', 'bg-orange-100'];
  return <div className={`${c} w-12 h-12 rounded-2xl grid place-items-center text-2xl shrink-0`}>{e}</div>;
}
// Loads data now and re-loads every `ms` milliseconds (live queue). ms=0 -> load once.
export function usePoll(fn, ms = 5000, deps = []) {
  const [data, setData] = useState(null), [err, setErr] = useState('');
  const load = useCallback(() => fn().then((d) => { setData(d); setErr(''); }).catch((e) => setErr(e.message)), deps); // eslint-disable-line
  useEffect(() => { load(); if (!ms) return; const t = setInterval(load, ms); return () => clearInterval(t); }, [load, ms]);
  return [data, load, err];
}
