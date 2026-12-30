import { computeStereoPan } from '../audio/spatialMath';
import type { SpatialPosition, SpatialSettings } from '../types/audio';

interface SpatialMotionStripProps {
  spatial: SpatialSettings;
  position: SpatialPosition;
  isPlaying: boolean;
}

/**
 * Non-interactive linear 16D motion telemetry strip (no circle or touch drag).
 * Displays live ear-to-ear stereo sweep, front/rear depth phase, and elevation lift.
 */
export function SpatialMotionStrip({
  spatial,
  position,
  isPlaying,
}: SpatialMotionStripProps) {
  const immersion = spatial.immersion ?? 0.92;
  const pan = spatial.enabled ? computeStereoPan(position.x, spatial.radius, immersion) : 0;
  const panPct = 50 + pan * 46; // keep marker neatly inside track bounds

  const depthNorm = spatial.enabled
    ? Math.max(-1, Math.min(1, position.z / Math.max(0.6, spatial.radius)))
    : -0.5;
  const depthPct = 50 + depthNorm * 46; // -1 front (left), +1 rear (right)

  const elevMax = Math.max(1, spatial.elevationDepth);
  const elevNorm = spatial.enabled ? Math.max(-1, Math.min(1, position.y / elevMax)) : 0;
  const elevPct = 50 + elevNorm * 46;

  const panLabel =
    Math.abs(pan) < 0.04
      ? 'Center'
      : pan < 0
        ? `Left ${Math.round(Math.abs(pan) * 100)}%`
        : `Right ${Math.round(Math.abs(pan) * 100)}%`;

  const depthLabel =
    Math.abs(depthNorm) < 0.12 ? 'Beside' : depthNorm < 0 ? 'Front' : 'Behind';

  const elevLabel =
    Math.abs(position.elevationDeg) < 6
      ? 'Level'
      : position.elevationDeg > 0
        ? `Overhead +${position.elevationDeg}°`
        : `Below ${position.elevationDeg}°`;

  return (
    <div
      data-testid="spatial-motion-strip"
      aria-label="Live 16D spatial motion readout"
      className="space-y-3.5 py-4 border-y border-white/10"
    >
      {/* Ear-to-Ear Stereo Sweep */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#C5C4CD]">Ear-to-Ear Pan</span>
          <span className="font-mono tabular-nums text-[#F4F3F0]">{panLabel}</span>
        </div>
        <div className="relative h-1.5 bg-white/12 overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute top-0 bottom-0 w-px left-1/2 bg-white/25"
          />
          <div
            aria-hidden="true"
            className="absolute top-0 bottom-0 bg-[#E09145]/45 transition-[left,width] duration-75"
            style={{
              left: `${Math.min(50, panPct)}%`,
              width: `${Math.abs(panPct - 50)}%`,
            }}
          />
          <div
            aria-hidden="true"
            className={`absolute top-0 bottom-0 w-2 -translate-x-1/2 transition-[left] duration-75 ${
              spatial.enabled && isPlaying ? 'bg-[#F4F3F0]' : 'bg-[#E09145]'
            }`}
            style={{ left: `${panPct}%` }}
          />
        </div>
        <div className="flex justify-between font-mono text-[10px] text-[#9A99A3]">
          <span>L</span>
          <span>Center</span>
          <span>R</span>
        </div>
      </div>

      {/* Front / Rear & Elevation compact twin meters */}
      <div className="grid grid-cols-2 gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#9A99A3]">Depth</span>
            <span className="font-mono tabular-nums text-[#F4F3F0]">{depthLabel}</span>
          </div>
          <div className="relative h-1 bg-white/12">
            <div
              aria-hidden="true"
              className="absolute top-0 bottom-0 w-px left-1/2 bg-white/25"
            />
            <div
              aria-hidden="true"
              className="absolute -top-0.5 -bottom-0.5 w-1.5 -translate-x-1/2 bg-[#E09145] transition-[left] duration-75"
              style={{ left: `${depthPct}%` }}
            />
          </div>
          <div className="flex justify-between font-mono text-[10px] text-[#8E8D96]">
            <span>Front</span>
            <span>Rear</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#9A99A3]">Height</span>
            <span className="font-mono tabular-nums text-[#F4F3F0]">{elevLabel}</span>
          </div>
          <div className="relative h-1 bg-white/12">
            <div
              aria-hidden="true"
              className="absolute top-0 bottom-0 w-px left-1/2 bg-white/25"
            />
            <div
              aria-hidden="true"
              className="absolute -top-0.5 -bottom-0.5 w-1.5 -translate-x-1/2 bg-[#E09145] transition-[left] duration-75"
              style={{ left: `${elevPct}%` }}
            />
          </div>
          <div className="flex justify-between font-mono text-[10px] text-[#8E8D96]">
            <span>Low</span>
            <span>High</span>
          </div>
        </div>
      </div>
    </div>
  );
}
