'use client'
import { useLangue, type Langue } from '../lib/langue'

/**
 * Sélecteur de langue à 2 drapeaux, partagé par toutes les pages publiques.
 * 🇫🇷 et 🇬🇧 côte à côte : le drapeau de la langue active est entouré d'or,
 * l'autre est estompé — un clic direct sur un drapeau change la langue.
 * Le choix est mémorisé dans le navigateur (localStorage) et réappliqué
 * à chaque visite, sur toutes les pages qui utilisent le même dictionnaire.
 */
export default function BoutonLangue({ className = '' }: { className?: string }) {
  const { langue, choisir } = useLangue()
  const drapeaux: { l: Langue; drapeau: string; nom: string }[] = [
    { l: 'fr', drapeau: '🇫🇷', nom: 'Français' },
    { l: 'en', drapeau: '🇬🇧', nom: 'English' },
  ]
  return (
    <div className={`flex items-center gap-1 shrink-0 ${className}`} role="group" aria-label={langue === 'fr' ? 'Choix de la langue' : 'Language selection'}>
      {drapeaux.map(({ l, drapeau, nom }) => {
        const actif = langue === l
        return (
          <button
            key={l}
            type="button"
            onClick={() => { if (!actif) choisir(l) }}
            aria-pressed={actif}
            aria-label={langue === 'fr' ? (actif ? `Français (langue actuelle)` : `Passer en English`) : (actif ? `English (current language)` : `Switch to Français`)}
            className={`no-underline shrink-0 cursor-pointer rounded-full text-base sm:text-lg w-8 h-8 sm:w-9 sm:h-9 leading-none flex items-center justify-center transition ${actif ? 'ring-2 ring-[#C9A24B] bg-[#C9A24B]/20 shadow-sm' : 'opacity-55 hover:opacity-100'}`}
          >
            <span aria-hidden="true">{drapeau}</span>
          </button>
        )
      })}
    </div>
  )
}
