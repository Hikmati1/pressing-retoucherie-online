"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import {
  Analytics as VercelAnalytics,
  type BeforeSendEvent as VercelAnalyticsEvent,
} from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

type Consentement = "inconnu" | "accepte" | "refuse";
type EvenementVercel = { url: string; route?: string };

const COOKIE_CONSENTEMENT = "rgpd_stats";
const DUREE_CONSENTEMENT_SECONDES = 60 * 60 * 24 * 180;
const ID_GA4 = "G-MJ86LGLDVV";
const ROUTES_AUTORISEES = new Set([
  "/",
  "/mentions-legales",
  "/cgu",
  "/politique-confidentialite",
]);
const UUID_RE =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

type FenetreAnalytics = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  __ga4Initialise?: boolean;
};

// Lecture pure (aucun effet de bord). Ancien cookie « 1 » = accord donné pour
// Google Analytics seul, avant l'ajout de Vercel Analytics / Speed Insights :
// on le traite comme « inconnu » pour redemander un choix spécifique.
// « 2 » = accord des versions précédentes (mesure d'audience seule) : le
// périmètre a été élargi à la mesure publicitaire (T231), donc un ancien accord
// ne peut pas couvrir ce qu'il ne mentionnait pas — on redemande le choix.
function lireConsentement(): Consentement {
  const cookie = document.cookie
    .split(";")
    .map((partie) => partie.trim())
    .find((partie) => partie.startsWith(`${COOKIE_CONSENTEMENT}=`));

  if (!cookie) return "inconnu";

  const valeur = cookie.slice(COOKIE_CONSENTEMENT.length + 1);
  if (valeur === "3") return "accepte";
  if (valeur === "0") return "refuse";
  return "inconnu";
}

