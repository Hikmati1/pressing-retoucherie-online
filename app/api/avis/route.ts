import { NextResponse } from 'next/server'

// T164 : avis Google réels via l'API officielle Places API (New).
// Sans clé (GOOGLE_PLACES_API_KEY absent) → { disponible: false } : le site garde sa section actuelle.
// Cache mémoire 24 h : ~30 appels/mois (Place Details Enterprise, quota gratuit 1 000/mois → 0 € facturé).
// Les règles Google autorisent le ré-affichage du contenu pendant 30 jours ; 24 h est largement dedans.
const TTL_MS = 24 * 60 * 60 * 1000

// place_id public de la boutique (vérifié avec la clé réelle le 17/11/2026 : Assib Retoucherie et Pressing, 4,5★ · 72 avis).
// L'env GOOGLE_PLACE_ID peut le remplacer ; Text Search reste le repli si vide.
const PLACE_ID = process.env.GOOGLE_PLACE_ID || 'ChIJ9VFkWmxw5kcRcVp3iSN6OYk'

type AvisGoogle = { auteur: string; note: number; texte: string; quand: string; profil?: string }
type ReponseAvis = {
  disponible: boolean
  note?: number
  total?: number
  lienGoogle?: string
  nom?: string
  avis?: AvisGoogle[]
}

export const dynamic = 'force-dynamic'

let cache: { data: ReponseAvis; ts: number } | null = null
let placeIdMemo: string | null = null

async function chercherPlaceId(cle: string): Promise<string | null> {
  if (placeIdMemo) return placeIdMemo
  const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': cle,
      'X-Goog-FieldMask': 'places.id,places.displayName',
    },
    body: JSON.stringify({
      textQuery: 'Assib Retoucherie et Pressing 243 rue de La Croix-Nivert 75015 Paris',
    }),
    cache: 'no-store',
  })
  if (!res.ok) return null
  const json = await res.json()
  const id: string | undefined = json.places?.[0]?.id
  if (id) placeIdMemo = id
  return id ?? null
}

async function chargerAvis(): Promise<ReponseAvis> {
  const cle = process.env.GOOGLE_PLACES_API_KEY
  if (!cle) return { disponible: false }
  try {
    const placeId = PLACE_ID || (await chercherPlaceId(cle))
    if (!placeId) return { disponible: false }
    const res = await fetch(`https://places.googleapis.com/v1/places/${placeId}`, {
      headers: {
        'X-Goog-Api-Key': cle,
        'X-Goog-FieldMask': 'id,displayName,rating,userRatingCount,googleMapsUri,reviews',
      },
      cache: 'no-store',
    })
    if (!res.ok) return { disponible: false }
    const p = await res.json()
    type RevueGoogle = {
      rating?: number
      text?: { text?: string }
      originalText?: { text?: string }
      relativePublishTimeDescription?: string
      authorAttribution?: { displayName?: string; uri?: string }
    }
    const avis: AvisGoogle[] = ((p.reviews ?? []) as RevueGoogle[]).map((r) => ({
      auteur: r.authorAttribution?.displayName ?? 'Client Google',
      note: r.rating ?? 5,
      texte: r.text?.text ?? r.originalText?.text ?? '',
      quand: r.relativePublishTimeDescription ?? '',
      profil: r.authorAttribution?.uri,
    }))
    return {
      disponible: true,
      note: p.rating,
      total: p.userRatingCount,
      lienGoogle: p.googleMapsUri,
      nom: p.displayName?.text,
      avis,
    }
  } catch {
    return { disponible: false }
  }
}

export async function GET() {
  if (cache && Date.now() - cache.ts < TTL_MS) {
    return NextResponse.json(cache.data)
  }
  const data = await chargerAvis()
  // On ne met en cache que les succès : une erreur Google ne bloque pas les essais suivants
  if (data.disponible) {
    cache = { data, ts: Date.now() }
  }
  return NextResponse.json(data)
}
