'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Shell from '../../components/Shell';
import Login from '../../components/Login';
import { getUser, signOut, listPlacesForReview, setPlaceStatus, listReports, setReportStatus, importPlaces } from '../../lib/data';
import { FEATURES, REPORT_TYPES } from '../../lib/features';

const EST = ['Nuevo', 'En curso', 'Resuelto'];
const COL = { Nuevo: ['var(--bad2)', 'var(--bad)'], 'En curso': ['var(--warn2)', 'var(--warn)'], Resuelto: ['var(--ok2)', 'var(--ok)'] };
const inZone = (m, x) => !m || (x.lat >= m.s && x.lat <= m.n && x.lng >= m.w && x.lng <= m.e);
const fdate = d => new Date(d).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit' });

function ZoneMap({ reports, places }) {
  const el = useRef(null), st = useRef(null);
  useEffect(() => {
    let map;
    (async () => {
      const L = (await import('leaflet')).default;
      map = L.map(el.current).setView([-34.6447, -58.5936], 14);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', { subdomains: 'abcd', maxZoom: 20, attribution: '© OpenStreetMap © CARTO' }).addTo(map);
      st.current = { L, map, g: L.layerGroup().addTo(map) };
      draw();
    })();
    return () => map && map.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function draw() {
    const s = st.current; if (!s) return; s.g.clearLayers();
    const pts = [];
    reports.filter(r => r.status !== 'Resuelto').forEach(r => { pts.push([r.lat, r.lng]); s.g.addLayer(s.L.circleMarker([r.lat, r.lng], { radius: 9, color: '#fff', weight: 2, fillColor: r.status === 'Nuevo' ? '#e0585c' : '#b98316', fillOpacity: .95 }).bindTooltip(`${r.type} · ${r.status}`)); });
    places.filter(p => p.status === 'aprobado').forEach(p => { pts.push([p.lat, p.lng]); s.g.addLayer(s.L.circleMarker([p.lat, p.lng], { radius: 8, color: '#fff', weight: 2, fillColor: '#178f9c', fillOpacity: .95 }).bindTooltip(p.name)); });
    if (pts.length) s.map.fitBounds(pts, { padding: [30, 30], maxZoom: 16 });
  }
  useEffect(draw, [reports, places]);
  return <div ref={el} className="minimap" style={{ height: 340 }} role="img" aria-label="Mapa de reportes abiertos y comercios adheridos" />;
}

function parseImport(name, text) {
  const out = [], add = (n, lat, lng, d) => { lat = +lat; lng = +lng; if (isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90) out.push({ name: (n || 'Lugar').slice(0, 120), lat, lng, description: (d || '').slice(0, 600) }); };
  if (/\.kml$/i.test(name)) { const x = new DOMParser().parseFromString(text, 'text/xml'); x.querySelectorAll('Placemark').forEach(pm => { const c = pm.querySelector('Point coordinates')?.textContent.trim().split(','); if (c) add(pm.querySelector('name')?.textContent, c[1], c[0], (pm.querySelector('description')?.textContent || '').replace(/<[^>]+>/g, ' ').trim()); }); }
  else if (/\.(geo)?json$/i.test(name)) { (JSON.parse(text).features || []).forEach(f => { if (f.geometry?.type === 'Point') add(f.properties?.name, f.geometry.coordinates[1], f.geometry.coordinates[0], f.properties?.description); }); }
  else { const rows = text.trim().split(/\r?\n/).map(r => r.split(/[;,](?=(?:[^"]*"[^"]*")*[^"]*$)/).map(c => c.replace(/^"|"$/g, '').trim())); const h = rows.shift().map(s => s.toLowerCase()), ix = k => h.findIndex(x => k.some(y => x.includes(y))); const a = ix(['nombre', 'name', 'title']), b = ix(['lat']), c = ix(['lon', 'lng']), d = ix(['desc', 'nota']); rows.forEach(r => add(r[a], r[b], r[c], r[d])); }
  return out;
}

export default function Municipio() {
  const [user, setUser] = useState(undefined);
  const [tab, setTab] = useState('resumen');
  const [places, setPlaces] = useState([]);
  const [reports, setReports] = useState([]);
  const [fEst, setFEst] = useState('abiertos');
  const [msg, setMsg] = useState(null);

  const zone = user?.role === 'municipio' ? user.municipio : null;
  async function load() {
    const [p, r] = await Promise.all([listPlacesForReview().catch(() => []), listReports().catch(() => [])]);
    setPlaces(p.filter(x => inZone(zone, x))); setReports(r.filter(x => inZone(zone, x)));
  }
  useEffect(() => { getUser().then(setUser); }, []);
  useEffect(() => { if (user && user.role !== 'comercio') load(); /* eslint-disable-next-line */ }, [user]);

  const pend = places.filter(p => p.status === 'pendiente');
  const c = k => reports.filter(r => r.status === k).length;
  const byType = useMemo(() => REPORT_TYPES.map(t => [t, reports.filter(r => r.type === t && r.status !== 'Resuelto').length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]), [reports]);
  const maxT = Math.max(1, ...byType.map(x => x[1]));
  const shown = reports.filter(r => fEst === 'todos' || (fEst === 'abiertos' ? r.status !== 'Resuelto' : r.status === fEst));

  async function review(id, status) {
    let note = null;
    if (status === 'rechazado') { note = prompt('¿Qué tiene que corregir el comercio?') ; if (note === null) return; }
    await setPlaceStatus(id, status, note); setMsg({ t: 'ok', m: status === 'aprobado' ? 'Comercio publicado en el mapa.' : 'Se le avisó al comercio que necesita cambios.' }); load();
  }
  async function changeReport(id, status) { await setReportStatus(id, status); setReports(rs => rs.map(r => r.id === id ? { ...r, status } : r)); }
  function exportCSV() {
    const csv = 'id,fecha,problema,detalle,lat,lng,estado,foto\n' + reports.map(r => [r.id, fdate(r.created_at), r.type, r.detail, r.lat, r.lng, r.status, r.photo || ''].map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })); a.download = 'reportes-barrio-accesible.csv'; a.click();
  }
  async function onImport(f) {
    try { const rows = parseImport(f.name, await f.text()); if (!rows.length) throw 0; const n = await importPlaces(rows); setMsg({ t: 'ok', m: `Se importaron ${n} lugares. Ya se ven en el mapa.` }); load(); }
    catch { setMsg({ t: 'err', m: 'No se pudo leer el archivo. Usá un KML de Google My Maps, un CSV con columnas nombre, lat, lng o un GeoJSON.' }); }
  }

  if (user === undefined) return <Shell><p>Cargando…</p></Shell>;
  if (!user) return (
    <Shell>
      <section className="hero"><div><h1>Panel para municipios</h1><p>Mirá los reportes de barreras de tu zona, organizá las reparaciones y aprobá a los comercios que se suman al mapa.</p></div></section>
      <Login next="/municipio" title="Acceso municipios" hint="Entrá con tu mail institucional. Si es tu primera vez, después te habilitamos el acceso a tu municipio." demoHint="En modo demo, escribí un mail que contenga la palabra municipio (ej.: municipio@demo.com)." onDone={() => getUser().then(setUser)} />
    </Shell>
  );
  if (user.role === 'comercio') return (
    <Shell user={user} onSignOut={async () => { await signOut(); setUser(null); }}>
      <div className="panel"><h2>Tu cuenta todavía no tiene acceso de municipio</h2><p className="lead">Entraste como {user.email}. Pedí el alta a la administración de Barrio Accesible y te asociamos a tu municipio.</p></div>
    </Shell>
  );

  return (
    <Shell user={user} onSignOut={async () => { await signOut(); setUser(null); }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'end', marginBottom: 14 }}>
        <div><h1 style={{ fontSize: 'clamp(28px,3.6vw,40px)' }}>{user.role === 'admin' ? 'Todos los municipios' : user.municipio?.nombre || 'Municipio'}</h1><p className="lead" style={{ margin: 0 }}>Panel de gestión de accesibilidad</p></div>
        <div className="tabsx" role="tablist" style={{ margin: 0 }}>
          {[['resumen', 'Resumen'], ['reportes', `Reportes (${c('Nuevo')} nuevos)`], ['comercios', `Comercios (${pend.length} por revisar)`], ['importar', 'Cargar lugares']].map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{t}</button>)}
        </div>
      </div>
      {msg && <p className={'msg ' + msg.t} role="status" style={{ marginBottom: 14 }}>{msg.m}</p>}

      {tab === 'resumen' && <>
        <div className="kpis">
          <div className="kpi"><b>{reports.length}</b><span>reportes de vecinos</span></div>
          <div className="kpi"><b style={{ color: 'var(--bad)' }}>{c('Nuevo')}</b><span>nuevos sin revisar</span></div>
          <div className="kpi"><b style={{ color: 'var(--warn)' }}>{c('En curso')}</b><span>en curso</span></div>
          <div className="kpi"><b style={{ color: 'var(--ok)' }}>{c('Resuelto')}</b><span>resueltos</span></div>
          <div className="kpi"><b style={{ color: '#178f9c' }}>{places.filter(p => p.status === 'aprobado').length}</b><span>lugares adheridos</span></div>
          <div className="kpi"><b>{pend.length}</b><span>comercios por revisar</span></div>
        </div>
        <div className="two" style={{ alignItems: 'start' }}>
          <div className="panel"><h2 style={{ fontSize: 20 }}>Dónde están los problemas</h2><p className="lead">Rojo: nuevos · amarillo: en curso · turquesa: comercios adheridos</p><ZoneMap reports={reports} places={places} /></div>
          <div className="panel"><h2 style={{ fontSize: 20 }}>Qué se reporta más</h2><p className="lead">Reportes abiertos por tipo</p>
            {byType.length ? byType.map(([t, n]) => (
              <div key={t} style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: '4px 10px', marginBottom: 12 }}>
                <span>{t}</span><b style={{ fontVariantNumeric: 'tabular-nums' }}>{n}</b>
                <span style={{ gridColumn: '1/-1', height: 10, borderRadius: 9, background: 'var(--soft)', overflow: 'hidden' }}><span style={{ display: 'block', height: '100%', width: (n / maxT * 100) + '%', background: 'var(--bad)', borderRadius: 9 }} /></span>
              </div>)) : <p className="lead">No hay reportes abiertos. ¡Bien!</p>}
            <div className="bar3" role="img" aria-label="Reportes por estado" style={{ marginTop: 18 }}>{EST.map(k => <span key={k} style={{ width: (c(k) / Math.max(1, reports.length) * 100) + '%', background: COL[k][1] }} />)}</div>
          </div>
        </div>
      </>}

      {tab === 'reportes' && <div className="panel">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between', marginBottom: 12 }}>
          <div className="tabsx" style={{ margin: 0 }}>{['abiertos', ...EST, 'todos'].map(k => <button key={k} aria-selected={fEst === k} onClick={() => setFEst(k)}>{k[0].toUpperCase() + k.slice(1)}</button>)}</div>
          <button className="btn sun" onClick={exportCSV}>Exportar a Excel (CSV)</button>
        </div>
        <div className="scroll"><table className="stack"><thead><tr><th>N°</th><th>Fecha</th><th>Problema</th><th>Detalle</th><th>Foto</th><th>Lugar</th><th>Estado</th></tr></thead><tbody>
          {shown.map(r => <tr key={r.id}><td data-l="N°">{r.id}</td><td data-l="Fecha">{fdate(r.created_at)}</td><td data-l="Problema"><b>{r.type}</b></td><td data-l="Detalle">{r.detail}</td>
            <td data-l="Foto">{r.photo && /^https:/.test(r.photo) ? <a href={r.photo} target="_blank" rel="noopener">Ver foto</a> : '–'}</td>
            <td data-l="Lugar"><a href={`https://www.google.com/maps?q=${r.lat},${r.lng}`} target="_blank" rel="noopener">Ver mapa ↗</a></td>
            <td data-l="Estado"><select aria-label={`Estado del reporte ${r.id}`} value={r.status} onChange={e => changeReport(r.id, e.target.value)} style={{ background: COL[r.status][0], color: COL[r.status][1] }}>{EST.map(o => <option key={o}>{o}</option>)}</select></td></tr>)}
        </tbody></table></div>
        {!shown.length && <p className="lead">No hay reportes con este filtro.</p>}
      </div>}

      {tab === 'comercios' && <div>
        {!places.filter(p => p.source === 'comercio').length && <p className="lead">Todavía no se sumó ningún comercio en tu zona.</p>}
        {[...pend, ...places.filter(p => p.status !== 'pendiente' && p.source === 'comercio')].map(p => (
          <article className="rev" key={p.id}>
            <div className="rev-h"><div><h3>{p.name}</h3><p className="lead" style={{ margin: 0 }}>{[p.rubro, p.address, p.phone].filter(Boolean).join(' · ')}</p></div><span className={'badge ' + p.status}>{p.status === 'pendiente' ? 'Por revisar' : p.status === 'aprobado' ? 'Publicado' : 'Con cambios pedidos'}</span></div>
            {p.description && <p style={{ margin: 0 }}>{p.description}</p>}
            <div className="chiplist">{FEATURES.filter(f => p.features?.[f.key]).map(f => <span className="pill ok" key={f.key}>✓ {f.label}</span>)}</div>
            {!!p.photos?.length && <div className="photos">{p.photos.filter(u => /^(https:|data:image)/.test(u)).map(u => <img key={u} src={u} alt={`Foto de ${p.name}`} />)}</div>}
            {p.review_note && <p className="msg err" style={{ margin: 0 }}>Nota enviada: {p.review_note}</p>}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {p.status !== 'aprobado' && <button className="btn" onClick={() => review(p.id, 'aprobado')}>✓ Aprobar y publicar</button>}
              {p.status !== 'rechazado' && <button className="btn ghost" onClick={() => review(p.id, 'rechazado')}>Pedir cambios</button>}
              <a className="btn ghost" style={{ textDecoration: 'none' }} href={`https://www.google.com/maps?q=${p.lat},${p.lng}`} target="_blank" rel="noopener">Ver ubicación ↗</a>
            </div>
          </article>
        ))}
      </div>}

      {tab === 'importar' && <div className="panel">
        <h2>Cargar lugares del municipio</h2>
        <p className="lead">Subí los lugares accesibles que ya tengan relevados (edificios municipales, plazas, baños públicos, centros de salud). Se publican directo en el mapa.</p>
        <ol style={{ color: 'var(--mute)', lineHeight: 1.7 }}>
          <li>Desde <b>Google My Maps</b>: abrí tu mapa, menú ⋮ → <b>Exportar a KML/KMZ</b> → marcá “Exportar como KML”.</li>
          <li>Desde <b>Excel</b>: guardalo como CSV con columnas <b>nombre, lat, lng</b> y opcional <b>descripcion</b>.</li>
          <li>También sirve un <b>GeoJSON</b> de puntos.</li>
        </ol>
        <label className="btn" style={{ cursor: 'pointer' }}>Elegir archivo<input type="file" accept=".kml,.csv,.geojson,.json" hidden onChange={e => e.target.files[0] && onImport(e.target.files[0])} /></label>
      </div>}
    </Shell>
  );
}
