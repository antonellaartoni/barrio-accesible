// Prefijo de rutas: '' en local/Vercel, '/barrio-accesible' en GitHub Pages.
// Lo completa next.config.mjs. Next agrega solo el prefijo en <Link> y router,
// pero no en location.href, HTML armado a mano ni metadata: ahí se usa BASE.
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
