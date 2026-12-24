'use client'
import Image from 'next/image'
import { useLangue } from './../../../lib/langue'
import Horaires from './../../../components/Horaires'
import BoutonLangue from './../../../components/BoutonLangue'
type Client = {
  id: string
  full_name: string
  phone: string
  orders_in_cycle: number
  rewards_redeemed: number
}

/**
 * Rendu de la carte de fidélité côté navigateur : utilise le dictionnaire
 * FR→EN partagé (lib/langue.ts) et le bouton 🇬🇧/🇫🇷. La page serveur
 * (page.tsx) récupère le client dans la base puis passe les données ici.
 */
type RemiseReciente = { remise_pourcent: number; montant_avant: number | null; montant: number | null; created_at: string }

export default function CarteFidelite({ customer, remiseReciente }: { customer: Client | null; remiseReciente?: RemiseReciente | null }) {
  const { langue, t } = useLangue()

  if (!customer)
    return (
      <main className="min-h-screen flex items-center justify-center bg-neutral-950 text-neutral-400">
        <BoutonLangue className="fixed top-3 right-3 z-50" />
        {t('Carte introuvable.')}
      </main>
    )

  return (
    <main className="min-h-screen bg-neutral-950 flex items-center justify-center p-4">
      <BoutonLangue className="fixed top-3 right-3 z-50" />
      <div className="w-full max-w-sm">

        {/* The pass */}
        <div className="bg-neutral-900 text-white rounded-3xl shadow-2xl overflow-hidden border border-neutral-800">
          <div className="flex items-center justify-between px-5 pt-5">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-amber-400">Pressing &amp; Retoucherie</p>
              <p className="text-sm font-semibold mt-0.5">{t('Carte de fidélité · Paris 15e')}</p>
            </div>
            <Image 
              src="/logo.png" 
              alt="Logo Pressing & Retoucherie" 
              width={48} 
              height={48} 
              className="rounded-full object-cover shadow-lg" 
             />
          </div>

          <div className="px-5 mt-6">
            <div className="flex justify-between text-xs text-neutral-400 mb-2">
              <span className="text-white font-semibold">{customer.full_name}</span>
              <span>{customer.orders_in_cycle}/5</span>
            </div>
            <div className="flex gap-2.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className={`flex-1 aspect-square rounded-full flex items-center justify-center text-xl font-black ${
                  i < customer.orders_in_cycle
                    ? 'bg-[#C9A24B] text-neutral-900 shadow-[0_0_12px_rgba(201,162,75,0.45)]'
                    : 'border-2 border-dashed border-[#C9A24B]/50'
                }`}>
                  {i < customer.orders_in_cycle ? '✓' : ''}
                </div>
              ))}
            </div>
            {langue === 'en' ? (
              <p className="mt-3 text-xs text-neutral-400">
                5 orders = <span className="text-amber-400 font-semibold">20% off</span> your next visit
              </p>
            ) : (
              <p className="mt-3 text-xs text-neutral-400">
                5 commandes = <span className="text-amber-400 font-semibold">−20 %</span> sur votre prochaine visite
              </p>
            )}
          </div>

          {/* T251 : à 4/5, la prochaine commande EST la commande remisée */}
          {customer.orders_in_cycle === 4 && (
            <div className="mx-5 mt-5 rounded-2xl bg-amber-400 text-neutral-900 p-4 text-center">
              <p className="text-lg font-black">{t("Plus qu'une commande !")}</p>
              <p className="text-sm font-semibold">{t('La prochaine est à −20 %')}</p>
            </div>
          )}

          {/* Cartes pleines restées en attente (ancien mécanisme) : remise à la prochaine déposée */}
          {customer.orders_in_cycle >= 5 && (
            <div className="mx-5 mt-5 rounded-2xl bg-amber-400 text-neutral-900 p-4 text-center">
              <p className="text-lg font-black">{t('🎁 Récompense débloquée !')}</p>
              <p className="text-sm font-semibold">{t('−20 % à utiliser en caisse')}</p>
            </div>
          )}

          {/* T250 : preuve visible de la dernière remise fidélité appliquée */}
          {remiseReciente && (
            <div className="mx-5 mt-4 rounded-2xl border border-[#C9A24B]/60 bg-[#C9A24B]/10 p-3 text-center">
              <p className="text-xs font-bold text-amber-400">{t('🎁 Remise fidélité appliquée')}</p>
              {remiseReciente.montant_avant != null && remiseReciente.montant != null && (
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  {remiseReciente.montant_avant.toFixed(2).replace('.', ',')} € → {remiseReciente.montant.toFixed(2).replace('.', ',')} € · {new Date(remiseReciente.created_at).toLocaleDateString('fr-FR')}
                </p>
              )}
            </div>
          )}

          <div className="mt-6 border-t-2 border-dashed border-neutral-800 px-5 py-4 flex items-center justify-between">
            <p className="text-[10px] text-neutral-500">243 rue de La Croix-Nivert · 75015</p>
            <p className="text-[10px] text-neutral-500">{customer.rewards_redeemed} {t('récompense(s)')}</p>
          </div>
        </div>

        {/* QR personnel — le tampon P-R et les mots verticaux PRESSING / RETOUCHERIE
            restent HORS du QR : ce code est scanné au comptoir (scanner admin) et doit
            rester 100 % lisible. Rails de lettres empilées = hauteur exacte du QR
            (h-44), réparties par justify-between comme la maquette de Hikmati. */}
        <div className="mt-5 bg-white rounded-3xl p-5 flex flex-col items-center shadow-2xl border-2 border-[#C9A24B]/40 relative">
          <span aria-hidden="true" className="absolute top-3 right-3 bg-[#0F3D2E] text-[#D9B36C] border border-[#C9A24B] rounded-md px-1.5 py-1 text-[10px] font-black tracking-widest leading-none select-none">P-R</span>
          <div className="flex items-center justify-center gap-2">
            <div aria-hidden="true" className="h-44 flex flex-col justify-between text-[#0F3D2E] font-bold text-[11px] leading-none select-none">
              {'PRESSING'.split('').map((ch, i) => <span key={i}>{ch}</span>)}
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <Image 
  src={`/api/qr?id=${customer.id}`} 
  alt="Mon QR code fidélité" 
  width={176} 
  height={176} 
  className="rounded-2xl flex-shrink-0" 
 />
            <div aria-hidden="true" className="h-44 flex flex-col justify-between text-[#0F3D2E] font-bold text-[11px] leading-none select-none">
              {'RETOUCHERIE'.split('').map((ch, i) => <span key={i}>{ch}</span>)}
            </div>
          </div>
          <p className="mt-3 text-xs text-neutral-500 text-center">{t('Montrez ce QR en boutique —')}<br />{t("votre carte s'ouvre instantanément")}</p>
        </div>

        {/* Avis Google */}
        <div className="mt-5">
          <a href="https://search.google.com/local/writereview?placeid=ChIJ9VFkWmxw5kcRcVp3iSN6OYk" target="_blank" rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 bg-amber-400 text-neutral-900 font-bold rounded-2xl px-5 py-3.5 shadow-xl hover:brightness-110 transition">
            {t('⭐ Laisser un avis Google')}
          </a>
          <p className="mt-1.5 text-center text-[10px] text-neutral-500">{t('4,5 ★ sur Google — votre avis compte pour nous !')}</p>
        </div>

        {/* Horaires */}
        <div className="mt-5">
          <Horaires />
        </div>

        {/* Home-screen guide */}
        <div className="mt-5 bg-neutral-900/60 border border-neutral-800 rounded-2xl p-4 text-neutral-300">
          <p className="text-sm font-semibold text-white">{t('📌 Gardez votre carte à portée de main')}</p>
          <ol className="mt-2 space-y-1.5 text-xs leading-relaxed list-decimal list-inside text-neutral-400">
            <li>{t('Sur iPhone : bouton')} <span className="text-white font-medium">{t('Partager ⬆️')}</span> {t('→')} <span className="text-white font-medium">{t("« Sur l'écran d'accueil »")}</span></li>
            <li>{t('Sur Android : menu')} <span className="text-white font-medium">⋮</span> {t('→')} <span className="text-white font-medium">{t("« Ajouter à l'écran d'accueil »")}</span></li>
            <li>{t("Une icône avec notre logo apparaît : votre carte s'ouvre comme une app !")}</li>
          </ol>
        </div>

      </div>
    </main>
  )
}
