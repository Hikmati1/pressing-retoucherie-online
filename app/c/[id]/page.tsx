import type { Metadata } from 'next'
import { supabaseAdmin } from '../../../lib/admin'
import CarteFidelite from './CarteFidelite'

export const dynamic = 'force-dynamic'

// Pages carte = liens personnels envoyés par SMS à chaque client : elles n'ont
// rien à faire dans les moteurs de recherche. Sans cette consigne, l'audit SEO
// du 12/12/2026 (T233) signalait un risque d'indexation des données clients.
export const metadata: Metadata = {
  title: 'Carte de fidélité — Pressing & Retoucherie',
  robots: { index: false, follow: false },
}

// L'identifiant en base est un UUID : sans cette vérification, tout code
// invalide dans l'URL (/c/test, /c/abc…) partait quand même à la base et
// provoquait une erreur Postgres (22P02), comptée en rouge côté Supabase.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function CardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  let customer = null
  let remiseReciente = null
  if (UUID_RE.test(id)) {
    try {
      const { data } = await supabaseAdmin()
        .from('customers')
        .select('id, full_name, phone, orders_in_cycle, rewards_redeemed')
        .eq('id', id)
        .maybeSingle()
      customer = data
    } catch {}
    // T250 : dernière remise fidélité appliquée (affichée sur la carte). Requête
    // séparée et tolérante : si les colonnes ne sont pas encore créées, la carte
    // fonctionne normalement sans cette ligne.
    try {
      const { data: remise } = await supabaseAdmin()
        .from('orders')
        .select('remise_pourcent, montant_avant, montant, created_at')
        .eq('customer_id', id)
        .not('remise_pourcent', 'is', null)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      remiseReciente = remise
    } catch {}
  }

  // Rendu délégué au composant client CarteFidelite (dictionnaire FR→EN
  // partagé + bouton de langue). Cas « client introuvable » géré là aussi.
  return <CarteFidelite customer={customer} remiseReciente={remiseReciente} />
}
