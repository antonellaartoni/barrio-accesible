'use client';
import { useEffect, useState } from 'react';
import { BASE } from '../../lib/base';
import Link from 'next/link';
import Shell from '../../components/Shell';
import Login from '../../components/Login';
import { getUser, signOut } from '../../lib/data';

const BENEFITS = [
  ['Aparecés en el mapa', 'Las personas con discapacidad y sus familias buscan dónde pueden ir sin barreras. Tu local aparece con su ficha completa.', '#1f9e70'],
  ['Te guían hasta la puerta', 'La app lleva a la gente caminando hasta tu local, con indicaciones por voz.', '#4a63e7'],
  ['Sello revisado por el municipio', 'Tu ficha se publica después de que el municipio la revisa. Eso le da confianza a quien te visita.', '#8462d8'],
  ['Gratis y en 5 minutos', 'Cargás lo que ofrecés (rampa, baño adaptado, carta en braille, horario tranquilo) desde el celular.', '#e08a2c'],
];

export default function Comercios() {
  const [user, setUser] = useState(undefined);
  useEffect(() => { getUser().then(setUser); }, []);
  return (
    <Shell user={user} onSignOut={async () => { await signOut(); setUser(null); }}>
      <section className="hero">
        <div>
          <h1>Sumá tu local al mapa accesible de tu barrio</h1>
          <p>Contá qué hace a tu comercio accesible y llegá a miles de personas que hoy no saben a dónde pueden ir.</p>
          {user ? <Link href="/comercios/mi-local" className="btn" style={{ textDecoration: 'none' }}>Ir a la ficha de mi local →</Link> : <a href="#entrar" className="btn" style={{ textDecoration: 'none' }}>Quiero sumarme</a>}
        </div>
        <svg viewBox="0 0 320 220" role="img" aria-label="Ilustración de un local con rampa" style={{ width: '100%', maxHeight: 260 }}>
          <rect x="40" y="70" width="240" height="130" rx="14" fill="#ffffff" stroke="#e8ebf4" strokeWidth="3" />
          <path d="M30 70h260l-16-38H46z" fill="#4a63e7" />
          <path d="M46 32h228" stroke="#3a50c9" strokeWidth="4" />
          {[0, 1, 2, 3, 4, 5].map(i => <path key={i} d={`M${46 + i * 38} 70v14a19 19 0 0 0 38 0V70`} fill={i % 2 ? '#ffd65c' : '#ffffff'} />)}
          <rect x="70" y="110" width="80" height="60" rx="8" fill="#eef1ff" />
          <rect x="180" y="104" width="64" height="96" rx="6" fill="#e7f6ef" stroke="#1f9e70" strokeWidth="3" />
          <path d="M120 200h80l-20-12h-60z" fill="#1f9e70" opacity=".85" />
          <circle cx="212" cy="140" r="16" fill="#1f9e70" />
          <g stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round"><circle cx="212" cy="132" r="1.6" fill="#fff" /><path d="M212 135v6h5l2 4" /><path d="M208 139a5 5 0 1 0 6.5 6" /></g>
          <path d="M0 200h320" stroke="#e8ebf4" strokeWidth="4" />
        </svg>
      </section>

      <section className="benefits" aria-label="Por qué sumarte">
        {BENEFITS.map(([t, d, c]) => (
          <div className="benefit" key={t}>
            <span className="bub" style={{ background: c, width: 40, height: 40, borderRadius: 13 }} aria-hidden="true">✓</span>
            <h3>{t}</h3><p>{d}</p>
          </div>
        ))}
      </section>

      <section id="entrar">
        {user === undefined ? null : user ? (
          <div className="panel"><h2>Ya entraste como {user.email}</h2><p className="lead">Completá o actualizá la ficha de tu local.</p><Link className="btn" href="/comercios/mi-local" style={{ textDecoration: 'none' }}>Ir a mi local →</Link></div>
        ) : (
          <Login next="/comercios/mi-local" title="Registrá tu local" demoHint="En modo demo entrás directo con cualquier mail." onDone={() => (location.href = BASE + '/comercios/mi-local')} />
        )}
      </section>
    </Shell>
  );
}
