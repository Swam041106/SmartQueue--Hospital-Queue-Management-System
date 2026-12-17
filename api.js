// All server calls go through here. Set VITE_API_URL for production (e.g. https://api.example.com/api/v1).
const BASE = import.meta.env.VITE_API_URL || '/api/v1';
export async function api(path, { method = 'GET', body } = {}) {
  const t = localStorage.getItem('token');
  const res = await fetch(BASE + path, {
    method, headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}
