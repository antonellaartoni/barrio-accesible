// Lógica del mapa (JS sobre el DOM que arma MapApp.jsx).
import { FEATURES, REPORT_TYPES } from './features';
import { BASE } from './base';

export function initMapApp(L, data) {
 const offs=[];const listen=(el,ev,fn)=>{el.addEventListener(ev,fn);offs.push(()=>el.removeEventListener(ev,fn))};
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const START=[-34.6447,-58.5936];
const SV=(d,s=20)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const IC={
 silla:'<circle cx="12" cy="4.5" r="1.8" fill="currentColor" stroke="none"/><path d="M12 8v6h5l2 5"/><path d="M8.5 11.5a5 5 0 1 0 6.5 6.2"/>',
 bano:'<circle cx="7" cy="5" r="1.6" fill="currentColor" stroke="none"/><circle cx="17" cy="5" r="1.6" fill="currentColor" stroke="none"/><path d="M7 9v11M4.5 9h5l-1 6M17 9l-3 7h6l-3-7v11"/>',
 rampa:'<path d="M3 19h18V7z"/><path d="M8 19l13-8"/>',
 visual:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 local:'<path d="M4 10h16l-1-5H5zM5 10v10h14V10M9 20v-5h6v5"/>',
 alerta:'<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17v.5"/>',
 star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="currentColor"/>'
};
const LAYERS={silla:{n:'Silla de ruedas',c:'#1f9e70'},bano:{n:'Baños',c:'#8462d8'},rampa:{n:'Rampas',c:'#4a63e7'},visual:{n:'Visual',c:'#e08a2c'},local:{n:'Adheridos',c:'#178f9c'}};
const WC={yes:['Accesible en silla de ruedas','ok'],designated:['Pensado para silla de ruedas','ok'],limited:['Accesible con limitaciones','warn'],no:['No accesible','bad']};
const KIND={pharmacy:'Farmacia',hospital:'Hospital',clinic:'Centro de salud',doctors:'Consultorio',bank:'Banco',school:'Escuela',restaurant:'Restaurante',cafe:'Café',fast_food:'Comida rápida',supermarket:'Supermercado',toilets:'Baño público',library:'Biblioteca',place_of_worship:'Templo',townhall:'Municipio',police:'Policía',post_office:'Correo',bus_stop:'Parada de colectivo',station:'Estación',platform:'Andén',crossing:'Cruce peatonal',theatre:'Teatro',cinema:'Cine',fuel:'Estación de servicio',dentist:'Odontólogo',kindergarten:'Jardín',sports_centre:'Polideportivo',park:'Plaza',convenience:'Almacén',bakery:'Panadería',clothes:'Ropa',hairdresser:'Peluquería',marketplace:'Mercado'};
const RTYPES=REPORT_TYPES;
let on=new Set(Object.keys(LAYERS));
let view='mapa',places=[],locals=[],reports=[],sel=null,draft=null,rtype=RTYPES[0],sent=null,me=null,voz=false,G=null;
const fromDB=r=>({id:r.id,lat:r.lat,lng:r.lng,t:r.type,d:r.detail||'',st:r.status,photo:r.photo,f:new Date(r.created_at).toLocaleDateString('es-AR',{day:'2-digit',month:'2-digit'})});
const featLay=f=>{const o=['local'];if(f.entrada||f.rampa||f.puerta_ancha)o.push('silla');if(f.bano)o.push('bano');if(f.rampa)o.push('rampa');if(f.braille||f.contraste||f.perro_guia)o.push('visual');return o};
const fromPlace=r=>({id:'db:'+r.id,lat:r.lat,lng:r.lng,n:r.name,desc:r.description||'',kind:r.rubro||(r.source==='municipio'?'Lugar del municipio':'Comercio'),lay:featLay(r.features||{}),t:{'addr:street':r.address||'',opening_hours:r.hours||'',phone:r.phone||'',website:r.website||''},db:r});
async function loadReports(){try{reports=(await data.listReports()).map(fromDB)}catch{};render()}
async function loadLocals(){const b=map.getBounds();try{locals=(await data.listApprovedPlaces({s:b.getSouth(),w:b.getWest(),n:b.getNorth(),e:b.getEast()})).map(fromPlace)}catch{};render()}
const mob=()=>innerWidth<=820;

// ---------- mapa
const dark=matchMedia('(prefers-color-scheme: dark)').matches;
const map=L.map('map',{zoomControl:false,attributionControl:true,zoomSnap:.5,wheelPxPerZoomLevel:90,inertia:true}).setView(START,16);
L.control.zoom({position:'topright'}).addTo(map);
L.tileLayer(`https://{s}.basemaps.cartocdn.com/rastertiles/${dark?'dark_all':'voyager'}/{z}/{x}/{y}{r}.png`,{maxZoom:20,subdomains:'abcd',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>'}).addTo(map);
const gP=L.layerGroup().addTo(map),gR=L.layerGroup().addTo(map),gMe=L.layerGroup().addTo(map),gD=L.layerGroup().addTo(map);
const pinIcon=(k,s)=>L.divIcon({className:'',html:`<div class="pin ${s?'sel':''}"><div class="h" style="background:${LAYERS[k].c}"></div>${SV(IC[k],20)}</div>`,iconSize:[40,48],iconAnchor:[20,46]});
const rIcon=st=>L.divIcon({className:'',html:`<div class="rpin ${st==='Nuevo'?'':'w'}">${SV(IC.alerta,18)}</div>`,iconSize:[34,34],iconAnchor:[17,17]});
const meIcon=()=>L.divIcon({className:'',html:'<div class="me"></div>',iconSize:[22,22],iconAnchor:[11,11]});
let stTxt='Cargando el mapa…',busy=true;
const status=(t,b=false)=>{stTxt=t;busy=b;const el=$('#st');if(el){el.lastChild.textContent=t;el.classList.toggle('busy',b)}};

function classify(t){const o=[];if(t.wheelchair)o.push('silla');if(t.amenity==='toilets'&&/yes|designated/.test(t.wheelchair||'')||t['toilets:wheelchair']==='yes')o.push('bano');if(/lowered|flush/.test(t.kerb||'')||t['sloped_curb']==='yes')o.push('rampa');if(t.tactile_paving==='yes'||t['traffic_signals:sound']==='yes')o.push('visual');return o}
const layerOf=p=>p.lay.find(l=>on.has(l));
let ctl=null,timer=null,lastKey='';
async function loadOSM(){
 if(map.getZoom()<15){status('Acercá el mapa para ver los lugares accesibles.');render();return}
 const b=map.getBounds(),bb=[b.getSouth(),b.getWest(),b.getNorth(),b.getEast()].map(n=>n.toFixed(4)).join(',');
 if(bb===lastKey)return;lastKey=bb;
 const q=`[out:json][timeout:25];(nwr["wheelchair"](${bb});nwr["toilets:wheelchair"="yes"](${bb});node["kerb"~"lowered|flush"](${bb});node["tactile_paving"="yes"](${bb});node["traffic_signals:sound"="yes"](${bb}););out center 400;`;
 ctl?.abort();ctl=new AbortController();status('Buscando lugares accesibles…',true);
 try{const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',body:'data='+encodeURIComponent(q),signal:ctl.signal});if(!r.ok)throw new Error(r.status);const j=await r.json();
  places=j.elements.map(e=>{const t=e.tags||{},lat=e.lat??e.center?.lat,lng=e.lon??e.center?.lon,lay=classify(t);const kind=KIND[t.amenity]||KIND[t.shop]||KIND[t.leisure]||KIND[t.highway]||KIND[t.railway]||KIND[t.public_transport]||(t.kerb?'Cordón rebajado':t.tactile_paving?'Baldosa podotáctil':'Lugar');return{id:e.type+'/'+e.id,lat,lng,lay,t,kind,n:t.name||kind}}).filter(p=>p.lat&&p.lay.length);
  status(`${places.length} puntos con datos de accesibilidad en esta zona`);
 }catch(err){if(err.name==='AbortError')return;lastKey='';status('No pudimos traer los lugares. Mové el mapa para reintentar.')}
 render();
}
map.on('moveend',()=>{clearTimeout(timer);timer=setTimeout(()=>{loadOSM();loadLocals()},600)});
map.on('click',e=>{if(view==='rep'&&!sent){draft={lat:e.latlng.lat,lng:e.latlng.lng};render()}});
const visible=()=>locals.concat(places).filter(layerOf);
const dist=p=>me?map.distance([p.lat,p.lng],me):null;
const fmtM=m=>m>=1000?(m/1000).toFixed(1).replace('.',',')+' km':Math.round(m/10)*10+' m';

function drawMap(){
 gP.clearLayers();gR.clearLayers();gD.clearLayers();
 visible().forEach(p=>gP.addLayer(L.marker([p.lat,p.lng],{icon:pinIcon(layerOf(p),p.id===sel),title:p.n,alt:p.n,zIndexOffset:p.id===sel?1000:0}).on('click',()=>{sel=p.id;view='mapa';if(mob())setSheet('');render()})));
 reports.filter(r=>r.st!=='Resuelto').forEach(r=>gR.addLayer(L.marker([r.lat,r.lng],{icon:rIcon(r.st),title:'Reporte: '+r.t}).bindTooltip(esc(r.t)+' · '+r.st,{direction:'top',offset:[0,-14]})));
 if(draft)gD.addLayer(L.marker([draft.lat,draft.lng],{icon:L.divIcon({className:'',html:'<div class="draft"></div>',iconSize:[44,44],iconAnchor:[22,22]})}));
 map.getContainer().style.cursor=view==='rep'&&!sent?'crosshair':'';
}
function filters(){
 const all=locals.concat(places),n=k=>all.filter(p=>p.lay.includes(k)).length;
 $('#filters').innerHTML=Object.entries(LAYERS).map(([k,v])=>`<button class="chip" aria-pressed="${on.has(k)}" data-l="${k}"><span class="ic" style="background:${v.c}">${SV(IC[k],15)}</span>${v.n} <b>${n(k)}</b></button>`).join('');
}
function feats(p){const t=p.t||{},w=WC[t.wheelchair],f=[];if(w)f.push(`<span class="pill ${w[1]}">${w[0]}</span>`);if(t['toilets:wheelchair']==='yes')f.push('<span class="pill ok">Baño adaptado</span>');if(/lowered|flush/.test(t.kerb||''))f.push('<span class="pill ok">Cordón rebajado</span>');if(t.tactile_paving==='yes')f.push('<span class="pill ok">Baldosa podotáctil</span>');if(t['traffic_signals:sound']==='yes')f.push('<span class="pill ok">Semáforo sonoro</span>');if(p.db)f.push(p.db.source==='municipio'?'<span class="pill">Cargado por el municipio</span>':'<span class="pill ok">✓ Comercio adherido · revisado por el municipio</span>');return f.join('')}
function checks(p){
 if(p.db){const f=p.db.features||{},yes=FEATURES.filter(x=>f[x.key]);return `<p class="h4">Lo que ofrece este lugar</p><div class="check">${(yes.length?yes:[{label:'Todavía no cargó detalles'}]).map(x=>`<div class="ck ${x.key?'y':'u'}"><i>${x.key?'✓':'?'}</i><span>${esc(x.label)}</span></div>`).join('')}</div>${(p.db.photos||[]).length?`<div class="photos" style="margin:12px 16px 0">${p.db.photos.slice(0,4).map(u=>/^(https:|data:image)/.test(u)?`<img src="${esc(u)}" alt="Foto de ${esc(p.n)}">`:'').join('')}</div>`:''}`}
 const t=p.t||{},v=(x,yes,no)=>x==null?'u':yes.test(x)?'y':no&&no.test(x)?'n':'u';
 const rows=[
  ['Entrada',t.wheelchair==null&&t.entrance==null?'u':/yes|designated/.test(t.wheelchair||'')||t['step_count']==='0'?'y':t.wheelchair==='no'?'n':t.wheelchair==='limited'?'n':'u',t.wheelchair==='limited'?'Con limitaciones':''],
  ['Baño adaptado',v(t['toilets:wheelchair']??(t.amenity==='toilets'?t.wheelchair:null),/yes|designated/,/no/)],
  ['Rampa',v(t.ramp??t['ramp:wheelchair']??(t.kerb?(/lowered|flush/.test(t.kerb)?'yes':'no'):null),/yes|lowered|flush/,/no|raised/)],
  ['Puerta automática',v(t.automatic_door,/yes|button|motion/,/no/)],
  ['Estacionamiento',v(t['capacity:disabled']??t['parking:disabled'],/yes|[1-9]/,/no|^0$/)],
  ['Aro magnético',v(t.hearing_loop,/yes/,/no/)],
  ['Braille / podotáctil',v(t.tactile_writing??t['tactile_writing:braille']??t.tactile_paving,/yes/,/no/)],
  ['Semáforo sonoro',v(t['traffic_signals:sound'],/yes/,/no/)]
 ];
 const known=rows.filter(r=>r[1]!=='u').length;
 return `<p class="h4">Accesibilidad${known?'':' · sin datos detallados'}</p><div class="check">${rows.filter(r=>r[1]!=='u'||known<3).slice(0,8).map(([n,st,x])=>`<div class="ck ${st}"><i>${st==='y'?'✓':st==='n'?'✕':'?'}</i><span>${n}${x?` <small>(${x})</small>`:''}</span></div>`).join('')}</div>`;
}
function card(p){
 const t=p.t||{},k=layerOf(p),addr=[t['addr:street'],t['addr:housenumber']].filter(Boolean).join(' '),d=dist(p);
 const meta=[p.kind,d!=null?`<span class="walk">${SV(I2.walk,14)} ${Math.max(1,Math.round(d/70))} min · ${fmtM(d)}</span>`:''].filter(Boolean).join(' · ');
 const facts=[addr&&[I2.pin,esc(addr)],t.opening_hours&&[I2.clock,esc(t.opening_hours)],(t.phone||t['contact:phone'])&&[I2.phone,`<a href="tel:${esc((t.phone||t['contact:phone']).replace(/\s/g,''))}">${esc(t.phone||t['contact:phone'])}</a>`],(t.website||t['contact:website'])&&/^https:\/\//.test(t.website||t['contact:website'])&&[I2.web,`<a href="${esc(t.website||t['contact:website'])}" target="_blank" rel="noopener">Sitio web ↗</a>`]].filter(Boolean);
 return `<article class="card"><div class="band" style="background:${LAYERS[k].c}"></div><div class="hd"><div class="bub" style="background:${LAYERS[k].c}">${SV(IC[k],24)}</div><div><h2>${esc(p.n)}</h2><div class="meta">${meta}</div></div></div>
 <div class="feats">${feats(p)}</div>${p.desc||t['wheelchair:description']?`<p>${esc(p.desc||t['wheelchair:description'])}</p>`:''}
 ${facts.length?`<div class="facts">${facts.map(([i,x])=>`<div>${SV(i,16)}<span>${x}</span></div>`).join('')}</div>`:''}
 ${checks(p)}
 <div class="acts"><button class="btn" data-go="${esc(p.id)}">${SV('<path d="M3 11l18-8-8 18-2-8z"/>',20)} Guiarme</button><button class="btn sun" data-say="${esc(p.id)}">${SV('<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',20)} Escuchar</button></div>
 <div class="links"><a href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=walking" target="_blank" rel="noopener">Abrir en Google Maps ↗</a>${p.db?.whatsapp?`<a href="https://wa.me/${esc(String(p.db.whatsapp).replace(/\D/g,''))}" target="_blank" rel="noopener">WhatsApp ↗</a>`:''}${String(p.id).includes('/')&&!p.db?`<a href="https://www.openstreetmap.org/${p.id}" target="_blank" rel="noopener">Sumar o corregir datos ↗</a>`:''}</div></article>`;
}
function vMapa(){
 if(G)return vGuide();
 let vis=visible();if(me)vis.sort((a,b)=>dist(a)-dist(b));
 const p=vis.find(x=>x.id===sel)||vis.find(x=>x.t?.name||x.desc!==undefined)||vis[0];if(p)sel=p.id;
 const named=vis.filter(x=>x.id!==sel&&(x.t?.name||x.db)).slice(0,50);
 const near=reports.filter(r=>r.st!=='Resuelto').map(r=>({r,d:me?map.distance(me,[r.lat,r.lng]):map.distance(map.getCenter(),[r.lat,r.lng])})).sort((x,y)=>x.d-y.d).slice(0,3);
 const hello=!me?`<div class="hello"><h2>¡Hola! Encontrá tu camino sin barreras</h2><ol><li>Tocá ${SV('<circle cx="12" cy="12" r="4"/>',14)} para ver lo accesible cerca tuyo.</li><li>Elegí un lugar y tocá <b>Guiarme</b>: te voy hablando paso a paso.</li><li>¿Algo te cortó el camino? Reportalo y el municipio lo ve.</li></ol><button class="btn" id="bMe2">Usar mi ubicación</button><a href="${BASE}/comercios" style="color:var(--pri);font-weight:700;font-size:15px">¿Tenés un local accesible? Sumalo al mapa →</a></div>`:'';
 return hello+`<p class="status ${busy?'busy':''}" id="st"><i></i><span>${esc(stTxt)}</span></p>${p?card(p):`<div class="empty">${SV(IC.silla,40)}<p>Todavía no hay lugares cargados acá. Mové el mapa o tocá el botón de ubicación.</p></div>`}${named.length?`<p class="sec">${me?'Más cerca tuyo':'En esta zona'}</p><ul class="list">${named.map(x=>{const k=layerOf(x),w=WC[x.t?.wheelchair],d=dist(x);return `<li><button class="row" data-p="${esc(x.id)}"><span class="bub" style="background:${LAYERS[k].c}">${SV(IC[k],20)}</span><span><b>${esc(x.n)}</b><small>${esc(x.kind)}${w?' · '+w[0]:''}</small></span><span class="d">${d!=null?fmtM(d):''}</span></button></li>`}).join('')}</ul>`:''}${near.length?`<p class="sec">Problemas reportados ${me?'cerca tuyo':'en la zona'}</p><div>${near.map(({r,d})=>`<div class="rrow"><span class="bub" style="background:${r.st==='Nuevo'?'var(--bad)':'var(--warn)'}">${SV(IC.alerta,18)}</span><span><b style="display:block">${esc(r.t)}</b><small style="color:var(--mute)">${esc(r.d)}</small></span><span class="d" style="font-size:14px;color:var(--mute);white-space:nowrap">${fmtM(d)}</span></div>`).join('')}</div>`:''}<div class="legend">${Object.values(LAYERS).map(l=>`<span><i style="background:${l.c}"></i>${l.n}</span>`).join('')}<span><i style="background:var(--bad);border-radius:3px"></i>Problema reportado</span></div>`;
}
function vRep(){
 if(sent)return `<div class="ok-box"><div class="bub" style="background:var(--ok);margin:0 auto">${SV('<path d="m5 12 5 5 9-10"/>',26)}</div><h2>¡Gracias! Reporte N° ${sent}</h2><p style="margin:0">El municipio de tu zona lo va a ver en su panel. Lo vas a ver en el mapa con un triángulo.</p></div><button class="btn sun" id="again">Reportar otro problema</button>`;
 return `<form id="f" class="steps"><h2 style="font-size:22px">¿Qué te cortó el camino?</h2>
 <div class="stp"><span class="num ${draft?'done':''}">1</span><div><span class="lb">Dónde está</span>${draft?'<span class="pill ok">Ubicación marcada</span>':'<span style="color:var(--mute);font-size:15px">Tocá el mapa en el lugar exacto, o:</span>'}<div style="margin-top:8px"><button type="button" class="btn ghost" id="hereR">${SV('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',18)} Estoy acá</button></div></div></div>
 <div class="stp"><span class="num done">2</span><div><span class="lb">Qué pasa</span><div class="types" role="group" aria-label="Tipo de problema">${RTYPES.map(x=>`<button type="button" data-rt="${x}" aria-pressed="${x===rtype}">${x}</button>`).join('')}</div></div></div>
 <div class="stp"><span class="num">3</span><div><label for="rd">Contanos un poco más</label><textarea id="rd" rows="3" placeholder="Ej.: frente a la escuela no hay rampa"></textarea></div></div>
 <div class="stp"><span class="num">4</span><div><label for="rf">Foto (opcional)</label><input id="rf" type="file" accept="image/*" capture="environment"></div></div>
 <button class="btn" ${draft?'':'disabled'}>Enviar reporte</button></form>`;
}
function render(){
 document.querySelectorAll('.seg [role=tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.v===view));
$('#filters').hidden=view==='rep';$('#sf').hidden=!!G;
 filters();drawMap();
 const rdv=$('#rd')?.value;const html=view==='rep'?vRep():vMapa(),key=[view,sel,!!G,sent,!!me].join('|'),bd=$('#body');
 if(html!==bd._h){const keep=document.activeElement&&bd.contains(document.activeElement)?document.activeElement.id:null;bd.classList.toggle('anim',key!==bd._k);bd._k=key;bd._h=html;bd.innerHTML=html;if(keep&&document.getElementById(keep))document.getElementById(keep).focus()}
 if(rdv&&$('#rd')&&!$('#rd').value)$('#rd').value=rdv;
 $('#bRep').hidden=view==='rep'||!!G;
 navBanner();fabPos();
}

// ---------- hoja inferior (celular)
function setSheet(c){const s=$('#sheet');s.classList.remove('full','mini');if(c)s.classList.add(c);setTimeout(fabPos,280)}
function fabPos(){document.documentElement.style.setProperty('--sh',$('#sheet').offsetHeight+'px')}
listen(window,'resize',fabPos);

// ---------- voz
function speak(text,force){if(!text||!('speechSynthesis' in window)||(!voz&&!force))return;const u=new SpeechSynthesisUtterance(text);u.lang='es-AR';u.rate=.95;const vs=speechSynthesis.getVoices();const v=vs.find(v=>/^es(-|_)(AR|419|US|MX)/i.test(v.lang))||vs.find(v=>/^es/i.test(v.lang));if(v)u.voice=v;speechSynthesis.cancel();speechSynthesis.speak(u)}
const I2={pin:'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',web:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',walk:'<circle cx="13" cy="4" r="1.8" fill="currentColor" stroke="none"/><path d="M10 21l2-6 3 3v3M9 12l2-4 3 1 2 4M11 8l-3 2-1 3"/>'};
function describe(p){const t=p.t||{},w=WC[t.wheelchair],b=[p.n+', '+p.kind];if(w)b.push(w[0]);if(t['toilets:wheelchair']==='yes')b.push('tiene baño adaptado');if(/lowered|flush/.test(t.kerb||''))b.push('cordón rebajado');if(t.tactile_paving==='yes')b.push('baldosa podotáctil');if(t['traffic_signals:sound']==='yes')b.push('semáforo sonoro');if(p.desc)b.push(p.desc);if(me)b.push('Está a '+Math.round(dist(p))+' metros');return b.join('. ')+'.'}

// ---------- guía
const fmtD=m=>m>=1000?(m/1000).toFixed(1).replace('.',',')+' kilómetros':Math.round(m/5)*5+' metros';
const RUMBO=['norte','noreste','este','sureste','sur','suroeste','oeste','noroeste'];
function bearing(a,b){const r=Math.PI/180,y=Math.sin((b[1]-a[1])*r)*Math.cos(b[0]*r),x=Math.cos(a[0]*r)*Math.sin(b[0]*r)-Math.sin(a[0]*r)*Math.cos(b[0]*r)*Math.cos((b[1]-a[1])*r);return(Math.atan2(y,x)/r+360)%360}
const MOD={left:'doblá a la izquierda',right:'doblá a la derecha','slight left':'tomá levemente a la izquierda','slight right':'tomá levemente a la derecha','sharp left':'doblá bien a la izquierda','sharp right':'doblá bien a la derecha',straight:'seguí derecho',uturn:'pegá la vuelta'};
const ROT={left:-90,right:90,'slight left':-45,'slight right':45,'sharp left':-135,'sharp right':135,straight:0,uturn:180};
function arrow(s,sz=34){const m=s?.maneuver||{};if(m.type==='arrive')return SV(IC.star,sz);const r=ROT[m.modifier]??0;return `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(${r}deg)"><path d="M12 20V5M6 11l6-6 6 6"/></svg>`}
function stepText(s){const m=s.maneuver;if(m.type==='depart')return 'Empezá a caminar'+(s.name?' por '+s.name:'')+' hacia el '+RUMBO[Math.round(m.bearing_after/45)%8];if(m.type==='arrive')return 'Llegaste a destino';const x=(MOD[m.modifier]||'seguí')+(s.name?' por '+s.name:'');return x[0].toUpperCase()+x.slice(1)}
async function startGuide(p){
 if(!p)return;
 const go=async pos=>{
  G={dest:p,steps:[],i:0,line:null,warned:new Set(),last:'',lastAnn:0,total:map.distance(pos,[p.lat,p.lng])};
  G.flag=L.marker([p.lat,p.lng],{icon:L.divIcon({className:'',html:`<div class="pin sel"><div class="h" style="background:#101633"></div>${SV(IC.star,20)}</div>`,iconSize:[40,48],iconAnchor:[20,46]}),zIndexOffset:2000}).addTo(map);
  try{const r=await fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/foot/${pos[1]},${pos[0]};${p.lng},${p.lat}?overview=full&geometries=geojson&steps=true`);const j=await r.json(),rt=j.routes?.[0];
   if(rt){G.steps=rt.legs[0].steps;G.total=rt.distance||G.steps.reduce((x,y)=>x+(y.distance||0),0)||G.total;G.line=L.geoJSON(rt.geometry,{style:{color:'#2443e8',weight:8,opacity:.9,lineCap:'round'}}).addTo(map);map.flyToBounds(G.line.getBounds(),{duration:1,paddingTopLeft:mob()?[20,140]:[460,140],paddingBottomRight:mob()?[20,innerHeight*.48]:[40,40]})}}catch{}
  voz=true;$('#bVoz').setAttribute('aria-pressed',true);
  if(navigator.geolocation)G.watch=navigator.geolocation.watchPosition(onPos,()=>{},{enableHighAccuracy:true,maximumAge:3000});
  if(G.steps.length)G.i=1;
  announce(G.steps.length?`Vamos a ${p.n}. ${fmtD(G.total)} caminando. ${stepText(G.steps[0])}.`:`Vamos a ${p.n}. Está a ${fmtD(G.total)} hacia el ${RUMBO[Math.round(bearing(pos,[p.lat,p.lng])/45)%8]}.`);
 };
 if(me)go(me);else locate(go);
}
function announce(t){if(!G)return;G.last=t;G.lastAnn=Date.now();speak(t);render()}
function onPos(pos){
 if(!G)return;me=[pos.coords.latitude,pos.coords.longitude];gMe.clearLayers();gMe.addLayer(L.marker(me,{icon:meIcon()}));
 const d=map.distance(me,[G.dest.lat,G.dest.lng]);
 if(d<15){speak(`Llegaste a ${G.dest.n}.`);stopGuide();return}
 reports.filter(r=>r.st!=='Resuelto'&&!G.warned.has(r.id)&&map.distance(me,[r.lat,r.lng])<40).forEach(r=>{G.warned.add(r.id);announce(`Atención: a ${fmtD(map.distance(me,[r.lat,r.lng]))} hay un reporte de ${r.t.toLowerCase()}.`)});
 const s=G.steps[G.i];
 if(s){const ds=map.distance(me,[s.maneuver.location[1],s.maneuver.location[0]]);if(ds<15){announce(stepText(s)+'.');G.i++;return}if(ds<45&&!s._pre){s._pre=1;announce(`En ${fmtD(ds)}, ${stepText(s).toLowerCase()}.`);return}}
 if(Date.now()-G.lastAnn>40000)announce(s?`Vas bien. Faltan ${fmtD(d)}.`:`Faltan ${fmtD(d)} hacia el ${RUMBO[Math.round(bearing(me,[G.dest.lat,G.dest.lng])/45)%8]}.`);
 render();
}
function stopGuide(msg){if(!G)return;if(G.watch!=null)navigator.geolocation.clearWatch(G.watch);G.line&&map.removeLayer(G.line);G.flag&&map.removeLayer(G.flag);G=null;if(msg)speak(msg);render()}
function navBanner(){
 const n=$('#nav');if(!G){n.hidden=true;return}n.hidden=false;
 const s=G.steps[G.i]||G.steps[G.steps.length-1];
 n.innerHTML=`<div class="arr">${arrow(s)}</div><div><small>Hacia ${esc(G.dest.n)}</small><div class="now">${esc(G.last||'Calculando el camino…')}</div></div>`;
}
function vGuide(){
 const d=me?map.distance(me,[G.dest.lat,G.dest.lng]):G.total,min=Math.max(1,Math.round(d/70));
 return `<div class="navbot"><div><b>${fmtM(d)}</b><span>faltan</span></div><div><b>${min} min</b><span>a pie</span></div><div><b>${G.steps.length?Math.min(G.i,G.steps.length)+'/'+G.steps.length:'–'}</b><span>paso</span></div><button class="btn red" id="gEnd">Terminar</button></div>
 <button class="btn sun" id="gRep">${SV('<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',20)} Repetir indicación</button>
 ${G.steps.length?`<p class="sec">Recorrido</p><ol class="stl">${G.steps.map((s,k)=>`<li class="${k<G.i-1?'past':k===G.i-1?'cur':''}"><span class="mini">${arrow(s,20)}</span><span>${esc(stepText(s))}</span><small>${s.distance?fmtM(s.distance):''}</small></li>`).join('')}</ol>`:'<p style="color:var(--mute)">Sin ruta detallada: te guío por dirección y distancia.</p>'}`;
}

// ---------- ubicación
function locate(then){
 if(!navigator.geolocation){status('Este navegador no permite ubicación. Buscá tu dirección.');render();return}
 status('Buscando tu ubicación…',true);
 navigator.geolocation.getCurrentPosition(pos=>{
  me=[pos.coords.latitude,pos.coords.longitude];gMe.clearLayers();
  gMe.addLayer(L.circle(me,{radius:pos.coords.accuracy,color:'#1a73e8',weight:1,fillOpacity:.08}));gMe.addLayer(L.marker(me,{icon:meIcon(),title:'Tu ubicación'}));
  $('#bMe').classList.add('on');map.flyTo(me,17,{duration:1.1});status(`Te ubicamos (±${Math.round(pos.coords.accuracy)} m)`);then?.(me);render();
 },err=>{status(err.code===1?'No diste permiso de ubicación. Podés buscar tu dirección.':'No pudimos ubicarte. Probá de nuevo.');render()},{enableHighAccuracy:true,timeout:12000,maximumAge:30000});
}

// ---------- eventos
listen(document,'click',e=>{
 const t=e.target.closest('[data-v],[data-l],[data-p],[data-go],[data-say],[data-rt],#bVoz,#bBig,#bHc,#bMe,#bRep,#hereR,#again,#gRep,#gEnd,#exp,#grab,#bMe2');if(!t)return;
 if(t.dataset.v){if(t.dataset.v==='pan'){location.href=BASE+'/municipio';return}view=t.dataset.v;sent=null;if(view!=='rep')draft=null;render()}
 else if(t.dataset.l){const k=t.dataset.l;on.has(k)?on.delete(k):on.add(k);render()}
 else if(t.dataset.p){sel=t.dataset.p;const p=visible().find(x=>x.id===sel);if(p)map.flyTo([p.lat,p.lng],Math.max(map.getZoom(),17),{duration:.8});render();$('#body').scrollTop=0}
 else if(t.dataset.go)startGuide(visible().find(x=>x.id===t.dataset.go));
 else if(t.dataset.say){const p=visible().find(x=>x.id===t.dataset.say);if(p)speak(describe(p),true)}
 else if(t.dataset.rt){rtype=t.dataset.rt;document.querySelectorAll('[data-rt]').forEach(b=>b.setAttribute('aria-pressed',b===t))}
 else if(t.id==='bVoz'){voz=!voz;t.setAttribute('aria-pressed',voz);if(voz)speak('Voz activada. Te voy a ir leyendo lo que pasa.',true);else speechSynthesis?.cancel()}
 else if(t.id==='bBig'||t.id==='bHc'){const v=document.documentElement.classList.toggle(t.id==='bBig'?'big':'hc');t.setAttribute('aria-pressed',v);fabPos()}
 else if(t.id==='bMe'||t.id==='bMe2')locate();
 else if(t.id==='bRep'){view='rep';sent=null;if(mob())setSheet('');render()}
 else if(t.id==='hereR')locate(ll=>{draft={lat:ll[0],lng:ll[1]}});
 else if(t.id==='again'){sent=null;draft=null;render()}
 else if(t.id==='gRep')speak(G?.last,true);
 else if(t.id==='gEnd')stopGuide('Guía terminada.');
 else if(t.id==='grab'){const s=$('#sheet');setSheet(s.classList.contains('full')?'mini':s.classList.contains('mini')?'':'full')}
 else if(false){const csv='id,fecha,problema,detalle,lat,lng,estado\n'+reports.map(r=>[r.id,r.f,r.t,r.d,r.lat,r.lng,r.st].map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv'}));a.download='reportes-barrio-accesible.csv';a.click()}
});
listen(document,'change',async e=>{

});
listen(document,'submit',async e=>{
 e.preventDefault();
 if(e.target.id==='sf'){const q=$('#q').value.trim();if(!q)return;status('Buscando dirección…',true);try{const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=ar&q='+encodeURIComponent(q));const j=await r.json();if(!j[0]){status('No encontramos esa dirección. Probá con calle, altura y localidad.');return}map.flyTo([+j[0].lat,+j[0].lon],17,{duration:1.1});status(j[0].display_name.split(',').slice(0,3).join(','))}catch{status('No se pudo buscar la dirección.')}return}
 if(!draft)return;const btn=e.target.querySelector('button:not([type])');if(btn){btn.disabled=true;btn.textContent='Enviando…'}
 try{const r=await data.createReport({type:rtype,detail:$('#rd').value.trim()||'Sin detalle',lat:draft.lat,lng:draft.lng},$('#rf')?.files?.[0]);reports.unshift(fromDB(r.created_at?r:{...r,created_at:new Date().toISOString()}));sent=r.id;draft=null}catch(err){alert('No se pudo enviar el reporte. Probá de nuevo en un rato.');if(btn){btn.disabled=false;btn.textContent='Enviar reporte'}return}
 render();
});
if(new URLSearchParams(location.search).has('reportar'))view='rep';
render();loadOSM();loadLocals();loadReports();

 return ()=>{offs.forEach(f=>f());try{G&&stopGuide()}catch{};map.remove()};
}
