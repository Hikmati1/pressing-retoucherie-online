import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'crypto'

export function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY')
  return createClient(url, key, { auth: { persistSession: false } })
}

// Clé de la ligne qui porte le mot de passe admin dans la table settings
const CLE_MDP = 'admin_password'
// Clé de la ligne du verrou anti-essais (T142) : {"e": nombre d'échecs, "j": fin du verrou ou null}
const CLE_VERROU = 'admin_lock'
// T142 : après 10 mauvais mots de passe, plus aucune tentative acceptée pendant 15 minutes
// (ADMIN_LOCK_MS ne sert qu'aux tests locaux ; Vercel ne le définit pas)
const MAX_ESSAIS = 10
const DUREE_VERROU_MS = Number(process.env.ADMIN_LOCK_MS) || 15 * 60 * 1000

// Hash du mot de passe : "scrypt$<sel>$<empreinte>" — jamais de mot de passe en clair en base
function hashMdp(mdp: string): string {
  const sel = randomBytes(16).toString('hex')
  return `scrypt$${sel}$${scryptSync(mdp, sel, 64).toString('hex')}`
}

// Comparaison à temps constant : le sel stocké recalcule l'empreinte et la compare
function compareMdp(mdp: string, stocke: string): boolean {
  const [algo, sel, empreinte] = stocke.split('$')
  if (algo !== 'scrypt' || !sel || !empreinte) return false
  const calcule = scryptSync(mdp, sel, 64)
  const attendu = Buffer.from(empreinte, 'hex')
  return calcule.length === attendu.length && timingSafeEqual(calcule, attendu)
}

// Mot de passe enregistré en base (null si jamais changé ou table absente → repli ci-dessous)
async function mdpEnBase(): Promise<string | null> {
  try {
    const { data, error } = await supabaseAdmin()
      .from('settings')
      .select('value')
      .eq('key', CLE_MDP)
      .maybeSingle()
    if (error) return null
    return data?.value ?? null
  } catch {
    return null // table pas encore créée ou base injoignable → repli sécurisé sur ADMIN_PASSWORD
  }
}

type Verrou = { essais: number; fin: Date | null }

// État du verrou ; si le blocage est dépassé, le compteur repart de zéro (nouvelles chances)
async function lireVerrou(): Promise<Verrou> {
  try {
    const { data, error } = await supabaseAdmin()
      .from('settings')
      .select('value')
      .eq('key', CLE_VERROU)
      .maybeSingle()
    if (error || !data?.value) return { essais: 0, fin: null }
    const v = JSON.parse(String(data.value)) as { e?: unknown; j?: unknown }
    const fin = typeof v.j === 'string' && v.j ? new Date(v.j) : null
    if (fin && fin.getTime() > Date.now()) return { essais: Number(v.e) || 0, fin }
    return { essais: fin ? 0 : Number(v.e) || 0, fin: null } // verrou expiré → compteur remis à zéro
  } catch {
    return { essais: 0, fin: null } // base injoignable → jamais bloquant pour le commerçant
  }
}

// Meilleur effort : une écriture du verrou qui échoue ne doit jamais casser la connexion
async function ecrireVerrou(essais: number, fin: Date | null): Promise<void> {
  try {
    await supabaseAdmin()
      .from('settings')
      .upsert({ key: CLE_VERROU, value: JSON.stringify({ e: essais, j: fin ? fin.toISOString() : null }), updated_at: new Date().toISOString() })
  } catch { /* ignoré volontairement */ }
}

// Comparaison pure (sans compter les échecs) — pour savoir si un mot de passe est celui en vigueur
export async function comparerMdpActuel(mdp: string): Promise<boolean> {
  if (!mdp) return false
  const stocke = await mdpEnBase()
  if (stocke) return compareMdp(mdp, stocke)
  const pw = process.env.ADMIN_PASSWORD
  return !!pw && mdp === pw
}

// Vérifie un mot de passe en comptant les échecs (anti-force brute, T142) :
// le BON mot de passe passe toujours (seul le commerçant le connaît — jamais enfermé dehors),
// les mauvais sont bloqués dès que le verrou est actif.
// T171 : le verrou et le mot de passe sont deux lectures indépendantes → envoyées
// en parallèle (Promise.all) au lieu de l'une après l'autre : chaque aller-retour
// base coûte ~300 ms depuis le serveur, on en gagne un sur CHAQUE appel admin.
export async function verifierMdp(mdp: string): Promise<boolean> {
  if (!mdp) return false
  const [verrou, stocke] = await Promise.all([lireVerrou(), mdpEnBase()])
  const ok = stocke
    ? compareMdp(mdp, stocke)
    : !!process.env.ADMIN_PASSWORD && mdp === process.env.ADMIN_PASSWORD
  if (ok) {
    if (verrou.essais > 0 || verrou.fin) await ecrireVerrou(0, null)
    return true
  }
  if (verrou.fin) return false
  const essais = verrou.essais + 1
  await ecrireVerrou(essais, essais >= MAX_ESSAIS ? new Date(Date.now() + DUREE_VERROU_MS) : null)
  return false
}

