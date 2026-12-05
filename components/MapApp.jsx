'use client';
import { useEffect, useRef } from 'react';
import { MARKUP } from './markup';
import * as data from '../lib/data';

export default function MapApp() {
  const ref = useRef(null);
  useEffect(() => {
    let cleanup = () => {};
    let alive = true;
    (async () => {
      const L = (await import('leaflet')).default;
      const { initMapApp } = await import('../lib/mapapp');
      if (alive) cleanup = initMapApp(L, data);
    })();
    return () => { alive = false; cleanup(); };
  }, []);
  return <div ref={ref} dangerouslySetInnerHTML={{ __html: MARKUP }} />;
}
