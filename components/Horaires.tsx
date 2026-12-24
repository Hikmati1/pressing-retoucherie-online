'use client'
import { useEffect, useState } from 'react'
import { useLangue } from '../lib/langue'

const HORAIRES = [
  { jour: 'Lundi',    ouvert: true,  debut: '08:30', fin: '18:30' },
  { jour: 'Mardi',    ouvert: true,  debut: '08:30', fin: '18:30' },
  { jour: 'Mercredi', ouvert: true,  debut: '09:00', fin: '18:30' },
  { jour: 'Jeudi',    ouvert: true,  debut: '08:30', fin: '18:30' },
  { jour: 'Vendredi', ouvert: true,  debut: '09:00', fin: '18:30' },
  { jour: 'Samedi',   ouvert: true,  debut: '09:30', fin: '18:30' },
  { jour: 'Dimanche', ouvert: false, debut: '',      fin: '' },
]

const MIN = (t: string) => parseInt(t.slice(0, 2)) * 60 + parseInt(t.slice(3, 5))
const IDX: Record<string, number> = { Sun: 6, Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5 }

// Statut brut SANS texte final : la phrase est assemblée au rendu avec t()
// pour que la bascule français/anglais la traduise instantanément.
type Statut =
  | { genre: 'ouvert'; heure: string }
  | { genre: 'aujourdhui'; heure: string }
  | { genre: 'demain'; heure: string }
  | { genre: 'jour'; jour: string; heure: string }
  | { genre: 'ferme' }

function statut(): Statut {
  const jourEn = new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris', weekday: 'short' })
  const idx = IDX[jourEn]
  const mins = MIN(new Date().toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hour12: false }))
  const auj = HORAIRES[idx]
  if (auj.ouvert && mins >= MIN(auj.debut) && mins < MIN(auj.fin))
    return { genre: 'ouvert', heure: auj.fin }
  if (auj.ouvert && mins < MIN(auj.debut))
    return { genre: 'aujourdhui', heure: auj.debut }
  for (let i = 1; i <= 7; i++) {
    const p = HORAIRES[(idx + i) % 7]
    if (p.ouvert)
      return i === 1 ? { genre: 'demain', heure: p.debut } : { genre: 'jour', jour: p.jour, heure: p.debut }
  }
  return { genre: 'ferme' }
}

function texteStatut(s: Statut, t: (x: string) => string): string {
  if (s.genre === 'ouvert') return `${t('Ouvert — ferme à')} ${s.heure}`
  if (s.genre === 'aujourdhui') return `${t("Fermé — ouvre aujourd'hui à")} ${s.heure}`
  if (s.genre === 'demain') return `${t('Fermé — ouvre demain à')} ${s.heure}`
  if (s.genre === 'jour') return `${t('Fermé — ouvre')} ${t(s.jour)} ${t('à')} ${s.heure}`
  return t('Fermé')
}

export default function Horaires() {
  const { t } = useLangue()
  const [s, setS] = useState<Statut | null>(null)
  const [auj, setAuj] = useState(-1)
  useEffect(() => {
    setS(statut())
    setAuj(IDX[new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris', weekday: 'short' })])
    const t = setInterval(() => setS(statut()), 60000)
    return () => clearInterval(t)
  }, [])

  return (
    <div className="rounded-2xl bg-[#0F3D2E] border border-[#C9A24B]/30 p-4 text-[#E8E2D5]">
      <p className="text-sm font-semibold text-white">{t("⏰ Horaires d'ouverture")}</p>
      {s && (
        <p className={`mt-1 text-sm font-semibold ${s.genre === 'ouvert' ? 'text-green-400' : 'text-red-400'}`}>
          {s.genre === 'ouvert' ? '🟢' : '🔴'} {texteStatut(s, t)}
        </p>
      )}
      <ul className="mt-3 space-y-1 text-xs">
        {HORAIRES.map((h, i) => (
          <li key={h.jour} className={`flex justify-between ${i === auj ? 'text-amber-400 font-semibold' : ''}`}>
            <span>{t(h.jour)}{i === auj ? ` ${t('(auj.)')}` : ''}</span>
            <span>{h.ouvert ? `${h.debut} – ${h.fin}` : t('Fermé')}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 pt-3 border-t border-white/10 text-xs">
        {t('💳 Paiements acceptés :')} <span className="text-white font-semibold">{t('espèces · carte bancaire')}</span>
      </p>
    </div>
  )
}
