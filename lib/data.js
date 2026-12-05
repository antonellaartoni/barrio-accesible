// Capa de datos. Si hay credenciales de Supabase usa la base real;
// si no, funciona en "modo demo" guardando todo en este navegador.
import { createClient } from '@supabase/supabase-js';
import { BASE } from './base';

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const sb = URL && KEY ? createClient(URL, KEY) : null;
export const DEMO = !sb;

// ---------- modo demo (localStorage)
const ls = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const today = () => new Date().toISOString();
function demoSeed() {
  if (ls.get('ba_seeded', false)) return;
  ls.set('ba_reports', [
    { id: 101, type: 'Rampa rota o faltante', detail: 'No hay rampa en la esquina, la silla no pasa.', lat: -34.6438, lng: -58.5951, status: 'Nuevo', created_at: '2026-12-02T12:00:00Z' },
    { id: 102, type: 'Vereda intransitable', detail: 'Raíces levantaron media cuadra.', lat: -34.6461, lng: -58.5912, status: 'En curso', created_at: '2026-11-28T12:00:00Z' },
    { id: 103, type: 'Auto en rampa', detail: 'Estacionan siempre sobre la rampa.', lat: -34.6429, lng: -58.5925, status: 'Resuelto', created_at: '2026-11-20T12:00:00Z' },
  ]);
  ls.set('ba_places', [
    { id: 'demo-1', owner_id: 'otro', source: 'comercio', name: 'Café La Esquina (ejemplo)', rubro: 'Bar / restaurante / café', description: 'Carta en braille y horario tranquilo los martes a la mañana.', address: 'Av. Rivadavia 16100, Haedo', lat: -34.6442, lng: -58.5928, phone: '11 5555-0101', hours: 'Lun a sáb 8 a 20', features: { entrada: true, bano: true, braille: true, silencioso: true, perro_guia: true }, photos: [], status: 'aprobado', created_at: today() },
    { id: 'demo-2', owner_id: 'otro2', source: 'comercio', name: 'Farmacia del Parque (ejemplo)', rubro: 'Farmacia', description: '', address: 'Los Pozos 100, Haedo', lat: -34.6455, lng: -58.5940, phone: '11 5555-0102', hours: 'Todos los días 8 a 22', features: { entrada: true, rampa: true, prioridad: true, escrito: true }, photos: [], status: 'pendiente', created_at: today() },
  ]);
  ls.set('ba_seeded', true);
}
const demoUser = () => ls.get('ba_user', null);

// ---------- auth
export async function getUser() {
  if (DEMO) return demoUser();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const { data: prof } = await sb.from('profiles').select('role, municipio:municipios(nombre,s,w,n,e)').eq('id', data.user.id).maybeSingle();
  return { id: data.user.id, email: data.user.email, role: prof?.role || 'comercio', municipio: prof?.municipio || null };
}
export async function signIn(email, next = '/comercios/mi-local') {
  if (DEMO) { const role = /municipio/i.test(email) ? 'municipio' : 'comercio'; ls.set('ba_user', { id: 'demo-' + role, email, role, municipio: role === 'municipio' ? { nombre: 'Municipio de ejemplo', s: -34.70, w: -58.67, n: -34.61, e: -58.56 } : null }); return { demo: true }; }
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + BASE + next } });
  if (error) throw error;
  return { sent: true };
}
export async function signOut() { if (DEMO) ls.set('ba_user', null); else await sb.auth.signOut(); }

