
// T151 — En-têtes de sécurité (aucune config existante avant ce fichier).
// CSP calibrée sur ce que ce site charge RÉELLEMENT (audit app/ + components/) :
//   • Vercel Analytics : charge /_vercel/insights/script.js (même origine),
//     repli https://va.vercel-scripts.com (dev / anciennes versions)
//   • T174 — Google Analytics 4 (G-MJ86LGLDVV) : chargé UNIQUEMENT après le
//     « Accepter » du bandeau cookies (rgpd_stats, voir app/layout.tsx).
//     Ouvertures requises : script-src googletagmanager.com (la balise),
//     connect-src/img-src google-analytics.com + analytics.google.com (pings).
//   • T246 — Google Ads (AW-872774484) : la mesure des conversions passe par
//     googleads.g.doubleclick.net, ad.doubleclick.net, www.googleadservices.com,
//     www.google.com (rmkt/ccm collect) et des pixels img sur googletagmanager.com.
//     Sans ces ouvertures, la CSP bloquait TOUS les pings de mesure :
//     « Conversion has never received data » depuis le 28/11 (blocages
//     constatés dans Tag Assistant le 15/12/2026). Domaines Google uniquement.
//   • une seule iframe : carte Google Maps sur l'accueil → frame-src google
//   • Supabase uniquement côté serveur → connect-src serré sur 'self'
//   • images : logo/bannière + QR générés par /api/qr (même origine), canvas → data:/blob:
//   • PWA admin : manifest + service worker même origine
//   • « unsafe-inline » pour scripts/styles : requis par Next.js (hydratation
//     __next_f, JSON-LD), par les styles Tailwind critiques et par le bandeau
//     cookies — sans nonce, on ne peut pas faire autrement sans middleware dédié.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://ad.doubleclick.net https://www.google.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.google.com https://google.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://ad.doubleclick.net https://td.doubleclick.net",
  "font-src 'self'",
  "connect-src 'self' https://va.vercel-scripts.com https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.google.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://ad.doubleclick.net https://td.doubleclick.net",
  "frame-src https://www.google.com https://maps.google.com https://googleads.g.doubleclick.net https://td.doubleclick.net https://www.googletagmanager.com",
  "frame-ancestors 'self'", // anti-clickjacking : le site ne peut être encadré que par lui-même
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

const securityHeaders = [
  { key: 'Content-Security-Policy', value: CSP },
  { key: 'X-Content-Type-Options', value: 'nosniff' }, // interdit le MIME-sniffing
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' }, // doublon de frame-ancestors, pour vieux navigateurs
  // caméra autorisée (scan code-barres admin), micro/géoloc interdits
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: process.cwd(),
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ]
  },
}

export default nextConfig
