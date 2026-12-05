# Barrio Accesible

App web para celular (se instala como app) que ayuda a moverse por el barrio sin barreras.

- **Vecinos:** mapa de lugares accesibles (datos de OpenStreetMap + comercios adheridos), guía a pie por voz, y reportes de rampas rotas, veredas, etc.
- **Comercios:** se registran con su mail, cargan su ficha de accesibilidad (rampa, baño adaptado, braille, LSA, horario TEA…) con fotos y ubicación, y quedan en revisión.
- **Municipios:** panel con su zona: reportes de vecinos (cambian el estado y exportan a Excel), aprobación de comercios, mapa de problemas y carga masiva de lugares (KML de Google My Maps, CSV o GeoJSON).

Stack: Next.js 14 + Supabase (base de datos, login por mail y fotos) + Leaflet con mapas de OpenStreetMap/CARTO. PWA con service worker.

Sin las variables de Supabase, la app funciona en **modo demo** (todo se guarda en el navegador), ideal para mostrarla.

**Demo:** https://antonellaartoni.github.io/barrio-accesible/ (modo demo, se publica sola con cada push a `main` desde `.github/workflows/pages.yml`). Para probar el build de Pages en local: `GITHUB_PAGES=true npm run build` genera la carpeta `out/`.

---

## Probar en tu compu

```bash
npm install
npm run dev
```
Abrí http://localhost:3000. En modo demo:
- `/comercios`: entrás con cualquier mail.
- `/municipio`: entrás con un mail que contenga la palabra *municipio* (ej.: `municipio@demo.com`).

## Subirlo (etapa 1)

### 1. Supabase (base de datos)
1. Creá una cuenta en https://supabase.com y un proyecto nuevo (región São Paulo).
2. Andá a **SQL Editor → New query**, pegá todo `supabase/schema.sql` y tocá **Run**.
3. En **Authentication → URL Configuration** poné la URL de tu sitio (la de Vercel) en *Site URL* y en *Redirect URLs*.
4. En **Project Settings → API** copiá la *Project URL* y la *anon public key*.

### 2. GitHub + Vercel (hosting)
1. Subí esta carpeta a un repo de GitHub (ya tiene un commit inicial: `git remote add origin … && git push -u origin main`).
2. En https://vercel.com → **Add New → Project** → importá el repo.
3. En *Environment Variables* cargá:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. **Deploy.** Si tenés dominio propio, lo conectás en Vercel → Settings → Domains.

### 3. Dar de alta un municipio
Al final de `supabase/schema.sql` están las 3 líneas para:
1. crear el municipio con el rectángulo de su zona,
2. asociar a la persona del municipio (primero tiene que entrar una vez a `/municipio` con su mail),
3. darte a vos rol `admin` (ves todos los municipios).

---

## Estructura

```
app/page.jsx                 mapa principal (vecinos)
app/comercios/page.jsx       landing + registro de comercios
app/comercios/mi-local/      ficha del local (formulario)
app/municipio/page.jsx       panel municipal
lib/mapapp.js                lógica del mapa, guía por voz y reportes
lib/data.js                  capa de datos (Supabase o modo demo)
lib/features.js              catálogo de lo que puede ofrecer un lugar
supabase/schema.sql          tablas, seguridad por filas (RLS) y fotos
public/manifest.webmanifest  PWA · public/sw.js service worker
```

## Próximas etapas (ideas)
- Notificar por mail al comercio cuando lo aprueban o le piden cambios.
- Que el vecino siga su reporte (“tu reporte pasó a En curso”).
- Captcha o límite de reportes por dispositivo para evitar spam.
- Límites reales de cada partido (polígono) en vez de rectángulo.
- Reseñas de accesibilidad hechas por usuarios.
- Exportar indicadores para informes del municipio.

Datos de mapa: © colaboradores de OpenStreetMap (ODbL) · © CARTO. Ruteo a pie: routing.openstreetmap.de. Búsqueda de direcciones: Nominatim.
