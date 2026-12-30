import type { CoverMotif } from '../types/audio';

interface CoverArtProps {
  motif: CoverMotif;
  title: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CoverArtProps['size']>, string> = {
  sm: 'w-10 h-10 rounded-md',
  md: 'w-12 h-12 rounded-lg',
  lg: 'w-20 h-20 rounded-xl',
  xl: 'w-40 h-40 sm:w-48 sm:h-48 lg:w-52 lg:h-52 rounded-2xl shadow-2xl shadow-black/55',
};

export function CoverArt({ motif, title, size = 'md', className = '' }: CoverArtProps) {
  const initials = title
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-[#141418] border border-[#26262E] ${SIZE_CLASSES[size]} ${className}`}
      aria-hidden="true"
    >
      {motif === 'monsoon' && (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <defs>
            <linearGradient id="cg-monsoon" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#12151C" />
              <stop offset="100%" stopColor="#261C12" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill="url(#cg-monsoon)" />
          <circle cx="68" cy="48" r="14" fill="#E09145" fillOpacity="0.28" />
          <circle cx="34" cy="60" r="10" fill="#E09145" fillOpacity="0.18" />
          <circle cx="54" cy="54" r="6" fill="#F4C795" fillOpacity="0.45" />
          <g stroke="#E09145" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round">
            <line x1="18" y1="12" x2="14" y2="34" />
            <line x1="36" y1="22" x2="31" y2="48" />
            <line x1="56" y1="8" x2="50" y2="32" />
            <line x1="78" y1="18" x2="72" y2="44" />
            <line x1="28" y1="68" x2="23" y2="90" />
            <line x1="66" y1="66" x2="61" y2="92" />
            <line x1="84" y1="54" x2="80" y2="74" />
          </g>
        </svg>
      )}

      {motif === 'raga' && (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <defs>
            <linearGradient id="cg-raga" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#191620" />
              <stop offset="100%" stopColor="#2E2014" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill="url(#cg-raga)" />
          <polygon points="0,100 58,28 100,28 100,100" fill="#E09145" fillOpacity="0.16" />
          <path
            d="M28 100 V54 A22 22 0 0 1 72 54 V100 Z"
            fill="#141418"
            stroke="#E09145"
            strokeOpacity="0.55"
            strokeWidth="1.4"
          />
          <circle cx="50" cy="64" r="6" fill="#E09145" fillOpacity="0.8" />
          <line x1="16" y1="84" x2="84" y2="84" stroke="#F4F3F0" strokeOpacity="0.14" strokeWidth="1" />
        </svg>
      )}

      {motif === 'orbital' && (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <rect width="100" height="100" fill="#101014" />
          <g fill="none" strokeLinecap="round">
            <ellipse cx="50" cy="52" rx="38" ry="20" stroke="#E09145" strokeOpacity="0.3" strokeWidth="2.5" />
            <ellipse cx="50" cy="52" rx="28" ry="14" stroke="#F4F3F0" strokeOpacity="0.22" strokeWidth="1.8" />
            <ellipse cx="50" cy="52" rx="18" ry="9" stroke="#E09145" strokeOpacity="0.7" strokeWidth="2.2" />
            <ellipse cx="50" cy="52" rx="8" ry="4" stroke="#F4F3F0" strokeOpacity="0.8" strokeWidth="1.5" />
          </g>
          <circle cx="78" cy="48" r="3" fill="#E09145" />
        </svg>
      )}

      {motif === 'horizon' && (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <defs>
            <linearGradient id="cg-hor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#141820" />
              <stop offset="48%" stopColor="#3B2A1C" />
              <stop offset="53%" stopColor="#E09145" stopOpacity="0.7" />
              <stop offset="58%" stopColor="#181920" />
              <stop offset="100%" stopColor="#0D0D11" />
            </linearGradient>
          </defs>
          <rect width="100" height="100" fill="url(#cg-hor)" />
          <g stroke="#E09145" strokeOpacity="0.28" strokeWidth="1">
            <line x1="20" y1="62" x2="80" y2="62" />
            <line x1="28" y1="70" x2="72" y2="70" />
            <line x1="36" y1="78" x2="64" y2="78" />
            <line x1="42" y1="86" x2="58" y2="86" />
          </g>
        </svg>
      )}

      {motif === 'analog' && (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <rect width="100" height="100" fill="#121216" />
          <circle cx="38" cy="54" r="24" fill="#1A1A20" stroke="#3D3D4A" strokeWidth="1.5" />
          <circle cx="38" cy="54" r="18" fill="#141418" stroke="#F4F3F0" strokeOpacity="0.18" strokeWidth="1" />
          <line x1="38" y1="54" x2="49" y2="41" stroke="#E09145" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="69" y="28" width="16" height="48" rx="8" fill="#191920" stroke="#3D3D4A" strokeWidth="1.2" />
          <ellipse cx="77" cy="58" rx="5" ry="11" fill="#E09145" fillOpacity="0.55" />
          <rect x="74" y="48" width="6" height="20" rx="2" fill="#F4C795" fillOpacity="0.45" />
        </svg>
      )}

      {motif === 'upload' && (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1B1B22] via-[#221912] to-[#121216]">
          <span className="font-display font-semibold tracking-tight text-[#E09145] text-sm">
            {initials || 'AU'}
          </span>
        </div>
      )}
    </div>
  );
}
