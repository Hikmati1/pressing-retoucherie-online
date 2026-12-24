// Changement du mot de passe admin (demande Hikmati, 13 nov 2026)
// Accessible uniquement avec la session admin HttpOnly ; le corps porte le nouveau mot de passe + sa confirmation.
import { NextResponse } from 'next/server'
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_TTL_SECONDS, creerSessionAdmin, checkAdmin, changerMdp, comparerMdpActuel, reponseSessionRefusee, verifierOrigine, requeteHTTPS } from '../../../../lib/admin'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  if (!verifierOrigine(req)) return NextResponse.json({ error: 'Origine non autorisée' }, { status: 403 })
  if (!(await checkAdmin(req))) return reponseSessionRefusee()

  const body = await req.json().catch(() => ({} as { nouveau?: unknown; confirmation?: unknown }))
  const nouveau = typeof body.nouveau === 'string' ? body.nouveau : ''
  const confirmation = typeof body.confirmation === 'string' ? body.confirmation : ''

  if (nouveau !== confirmation) {
    return NextResponse.json({ error: 'Les deux mots de passe ne sont pas identiques.' }, { status: 400 })
  }
  // Inutile d'enregistrer le mot de passe déjà en vigueur (erreur fréquente, on la signale clairement).
  // Comparaison SANS compter les échecs : une demande légitime ne doit jamais alimenter le verrou.
  if (await comparerMdpActuel(nouveau)) {
    return NextResponse.json({ error: 'Ce mot de passe est déjà le mot de passe actuel.' }, { status: 400 })
  }

  const r = await changerMdp(nouveau)
  if (!r.ok) return NextResponse.json({ error: r.erreur }, { status: 500 })
  const token = await creerSessionAdmin()
  if (!token) return NextResponse.json({ error: 'Mot de passe changé, mais renouvellement de session impossible. Reconnectez-vous.' }, { status: 500 })
  const response = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
  response.cookies.set(ADMIN_SESSION_COOKIE, token, { httpOnly: true, secure: requeteHTTPS(req), sameSite: 'strict', path: '/', maxAge: ADMIN_SESSION_TTL_SECONDS })
  return response
}