// ---------- lugares
export async function listApprovedPlaces(b) {
  if (DEMO) { demoSeed(); return ls.get('ba_places', []).filter(p => p.status === 'aprobado'); }
  let q = sb.from('places').select('*').eq('status', 'aprobado');
  if (b) q = q.gte('lat', b.s).lte('lat', b.n).gte('lng', b.w).lte('lng', b.e);
  const { data, error } = await q.limit(500);
  if (error) throw error;
  return data;
}
export async function getMyPlace(user) {
  if (DEMO) { demoSeed(); return ls.get('ba_places', []).find(p => p.owner_id === user.id) || null; }
  const { data } = await sb.from('places').select('*').eq('owner_id', user.id).maybeSingle();
  return data;
}
export async function savePlace(user, place) {
  const clean = { ...place, status: 'pendiente', review_note: null, owner_id: user.id, source: 'comercio' };
  if (DEMO) {
    const all = ls.get('ba_places', []);
    const i = all.findIndex(p => p.id === place.id);
    const row = { ...clean, id: place.id || 'demo-' + Date.now(), created_at: place.created_at || today(), updated_at: today() };
    if (i >= 0) all[i] = row; else all.push(row);
    ls.set('ba_places', all); return row;
  }
  const { id, created_at, updated_at, ...rest } = clean;
  const q = id ? sb.from('places').update(rest).eq('id', id) : sb.from('places').insert(rest);
  const { data, error } = await q.select().single();
  if (error) throw error;
  return data;
}
export async function listPlacesForReview() {
  if (DEMO) { demoSeed(); return ls.get('ba_places', []); }
  const { data, error } = await sb.from('places').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}
export async function setPlaceStatus(id, status, review_note = null) {
  if (DEMO) { const all = ls.get('ba_places', []); const p = all.find(x => x.id === id); if (p) { p.status = status; p.review_note = review_note; } ls.set('ba_places', all); return; }
  const { error } = await sb.from('places').update({ status, review_note }).eq('id', id);
  if (error) throw error;
}
export async function importPlaces(rows) {
  const items = rows.map(r => ({ source: 'municipio', name: r.name, description: r.description || '', lat: r.lat, lng: r.lng, features: {}, status: 'aprobado' }));
  if (DEMO) { const all = ls.get('ba_places', []); items.forEach((x, i) => all.push({ ...x, id: 'imp-' + Date.now() + i, photos: [], created_at: today() })); ls.set('ba_places', all); return items.length; }
  const { error } = await sb.from('places').insert(items);
  if (error) throw error;
  return items.length;
}

// ---------- reportes
export async function listReports() {
  if (DEMO) { demoSeed(); return ls.get('ba_reports', []); }
  const { data, error } = await sb.from('reports').select('*').order('created_at', { ascending: false }).limit(1000);
  if (error) throw error;
  return data;
}
export async function createReport(r, file) {
  let photo = null;
  if (file && !DEMO) {
    const path = `reportes/${Date.now()}-${Math.random().toString(36).slice(2)}.${(file.name.split('.').pop() || 'jpg').toLowerCase()}`;
    const up = await sb.storage.from('fotos').upload(path, file, { contentType: file.type });
    if (!up.error) photo = sb.storage.from('fotos').getPublicUrl(path).data.publicUrl;
  }
  const row = { type: r.type, detail: r.detail, lat: r.lat, lng: r.lng, photo, status: 'Nuevo' };
  if (DEMO) { const all = ls.get('ba_reports', []); const id = Math.max(100, ...all.map(x => x.id)) + 1; all.unshift({ ...row, id, created_at: today() }); ls.set('ba_reports', all); return { ...row, id }; }
  const { data, error } = await sb.from('reports').insert(row).select().single();
  if (error) throw error;
  return data;
}
export async function setReportStatus(id, status) {
  if (DEMO) { const all = ls.get('ba_reports', []); const r = all.find(x => x.id === id); if (r) r.status = status; ls.set('ba_reports', all); return; }
  const { error } = await sb.from('reports').update({ status }).eq('id', id);
  if (error) throw error;
}

// ---------- fotos de locales
export async function uploadPlacePhoto(user, file) {
  if (DEMO) return await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });
  const path = `locales/${user.id}/${Date.now()}.${(file.name.split('.').pop() || 'jpg').toLowerCase()}`;
  const { error } = await sb.storage.from('fotos').upload(path, file, { contentType: file.type });
  if (error) throw error;
  return sb.storage.from('fotos').getPublicUrl(path).data.publicUrl;
}
