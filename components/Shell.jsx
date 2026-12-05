'use client';
import Link from 'next/link';
import { DEMO } from '../lib/data';

export const Logo = ({ size = 40 }) => (
  <span className="logo" style={{ width: size, height: size }}>
    <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="4.5" r="1.8" fill="#fff" stroke="none" />
      <path d="M12 8v6h5l2 5" /><path d="M8.5 11.5a5 5 0 1 0 6.5 6.2" />
    </svg>
  </span>
);

export default function Shell({ children, user, onSignOut }) {
  return (
    <div className="page">
      <div className="wrap">
        <header className="topbar">
          <Link href="/" className="brandlink"><Logo /><b>Barrio Accesible</b></Link>
          <nav className="navlinks" aria-label="Secciones">
            <Link href="/">Mapa</Link>
            <Link href="/comercios">Comercios</Link>
            <Link href="/municipio">Municipios</Link>
            {user && <button className="btn ghost" style={{ minHeight: 40, padding: '6px 12px' }} onClick={onSignOut}>Salir</button>}
          </nav>
        </header>
        {DEMO && <p className="demo">Modo demo: los datos se guardan solo en este navegador. Con Supabase conectado se guardan en la base real.</p>}
        {children}
      </div>
    </div>
  );
}
