import type { WallpaperId } from '../types/audio';

interface WallpaperBackdropProps {
  wallpaper: WallpaperId;
}

/**
 * Full-bleed atmospheric studio wallpaper with subtle grain and measured readability scrims.
 */
export function WallpaperBackdrop({ wallpaper }: WallpaperBackdropProps) {
  return (
    <div
      data-wallpaper={wallpaper}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
    >
      {wallpaper === 'aurora' && (
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              'radial-gradient(ellipse 80% 55% at 18% 18%, rgba(34, 108, 104, 0.55) 0%, transparent 65%), radial-gradient(ellipse 65% 50% at 84% 26%, rgba(224, 145, 69, 0.28) 0%, transparent 65%), radial-gradient(ellipse 90% 60% at 50% 100%, rgba(16, 44, 56, 0.72) 0%, transparent 70%), linear-gradient(160deg, #071014 0%, #0C1A20 48%, #101216 100%)',
          }}
        >
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="w-full h-full opacity-45">
            <defs>
              <linearGradient id="wp-aur-wave" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#1D6E6B" stopOpacity="0" />
                <stop offset="45%" stopColor="#2B8F85" stopOpacity="0.45" />
                <stop offset="80%" stopColor="#E09145" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#E09145" stopOpacity="0" />
              </linearGradient>
              <filter id="wp-aur-blur">
                <feGaussianBlur stdDeviation="36" />
              </filter>
            </defs>
            <path
              d="M-80 280 C240 120, 560 410, 920 210 C1180 70, 1340 260, 1540 170"
              fill="none"
              stroke="url(#wp-aur-wave)"
              strokeWidth="120"
              filter="url(#wp-aur-blur)"
            />
            <path
              d="M-60 660 C280 510, 660 760, 1020 560 C1240 440, 1390 610, 1560 520"
              fill="none"
              stroke="url(#wp-aur-wave)"
              strokeWidth="90"
              opacity="0.6"
              filter="url(#wp-aur-blur)"
            />
          </svg>
        </div>
      )}

      {wallpaper === 'dusk' && (
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              'radial-gradient(ellipse 75% 50% at 25% 22%, rgba(168, 72, 48, 0.42) 0%, transparent 65%), radial-gradient(ellipse 70% 55% at 78% 72%, rgba(224, 145, 69, 0.34) 0%, transparent 68%), linear-gradient(155deg, #120B0D 0%, #241416 45%, #16100E 100%)',
          }}
        >
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="w-full h-full opacity-35">
            <defs>
              <linearGradient id="wp-dusk-band" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E09145" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#1A0E10" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M0 560 Q360 490 720 545 T1440 505 L1440 900 L0 900 Z" fill="url(#wp-dusk-band)" />
            <path d="M0 680 Q400 620 820 670 T1440 640 L1440 900 L0 900 Z" fill="#0E090B" fillOpacity="0.72" />
          </svg>
        </div>
      )}

      {wallpaper === 'ocean' && (
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              'radial-gradient(ellipse 75% 50% at 70% 18%, rgba(56, 132, 178, 0.4) 0%, transparent 65%), radial-gradient(ellipse 65% 50% at 22% 76%, rgba(28, 78, 128, 0.45) 0%, transparent 65%), linear-gradient(165deg, #070E18 0%, #0D1E32 52%, #09121D 100%)',
          }}
        >
          <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="w-full h-full opacity-35">
            <defs>
              <filter id="wp-sea-blur">
                <feGaussianBlur stdDeviation="28" />
              </filter>
            </defs>
            <path
              d="M-60 400 Q340 240 760 420 T1520 340"
              fill="none"
              stroke="#57A2CC"
              strokeWidth="85"
              strokeOpacity="0.28"
              filter="url(#wp-sea-blur)"
            />
            <path
              d="M-80 650 Q380 540 820 670 T1520 590"
              fill="none"
              stroke="#2C6C9B"
              strokeWidth="95"
              strokeOpacity="0.32"
              filter="url(#wp-sea-blur)"
            />
          </svg>
        </div>
      )}

      {wallpaper === 'obsidian' && (
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background:
              'radial-gradient(ellipse 60% 45% at 30% 25%, rgba(224, 145, 69, 0.14) 0%, transparent 65%), radial-gradient(ellipse 55% 45% at 75% 75%, rgba(120, 118, 130, 0.12) 0%, transparent 65%), linear-gradient(160deg, #0A0A0D 0%, #121216 50%, #0B0B0E 100%)',
          }}
        />
      )}

      {/* Subtle architectural dark veil for WCAG AA legibility across every wallpaper */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(8, 10, 13, 0.42) 0%, rgba(8, 10, 13, 0.56) 55%, rgba(8, 10, 13, 0.82) 100%)',
        }}
      />
    </div>
  );
}
