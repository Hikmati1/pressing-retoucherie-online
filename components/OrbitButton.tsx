'use client';

interface OrbitButtonProps {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
}

export default function OrbitButton({ children, href, onClick, className = "" }: OrbitButtonProps) {
  const Content = (
    <>
      <style jsx>{`
        @keyframes spin-orbit {
          0% { transform: translate(-50%, -50%) rotate(0deg); }
          100% { transform: translate(-50%, -50%) rotate(360deg); }
        }
        .orbit-btn:hover .orbit-glow {
          animation-duration: 1.2s; /* Accélère nettement au survol */
          filter: drop-shadow(0 0 8px rgba(255, 215, 0, 0.7)); /* Ajoute une lueur dorée visible */
        }
        .orbit-btn:active {
          transform: scale(0.97);
        }
      `}</style>

      {/* 1. La lueur qui tourne : dégradé plus contrasté avec une pointe "or pur" (#FFD700) */}
      <div className="orbit-glow absolute top-1/2 left-1/2 w-[140%] h-[140%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[conic-gradient(from_0deg,transparent_0%,transparent_40%,#C9A24B_75%,#FFD700_100%)] animate-[spin-orbit_3s_linear_infinite] z-0" />

      {/* 2. Le masque intérieur : épaissi à 3px (au lieu de 2px) pour mieux voir l'anneau */}
      <div className="absolute inset-[3px] bg-[#0F3D2E] rounded-full z-10" />

      {/* 3. Le contenu réel du bouton */}
      <span className="relative z-20 flex items-center justify-center gap-2 font-bold text-[#FAF7F0] tracking-wide">
        {children}
      </span>
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`orbit-btn group relative inline-flex items-center justify-center px-6 py-3 rounded-full overflow-hidden transition-transform duration-200 hover:scale-105 ${className}`}
      >
        {Content}
      </a>
    );
  }

  return (
    <button
      onClick={onClick}
      className={`orbit-btn group relative inline-flex items-center justify-center px-6 py-3 rounded-full overflow-hidden transition-transform duration-200 hover:scale-105 ${className}`}
    >
      {Content}
    </button>
  );
}