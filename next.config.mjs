// En GitHub Pages (GITHUB_PAGES=true) se exporta como sitio estático bajo /barrio-accesible.
// En local y en cualquier hosting con Node se comporta como antes.
const pages = process.env.GITHUB_PAGES === 'true';
const basePath = pages ? '/barrio-accesible' : '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  ...(pages && { output: 'export', basePath, trailingSlash: true }),
};
export default nextConfig;
