import 'leaflet/dist/leaflet.css';
import './globals.css';
import InstallPrompt from '../components/InstallPrompt';
import { BASE } from '../lib/base';

export const metadata = {
  title: 'Barrio Accesible',
  description: 'Lugares accesibles, guía por voz y reportes de barreras en tu barrio.',
  manifest: `${BASE}/manifest.webmanifest`,
  appleWebApp: { capable: true, title: 'Barrio Accesible', statusBarStyle: 'default' },
  icons: { icon: `${BASE}/icons/icon-192.png`, apple: `${BASE}/icons/apple-touch-icon.png` },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#4a63e7',
};

export default function RootLayout({ children }) {
  return (
    <html lang="es-AR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Lexend:wght@500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        {children}
        <InstallPrompt />
      </body>
    </html>
  );
}
