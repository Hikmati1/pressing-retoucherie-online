'use client'

// T127 : écran d'erreur en français, à la place du message anglais « Application error »
// Quand une page plante côté navigateur (ex. vieille version gardée en mémoire par le
// navigateur après une mise à jour du site), ce grand bouton recharge tout et répare.
export default function GlobalError({ error: _error }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="fr">
      <body style={{ margin: 0, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F7F3EA', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
        <div style={{ textAlign: 'center', padding: 24, maxWidth: 440 }}>
          <p style={{ fontSize: 46, margin: 0 }} aria-hidden="true">🔧</p>
          <h1 style={{ color: '#0F3D2E', fontSize: 22, margin: '10px 0 6px' }}>Oups — petit souci d&apos;affichage</h1>
          <p style={{ color: '#555', fontSize: 15, lineHeight: 1.5, margin: '0 0 20px' }}>
            La page n&apos;a pas réussi à se charger complètement.<br />
            Appuyez sur le bouton : ça règle le problème dans la plupart des cas.
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{ background: '#0F3D2E', color: '#fff', border: 0, borderRadius: 999, padding: '14px 28px', fontSize: 16, fontWeight: 700, minHeight: 48, cursor: 'pointer', boxShadow: '0 2px 10px rgba(15,61,46,.25)' }}
          >
            🔄 Actualiser la page
          </button>
          <p style={{ color: '#888', fontSize: 13, marginTop: 16 }}>
            Ça ne marche toujours pas ?{' '}
            <a href="/" style={{ color: '#0F3D2E', fontWeight: 700 }} onClick={(e) => { e.preventDefault(); window.location.href = '/' }}>
              Revenir à l&apos;accueil
            </a>
          </p>
        </div>
      </body>
    </html>
  )
}