function ecrireConsentement(consentement: Exclude<Consentement, "inconnu">) {
  const valeur = consentement === "accepte" ? "3" : "0";
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE_CONSENTEMENT}=${valeur}; Max-Age=${DUREE_CONSENTEMENT_SECONDES}; Path=/; SameSite=Lax${secure}`;
}

function annoncerConsentement(consentement: Consentement) {
  if (typeof BroadcastChannel === "undefined") return;
  const canal = new BroadcastChannel("rgpd-consentement-mesure");
  canal.postMessage(consentement);
  canal.close();
}

// Validation de route utilisée aussi par le filtrage Vercel, qui conserve son
// URL sans paramètres.
function urlNettoyee(urlBrute: string): { url: string; pathname: string } | null {
  try {
    const url = new URL(urlBrute, window.location.origin);
    if (
      url.origin !== window.location.origin ||
      !ROUTES_AUTORISEES.has(url.pathname) ||
      UUID_RE.test(url.pathname)
    ) {
      return null;
    }
    return { url: `${url.origin}${url.pathname}`, pathname: url.pathname };
  } catch {
    return null;
  }
}

// Le référent externe n'est plus un motif de rejet : par défaut les navigateurs
// n'envoient que l'origine (strict-origin-when-cross-origin), jamais le chemin.
function filtrerEvenementVercel<T extends EvenementVercel>(evenement: T): T | null {
  if (lireConsentement() !== "accepte") return null;

  const pageActuelle = urlNettoyee(window.location.href);
  if (!pageActuelle) return null;

  const urlSure = urlNettoyee(evenement.url);
  if (!urlSure || urlSure.pathname !== pageActuelle.pathname) return null;
  if (evenement.route && evenement.route !== pageActuelle.pathname) return null;

  return {
    ...evenement,
    url: urlSure.url,
    ...(evenement.route ? { route: urlSure.pathname } : {}),
  } as T;
}

// Supprime _ga / _ga_* sur le host ET sur chaque domaine parent : GA4 pose ses
// cookies sur pressing-retoucherie.com (pas sur www.), il faut donc viser aussi
// « .pressing-retoucherie.com ».
function supprimerCookiesGoogleAnalytics() {
  const noms = document.cookie
    .split(";")
    .map((partie) => partie.trim().split("=", 1)[0])
    .filter((nom) => nom === "_ga" || nom.startsWith("_ga_"));
  const secure = window.location.protocol === "https:" ? "; Secure" : "";

  const parties = window.location.hostname.split(".");
  const domaines = [""];
  for (let i = 0; i < parties.length - 1; i++) {
    const d = parties.slice(i).join(".");
    domaines.push(`; Domain=${d}`, `; Domain=.${d}`);
  }

  for (const nom of noms) {
    for (const domaine of domaines) {
      document.cookie = `${nom}=; Max-Age=0; Path=/${domaine}; SameSite=Lax${secure}`;
    }
  }
}

function reglerBlocageGA4(bloque: boolean) {
  Reflect.set(window, `ga-disable-${ID_GA4}`, bloque);
}

// Une seule source de vérité pour Consent Mode. L'accord du visiteur couvre la
// mesure d'audience ET la mesure d'efficacité publicitaire : sans ad_storage
// accordé, Google Ads ne peut pas valider l'action de conversion
// « Nouvelle inscription - Carte fidélité » ni compter les inscriptions (T231).
function majConsentementGoogle(accorde: boolean) {
  const f = window as FenetreAnalytics;
  const etat = accorde ? "granted" : "denied";
  f.gtag?.("consent", "update", {
    analytics_storage: etat,
    ad_storage: etat,
    ad_user_data: etat,
    ad_personalization: etat,
  });
}

// Applique un choix à Google, y compris le retrait (aussi appelé quand le choix
// vient d'un autre onglet).
function appliquerChoixGoogle(choix: Exclude<Consentement, "inconnu">) {
  if (choix === "accepte") {
    reglerBlocageGA4(false);
    majConsentementGoogle(true);
  } else {
    majConsentementGoogle(false);
    reglerBlocageGA4(true);
    supprimerCookiesGoogleAnalytics();
  }
}

function activerGA4(urlPage: string) {
  if (lireConsentement() !== "accepte") return;

  const fenetre = window as FenetreAnalytics;
  if (!fenetre.gtag) return;

  if (!fenetre.__ga4Initialise) {
    fenetre.gtag("js", new Date());
    fenetre.gtag("config", ID_GA4, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
    fenetre.__ga4Initialise = true;
  }

  fenetre.gtag("event", "page_view", {
    page_location: urlPage,
    page_title: document.title,
  });
}

function GestionnaireConsentement() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [consentement, setConsentement] = useState<Consentement>("inconnu");
  const [pret, setPret] = useState(false);
  const [preferencesOuvertes, setPreferencesOuvertes] = useState(false);
  const derniereVueGA4 = useRef<string | null>(null);

  useEffect(() => {
    const consentementInitial = lireConsentement();
    setConsentement(consentementInitial);
    setPret(true);
    if (consentementInitial === "accepte") appliquerChoixGoogle("accepte");

    if (typeof BroadcastChannel === "undefined") return;
    const canal = new BroadcastChannel("rgpd-consentement-mesure");
    canal.onmessage = (event: MessageEvent<Consentement>) => {
      if (!["inconnu", "accepte", "refuse"].includes(event.data)) return;
      // On relit le cookie : c'est lui la source de vérité, pas le message.
      const choix = lireConsentement();
      setConsentement(choix);
      derniereVueGA4.current = null;
      // Propage aussi le RETRAIT dans cet onglet (avant : seul « accepté »
      // était géré, les événements automatiques de GA4 continuaient).
      if (choix !== "inconnu") appliquerChoixGoogle(choix);
    };
    return () => canal.close();
  }, []);

  // Calculé depuis `pathname` (et non window.location) : pendant le rendu d'une
  // navigation App Router, window.location peut encore montrer l'ancienne page.
  const pageAutorisee = pret && consentement === "accepte"
    ? urlNettoyee(pathname)
    : null;
  const query = searchParams.toString();
  const urlPublique = pageAutorisee
    ? `${window.location.origin}${pathname}${query ? `?${query}` : ""}`
    : null;

  useEffect(() => {
    if (!urlPublique || consentement !== "accepte") {
      derniereVueGA4.current = null;
      return;
    }
    if (derniereVueGA4.current !== urlPublique) {
      activerGA4(urlPublique);
      derniereVueGA4.current = urlPublique;
    }
  }, [consentement, urlPublique]);

  // T197 : ni bandeau ni bouton RGPD sur /admin (page interne de Hikmati) —
  // le site public les garde. Tous les hooks restent appelés (instance partagée
  // par le layout racine) ; aucune mesure d'audience ne cible /admin de toute façon.
  if (pathname?.startsWith("/admin")) return null;

  function choisirConsentement(choix: Exclude<Consentement, "inconnu">) {
    ecrireConsentement(choix);
    setConsentement(choix);
    setPreferencesOuvertes(false);
    derniereVueGA4.current = null;
    appliquerChoixGoogle(choix);
    annoncerConsentement(choix);
  }

  const montrerPreferences = pret && (consentement === "inconnu" || preferencesOuvertes);

  return (
    <>
      {urlPublique && consentement === "accepte" && (
        <>
          <VercelAnalytics
            beforeSend={(evenement: VercelAnalyticsEvent) =>
              filtrerEvenementVercel(evenement)
            }
          />
          <SpeedInsights beforeSend={filtrerEvenementVercel} />
        </>
      )}

      {pret && !preferencesOuvertes && consentement !== "inconnu" && (
        <button
          type="button"
          onClick={() => setPreferencesOuvertes(true)}
          style={{
            position: "fixed",
            left: 12,
            bottom: 12,
            zIndex: 99998,
            border: "1px solid #6b7280",
            borderRadius: 999,
            padding: "8px 12px",
            background: "#111827",
            color: "#fff",
            font: "12px system-ui,-apple-system,sans-serif",
            cursor: "pointer",
          }}
        >
          Préférences de confidentialité
        </button>
      )}

      {montrerPreferences && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Préférences de mesure d’audience"
          style={{
            position: "fixed",
            left: 12,
            right: 12,
            bottom: 12,
            zIndex: 99999,
            maxWidth: 640,
            margin: "0 auto",
            background: "#111827",
            color: "#fff",
            padding: 18,
            borderRadius: 14,
            font: "14px/1.5 system-ui,-apple-system,sans-serif",
            boxShadow: "0 8px 30px rgba(0,0,0,.35)",
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 5 }}>
            Mesure d’audience et d’efficacité publicitaire
          </div>
          <div style={{ opacity: 0.9, marginBottom: 12 }}>
            La balise Google est chargée dès l’affichage du site, mais aucun cookie ni mesure
            n’est activé avant votre accord. Après accord, Google Analytics 4 mesure les pages
            publiques (avec leurs paramètres d’URL pour l’attribution), Google Ads mesure
            l’efficacité des campagnes publicitaires (par exemple quand une carte de fidélité
            est créée après une annonce), et Vercel Analytics et Speed Insights mesurent les
            visites et les performances sur les pages autorisées. Vous pourrez retirer votre
            accord à tout moment.
            {" "}
            <a href="/politique-confidentialite" style={{ color: "#bfdbfe", textDecoration: "underline" }}>
              En savoir plus
            </a>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => choisirConsentement("accepte")}
              style={{
                flex: 1,
                minWidth: 130,
                padding: "10px 14px",
                border: "1px solid #2563eb",
                borderRadius: 9,
                background: "#2563eb",
                color: "#fff",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Accepter
            </button>
            <button
              type="button"
              onClick={() => choisirConsentement("refuse")}
              style={{
                flex: 1,
                minWidth: 130,
                padding: "10px 14px",
                border: "1px solid #6b7280",
                borderRadius: 9,
                background: "#374151",
                color: "#fff",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {consentement === "accepte" ? "Retirer mon accord" : "Refuser"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default function ConsentementMesure() {
  return (
    <Suspense fallback={null}>
      <GestionnaireConsentement />
    </Suspense>
  );
}
