// Sauvegarde complète des données de la boutique (demande Hikmati, t107)
// Un fichier Excel avec 3 feuilles : Clients, Dépôts, Récompenses.
// Protégé par la même session HttpOnly que le tableau de bord.
import { NextResponse } from 'next/server'
import { supabaseAdmin, checkAdmin, reponseSessionRefusee } from '../../../../lib/admin'
import ExcelJS from 'exceljs'

export const dynamic = 'force-dynamic'

export const runtime = 'nodejs'

const VERT = 'FF0F3D2E'

const dt = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Paris' }).format(new Date(iso)) : ''

const statutFr: Record<string, string> = { depose: 'Déposée', pret: 'Prête à rendre', rendu: 'Rendue' }

// Les articles sont stockés soit en texte, soit en tableau {label, qty}
function articlesTxt(items: unknown): string {
  if (!items) return ''
  if (typeof items === 'string') return items
  if (Array.isArray(items)) return items.map((i: any) => `${i.qty ?? 1}× ${i.label ?? ''}`.trim()).join(', ')
  return String(items)
}

function entete(ws: ExcelJS.Worksheet, titres: string[], largeurs: number[]) {
  const ligne = ws.getRow(1)
  ligne.values = titres
  ligne.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }
  ligne.height = 22
  ligne.alignment = { vertical: 'middle' }
  ligne.eachCell(c => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VERT } } })
  titres.forEach((t, i) => { ws.getColumn(i + 1).width = largeurs[i] })
  ws.views = [{ state: 'frozen', ySplit: 1 }]
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: titres.length } }
}

export async function GET(req: Request) {
  if (!(await checkAdmin(req))) return reponseSessionRefusee()
  const sb = supabaseAdmin()

  const [custRes, ordInit, rewRes] = await Promise.all([
    sb.from('customers').select('id, full_name, phone, email, orders_in_cycle, rewards_redeemed, created_at').order('full_name'),
    sb.from('orders').select('id, customer_id, items, note, status, montant, paye, montant_paye, created_at, paye_at, recu_num').order('created_at').order('id'),
    sb.from('rewards').select('id, customer_id, discount_percent, redeemed_at').order('redeemed_at'),
  ])
  // Compatibilité avec une base où la migration des reçus permanents n'a pas encore été appliquée.
  const ordRes = ordInit.error && /recu_num/i.test(ordInit.error.message)
    ? await sb.from('orders').select('id, customer_id, items, note, status, montant, paye, montant_paye, created_at, paye_at').order('created_at').order('id')
    : ordInit
  const err = custRes.error || ordRes.error || rewRes.error
  if (err) return NextResponse.json({ error: err.message }, { status: 500 })

  const noms = new Map<string, string>((custRes.data ?? []).map((c: any) => [c.id, c.full_name]))
  const rang = new Map<string, number>()
  const commandes = ordRes.data ?? []
  const aColonneRecu = !(ordInit.error && /recu_num/i.test(ordInit.error.message))
  const maxRecu = aColonneRecu
    ? commandes.reduce((m: number, o: any) => Math.max(m, Number(o.recu_num) || 0), 0)
    : 0
  let prochainRecuManquant = maxRecu + 1
  commandes.forEach((o: any, i: number) => {
    const stocke = Number(o.recu_num)
    rang.set(o.id, aColonneRecu && Number.isInteger(stocke) && stocke > 0 ? stocke : (aColonneRecu ? prochainRecuManquant++ : i + 1))
  })

  const wb = new ExcelJS.Workbook()
  wb.creator = 'Pressing-Retoucherie'
  wb.created = new Date()

  // --- Feuille 1 : Clients ---
  const wsC = wb.addWorksheet('Clients')
  entete(wsC,
    ['Nom', 'Téléphone', 'Email', 'Commandes dans le cycle', 'Récompenses offertes', 'Dernier dépôt', 'Client depuis', 'Référence'],
    [22, 16, 24, 12, 12, 18, 14, 38])
  ;(custRes.data ?? []).forEach((c: any) => {
    wsC.addRow([
      c.full_name, c.phone ?? '', c.email ?? '', c.orders_in_cycle ?? 0, c.rewards_redeemed ?? 0,
      dt(c.derniere_commande ?? null), dt(c.created_at), c.id,
    ])
  })

  // --- Feuille 2 : Dépôts ---
  const wsO = wb.addWorksheet('Dépôts')
  entete(wsO,
    ['N° reçu', 'Client', 'Articles', 'Note', 'Statut', 'Montant', 'Payé', 'Montant payé', 'Déposé le', 'Payé le', 'Référence'],
    [9, 22, 30, 24, 15, 11, 8, 13, 16, 16, 38])
  ;commandes.forEach((o: any) => {
    const l = wsO.addRow([
      rang.get(o.id) ?? '', noms.get(o.customer_id) ?? 'Client', articlesTxt(o.items), o.note ?? '',
      statutFr[o.status] ?? o.status, Number(o.montant) || 0, o.paye ? 'Oui' : 'Non', Number(o.montant_paye) || 0,
      dt(o.created_at), dt(o.paye_at), o.id,
    ])
    l.getCell(6).numFmt = '#,##0.00 "€"'
    l.getCell(8).numFmt = '#,##0.00 "€"'
  })

  // --- Feuille 3 : Récompenses ---
  const wsR = wb.addWorksheet('Récompenses')
  entete(wsR, ['Client', 'Remise', 'Offerte le'], [24, 10, 18])
  ;(rewRes.data ?? []).forEach((r: any) => {
    wsR.addRow([noms.get(r.customer_id) ?? 'Client', `−${r.discount_percent ?? 20} %`, dt(r.redeemed_at)])
  })

  const buf = await wb.xlsx.writeBuffer()
  const corps = new Uint8Array(buf as ArrayBuffer)
  const aujourdhui = new Intl.DateTimeFormat('en-CA').format(new Date())
  return new NextResponse(corps, {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="sauvegarde-pressing-${aujourdhui}.xlsx"`,
      'Cache-Control': 'no-store',
    },
  })
}