// Réponse d'échec d'authentification : 429 avec le délai si verrouillé, sinon 401
export async function reponseAuthRefusee(): Promise<NextResponse> {
  const verrou = await lireVerrou()
  if (verrou.fin) {
    const minutes = Math.max(1, Math.ceil((verrou.fin.getTime() - Date.now()) / 60000))
    return NextResponse.json({ error: `Trop d'essais — réessayez dans ${minutes} min.` }, { status: 429 })
  }
  return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
}

// Session d'administration : cookie signé, HttpOnly, SameSite=Strict, durée 8 h.
// La signature dépend aussi du hash actuel du mot de passe : changer le mot de passe
// invalide immédiatement les anciennes sessions, sans stocker le mot de passe côté navigateur.
export const ADMIN_SESSION_COOKIE = 'assib_admin_session'
export const ADMIN_SESSION_TTL_SECONDS = 8 * 60 * 60

async function cleSignatureSession(): Promise<Buffer | null> {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!secret) return null
  const stocke = await mdpEnBase()
  const identifiantMdp = stocke || process.env.ADMIN_PASSWORD
  if (!identifiantMdp) return null
  return createHmac('sha256', secret)
    .update(`assib-admin-session-v1:${createHash('sha256').update(identifiantMdp).digest('hex')}`)
    .digest()
}

export async function creerSessionAdmin(): Promise<string | null> {
  const cle = await cleSignatureSession()
  if (!cle) return null
  const expire = Math.floor(Date.now() / 1000) + ADMIN_SESSION_TTL_SECONDS
  const contenu = Buffer.from(`${expire}.${randomBytes(32).toString('hex')}`).toString('base64url')
  const signature = createHmac('sha256', cle).update(contenu).digest('base64url')
  return `${contenu}.${signature}`
}

async function verifierSessionAdmin(token: string): Promise<boolean> {
  if (!token || token.length > 1024) return false
  const morceaux = token.split('.')
  if (morceaux.length !== 2) return false
  const [contenu, signature] = morceaux
  const cle = await cleSignatureSession()
  if (!cle) return false
  const attendue = createHmac('sha256', cle).update(contenu).digest()
  let recue: Buffer
  try { recue = Buffer.from(signature, 'base64url') } catch { return false }
  if (recue.length !== attendue.length || !timingSafeEqual(recue, attendue)) return false
  try {
    const charge = Buffer.from(contenu, 'base64url').toString('utf8')
    const expire = Number(charge.split('.')[0])
    return Number.isInteger(expire) && expire > Math.floor(Date.now() / 1000)
  } catch { return false }
}

function lireCookie(req: Request, nom: string): string | null {
  const cookies = req.headers.get('cookie') || ''
  for (const partie of cookies.split(';')) {
    const index = partie.indexOf('=')
    if (index < 0) continue
    if (partie.slice(0, index).trim() === nom) {
      try { return decodeURIComponent(partie.slice(index + 1).trim()) } catch { return null }
    }
  }
  return null
}

// Vérification d'origine pour les requêtes qui modifient des données.
export function verifierOrigine(req: Request): boolean {
  const origin = req.headers.get('origin')
  if (!origin) return false
  try {
    const url = new URL(req.url)
    const host = req.headers.get('x-forwarded-host')?.split(',')[0].trim() || req.headers.get('host') || url.host
    const proto = req.headers.get('x-forwarded-proto')?.split(',')[0].trim() || url.protocol.replace(':', '')
    return new URL(origin).origin === new URL(`${proto}://${host}`).origin
  } catch { return false }
}

export function requeteHTTPS(req: Request): boolean {
  const proto = req.headers.get('x-forwarded-proto')?.split(',')[0].trim()
  return proto === 'https' || new URL(req.url).protocol === 'https:'
}

// Garde des routes admin : uniquement une session signée dans le cookie HttpOnly.
export async function checkAdmin(req: Request): Promise<boolean> {
  const token = lireCookie(req, ADMIN_SESSION_COOKIE)
  return token ? verifierSessionAdmin(token) : false
}

export function reponseSessionRefusee(): NextResponse {
  return NextResponse.json(
    { error: 'Session expirée ou absente. Reconnectez-vous.' },
    { status: 401, headers: { 'Cache-Control': 'no-store' } }
  )
}

// Changement de mot de passe (bouton Paramètres → Sécurité) : écrit le hash dans settings.
// Nécessite la table settings (une fois créée dans Supabase) ; tant qu'elle n'existe pas,
// l'ancien mot de passe de la variable d'environnement reste actif.
export async function changerMdp(nouveau: string): Promise<{ ok: boolean; erreur?: string }> {
  if (!nouveau || nouveau.length < 8) {
    return { ok: false, erreur: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' }
  }
  if (nouveau.length > 128) {
    return { ok: false, erreur: 'Le mot de passe est trop long (128 caractères maximum).' }
  }
  try {
    const { error } = await supabaseAdmin()
      .from('settings')
      .upsert({ key: CLE_MDP, value: hashMdp(nouveau), updated_at: new Date().toISOString() })
    if (error) {
      return { ok: false, erreur: 'Enregistrement impossible — la table settings n\'existe pas encore dans Supabase.' }
    }
    return { ok: true }
  } catch {
    return { ok: false, erreur: 'Base de données injoignable — réessayez dans un instant.' }
  }
}
