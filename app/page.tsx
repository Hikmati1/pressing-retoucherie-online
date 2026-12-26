'use client'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import Script from 'next/script'
import Horaires from '../components/Horaires'
import BoutonLangue from '../components/BoutonLangue'
import { useLangue } from '../lib/langue'
import OrbitButton from '../components/OrbitButton'

type Ligne = [string, string]

const PRESSING: Ligne[] = [
  ['Pantalon, Jupe, Pull', '10,00 €'], ['Veste', '10,00 €'], ['Chemise', '5,00 €'],
  ['Chemise pliée', '5,50 €'], ['Costume tailleur', '20,00 €'], ['Robe', '15,00 €'],
  ['Chemisier', '10,00 €'], ['Manteau', '15,00 €'], ['Cravate, Foulard', '8,00 €'],
  ['Casquette', '10,00 €'], ['Sac', '15,00 €'], ['Blouson', '8,00 €'],
  ['Doudoune', '25,00 €'], ['Vêtement de cérémonie', '15,00 €'], ['Gilet', '10,00 €'],
  ['Peau et cuir (à partir de)', '55,00 €'],
]

const AMEUBLEMENT: Ligne[] = [
  ['Couette synthétique', '25,00 €'], ['Couette plume', '30,00 €'], ['Couverture, dessus de lit', '16,00 €'],
  ['Housse de clic-clac', '33,00 €'], ['Coussin / housse', '8,00 €'], ['Voilage', '6,00 € / m²'],
  ['Rideau', '7,00 € / m²'], ['Double rideau', '8,00 € / m²'], ['Tapis', '20,00 € / m²'],
]

const BLANCHISSERIE: Ligne[] = [
  ['Blouse', '7,00 €'], ['Drap', '7,00 €'], ['Taie, traversin', '6,00 €'],
  ['Housse de couette', '20,00 €'], ['Serviette de table', '3,00 €'], ['Nappe (à partir de)', '15,00 €'],
  ['Serviette de toilette', '5,00 €'], ['Repassage chemise sur cintre', '3,00 €'], ['Repassage chemise pliée', '3,50 €'],
]

const RETOUCHERIE: { titre: string; lignes: [string, string][] }[] = [
  { titre: 'Pantalon', lignes: [['✂️', 'Ourlet piqué simple'], ['✂️', 'Ourlet invisible'], ['✂️', 'Ourlet surfilé piqué'], ['✂️', 'Ourlet revers / fentes'], ['👖', 'Ourlet revers + talonnette'], ['👖', 'Ourlet invisible + talonnette'], ['📏', 'Reprendre / relâcher taille pantalon ville'], ['📏', 'Reprendre taille pantalon ceinture surpiquée'], ['🧵', 'Resserrer bas'], ['🧵', 'Resserrer bas surpiqué'], ['🤐', 'Changer fermeture à glissière']] },
  { titre: 'Veste, manteau et blouson', lignes: [['✂️', 'Ourlet manches'], ['✂️', 'Ourlet manches avec fentes'], ['✂️', 'Bas manteau'], ['✂️', 'Bas veste'], ['🤐', 'Fermeture blouson enfant'], ['🤐', 'Fermeture blouson'], ['🤐', 'Fermeture poche passe-poilée'], ['🤐', 'Fermeture blouson cuir']] },
  { titre: 'Top, pull et chemise', lignes: [['✂️', 'Ourlet manches'], ['✂️', 'Ourlet manches surfilés piqués'], ['✂️', 'Ourlet bas simple'], ['✂️', 'Ourlet bas arrondi'], ['✂️', 'Ourlet bas manches avec pattes'], ['🔄', 'Retourner col'], ['📏', 'Reprendre côtés']] },
  { titre: 'Jupe et robe', lignes: [['✂️', 'Ourlet simple'], ['✂️', 'Ourlet invisible'], ['✂️', 'Ourlet invisible avec doublure'], ['➕', 'Supplément base large ou plissée'], ['📏', 'Reprendre / relâcher taille'], ['📏', 'Reprendre côtés robe'], ['✂️', 'Ourlet jupe par taille'], ['🧵', 'Reprendre bretelle'], ['👗', 'Changer doublure jupe'], ['🤐', 'Fermeture jupe'], ['🤐', 'Fermeture robe']] },
  { titre: 'Diverses retouches', lignes: [['✂️', 'Ourlet rideau'], ['🔘', 'Pose de bouton'], ['🧵', 'Reprise déchirure'], ['🧥', 'Changer doublure manteau, veste, jupe']] },
]

