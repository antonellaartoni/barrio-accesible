'use client';
import { useEffect, useRef, useState } from 'react';
import { BASE } from '../../../lib/base';
import Link from 'next/link';
import Shell from '../../../components/Shell';
import { getUser, signOut, getMyPlace, savePlace, uploadPlacePhoto } from '../../../lib/data';
import { FEATURES, NEEDS, RUBROS } from '../../../lib/features';

const EMPTY = { name: '', rubro: '', description: '', address: '', lat: null, lng: null, phone: '', whatsapp: '', website: '', hours: '', features: {}, photos: [] };
const STATUS_TXT = { pendiente: 'En revisión del municipio', aprobado: 'Publicado en el mapa', rechazado: 'Necesita cambios' };

function PickMap({ lat, lng, onPick }) {
  const el = useRef(null), st = useRef({});
  useEffect(() => {
    let map;
    (async () => {
      const L = (await import('leaflet')).default;
      map = L.map(el.current, { zoomControl: true }).setView(lat ? [lat, lng] : [-34.6447, -58.5936], lat ? 17 : 14);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { subdomains: 'abcd', maxZoom: 20, attribution: '© OpenStreetMap © CARTO' }).addTo(map);
      const icon = L.divIcon({ className: '', html: '<div class="pin sel"><div class="h" style="background:#178f9c"></div></div>', iconSize: [40, 48], iconAnchor: [20, 46] });
      st.current = { L, map, icon, mk: null };
      if (lat) st.current.mk = L.marker([lat, lng], { icon }).addTo(map);
      map.on('click', e => onPick(e.latlng.lat, e.latlng.lng));
    })();
    return () => map && map.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const s = st.current; if (!s.map || lat == null) return;
    if (s.mk) s.mk.setLatLng([lat, lng]); else s.mk = s.L.marker([lat, lng], { icon: s.icon }).addTo(s.map);
    s.map.flyTo([lat, lng], Math.max(s.map.getZoom(), 17), { duration: .8 });
  }, [lat, lng]);
  return <div ref={el} className="minimap" role="application" aria-label="Mapa para ubicar tu local. Tocá donde está la puerta." />;
}

