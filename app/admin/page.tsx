'use client'
import Image from 'next/image';
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import jsQR from 'jsqr'
import InstalleApp from '../../components/InstalleApp'
import Icone, { type IconNom } from '../../components/Icone'
import styles from './admin.module.css'

type Customer = { id: string; full_name: string; phone: string; email: string | null; orders_in_cycle: number; rewards_redeemed: number; derniere_commande: string | null; en_cours?: boolean; created_at?: string | null }
type Order = { id: string; order_number: number | null; recu_num?: number | null; items: { label: string; qty: number }[] | null; status: string; note: string | null; montant: number | null; montant_avant: number | null; remise_pourcent: number | null; paye: boolean; montant_paye: number | null; created_at: string }
type OrdreEnCours = { id: string; customer_id: string; nom: string; items: { label: string; qty: number }[] | null; note: string | null; status: string; montant: number | null; paye: boolean; montant_paye: number | null; created_at: string; recu_num?: number | null }

// T227 : clients à relancer — pas vus depuis 30 jours ou plus (dernier dépôt, sinon inscription) et aucun dépôt en cours
const JOURS_RELANCE = 30
function activiteClient(c: Customer): number {
  const t1 = c.derniere_commande ? new Date(c.derniere_commande).getTime() : NaN
  if (!Number.isNaN(t1)) return t1
  const t2 = c.created_at ? new Date(c.created_at).getTime() : NaN
  return Number.isNaN(t2) ? 0 : t2
}
function joursAbsence(c: Customer): number | null {
  const t = activiteClient(c)
  return t > 0 ? Math.floor((Date.now() - t) / 86400000) : null
}
function estAbsent(c: Customer): boolean {
  if (c.en_cours) return false
  const j = joursAbsence(c)
  return j != null && j >= JOURS_RELANCE
}
// Numéro affiché sur le reçu : numéro GLOBAL du magasin (unique pour chaque ticket)
const numRecu = (o: Order | OrdreEnCours) => o.recu_num ?? (o as Order).order_number ?? '—'
// T116 : chargement progressif — 39 cartes d'un coup alourdissaient la page ; on montre 12, « Afficher plus » complète
const PAGE_CLIENTS = 12
// T117 : horaires d'ouverture du magasin (clé = getDay() : 0 = dimanche) — badge Ouvert/Fermé du tableau de bord
const HORAIRES: ({ ouvre: number; ferme: number; texte: string } | null)[] = [
  null, // dimanche : fermé
  { ouvre: 8.5, ferme: 18.5, texte: '8h30 – 18h30' }, // lundi
  { ouvre: 8.5, ferme: 18.5, texte: '8h30 – 18h30' }, // mardi
  { ouvre: 9, ferme: 18.5, texte: '9h – 18h30' }, // mercredi
  { ouvre: 8.5, ferme: 18.5, texte: '8h30 – 18h30' }, // jeudi
  { ouvre: 9, ferme: 18.5, texte: '9h – 18h30' }, // vendredi
  { ouvre: 9.5, ferme: 18.5, texte: '9h30 – 18h30' }, // samedi
]

// Liste complète = grille tarifaire du site (3 catégories) + services retoucherie (même liste sur le site public)
const CATEGORIES: { titre: string; articles: string[] }[] = [
  { titre: '🧼 Pressing', articles: ['Pantalon', 'Jupe', 'Pull', 'Veste', 'Chemise', 'Chemise pliée', 'Costume tailleur', 'Robe', 'Chemisier', 'Manteau', 'Cravate', 'Foulard', 'Casquette', 'Sac', 'Blouson', 'Doudoune', 'Vêtement de cérémonie', 'Gilet', 'Peau et cuir'] },
  { titre: '🛋️ Ameublement', articles: ['Couette synthétique', 'Couette plume', 'Couverture', 'Dessus de lit', 'Housse de clic-clac', 'Coussin', 'Housse de coussin', 'Voilage', 'Rideau', 'Double rideau', 'Tapis'] },
  { titre: '🌀 Blanchisserie', articles: ['Blouse', 'Drap', 'Taie', 'Traversin', 'Housse de couette', 'Serviette de table', 'Nappe', 'Serviette de toilette', 'Repassage chemise sur cintre', 'Repassage chemise pliée'] },
  { titre: '🪡 Retoucherie', articles: ['Ourlet piqué simple', 'Ourlet invisible', 'Ourlet surfilé piqué', 'Ourlet revers / fentes', 'Ourlet revers + talonnette', 'Ourlet invisible + talonnette', 'Reprendre / relâcher taille pantalon ville', 'Reprendre taille pantalon ceinture surpiquée', 'Resserrer bas', 'Resserrer bas surpiqué', 'Changer fermeture à glissière', 'Ourlet manches', 'Ourlet manches avec fentes', 'Bas manteau', 'Bas veste', 'Fermeture blouson enfant', 'Fermeture blouson', 'Fermeture poche passe-poilée', 'Fermeture blouson cuir', 'Ourlet manches surfilés piqués', 'Ourlet bas simple', 'Ourlet bas arrondi', 'Ourlet bas manches avec pattes', 'Retourner col', 'Reprendre côtés', 'Ourlet simple', 'Ourlet invisible avec doublure', 'Supplément base large ou plissée', 'Reprendre / relâcher taille', 'Reprendre côtés robe', 'Ourlet jupe par taille', 'Reprendre bretelle', 'Changer doublure jupe', 'Fermeture jupe', 'Fermeture robe', 'Ourlet rideau', 'Pose de bouton', 'Reprise déchirure', 'Changer doublure manteau, veste, jupe'] },
]
const STATUT: Record<string, { label: string; classe: string }> = {
  depose: { label: 'Déposée', classe: 'bg-amber-100 text-amber-800' },
  pret: { label: 'Prête à rendre', classe: 'bg-blue-100 text-blue-800' },
  rendu: { label: 'Rendue', classe: 'bg-green-100 text-green-800' },
}
const euro = (m: number | null | undefined) => (m == null ? '' : Number(m).toFixed(2).replace('.', ',') + ' €')
// « Veste » si 1 seul, « 2× Pantalon » si plusieurs
const ligneArt = (i: { label: string; qty: number }) => (i.qty > 1 ? `${i.qty}× ${i.label}` : i.label)
// Emoji du service d'un article (🧼 pressing, 🪡 retoucherie…) pour l'historique
const emoArt = (label: string) => {
  const cat = CATEGORIES.find(c => c.articles.includes(label))
  return cat ? cat.titre.split(' ')[0] + ' ' : ''
}
// Recherche tolérante : ignore espaces, points, tirets (nom ou numéro)
const normaliser = (s: string) => (s || '').toLowerCase().replace(/[\s.\-()]/g, '')
// Téléphone lisible : 0668444704 → 06 68 44 47 04
const telAffiche = (p: string) => {
  const d = (p || '').replace(/\D/g, '')
  return d.length === 10 && d.startsWith('0') ? d.replace(/(\d{2})(?=\d)/g, '$1 ') : p
}
// Date du dernier dépôt : « aujourd'hui », « hier » ou « 3 nov. 2026 »
const dateDepot = (iso: string | null) => {
  if (!iso) return null
  const d = new Date(iso)
  if (isNaN(d.getTime())) return null
  const debutJour = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = Math.round((debutJour(new Date()) - debutJour(d)) / 86400000)
  if (diff === 0) return "aujourd'hui"
  if (diff === 1) return 'hier'
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}
// État de paiement d'un dépôt : payée / partiellement payée / non payée
const etatPaiement = (o: Order): 'payee' | 'partielle' | 'impayee' =>
  o.paye ? 'payee' : (Number(o.montant_paye) || 0) > 0 ? 'partielle' : 'impayee'
const restePaiement = (o: Order) =>
  o.montant != null ? Math.max(0, Number(o.montant) - (Number(o.montant_paye) || 0)) : null