function CarteTarifs({ titre, lignes }: { titre: string; lignes: Ligne[] }) {
  const { t } = useLangue()
  return (
    <div className="bg-[#FFFDF9] rounded-2xl shadow-lg overflow-hidden border border-[#C9A24B]/30">
      <div className="bg-[#0F3D2E] text-[#FAF7F0] px-5 py-3 flex items-center gap-2 border-b-2 border-dashed border-[#C9A24B]/50">
        <span className="w-1.5 h-1.5 rounded-full bg-[#C9A24B]"></span>
        <h3 className="font-serif font-bold tracking-wide">{t(titre)}</h3>
      </div>
      <ul className="px-5 py-3">
        {lignes.map(([nom, prix]) => (
          <li key={nom} className="flex justify-between items-baseline gap-3 py-1.5 border-b border-dashed border-[#C9A24B]/25 last:border-0 text-sm">
            <span className="text-neutral-700">{t(nom)}</span>
            <span className="font-bold text-[#0F3D2E] whitespace-nowrap">{prix}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function FilCouture() {
  return (
    <div className="flex items-center justify-center gap-3 mb-8" aria-hidden="true">
      <span className="h-0 w-16 sm:w-24 border-t-2 border-dashed border-[#C9A24B]/50" />
      <svg viewBox="0 0 24 24" className="w-4.5 h-4.5 text-[#C9A24B]/80" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 3 L11.2 12.8" /><circle cx="9.8" cy="14.2" r="1.7" /><path d="M8.4 15.6 C6 18 3.5 17.5 2.5 19.5" />
      </svg>
      <span className="h-0 w-16 sm:w-24 border-t-2 border-dashed border-[#C9A24B]/50" />
    </div>
  )
}

const BTN = "no-underline inline-flex items-center justify-center font-bold rounded-full transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24B]"
const BTN_OR = `${BTN} bg-gradient-to-r from-[#E3C176] to-[#C9A24B] text-[#0F3D2E] shadow-md hover:shadow-lg ring-1 ring-inset ring-white/40`
const BTN_VERT = `${BTN} bg-gradient-to-r from-[#155540] to-[#0F3D2E] text-[#FAF7F0] shadow-md hover:shadow-lg`
const BTN_CREME = `${BTN} bg-[#FFFDF9] text-[#0F3D2E] shadow-md hover:shadow-lg hover:bg-white ring-1 ring-inset ring-[#C9A24B]/60`

const jsonLd = {
  "@context": "https://schema.org", "@type": "DryCleaningOrLaundry", "name": "Assib Retoucherie - Pressing Paris 15e",
  "url": "https://www.pressing-retoucherie.com", "telephone": "+33634609420", "priceRange": "€€",
  "address": { "@type": "PostalAddress", "streetAddress": "243 rue de La Croix Nivert", "addressLocality": "Paris", "postalCode": "75015", "addressCountry": "FR" },
  "openingHoursSpecification": [
    { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday", "Tuesday", "Thursday"], "opens": "08:30", "closes": "18:30" },
    { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Wednesday", "Friday"], "opens": "09:00", "closes": "18:30" },
    { "@type": "OpeningHoursSpecification", "dayOfWeek": "Saturday", "opens": "09:30", "closes": "18:30" }
  ],
  "aggregateRating": { "@type": "AggregateRating", "ratingValue": "4.6", "reviewCount": "83" }
}

export default function Home() {
  const { langue, t } = useLangue()
  const [fullName, setFullName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")
  const [carte, setCarte] = useState("")
  const [loading, setLoading] = useState(false)
  const [carteGoogleVisible, setCarteGoogleVisible] = useState(false)
  const [avisData, setAvisData] = useState<{ disponible: boolean; note?: number; total?: number; lienGoogle?: string; avis?: { auteur: string; note: number; texte: string; quand: string; profil?: string }[] } | null>(null)
  
  useEffect(() => { fetch('/api/avis').then((r) => r.json()).then(setAvisData).catch(() => {}) }, [])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(""); setCarte("")
    const piege = (event.currentTarget.elements.namedItem('site_web') as HTMLInputElement | null)?.value ?? ""
    if (fullName.trim().length < 2 || phone.trim().length < 8) { setMessage("Veuillez vérifier votre nom et votre numéro de téléphone."); return }
    setLoading(true)
    try {
      const r = await fetch("/api/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ full_name: fullName.trim(), phone: phone.trim(), email: email.trim(), site_web: piege }) })
      const d = await r.json().catch(() => ({}))
      if (!r.ok || !d.ok) { setMessage(d.error || "L'inscription n'a pas abouti.") } 
      else if (d.deja) { setMessage("Ce numéro est déjà inscrit.") ; setFullName(""); setPhone(""); setEmail("") } 
      else {
        setMessage("Inscription réussie ! Bienvenue.")
        ;(window as unknown as { gtag?: (...args: unknown[]) => void }).gtag?.('event', 'conversion', { send_to: 'AW-872774484/QajoCIKGl8EdENT2laAD' })
        if (d.carte) setCarte(d.carte)
        setFullName(""); setPhone(""); setEmail("")
      }
    } catch { setMessage("Connexion impossible. Vérifiez votre internet.") }
    setLoading(false)
  }

  const aujourdhui = new Date()
  const periodeNoel = (aujourdhui.getMonth() === 10 && aujourdhui.getDate() >= 13) || aujourdhui.getMonth() === 11 || (aujourdhui.getMonth() === 0 && aujourdhui.getDate() <= 6)
  const jourSemaine = aujourdhui.getDay()
  const msgJour = jourSemaine === 1 ? '🎉 Bonne semaine à tous !' : jourSemaine === 6 ? '🎉 Bon week-end à tous !' : null

  return (
    <main className="police-atelier fond-atelier bg-[#FAF7F0] min-h-screen text-neutral-900">
      <Script id="schema-jsonld" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} strategy="afterInteractive" />

      {(msgJour || periodeNoel) && (
        <div className="bg-[#C8102E] text-[#FFFDF9] text-center px-4 py-2 text-sm font-bold shadow-md">
          {msgJour ? t(msgJour) : <>❄️ {t('🎄 Toute l\'équipe vous souhaite de merveilleuses fêtes !')} ❄️</>}
        </div>
      )}

      <header className="bg-[#0F3D2E] text-[#FAF7F0] sticky top-0 z-50 shadow-lg border-b border-[#C9A24B]/40">
        <div className="max-w-6xl mx-auto px-4 py-2.5 sm:py-3 flex items-center justify-between gap-3 sm:gap-5">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Image src="/logo.png" alt="Logo" width={44} height={44} className="rounded-full object-cover shadow ring-1 ring-[#C9A24B]/60 shrink-0" />
            <div className="min-w-0">
              <p className="font-serif font-bold leading-tight text-[15px] min-[480px]:text-base">PRESSING &amp; RETOUCHERIE</p>
              <a href="https://www.google.com/maps/place/Assib+Retoucherie+et+Pressing" target="_blank" rel="noopener noreferrer" className="hidden min-[420px]:inline text-[11px] text-[#C9A24B] hover:text-[#FAF7F0] underline decoration-[#C9A24B]/40">🗺️ 243 rue de La Croix Nivert · 75015 Paris</a>
            </div>
          </div>
          <nav className="hidden sm:flex gap-4 text-sm [&_a]:no-underline">
            <a href="#tarifs" className="text-[#C9A24B] font-medium hover:text-[#FAF7F0] transition-colors">{t('Tarifs')}</a>
            <a href="#apropos" className="text-[#C9A24B] font-medium hover:text-[#FAF7F0] transition-colors">{t('À propos')}</a>
            <a href="#fidelite" className="text-[#C9A24B] font-medium hover:text-[#FAF7F0] transition-colors">{t('Fidélité')}</a>
            <a href="#horaires" className="text-[#C9A24B] font-medium hover:text-[#FAF7F0] transition-colors">{t('Horaires')}</a>
            <a href="#contact" className="text-[#C9A24B] font-medium hover:text-[#FAF7F0] transition-colors">{t('Contact')}</a>
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <BoutonLangue />
            <a href="tel:+33634609420" className="no-underline bg-gradient-to-r from-[#E3C176] to-[#C9A24B] text-[#0F3D2E] font-bold text-xs sm:text-sm rounded-full px-2.5 sm:px-4 py-2 whitespace-nowrap shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">📞<span className="hidden min-[420px]:inline">&nbsp;06 34 60 94 20</span></a>
          </div>
        </div>
      </header>

      <section className="relative">
        <Image src="/banniere.jpg" alt="Bannière" width={1200} height={600} className="block w-full h-auto" priority />
        <div className="max-w-5xl mx-auto px-4 pt-5 text-center">
          <h1 className="font-serif text-2xl sm:text-3xl font-black text-[#0F3D2E]">{t('Pressing et retoucherie à Paris 15e')}</h1>
          <p className="mt-2 text-sm sm:text-base text-neutral-600">{t('Nettoyage à sec, lavage, repassage et retouches sur mesure au 243 rue de la Croix-Nivert.')}</p>
        </div>
        <div className="max-w-5xl mx-auto px-4 mt-5 sm:mt-6 flex flex-wrap gap-3 sm:gap-4 justify-center">
          <a href="#tarifs" className={`${BTN_OR} px-6 py-3 text-sm`}>{t('💰 Voir les tarifs')}</a>
          <a href="tel:+33634609420" className={`${BTN_CREME} px-5 py-2.5 text-sm`}>{t('📞 Appeler')}</a>
          <a href="https://www.google.com/maps/dir/?api=1&destination=243+Rue+de+la+Croix-Nivert,+75015+Paris" target="_blank" rel="noopener noreferrer" className={`${BTN_VERT} px-5 py-2.5 text-sm`}>🧭 Calculer mon itinéraire</a>
          <OrbitButton href={`https://wa.me/33634609420?text=${langue === 'en' ? 'Hello%2C%20I%20would%20like%20a%20quote%20for%20%3A%20' : 'Bonjour%2C%20je%20voudrais%20un%20devis%20pour%20%3A%20'}`}>
            💬 Demander un devis
          </OrbitButton>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 mt-4 sm:mt-6">
        <a href="#fidelite" className="group relative flex flex-row items-center gap-3 sm:gap-5 overflow-hidden rounded-2xl bg-[#0F3D2E] shadow-lg px-4 py-2 sm:px-7 sm:py-2.5 no-underline">
          <svg viewBox="0 0 160 90" className="absolute right-0 bottom-0 h-10 sm:h-14 text-[#C9A24B] opacity-25 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M150 90 C130 60 100 55 70 62" /><path d="M118 84 C112 68 96 60 80 62 C92 74 104 80 118 84 Z" fill="currentColor" stroke="none" opacity=".5" />
            <path d="M88 78 C84 64 72 56 58 58 C68 70 78 76 88 78 Z" fill="currentColor" stroke="none" opacity=".4" /><path d="M150 90 C140 74 124 66 106 66 C118 78 134 86 150 90 Z" fill="currentColor" stroke="none" opacity=".45" />
          </svg>
          <svg viewBox="0 0 96 96" className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 drop-shadow" aria-hidden="true">
            <defs><linearGradient id="fidOr1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F7DF9A" /><stop offset="1" stopColor="#D9A93F" /></linearGradient><linearGradient id="fidOr2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#EFCF7E" /><stop offset="1" stopColor="#C99B33" /></linearGradient></defs>
            <rect x="22" y="42" width="52" height="40" rx="5" fill="url(#fidOr2)" /><rect x="16" y="30" width="64" height="14" rx="4" fill="url(#fidOr1)" /><rect x="42" y="30" width="12" height="52" fill="#FBEBB8" opacity=".9" />
            <path d="M48 30 C40 22 28 20 26 27 C24 34 38 32 48 30 Z" fill="url(#fidOr1)" /><path d="M48 30 C56 22 68 20 70 27 C72 34 58 32 48 30 Z" fill="url(#fidOr1)" /><circle cx="48" cy="29" r="4.5" fill="#FBEBB8" /><path d="M30 50 v26 M66 50 v26" stroke="#B98B2B" strokeWidth="2" opacity=".35" strokeLinecap="round" />
          </svg>
          <div className="flex-1 text-left min-w-0">
            <p className="m-0 hidden sm:block text-[#E4C87F] font-bold text-[11px] tracking-[0.16em] uppercase leading-tight">{t('Votre fidélité récompensée')}</p>
            <p className="m-0 font-serif text-sm sm:text-lg font-black text-[#FFFDF9] leading-tight">{t('5 commandes')} <span className="text-[#E4C87F]">= −20 %</span></p>
            <p className="m-0 mt-0.5 hidden sm:block text-neutral-200 text-xs leading-tight">{t('Créez votre carte de fidélité gratuitement.')}</p>
          </div>
          <span className="shrink-0 inline-flex items-center gap-1.5 bg-[#E9C96A] group-hover:bg-[#F2D77F] text-[#0F3D2E] font-bold rounded-full px-3.5 py-1.5 text-[11px] sm:px-5 sm:py-2 sm:text-xs shadow-md transition">{t('Créer ma carte')} <span aria-hidden="true">→</span></span>
        </a>
      </section>

      <section className="max-w-5xl mx-auto px-4 pt-10 sm:pt-14 pb-12 sm:pb-14">
        <FilCouture />
        <div className="flex items-center justify-center gap-4">
          <span className="hidden sm:block h-px w-20 md:w-28 bg-gradient-to-r from-transparent to-[#C9A24B]" aria-hidden="true" />
          <h2 className="font-serif text-3xl font-black text-[#0F3D2E] text-center">{t('Nos prestations')}</h2>
          <span className="hidden sm:block h-px w-20 md:w-28 bg-gradient-to-l from-transparent to-[#C9A24B]" aria-hidden="true" />
        </div>
        <p className="text-center text-sm md:text-base text-neutral-600 mt-3">{t('Un service complet pour prendre soin de tous vos textiles')}</p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-5 mt-8">
          {[
            { img: '/services/pressing.jpg', titre: 'Pressing', desc: 'Nettoyage professionnel', icone: <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="#E4C87F" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 7a2.5 2.5 0 1 1 2.5-2.5" /><path d="M12 7 L21 16.5 a1.8 1.8 0 0 1-1.3 3 H4.3 a1.8 1.8 0 0 1-1.3-3 Z" /></svg> },
            { img: '/services/retoucherie-assib.jpg', titre: 'Retoucherie', desc: 'Retouches sur mesure', pos: 'object-left-top', icone: <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="#E4C87F" strokeWidth="1.8" strokeLinecap="round"><circle cx="6" cy="7" r="2.5" /><circle cx="6" cy="17" r="2.5" /><path d="M8.2 8.5 L20 18 M8.2 15.5 L20 6" /></svg> },
            { img: '/services/blanchisserie.jpg', titre: 'Blanchisserie', desc: 'Lavage tous textiles', icone: <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="#E4C87F" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="5" width="14" height="4" rx="1.5" /><rect x="4.5" y="10.5" width="15" height="4" rx="1.5" /><rect x="5" y="16" width="14" height="4" rx="1.5" /></svg> },
            { img: '/services/repassage.jpg', titre: 'Repassage', desc: 'Finitions soignées', icone: <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="#E4C87F" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 16 c0-5 4-8 9-8 h9 c0 4-2 8-9 8 Z" /><path d="M3 19 h15" /></svg> },
          ].map(({ img, titre, desc, icone, pos }) => (
            <div key={titre} className="group bg-[#FFFDF9] rounded-2xl shadow-md border border-[#C9A24B]/20 text-center overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:border-[#C9A24B]/60">
              <div className="relative">
                <Image src={img} alt={t(titre)} width={400} height={300} className={`block w-full h-36 md:h-44 object-cover transition-transform duration-300 group-hover:scale-[1.03] ${pos || ''}`} />
                <div className="absolute left-1/2 -translate-x-1/2 -bottom-6 w-12 h-12 rounded-full bg-[#0F3D2E] shadow-lg flex items-center justify-center ring-4 ring-[#FFF8EC]" aria-hidden="true">{icone}</div>
              </div>
              <div className="pt-8 pb-4 px-2">
                <p className="font-serif font-bold text-[#0F3D2E] text-base md:text-lg leading-tight">{t(titre)}</p>
                <p className="text-xs text-neutral-500 mt-1">{t(desc)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="tarifs" className="scroll-mt-20 max-w-5xl mx-auto px-4 pt-10 sm:pt-14 pb-12 sm:pb-14">
        <FilCouture />
        <div className="flex items-center justify-center gap-4">
          <span className="hidden sm:block h-px w-20 md:w-28 bg-gradient-to-r from-transparent to-[#C9A24B]" aria-hidden="true" />
          <h2 className="font-serif text-3xl font-black text-[#0F3D2E] text-center">{t('Nos tarifs')}</h2>
          <span className="hidden sm:block h-px w-20 md:w-28 bg-gradient-to-l from-transparent to-[#C9A24B]" aria-hidden="true" />
        </div>
        <p className="text-center text-sm text-neutral-500 mt-2">{t('Des prix clairs, sans surprise')}</p>
        <div className="relative mt-6 mb-8 rounded-2xl overflow-hidden shadow-lg">
          <Image src="/images/tarifs.jpg" alt="Outils de retouche" width={800} height={400} className="w-full h-44 md:h-56 object-cover" />
          <div className="absolute inset-0 bg-[#0F3D2E]/45 flex items-center justify-center px-4">
            <p className="font-serif text-lg md:text-2xl font-black text-[#FFFDF9] text-center tracking-wide drop-shadow">{t('✨ La qualité au meilleur prix ✨')}</p>
          </div>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          <CarteTarifs titre="PRESSING" lignes={PRESSING} />
          <CarteTarifs titre="AMEUBLEMENT" lignes={AMEUBLEMENT} />
          <CarteTarifs titre="BLANCHISSERIE" lignes={BLANCHISSERIE} />
        </div>
        <p className="text-center font-serif text-lg font-bold text-[#C9A24B] mt-8 tracking-wide">{t('🪡 RETOUCHERIE')}</p>
        <div className="grid md:grid-cols-3 gap-5 mt-4">
          {RETOUCHERIE.map(g => (
            <div key={g.titre} className="bg-[#FFFDF9] rounded-2xl shadow-lg overflow-hidden border border-[#C9A24B]/30">
              <div className="bg-[#0F3D2E] text-[#FAF7F0] px-5 py-3 flex items-center gap-2 border-b-2 border-dashed border-[#C9A24B]/50">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C9A24B]"></span>
                <h3 className="font-serif font-bold tracking-wide uppercase">{t(g.titre)}</h3>
              </div>
              <ul className="px-5 py-3">
                {g.lignes.map(([emo, nom]) => (
                  <li key={nom} className="flex items-baseline gap-3 py-1.5 border-b border-dashed border-[#C9A24B]/25 last:border-0 text-sm">
                    <span className="shrink-0">{emo}</span><span className="text-neutral-700">{t(nom)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-6 text-center">
          <p className="text-sm text-[#C9A24B] font-semibold">{t('Tarifs sur devis — en boutique')}</p>
          <p className="font-serif text-lg font-bold text-[#C9A24B] mt-3 tracking-wide">{t('🧵 Nous travaillons le cuir et la fourrure')}</p>
          <p className="text-xs text-neutral-500 mt-2">{t('🧾 Ces tarifs ne comprennent pas les fournitures')}</p>
          <div className="mt-4">
            <OrbitButton href={`https://wa.me/33634609420?text=${langue === 'en' ? 'Hello%2C%20I%20would%20like%20a%20quote%20for%20%3A%20' : 'Bonjour%2C%20je%20voudrais%20un%20devis%20pour%20%3A%20'}`}>
              💬 Demander un devis
            </OrbitButton>
          </div>
        </div>
      </section>

      <section id="apropos" className="scroll-mt-20 max-w-5xl mx-auto px-4 pt-12 sm:pt-14 pb-12 sm:pb-14">
        <FilCouture />
        <div className="grid md:grid-cols-[1fr_2fr] gap-6 items-start">
          <div className="rounded-3xl overflow-hidden shadow-lg border border-[#C9A24B]/30">
            <Image src="/images/atelier-boutique.jpg" alt="Notre atelier" width={600} height={800} className="w-full h-full object-cover object-[35%_55%] min-h-64" />
          </div>
          <div>
            <h2 className="font-serif text-2xl font-black text-[#0F3D2E]">{t('À propos de nous')}</h2>
            {langue === 'en' ? (
              <>
                <p className="mt-4 text-neutral-700 leading-relaxed">Founded in 2015, <span className="font-bold text-[#0F3D2E]">Assib Retoucherie</span> has been serving you for 11 years, dressing you with elegance — backed by <span className="font-bold text-[#0F3D2E]"> more than 25 years of textile expertise</span>. We welcome you warmly in our workshop, fully equipped for high-quality work, in a bright space so that no detail is missed.</p>
                <p className="mt-4 text-neutral-700 leading-relaxed">Dry cleaning, washing, careful ironing, made-to-measure alterations: every garment is handled individually, from everyday suits to evening gowns. <span className="italic text-[#0F3D2E]"> Your clothes in good hands</span> — that is our promise, and the way we work every day.</p>
              </>
            ) : (
              <>
                <p className="mt-4 text-neutral-700 leading-relaxed">Fondé en 2015, <span className="font-bold text-[#0F3D2E]">Assib Retoucherie</span> est à votre service depuis 11 ans pour vous habiller avec élégance — porté par un <span className="font-bold text-[#0F3D2E]"> savoir-faire de plus de 25 ans</span> dans le textile. Nous vous accueillons chaleureusement dans notre atelier équipé de tout le matériel nécessaire pour un travail de haute qualité, un espace lumineux pour ne rater aucun détail.</p>
                <p className="mt-4 text-neutral-700 leading-relaxed">Nettoyage à sec, lavage, repassage soigné, retouches sur mesure : chaque pièce est traitée individuellement, du costume du quotidien à la robe de cérémonie. <span className="italic text-[#0F3D2E]"> Vos vêtements entre de bonnes mains</span> — c&apos;est notre promesse, et notre façon de travailler chaque jour.</p>
              </>
            )}
          </div>
        </div>
      </section>

      <section id="fidelite" className="scroll-mt-20 bg-[#0F3D2E] py-14 sm:py-16 border-y border-[#C9A24B]/30">
        <div className="max-w-5xl mx-auto px-4 grid md:grid-cols-2 gap-8 items-start">
          <div className="text-[#FAF7F0]">
            <span className="text-xs tracking-[0.2em] text-[#C9A24B] uppercase">{t('Carte de fidélité')}</span>
            {langue === 'en' ? <h2 className="font-serif text-3xl font-black mt-2">5 orders<br />= 20% off</h2> : <h2 className="font-serif text-3xl font-black mt-2">5 commandes<br />= 20 % de remise</h2>}
            <p className="mt-4 text-neutral-200 text-sm leading-relaxed">{t('Votre fidélité récompensée. Inscrivez-vous et profitez de vos avantages à chaque visite.')}</p>
            <ul className="mt-5 space-y-2 text-sm text-neutral-200">
              <li>{t('✅ Inscription gratuite, immédiate')}</li>
              <li>{t('📱 Carte sur votre téléphone, sans app à installer')}</li>
              <li>{t('🎁 −20 % offerts dès la 5ᵉ commande')}</li>
            </ul>
          </div>
          <div className="bg-[#FFFDF9] rounded-2xl shadow-2xl p-6 border border-[#C9A24B]/30">
            <h3 className="font-serif font-bold text-lg text-[#0F3D2E]">{t('Créer ma carte de fidélité')}</h3>
            <p className="text-sm text-neutral-500 mt-1">{t('Remplissez ce formulaire pour rejoindre le programme.')}</p>
            <form onSubmit={handleSubmit} className="mt-4 space-y-3 relative">
              <div aria-hidden="true" className="absolute -left-[9999px] top-0 h-px w-px overflow-hidden">
                <label htmlFor="site_web">{t('Site web')}</label>
                <input id="site_web" name="site_web" type="text" tabIndex={-1} autoComplete="off" />
              </div>
              <div>
                <label htmlFor="fullName" className="text-xs font-semibold text-neutral-600">{t('Nom et prénom *')}</label>
                <input id="fullName" type="text" value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder={t('Votre nom complet')} minLength={2} maxLength={100} autoComplete="name" required className="w-full border border-neutral-300 rounded-lg px-3 py-2 mt-1 focus:outline-none focus:ring-2 focus:ring-[#0F3D2E]" />
              </div>
              <div>
                <label htmlFor="phone" className="text-xs font-semibold text-neutral-600">{t('Téléphone *')}</label>
                <input id="phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="06 12 34 56 78" minLength={8} maxLength={20} autoComplete="tel" required className="w-full border border-neutral-300 rounded-lg px-3 py-2 mt-1 focus:outline-none focus:ring-2 focus:ring-[#0F3D2E]" />
              </div>
              <div>
                <label htmlFor="email" className="text-xs font-semibold text-neutral-600">{t('Adresse e-mail (facultative)')}</label>
                <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={t('vous@exemple.fr')} maxLength={254} autoComplete="email" className="w-full border border-neutral-300 rounded-lg px-3 py-2 mt-1 focus:outline-none focus:ring-2 focus:ring-[#0F3D2E]" />
              </div>
              <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-[#E3C176] to-[#C9A24B] text-[#0F3D2E] font-bold rounded-xl py-3 shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-md">
                {loading ? t('Inscription en cours...') : t('Créer ma carte')}
              </button>
            </form>
            {message && <p role="status" aria-live="polite" className="mt-3 text-sm font-medium text-[#0F3D2E]">{t(message)}</p>}
            {carte && <a href={carte} className="no-underline mt-2 inline-flex items-center gap-2 bg-[#C9A24B] text-[#0F3D2E] font-bold rounded-full px-4 py-2 text-sm shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">{t('📱 Voir ma carte de fidélité')}</a>}
            <p className="text-[11px] text-neutral-400 mt-4">{t('Vos informations sont utilisées pour gérer votre fidélité auprès de PRESSING & RETOUCHERIE.')}</p>
          </div>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 pt-12 sm:pt-14 pb-12 sm:pb-14 text-center">
        <FilCouture />
        <div className="bg-[#FFFDF9] rounded-2xl shadow-lg p-6 border border-[#C9A24B]/30">
          {avisData?.disponible && avisData.avis && avisData.avis.length > 0 ? (
            <>
              <p className="text-lg font-black text-[#0F3D2E]">
                <span className="text-[#C9A24B]" aria-hidden="true">{'★'.repeat(Math.round(avisData.note ?? 0))}</span>
                {' '}{langue === 'en' ? (avisData.note ?? 0).toFixed(1) : (avisData.note ?? 0).toFixed(1).replace('.', ',')}{'/5'}
                {' · '}{avisData.total}{' '}{t('avis sur Google')}
              </p>
              <h2 className="font-serif text-xl font-black text-[#0F3D2E] mt-1">{t('Avis de nos clients')}</h2>
              <div className="grid gap-4 mt-5 text-left sm:grid-cols-2">
                {avisData.avis.map((a, i) => (
                  <div key={i} className={'bg-white rounded-xl border border-[#C9A24B]/20 p-4 shadow-sm' + (avisData.avis!.length % 2 === 1 && i === avisData.avis!.length - 1 ? ' sm:col-span-2' : '')}>
                    <p className="text-sm" aria-label={`${a.note}/5`}><span className="text-[#C9A24B]" aria-hidden="true">{'★'.repeat(a.note)}</span><span className="text-neutral-300" aria-hidden="true">{'★'.repeat(5 - a.note)}</span></p>
                    <p className="text-sm text-neutral-700 mt-2 leading-relaxed line-clamp-6">{a.texte}</p>
                    <p className="text-xs text-neutral-500 mt-3"><span className="font-bold text-[#0F3D2E]">{a.auteur}</span> · {a.quand}</p>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-neutral-400 mt-4">{t('Avis récupérés de Google')}</p>
              <div className="flex flex-wrap gap-3 justify-center mt-4">
                <a href={avisData.lienGoogle || 'https://www.google.com/maps/place/Assib+Retoucherie+et+Pressing'} target="_blank" rel="noopener noreferrer" className={`${BTN_VERT} px-6 py-3`}>{t('Voir tous les avis sur Google')}</a>
                <a href="https://www.google.com/maps/place/Assib+Retoucherie+et+Pressing" target="_blank" rel="noopener noreferrer" className={`${BTN_OR} px-6 py-3`}>{t('⭐ Laisser un avis Google')}</a>
              </div>
            </>
          ) : (
            <>
              <p className="text-2xl tracking-widest">⭐⭐⭐⭐⭐</p>
              <h2 className="font-serif text-xl font-black text-[#0F3D2E] mt-2">{t('Vous nous aimez ?')}</h2>
              <p className="text-sm text-neutral-600 mt-2 leading-relaxed">{t("Votre avis Google nous aide énormément et fait découvrir notre pressing à d'autres habitants du 15ᵉ. Merci pour votre confiance !")}</p>
              <a href="https://www.google.com/maps/place/Assib+Retoucherie+et+Pressing" target="_blank" rel="noopener noreferrer" className={`${BTN_OR} mt-4 px-6 py-3`}>{t('⭐ Laisser un avis Google')}</a>
            </>
          )}
        </div>
      </section>

      <section id="horaires" className="scroll-mt-20 max-w-md mx-auto px-4 pb-14 sm:pb-16">
        <Horaires />
      </section>

      <footer id="contact" className="scroll-mt-20 bg-[#0F3D2E] text-[#FAF7F0]">
        <div className="max-w-5xl mx-auto px-4 py-10 grid sm:grid-cols-3 gap-6 text-center sm:text-left">
          <div className="text-center">
            <Image src="/logo.png" alt="Logo" width={96} height={96} className="rounded-full object-cover mx-auto shadow-lg ring-2 ring-[#C9A24B]/60 transition-transform duration-200 hover:scale-[1.03]" />
            <p className="font-serif font-bold mt-3">PRESSING &amp; RETOUCHERIE</p>
            <p className="text-xs text-[#C9A24B]">{t('Vos vêtements entre de bonnes mains')}</p>
            <p className="text-[13px] sm:text-sm text-[#FAF7F0]/90 mt-1.5">{t('Qualité · Proximité · élégance')}</p>
          </div>
          <div className="text-sm text-neutral-200 space-y-1">
            <p className="font-bold text-white mb-2 flex items-center gap-2">
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="none" stroke="#C9A24B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 22s-7-6.5-7-12a7 7 0 1 1 14 0c0 5.5-7 12-7 12Z" />
    <circle cx="12" cy="10" r="2.5" />
  </svg>
  {t('Nous trouver')}
</p>
            <a href="https://www.google.com/maps/place/Assib+Retoucherie+et+Pressing" target="_blank" rel="noopener noreferrer" className="block text-[#C9A24B] hover:text-[#FAF7F0] underline decoration-[#C9A24B]/40 flex items-start gap-2">
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0 mt-0.5" fill="none" stroke="#C9A24B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 21V7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v12" />
    <path d="M9 10v11M15 10v11M3 21h18" />
  </svg>
  <span>243 rue de La Croix-Nivert<br />75015 Paris</span>
</a>
            <div className="mt-3 pt-3 border-t border-white/10 text-xs text-neutral-300 space-y-0.5">
              <p className="flex items-center gap-2">
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="#C9A24B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="3" width="16" height="14" rx="3" />
    <path d="M4 11h16M8 21v-4M16 21v-4M9 17h6" />
    <circle cx="8" cy="13" r="1" fill="#C9A24B" />
    <circle cx="16" cy="13" r="1" fill="#C9A24B" />
  </svg>
  {t('Métro 12 — Porte de Versailles')}
</p>
              <p className="flex items-center gap-2">
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="#C9A24B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-1v2h-2v-2H9v2H7v-2H6a2 2 0 0 1-2-2V6Z" />
    <path d="M4 10h16M8 14h.01M16 14h.01" />
  </svg>
  Bus 62 · 80 · 38
</p>
            </div>
          </div>
          <div className="text-sm text-neutral-200 space-y-1">
            <p className="font-bold text-white mb-2 flex items-center gap-2">
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="none" stroke="#C9A24B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z" />
  </svg>
  {t('Nous appeler')}
</p>
            <p><a href="tel:+33634609420" className="text-[#C9A24B] font-bold text-base hover:text-[#FAF7F0]">06 34 60 94 20</a></p>
            <p><a href="tel:+33982358229" className="text-[#C9A24B] font-bold text-base hover:text-[#FAF7F0]">09 82 35 82 29</a></p>
            <a href="mailto:aseeb007@hotmail.com" className="text-[#C9A24B] font-bold text-sm hover:text-[#FAF7F0] flex items-center gap-2">
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="#C9A24B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </svg>
  aseeb007@hotmail.com
</a>
            {langue === 'en' ? (
              <p className="text-xs mt-2">Mon–Tue 8:30am–6:30pm · Wed 9am–6:30pm<br />Thu 8:30am–6:30pm · Fri 9am–6:30pm<br />Sat 9:30am–6:30pm · Sun closed</p>
            ) : (
              <p className="text-xs mt-2">Lun–Mar 8h30–18h30 · Mer 9h–18h30<br />Jeu 8h30–18h30 · Ven 9h–18h30<br />Sam 9h30–18h30 · Dim fermé</p>
            )}
            <div className="mt-2.5">
              <p className="font-bold text-white text-[13px]">{t('Moyens de paiement')}</p>
              <div className="flex items-center gap-2.5 mt-2 flex-wrap justify-center sm:justify-start">
                <span className="w-[54px] h-9 bg-white rounded-md shadow flex items-center justify-center shrink-0" title="Carte Bancaire (CB)" aria-label="Carte Bancaire"><span className="italic font-black text-[#1B3C8C] text-[15px] tracking-tight">CB</span></span>
                <span className="w-[54px] h-9 bg-white rounded-md shadow flex items-center justify-center shrink-0" title="Visa" aria-label="Visa"><span className="italic font-black text-[#1A1F71] text-[13px] tracking-tight">VISA</span></span>
                <span className="w-[54px] h-9 bg-white rounded-md shadow flex items-center justify-center shrink-0" title="Mastercard" aria-label="Mastercard">
                  <svg viewBox="0 0 36 22" className="w-8" aria-hidden="true"><circle cx="13.5" cy="11" r="8" fill="#EB001B" /><circle cx="22.5" cy="11" r="8" fill="#F79E1B" fillOpacity=".92" /></svg>
                </span>
                <span className="w-[54px] h-9 bg-white rounded-md shadow flex items-center justify-center shrink-0" title="Apple Pay" aria-label="Apple Pay">
                  <span className="flex items-center gap-0.5 text-black">
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true"><path d="M17.05 12.535c-.03-2.62 2.14-3.88 2.24-3.944-1.222-1.787-3.124-2.032-3.802-2.06-1.618-.164-3.157.952-3.977.952-.82 0-2.088-.928-3.43-.902-1.766.026-3.395 1.026-4.303 2.607-1.835 3.185-.468 7.884 1.318 10.466.872 1.265 1.915 2.687 3.284 2.636 1.323-.053 1.82-.852 3.417-.852 1.594 0 2.046.852 3.44.826 1.424-.026 2.323-1.29 3.187-2.56 1.002-1.462 1.415-2.878 1.44-2.952-.031-.014-2.767-1.062-2.794-4.217zM14.436 4.797c.725-.879 1.214-2.1 1.081-3.317-1.046.042-2.313.697-3.063 1.573-.671.777-1.259 2.018-1.101 3.207 1.166.09 2.357-.593 3.083-1.463z" /></svg>
                    <span className="font-bold text-[13px]">Pay</span>
                  </span>
                </span>
              </div>
              <p className="text-[11px] text-neutral-300 mt-1.5 flex items-center gap-1.5">
  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="#C9A24B" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2" y="6" width="20" height="12" rx="2" />
    <circle cx="12" cy="12" r="2.5" />
    <path d="M6 12h.01M18 12h.01" />
  </svg>
  {t('Espèces acceptées')}
</p>
            </div>
          </div>
          <div className="rounded-2xl overflow-hidden shadow-lg sm:col-span-3 border border-[#C9A24B]/30">
            {carteGoogleVisible ? (
              <iframe src="https://www.google.com/maps?q=Assib+Retoucherie+et+Pressing,+243+rue+de+La+Croix+Nivert,+75015+Paris&output=embed" width="100%" height="280" style={{ border: 0 }} allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade" title="Carte" />
            ) : (
              <div className="h-[280px] flex items-center justify-center bg-[#FAF7F0]">
                <button type="button" onClick={() => setCarteGoogleVisible(true)} className={`${BTN_OR} px-6 py-3 text-sm`}>Afficher la carte</button>
              </div>
            )}
            <div className="text-center bg-[#FAF7F0]">
              <a href="https://www.google.com/maps/dir/?api=1&destination=243+Rue+de+la+Croix-Nivert,+75015+Paris" target="_blank" rel="noopener noreferrer" className={`${BTN_VERT} my-3 px-5 py-2.5 text-sm`}>🧭 Calculer mon itinéraire</a>
            </div>
          </div>
        </div>
        <div className="border-t border-[#C9A24B]/50">
          <div className="max-w-5xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-1.5 text-[11px] text-neutral-400 [&_a]:text-neutral-500">
            <p className="flex flex-wrap items-center justify-center sm:justify-start gap-x-1.5 gap-y-1">
              <span>© {new Date().getFullYear()} Pressing &amp; Retoucherie. {t('Tous droits réservés.')}</span>
              <span aria-hidden="true">·</span>
              <a href="/mentions-legales" className="hover:text-[#C9A24B] underline decoration-transparent hover:decoration-[#C9A24B]/40 transition">{t('Mentions légales')}</a>
              <span aria-hidden="true">·</span>
              <a href="/cgu" className="hover:text-[#C9A24B] underline decoration-transparent hover:decoration-[#C9A24B]/40 transition">{t('CGU')}</a>
              <span aria-hidden="true">·</span>
              <a href="/politique-confidentialite" className="hover:text-[#C9A24B] underline decoration-transparent hover:decoration-[#C9A24B]/40 transition">{t('Confidentialité')}</a>
            </p>
            <p>{t('Site réalisé avec ❤️ pour nos clients')}</p>
          </div>
        </div>
      </footer>
    </main>
  )
}