export default function MiLocal() {
  const [user, setUser] = useState(undefined);
  const [p, setP] = useState(EMPTY);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { (async () => { const u = await getUser(); setUser(u); if (u) { const mine = await getMyPlace(u); if (mine) setP({ ...EMPTY, ...mine }); } })(); }, []);

  const set = (k, v) => setP(x => ({ ...x, [k]: v }));
  const toggle = k => setP(x => ({ ...x, features: { ...x.features, [k]: !x.features[k] } }));

  async function geocode() {
    if (!p.address.trim()) return;
    setMsg({ t: 'info', m: 'Buscando la dirección…' });
    try {
      const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=ar&q=' + encodeURIComponent(p.address));
      const j = await r.json();
      if (!j[0]) return setMsg({ t: 'err', m: 'No encontramos esa dirección. Marcá el local tocando el mapa.' });
      setP(x => ({ ...x, lat: +j[0].lat, lng: +j[0].lon })); setMsg({ t: 'ok', m: 'Listo. Si el punto no está justo en la puerta, tocá el mapa para corregirlo.' });
    } catch { setMsg({ t: 'err', m: 'No se pudo buscar la dirección. Marcá el local tocando el mapa.' }); }
  }
  async function addPhotos(files) {
    const list = [...files].slice(0, 4 - p.photos.length);
    for (const f of list) {
      if (f.size > 5e6) { setMsg({ t: 'err', m: 'Cada foto tiene que pesar menos de 5 MB.' }); continue; }
      try { const url = await uploadPlacePhoto(user, f); setP(x => ({ ...x, photos: [...x.photos, url] })); } catch { setMsg({ t: 'err', m: 'No se pudo subir una foto.' }); }
    }
  }
  async function save(e) {
    e.preventDefault();
    if (p.lat == null) return setMsg({ t: 'err', m: 'Falta ubicar el local en el mapa.' });
    setBusy(true);
    try { const row = await savePlace(user, p); setP({ ...EMPTY, ...row }); setMsg({ t: 'ok', m: '¡Guardado! El municipio de tu zona lo va a revisar y después aparece en el mapa.' }); }
    catch { setMsg({ t: 'err', m: 'No se pudo guardar. Revisá los datos y probá de nuevo.' }); }
    setBusy(false);
  }

  if (user === undefined) return <Shell><p>Cargando…</p></Shell>;
  if (!user) return <Shell><div className="panel"><h2>Primero entrá con tu mail</h2><p className="lead">Para cargar tu local necesitás una cuenta.</p><Link className="btn" href="/comercios#entrar" style={{ textDecoration: 'none' }}>Entrar</Link></div></Shell>;

  const groups = Object.keys(NEEDS).map(n => [n, FEATURES.filter(f => f.need === n)]);
  const count = Object.values(p.features).filter(Boolean).length;
  return (
    <Shell user={user} onSignOut={async () => { await signOut(); location.href = BASE + '/comercios'; }}>
      <form onSubmit={save} className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <h2>{p.id ? 'Mi local' : 'Cargá tu local'}</h2>
          {p.status && <span className={'badge ' + p.status}>{STATUS_TXT[p.status]}</span>}
        </div>
        {p.status === 'rechazado' && p.review_note && <p className="msg err">Comentario del municipio: {p.review_note}</p>}
        <p className="lead">Completá lo que puedas. Siempre podés volver a editarlo (si lo cambiás, vuelve a revisión).</p>

        <div className="two">
          <div className="field"><label htmlFor="n">Nombre del local *</label><input id="n" className="inp" required minLength={2} maxLength={120} value={p.name} onChange={e => set('name', e.target.value)} placeholder="Ej.: Café La Esquina" /></div>
          <div className="field"><label htmlFor="r">Rubro</label><select id="r" className="inp" value={p.rubro || ''} onChange={e => set('rubro', e.target.value)}><option value="">Elegí uno</option>{RUBROS.map(r => <option key={r}>{r}</option>)}</select></div>
        </div>

        <div className="field">
          <label htmlFor="a">Dirección *</label>
          <div style={{ display: 'flex', gap: 8 }}><input id="a" className="inp" value={p.address || ''} onChange={e => set('address', e.target.value)} placeholder="Calle, altura y localidad" /><button type="button" className="btn ghost" onClick={geocode}>Ubicar</button></div>
          <small>Después tocá el mapa justo donde está la puerta.</small>
        </div>
        <PickMap lat={p.lat} lng={p.lng} onPick={(lat, lng) => setP(x => ({ ...x, lat, lng }))} />

        <p className="needh" style={{ fontSize: 18, color: 'var(--ink)', marginTop: 22 }}>¿Qué ofrece tu local? <span style={{ color: 'var(--mute)', fontSize: 15 }}>({count} marcadas)</span></p>
        {groups.map(([n, list]) => (
          <div key={n}>
            <p className="needh">{NEEDS[n]}</p>
            <div className="featgrid">
              {list.map(f => (
                <label className="feat" key={f.key}>
                  <input type="checkbox" checked={!!p.features[f.key]} onChange={() => toggle(f.key)} />
                  <span><b>{f.label}</b><small>{f.help}</small></span>
                </label>
              ))}
            </div>
          </div>
        ))}

        <div className="field" style={{ marginTop: 18 }}><label htmlFor="d">Contalo con tus palabras</label><textarea id="d" className="inp" rows={3} maxLength={600} value={p.description || ''} onChange={e => set('description', e.target.value)} placeholder="Ej.: tenemos rampa móvil, avisanos y la ponemos. Los martes de 9 a 11 apagamos la música." /></div>
        <div className="two">
          <div className="field"><label htmlFor="h">Horario</label><input id="h" className="inp" value={p.hours || ''} onChange={e => set('hours', e.target.value)} placeholder="Lun a sáb 9 a 20" /></div>
          <div className="field"><label htmlFor="ph">Teléfono</label><input id="ph" className="inp" type="tel" value={p.phone || ''} onChange={e => set('phone', e.target.value)} /></div>
          <div className="field"><label htmlFor="w">WhatsApp</label><input id="w" className="inp" type="tel" value={p.whatsapp || ''} onChange={e => set('whatsapp', e.target.value)} placeholder="11 1234-5678" /></div>
          <div className="field"><label htmlFor="web">Web o Instagram</label><input id="web" className="inp" type="url" value={p.website || ''} onChange={e => set('website', e.target.value)} placeholder="https://" /></div>
        </div>

        <div className="field">
          <span className="lb">Fotos (hasta 4: la entrada, el baño, la rampa)</span>
          <div className="photos">
            {p.photos.map((u, i) => <span key={u} style={{ position: 'relative' }}><img src={u} alt={`Foto ${i + 1} del local`} /><button type="button" className="rb" aria-label="Quitar foto" style={{ position: 'absolute', top: 4, right: 4, width: 30, height: 30, fontSize: 13 }} onClick={() => set('photos', p.photos.filter(x => x !== u))}>✕</button></span>)}
            {p.photos.length < 4 && <label className="btn ghost" style={{ width: 92, height: 92, cursor: 'pointer' }}>+ Foto<input type="file" accept="image/*" multiple hidden onChange={e => addPhotos(e.target.files)} /></label>}
          </div>
        </div>

        <div className="sticky-save">
          <button className="btn" disabled={busy}>{busy ? 'Guardando…' : p.id ? 'Guardar cambios' : 'Enviar para revisión'}</button>
          {p.status === 'aprobado' && <Link href="/" style={{ color: 'var(--pri)', fontWeight: 700 }}>Ver en el mapa →</Link>}
          {msg && <span className={'msg ' + msg.t} role="status">{msg.m}</span>}
        </div>
      </form>
    </Shell>
  );
}
