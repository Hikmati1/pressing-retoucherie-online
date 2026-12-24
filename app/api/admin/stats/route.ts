import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { checkAdmin, reponseSessionRefusee } from '../../../../lib/admin'

export const dynamic = 'force-dynamic'

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || ''

// Instant UTC correspondant à minuit à Paris (converge en 2 passes, gère l'heure d'été)
// dec = nombre de jours en arrière (0 = aujourd'hui, 6 = il y a 6 jours)
function debutJourParisISO(dec: number = 0): string {
  const d = new Date(Date.now() - dec * 86400000)
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
  let t = new Date(`${ymd}T00:00:00Z`)
  for (let i = 0; i < 2; i++) {
    const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: 'numeric', hour12: false }).format(t))
    t = new Date(t.getTime() - h * 3600_000)
  }
  return t.toISOString()
}

export async function GET(req: Request) {
  if (!(await checkAdmin(req))) return reponseSessionRefusee()
  const db = createClient(SB_URL, SB_KEY, { auth: { persistSession: false } })
  const debut = debutJourParisISO()
  const debut6j = debutJourParisISO(6)
  // T203 : fenêtre de 14 jours (semaine courante + semaine précédente) pour la comparaison
  // et le détail des dépôts par jour du graphique
  const debut13j = debutJourParisISO(13)
  const [c, o, r, payeJour, payeJourLegacy, payees, partielles, impayees, clients, enCoursO, recents, payeSem, payeSemLegacy, tousO, payeSemPrec, payeSemPrecLegacy] = await Promise.all([
    db.from('customers').select('*', { count: 'exact', head: true }),
    db.from('orders').select('*', { count: 'exact', head: true }),
    db.from('rewards').select('*', { count: 'exact', head: true }),
    db.from('orders').select('montant').eq('paye', true).gte('paye_at', debut),
    db.from('orders').select('montant').eq('paye', true).is('paye_at', null).gte('created_at', debut),
    db.from('orders').select('montant').eq('paye', true),
    // t104 : le détail (id + client + date) sert à l'onglet Paiements du tableau de bord
    db.from('orders').select('id, customer_id, montant, montant_paye, created_at').eq('paye', false).gt('montant_paye', 0),
    db.from('orders').select('id, customer_id, montant, montant_paye, created_at').eq('paye', false).or('montant_paye.is.null,montant_paye.eq.0'),
    db.from('customers').select('id, full_name'),
    // t105 : dépôts pas encore rendus (déposés ou prêts) — onglet Commandes
    db.from('orders').select('id, customer_id, items, note, status, montant, paye, montant_paye, created_at').in('status', ['depose', 'pret']).order('created_at', { ascending: false }),
    // t105 : dépôts des 14 derniers jours — sparkline, rapport, comparaison et détail par jour (T203)
    db.from('orders').select('id, customer_id, montant, created_at').gte('created_at', debut13j),
    db.from('orders').select('montant').eq('paye', true).gte('paye_at', debut6j),
    db.from('orders').select('montant').eq('paye', true).is('paye_at', null).gte('created_at', debut6j),
    // T256 : N° de reçu PERMANENT de chaque dépôt — lu dans la colonne stockée
    // (repli sur l'ancien rang calculé si le SQL t256 n'est pas encore exécuté)
    db.from('orders').select('id, recu_num').not('recu_num', 'is', null),
    // T203 : encaissements de la semaine précédente (évolution affichée au tableau de bord)
    db.from('orders').select('montant').eq('paye', true).gte('paye_at', debut13j).lt('paye_at', debut6j),
    db.from('orders').select('montant').eq('paye', true).is('paye_at', null).gte('created_at', debut13j).lt('created_at', debut6j),
  ])
  const somme = (rows: { montant: unknown }[] | null) =>
    (rows ?? []).reduce((s, x) => s + (Number(x.montant) || 0), 0)
  const encaisse = somme(payeJour.data) + somme(payeJourLegacy.data)
  // Dépôts partiellement payés : déjà reçu / reste à encaisser
  const recuPartiel = (partielles.data ?? []).reduce((s, x) => s + (Number(x.montant_paye) || 0), 0)
  const restePartiel = (partielles.data ?? []).reduce((s, x) => s + Math.max(0, (Number(x.montant) || 0) - (Number(x.montant_paye) || 0)), 0)
  const arrondi = (n: number) => Math.round(n * 100) / 100
  // t104 : listes détaillées avec le nom du client, pour l'onglet Paiements
  const noms = new Map<string, string>((clients.data ?? []).map((x: { id: string; full_name: string }) => [x.id, x.full_name]))
  const detailPaiement = (rows: { id: string; customer_id: string; montant: unknown; montant_paye: unknown; created_at: string }[] | null) =>
    (rows ?? []).map(o => ({ id: o.id, customer_id: o.customer_id, nom: noms.get(o.customer_id) ?? 'Client', montant: o.montant, montant_paye: o.montant_paye, created_at: o.created_at, recu_num: rangRecu.get(o.id) ?? null }))
  // t105 : dépôts par jour sur 7 jours (sparkline + graphique du rapport), dates en heure de Paris
  const cleJour = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date(iso))
  const cles7 = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(Date.now() - (6 - i) * 86400000)))
  const jours7 = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat('fr-FR', { weekday: 'short', timeZone: 'Europe/Paris' }).format(new Date(Date.now() - (6 - i) * 86400000)))
  const ordersParJour = cles7.map(k => (recents.data ?? []).filter(x => cleJour(x.created_at) === k).length)
  // T256 : N° de reçu STOCKÉ (permanent) pour l'onglet Commandes et les SMS —
  // il ne change plus après une suppression ; repli : ancien rang chronologique
  // tous clients confondus si la colonne n'existe pas encore (SQL t256 à exécuter)
  let rangRecu: Map<string, number>
  if (tousO.error && /recu_num/i.test(tousO.error.message)) {
    const { data: anciens } = await db.from('orders').select('id, created_at').order('created_at').order('id')
    rangRecu = new Map<string, number>((anciens ?? []).map((x, i) => [x.id, i + 1]))
  } else {
    if (tousO.error) return NextResponse.json({ error: tousO.error.message }, { status: 500 })
    rangRecu = new Map<string, number>((tousO.data ?? []).map((x: { id: string; recu_num: number }) => [x.id, x.recu_num]))
  }
  // T203 : semaine précédente (nb de dépôts + encaissé) et détail des dépôts récents (graphique cliquable)
  const dansSemainePrecedente = (iso: string) => {
    const t = new Date(iso).getTime()
    return t >= new Date(debut13j).getTime() && t < new Date(debut6j).getTime()
  }
  const semainePrecNb = (recents.data ?? []).filter(x => dansSemainePrecedente(x.created_at)).length
  const depositsRecents = (recents.data ?? []).map(x => ({ id: x.id, nom: noms.get(x.customer_id) ?? 'Client', montant: x.montant, created_at: x.created_at, recu_num: rangRecu.get(x.id) ?? null }))
  return NextResponse.json({
    stats: {
      total: c.count ?? 0, orders: o.count ?? 0, rewards: r.count ?? 0,
      impayees: detailPaiement(impayees.data),
      partielles: detailPaiement(partielles.data),
      caisse: {
        encaisse: arrondi(encaisse),
        payees_nb: (payees.data ?? []).length,
        payees_total: arrondi(somme(payees.data)),
        partielles_nb: (partielles.data ?? []).length,
        partielles_recu: arrondi(recuPartiel),
        partielles_reste: arrondi(restePartiel),
        impayees_nb: (impayees.data ?? []).length,
        impayees_total: arrondi(somme(impayees.data)),
      },
      // t105 : dépôts en cours (déposés ou prêts, jamais rendus) avec le nom du client
      en_cours: (enCoursO.data ?? []).map(o => ({
        id: o.id, customer_id: o.customer_id, nom: noms.get(o.customer_id) ?? 'Client',
        items: o.items ?? null, note: o.note, status: o.status,
        montant: o.montant, paye: o.paye, montant_paye: o.montant_paye, created_at: o.created_at,
        recu_num: rangRecu.get(o.id) ?? null,
      })),
      // t105 : sparkline des 7 derniers jours + totaux de la semaine (rapports)
      orders_par_jour: ordersParJour,
      jours_par_jour: jours7,
      // T203 : semaine.nb compte explicitement la semaine courante (la fenêtre recents couvre désormais 14 jours)
      semaine: { nb: (recents.data ?? []).filter(x => new Date(x.created_at).getTime() >= new Date(debut6j).getTime()).length, encaisse: arrondi(somme(payeSem.data) + somme(payeSemLegacy.data)) },
      // T203 : comparaison avec la semaine précédente + détail des dépôts des 14 derniers jours
      semaine_prec: { nb: semainePrecNb, encaisse: arrondi(somme(payeSemPrec.data) + somme(payeSemPrecLegacy.data)) },
      deposits_recents: depositsRecents,
    },
  })
}
