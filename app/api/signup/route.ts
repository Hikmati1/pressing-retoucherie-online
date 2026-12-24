import { NextResponse } from 'next/server'
import { createHmac } from 'crypto'
import { isIP } from 'net'
import { supabaseAdmin } from '../../../lib/admin'

// Inscription publique à la carte de fidélité.
// La base est verrouillée pour le public (RLS + aucun grant anon) : cette route est
// le SEUL passage, avec la clé serveur. Aucune lecture de données n'est renvoyée
// au visiteur (pas de nom, pas de numéro de carte d'un autre client).

// Limite partagée entre toutes les instances Vercel grâce à une fonction SQL atomique.
const MAX_PAR_HEURE = 5
const FENETRE_SECONDES = 60 * 60

function empreinteVisiteur(req: Request): string | null {
  // Vercel définit ces en-têtes côté plateforme. Le dernier élément d'une chaîne
  // X-Forwarded-For correspond au proxy le plus proche du serveur.
  const entete = req.headers.get('x-real-ip')
    || req.headers.get('x-vercel-forwarded-for')
    || req.headers.get('x-forwarded-for')
  const candidat = entete?.split(',').pop()?.trim()

  const secret = process.env.RATE_LIMIT_SECRET
  if (!secret || secret.length < 32) return null

  if (!candidat || isIP(candidat) === 0) {
    if (process.env.NODE_ENV !== 'production') {
      return createHmac('sha256', secret).update('local-development').digest('hex')
    }
    return null
  }

  // L'IP brute ne quitte jamais la requête : seule son empreinte HMAC est stockée.
  return createHmac('sha256', secret).update(candidat).digest('hex')
}

export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Requête invalide' }, { status: 400 })
  }

  // Champ piège anti-robots : caché à l'écran, les robots le remplissent tout seuls.
  // On fait semblant de réussir sans rien enregistrer.
  if (String(body.site_web ?? '').length > 0) {
    return NextResponse.json({ ok: true })
  }

  const full_name = String(body.full_name ?? '').trim().replace(/\s+/g, ' ')
  const phone = String(body.phone ?? '').trim().replace(/\s+/g, ' ')
  const email = String(body.email ?? '').trim().slice(0, 100)

  // Mêmes règles que le tableau de bord : nom 2–60, téléphone 8 chiffres min.
  if (full_name.length < 2 || full_name.length > 60)
    return NextResponse.json({ error: 'Vérifiez votre nom et prénom (entre 2 et 60 caractères).' }, { status: 400 })
  const chiffres = phone.replace(/\D/g, '')
  if (chiffres.length < 8 || chiffres.length > 15)
    return NextResponse.json({ error: 'Vérifiez votre numéro de téléphone (8 chiffres minimum).' }, { status: 400 })
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
    return NextResponse.json({ error: 'Cette adresse e-mail ne semble pas valide.' }, { status: 400 })

  const empreinte = empreinteVisiteur(req)
  if (!empreinte) {
    console.error('signup rate limit: RATE_LIMIT_SECRET absent ou adresse IP indisponible')
    return NextResponse.json({ error: "L'inscription est momentanément indisponible. Réessayez plus tard ou appelez-nous." }, { status: 503 })
  }

  let sb: ReturnType<typeof supabaseAdmin>
  try {
    sb = supabaseAdmin()
  } catch {
    return NextResponse.json({ error: "L'inscription n'a pas abouti. Réessayez ou appelez-nous." }, { status: 500 })
  }

  // Compteur SQL atomique et centralisé : identique sur toutes les instances.
  const { data: limite, error: erreurLimite } = await sb.rpc('consume_signup_rate_limit', {
    p_key_hash: empreinte,
    p_limit: MAX_PAR_HEURE,
    p_window_seconds: FENETRE_SECONDES,
  })
  if (erreurLimite || !Array.isArray(limite) || !limite[0]) {
    console.error('signup rate limit:', erreurLimite?.message || 'Réponse SQL invalide')
    return NextResponse.json({ error: "L'inscription est momentanément indisponible. Réessayez plus tard ou appelez-nous." }, { status: 503 })
  }
  if (!limite[0].allowed) {
    const secondes = Math.max(1, Number(limite[0].retry_after_seconds || FENETRE_SECONDES))
    const minutes = Math.max(1, Math.ceil(secondes / 60))
    return NextResponse.json(
      { error: `Trop de tentatives. Réessayez dans ${minutes} min ou appelez-nous au 06 34 60 94 20 ou au 09 82 35 82 29.` },
      { status: 429, headers: { 'Retry-After': String(secondes) } }
    )
  }

  // Numéro déjà inscrit ? On compare les 9 derniers chiffres (06… / +336… = même numéro)
  // comme dans le tableau de bord. Réponse générique : aucun nom ni lien de carte renvoyé.
  const cleTel = (s: string) => { const d = (s || '').replace(/\D/g, ''); return d.length >= 9 ? d.slice(-9) : d }
  const { data: existants } = await sb.from('customers').select('phone')
  if ((existants ?? []).some(c => cleTel(c.phone) === cleTel(phone) && cleTel(phone).length >= 8))
    return NextResponse.json({
      ok: true,
      deja: true,
      message: 'Ce numéro est déjà inscrit au programme ! Passez en boutique : nous retrouverons votre carte avec plaisir.',
    })

  // Inscription avec la clé serveur (le site public, lui, reste verrouillé)
  const { data, error } = await sb.from('customers').insert({
    full_name,
    phone,
    email: email || null,
    orders_in_cycle: 0,
    rewards_redeemed: 0,
  }).select('id').single()
  if (error) {
    console.error('signup insert:', error.message)
    return NextResponse.json({ error: "L'inscription n'a pas abouti. Réessayez ou appelez-nous." }, { status: 500 })
  }

  // Le lien de la carte est renvoyé uniquement pour la carte qu'on vient de créer
  return NextResponse.json({ ok: true, carte: `/c/${data.id}` })
}
