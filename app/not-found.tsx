// T152 — Page 404 en français (remplace la 404 par défaut de Vercel, en anglais).
// Même style que le site : fond crème, vert profond, accents dorés.
import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#F7F5EF] px-4">
      <div className="text-center max-w-md">
        <p className="text-6xl font-black text-[#0F3D2E] tracking-tight">404</p>
        <h1 className="mt-3 text-xl font-bold text-[#0F3D2E]">Page introuvable</h1>
        <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
          Cette page n&apos;existe pas ou a été déplacée. Votre carte fidélité reste accessible
          avec son lien complet — vérifiez le lien reçu par SMS.
        </p>
        <div className="mt-6 flex flex-wrap gap-3 justify-center">
          <Link
            href="/"
            className="no-underline bg-[#0F3D2E] text-[#F7F5EF] font-bold rounded-full px-5 py-2.5 text-sm shadow hover:brightness-110 transition"
          >
            Retour à l&apos;accueil
          </Link>
          <a
            href="tel:+33634609420"
            className="no-underline bg-[#FFFDF9] border border-[#C9A24B]/60 text-[#0F3D2E] font-bold rounded-full px-5 py-2.5 text-sm shadow hover:bg-white transition"
          >
            📞 Nous appeler
          </a>
        </div>
      </div>
    </main>
  )
}
