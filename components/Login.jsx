'use client';
import { useState } from 'react';
import { signIn, DEMO } from '../lib/data';

export default function Login({ next, title = 'Entrá con tu mail', hint, demoHint, onDone }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState('idle');
  const [err, setErr] = useState('');
  async function submit(e) {
    e.preventDefault();
    setState('loading'); setErr('');
    try {
      const r = await signIn(email.trim(), next);
      if (r.demo) { onDone?.(); return; }
      setState('sent');
    } catch (e) { setErr('No pudimos enviar el mail. Revisá la dirección y probá de nuevo.'); setState('idle'); }
  }
  if (state === 'sent') return (
    <div className="msg ok" role="status">Te mandamos un link a <b>{email}</b>. Abrilo desde este mismo dispositivo para entrar.</div>
  );
  return (
    <form onSubmit={submit} className="panel" style={{ maxWidth: 520 }}>
      <h2>{title}</h2>
      <p className="lead">{hint || 'Sin contraseñas: te llega un link al mail y con eso entrás.'}</p>
      <div className="field">
        <label htmlFor="email">Mail</label>
        <input id="email" className="inp" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="tu@mail.com" />
        {DEMO && demoHint && <small>{demoHint}</small>}
      </div>
      {err && <p className="msg err">{err}</p>}
      <button className="btn" disabled={state === 'loading'} style={{ width: '100%' }}>{state === 'loading' ? 'Enviando…' : 'Recibir link para entrar'}</button>
    </form>
  );
}
