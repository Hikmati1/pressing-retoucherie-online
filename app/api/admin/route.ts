import { NextResponse } from 'next/server'
import { supabaseAdmin, checkAdmin, reponseSessionRefusee, verifierOrigine } from '../../../lib/admin'

export const dynamic = 'force-dynamic'

type ItemLigne = { label: string; qty: number }

// T176 : anti-doublon sur le N° d'ordre. Si deux clics partent en même temps, les deux
// demandes visaient le même numéro -> la base refusait la 2e (« duplicate key …
// orders_customer_id_order_number_key »). Désormais on recalcule le numéro et on
// réessaie jusqu'à 3 fois.
// T176b : numéro suivant = MAX(order_number)+1 (et non count+1) — les dépôts supprimés
// laissent des trous dans la numérotation, et count+1 retombait à chaque essai sur un
// numéro déjà pris (conflit permanent). Le max continue après les trous.
// T256 : chaque dépôt reçoit AUSSI son N° de reçu PERMANENT (colonne orders.recu_num).
// Il ne dépend plus de la position dans la liste : une fois attribué, il ne change
// jamais — supprimer un dépôt ne décale plus les reçus suivants, et un numéro libéré
// n'est jamais réutilisé (compteur monotone dans settings). Retour : null = succès
// propre ; { message: '', recuSqlManquant } = succès en mode dégradé (colonne absente,
// SQL t256 non exécuté) ; { message } = échec.
async function recuSuivant(
  sb: ReturnType<typeof supabaseAdmin>
): Promise<{ numero: number | null; manquant: boolean }> {
  const { data: maxRow, error: errMax } = await sb
    .from('orders')
    .select('recu_num')
    .not('recu_num', 'is', null)
    .order('recu_num', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (errMax && /recu_num/i.test(errMax.message)) return { numero: null, manquant: true }
  const maxRecu = Number((maxRow as { recu_num?: number } | null)?.recu_num) || 0
  const { data: cfg } = await sb.from('settings').select('value').eq('key', 'recu_num_dernier').maybeSingle()
  const compteur = cfg?.value != null ? Number(cfg.value) || 0 : 0
  // Le compteur empêche la réutilisation si le dépôt au max est supprimé ; le MAX
  // couvre le cas où le compteur n'aurait pas pu être mis à jour.
  return { numero: Math.max(compteur, maxRecu) + 1, manquant: false }
}

async function insererCommandeSansDoublon(
  sb: ReturnType<typeof supabaseAdmin>,
  customer_id: string,
  extra: Record<string, unknown>
): Promise<{ message: string; recuSqlManquant?: boolean } | null> {
  let sansRecu = false
  for (let essai = 0; essai < 3; essai++) {
    const { data: derniere } = await sb
      .from('orders')
      .select('order_number')
      .eq('customer_id', customer_id)
      .order('order_number', { ascending: false })
      .limit(1)
    const suivant = ((derniere?.[0]?.order_number as number | undefined) ?? 0) + 1
    let recu: number | null = null
    if (!sansRecu) {
      const r = await recuSuivant(sb)
      if (r.manquant) sansRecu = true
      else recu = r.numero
    }
    const { error } = await sb
      .from('orders')
      .insert({ customer_id, order_number: suivant, ...(recu != null ? { recu_num: recu } : {}), ...extra })
    if (!error) {
      if (recu != null)
        // best-effort : même si cette écriture échouait, le MAX(recu_num) du calcul
        // suivant éviterait une réutilisation tant que le dépôt existe
        await sb.from('settings')
          .upsert({ key: 'recu_num_dernier', value: String(recu) }, { onConflict: 'key' })
      return sansRecu ? { message: '', recuSqlManquant: true } : null
    }
    const doublon = (error as { code?: string }).code === '23505' || /duplicate key/i.test(error.message || '')
    if (doublon) continue
    // Colonne recu_num absente (SQL t256 non exécuté) : on enregistre sans numéro
    if (!sansRecu && /recu_num/i.test(error.message || '')) { sansRecu = true; continue }
    return { message: error.message }
  }
  return { message: 'Impossible d’enregistrer — réessayez dans une minute (la liste est peut-être déjà à jour)' }
}

// T249/T251 : remise −20 % AUTOMATIQUE sur la 5ᵉ commande, sans jamais doubler.
// Porte atomique : la récompense n'est créée que si CETTE requête réussit la
// transition orders_in_cycle 4 → 0 (ou 5 → 0 pour les cartes pleines restées en
// attente) en base (UPDATE … WHERE orders_in_cycle IN (4, 5)).
// Deux demandes simultanées (automatisme + bouton manuel, deux appareils…) :
// une seule passe la porte, l'autre voit 0 ligne modifiée et s'abstient.
async function accorderRemiseUneSeuleFois(
  sb: ReturnType<typeof supabaseAdmin>,
  customer_id: string,
  recompensesActuelles: number
): Promise<{ accordee: boolean; erreur?: string }> {
  const { data: passe, error: errPorte } = await sb
    .from('customers')
    .update({ orders_in_cycle: 0, rewards_redeemed: (recompensesActuelles ?? 0) + 1 })
    .eq('id', customer_id)
    .in('orders_in_cycle', [4, 5])
    .select('id')
  if (errPorte) return { accordee: false, erreur: errPorte.message }
  if (!passe || passe.length === 0) return { accordee: false } // déjà accordée ailleurs
  const { error: errRemise } = await sb.from('rewards')
    .insert({ customer_id, discount_percent: 20, redeemed_at: new Date().toISOString() })
  if (errRemise) {
    // Porte passée mais écriture ratée : on remet le compteur à 5 (si personne n'a
    // déjà démarré un nouveau cycle) pour que le bouton « Offrir » reste disponible.
    await sb.from('customers').update({ orders_in_cycle: 5 }).eq('id', customer_id).eq('orders_in_cycle', 0)
    return { accordee: false, erreur: errRemise.message }
  }
  return { accordee: true }
}

export async function GET(req: Request) {
  if (!(await checkAdmin(req))) return reponseSessionRefusee()
  const url = new URL(req.url)
  const ordersFor = url.searchParams.get('orders_for')
  const findNum = url.searchParams.get('find_num')
  const sb = supabaseAdmin()

  // Recherche d'une commande par son N° de reçu
  // T256 : le numéro STOCKÉ fait foi (permanent) ; si la colonne n'existe pas
  // encore (SQL t256 non exécuté), repli sur l'ancien rang chronologique calculé
  if (findNum) {
    const n = Number(findNum)
    if (!Number.isInteger(n) || n < 1) return NextResponse.json({ error: 'Numéro invalide' }, { status: 400 })
    const { data: o, error: errRecu } = await sb
      .from('orders')
      .select('id, customer_id, status, created_at, recu_num')
      .eq('recu_num', n)
      .maybeSingle()
    if (!errRecu) {
      if (!o) return NextResponse.json({ found: false })
      const { data: c } = await sb.from('customers').select('id, full_name').eq('id', o.customer_id).maybeSingle()
      return NextResponse.json({ found: true, customer: c ?? null, order: { id: o.id, recu_num: (o as { recu_num?: number }).recu_num ?? n, status: o.status, created_at: o.created_at } })
    }
    const { data: tous } = await sb.from('orders').select('id, customer_id, status, created_at').order('created_at').order('id')
    const o2 = (tous ?? [])[n - 1]
    if (!o2) return NextResponse.json({ found: false })
    const { data: c2 } = await sb.from('customers').select('id, full_name').eq('id', o2.customer_id).maybeSingle()
    return NextResponse.json({ found: true, customer: c2 ?? null, order: { id: o2.id, recu_num: n, status: o2.status, created_at: o2.created_at } })
  }

  // Historique des dépôts d'un client
  if (ordersFor) {
    // T250 : le reçu affiche le détail de la remise fidélité (sous-total, −20 %, total).
    // T256 : le N° de reçu vient de la colonne STOCKÉE (permanent). Repli en cascade
    // si le SQL t256 / t250 n'est pas encore exécuté, avec l'ancien rang calculé
    // en dernier recours (comportement d'avant) et le drapeau recu_num_sql_manquant.
    const base = 'id, order_number, items, status, note, montant, paye, montant_paye, created_at'
    const ordre = { ascending: false as const }
    const rAvec = await sb
      .from('orders')
      .select(base + ', montant_avant, remise_pourcent, recu_num')
      .eq('customer_id', ordersFor)
      .order('created_at', ordre)
      .limit(15)
    let data: any[] | null = rAvec.data
    let error: { message: string } | null = rAvec.error
    let recuSqlManquant = false
    if (error && /recu_num/i.test(error.message)) {
      recuSqlManquant = true
      const r2 = await sb
        .from('orders')
        .select(base + ', montant_avant, remise_pourcent')
        .eq('customer_id', ordersFor)
        .order('created_at', ordre)
        .limit(15)
      data = r2.data
      error = r2.error
    }
    if (error && /column/i.test(error.message)) {
      const r3 = await sb.from('orders').select(base).eq('customer_id', ordersFor).order('created_at', ordre).limit(15)
      data = r3.data
      error = r3.error
    }
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (recuSqlManquant) {
      // Numéro de reçu GLOBAL calculé (rang chronologique du dépôt, tous clients
      // confondus) — l'ancien comportement, en attendant l'exécution du SQL t256
      const { data: tous } = await sb.from('orders').select('id, created_at').order('created_at').order('id')
      const rang = new Map<string, number>()
      ;(tous ?? []).forEach((o, i) => rang.set(o.id, i + 1))
      return NextResponse.json({ orders: (data ?? []).map(o => ({ ...o, recu_num: rang.get(o.id) ?? null })), recu_num_sql_manquant: true })
    }
    return NextResponse.json({ orders: data ?? [] })
  }

  // t105 : created_at sert aux tuiles « nouveaux clients » et à la sparkline du tableau de bord
  // T171 : les deux lectures (clients + dépôts) sont indépendantes → en parallèle
  const [{ data, error }, { data: depots }] = await Promise.all([
    sb
      .from('customers')
      .select('id, full_name, phone, email, orders_in_cycle, rewards_redeemed, created_at')
      .order('full_name'),
    sb
      .from('orders')
      .select('customer_id, created_at, status')
      .order('created_at', { ascending: false }),
  ])
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const dernier = new Map<string, string>()
  const enCoursSet = new Set<string>()
  for (const o of depots ?? []) {
    if (!dernier.has(o.customer_id)) dernier.set(o.customer_id, o.created_at)
    // Dépôt pas encore rendu → le client a encore quelque chose chez nous
    if (o.status === 'depose' || o.status === 'pret') enCoursSet.add(o.customer_id)
  }
  return NextResponse.json({ customers: (data ?? []).map(c => ({ ...c, derniere_commande: dernier.get(c.id) ?? null, en_cours: enCoursSet.has(c.id) })) })
}

export async function POST(req: Request) {
  if (!verifierOrigine(req)) return NextResponse.json({ error: 'Origine non autorisée' }, { status: 403 })
  if (!(await checkAdmin(req))) return reponseSessionRefusee()
  const body = await req.json()
  const { action, customer_id } = body
  const sb = supabaseAdmin()

  // Changer le statut d'un dépôt : pret / rendu (ne concerne pas la fiche client)
  if (action === 'set_order_status') {
    const { order_id, status } = body
    if (!order_id || !['pret', 'rendu'].includes(status))
      return NextResponse.json({ error: 'Paramètres invalides' }, { status: 400 })
    const { error } = await sb.from('orders').update({ status }).eq('id', order_id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  // Paiement d'un dépôt : total (paye:true), partiel (montant_paye:X) ou remise à zéro (montant_paye:0)
  if (action === 'set_order_paye') {
    const { order_id, paye, montant_paye, montant } = body
    if (!order_id) return NextResponse.json({ error: 'Paramètres invalides' }, { status: 400 })
    const upd: Record<string, unknown> = {}
    // Lire d'abord le dépôt : le montant payé doit correspondre au total effectif,
    // y compris si le total est modifié dans la même requête.
    const { data: cur, error: errCur } = await sb.from('orders')
      .select('montant').eq('id', order_id).maybeSingle()
    if (errCur) return NextResponse.json({ error: errCur.message }, { status: 500 })
    if (!cur) return NextResponse.json({ error: 'Dépôt introuvable' }, { status: 404 })

    let total = cur.montant != null ? Number(cur.montant) : null
    const mNum = Number(montant)
    if (montant != null) {
      if (!Number.isFinite(mNum) || mNum <= 0 || mNum > 9999)
        return NextResponse.json({ error: 'Le montant total doit être compris entre 0,01 € et 9 999 €.' }, { status: 400 })
      total = Math.round(mNum * 100) / 100
      upd.montant = total
    }
    if (paye === true) {
      if (total == null || total <= 0)
        return NextResponse.json({ error: 'Saisissez d’abord le montant total du dépôt.' }, { status: 400 })
      upd.paye = true
      upd.paye_at = new Date().toISOString()
      upd.montant_paye = total
    } else {
      const x = Number(montant_paye)
      if (!Number.isFinite(x) || x < 0 || x > 9999)
        return NextResponse.json({ error: 'Montant encaissé invalide.' }, { status: 400 })
      const mp = Math.round(x * 100) / 100
      if (total != null && mp >= total) {
        upd.paye = true
        upd.paye_at = new Date().toISOString()
        upd.montant_paye = total
      } else {
        upd.paye = false
        upd.paye_at = null
        upd.montant_paye = total != null ? Math.min(mp, total) : mp
      }
    }
    const { error } = await sb.from('orders').update(upd).eq('id', order_id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  // Modifier un dépôt existant : articles, note, montant total, paiement
  if (action === 'edit_order') {
    const { order_id, items, note, montant, paye } = body
    if (!order_id) return NextResponse.json({ error: 'Paramètres invalides' }, { status: 400 })
    const itemsClean: ItemLigne[] = Array.isArray(items)
      ? items.filter((i: ItemLigne) => i?.label && Number(i?.qty) > 0)
          .map((i: ItemLigne) => ({ label: String(i.label), qty: Math.min(50, Math.round(Number(i.qty))) }))
      : []
    const noteClean = note ? String(note).slice(0, 300) : null
    if (itemsClean.length === 0 && !noteClean)
      return NextResponse.json({ error: 'Ajoutez au moins un article ou une note' }, { status: 400 })
    const mNum = Number(montant)
    if (montant != null && (!Number.isFinite(mNum) || mNum <= 0 || mNum > 9999))
      return NextResponse.json({ error: 'Le montant total doit être compris entre 0,01 € et 9 999 €.' }, { status: 400 })
    const newM = montant != null ? Math.round(mNum * 100) / 100 : null
    // Cohérence du paiement quand le total change
    const { data: cur, error: errCur } = await sb.from('orders')
      .select('montant, paye, montant_paye').eq('id', order_id).maybeSingle()
    if (errCur) return NextResponse.json({ error: errCur.message }, { status: 500 })
    if (!cur) return NextResponse.json({ error: 'Dépôt introuvable' }, { status: 404 })
    const mp = Number(cur.montant_paye) || 0
    if (newM == null && (cur.paye || mp > 0))
      return NextResponse.json({ error: 'Impossible d’effacer le prix d’un dépôt déjà réglé ou partiellement encaissé.' }, { status: 400 })
    const upd: Record<string, unknown> = { items: itemsClean, note: noteClean, montant: newM }
    if (paye === true) {
      upd.paye = true
      upd.paye_at = new Date().toISOString()
      upd.montant_paye = newM ?? (cur?.montant != null ? Number(cur.montant) : Math.max(mp, 0))
    } else if (paye === false) {
      upd.paye = false
      upd.paye_at = null
      upd.montant_paye = 0
    } else if (cur?.paye && newM != null) {
      // Si le prix augmente, ne pas inventer un encaissement supplémentaire :
      // l'ancien total (ou montant_paye pour les nouveaux enregistrements) fait foi.
      const ancienTotal = cur?.montant != null ? Number(cur.montant) : 0
      const dejaRecu = mp > 0 ? mp : ancienTotal
      if (dejaRecu >= newM) {
        upd.paye = true
        upd.paye_at = new Date().toISOString()
        upd.montant_paye = newM
      } else {
        upd.paye = false
        upd.paye_at = null
        upd.montant_paye = dejaRecu
      }
    } else if (newM != null && mp >= newM) {
      // Le total a baissé sous ce qui est déjà reçu → payée
      upd.paye = true
      upd.paye_at = new Date().toISOString()
      upd.montant_paye = newM
    }
    const { error } = await sb.from('orders').update(upd).eq('id', order_id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  // Supprimer un dépôt entier (erreur de saisie, doublon) ; la fidélité suit : -1 (jamais sous 0)
  // T256 : supprimer un dépôt ne libère PAS son N° de reçu — les numéros attribués
  // ne sont jamais réutilisés (compteur monotone), aucun reçu imprimé ne devient faux.
  if (action === 'delete_order') {
    const { order_id } = body
    if (!order_id) return NextResponse.json({ error: 'Paramètres invalides' }, { status: 400 })
    const { data: cible, error: errCible } = await sb.from('orders')
      .select('id, customer_id').eq('id', order_id).maybeSingle()
    if (errCible) return NextResponse.json({ error: errCible.message }, { status: 500 })
    if (!cible) return NextResponse.json({ error: 'Dépôt introuvable' }, { status: 404 })
    // Un ancien dépôt supprimé ne doit pas retirer un point du cycle actuel.
    const { data: dernier, error: errDernier } = await sb.from('orders')
      .select('id').eq('customer_id', cible.customer_id)
      .order('created_at', { ascending: false }).order('id', { ascending: false }).limit(1).maybeSingle()
    if (errDernier) return NextResponse.json({ error: errDernier.message }, { status: 500 })
    const estDernier = dernier?.id === cible.id
    const { error } = await sb.from('orders').delete().eq('id', order_id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    if (estDernier) {
      const { data: cur, error: errClient } = await sb.from('customers')
        .select('orders_in_cycle').eq('id', cible.customer_id).maybeSingle()
      if (errClient) return NextResponse.json({ error: errClient.message }, { status: 500 })
      if (cur) {
        const n = Math.max(0, (cur.orders_in_cycle ?? 0) - 1)
        const { error: errMaj } = await sb.from('customers').update({ orders_in_cycle: n }).eq('id', cible.customer_id)
        if (errMaj) return NextResponse.json({ error: errMaj.message }, { status: 500 })
      }
    }
    return NextResponse.json({ ok: true })
  }

  // t105 : supprimer un client (RGPD) — ses récompenses, ses dépôts puis sa fiche
  if (action === 'delete_customer') {
    if (!customer_id) return NextResponse.json({ error: 'Paramètres invalides' }, { status: 400 })
    await sb.from('rewards').delete().eq('customer_id', customer_id)
    await sb.from('orders').delete().eq('customer_id', customer_id)
    const { error } = await sb.from('customers').delete().eq('id', customer_id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  // Modifier la fiche d'un client : nom et téléphone. Les dépôts restent liés par
  // customer_id, donc renommer ne casse ni l'historique ni la fidélité.
  if (action === 'edit_customer') {
    if (!customer_id) return NextResponse.json({ error: 'Paramètres invalides' }, { status: 400 })
    const full_name = String(body.full_name ?? '').trim().replace(/\s+/g, ' ').slice(0, 60)
    const phone = String(body.phone ?? '').trim().replace(/\s+/g, ' ').slice(0, 20)
    if (full_name.length < 2 || phone.length < 8)
      return NextResponse.json({ error: 'Vérifiez le nom (2 lettres min.) et le téléphone (8 chiffres min.)' }, { status: 400 })
    // Doublon ? on compare les 9 derniers chiffres (06… / +336… = même numéro) chez les AUTRES clients
    const cleTel = (s: string) => { const d = (s || '').replace(/\D/g, ''); return d.length >= 9 ? d.slice(-9) : d }
    const { data: all } = await sb.from('customers').select('id, phone')
    if ((all ?? []).some(c => c.id !== customer_id && cleTel(c.phone) === cleTel(phone) && cleTel(phone).length >= 8))
      return NextResponse.json({ error: 'Un client avec ce numéro existe déjà' }, { status: 400 })
    const { error } = await sb.from('customers').update({ full_name, phone }).eq('id', customer_id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  }

  // Ajouter un client manuellement (nom + téléphone)
  if (action === 'add_customer') {
    const full_name = String(body.full_name ?? '').trim().replace(/\s+/g, ' ').slice(0, 60)
    const phone = String(body.phone ?? '').trim().replace(/\s+/g, ' ').slice(0, 20)
    if (full_name.length < 2 || phone.length < 8)
      return NextResponse.json({ error: 'Vérifiez le nom (2 lettres min.) et le téléphone (8 chiffres min.)' }, { status: 400 })
    // Doublon ? on compare les 9 derniers chiffres (06… / +336… = même numéro)
    const cleTel = (s: string) => { const d = (s || '').replace(/\D/g, ''); return d.length >= 9 ? d.slice(-9) : d }
    const { data: all } = await sb.from('customers').select('id, phone')
    if ((all ?? []).some(c => cleTel(c.phone) === cleTel(phone) && cleTel(phone).length >= 8))
      return NextResponse.json({ error: 'Un client avec ce numéro existe déjà' }, { status: 400 })
    const { data, error } = await sb.from('customers')
      .insert({ full_name, phone })
      // T171 : les mêmes colonnes que la liste du GET → l'app ajoute le client
      // localement sans recharger toute la liste (économie ~1,2 s par création)
      .select('id, full_name, phone, email, orders_in_cycle, rewards_redeemed, created_at')
      .single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true, customer: data })
  }

  const { data: cust, error: fetchErr } = await sb
    .from('customers').select('*').eq('id', customer_id).maybeSingle()
  if (fetchErr || !cust) return NextResponse.json({ error: 'Client introuvable' }, { status: 404 })

  // +1 commande rapide (sans détail)
  // T251 : la commande rapide ne consomme PLUS la récompense — sans prix saisi,
  // les −20 % ne pourraient pas être déduits. Compteur plafonné à 5 : la remise
  // s'appliquera automatiquement à la prochaine déposée AVEC détail.
  if (action === 'add_order') {
    const cycle = cust.orders_in_cycle
    // Numéro d'ordre GLOBAL du client (continue au-delà de 5 -> jamais de doublon entre cycles)
    // T176 : insert protégé contre les clics simultanés (N° recalculé à chaque essai)
    // T256 : la commande rapide reçoit aussi son N° de reçu permanent
    const resIns = await insererCommandeSansDoublon(sb, customer_id, {})
    if (resIns && resIns.message) return NextResponse.json({ error: resIns.message }, { status: 500 })
    const n = Math.min(5, cycle + 1)
    const { error: errC } = await sb.from('customers')
      .update({ orders_in_cycle: n }).eq('id', customer_id)
    if (errC) return NextResponse.json({ error: errC.message }, { status: 500 })
    return NextResponse.json({ ok: true, count: n, recu_num_sql_manquant: resIns?.recuSqlManquant === true || undefined })
  }

  // Nouveau dépôt avec détail des articles
  // T251 : dès 4/5 (ou carte pleine en attente), la remise −20 % s'accorde toute
  // seule et SE DÉDUIT du montant saisi — c'est la 5ᵉ commande qui la porte.
  if (action === 'create_order') {
    const items: ItemLigne[] = Array.isArray(body.items)
      ? body.items.filter((i: ItemLigne) => i?.label && Number(i?.qty) > 0)
          .map((i: ItemLigne) => ({ label: String(i.label), qty: Math.min(50, Math.round(Number(i.qty))) }))
      : []
    if (items.length === 0 && !body.note)
      return NextResponse.json({ error: 'Ajoutez au moins un article ou une note' }, { status: 400 })
    // T251 : remise automatique dès la 4ᵉ commande du cycle → la 5ᵉ est la commande
    // remisée (une seule fois, porte atomique). Les cartes pleines restées en
    // attente (5/5) passent aussi la porte.
    const mNum = Number(body.montant)
    const montant = body.montant != null && Number.isFinite(mNum) && mNum > 0
      ? Math.min(9999, Math.round(mNum * 100) / 100)
      : null
    if (body.paye === true && montant == null)
      return NextResponse.json({ error: 'Saisissez le montant du dépôt avant de le marquer comme payé.' }, { status: 400 })

    // Sans montant, la carte reste pleine : la remise sera appliquée au prochain
    // dépôt tarifé, sans consommer l'avantage prématurément.
    let remiseAuto = false
    let cycle = cust.orders_in_cycle
    if (cycle >= 4 && montant != null) {
      const remise = await accorderRemiseUneSeuleFois(sb, customer_id, cust.rewards_redeemed)
      if (remise.erreur)
        return NextResponse.json({ error: 'Cycle complet — offrez la récompense (−20 %) avant' }, { status: 400 })
      remiseAuto = remise.accordee
      const { data: relit } = await sb.from('customers').select('orders_in_cycle').eq('id', customer_id).maybeSingle()
      cycle = relit?.orders_in_cycle ?? 0
    }
    // Numéro d'ordre GLOBAL du client (continue au-delà de 5 -> jamais de doublon entre cycles)
    // T176 : insert protégé contre les clics simultanés (N° recalculé à chaque essai)
    // T250 : déduction AUTOMATIQUE des −20 % sur le montant saisi (prix AVANT remise).
    // Le reçu imprimé, le SMS et la carte client affichent le détail :
    // sous-total, remise fidélité −20 %, total à payer.
    let remiseDetails: { pourcent: number; avant: number; apres: number } | null = null
    const extraCommande: Record<string, unknown> = {
      items,
      note: body.note ? String(body.note).slice(0, 300) : null,
      status: 'depose',
      montant,
      paye: body.paye === true && montant != null,
      montant_paye: body.paye === true && montant != null ? montant : 0,
      paye_at: body.paye === true && montant != null ? new Date().toISOString() : null,
    }
    if (remiseAuto && montant != null) {
      const apres = Math.round(montant * 0.8 * 100) / 100
      extraCommande.montant_avant = montant
      extraCommande.montant = apres
      extraCommande.remise_pourcent = 20
      if (body.paye === true) extraCommande.montant_paye = apres
      remiseDetails = { pourcent: 20, avant: montant, apres }
    }
    let degradee = false
    let resIns = await insererCommandeSansDoublon(sb, customer_id, extraCommande)
    if (resIns && resIns.message && /column/i.test(resIns.message)) {
      // Colonnes de remise pas encore ajoutées côté Supabase (SQL à exécuter) :
      // on enregistre quand même la commande, sans les champs de remise — et on
      // le SIGNALE à l'utilisateur au lieu de dégrader en silence (T251).
      delete extraCommande.montant_avant
      delete extraCommande.remise_pourcent
      // Garder le montant réellement remisé, même si les colonnes de détail
      // ne sont pas encore présentes dans Supabase.
      remiseDetails = null
      degradee = true
      resIns = await insererCommandeSansDoublon(sb, customer_id, extraCommande)
    }
    if (resIns && resIns.message) return NextResponse.json({ error: resIns.message }, { status: 500 })
    const n = Math.min(5, cycle + 1)
    const { error: errC } = await sb.from('customers').update({ orders_in_cycle: n }).eq('id', customer_id)
    if (errC) return NextResponse.json({ error: errC.message }, { status: 500 })
    return NextResponse.json({ ok: true, count: n, remise_auto: remiseAuto, remise: remiseDetails, remise_fallback: degradee, recu_num_sql_manquant: resIns?.recuSqlManquant === true || undefined })
  }

  if (action === 'grant_reward') {
    // T251 : offrable dès 4/5 (la prochaine déposée serait remisée) ou carte pleine
    if (cust.orders_in_cycle < 4)
      return NextResponse.json({ error: `Seulement ${cust.orders_in_cycle}/5 — pas encore` }, { status: 400 })
    // T249 : même porte atomique que la remise automatique → impossible de doubler
    // (bouton manuel + automatisme simultanés = une seule récompense créée)
    const remise = await accorderRemiseUneSeuleFois(sb, customer_id, cust.rewards_redeemed)
    if (remise.erreur) return NextResponse.json({ error: remise.erreur }, { status: 500 })
    // remise.accordee === false : l'automatisme vient de l'accorder à l'instant — OK
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Action inconnue' }, { status: 400 })
}
