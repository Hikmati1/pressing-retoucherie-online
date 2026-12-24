import QRCode from 'qrcode'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id') || ''
  // only accept well-formed uuids — prevents abuse of the generator
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
    return new Response('Bad request', { status: 400 })

  const origin = new URL(req.url).origin
  const dataUrl = await QRCode.toDataURL(`${origin}/c/${id}`, { width: 300, margin: 1 })

  const base64 = dataUrl.split(',')[1]
  const img = Buffer.from(base64, 'base64')
  return new Response(img, {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' },
  })
}
