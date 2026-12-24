import { NextResponse } from 'next/server'
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_TTL_SECONDS,
  creerSessionAdmin,
  verifierMdp,
  reponseAuthRefusee,
  verifierOrigine,
  requeteHTTPS,
} from '../../../../lib/admin'

export const dynamic = 'force-dynamic'

function cookieOptions(req: Request) {
  return {
    httpOnly: true,
    secure: requeteHTTPS(req),
    sameSite: 'strict' as const,
    path: '/',
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  }
}

export async function POST(req: Request) {
  if (!verifierOrigine(req)) return NextResponse.json({ error: 'Origine non autorisée' }, { status: 403 })
  const body = await req.json().catch(() => ({} as { password?: unknown }))
  const password = typeof body.password === 'string' ? body.password : ''
  if (!(await verifierMdp(password))) return await reponseAuthRefusee()

  const token = await creerSessionAdmin()
  if (!token) {
    return NextResponse.json({ error: 'Configuration de session indisponible. Vérifiez les variables secrètes du serveur.' }, { status: 500 })
  }
  const response = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
  response.cookies.set(ADMIN_SESSION_COOKIE, token, cookieOptions(req))
  return response
}

export async function DELETE(req: Request) {
  if (!verifierOrigine(req)) return NextResponse.json({ error: 'Origine non autorisée' }, { status: 403 })
  const response = NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
  response.cookies.set(ADMIN_SESSION_COOKIE, '', { ...cookieOptions(req), maxAge: 0 })
  return response
}
