'use client'
import { useEffect, useState } from 'react'

/**
 * T135 : bloc « Installer comme application » de l'écran de connexion admin.
 * - Enregistre le service worker (requis pour l'installation Android/Chrome).
 * - Chrome/Android : bouton natif « Installer l'application » (beforeinstallprompt).
 * - iPhone/iPad : instructions « Partager → Sur l'écran d'accueil ».
 * - Masqué si l'app tourne déjà en mode autonome (déjà installée).
 */
export default function InstalleApp() {
  const [promptInstall, setPromptInstall] = useState<any>(null)
  const [cache, setCache] = useState(true)
  const [ios, setIos] = useState(false)

  useEffect(() => {
    const dejaInstallee =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true
    if (dejaInstallee) { setCache(false); return }

    const ua = navigator.userAgent
    const touchMac = /Macintosh/.test(ua) && (navigator as any).maxTouchPoints > 1
    setIos(/iPhone|iPad|iPod/i.test(ua) || touchMac)

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
    const onPrompt = (e: Event) => { e.preventDefault(); setPromptInstall(e) }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  if (!cache) return null

  const installer = async () => {
    if (!promptInstall) return
    promptInstall.prompt()
    await promptInstall.userChoice
    setPromptInstall(null)
  }

  return (
    <div className="mt-4 border border-[#C9A24B]/40 bg-[#F7F3EA] rounded-xl p-3 text-center">
      <p className="text-xs font-bold text-[#0F3D2E] mb-1.5">📲 Utilisez l'admin comme une application</p>
      {promptInstall && (
        <button onClick={installer} className="w-full bg-[#0F3D2E] text-[#C9A24B] font-semibold rounded-lg py-2 mb-1.5 text-sm">
          Installer l'application
        </button>
      )}
      {ios ? (
        <p className="text-[11px] leading-snug text-neutral-600">
          Sur iPhone : touchez <b>Partager</b> <span aria-hidden>⬆️</span> en bas de Safari, puis{' '}
          <b>« Sur l'écran d'accueil »</b>. L'icône verte « Admin » apparaîtra sur votre téléphone.
        </p>
      ) : (
        !promptInstall && (
          <p className="text-[11px] leading-snug text-neutral-600">
            Menu du navigateur (⋮) → <b>« Installer l'application »</b> ou{' '}
            <b>« Ajouter à l'écran d'accueil »</b>.
          </p>
        )
      )}
    </div>
  )
}