// t105 : mini-graphique (sparkline) avec les VRAIES données des 7 derniers jours
function Spark({ data, color }: { data: number[]; color: string }) {
  if (!data || data.length < 2) return null
  const max = Math.max(...data, 1)
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${28 - (v / max) * 22}`)
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="w-12 h-5" aria-hidden="true">
      <polygon points={`0,30 ${pts.join(' ')} 100,30`} fill={color} opacity="0.13" />
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

type Vue = 'tableau' | 'clients' | 'commandes' | 'fidelite' | 'paiements' | 'rapports' | 'parametres' | 'aide'
// T149 : icônes SVG cohérentes (composant Icone) à la place des emojis
const NAV: { vue: Vue; icon: IconNom; label: string; court: string }[] = [
  { vue: 'tableau', icon: 'maison', label: 'Tableau de bord', court: 'Tableau' },
  { vue: 'clients', icon: 'clients', label: 'Clients', court: 'Clients' },
  { vue: 'commandes', icon: 'liste', label: 'Commandes', court: 'Commandes' },
  { vue: 'fidelite', icon: 'cadeau', label: 'Fidélité', court: 'Fidélité' },
  { vue: 'paiements', icon: 'carte', label: 'Paiements', court: 'Paiements' },
  { vue: 'rapports', icon: 'graphique', label: 'Rapports', court: 'Rapports' },
  { vue: 'parametres', icon: 'reglages', label: 'Paramètres', court: 'Réglages' },
]

export default function AdminPage() {
  const [pw, setPw] = useState(''), [ok, setOk] = useState(false), [error, setError] = useState('')
  const [customers, setCustomers] = useState<Customer[]>([])
  const [search, setSearch] = useState('')
  // Demande t97 : lecteur de cartes — la caméra lit le QR du client et ouvre sa fiche
  const [scanOpen, setScanOpen] = useState(false)
  const [scanMsg, setScanMsg] = useState('')
  const [clip, setClip] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  // Demande t91 : les clients « Tout rendu » sont cachés par défaut (tableau de bord) — l'onglet Clients les affiche
  // t105 : navigation complète sur le modèle de la maquette (7 onglets)
  const [vue, setVue] = useState<Vue>('tableau')
  // T203 (zip étape 2) : filtres d'annuaire clients — purement côté interface, sans modifier les données.
  const [filtreClients, setFiltreClients] = useState<'tous' | 'en_cours' | 'recompense' | 'absents'>('tous')
  // T203 : jour sélectionné dans le graphique d'activité (détail des dépôts du jour) — null = aucun
  const [jourSel, setJourSel] = useState<number | null>(null)
  // T155 : indice discret « d'autres onglets » sur la barre de menu défilante (mobile) —
  // le chevron collant disparaît quand on atteint le bout de la liste.
  const [tabReste, setTabReste] = useState(false)
  const navRef = useRef<HTMLElement | null>(null)
  const majIndiceTabs = useCallback(() => {
    const el = navRef.current
    if (!el) return
    setTabReste(el.scrollWidth - el.scrollLeft - el.clientWidth > 24)
  }, [])
  useEffect(() => {
    window.addEventListener('resize', majIndiceTabs)
    return () => window.removeEventListener('resize', majIndiceTabs)
  }, [majIndiceTabs])
  // T116 : nombre de cartes affichées ; revient à 12 à chaque nouvelle recherche (la fiche cherchée reste donc visible)
  const [limiteClients, setLimiteClients] = useState(PAGE_CLIENTS)
  useEffect(() => { setLimiteClients(PAGE_CLIENTS) }, [search])
  // T122 : bouton « Prêtes à rendre » du tableau de bord — affiche toutes les commandes au statut « prête »
  const [voirPretes, setVoirPretes] = useState(false)
  // T128 : « Marquer rendue » appuyé par erreur — bannière « Annuler » 8 s (hooks AVANT le retour de connexion, règle de React)
  const [annulable, setAnnulable] = useState<{ id: string; nom: string } | null>(null)
  const annulTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // T117 : horloge du comptoir — null au rendu serveur puis remplie côté navigateur (aucun écart d'hydratation)
  const [maintenant, setMaintenant] = useState<Date | null>(null)
  useEffect(() => {
    setMaintenant(new Date())
    const t = setInterval(() => setMaintenant(new Date()), 10000)
    return () => clearInterval(t)
  }, [])
  const [seenTs, setSeenTs] = useState<number | null>(null)
  useEffect(() => { let v = localStorage.getItem('lastSeenTs'); if (!v) { v = String(Date.now()); localStorage.setItem('lastSeenTs', v); } setSeenTs(Number(v)) }, [])
  // Animation d'apparition des segments de fidélité (remplissage gauche → droite au chargement)
  const [anime, setAnime] = useState(false)
  useEffect(() => { const t = setTimeout(() => setAnime(true), 80); return () => clearTimeout(t) }, [])
  const newCount = seenTs === null ? 0 : customers.filter((c: any) => c.created_at && new Date(c.created_at).getTime() > seenTs).length
  const markSeen = () => { const n = Date.now(); localStorage.setItem('lastSeenTs', String(n)); setSeenTs(n) }
  // Nouveaux clients des 7 derniers jours (tuile statistique) — created_at renvoyé par l'API depuis t105
  const nbNouveauxSemaine = customers.filter((c: any) => c.created_at && new Date(c.created_at).getTime() > Date.now() - 604800000).length
  // T203 : nouveaux clients de la semaine précédente (comparaison affichée sous la carte)
  const nbNouveauxSemainePrec = customers.filter((c: any) => { const t = c.created_at ? new Date(c.created_at).getTime() : 0; return t > Date.now() - 1209600000 && t <= Date.now() - 604800000 }).length
  const [stats, setStats] = useState<any>(null)
  useEffect(() => {
    // les stats se chargent avec la liste
    fetch('/api/admin/stats', { cache: 'no-store' }).then(r => r.json()).then(d => setStats(d.stats ?? d)).catch(() => {})
  }, [customers])

  async function load() {
    const r = await fetch('/api/admin', { cache: 'no-store' })
    if (!r.ok) return false
    setCustomers((await r.json()).customers)
    return true
  }

  async function login(p: string) {
    setError('')
    try {
      const connexion = await fetch('/api/admin/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: p }),
        cache: 'no-store',
      })
      if (!connexion.ok) {
        const d = await connexion.json().catch(() => ({}))
        setError(typeof d.error === 'string' && d.error.startsWith('Trop') ? d.error : (d.error || 'Mot de passe incorrect'))
        return
      }
      const r = await fetch('/api/admin', { cache: 'no-store' })
      if (!r.ok) {
        setError('Connexion établie, mais chargement du tableau de bord impossible. Réessayez.')
        return
      }
      setCustomers((await r.json()).customers)
      setOk(true)
      setPw('')
    } catch {
      setError('Connexion impossible — vérifiez votre connexion Internet et réessayez.')
    }
  }

  useEffect(() => {
    // Nettoyer les anciens secrets enregistrés par les versions précédentes.
    sessionStorage.removeItem('pw')
    localStorage.removeItem('pw-remember')
    let actif = true
    fetch('/api/admin', { cache: 'no-store' })
      .then(async r => {
        if (!r.ok) return null
        return await r.json()
      })
      .then(d => {
        if (actif && d?.customers) { setCustomers(d.customers); setOk(true) }
      })
      .catch(() => {})
    return () => { actif = false }
  }, [])

  // Déconnexion : le serveur invalide le cookie HttpOnly dans le navigateur.
  async function deconnexion() {
    try { await fetch('/api/admin/session', { method: 'DELETE', cache: 'no-store' }) } catch { /* l'état local est quand même fermé */ }
    sessionStorage.removeItem('pw')
    localStorage.removeItem('pw-remember')
    setOk(false); setCustomers([]); setVue('tableau'); setMenuOpen(false)
  }

  // Sauvegarde Excel (t107, demande Hikmati) : télécharge tous les clients, dépôts et récompenses
  const [saveBusy, setSaveBusy] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')
  async function telechargerSauvegarde() {
    setSaveBusy(true); setSaveMsg('')
    try {
      const r = await fetch('/api/admin/export', { cache: 'no-store' })
      if (!r.ok) throw new Error('refus')
      const blob = await r.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `sauvegarde-pressing-${new Intl.DateTimeFormat('en-CA').format(new Date())}.xlsx`
      document.body.appendChild(a); a.click(); a.remove()
      URL.revokeObjectURL(url)
      setSaveMsg('✅ Sauvegarde téléchargée — gardez ce fichier en lieu sûr.')
    } catch {
      setSaveMsg('❌ Téléchargement impossible — vérifiez votre connexion et réessayez.')
    } finally {
      setSaveBusy(false)
    }
  }

  // Changement du mot de passe (demande Hikmati, 13 nov 2026) — Paramètres → Sécurité
  // La session HttpOnly est renouvelée côté serveur après le changement du mot de passe.
  const [mdpOpen, setMdpOpen] = useState(false)
  const [mdp1, setMdp1] = useState(''), [mdp2, setMdp2] = useState('')
  const [mdpMsg, setMdpMsg] = useState('')
  const [mdpBusy, setMdpBusy] = useState(false)
  async function changerMotDePasse() {
    setMdpMsg('')
    if (mdp1.length < 8) { setMdpMsg('❌ Le nouveau mot de passe doit contenir au moins 8 caractères.'); return }
    if (mdp1 !== mdp2) { setMdpMsg('❌ Les deux mots de passe ne sont pas identiques.'); return }
    setMdpBusy(true)
    try {
      const r = await fetch('/api/admin/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nouveau: mdp1, confirmation: mdp2 }), cache: 'no-store' })
      const d = await r.json().catch(() => ({}))
      if (r.ok && d.ok) {
        setMdpMsg('✅ Mot de passe changé ! Utilisez le nouveau à la prochaine connexion.')
        setMdp1(''); setMdp2('')
        setTimeout(() => { setMdpOpen(false); setMdpMsg('') }, 5000)
      } else {
        setMdpMsg('❌ ' + (d.error || 'Changement impossible — réessayez.'))
      }
    } catch {
      setMdpMsg('❌ Connexion impossible — vérifiez votre internet et réessayez.')
    } finally {
      setMdpBusy(false)
    }
  }

  // Ouvre la fiche d'une cliente : filtre la liste sur son nom + cadre doré 6 s + défilement
  function ouvrirFiche(c: { id: string; full_name: string }) {
    setSearch(c.full_name)
    setClip(c.id)
    setTimeout(() => document.getElementById('client-' + c.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 250)
    setTimeout(() => setClip(null), 6000)
  }
  // Depuis une autre vue (Commandes, Paiements) : bascule sur l'annuaire puis ouvre la fiche
  function ficheDepuisListe(c: { id: string; full_name: string }) { setVue('clients'); ouvrirFiche(c) }

  // t105 : menu du compte (avatar en haut à droite)
  const [menuOpen, setMenuOpen] = useState(false)

  // Caméra du lecteur de QR : démarrage/arrêt propres + décodage en continu via jsQR
  useEffect(() => {
    if (!scanOpen) return
    let raf = 0
    let stream: MediaStream | null = null
    let annule = false
    setScanMsg('')
    ;(async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (annule) { stream.getTracks().forEach(t => t.stop()); return }
        const video = videoRef.current
        if (video) {
          video.srcObject = stream
          try { await video.play() } catch {}
        }
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        const tick = () => {
          if (annule || !video || !ctx) return
          if (video.readyState >= 2 && video.videoWidth > 0) {
            canvas.width = video.videoWidth
            canvas.height = video.videoHeight
            ctx.drawImage(video, 0, 0)
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height)
            const code = jsQR(img.data, img.width, img.height)
            if (code && code.data) {
              const m = code.data.match(/\/c\/([0-9a-zA-Z-]+)/)
              const cible = m ? customers.find((c: Customer) => c.id === m[1]) : null
              if (cible) {
                annule = true
                stream?.getTracks().forEach(t => t.stop())
                setScanOpen(false)
                ouvrirFiche(cible)
                return
              }
              setScanMsg(code.data.includes('/c/') ? 'Client introuvable dans votre liste.' : "Ce QR n'est pas une carte fidélité.")
            }
          }
          raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
      } catch {
        setScanMsg('Caméra inaccessible. Autorisez la caméra pour ce site, ou relevez le nom sur la carte de la cliente et cherchez-le ici.')
      }
    })()
    return () => {
      annule = true
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach(t => t.stop())
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanOpen])

  // T249 : bandeau d'information positif (ex. remise −20 % accordée automatiquement)
  const [notice, setNotice] = useState('')
  // T256 : vrai tant que la colonne des N° de reçus permanents n'existe pas côté
  // Supabase (SQL « 20261218-recus-permanents.sql » non exécuté) → bandeau d'aide
  const [sqlRecusManquant, setSqlRecusManquant] = useState(false)
  async function post(body: any): Promise<boolean> {
    setError('')
    setNotice('')
    const r = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (!r.ok) { setError((await r.json()).error); return false }
    const j = await r.json().catch(() => ({}))
    // T256 : dépôt enregistré sans N° de reçu permanent (SQL t256 non exécuté)
    if (j?.recu_num_sql_manquant) setSqlRecusManquant(true)
    // T251 : la 5ᵉ commande porte elle-même la remise — messages explicites
    if (j?.remise_auto && j?.remise)
      setNotice(`🎁 5ᵉ commande : remise fidélité −20 % déduite automatiquement — ${euro(j.remise.avant)} → ${euro(j.remise.apres)}. Le reçu affiche le détail.`)
    else if (j?.remise_auto && j?.remise_fallback)
      setNotice("⚠️ Remise accordée, mais le détail n'a pas pu être enregistré — exécutez le SQL « t250-remise-fidelite.sql » dans Supabase puis réessayez.")
    else if (j?.remise_auto)
      setNotice('🎁 5ᵉ commande : la remise de −20 % a été accordée automatiquement — appliquez-la en caisse.')
    else if (j?.count === 5)
      setNotice('🎁 5ᵉ commande enregistrée — la prochaine déposée (avec détail) sera à −20 % automatiquement.')
    await load()
    return true
  }

  // ---- Dépôt d'articles ----
  const [formFor, setFormFor] = useState<string | null>(null)
  const [panier, setPanier] = useState<Record<string, number>>({})
  const [note, setNote] = useState('')
  const [montant, setMontant] = useState('')
  const [paye, setPaye] = useState(false)
  const [autreArt, setAutreArt] = useState('')
  const [catOpen, setCatOpen] = useState<Record<string, boolean>>({})
  const [rechServ, setRechServ] = useState('')
  const tousArticles = CATEGORIES.flatMap(c => c.articles)
  const customs = Object.entries(panier).filter(([a]) => !tousArticles.includes(a))
  const viderForm = () => { setPanier({}); setNote(''); setMontant(''); setPaye(false); setAutreArt(''); setRechServ('') }
  const fermerForm = () => { setFormFor(null); setEditFor(null); viderForm() }
  const ouvrirForm = (id: string) => { setFormFor(id); setEditFor(null); setEditC(null); viderForm(); setHistFor(null) }
  const totalArticles = Object.values(panier).reduce((a, b) => a + b, 0)
  const mNumForm = parseFloat(montant.replace(',', '.'))
  const mTxtForm = isFinite(mNumForm) && mNumForm > 0 ? ` · ${euro(mNumForm)}` : ''
  // Recherche rapide d'un service dans la liste (12 résultats max)
  const resServ = rechServ.trim() ? tousArticles.filter(a => normaliser(a).includes(normaliser(rechServ))).slice(0, 12) : []
  // Nombre d'articles choisis dans une catégorie (badge sur le bandeau)
  const nbCat = (titre: string) => {
    const cat = CATEGORIES.find(c => c.titre === titre)!
    return Object.entries(panier).reduce((s, [a, q]) => s + (q > 0 && cat.articles.includes(a) ? q : 0), 0)
  }
  // Une ligne service : bouton article + gros boutons − / +
  const ligneService = (a: string, emo = '') => (
    <li key={a} className="flex items-center justify-between gap-2 py-1.5">
      <button onClick={() => setPanier(p => ({ ...p, [a]: (p[a] || 0) + 1 }))}
        className={`rounded-lg px-2.5 py-1.5 border text-sm text-left ${panier[a] ? 'bg-neutral-900 text-white border-neutral-900' : 'bg-white'}`}>
        {emo}{a}{panier[a] ? ` · ${panier[a]}` : ''}
      </button>
      <span className="flex gap-1.5 shrink-0">
        <button onClick={() => setPanier(p => { const n = Math.max(0, (p[a] || 0) - 1); const r = { ...p }; if (n === 0 && !tousArticles.includes(a)) delete r[a]; else r[a] = n; return r })} className="w-9 h-9 rounded-lg border bg-white font-bold text-lg leading-none">−</button>
        <button onClick={() => setPanier(p => ({ ...p, [a]: (p[a] || 0) + 1 }))} className="w-9 h-9 rounded-lg border bg-white font-bold text-lg leading-none">+</button>
      </span>
    </li>
  )
  const ajouterAutre = () => {
    const v = autreArt.trim().replace(/\s+/g, ' ').slice(0, 60)
    if (!v) return
    setPanier(p => ({ ...p, [v]: (p[v] || 0) + 1 }))
    setAutreArt('')
  }
  async function enregistrerDepot(id: string) {
    const items = Object.entries(panier).filter(([, q]) => q > 0).map(([label, qty]) => ({ label, qty }))
    const mNum = parseFloat(montant.replace(',', '.'))
    if (await post({ action: 'create_order', customer_id: id, items, note, montant: isFinite(mNum) && mNum > 0 ? mNum : null, paye })) {
      setFormFor(null); setPanier({}); setNote(''); setMontant(''); setPaye(false); setAutreArt(''); setRechServ(''); chargerHistorique(id)
    }
  }

  // ---- Historique ----
  const [histFor, setHistFor] = useState<string | null>(null)
  const [hist, setHist] = useState<Record<string, Order[]>>({})
  async function chargerHistorique(id: string) {
    setHistFor(id)
    const r = await fetch(`/api/admin?orders_for=${id}`, { cache: 'no-store' })
    if (r.ok) {
      const d = await r.json()
      setHist(h => ({ ...h, [id]: d.orders }))
      // T256 : numéros encore calculés (ancien rang) → SQL des reçus permanents à exécuter
      if (d.recu_num_sql_manquant) setSqlRecusManquant(true)
    }
  }

  // ---- Recherche d'une commande par son N° de reçu (ex. « 34 ») ----
  // La recherche ne tape que des chiffres (ou « N° 34 ») → l'API retrouve la commande et son client
  const [resNum, setResNum] = useState<{ num: string; found: boolean; customer?: { id: string; full_name: string } | null } | null>(null)
  useEffect(() => {
    const qn = normaliser(search)
    if (!/^(n[°o]?)?\d+$/.test(qn) || !ok) { setResNum(null); return }
    const num = qn.replace(/\D/g, '')
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/admin?find_num=${encodeURIComponent(num)}`, { cache: 'no-store' })
        if (!r.ok) { setResNum(null); return }
        const d = await r.json()
        setResNum(d.found ? { num, found: true, customer: d.customer } : { num, found: false })
      } catch { setResNum(null) }
    }, 350)
    return () => clearTimeout(t)
  }, [search])
  // Ouvre la fiche du client propriétaire de la commande trouvée (historique inclus)
  function ouvrirResNum() {
    if (!resNum?.customer) return
    const c = resNum.customer
    setVue('clients'); setSearch(c.full_name); setClip(c.id)
    setTimeout(() => document.getElementById('client-' + c.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 250)
    setTimeout(() => setClip(null), 6000)
    chargerHistorique(c.id)
  }

  // ---- Reçu de dépôt imprimable ----
  const [recuFor, setRecuFor] = useState<string | null>(null)
  const [recuDate, setRecuDate] = useState('')
  // ---- Paiement partiel ----
  const [partielFor, setPartielFor] = useState<string | null>(null)
  const [mpSaisie, setMpSaisie] = useState('')
  // ---- Supprimer un dépôt entier (confirmation en 2 temps, réinitialisée après 6 s) ----
  const [supprFor, setSupprFor] = useState<string | null>(null)
  useEffect(() => { if (!supprFor) return; const t = setTimeout(() => setSupprFor(null), 6000); return () => clearTimeout(t) }, [supprFor])
  // t105 : supprimer un client entier (RGPD) — même confirmation en 2 temps
  const [supprC, setSupprC] = useState<string | null>(null)
  useEffect(() => { if (!supprC) return; const t = setTimeout(() => setSupprC(null), 6000); return () => clearTimeout(t) }, [supprC])
  async function enregistrerPartiel(c: Customer, o: Order) {
    const x = parseFloat(mpSaisie.replace(',', '.'))
    if (await post({ action: 'set_order_paye', order_id: o.id, montant_paye: isFinite(x) && x > 0 ? x : 0 })) {
      setPartielFor(null); setMpSaisie(''); chargerHistorique(c.id)
    }
  }
  async function supprimerClient(c: Customer) {
    setSupprC(null)
    if (await post({ action: 'delete_customer', customer_id: c.id })) {
      setSearch(''); setHistFor(null); setHist(h => { const r = { ...h }; delete r[c.id]; return r })
    }
  }
  // ---- Modifier un dépôt existant (articles, note, montant, paiement) ----
  const [editFor, setEditFor] = useState<{ customerId: string; orderId: string; info: string } | null>(null)
  const [payeInit, setPayeInit] = useState<boolean | null>(null)
  const ouvrirEdit = (c: Customer, o: Order) => {
    setFormFor(null); setRecuFor(null); setEditC(null)
    setEditFor({
      customerId: c.id, orderId: o.id,
    info: o.paye ? 'Déjà payée — le total sera mis à jour'
      : (Number(o.montant_paye) || 0) > 0 ? `Déjà reçu : ${euro(Number(o.montant_paye))}` : '',
    })
    setPanier(Object.fromEntries((Array.isArray(o.items) ? o.items : []).map(i => [i.label, i.qty])))
    setNote(o.note || '')
    setMontant(o.montant != null ? String(Number(o.montant)).replace('.', ',') : '')
    setPaye(o.paye); setPayeInit(o.paye)
    setAutreArt(''); setRechServ('')
  }
  async function enregistrerEdit(orderId: string, customerId: string) {
    const items = Object.entries(panier).filter(([, q]) => q > 0).map(([label, qty]) => ({ label, qty }))
    const mNum = parseFloat(montant.replace(',', '.'))
    // paye envoyé seulement si elle a basculé le bouton — sinon le paiement existant est conservé
    const payeModifie = payeInit !== null && paye !== payeInit ? paye : undefined
    if (await post({ action: 'edit_order', order_id: orderId, items, note, montant: isFinite(mNum) && mNum > 0 ? mNum : null, paye: payeModifie })) {
      fermerForm(); chargerHistorique(customerId)
    }
  }
  // Date de retrait par défaut : dépôt + 2 jours (format yyyy-mm-dd pour l'input date)
  const defautRetrait = (iso: string) => {
    const d = new Date(iso); d.setDate(d.getDate() + 2)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  }
  // Imprime un ticket (reçu) : dépôt, articles, prix, retrait — dans une fenêtre pop-up
  function imprimerRecu(c: Customer, o: Order) {
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const fmtLong = (d: Date) => d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    const retrait = recuDate ? fmtLong(new Date(recuDate + 'T12:00:00')) : 'à convenir'
    const lignes = Array.isArray(o.items) && o.items.length > 0
      ? o.items.map(i => `<tr><td>${esc(emoArt(i.label))}${esc(ligneArt(i))}</td></tr>`).join('')
      : (o.note ? `<tr><td>${esc(o.note)}</td></tr>` : '<tr><td>—</td></tr>')
    // T250 : détail de la remise fidélité si la commande en a bénéficié
    const mA = (o.remise_pourcent != null && o.montant_avant != null && o.montant != null) ? o.montant_avant : null
    const mR = mA != null && o.montant != null ? mA - o.montant : null
    const blocRemise = mA != null && mR != null ? `
  <table class="lignes remise"><tr><td>Sous-total</td><td style="text-align:right">${euro(mA)}</td></tr><tr><td>🎁 Remise fidélité −${o.remise_pourcent} %</td><td style="text-align:right">−${euro(mR)}</td></tr></table>` : ''
    const w = window.open('', '_blank', 'width=700,height=900')
    if (!w) { setError("Autorisez les fenêtres pop-up pour imprimer le reçu."); return }
    w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=688"><title>Reçu de dépôt — ${esc(c.full_name)}</title>
<style>
 body{font-family:Helvetica,Arial,sans-serif;color:#111;margin:0;padding:16px;background:#f1ece2;-webkit-print-color-adjust:exact;print-color-adjust:exact}
 .barre{max-width:300px;margin:0 auto 12px;display:flex;gap:8px}
 .barre button{flex:1;padding:11px 4px;font-size:13px;font-weight:800;border:0;border-radius:9px;cursor:pointer}
 .bp{background:#0F3D2E;color:#fff}
 .bg{background:#C9A24B;color:#fff}
 .fermer{display:block;margin:10px auto 0;font-size:12.5px;color:#8a7a55;background:none;border:none;cursor:pointer;text-decoration:underline}
 /* Papier en-tête : cadre double filet vert + or, filet doré sous l'en-tête et au-dessus du pied */
 .ticket{max-width:300px;margin:0 auto;background:#FFFDF9;padding:0;box-shadow:0 2px 12px rgba(0,0,0,.18);border:2px solid #0F3D2E;outline:1px solid #C9A24B;outline-offset:-7px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
 .ruban{border-bottom:3px solid #C9A24B;padding:14px 12px 11px;text-align:center}
 .logo{width:58px;height:58px;border-radius:50%;object-fit:cover;display:block;margin:0 auto 7px;border:2px solid #E4C87F;background:#fff}
 .nom{font-size:14.5px;font-weight:800;letter-spacing:1.2px;color:#0F3D2E}
 .adr{font-size:10px;color:#555;margin-top:3px;line-height:1.5}
 .corps{padding:12px 16px 14px}
 h2{text-align:center;font-size:12px;letter-spacing:2.5px;margin:2px 0 0;color:#0F3D2E}
 .orn{display:flex;align-items:center;gap:8px;margin:7px 34px 8px}
 .orn:before,.orn:after{content:'';flex:1;border-top:1px solid #C9A24B;opacity:.75}
 .orn i{width:7px;height:7px;background:#C9A24B;transform:rotate(45deg);flex:none}
 .num{text-align:center;font-size:11px;color:#8a7a55;margin-bottom:10px}
 .num b{color:#0F3D2E;font-size:13px}
 .meta{font-size:11.5px;margin:8px 0 12px;line-height:1.9}
 .meta div{overflow:hidden}
 .meta b{float:right;font-weight:600;text-align:right;max-width:60%}
 table{width:100%;border-collapse:collapse;font-size:11.5px}
 .lignes td{padding:3px 0;border-bottom:1px dashed #ccc}
 .remise td{color:#8a6d1f;border-bottom:0;font-size:11px;padding:2px 0}
 .total td{font-weight:800;font-size:13px;border-top:2px solid #111;padding-top:6px}
 .total td:last-child{text-align:right}
 .ruban-bas{border-top:3px solid #C9A24B;padding:9px 10px 12px;text-align:center}
 .merci{font-size:11px;font-weight:800;letter-spacing:.5px;color:#0F3D2E}
 .pied{font-size:9.5px;color:#777;margin-top:2px}
 @page{size:A4 portrait;margin:14mm}
 @media print{
   body{background:#fff;padding:0;width:688px}
   .barre,.fermer{display:none}
   .ticket{max-width:none;width:300px;box-shadow:none}
   body.mode-grand .ticket{width:330px;zoom:1.8}
 }
</style></head><body>
<div class="barre"><button class="bp" onclick="faire('petit')">🖨️ Petit ticket</button><button class="bg" onclick="faire('grand')">📄 Pleine page</button></div>
<div class="ticket">
 <div class="ruban"><img class="logo" src="${window.location.origin}/logo.png" alt="Logo Pressing-Retoucherie"><div class="nom">PRESSING &amp; RETOUCHERIE</div>
 <div class="adr">243 rue de La Croix-Nivert · 75015 Paris<br>06 34 60 94 20 · 09 82 35 82 29</div></div>
 <div class="corps">
  <h2>REÇU DE DÉPÔT</h2>
  <div class="orn"><i></i></div>
  <div class="num">N° <b>${numRecu(o)}</b></div>
  <div class="meta">
   <div><span>Client</span><b>${esc(c.full_name)}</b></div>
   <div><span>Téléphone</span><b>${esc(telAffiche(c.phone || ''))}</b></div>
   <div><span>Dépôt</span><b>${fmtLong(new Date(o.created_at))}</b></div>
   <div><span>Retrait</span><b>${retrait}</b></div>
  </div>
  <table class="lignes">${lignes}</table>${blocRemise}
  <table class="total"><tr><td>TOTAL${mA != null ? ' <span style="font-size:10px;color:#8a6d1f">(remise fidélité incluse)</span>' : ''}</td><td>${o.montant != null ? euro(o.montant) : 'à définir'}</td></tr></table>
  <p style="font-size:11px;margin:6px 0 0;text-align:right">${o.paye ? '✅ Payée' : '❌ À payer au retrait'}</p>
 </div>
 <div class="ruban-bas"><div class="merci">Merci de votre confiance !</div><div class="pied">Fidélité : −20 % dès la 5ᵉ commande</div></div>
</div>
<button class="fermer" onclick="window.close()">Fermer sans imprimer</button>
<script>
function faire(m){document.body.classList.remove('mode-petit','mode-grand');document.body.classList.add('mode-'+m);setTimeout(function(){window.print()},100)}
</script>
</body></html>`)
    w.document.close()
  }

  // T252 : rappel fidélité −20 % dans les SMS de dépôt — dynamique selon la carte :
  // à 4/5 ou carte pleine (5/5), la PROCHAINE commande est déjà remisée (T251) ;
  // en dessous, on annonce la règle. Phrase courte, sans emoji.
  const phraseFidelite = (c: Customer) =>
    c.orders_in_cycle >= 4
      ? 'Prochaine commande : −20 % fidélité !'
      : 'Fidélité : −20 % dès la 5ᵉ commande.'

  // Reçu envoyé en TEXTE par SMS ou WhatsApp (même contenu que le ticket imprimé)
  function msgRecu(c: Customer, o: Order) {
    const fmtLong = (d: Date) => d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    const retrait = recuDate ? fmtLong(new Date(recuDate + 'T12:00:00')) : 'à convenir'
    const lignes = Array.isArray(o.items) && o.items.length > 0
      ? o.items.map(i => `• ${emoArt(i.label)}${ligneArt(i)}`).join('\n')
      : (o.note ? `• ${o.note}` : '• —')
    // T250 : détail de la remise fidélité dans le SMS/WhatsApp aussi
    const mA = (o.remise_pourcent != null && o.montant_avant != null && o.montant != null) ? o.montant_avant : null
    const paie = o.montant != null
      ? (mA != null
        ? `Sous-total : ${euro(mA)}\n🎁 Remise fidélité −${o.remise_pourcent} % : −${euro(mA - o.montant)}\nTOTAL : ${euro(o.montant)}\n${o.paye ? '✅ Payée' : '❌ À payer au retrait'}`
        : `TOTAL : ${euro(o.montant)}\n${o.paye ? '✅ Payée' : '❌ À payer au retrait'}`)
      : 'TOTAL : à définir'
    return `🧾 REÇU DE DÉPÔT — PRESSING & RETOUCHERIE
243 rue de La Croix-Nivert, Paris 15ᵉ

Bonjour ${c.full_name.split(' ')[0]} ! Votre dépôt N° ${numRecu(o)} du ${fmtLong(new Date(o.created_at))} :

${lignes}

${paie}
Retrait : ${retrait}

Merci de votre confiance !
${phraseFidelite(c)}`
  }

  // ---- Nouveau client ----
  const [showNew, setShowNew] = useState(false)
  const [nvNom, setNvNom] = useState('')
  const [nvTel, setNvTel] = useState('')
  const [nvBusy, setNvBusy] = useState(false)
  async function creerClient() {
    if (nvNom.trim().length < 2 || nvTel.trim().length < 8) {
      setError('Vérifiez le nom (2 lettres min.) et le téléphone (8 chiffres min.)')
      return
    }
    setNvBusy(true)
    // T171 : chemin rapide — le POST renvoie la fiche complète du client créé
    // (mêmes colonnes que la liste) : on l'ajoute localement et on saute le
    // rechargement intégral de la liste, qui coûtait ~1,2 s à chaque création.
    const r = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'add_customer', full_name: nvNom, phone: nvTel }) })
    setNvBusy(false)
    if (!r.ok) { setError((await r.json().catch(() => ({}))).error || 'Erreur'); return }
    const d = await r.json().catch(() => ({}))
    if (d.customer?.id && d.customer?.created_at) {
      setCustomers((prev: Customer[]) => [...prev, { ...d.customer, derniere_commande: null, en_cours: false }]
        .sort((a: Customer, b: Customer) => a.full_name.localeCompare(b.full_name)))
    } else {
      await load() // filet de sécurité : liste complète
    }
    setSearch(nvNom.trim().split(' ')[0]); setNvNom(''); setNvTel(''); setShowNew(false)
  }

  // ---- Modifier la fiche d'un client : nom + téléphone (demande Hikmati : corriger une faute de frappe) ----
  const [editC, setEditC] = useState<Customer | null>(null)
  const [modNom, setModNom] = useState('')
  const [modTel, setModTel] = useState('')
  const [modBusy, setModBusy] = useState(false)
  const [modErr, setModErr] = useState('')
  function ouvrirModifClient(c: Customer) {
    setEditC(c); setModNom(c.full_name); setModTel(c.phone || ''); setModErr(''); setFormFor(null); setEditFor(null)
  }
  async function enregistrerModifClient() {
    if (!editC) return
    setModErr('')
    if (modNom.trim().length < 2 || modTel.trim().length < 8) {
      setModErr('Vérifiez le nom (2 lettres min.) et le téléphone (8 chiffres min.)')
      return
    }
    setModBusy(true)
    const r = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'edit_customer', customer_id: editC.id, full_name: modNom, phone: modTel }) })
    setModBusy(false)
    if (!r.ok) { setModErr((await r.json()).error || 'Erreur'); return }
    await load()
    setEditC(null)
  }

  // Envoi du message : WhatsApp (nouvel onglet) ou SMS (app Messages)
  // T196 : WhatsApp via un vrai lien <a target="_blank"> (clic programmatique) —
  // window.open pouvait remplacer la page de l'admin installé (mode PWA) par le
  // lien wa.me, d'où une page blanche au retour ; l'ancre s'ouvre correctement partout.
  function ouvrirMessage(c: Customer, msg: string, canal: 'sms' | 'wa') {
    const intl = c.phone.replace(/[\s.-]/g, '').replace(/^0/, '+33')
    if (canal === 'wa') {
      const a = document.createElement('a')
      a.href = `https://wa.me/${intl.replace('+', '')}?text=${encodeURIComponent(msg)}`
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
      document.body.appendChild(a)
      a.click()
      a.remove()
      return
    }
    const isApple = /iPhone|iPad|Macintosh/.test(navigator.userAgent)
    window.location.href = `sms:${intl}${isApple ? '&' : '?'}body=${encodeURIComponent(msg)}`
  }

  function msgCarte(c: Customer) {
    const link = `${window.location.origin}/c/${c.id}`
    return `Bonjour ${c.full_name} ! Voici votre carte de fidélité PRESSING & RETOUCHERIE : ${link} — 5 commandes = −20 %. À bientôt !`
  }
  function sendSms(c: Customer) { ouvrirMessage(c, msgCarte(c), 'sms') }

  // T227 : petit mot de relance amicale pour un client absent depuis 30 jours ou plus
  function msgRelance(c: Customer) {
    const jours = joursAbsence(c)
    const ton = jours != null && jours > 60 ? 'Ça fait longtemps !' : 'On espère que vous allez bien !'
    // T252 : aucun message ne part sans le rappel fidélité −20 % (dynamique selon la carte)
    return `Bonjour ${c.full_name.split(' ')[0]} ! ${ton} Vous nous manquez chez PRESSING & RETOUCHERIE, 243 rue de La Croix-Nivert, Paris 15ᵉ. ${phraseFidelite(c)} À très bientôt 😊`
  }

  // Message de dépôt : total articles + montant + payé/non payé, selon le statut
  // En WhatsApp on ajoute le lien de la carte : l'aperçu du lien affiche le logo du site
  function msgDepot(c: Customer, o: Order, canal: 'sms' | 'wa') {
    const totalArt = Array.isArray(o.items) ? o.items.reduce((s, i) => s + (Number(i.qty) || 0), 0) : 0
    const detail = Array.isArray(o.items) && o.items.length > 0
      ? `${totalArt} article${totalArt > 1 ? 's' : ''} : ${o.items.map(ligneArt).join(', ')}`
      : ''
    const paie = o.montant != null
      ? ` Montant : ${euro(o.montant)} (${o.paye ? 'payé' : 'non payé'}).`
      : ''
    const carte = canal === 'wa' ? ` Votre carte de fidélité : ${window.location.origin}/c/${c.id}` : ''
    return o.status === 'pret'
      ? `Bonjour ${c.full_name} ! Votre dépôt N° ${numRecu(o)}${detail ? ` (${detail})` : ''} est prêt chez PRESSING & RETOUCHERIE, 243 rue de La Croix-Nivert, Paris 15ᵉ.${paie}${carte} ${phraseFidelite(c)} À bientôt !`
      : `Bonjour ${c.full_name} ! Nous avons bien reçu votre dépôt N° ${numRecu(o)}${detail ? ` (${detail})` : ''} chez PRESSING & RETOUCHERIE.${paie}${carte} Nous vous prévenons dès qu'il sera prêt. ${phraseFidelite(c)} À bientôt !`
  }
  function sendSmsDepot(c: Customer, o: Order) { ouvrirMessage(c, msgDepot(c, o, 'sms'), 'sms') }
  // T124 : SMS « c'est prêt » depuis l'onglet Commandes et le panneau « Prêtes à rendre » —
  // la liste des commandes ne connaît pas le téléphone (OrdreEnCours), on le retrouve dans l'annuaire
  function envoyerSmsPret(o: OrdreEnCours) {
    const c = customers.find(x => x.id === o.customer_id)
    if (!c || !c.phone) { setError(`Téléphone de ${o.nom} introuvable — envoyez le message depuis sa fiche (bouton Fiche).`); return }
    sendSmsDepot(c, { ...o, status: 'pret' } as unknown as Order)
  }

  // ---- Formulaire partagé : dépôt complet OU modification d'un dépôt ----
  // T150 : titre en ReactNode (icône SVG + texte) ; le bouton d'enregistrement porte l'icône ✓ uniforme
  const formulaireDepot = (titre: ReactNode, texteBouton: string, onEnregistrer: () => void, info = '') => {
    // T251 : rappel doré dès 4/5 — la prochaine déposée (la 5ᵉ) porte la remise :
    // les −20 % seront déduits automatiquement du montant saisi (prix AVANT remise)
    const clientRemise = customers.find((x: Customer) => x.id === formFor && x.orders_in_cycle >= 4)
    const apresRemise = clientRemise && mNumForm > 0 ? Math.round(mNumForm * 0.8 * 100) / 100 : null
    return (
    <div className="mt-3 border-2 border-[#C9A24B]/50 rounded-2xl p-3 bg-[#FFFDF9]">
      <div className="flex justify-between items-center gap-2 mb-2">
        <p className="text-sm font-semibold">{titre}</p>
        {totalArticles > 0 && (
          <span className="bg-[#0F3D2E] text-white text-xs font-bold rounded-full px-2.5 py-1 shrink-0">{totalArticles} article{totalArticles > 1 ? 's' : ''}</span>
        )}
      </div>

      {/* Récap : tout ce qui est choisi, même les catégories fermées */}
      {totalArticles > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {Object.entries(panier).filter(([, q]) => q > 0).map(([a, q]) => (
            <span key={a} className="bg-neutral-900 text-white rounded-full pl-2.5 pr-1 py-1 text-xs flex items-center gap-1.5">
              {emoArt(a) || '✍️ '}{a}{q > 1 ? ` ×${q}` : ''}
              <button onClick={() => setPanier(p => { const r = { ...p }; delete r[a]; return r })} className="w-5 h-5 rounded-full bg-white/25 font-bold leading-none inline-flex items-center justify-center"><Icone nom="croix" className="w-3 h-3" /></button>
            </span>
          ))}
        </div>
      )}

      {/* Recherche rapide d'un service */}
      <input value={rechServ} onChange={e => setRechServ(e.target.value)} placeholder="Chercher un service (ex : ourlet)…" className="w-full border rounded-lg p-2 text-sm bg-white mb-2" />

      {rechServ.trim() ? (
        <div className="bg-white border rounded-xl mb-2 overflow-hidden">
          <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide px-3 pt-2.5">Résultats</p>
          {resServ.length === 0 && <p className="px-3 py-3 text-sm text-neutral-500">Aucun service trouvé — écrivez-le ci-dessous.</p>}
          <ul className="px-3 pb-2 pt-1">
            {resServ.map(a => ligneService(a, emoArt(a)))}
          </ul>
          {resServ.length === 12 && <p className="px-3 pb-2.5 text-xs text-neutral-400">…précisez la recherche pour voir plus</p>}
        </div>
      ) : (
        CATEGORIES.map(cat => {
          const open = !!catOpen[cat.titre]
          const nb = nbCat(cat.titre)
          return (
            <div key={cat.titre} className="bg-white border rounded-xl mb-2 overflow-hidden">
              <button onClick={() => setCatOpen(o => ({ ...o, [cat.titre]: !open }))} className="w-full flex items-center justify-between px-3 py-2.5 bg-white">
                <span className="font-semibold text-sm">{cat.titre}</span>
                <span className="flex items-center gap-2">
                  {nb > 0 && <span className="bg-amber-400 text-neutral-900 text-xs font-bold rounded-full px-2 py-0.5">{nb}</span>}
                  <span className="text-neutral-400 text-xs">{open ? '▲' : '▼'}</span>
                </span>
              </button>
              {open && <ul className="px-3 pb-3 pt-1 border-t">{cat.articles.map(a => ligneService(a))}</ul>}
            </div>
          )
        })
      )}

      {/* Article libre */}
      <div className="bg-white border rounded-xl p-3 mb-2">
        <p className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-1.5 inline-flex items-center gap-1.5"><Icone nom="crayon" className="w-3.5 h-3.5" /> Article pas dans la liste ? Écrivez-le</p>
        <div className="flex gap-2">
          <input value={autreArt} onChange={e => setAutreArt(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); ajouterAutre() } }} placeholder="Ex : Porte-manteau, Tapis de bain…" maxLength={60} className="flex-1 min-w-0 border rounded-lg p-2 text-sm bg-white" />
          <button onClick={ajouterAutre} className="shrink-0 bg-neutral-900 text-white rounded-lg px-3 py-2 text-sm font-semibold">Ajouter</button>
        </div>
        {customs.length > 0 && (
          <ul className="mt-2 space-y-1.5">
            {customs.map(([a, q]) => (
              <li key={a} className="flex items-center justify-between gap-2 text-sm">
                <button onClick={() => setPanier(p => ({ ...p, [a]: (p[a] || 0) + 1 }))} className="rounded-lg px-2.5 py-1.5 border bg-neutral-900 text-white border-neutral-900 text-left">{a}{q ? ` · ${q}` : ''}</button>
                <span className="flex gap-1.5 shrink-0">
                  <button onClick={() => setPanier(p => { const n = Math.max(0, (p[a] || 0) - 1); const r = { ...p }; if (n === 0) delete r[a]; else r[a] = n; return r })} className="w-9 h-9 rounded-lg border bg-white font-bold text-lg leading-none">−</button>
                  <button onClick={() => setPanier(p => ({ ...p, [a]: (p[a] || 0) + 1 }))} className="w-9 h-9 rounded-lg border bg-white font-bold text-lg leading-none">+</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <input value={note} onChange={e => setNote(e.target.value)} placeholder="Note (tache, précision…)" className="w-full border rounded-lg p-2 text-sm bg-white mb-2" />
      <div className="flex items-center gap-2 mb-3">
        <input value={montant} onChange={e => setMontant(e.target.value)} inputMode="decimal" placeholder="Montant total (€)" className="flex-1 min-w-0 border rounded-lg p-2 text-sm bg-white" />
        <button onClick={() => setPaye(p => !p)} className={`shrink-0 rounded-lg px-3 py-2 text-sm font-semibold border inline-flex items-center gap-1.5 ${paye ? 'bg-green-600 text-white border-green-600' : 'bg-white text-neutral-600'}`}>
          {paye ? <><Icone nom="verifie" className="w-4 h-4" /> Payée</> : <><Icone nom="croix" className="w-4 h-4" /> Non payée</>}
        </button>
      </div>
      {clientRemise && (
        <div className="bg-[#C9A24B]/15 border border-[#C9A24B] text-amber-800 rounded-xl p-2.5 mb-2 text-xs font-semibold">
          🎁 Remise fidélité prête (5ᵉ commande) : saisissez le prix AVANT remise — les −20 % seront déduits automatiquement.
          {apresRemise != null && <span className="block mt-0.5">Total après remise : <b>{euro(apresRemise)}</b></span>}
        </div>
      )}
      {info && <p className="text-xs text-neutral-500 -mt-1 mb-2">{info}</p>}
      <div className="flex gap-2">
        <button onClick={onEnregistrer} className="flex-1 bg-[#0F3D2E] text-white rounded-lg px-3 py-2.5 text-sm font-bold shadow inline-flex items-center justify-center gap-1.5">
          <Icone nom="verifie" className="w-4 h-4 shrink-0" />{texteBouton}
        </button>
        <button onClick={fermerForm} className="border rounded-lg px-4 py-2.5 text-sm bg-white">Annuler</button>
      </div>
    </div>
    )
  }

  if (!ok) return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#F7F3EA] to-[#EAE2CF] p-6">
      <form onSubmit={(e) => { e.preventDefault(); login(pw) }} className="bg-white rounded-2xl shadow-lg p-6 w-full max-w-xs border border-[#C9A24B]/40">
        <Image 
  src="/logo.png" 
  alt="Logo Pressing-Retoucherie" 
  width={80} 
  height={80} 
  className="rounded-full object-cover mx-auto mb-3 shadow ring-2 ring-[#C9A24B]/60" 
 />
        <h1 className="font-serif text-lg font-bold mb-0.5 text-center text-[#0F3D2E]">Pressing-Retoucherie</h1>
        <p className="text-xs text-neutral-500 text-center mb-4 inline-flex items-center justify-center gap-1 w-full"><Icone nom="cadenas" className="w-3.5 h-3.5" /> Espace commerçant</p>
        <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Mot de passe" className="w-full border rounded-lg p-2 mb-2 text-center" />
        <p className="text-[11px] text-neutral-500 text-center mb-3">Session sécurisée avec déconnexion automatique après 8 heures.</p>
        <button className="w-full bg-[#0F3D2E] text-[#C9A24B] font-semibold rounded-lg p-2">Entrer</button>
        {error && <p className="text-red-600 text-sm mt-3">{error}</p>}
      </form>
      <InstalleApp />
    </main>
  )

  const q = normaliser(search)
  // Recherche par N° de reçu : la recherche est purement numérique (ex. « 34 »)
  const qNum = /^(n[°o]?)?\d+$/.test(q) ? q.replace(/\D/g, '') : ''
  const filtered = customers.filter(c => `${normaliser(c.full_name)} ${normaliser(c.phone)}`.includes(q))
  // Séparation demandée par Hikmati : d'abord les clients avec des dépôts à rendre, puis ceux dont tout a été rendu
  const enCours = filtered.filter(c => c.en_cours)
  const toutRendu = filtered.filter(c => !c.en_cours)
  // T122 : commandes déjà prêtes (statut « pret ») pour le bouton « Prêtes à rendre » du tableau de bord
  const pretesDashboard = (stats?.en_cours ?? []).filter((o: OrdreEnCours) => o.status === 'pret')
  // « Tout rendu » caché sur le tableau de bord (sauf recherche) ; toujours visible dans l'onglet Clients
  const afficherRendus = vue === 'clients' || q.trim().length > 0
  // T203 (zip étape 2) : la liste respecte le filtre choisi dans l'onglet Clients (tous / en cours / récompense)
  // T227 : filtre « absents » = pas vus depuis 30 jours ou plus, les plus anciens en premier
  const listeBaseClients = afficherRendus ? [...enCours, ...toutRendu] : enCours
  const listeAffichee = vue === 'clients'
    ? (filtreClients === 'absents'
        ? listeBaseClients.filter(estAbsent).sort((a, b) => activiteClient(a) - activiteClient(b))
        : listeBaseClients.filter(c => filtreClients === 'en_cours' ? !!c.en_cours : filtreClients === 'recompense' ? c.orders_in_cycle >= 5 : true))
    : listeBaseClients
  const nbClientsAvecDepot = filtered.filter(c => c.en_cours).length
  // T251 : « prête à remiser » = à 4/5 ou carte pleine — la prochaine déposée porte les −20 %
  const nbClientsRecompense = filtered.filter(c => c.orders_in_cycle >= 4).length
  const nbAbsentsTotal = customers.filter((c: any) => estAbsent(c)).length
  const afficherGroupesClients = vue === 'clients' && filtreClients === 'tous'
  // T116 : chargement progressif — on montre une partie de la liste, le bouton « Afficher plus » complète
  const visibles = listeAffichee.slice(0, limiteClients)
  const restants = listeAffichee.length - visibles.length
  const boutonPlus = restants > 0 && (
    <div className="mt-4 flex flex-col items-center gap-1">
      <button onClick={() => setLimiteClients(l => l + PAGE_CLIENTS)} className="min-h-[44px] bg-white border border-neutral-300 rounded-full px-6 py-2.5 text-sm font-bold text-[#0F3D2E] hover:border-[#C9A24B] hover:bg-neutral-50 transition-colors shadow-sm inline-flex items-center gap-1.5"><Icone nom="chevron" className="w-4 h-4 shrink-0" /> Afficher plus de clients ({restants} restant{restants > 1 ? 's' : ''})</button>
      <p className="text-xs text-neutral-400">{visibles.length} affichés sur {listeAffichee.length}</p>
    </div>
  )
  // T116 : même découpage pour l'onglet Fidélité (cartes pleines en premier)
  const fideles = [...customers].sort((a, b) => b.orders_in_cycle - a.orders_in_cycle).filter(c => !q.trim() || `${normaliser(c.full_name)} ${normaliser(c.phone)}`.includes(q))
  const visiblesFideles = fideles.slice(0, limiteClients)
  const restantsFideles = Math.max(0, fideles.length - visiblesFideles.length)

  // T117 : carte horloge du tableau de bord — heure de Paris, date, Bonjour/Bonsoir, badge Ouvert/Fermé selon les horaires
  const horlogeComptoir = maintenant && (() => {
    const paris = new Date(maintenant.toLocaleString('en-US', { timeZone: 'Europe/Paris' }))
    const h = paris.getHours() + paris.getMinutes() / 60
    const hJour = HORAIRES[paris.getDay()]
    const ouvert = !!hJour && h >= hJour.ouvre && h < hJour.ferme
    return (
      <div className="bg-white rounded-xl shadow-sm border border-neutral-200/70 px-3.5 py-2 mb-4 flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Icone nom="horloge" className="w-5 h-5 text-[#0F3D2E]" />
          <p className="text-xl font-black text-[#0F3D2E] leading-none tabular-nums">{maintenant.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' })}</p>
        </div>
        <p className="text-sm font-bold text-[#0F3D2E] min-w-0">{h >= 6 && h < 18 ? 'Bonjour' : 'Bonsoir'} 👋</p>
        <p className="text-xs text-neutral-500 capitalize min-w-0 truncate">{maintenant.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' })}</p>
        <span className="flex-1" aria-hidden="true" />
        {!hJour
          ? <span className="inline-flex items-center gap-1.5 bg-neutral-100 text-neutral-600 text-xs font-bold rounded-full px-3 py-1"><Icone nom="point" className="w-3 h-3" /> Fermé · dimanche</span>
          : ouvert
            ? <span className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-900 text-xs font-bold rounded-full px-3 py-1"><Icone nom="point" className="w-3 h-3" /> Ouvert · aujourd'hui {hJour.texte}</span>
            : <span className="inline-flex items-center gap-1.5 bg-neutral-100 text-neutral-600 text-xs font-bold rounded-full px-3 py-1"><Icone nom="point" className="w-3 h-3" /> Fermé · aujourd'hui {hJour.texte}</span>}
      </div>
    )
  })()

  // t105 : sparklines RÉELLES — dépôts par jour (API) et nouveaux clients par jour (created_at)
  const ordersParJour: number[] = Array.isArray(stats?.orders_par_jour) ? stats.orders_par_jour : []
  const joursParJour: string[] = Array.isArray(stats?.jours_par_jour) ? stats.jours_par_jour : []
  const clientsParJour = (() => {
    const arr: number[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0, 0, 0, 0)
      const fin = d.getTime() + 86400000
      arr.push(customers.filter((c: any) => c.created_at && new Date(c.created_at).getTime() >= d.getTime() && new Date(c.created_at).getTime() < fin).length)
    }
    return arr
  })()

  // Titre de section : icône + titre + filet doré (comme la maquette)
  const sectionTitre = (icon: IconNom, titre: string) => (
    <div className="flex items-center gap-2 mt-5 mb-2.5">
      <Icone nom={icon} className="w-[18px] h-[18px] text-[#0F3D2E]" />
      <h3 className="font-bold text-[#0F3D2E]">{titre}</h3>
      <span className="flex-1 h-px bg-[#C9A24B]/35" aria-hidden="true" />
    </div>
  )

  const blocNouveauClient = showNew && (
    <div className="bg-white rounded-2xl shadow-sm border border-neutral-200/70 p-4 mb-4">
      <p className="font-semibold mb-2 inline-flex items-center gap-1.5"><Icone nom="plus" className="w-4 h-4" /> Nouveau client</p>
      <input value={nvNom} onChange={e => setNvNom(e.target.value)} placeholder="Nom et prénom" maxLength={60} className="w-full border rounded-lg p-2 mb-2 bg-white" />
      <input value={nvTel} onChange={e => setNvTel(e.target.value)} inputMode="tel" placeholder="06 12 34 56 78" maxLength={20} className="w-full border rounded-lg p-2 mb-3 bg-white" />
      <div className="flex gap-2">
        <button onClick={creerClient} disabled={nvBusy} className="flex-1 bg-[#0F3D2E] text-white rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-40">{nvBusy ? 'Création…' : 'Créer le client'}</button>
        <button onClick={() => { setShowNew(false); setNvNom(''); setNvTel('') }} className="border rounded-lg px-3 py-2 text-sm bg-white">Annuler</button>
      </div>
    </div>
  )
  const bandeauNouveaux = newCount > 0 && (
    <div className="inline-flex items-center gap-2 bg-amber-50/90 border border-amber-200/80 rounded-full pl-3 pr-1.5 py-1 mb-3 w-fit shadow-sm">
      <span className="text-amber-800 font-bold text-xs inline-flex items-center gap-1"><Icone nom="calendrier" className="w-3.5 h-3.5" /> {newCount} nouveau{newCount > 1 ? "x" : ""} client{newCount > 1 ? "s" : ""}</span>
      <button onClick={markSeen} className="border-0 bg-amber-100 hover:bg-amber-200 text-amber-800 text-xs rounded-full px-2.5 py-1 font-semibold transition-colors inline-flex items-center gap-1"><Icone nom="verifie" className="w-3 h-3" /> Vu</button>
    </div>
  )
  const bandeauErreur = error && <p className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 mb-4 text-sm">{error}</p>
  // T249 : confirmation dorée quand la remise s'accorde automatiquement
  const bandeauRemise = notice && <p className="bg-[#C9A24B]/15 border border-[#C9A24B] text-amber-800 rounded-xl p-3 mb-4 text-sm font-semibold">{notice}</p>

  // T125 : « Marquer rendue » appuyé par erreur — la bannière et sa fonction (les hooks sont déclarés plus haut, avant le retour de connexion)
  function proposerAnnulerRendu(id: string, nom: string) {
    setAnnulable({ id, nom })
    if (annulTimer.current) clearTimeout(annulTimer.current)
    annulTimer.current = setTimeout(() => setAnnulable(null), 8000)
  }
  const bandeauAnnuler = annulable && (
    <div className="bg-green-50 border border-green-300 rounded-xl p-3 mb-4 text-sm flex flex-wrap items-center justify-between gap-2">
      <span className="text-green-800 font-semibold">✅ « {annulable.nom} » marquée rendue</span>
      <button onClick={async () => { setAnnulable(null); await post({ action: 'set_order_status', order_id: annulable.id, status: 'pret' }) }}
        title="Rend la commande à son état précédent : elle réapparaît dans « Prêtes à rendre »"
        className="bg-[#0F3D2E] text-white rounded-lg px-3 py-2 text-xs font-bold min-h-[38px] inline-flex items-center gap-1"><Icone nom="retour" className="w-3.5 h-3.5" /> Annuler — remettre prête</button>
    </div>
  )

  // Tuile d'activité blanche : icône colorée + grand chiffre + sparkline (vraies données)
  const tuileStat = (icon: IconNom, fond: string, valeur: string | number, label: string, spark?: { data: number[]; color: string }, evol?: { prec: number }) => (
    <div className="bg-white rounded-xl border border-neutral-200/70 shadow-sm px-2.5 py-2 flex items-center gap-2 relative overflow-hidden">
      <div className={`w-9 h-9 rounded-lg ${fond} flex items-center justify-center shrink-0`} aria-hidden="true"><Icone nom={icon} className="w-5 h-5" /></div>
      <div className="min-w-0">
        <p className="text-lg xl:text-xl font-black text-[#0F3D2E] leading-none">{valeur}</p>
        <p className="text-xs text-neutral-600 mt-0.5 leading-tight">{label}</p>
        {/* T203 : évolution par rapport à la semaine précédente */}
        {evol && <p className="text-[10px] text-neutral-400 mt-0.5 leading-tight">semaine dern. : {evol.prec} {evol.prec < Number(valeur) ? '↗' : evol.prec > Number(valeur) ? '↘' : '→'}</p>}
      </div>
      {spark && <div className="absolute right-1.5 bottom-1"><Spark data={spark.data} color={spark.color} /></div>}
    </div>
  )
  const tuilesActivite = (
    <div className="dashboard-activity-grid grid grid-cols-2 lg:grid-cols-4 gap-2">
      {tuileStat('clients', 'bg-emerald-100', stats.total, 'clients', { data: clientsParJour, color: '#0F3D2E' })}
      {tuileStat('calendrier', 'bg-sky-100', nbNouveauxSemaine, `nouveau${nbNouveauxSemaine > 1 ? 'x' : ''} client${nbNouveauxSemaine > 1 ? 's' : ''} cette semaine`, undefined, { prec: nbNouveauxSemainePrec })}
      {tuileStat('colis', 'bg-amber-100', stats.orders, `commande${stats.orders > 1 ? 's' : ''} au total`, { data: ordersParJour, color: '#C9A24B' })}
      {tuileStat('cadeau', 'bg-rose-100', stats.rewards, `récompense${stats.rewards > 1 ? 's' : ''} attribuée${stats.rewards > 1 ? 's' : ''}`)}
    </div>
  )
  // T159 : graphique hebdomadaire basé sur les dépôts réels renvoyés par /api/admin/stats.
  // T203 : détail par jour — clés de date (heure de Paris, même formule que l'API) pour le panneau de détail
  const cleJourParis = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date(iso))
  const clesJoursGraph = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(Date.now() - (6 - i) * 86400000)))
  const graphiqueActivite = (
    <section className="dashboard-weekly-chart bg-white border border-neutral-200/80 rounded-2xl shadow-sm p-4 mt-3" aria-label="Dépôts enregistrés sur les sept derniers jours">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h4 className="text-sm font-bold text-[#0F3D2E]">Activité des 7 derniers jours</h4>
          <p className="text-xs text-neutral-500 mt-0.5">Nombre de dépôts enregistrés par jour</p>
        </div>
        <span className="shrink-0 rounded-full bg-[#F8F1DF] text-[#806326] border border-[#C9A24B]/30 px-2.5 py-1 text-[11px] font-bold">7 jours</span>
      </div>
      <div className="grid grid-cols-7 gap-2 items-end h-28">
        {ordersParJour.map((valeur, i) => {
          const maximum = Math.max(...ordersParJour, 1)
          const hauteur = valeur > 0 ? Math.max(12, Math.round((valeur / maximum) * 100)) : 4
          return (
            <button key={joursParJour[i] ?? i} type="button" onClick={() => setJourSel(jourSel === i ? null : i)} aria-pressed={jourSel === i}
              title={`${joursParJour[i] ?? ''} : ${valeur} dépôt${valeur > 1 ? 's' : ''} — cliquez pour le détail`}
              className={`min-w-0 h-full flex flex-col items-center justify-end gap-1.5 rounded-lg p-0 border-0 cursor-pointer transition-colors ${jourSel === i ? 'bg-[#F1EEE5]' : 'bg-transparent hover:bg-neutral-50'}`}>
              <span className="text-[11px] font-semibold tabular-nums text-[#244638]">{valeur}</span>
              <div className="w-full max-w-10 h-[72px] rounded-t-md bg-[#F1EEE5] flex items-end overflow-hidden">
                <div className="dashboard-weekly-bar w-full rounded-t-md" style={{ height: `${hauteur}%` }} />
              </div>
              <span className="text-[10px] sm:text-[11px] text-neutral-500 capitalize">{joursParJour[i] ?? ''}</span>
            </button>
          )
        })}
      </div>
      {/* T203 : détail des dépôts du jour sélectionné */}
      {jourSel !== null && (() => {
        const detailJour = (stats?.deposits_recents ?? []).filter((x: any) => cleJourParis(x.created_at) === clesJoursGraph[jourSel])
        const totalJour = detailJour.reduce((s: number, x: any) => s + (Number(x.montant) || 0), 0)
        return (
          <div className="mt-3 pt-3 border-t border-neutral-100">
            <p className="text-xs font-bold text-[#0F3D2E] mb-2">{joursParJour[jourSel] ?? ''} — {detailJour.length} dépôt{detailJour.length > 1 ? 's' : ''}{totalJour > 0 ? ` · ${euro(totalJour)}` : ''}</p>
            {detailJour.length === 0 ? (
              <p className="text-xs text-neutral-400">Aucun dépôt ce jour-là.</p>
            ) : (
              <ul className="grid gap-1.5 md:grid-cols-2 items-start list-none p-0 m-0">
                {detailJour.map((d: any, k: number) => (
                  <li key={k} className="flex items-center justify-between gap-2 text-xs bg-[#F8F6EF] rounded-lg px-2.5 py-1.5">
                    <span className="font-semibold text-[#174532] min-w-0 truncate">{d.recu_num != null ? `N° ${d.recu_num}` : '—'} · {d.nom}</span>
                    <span className="text-neutral-600 tabular-nums shrink-0">{d.montant != null ? euro(Number(d.montant)) : ''}</span>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" onClick={() => setJourSel(null)} className="mt-2 text-[11px] text-neutral-400 underline border-0 bg-transparent cursor-pointer">Fermer le détail</button>
          </div>
        )
      })()}
      <p className="mt-3 pt-2 border-t border-neutral-100 text-xs text-neutral-500">
        <strong className="text-[#174532] tabular-nums">{ordersParJour.reduce((total, valeur) => total + valeur, 0)}</strong> dépôts enregistrés sur cette période
        {/* T203 : comparaison avec la semaine précédente */}
        {stats?.semaine_prec && (() => {
          const prec = Number(stats.semaine_prec.nb) || 0
          const courant = ordersParJour.reduce((t: number, v: number) => t + v, 0)
          return <span> · semaine précédente : <strong className="tabular-nums">{prec}</strong> dépôt{prec > 1 ? 's' : ''} {prec < courant ? '↗' : prec > courant ? '↘' : '→'}</span>
        })()}
      </p>
    </section>
  )

  const tuilesCaisse = (
    <div className="dashboard-payment-grid grid grid-cols-2 lg:grid-cols-4 gap-2">
      <div className="dashboard-payment-card dashboard-payment-card--today bg-gradient-to-br from-[#14503A] to-[#0F3D2E] text-white rounded-xl shadow-sm px-2.5 py-2 flex items-center gap-2">
        <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0" aria-hidden="true"><Icone nom="euro" className="w-5 h-5" /></div>
        <div className="min-w-0">
          <p className="text-lg xl:text-xl font-black leading-none">{euro(stats.caisse?.encaisse ?? 0)}</p>
          <p className="text-xs opacity-90 mt-0.5 leading-tight">encaissés aujourd'hui</p>
        </div>
      </div>
      <div className="dashboard-payment-card bg-green-50 border border-green-200 rounded-xl shadow-sm px-2.5 py-2 flex items-center gap-2">
        <div className="w-9 h-9 rounded-lg bg-green-100 flex items-center justify-center shrink-0" aria-hidden="true"><Icone nom="verifie" className="w-5 h-5" /></div>
        <div className="min-w-0">
          <p className="text-lg xl:text-xl font-black text-green-900 leading-none">{euro(stats.caisse?.payees_total ?? 0)}</p>
          <p className="text-xs font-semibold text-green-700 mt-0.5 leading-tight">dépôts réglés</p>
          <p className="text-[11px] text-green-600">{stats.caisse?.payees_nb ?? 0} dépôt{(stats.caisse?.payees_nb ?? 0) > 1 ? 's' : ''}</p>
        </div>
      </div>
      <div className="dashboard-payment-card bg-amber-50 border border-amber-200 rounded-xl shadow-sm px-2.5 py-2 flex items-center gap-2">
        <div className="w-9 h-9 rounded-lg bg-amber-100 flex items-center justify-center shrink-0" aria-hidden="true"><Icone nom="horloge" className="w-5 h-5" /></div>
        <div className="min-w-0">
          <p className="text-lg xl:text-xl font-black text-amber-900 leading-none">{euro(stats.caisse?.partielles_reste ?? 0)}</p>
          <p className="text-xs font-semibold text-amber-700 mt-0.5 leading-tight">reste dû sur dépôts partiels</p>
          <p className="text-[11px] text-amber-600">{stats.caisse?.partielles_nb ?? 0} dépôt{(stats.caisse?.partielles_nb ?? 0) > 1 ? 's' : ''} partiel{(stats.caisse?.partielles_nb ?? 0) > 1 ? 's' : ''}</p>
        </div>
      </div>
      <div className="dashboard-payment-card bg-rose-50 border border-rose-200 rounded-xl shadow-sm px-2.5 py-2 flex items-center gap-2">
        <div className="w-9 h-9 rounded-lg bg-rose-100 flex items-center justify-center shrink-0" aria-hidden="true"><Icone nom="croix" className="w-5 h-5" /></div>
        <div className="min-w-0">
          <p className="text-lg xl:text-xl font-black text-rose-700 leading-none">{euro(stats.caisse?.impayees_total ?? 0)}</p>
          <p className="text-xs font-semibold text-rose-600 mt-0.5 leading-tight">dépôts non payés</p>
          <p className="text-[11px] text-rose-500">{stats.caisse?.impayees_nb ?? 0} dépôt{(stats.caisse?.impayees_nb ?? 0) > 1 ? 's' : ''} sans règlement</p>
        </div>
      </div>
    </div>
  )

  // Barre de progression fidélité : 5 segments dorés + jalon cadeau (animée au chargement)
  const barreFidelite = (n: number) => (
    <div className="flex items-center gap-1.5">
      <div className="flex-1 flex gap-1">
        {[0, 1, 2, 3, 4].map(i => {
          const rempli = i < (anime ? n : 0)
          return (
            <div key={i} className="h-2.5 flex-1 rounded-full bg-[#C9A24B]/15 overflow-hidden">
              <div className="h-full rounded-full transition-all duration-500 ease-out"
                style={{ background: 'linear-gradient(90deg,#C9A24B,#E4C87F)', transform: rempli ? 'scaleX(1)' : 'scaleX(0)', transformOrigin: 'left', transitionDelay: `${i * 80}ms` }} />
            </div>
          )
        })}
      </div>
      <span aria-hidden="true" className={`inline-block leading-none transition-all duration-300 ${n >= 5 ? 'opacity-100 scale-125' : 'opacity-25 grayscale'}`}><Icone nom="cadeau" className="w-4 h-4 text-[#0F3D2E]" /></span>
    </div>
  )
  // Badge « 1/5 FIDÉLITÉ » + couronne dorée (comme la maquette)
  const badgeFidelite = (n: number) => (
    <div className="flex items-center gap-1.5 shrink-0">
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-2.5 py-1 text-center">
        <p className="text-lg font-black text-[#0F3D2E] leading-none">{n}<span className="text-xs font-bold text-neutral-400">/5</span></p>
        <p className="text-[9px] uppercase tracking-widest font-bold text-emerald-700 mt-0.5">Fidélité</p>
      </div>
      <span aria-hidden="true" className={`leading-none ${n >= 5 ? 'text-[#C9A24B]' : 'text-neutral-300 opacity-40'}`}><Icone nom="cadeau" className="w-[18px] h-[18px]" /></span>
    </div>
  )

  // La carte client, réutilisée par le tableau de bord et l'annuaire
  const carteClient = (c: Customer) => (
    <li id={'client-' + c.id} className={`bg-white rounded-2xl shadow-sm border border-neutral-200/70 p-3 min-w-0 transition-all ${clip === c.id ? 'ring-4 ring-[#C9A24B]' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[#0F3D2E] text-white font-bold text-base flex items-center justify-center shrink-0 shadow" aria-hidden="true">{(c.full_name || '?').trim().charAt(0).toUpperCase()}</div>
          <div className="min-w-0">
            {/* T149 : nom et téléphone mis en avant (hiérarchie visuelle) */}
            <p className="text-[17px] font-bold text-[#0F3D2E] leading-tight tracking-tight truncate">{c.full_name}</p>
            <a href={`tel:${(c.phone || '').replace(/\s/g, '')}`} className="text-[13px] text-neutral-600 font-medium hover:text-[#0F3D2E] mt-1 inline-flex items-center gap-1.5"><Icone nom="telephone" className="w-3.5 h-3.5 shrink-0" /> {telAffiche(c.phone)}</a>
            <p className="mt-1">
              {c.orders_in_cycle >= 4
                ? <span className="inline-flex items-start gap-1 bg-[#C9A24B]/15 text-amber-700 font-bold text-[11px] rounded-xl px-2 py-0.5 leading-snug max-w-full"><Icone nom="cadeau" className="w-3.5 h-3.5 shrink-0 mt-0.5" /><span>Prochaine commande à −20 % !</span></span>
                : <span className="inline-flex items-start gap-1 bg-emerald-100 text-emerald-900 text-[11px] rounded-xl px-2 py-0.5 leading-snug max-w-full"><Icone nom="cadeau" className="w-3.5 h-3.5 shrink-0 mt-0.5" /><span>Encore <b className="font-bold">{5 - c.orders_in_cycle} commande{5 - c.orders_in_cycle > 1 ? 's' : ''}</b> pour obtenir −20 %</span></span>}
              {c.rewards_redeemed > 0 && <span className="text-[11px] text-neutral-400"> · {c.rewards_redeemed} récompense{c.rewards_redeemed > 1 ? 's' : ''} offerte{c.rewards_redeemed > 1 ? 's' : ''}</span>}
            </p>
          </div>
        </div>
        {badgeFidelite(c.orders_in_cycle)}
      </div>

      {/* T158 (retours designer) : barre de fidélité pleine largeur (espace réparti nettement),
          puis la date dans sa zone distincte à gauche — une seule ligne, tronquée proprement —
          et les boutons crayon/corbeille rangés à droite : plus de texte entassé contre eux */}
      <div className="mt-1">{barreFidelite(c.orders_in_cycle)}</div>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="text-[11px] text-neutral-500 min-w-0 truncate">
          {c.derniere_commande && dateDepot(c.derniere_commande)
            ? <><Icone nom="horloge" className="w-3.5 h-3.5 inline-block align-[-3px] shrink-0" /> Dernier dépôt : <span className="font-bold text-[#0F3D2E]">{dateDepot(c.derniere_commande)}</span></>
            : <><Icone nom="boite" className="w-3.5 h-3.5 inline-block align-[-3px] shrink-0" /> Aucun dépôt pour le moment</>}
        </p>
        <span className="flex items-center gap-1 shrink-0">
          <button onClick={() => editC?.id === c.id ? setEditC(null) : ouvrirModifClient(c)} title="Modifier le nom ou le téléphone du client"
            className={`leading-none p-1 transition-colors ${editC?.id === c.id ? 'text-[#C9A24B]' : 'text-neutral-300 hover:text-[#0F3D2E]'}`}><Icone nom="crayon" className="w-4 h-4" /></button>
          {supprC === c.id ? (
            <span className="flex items-center gap-1.5">
              <button onClick={() => supprimerClient(c)} className="bg-red-600 text-white rounded-lg px-2.5 py-1.5 text-xs font-bold inline-flex items-center gap-1"><Icone nom="alerte" className="w-3.5 h-3.5" /> Tout supprimer ?</button>
              <button onClick={() => setSupprC(null)} className="border border-neutral-300 bg-white rounded-lg px-2 py-1.5 text-xs">Annuler</button>
            </span>
          ) : (
            <button onClick={() => setSupprC(c.id)} title="Supprimer ce client et tous ses dépôts (RGPD)" className="text-neutral-300 hover:text-red-600 transition-colors leading-none p-1"><Icone nom="corbeille" className="w-4 h-4" /></button>
          )}
        </span>
      </div>

      {/* Formulaire de dépôt (complet) */}
      {formFor === c.id && formulaireDepot(
        <><Icone nom="colis" className="w-4 h-4 inline-block align-[-3px] mr-1" />Dépôt pour {c.full_name.split(' ')[0]}</>,
        `Enregistrer (${totalArticles} article${totalArticles > 1 ? 's' : ''}${mTxtForm})`,
        () => enregistrerDepot(c.id),
      )}

      {/* Modifier la fiche : nom ou téléphone — les dépôts et la fidélité restent attachés au client */}
      {editC?.id === c.id && (
        <div className="mt-3 rounded-xl border-2 border-[#C9A24B]/50 bg-[#FFFDF9] p-3">
          <p className="font-semibold mb-2 text-sm inline-flex items-center gap-1.5"><Icone nom="crayon" className="w-3.5 h-3.5" /> Modifier la fiche client</p>
          <input value={modNom} onChange={e => setModNom(e.target.value)} placeholder="Nom et prénom" maxLength={60} className="w-full border rounded-lg p-2 mb-2 bg-white" />
          <input value={modTel} onChange={e => setModTel(e.target.value)} inputMode="tel" placeholder="06 12 34 56 78" maxLength={20} className="w-full border rounded-lg p-2 mb-2 bg-white" />
          {modErr && <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-2 mb-2">{modErr}</p>}
          <div className="flex gap-2">
            <button onClick={enregistrerModifClient} disabled={modBusy} className="flex-1 bg-[#0F3D2E] text-white rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-40">{modBusy ? 'Enregistrement…' : 'Enregistrer'}</button>
            <button onClick={() => setEditC(null)} className="border rounded-lg px-3 py-2 text-sm bg-white">Annuler</button>
          </div>
          <p className="text-xs text-neutral-400 mt-2">Ses dépôts, paiements et la fidélité restent attachés au client.</p>
        </div>
      )}

      <div className="mt-1.5 grid grid-cols-2 gap-2">
        <button onClick={() => ouvrirForm(c.id)} title="Le dépôt complet : articles, prix, reçu — à la 5ᵉ commande, −20 % déduits automatiquement"
          className="min-h-[40px] border-0 bg-[#0F3D2E] text-white rounded-xl px-3 py-2 text-[13px] font-bold shadow disabled:opacity-30 hover:bg-[#14503A] transition-colors inline-flex items-center justify-center gap-1.5"><Icone nom="colis" className="w-4 h-4 shrink-0" /> Déposer des articles</button>
        <button onClick={() => post({ action: 'add_order', customer_id: c.id })} title="+1 commande de fidélité, sans détail — la remise s'applique à la prochaine déposée avec détail"
          className="min-h-[40px] border-2 border-[#0F3D2E]/35 bg-white text-[#0F3D2E] rounded-xl px-3 py-2 text-[13px] font-bold disabled:opacity-30 hover:border-[#0F3D2E]/60 transition-colors inline-flex items-center justify-center gap-1.5"><Icone nom="eclair" className="w-4 h-4 shrink-0" /> Commande rapide</button>
      </div>
      <div className="mt-1 grid grid-cols-3 gap-2">
        <button onClick={() => histFor === c.id ? setHistFor(null) : chargerHistorique(c.id)} className="min-h-[40px] border border-neutral-200 bg-white rounded-xl px-2 py-2 text-xs font-semibold text-[#0F3D2E] inline-flex items-center justify-center gap-1"><Icone nom="historique" className="w-3.5 h-3.5 shrink-0" /> Historique</button>
        <button onClick={() => sendSms(c)} title="Envoyer la carte de fidélité par SMS" className="min-h-[40px] border border-neutral-200 bg-white rounded-xl px-2 py-2 text-xs font-semibold text-[#0F3D2E] inline-flex items-center justify-center gap-1"><Icone nom="message" className="w-3.5 h-3.5 shrink-0" /> SMS carte</button>
        <button onClick={() => ouvrirMessage(c, msgCarte(c), 'wa')} title="Envoyer la carte par WhatsApp" className="min-h-[40px] border border-[#25D366]/40 bg-[#25D366]/15 rounded-xl px-2 py-2 text-xs font-semibold text-[#128C4A] inline-flex items-center justify-center gap-1"><Icone nom="bulle" className="w-3.5 h-3.5 shrink-0" /> WhatsApp</button>
      </div>
      {/* T227 : dans l'onglet Clients filtré « Absents 30 j + », mot de relance prêt à envoyer */}
      {vue === 'clients' && filtreClients === 'absents' && (
        <div className="mt-1.5">
          <p className="text-[11px] text-neutral-400 mb-1">Pas vu depuis {joursAbsence(c)} jours — mot de relance prêt :</p>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => ouvrirMessage(c, msgRelance(c), 'wa')} title="Envoyer le petit mot de relance par WhatsApp" className="min-h-[40px] bg-[#25D366] text-[#0F3D2E] rounded-xl px-2 py-2 text-xs font-bold inline-flex items-center justify-center gap-1"><Icone nom="bulle" className="w-3.5 h-3.5 shrink-0" /> Relance WhatsApp</button>
            <button onClick={() => ouvrirMessage(c, msgRelance(c), 'sms')} title="Envoyer le petit mot de relance par SMS" className="min-h-[40px] border border-neutral-200 bg-white rounded-xl px-2 py-2 text-xs font-semibold text-[#0F3D2E] inline-flex items-center justify-center gap-1"><Icone nom="message" className="w-3.5 h-3.5 shrink-0" /> Relance SMS</button>
          </div>
        </div>
      )}
      {/* T251 : le bouton « Offrir −20 % » disparaît — la remise est déduite
          automatiquement sur la 5ᵉ commande déposée avec son montant */}

      {/* Historique des dépôts */}
      {histFor === c.id && (
        <div className="mt-3 border rounded-xl p-3 bg-white">
          <p className="text-sm font-semibold mb-2 inline-flex items-center gap-1.5"><Icone nom="historique" className="w-4 h-4" /> Derniers dépôts</p>
          {sqlRecusManquant && (
            <p className="text-xs mb-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 px-2.5 py-1.5">
              ⚠️ Numéros de reçus pas encore permanents (ils peuvent glisser après une suppression). Exécutez le SQL «&nbsp;supabase/migrations/20261218-recus-permanents.sql&nbsp;» dans l’éditeur SQL de Supabase pour figer les numéros — vos fiches clients ne sont pas touchées.
            </p>
          )}
          {(hist[c.id] || []).length === 0 && <p className="text-sm text-neutral-500">Aucun dépôt enregistré.</p>}
          <ul className="space-y-2 list-none p-0 m-0">
            {(hist[c.id] || []).map(o => {
              const st = STATUT[o.status] || STATUT.depose
              const detail = Array.isArray(o.items) && o.items.length > 0
                ? o.items.map(i => emoArt(i.label) + ligneArt(i)).join(', ')
                : (o.note || '—')
              return (
                <li key={o.id} className="border rounded-lg p-2.5 text-sm">
                  <div className="flex justify-between items-center gap-2">
                    <span className="flex gap-1 flex-wrap">
                      <span className="rounded-full px-2 py-0.5 text-xs font-bold bg-[#FFF9EC] text-[#8B7227] border border-[#C9A24B]/50" title="Numéro du reçu — retrouvez cette commande avec ce numéro dans la recherche">N° {numRecu(o)}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold inline-flex items-center gap-1 ${st.classe}`}><Icone nom={o.status === 'rendu' ? 'verifie' : 'point'} className="w-3 h-3" />{st.label}</span>
                      {o.montant != null && <span className="rounded-full px-2 py-0.5 text-xs font-bold bg-neutral-900 text-white">{euro(o.montant)}</span>}
                      {o.paye
                        ? <span className="rounded-full px-2 py-0.5 text-xs font-semibold bg-green-100 text-green-800 inline-flex items-center gap-1"><Icone nom="verifie" className="w-3 h-3" /> Payée</span>
                        : (Number(o.montant_paye) || 0) > 0
                          ? <span className="rounded-full px-2 py-0.5 text-xs font-semibold bg-amber-100 text-amber-800 inline-flex items-center gap-1"><Icone nom="point" className="w-3 h-3" /> Partielle · reste {restePaiement(o) != null ? euro(restePaiement(o)) : 'à définir'}</span>
                          : <span className="rounded-full px-2 py-0.5 text-xs font-semibold bg-red-100 text-red-700 inline-flex items-center gap-1"><Icone nom="croix" className="w-3 h-3" /> Non payée</span>}
                    </span>
                    <span className="text-xs text-neutral-400 shrink-0">
                      {new Date(o.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })} · {new Date(o.created_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="mt-1 text-neutral-700">{detail}</p>
                  {Array.isArray(o.items) && o.items.length > 0 && o.note && <p className="text-xs text-neutral-400 mt-0.5"><Icone nom="crayon" className="w-3 h-3 inline-block align-[-2px] mr-1" />{o.note}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button onClick={() => { if (recuFor === o.id) setRecuFor(null); else { setRecuFor(o.id); setRecuDate(defautRetrait(o.created_at)) } }}
                      className="border bg-neutral-50 rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center gap-1"><Icone nom="imprimante" className="w-3.5 h-3.5" /> Reçu</button>
                    <button onClick={() => editFor?.orderId === o.id ? fermerForm() : ouvrirEdit(c, o)} title="Corriger les articles, le prix, la note ou le paiement"
                      className={`border rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center gap-1 ${editFor?.orderId === o.id ? 'bg-neutral-900 text-white border-neutral-900' : 'bg-neutral-50'}`}><Icone nom="crayon" className="w-3.5 h-3.5" /> Modifier</button>
                    {supprFor === o.id ? (
                      <span className="flex items-center gap-1.5">
                        <button onClick={async () => { setSupprFor(null); if (await post({ action: 'delete_order', order_id: o.id, customer_id: c.id })) { fermerForm(); chargerHistorique(c.id) } }}
                          className="bg-red-600 text-white rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center gap-1"><Icone nom="alerte" className="w-3.5 h-3.5" /> Supprimer pour de bon ?</button>
                        <button onClick={() => setSupprFor(null)} className="border bg-white rounded-lg px-3 py-1 text-xs">Annuler</button>
                      </span>
                    ) : (
                      <button onClick={() => setSupprFor(o.id)} title="Effacer toute la commande (erreur de saisie, doublon)"
                        className="border border-red-200 bg-red-50 text-red-700 rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center gap-1"><Icone nom="corbeille" className="w-3.5 h-3.5" /> Supprimer</button>
                    )}
                    {recuFor === o.id && (
                      <span className="flex items-center gap-1.5 flex-wrap">
                        <label className="text-xs text-neutral-500">Retrait :</label>
                        <input type="date" value={recuDate} onChange={e => setRecuDate(e.target.value)} className="border rounded-lg px-2 py-1 text-xs" />
                        <button onClick={() => imprimerRecu(c, o)} className="bg-[#0F3D2E] text-white rounded-lg px-3 py-1 text-xs font-semibold">Imprimer</button>
                        <button onClick={() => ouvrirMessage(c, msgRecu(c, o), 'sms')} title="Envoyer le reçu par SMS"
                          className="border bg-neutral-50 rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center gap-1"><Icone nom="message" className="w-3.5 h-3.5" /> SMS</button>
                        <button onClick={() => ouvrirMessage(c, msgRecu(c, o), 'wa')} title="Envoyer le reçu par WhatsApp"
                          className="bg-[#25D366] text-[#0F3D2E] rounded-lg px-3 py-1 text-xs font-semibold">WhatsApp</button>
                      </span>
                    )}
                  </div>
                  {/* Suivi du paiement : payée / partielle / non payée */}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {etatPaiement(o) !== 'payee' && (
                      <button onClick={async () => { if (await post({ action: 'set_order_paye', order_id: o.id, paye: true })) chargerHistorique(c.id) }}
                        className="bg-green-600 text-white rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center gap-1"><Icone nom="verifie" className="w-3.5 h-3.5" /> Tout payé</button>
                    )}
                    {etatPaiement(o) !== 'payee' && (
                      <button onClick={() => { if (partielFor === o.id) setPartielFor(null); else { setPartielFor(o.id); setMpSaisie(o.montant_paye ? String(o.montant_paye) : '') } }}
                        className="border border-amber-400 bg-amber-50 text-amber-800 rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center gap-1"><Icone nom="point" className="w-3.5 h-3.5" /> Paiement partiel</button>
                    )}
                    {etatPaiement(o) !== 'impayee' && (
                      <button onClick={async () => { if (await post({ action: 'set_order_paye', order_id: o.id, montant_paye: 0 })) chargerHistorique(c.id) }}
                        className="bg-neutral-500 text-white rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center gap-1"><Icone nom="retour" className="w-3.5 h-3.5" /> Non payée</button>
                    )}
                    {partielFor === o.id && (
                      <span className="flex items-center gap-1.5 flex-wrap">
                        <input type="number" min="0" step="0.5" inputMode="decimal" value={mpSaisie} onChange={e => setMpSaisie(e.target.value)} placeholder="Montant reçu (€)" className="border rounded-lg px-2 py-1 text-xs w-28" />
                        <button onClick={() => enregistrerPartiel(c, o)} className="bg-neutral-900 text-white rounded-lg px-3 py-1 text-xs font-semibold">Enregistrer</button>
                      </span>
                    )}
                  </div>
                  {o.status === 'depose' && (
                    <div className="mt-2 flex gap-2 flex-wrap">
                      <button onClick={async () => { if (await post({ action: 'set_order_status', order_id: o.id, status: 'pret' })) chargerHistorique(c.id) }}
                        className="bg-blue-600 text-white rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center gap-1"><Icone nom="ciseaux" className="w-3.5 h-3.5" /> Marquer prête</button>
                      <button onClick={() => sendSmsDepot(c, o)}
                        className="bg-neutral-700 text-white rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center gap-1"><Icone nom="message" className="w-3.5 h-3.5" /> SMS bien reçu</button>
                      <button onClick={() => ouvrirMessage(c, msgDepot(c, o, 'wa'), 'wa')}
                        className="bg-[#25D366] text-[#0F3D2E] rounded-lg px-3 py-1 text-xs font-semibold">WhatsApp bien reçu</button>
                    </div>
                  )}
                  {o.status === 'pret' && (
                    <div className="mt-2 flex gap-2 flex-wrap">
                      <button onClick={async () => { if (await post({ action: 'set_order_status', order_id: o.id, status: 'rendu' })) chargerHistorique(c.id) }}
                        className="bg-green-600 text-white rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center gap-1"><Icone nom="verifie" className="w-3.5 h-3.5" /> Marquer rendue</button>
                      <button onClick={() => sendSmsDepot(c, o)}
                        className="bg-[#0F3D2E] text-white rounded-lg px-3 py-1 text-xs font-semibold"><Icone nom="message" className="w-3.5 h-3.5 shrink-0" /> SMS c'est prêt</button>
                      <button onClick={() => ouvrirMessage(c, msgDepot(c, o, 'wa'), 'wa')}
                        className="bg-[#25D366] text-[#0F3D2E] rounded-lg px-3 py-1 text-xs font-semibold">WhatsApp c'est prêt</button>
                    </div>
                  )}
                  {o.status === 'rendu' && (
                    <div className="mt-2 flex gap-2 flex-wrap items-center">
                      <span className="text-xs text-neutral-400 self-center">Dépôt terminé — paiement géré ci-dessus</span>
                      {/* T125 : rattrapage d'un « Marquer rendue » appuyé par erreur — la commande revient dans « Prêtes à rendre » */}
                      <button onClick={async () => { if (await post({ action: 'set_order_status', order_id: o.id, status: 'pret' })) chargerHistorique(c.id) }}
                        title="Appuyé sur « Marquer rendue » par erreur ? La commande revient dans « Prêtes à rendre »."
                        className="border border-neutral-300 bg-white text-neutral-700 rounded-lg px-3 py-1 text-xs font-semibold inline-flex items-center gap-1"><Icone nom="retour" className="w-3.5 h-3.5" /> Remettre prête</button>
                    </div>
                  )}
                  {/* Formulaire de modification du dépôt (pré-rempli) */}
                  {editFor && editFor.orderId === o.id && formulaireDepot(
                    <><Icone nom="crayon" className="w-4 h-4 inline-block align-[-3px] mr-1" />Modifier le dépôt N° {numRecu(o)}</>,
                    `Enregistrer (${totalArticles} article${totalArticles > 1 ? 's' : ''}${mTxtForm})`,
                    () => enregistrerEdit(o.id, c.id),
                    editFor.info,
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </li>
  )

  // Liste des clients avec les pastilles de groupe (En cours / Tout rendu) — pastilles utiles
  // seulement quand les 2 groupes sont visibles (annuaire ou recherche) ; sinon la ligne de
  // filtre du tableau de bord fait déjà le travail
  const listeClients = (
    <>
      <ul className="grid gap-2 md:grid-cols-2 items-start list-none p-0 m-0">
      {visibles.map((c, i) => (
        <Fragment key={c.id}>
          {i === 0 && enCours.length > 0 && afficherRendus && afficherGroupesClients && (
            <li className="md:col-span-2 mt-1">
              <span className="inline-flex items-center gap-1.5 bg-[#0F3D2E] text-white text-xs font-bold rounded-full px-3 py-1.5"><Icone nom="colis" className="w-3.5 h-3.5" /> En cours — dépôts à rendre</span>
              <span className="text-xs text-neutral-400 ml-2">{enCours.length} client{enCours.length > 1 ? 's' : ''}</span>
            </li>
          )}
          {i === enCours.length && afficherRendus && toutRendu.length > 0 && afficherGroupesClients && (
            <li className="md:col-span-2 mt-1">
              <span className="inline-flex items-center gap-1.5 bg-[#C9A24B] text-white text-xs font-bold rounded-full px-3 py-1.5"><Icone nom="verifie" className="w-3.5 h-3.5" /> Tout rendu</span>
              <span className="text-xs text-neutral-400 ml-2">{toutRendu.length} client{toutRendu.length > 1 ? 's' : ''}</span>
            </li>
          )}
          {carteClient(c)}
        </Fragment>
      ))}
      </ul>
      {boutonPlus}
    </>
  )
  const aucunResultat = q.trim() && listeAffichee.length === 0 && (
    <div className="bg-white rounded-2xl border border-neutral-200/70 shadow-sm p-6 text-center">
      <Icone nom="recherche" className="w-8 h-8 text-neutral-300 mx-auto" aria-hidden="true" />
      <p className="font-bold text-[#0F3D2E] mt-1">Aucun client trouvé</p>
      <p className="text-sm text-neutral-500 mt-1">{qNum ? 'La commande correspondant à ce numéro est dans le cadre doré ci-dessus.' : "Vérifiez l'orthographe, ou créez-le avec « + Nouveau client »."}</p>
    </div>
  )

  // t105 : la recherche vit dans l'en-tête (ordinateur) et dans la barre collante (mobile)
  // T203 : l'ancienne barre de recherche mobile a été intégrée dans l'en-tête vert (voir le rendu principal).

  // ---- Rendu principal : barre latérale + en-tête vert (modèle de la maquette) ----
  return (
    <main className={`${styles.shell} min-h-screen bg-[#F7F3EA] lg:flex admin-shell`}>
      {/* Barre latérale fixe sur ordinateur */}
      <aside className="hidden lg:flex flex-col fixed inset-y-0 left-0 w-64 bg-gradient-to-b from-[#0B3226] to-[#0F3D2E] text-white z-30">
        <div className="px-4 pt-6 pb-5 flex flex-col items-center border-b border-white/10">
          <Image 
  src="/logo.png" 
  alt="Logo Pressing-Retoucherie" 
  width={64} 
  height={64} 
  className="rounded-full object-cover shadow-lg ring-2 ring-[#C9A24B]/70" 
 />
          <p className="mt-2.5 font-serif font-bold text-lg tracking-wide text-center leading-tight">Pressing-Retoucherie</p>
          <p className="text-[10px] tracking-[0.22em] text-[#C9A24B] font-bold uppercase mt-0.5">Espace commerçant</p>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV.map(item => (
            <Fragment key={item.vue}>
              <button onClick={() => { setVue(item.vue); if (item.vue === 'tableau') setVoirPretes(false); }}
                className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-left border-0 transition-colors ${vue === item.vue && !(item.vue === 'tableau' && voirPretes) ? 'bg-[#C9A24B] text-[#0F3D2E] font-bold' : 'bg-transparent text-white/85 hover:bg-white/10 font-semibold'}`}>
                <Icone nom={item.icon} className="w-[18px] h-[18px] shrink-0" />{item.label}
              </button>
              {/* T123 : bouton « Prêtes à rendre » déplacé dans le menu du haut, entre Clients et Commandes */}
              {item.vue === 'clients' && (
                <button onClick={() => { setVue('tableau'); setVoirPretes(true); }}
                  className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-left border-0 transition-colors ${(vue === 'tableau' && voirPretes) ? 'bg-blue-600 text-white font-bold shadow' : 'bg-transparent text-white/85 hover:bg-white/10 font-semibold'}`}>
                  <Icone nom="verifie" className="w-[18px] h-[18px] shrink-0" />Prêtes à rendre
                  <span className={`ml-auto text-xs font-bold rounded-full px-2 py-0.5 ${(vue === 'tableau' && voirPretes) ? 'bg-white/25 text-white' : 'bg-blue-400/20 text-blue-100'}`}>{pretesDashboard.length}</span>
                </button>
              )}
            </Fragment>
          ))}
        </nav>
        <div className="px-3 pb-5 space-y-1.5">
          <button onClick={() => setVue('aide')} className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-left border-0 text-white transition-colors ${vue === 'aide' ? 'bg-white/20' : 'bg-white/10 hover:bg-white/15'}`}>
            <Icone nom="casque" className="w-[18px] h-[18px] shrink-0" />
            <span className="min-w-0">
              <span className="block text-sm font-bold">Besoin d'aide ?</span>
              <span className="block text-[11px] text-white/60">L'aide rapide</span>
            </span>
          </button>
          <a href="/" target="_blank" rel="noreferrer" className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-white/85 hover:bg-white/10 bg-transparent border-0"><Icone nom="globe" className="w-[18px] h-[18px] shrink-0" /> Voir le site</a>
          <button onClick={deconnexion} className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-white/85 hover:bg-white/10 bg-transparent border-0 text-left"><Icone nom="sortie" className="w-[18px] h-[18px] shrink-0" /> Déconnexion</button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 lg:ml-64 flex flex-col min-h-screen">
        {/* En-tête vert : titre + recherche + caméra + nouveau client + compte (ordinateur) */}
        <header className="hidden lg:flex items-center gap-3 bg-gradient-to-r from-[#0B3226] via-[#0F3D2E] to-[#17573F] px-6 py-3.5">
          <div className="min-w-0">
            <h1 className="font-serif text-2xl font-bold text-white leading-tight truncate">Pressing-Retoucherie</h1>
            <p className="text-[13px] font-semibold text-[#C9A24B] mt-0.5 inline-flex items-center gap-1"><Icone nom="etoile" className="w-3.5 h-3.5" /> Fidélité : −20 % dès la 5ᵉ commande</p>
          </div>
          <div className="flex-1" aria-hidden="true" />
          <div className="relative w-80 xl:w-[28rem]">
            <Icone nom="recherche" className="w-4 h-4" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un client ou un N°…" className="w-full box-border bg-white rounded-xl pl-9 pr-3 py-2.5 text-sm text-neutral-800 placeholder:text-neutral-400 shadow-inner focus:outline-none focus:ring-2 focus:ring-[#C9A24B]/60" />
          </div>
          <button onClick={() => setScanOpen(true)} title="Scanner la carte fidélité d'un client (QR)" className="shrink-0 w-10 h-10 rounded-xl bg-white/10 border border-white/25 hover:bg-white/20 transition-colors inline-flex items-center justify-center"><Icone nom="camera" className="w-4.5 h-4.5" /></button>
          <button onClick={() => setShowNew(v => !v)} className={`shrink-0 rounded-xl px-3 py-2 text-[13px] font-bold shadow transition-colors inline-flex items-center gap-1.5 ${showNew ? 'bg-white text-green-700 border-2 border-green-600' : 'bg-green-600 hover:bg-green-500 text-white'}`}><Icone nom="plus" className="w-3.5 h-3.5" /> Nouveau client</button>
          <div className="relative shrink-0">
            <button onClick={() => setMenuOpen(v => !v)} title="Compte" className="w-11 h-11 rounded-full bg-white/15 border border-white/30 flex items-center justify-center hover:bg-white/25 transition-colors"><Icone nom="utilisateur" className="w-5 h-5" /></button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} aria-hidden="true" />
                <div className="absolute right-0 top-full mt-2 w-44 bg-white rounded-xl shadow-xl border border-neutral-200 py-1.5 z-50">
                  <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-2 px-4 py-2.5 text-sm text-[#0F3D2E] hover:bg-neutral-50"><Icone nom="globe" className="w-4 h-4 shrink-0" /> Voir le site</a>
                  <button onClick={deconnexion} className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-[#0F3D2E] hover:bg-neutral-50 text-left"><Icone nom="sortie" className="w-4 h-4 shrink-0" /> Déconnexion</button>
                </div>
              </>
            )}
          </div>
        </header>

        {/* En-tête mobile (layout t93) — T203 : la barre de recherche est intégrée à l'en-tête
            (demande Hikmati : la petite barre du haut prenait de la place), l'ensemble reste collant */}
        <div className="sticky top-0 z-20 bg-gradient-to-r from-[#0B3226] to-[#17573F] text-white lg:hidden shadow-md">
          <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
            <Image 
  src="/logo.png" 
  alt="Logo Pressing-Retoucherie" 
  width={44} 
  height={44} 
  className="rounded-full object-cover shrink-0 shadow ring-1 ring-[#C9A24B]/60"/>
            <div className="min-w-0">
              <h1 className="font-serif text-lg font-bold leading-tight">Pressing-Retoucherie</h1>
              <p className="text-xs text-[#C9A24B] font-semibold">Fidélité : −20 % dès la 5e commande</p>
            </div>
          </div>
          {(vue === 'tableau' || vue === 'clients' || vue === 'commandes' || vue === 'fidelite' || vue === 'paiements') && (
            <div className="max-w-2xl mx-auto px-4 pb-3 flex gap-2">
              <div className="relative flex-1 min-w-0">
                <Icone nom="recherche" className="w-4 h-4" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Client ou N° de reçu…" className="w-full box-border border border-neutral-200 rounded-xl pl-9 pr-3 py-2.5 text-sm bg-white text-neutral-800" />
              </div>
              <button onClick={() => setScanOpen(true)} title="Scanner la carte fidélité d'un client (QR)" className="shrink-0 w-10 rounded-xl bg-white/15 border border-white/30 text-white shadow inline-flex items-center justify-center"><Icone nom="camera" className="w-5 h-5" /></button>
              <button onClick={() => setShowNew(v => !v)} className={`shrink-0 rounded-xl px-3 py-2.5 text-sm font-bold inline-flex items-center justify-center ${showNew ? 'border-2 border-green-600 bg-white text-green-700' : 'bg-green-600 text-white'}`}><Icone nom="plus" className="w-4 h-4" /></button>
            </div>
          )}
        </div>

        <div className="max-w-[1400px] box-border w-full mx-auto px-4 lg:px-6 py-4 lg:py-5 flex-1">
          {blocNouveauClient}
          {bandeauErreur}
          {bandeauRemise}
          {bandeauAnnuler}

          {/* Navigation mobile : pastilles défilantes */}
          <nav ref={el => { navRef.current = el; majIndiceTabs() }} onScroll={() => majIndiceTabs()} className="flex gap-2 mb-4 lg:hidden overflow-x-auto pb-1 -mx-4 px-4">
            {NAV.map(item => (
              <Fragment key={item.vue}>
                <button onClick={() => { setVue(item.vue); if (item.vue === 'tableau') setVoirPretes(false); }}
                  className={`shrink-0 min-h-[44px] rounded-full px-4 text-xs font-bold inline-flex items-center gap-1.5 ${vue === item.vue && !(item.vue === 'tableau' && voirPretes) ? 'bg-[#0F3D2E] text-white shadow' : 'bg-white border border-neutral-300 text-[#0F3D2E]'}`}>
                  <Icone nom={item.icon} className="w-3.5 h-3.5 shrink-0" /> {item.court}
                </button>
                {/* T123 : bouton « Prêtes à rendre » entre Clients et Commandes (mobile) */}
                {item.vue === 'clients' && (
                  <button onClick={() => { setVue('tableau'); setVoirPretes(true); }}
                    className={`shrink-0 min-h-[44px] rounded-full px-4 text-xs font-bold inline-flex items-center gap-1.5 ${(vue === 'tableau' && voirPretes) ? 'bg-blue-600 text-white shadow' : 'bg-blue-50 border border-blue-300 text-blue-700'}`}>
                    <Icone nom="verifie" className="w-3.5 h-3.5 shrink-0" /> Prêtes à rendre ({pretesDashboard.length})
                  </button>
                )}
              </Fragment>
            ))}
            <button onClick={() => setVue('aide')}
              className={`shrink-0 min-h-[44px] rounded-full px-4 text-xs font-bold inline-flex items-center gap-1.5 ${vue === 'aide' ? 'bg-[#0F3D2E] text-white shadow' : 'bg-white border border-neutral-300 text-[#0F3D2E]'}`}>
              <Icone nom="casque" className="w-3.5 h-3.5 shrink-0" /> Aide
            </button>
            {/* T155 : indice discret — chevron collant au bord droit + dégradé crème ; caché en fin de défilement */}
            {tabReste && (
              <span aria-hidden="true" className="sticky right-0 shrink-0 pointer-events-none w-9 inline-flex items-center justify-end pr-1 bg-gradient-to-l from-[#F7F5EF] via-[#F7F5EF]/70 to-transparent">
                <span className="w-5 h-5 rounded-full bg-white/85 shadow-sm flex items-center justify-center text-[#0F3D2E]">
                  <Icone nom="chevron" className="w-3.5 h-3.5" />
                </span>
              </span>
            )}
          </nav>

          {vue === 'tableau' && (
            <>
              {horlogeComptoir}
              {stats && (
                <>
                  {sectionTitre('graphique', 'Activité')}
                  {tuilesActivite}
                  {graphiqueActivite}
                  {sectionTitre('carte', 'Paiements')}
                  <p className="mb-2 -mt-1 text-xs leading-relaxed text-neutral-500">
                    Les dépôts partiels (avec acompte) et les dépôts non payés sont présentés séparément.
                  </p>
                  {tuilesCaisse}
                </>
              )}
              {bandeauNouveaux}
              {/* Ligne de filtre : dépôts à rendre + accès à tout l'annuaire — T123 : le bouton « Prêtes à rendre » est déplacé dans le menu du haut */}
              <div className="flex items-center justify-between gap-2 flex-wrap mt-5 mb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  {voirPretes ? (
                    <>
                      <span className="inline-flex items-center gap-1.5 bg-blue-600 text-white text-sm font-bold rounded-full px-4 py-2 shadow-sm"><Icone nom="point" className="w-3.5 h-3.5" /> Prêtes à rendre</span>
                      <span className="bg-white border border-blue-200 text-blue-700 text-sm font-semibold rounded-full px-3 py-1.5">{pretesDashboard.length} commande{pretesDashboard.length > 1 ? 's' : ''}</span>
                    </>
                  ) : (
                    <>
                      <span className="inline-flex items-center gap-1.5 bg-[#0F3D2E] text-white text-sm font-bold rounded-full px-4 py-2 shadow-sm"><Icone nom="etoile" className="w-3.5 h-3.5" /> En cours — dépôts à rendre</span>
                      <span className="bg-white border border-neutral-200 text-neutral-600 text-sm font-semibold rounded-full px-3 py-1.5">{enCours.length} client{enCours.length > 1 ? 's' : ''}</span>
                    </>
                  )}
                </div>
                <button onClick={() => setVue('clients')} className="bg-white border border-neutral-300 rounded-full px-4 py-2 text-sm font-semibold text-[#0F3D2E] hover:border-[#C9A24B] transition-colors">Voir tous les clients <span aria-hidden="true">→</span></button>
              </div>
              {voirPretes ? (
                /* T122 : panneau des commandes déjà prêtes — « ✂️ Marquer prête » fait apparaître ici, « ✅ Marquer rendue » retire */
                pretesDashboard.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-neutral-200/70 shadow-sm p-6 text-center">
                    <Icone nom="verifie" className="w-8 h-8 text-blue-500 mx-auto" aria-hidden="true" />
                    <p className="font-bold text-[#0F3D2E] mt-1">Aucune commande prête</p>
                    <p className="text-sm text-neutral-500 mt-1">Quand un dépôt est terminé, appuyez sur « Marquer prête » (fiche du client ou onglet Commandes) — il apparaîtra ici.</p>
                  </div>
                ) : (
                  <ul className="space-y-2 list-none p-0 m-0">
                    {pretesDashboard
                      .filter(o => !q.trim() || normaliser(o.nom).includes(q) || (!!qNum && String(o.recu_num ?? '').includes(qNum)))
                      .map(o => {
                        const detail = Array.isArray(o.items) && o.items.length > 0 ? o.items.map(i => emoArt(i.label) + ligneArt(i)).join(', ') : (o.note || '—')
                        return (
                          <li key={o.id} className="bg-white rounded-2xl border border-blue-200 shadow-sm p-3.5 flex flex-wrap items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-bold text-[#0F3D2E] truncate">
                                <span className="rounded-full px-2 py-0.5 text-xs font-bold bg-[#FFF9EC] text-[#8B7227] border border-[#C9A24B]/50 mr-1.5" title="Numéro du reçu">N° {numRecu(o)}</span>
                                {o.nom}
                              </p>
                              <p className="text-xs text-neutral-500 mt-0.5">
                                <Icone nom="point" className="w-3 h-3 inline-block align-[-1px]" /> Prête à rendre{o.montant != null && <> · {euro(o.montant)} {o.paye ? <><Icone nom="verifie" className="w-3 h-3 inline-block align-[-2px]" /> payé</> : <><Icone nom="croix" className="w-3 h-3 inline-block align-[-2px]" /> non payé</>}</>}{o.created_at && <> · déposé {dateDepot(o.created_at)}</>}
                              </p>
                              <p className="text-sm text-neutral-700 mt-1">{detail}</p>
                            </div>
                            <div className="flex flex-col sm:flex-row gap-1.5 shrink-0">
                              {/* T124 : SMS « c'est prêt » — le client est prévenu dès que le dépôt attend au comptoir */}
                              <button onClick={() => envoyerSmsPret(o)} title="Ouvre votre app Messages avec le SMS « votre commande est prête » déjà écrit — il ne reste qu'à appuyer sur Envoyer"
                                className="bg-[#0F3D2E] text-white rounded-lg px-3 py-2 text-xs font-bold min-h-[38px]"><Icone nom="message" className="w-3.5 h-3.5 shrink-0" /> SMS c'est prêt</button>
                              <button onClick={async () => { if (await post({ action: 'set_order_status', order_id: o.id, status: 'rendu' })) proposerAnnulerRendu(o.id, o.nom) }}
                                className="bg-green-600 text-white rounded-lg px-3 py-2 text-xs font-bold min-h-[38px]"><Icone nom="verifie" className="w-3.5 h-3.5 shrink-0" /> Marquer rendue</button>
                              <button onClick={() => ficheDepuisListe({ id: o.customer_id, full_name: o.nom })}
                                className="border border-neutral-300 bg-white rounded-lg px-3 py-2 text-xs font-bold min-h-[38px] text-[#0F3D2E]"><Icone nom="utilisateur" className="w-3.5 h-3.5 shrink-0" /> Fiche</button>
                            </div>
                          </li>
                        )
                      })}
                  </ul>
                )
              ) : (
                <>
                  {listeClients}
                  {aucunResultat}
                  {listeAffichee.length === 0 && !q.trim() && (
                    <div className="bg-white rounded-2xl border border-neutral-200/70 shadow-sm p-6 text-center">
                      <Icone nom="verifie" className="w-8 h-8 text-green-600 mx-auto" aria-hidden="true" />
                      <p className="font-bold text-[#0F3D2E] mt-1">Rien en cours — tout est rendu !</p>
                      <p className="text-sm text-neutral-500 mt-1">Cherchez un client en haut, ou ouvrez tout l'annuaire.</p>
                      <button onClick={() => setVue('clients')} className="mt-3 bg-[#0F3D2E] text-white rounded-xl px-4 py-2.5 text-sm font-bold shadow inline-flex items-center gap-1.5"><Icone nom="clients" className="w-4 h-4" /> Voir tous les clients</button>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {/* Recherche par N° de reçu : cadre doré avec la commande trouvée (ou pas) */}
          {(vue === 'tableau' || vue === 'clients' || vue === 'commandes') && resNum && (
            <div className={`mb-3 border-2 rounded-2xl px-3.5 py-3 flex flex-wrap items-center gap-2 ${resNum.found ? 'border-[#C9A24B]/60 bg-[#FFF9EC]' : 'border-neutral-200 bg-white'}`}>
              {resNum.found && resNum.customer ? (
                <>
                  <p className="text-sm font-bold text-[#0F3D2E] min-w-0 inline-flex items-center gap-1.5"><Icone nom="recu" className="w-4 h-4" /> Commande N° {resNum.num} — {resNum.customer.full_name}</p>
                  <button onClick={ouvrirResNum} className="ml-auto bg-[#0F3D2E] text-white rounded-xl px-3 py-2 text-xs font-bold min-h-[38px] shrink-0 inline-flex items-center gap-1.5"><Icone nom="utilisateur" className="w-3.5 h-3.5" /> Ouvrir sa fiche</button>
                </>
              ) : (
                <p className="text-sm text-neutral-600 inline-flex items-center gap-1.5"><Icone nom="recu" className="w-4 h-4" /> Aucune commande avec le N° {resNum.num} — vérifiez le numéro imprimé sur le reçu.</p>
              )}
            </div>
          )}

          {vue === 'clients' && (
            <>
              {/* T203 (zip étape 2) : carte d'annuaire avec compteurs et filtres rapides */}
              <div className="bg-white border border-[#e8e2d5] rounded-2xl shadow-sm p-3 sm:p-4 mb-3">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <h2 className="text-base font-bold text-[#0F3D2E]">Annuaire clients</h2>
                    <p className="text-xs text-neutral-500 mt-0.5">{filtered.length} client{filtered.length > 1 ? 's' : ''} trouvé{filtered.length > 1 ? 's' : ''} · {nbClientsAvecDepot} avec un dépôt en cours</p>
                  </div>
                  <span className="text-xs font-semibold text-[#806326] bg-[#FFF8E8] border border-[#C9A24B]/40 rounded-full px-3 py-1.5">{nbClientsRecompense} récompense{nbClientsRecompense > 1 ? 's' : ''} prête{nbClientsRecompense > 1 ? 's' : ''}</span>
                </div>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer les clients">
                  <button type="button" onClick={() => { setFiltreClients('tous'); setLimiteClients(PAGE_CLIENTS) }} aria-pressed={filtreClients === 'tous'}
                    className={`min-h-[40px] rounded-full px-4 py-2 text-xs font-bold border transition-colors ${filtreClients === 'tous' ? 'bg-[#0F3D2E] text-white border-[#0F3D2E]' : 'bg-white text-[#0F3D2E] border-neutral-200 hover:border-[#C9A24B]'}`}>
                    Tous ({filtered.length})
                  </button>
                  <button type="button" onClick={() => { setFiltreClients('en_cours'); setLimiteClients(PAGE_CLIENTS) }} aria-pressed={filtreClients === 'en_cours'}
                    className={`min-h-[40px] rounded-full px-4 py-2 text-xs font-bold border transition-colors ${filtreClients === 'en_cours' ? 'bg-[#0F3D2E] text-white border-[#0F3D2E]' : 'bg-white text-[#0F3D2E] border-neutral-200 hover:border-[#C9A24B]'}`}>
                    Dépôts en cours ({nbClientsAvecDepot})
                  </button>
                  <button type="button" onClick={() => { setFiltreClients('recompense'); setLimiteClients(PAGE_CLIENTS) }} aria-pressed={filtreClients === 'recompense'}
                    className={`min-h-[40px] rounded-full px-4 py-2 text-xs font-bold border transition-colors ${filtreClients === 'recompense' ? 'bg-[#C9A24B] text-[#173A2D] border-[#C9A24B]' : 'bg-white text-[#806326] border-[#C9A24B]/50 hover:bg-[#FFF8E8]'}`}>
                    Récompense prête ({nbClientsRecompense})
                  </button>
                </div>
                {/* T228 : indicateur du filtre absents — le bouton d'accès est dans Réglages → « Relances clients » */}
                {filtreClients === 'absents' && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-orange-50 border border-orange-200 px-3 py-2">
                    <p className="text-xs font-bold text-orange-700 inline-flex items-center gap-1.5"><Icone nom="horloge" className="w-3.5 h-3.5" /> Filtre actif : clients absents 30 j et plus ({listeAffichee.length})</p>
                    <button type="button" onClick={() => { setFiltreClients('tous'); setLimiteClients(PAGE_CLIENTS) }} className="min-h-[36px] rounded-full border border-orange-300 bg-white px-3 py-1.5 text-xs font-bold text-orange-700">Tout afficher</button>
                  </div>
                )}
              </div>
              {listeClients}
              {aucunResultat}
            </>
          )}

          {vue === 'commandes' && (
            <>
              <p className="text-sm text-neutral-500 mb-3">{(stats?.en_cours ?? []).length} dépôt{(stats?.en_cours ?? []).length > 1 ? 's' : ''} en cours chez vous</p>
              {stats && (stats.en_cours ?? []).length === 0 && (
                <div className="bg-white rounded-2xl border border-neutral-200/70 shadow-sm p-6 text-center">
                  <Icone nom="verifie" className="w-8 h-8 text-green-600 mx-auto" aria-hidden="true" />
                  <p className="font-bold text-[#0F3D2E] mt-1">Aucune commande en cours</p>
                  <p className="text-sm text-neutral-500 mt-1">Tout a été rendu à vos clients.</p>
                </div>
              )}
              <ul className="space-y-2 list-none p-0 m-0">
                {(stats?.en_cours ?? [] as OrdreEnCours[])
                  .filter(o => !q.trim() || normaliser(o.nom).includes(q) || (!!qNum && String(o.recu_num ?? '').includes(qNum)))
                  .map(o => {
                    const st = STATUT[o.status] || STATUT.depose
                    const detail = Array.isArray(o.items) && o.items.length > 0 ? o.items.map(i => emoArt(i.label) + ligneArt(i)).join(', ') : (o.note || '—')
                    return (
                      <li key={o.id} className="bg-white rounded-2xl border border-neutral-200/70 shadow-sm p-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-bold text-[#0F3D2E] truncate">
                            <span className="rounded-full px-2 py-0.5 text-xs font-bold bg-[#FFF9EC] text-[#8B7227] border border-[#C9A24B]/50 mr-1.5" title="Numéro du reçu">N° {numRecu(o)}</span>
                            {o.nom}
                          </p>
                          <p className="text-xs text-neutral-500 mt-0.5">
                            <Icone nom={o.status === 'rendu' ? 'verifie' : 'point'} className="w-3 h-3 inline-block align-[-2px] mr-1" />{st.label}{o.montant != null && <> · {euro(o.montant)} {o.paye ? <><Icone nom="verifie" className="w-3 h-3 inline-block align-[-2px]" /> payé</> : <><Icone nom="croix" className="w-3 h-3 inline-block align-[-2px]" /> non payé</>}</>}{o.created_at && <> · déposé {dateDepot(o.created_at)}</>}
                          </p>
                          <p className="text-sm text-neutral-700 mt-1">{detail}</p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-1.5 shrink-0">
                          {o.status === 'depose' && (
                            <button onClick={async () => { await post({ action: 'set_order_status', order_id: o.id, status: 'pret' }) }}
                              className="bg-blue-600 text-white rounded-lg px-3 py-2 text-xs font-bold min-h-[38px] inline-flex items-center gap-1"><Icone nom="ciseaux" className="w-3.5 h-3.5" /> Marquer prête</button>
                          )}
                          {/* T124 : SMS « c'est prêt » à côté de « Marquer prête » — demande Hikmati */}
                          <button onClick={() => envoyerSmsPret(o)} title="Ouvre votre app Messages avec le SMS « votre commande est prête » déjà écrit — il ne reste qu'à appuyer sur Envoyer"
                            className="bg-[#0F3D2E] text-white rounded-lg px-3 py-2 text-xs font-bold min-h-[38px]"><Icone nom="message" className="w-3.5 h-3.5 shrink-0" /> SMS c'est prêt</button>
                          {o.status === 'pret' && (
                            <button onClick={async () => { if (await post({ action: 'set_order_status', order_id: o.id, status: 'rendu' })) proposerAnnulerRendu(o.id, o.nom) }}
                              className="bg-green-600 text-white rounded-lg px-3 py-2 text-xs font-bold min-h-[38px]"><Icone nom="verifie" className="w-3.5 h-3.5 shrink-0" /> Marquer rendue</button>
                          )}
                          <button onClick={() => ficheDepuisListe({ id: o.customer_id, full_name: o.nom })}
                            className="border border-neutral-300 bg-white rounded-lg px-3 py-2 text-xs font-bold min-h-[38px] text-[#0F3D2E]"><Icone nom="utilisateur" className="w-3.5 h-3.5 shrink-0" /> Fiche</button>
                        </div>
                      </li>
                    )
                  })}
              </ul>
              {(stats?.en_cours ?? []).length > 0 && (stats?.en_cours ?? [] as OrdreEnCours[]).filter(o => !q.trim() || normaliser(o.nom).includes(q) || (!!qNum && String(o.recu_num ?? '').includes(qNum))).length === 0 && (
                <p className="text-sm text-neutral-500">Aucune commande pour cette recherche.</p>
              )}
            </>
          )}

          {vue === 'fidelite' && (
            <>
                <p className="text-sm text-neutral-500 mb-3">5ᵉ commande = −20 %, déduits automatiquement sur la facture. Les clients prêts à remiser arrivent en premier.</p>
              {customers.length === 0 && <p className="text-neutral-500">Aucun client pour le moment.</p>}
              <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3 items-start list-none p-0 m-0">
                {visiblesFideles
                  .map(c => (
                    <li key={c.id} className={`bg-white rounded-2xl shadow-sm border p-3.5 ${c.orders_in_cycle >= 4 ? 'border-[#C9A24B] ring-1 ring-[#C9A24B]/50' : 'border-neutral-200/70'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-full bg-[#0F3D2E] text-white font-bold flex items-center justify-center shrink-0" aria-hidden="true">{(c.full_name || '?').trim().charAt(0).toUpperCase()}</div>
                          <div className="min-w-0">
                            <p className="font-bold text-[#0F3D2E] truncate">{c.full_name}</p>
                            <p className="text-xs text-neutral-500">{telAffiche(c.phone)}</p>
                          </div>
                        </div>
                        {badgeFidelite(c.orders_in_cycle)}
                      </div>
                      <div className="mt-2.5">{barreFidelite(c.orders_in_cycle)}</div>
                      <p className="mt-2">
                        {c.orders_in_cycle >= 4
                          ? <span className="inline-flex items-center gap-1 bg-[#C9A24B]/15 text-amber-700 font-bold text-xs rounded-full px-2.5 py-1"><Icone nom="cadeau" className="w-3.5 h-3.5" /> Prochaine commande à −20 %</span>
                          : <span className="inline-block bg-emerald-100 text-emerald-900 text-xs rounded-full px-2.5 py-1">Encore <b>{5 - c.orders_in_cycle}</b> commande{5 - c.orders_in_cycle > 1 ? 's' : ''}</span>}
                      </p>
                    </li>
                  ))}
              </ul>
              {restantsFideles > 0 && (
                <div className="mt-4 flex flex-col items-center gap-1">
                  <button onClick={() => setLimiteClients(l => l + PAGE_CLIENTS)} className="min-h-[44px] bg-white border border-neutral-300 rounded-full px-6 py-2.5 text-sm font-bold text-[#0F3D2E] hover:border-[#C9A24B] hover:bg-neutral-50 transition-colors shadow-sm inline-flex items-center gap-1.5"><Icone nom="chevron" className="w-4 h-4 shrink-0" /> Afficher plus de cartes ({restantsFideles} restant{restantsFideles > 1 ? 's' : ''})</button>
                  <p className="text-xs text-neutral-400">{visiblesFideles.length} affichées sur {fideles.length}</p>
                </div>
              )}
            </>
          )}

          {vue === 'paiements' && (
            <>
              {stats && (
                <>
                  {sectionTitre('carte', "Vue d'ensemble")}
                  <p className="mb-2 -mt-1 text-xs leading-relaxed text-neutral-500">
                    Les dépôts partiels (avec acompte) et les dépôts non payés sont présentés séparément.
                  </p>
                  {tuilesCaisse}
                </>
              )}
              {sectionTitre('horloge', 'Dépôts à encaisser')}
              {stats && (stats.impayees ?? []).length === 0 && (stats.partielles ?? []).length === 0 && (
                <div className="bg-green-50 border border-green-200 rounded-2xl p-4 text-green-800 text-sm font-semibold inline-flex items-center gap-2"><Icone nom="verifie" className="w-4 h-4 shrink-0" /> Tout est encaissé, rien à réclamer !</div>
              )}
              <ul className="space-y-2 list-none p-0 m-0">
                {[...(stats?.impayees ?? []), ...(stats?.partielles ?? [])]
                  .filter(o => !q.trim() || normaliser(o.nom).includes(q) || (!!qNum && String(o.recu_num ?? '').includes(qNum)))
                  .map(o => {
                    const partiel = (Number(o.montant_paye) || 0) > 0
                    const reste = o.montant != null ? Math.max(0, Number(o.montant) - (Number(o.montant_paye) || 0)) : null
                    return (
                      <li key={o.id} className={`bg-white rounded-2xl border shadow-sm p-3.5 flex flex-wrap items-center justify-between gap-3 ${partiel ? 'border-amber-300' : 'border-rose-200'}`}>
                        <div className="min-w-0">
                          <p className="font-bold text-[#0F3D2E] truncate">
                            <span className="rounded-full px-2 py-0.5 text-xs font-bold bg-[#FFF9EC] text-[#8B7227] border border-[#C9A24B]/50 mr-1.5" title="Numéro du reçu">N° {numRecu(o)}</span>
                            {o.nom}
                          </p>
                          <p className="text-xs text-neutral-500 mt-0.5">
                            <Icone nom={partiel ? 'point' : 'croix'} className={`w-3 h-3 inline-block align-[-2px] ${partiel ? 'text-amber-500' : 'text-rose-500'}`} /> {partiel ? <>Partiel · déjà reçu {euro(Number(o.montant_paye))}</> : 'Non payé'}
                            {o.created_at && <> · dépôt {dateDepot(o.created_at)}</>}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-black text-[#0F3D2E]">{reste != null ? euro(reste) : 'à définir'}</p>
                          <p className="text-[10px] text-neutral-400 uppercase tracking-wide">reste dû</p>
                        </div>
                        <div className="flex flex-col gap-1.5 shrink-0">
                          {o.montant != null && (
                            <button onClick={async () => { await post({ action: 'set_order_paye', order_id: o.id, paye: true }) }}
                              className="bg-green-600 text-white rounded-lg px-3 py-1.5 text-xs font-semibold min-h-[36px] inline-flex items-center gap-1"><Icone nom="verifie" className="w-3.5 h-3.5" /> Tout payé</button>
                          )}
                          <button onClick={() => ficheDepuisListe({ id: o.customer_id, full_name: o.nom })}
                            className="border rounded-lg px-3 py-1.5 text-xs font-semibold min-h-[36px] bg-white text-[#0F3D2E]"><Icone nom="utilisateur" className="w-3.5 h-3.5 shrink-0" /> Fiche</button>
                        </div>
                      </li>
                    )
                  })}
              </ul>
            </>
          )}

          {vue === 'rapports' && stats && (
            <>
              {sectionTitre('graphique', 'Rapport des 7 derniers jours')}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                {tuileStat('colis', 'bg-emerald-100', stats.semaine?.nb ?? 0, 'dépôts cette semaine')}
                {tuileStat('euro', 'bg-green-100', euro(stats.semaine?.encaisse ?? 0), 'encaissés cette semaine')}
                {tuileStat('horloge', 'bg-rose-100', euro((stats.caisse?.impayees_total ?? 0) + (stats.caisse?.partielles_reste ?? 0)), 'en attente d\u2019encaissement')}
                {tuileStat('calendrier', 'bg-sky-100', nbNouveauxSemaine, 'nouveaux clients (7 jours)')}
              </div>
              <div className="bg-white rounded-2xl border border-neutral-200/70 shadow-sm p-4 mt-3">
                <p className="text-sm font-bold text-[#0F3D2E] mb-3">Dépôts par jour</p>
                <div className="flex items-end gap-2 h-32">
                  {ordersParJour.map((n, i) => {
                    const max = Math.max(...ordersParJour, 1)
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center justify-end gap-1 h-full">
                        <span className="text-xs font-bold text-[#0F3D2E]">{n > 0 ? n : ''}</span>
                        <div className="w-full rounded-t-lg" style={{ height: `${Math.max((n / max) * 100, 4)}%`, background: n > 0 ? 'linear-gradient(180deg,#C9A24B,#E4C87F)' : '#E9E4D6' }} />
                        <span className="text-[10px] text-neutral-400 capitalize">{joursParJour[i] ?? ''}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
              <p className="text-xs text-neutral-400 mt-3">Les chiffres se mettent à jour en direct après chaque dépôt, paiement ou récompense.</p>
            </>
          )}

          {vue === 'parametres' && (
            <div className="grid gap-3 md:grid-cols-2">
              <div className="bg-white rounded-2xl border border-neutral-200/70 shadow-sm p-4">
                <div className="flex items-center gap-3">
                  <Image 
  src="/logo.png" 
  alt="Logo" 
  width={56} 
  height={56} 
  className="rounded-full object-cover ring-2 ring-[#C9A24B]/60" 
 />
                  <div className="min-w-0">
                    <p className="font-bold text-[#0F3D2E]">Pressing-Retoucherie</p>
                    <p className="text-sm text-neutral-500 mt-0.5">243 rue de La Croix-Nivert<br />75015 Paris · 06 34 60 94 20 · 09 82 35 82 29</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-neutral-200/70 shadow-sm p-4">
                <p className="font-bold text-[#0F3D2E] inline-flex items-center gap-1.5"><Icone nom="cadeau" className="w-4 h-4" /> Fidélité</p>
                <p className="text-sm text-neutral-600 mt-1">5ᵉ commande = −20 %, déduits automatiquement sur la facture. Le compteur se remplit à chaque dépôt ; à 4/5, la prochaine déposée porte la remise.</p>
              </div>
              {/* T228 : relances déplacées ici (demande Hikmati) — les deux boutons quittent le tableau de bord et l'onglet Clients */}
              <div className="bg-white rounded-2xl border border-orange-200 shadow-sm p-4 md:col-span-2">
                <p className="font-bold text-[#0F3D2E] inline-flex items-center gap-1.5"><Icone nom="horloge" className="w-4 h-4 text-orange-600" /> Relances clients</p>
                <p className="text-sm text-neutral-600 mt-1">La liste des clients pas vus depuis 30 jours ou plus, les plus anciens en premier. Sur chaque fiche, un mot de relance WhatsApp ou SMS est prêt à envoyer.</p>
                {nbAbsentsTotal > 0 ? (
                  <button onClick={() => { setVue('clients'); setFiltreClients('absents'); setLimiteClients(PAGE_CLIENTS) }} className="mt-3 w-full min-h-[44px] bg-orange-600 text-white rounded-xl px-4 py-2.5 text-sm font-bold shadow inline-flex items-center justify-center gap-1.5">
                    Voir les {nbAbsentsTotal} client{nbAbsentsTotal > 1 ? 's' : ''} à relancer <Icone nom="chevron" className="w-4 h-4" />
                  </button>
                ) : (
                  <p className="text-xs text-neutral-400 mt-2">Aucun client absent depuis 30 jours ou plus — tout va bien 👍</p>
                )}
              </div>
              <div className="bg-white rounded-2xl border border-neutral-200/70 shadow-sm p-4">
                <p className="font-bold text-[#0F3D2E] inline-flex items-center gap-1.5"><Icone nom="globe" className="w-4 h-4" /> Site internet</p>
                <a href="https://www.pressing-retoucherie.com" target="_blank" rel="noreferrer" className="text-sm text-[#0F3D2E] underline decoration-[#C9A24B]/60 underline-offset-2 mt-1 inline-block">www.pressing-retoucherie.com</a>
                <p className="text-xs text-neutral-400 mt-1">Le formulaire « Créer ma carte » du site ajoute directement les nouveaux clients ici.</p>
              </div>
              <div className="bg-white rounded-2xl border border-neutral-200/70 shadow-sm p-4">
                <p className="font-bold text-[#0F3D2E] inline-flex items-center gap-1.5"><Icone nom="cadenas" className="w-4 h-4" /> Sécurité</p>
                <p className="text-sm text-neutral-600 mt-1">Seuls vous, avec le mot de passe, pouvez voir les clients et les dépôts. La base de données est verrouillée.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={deconnexion} className="bg-[#0F3D2E] text-white rounded-xl px-4 py-2.5 text-sm font-bold shadow inline-flex items-center gap-1.5"><Icone nom="sortie" className="w-4 h-4" /> Déconnexion</button>
                  <button onClick={() => { setMdpOpen(!mdpOpen); setMdpMsg('') }} className="bg-[#C9A24B] text-[#0F3D2E] rounded-xl px-4 py-2.5 text-sm font-bold shadow inline-flex items-center gap-1.5"><Icone nom="cle" className="w-4 h-4" /> Changer le mot de passe</button>
                </div>
                {mdpOpen && (
                  <div className="mt-3 space-y-2">
                    <input type="password" value={mdp1} onChange={e => setMdp1(e.target.value)} placeholder="Nouveau mot de passe (8 caractères min.)" autoComplete="new-password" className="w-full border border-neutral-300 rounded-lg px-3 py-2.5 text-sm text-center" />
                    <input type="password" value={mdp2} onChange={e => setMdp2(e.target.value)} placeholder="Répétez le nouveau mot de passe" autoComplete="new-password" className="w-full border border-neutral-300 rounded-lg px-3 py-2.5 text-sm text-center" />
                    <button onClick={changerMotDePasse} disabled={mdpBusy} className="w-full bg-[#0F3D2E] text-white rounded-xl px-4 py-2.5 text-sm font-bold shadow min-h-[44px] disabled:opacity-50">{mdpBusy ? 'Enregistrement…' : 'Enregistrer le nouveau mot de passe'}</button>
                  </div>
                )}
                {mdpMsg && <p className="text-sm mt-2 font-semibold text-[#0F3D2E]">{mdpMsg}</p>}
              </div>
              <div className="bg-white rounded-2xl border border-neutral-200/70 shadow-sm p-4 md:col-span-2">
                <p className="font-bold text-[#0F3D2E] inline-flex items-center gap-1.5"><Icone nom="telecharger" className="w-4 h-4" /> Sauvegarde de vos données</p>
                <p className="text-sm text-neutral-600 mt-1">Téléchargez un fichier Excel avec tous vos clients, dépôts et récompenses. Gardez-le sur votre ordinateur ou envoyez-le-vous par email, et refaites une sauvegarde régulièrement.</p>
                <button onClick={telechargerSauvegarde} disabled={saveBusy} className="mt-3 bg-[#0F3D2E] text-white rounded-xl px-4 py-2.5 text-sm font-bold shadow min-h-[44px] disabled:opacity-50 inline-flex items-center gap-1.5">
                  {saveBusy ? 'Préparation…' : <><Icone nom="telecharger" className="w-4 h-4" /> Télécharger la sauvegarde (Excel)</>}
                </button>
                {saveMsg && <p className="text-sm mt-2 font-semibold text-[#0F3D2E]">{saveMsg}</p>}
              </div>
            </div>
          )}

          {vue === 'aide' && (
            <div className="bg-white rounded-2xl shadow-sm border border-neutral-200/70 p-5 space-y-4 text-sm max-w-2xl">
              <p className="font-bold text-[#0F3D2E] text-base inline-flex items-center gap-1.5"><Icone nom="casque" className="w-4 h-4" /> Aide rapide</p>
              <div><p className="font-semibold inline-flex items-center gap-1.5"><Icone nom="camera" className="w-4 h-4" /> Scanner une carte fidélité</p>
                <p className="text-neutral-600 mt-0.5">Touchez le bouton caméra à côté de la recherche, montrez le QR de la carte du client : sa fiche s'ouvre toute seule.</p></div>
              <div><p className="font-semibold inline-flex items-center gap-1.5"><Icone nom="colis" className="w-4 h-4" /> Déposer des articles</p>
                <p className="text-neutral-600 mt-0.5">Ouvrez la fiche du client → « Déposer des articles » → choisissez les services, le prix, payé ou non → Enregistrer. Le reçu s'imprime depuis « Historique ».</p></div>
              <div><p className="font-semibold inline-flex items-center gap-1.5"><Icone nom="ciseaux" className="w-4 h-4" /> Faire avancer une commande</p>
                <p className="text-neutral-600 mt-0.5">Dans l'historique du client ou l'onglet Commandes : « Marquer prête » puis « Marquer rendue ». Des messages SMS et WhatsApp prêts à envoyer sont proposés à chaque étape.</p></div>
              <div><p className="font-semibold inline-flex items-center gap-1.5"><Icone nom="euro" className="w-4 h-4" /> Suivre les paiements</p>
                <p className="text-neutral-600 mt-0.5">L'onglet Paiements liste tout ce qui reste à encaisser. « Tout payé » clôture le dépôt ; « Fiche » ouvre la fiche du client.</p></div>
              <div><p className="font-semibold inline-flex items-center gap-1.5"><Icone nom="crayon" className="w-4 h-4" /> Modifier un client</p>
                <p className="text-neutral-600 mt-0.5">Le petit crayon sur la fiche ouvre la modification du nom et du téléphone (faute de frappe, changement de numéro). Ses dépôts, paiements et fidélité restent attachés.</p></div>
              <div><p className="font-semibold inline-flex items-center gap-1.5"><Icone nom="corbeille" className="w-4 h-4" /> Supprimer un client</p>
                <p className="text-neutral-600 mt-0.5">La petite corbeille sur la fiche efface le client et tous ses dépôts (demande RGPD). Confirmation demandée, irréversible.</p></div>
              <div><p className="font-semibold inline-flex items-center gap-1.5"><Icone nom="cadeau" className="w-4 h-4" /> Fidélité</p>
                <p className="text-neutral-600 mt-0.5">5ᵉ commande = −20 % : déduits automatiquement du montant saisi, affichés sur le reçu et la carte du client. Rien à cliquer.</p></div>
              <div><p className="font-semibold inline-flex items-center gap-1.5"><Icone nom="horloge" className="w-4 h-4" /> Relancer les clients</p>
                <p className="text-neutral-600 mt-0.5">Onglet Paramètres → « Relances clients » : la liste des clients pas vus depuis un mois, les plus anciens en premier. Un mot de relance WhatsApp ou SMS est prêt à envoyer sur chaque fiche.</p></div>
              <div><p className="font-semibold inline-flex items-center gap-1.5"><Icone nom="telecharger" className="w-4 h-4" /> Sauvegarder vos données</p>
                <p className="text-neutral-600 mt-0.5">Onglet Paramètres → « Télécharger la sauvegarde (Excel) » : un fichier avec tous les clients, dépôts et récompenses arrive sur votre ordinateur. Refaites-le régulièrement.</p></div>
              <p className="text-xs text-neutral-400 border-t border-neutral-200 pt-3">Astuce : sur ordinateur, utilisez le menu à gauche pour changer de section. Sur téléphone, les pastilles sous la recherche.</p>
            </div>
          )}
        </div>
      </div>

      {/* Lecteur de cartes fidélité : la caméra lit le QR du client et ouvre sa fiche */}
      {scanOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" onClick={() => setScanOpen(false)}>
          <div className="bg-white rounded-2xl p-4 w-full max-w-sm shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <p className="font-bold text-[#0F3D2E] mb-2 inline-flex items-center gap-1.5"><Icone nom="camera" className="w-4 h-4" /> Scanner la carte fidélité</p>
            <div className="rounded-xl overflow-hidden bg-neutral-900 relative" style={{ aspectRatio: '3/4' }}>
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
              {/* Ligne dorée : zone de lecture du QR */}
              <div aria-hidden="true" className="absolute inset-x-10 top-1/2 h-0.5 bg-[#C9A24B] animate-pulse" />
            </div>
            <p className="text-xs text-neutral-500 mt-2 text-center">Montrez le QR code de la carte du client</p>
            {scanMsg && <p className="text-sm text-red-600 mt-2 text-center font-semibold">{scanMsg}</p>}
            <button onClick={() => setScanOpen(false)} className="w-full mt-3 border rounded-lg px-3 py-2.5 text-sm bg-white min-h-[44px]">Fermer</button>
          </div>
        </div>
      )}
    </main>
  )
}
