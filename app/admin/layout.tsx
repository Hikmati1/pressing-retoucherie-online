import type { Metadata, Viewport } from "next";

// T135 : l'admin est installable comme application (PWA).
// Manifeste dédié (start_url /admin) + méta iOS pour l'ajout à l'écran d'accueil.
// T143 : page jamais indexée par Google (noindex,nofollow) — la connexion reste invisible dans les recherches.
export const metadata: Metadata = {
  title: "Admin — Pressing & Retoucherie",
  manifest: "/admin-app.webmanifest",
  robots: { index: false, follow: false },
  appleWebApp: {
    capable: true,
    title: "Pressing Admin",
    statusBarStyle: "default",
  },
  icons: {
    apple: "/icons/icon-180.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0F3D2E",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
