'use client';
import { useEffect, useState } from 'react';
import { BASE } from '../lib/base';

// Registra el service worker y ofrece instalar la app en el celular.
export default function InstallPrompt() {
  const [evt, setEvt] = useState(null);
  const [ios, setIos] = useState(false);
  const [hide, setHide] = useState(true);

  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register(`${BASE}/sw.js`).catch(() => {});
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    let dismissed = false;
    try { dismissed = localStorage.getItem('ba_install_no') === '1'; } catch {}
    if (standalone || dismissed) return;
    const onPrompt = e => { e.preventDefault(); setEvt(e); setHide(false); };
    addEventListener('beforeinstallprompt', onPrompt);
    if (/iphone|ipad|ipod/i.test(navigator.userAgent)) { setIos(true); setTimeout(() => setHide(false), 4000); }
    return () => removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  if (hide) return null;
  const close = () => { setHide(true); try { localStorage.setItem('ba_install_no', '1'); } catch {} };
  return (
    <div className="install" role="dialog" aria-label="Instalar la app">
      <span style={{ fontSize: 15 }}>
        {ios ? <>Instalala: tocá <b>Compartir</b> y después <b>Agregar a inicio</b>.</> : <>Instalá Barrio Accesible en tu celular.</>}
      </span>
      {!ios && <button className="btn sun" style={{ minHeight: 44 }} onClick={async () => { evt?.prompt(); await evt?.userChoice; setHide(true); }}>Instalar</button>}
      <button className="rb" style={{ width: 40, height: 40, boxShadow: 'none' }} aria-label="Cerrar" onClick={close}>✕</button>
    </div>
  );
}
