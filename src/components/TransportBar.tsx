import {
  Heart,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatTime } from '../audio/spatialMath';
import type { RepeatMode, TrackItem } from '../types/audio';
import { CoverArt } from './CoverArt';

interface TransportBarProps {
  track: TrackItem;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  isFavorite: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  muted: boolean;
  spatialEnabled: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (seconds: number) => void;
  onToggleFavorite: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onVolumeChange: (v: number) => void;
  onToggleMute: () => void;
  onToggleSpatial: () => void;
}

export function TransportBar({
  track,
  isPlaying,
  currentTime,
  duration,
  isFavorite,
  shuffle,
  repeat,
  volume,
  muted,
  spatialEnabled,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleFavorite,
  onToggleShuffle,
  onCycleRepeat,
  onVolumeChange,
  onToggleMute,
  onToggleSpatial,
}: TransportBarProps) {
  const safeDuration = Math.max(1, duration);
  const progressPct = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));

  return (
    <footer
      aria-label="Audio transport controls"
      className="relative z-20 shrink-0 border-t border-white/10 bg-[#0A0C10]/70 backdrop-blur-xl px-4 sm:px-6 py-2.5 sm:py-3"
    >
      <div className="max-w-[1600px] mx-auto grid grid-cols-1 md:grid-cols-[260px_1fr_240px] items-center gap-3 md:gap-6">
        {/* Left: Active track summary */}
        <div className="hidden md:flex items-center gap-3 min-w-0">
          <CoverArt motif={track.motif} title={track.title} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[#F4F3F0] truncate">{track.title}</p>
            <p className="text-xs text-[#8E8D96] truncate">
              {track.artist}
              <span aria-hidden="true"> · </span>
              {spatialEnabled ? '16D' : 'Stereo'}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-label={isFavorite ? 'Remove current track from favorites' : 'Add current track to favorites'}
            aria-pressed={isFavorite}
            className={`w-9 h-9 flex items-center justify-center rounded-md shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145] ${
              isFavorite ? 'text-[#E09145]' : 'text-[#8E8D96] hover:text-[#F4F3F0]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#E09145]' : ''}`} aria-hidden="true" />
          </button>
        </div>

        {/* Center: Playback buttons & Seek scrubber */}
        <div className="flex flex-col items-center gap-1.5 w-full">
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label="Toggle shuffle"
              aria-pressed={shuffle}
              className={`w-9 h-9 flex items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145] ${
                shuffle ? 'text-[#E09145]' : 'text-[#8E8D96] hover:text-[#F4F3F0]'
              }`}
            >
              <Shuffle className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous track"
              className="w-10 h-10 flex items-center justify-center rounded-md text-[#F4F3F0] hover:bg-[#1B1B21] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145]"
            >
              <SkipBack className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-11 h-11 flex items-center justify-center rounded-full bg-[#E09145] hover:bg-[#EA9F57] text-[#0C0C0E] transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F3F0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#101014]"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-[#0C0C0E]" aria-hidden="true" />
              ) : (
                <Play className="w-5 h-5 fill-[#0C0C0E] translate-x-[1px]" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onNext}
              aria-label="Next track"
              className="w-10 h-10 flex items-center justify-center rounded-md text-[#F4F3F0] hover:bg-[#1B1B21] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145]"
            >
              <SkipForward className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onCycleRepeat}
              aria-label={`Repeat mode: ${repeat}`}
              className={`w-9 h-9 flex items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145] ${
                repeat !== 'off' ? 'text-[#E09145]' : 'text-[#8E8D96] hover:text-[#F4F3F0]'
              }`}
            >
              {repeat === 'one' ? (
                <Repeat1 className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Repeat className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="w-full max-w-xl flex items-center gap-2.5">
            <span className="font-mono text-[11px] tabular-nums text-[#8E8D96] w-9 text-right">
              {formatTime(currentTime)}
            </span>
            <div className="relative flex-1 flex items-center">
              <div className="absolute inset-x-0 h-1 bg-[#26262E] rounded-full pointer-events-none overflow-hidden">
                <div
                  className="h-full bg-[#E09145]"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <label htmlFor="transport-seek" className="sr-only">
                Seek playback position
              </label>
              <input
                id="transport-seek"
                type="range"
                min={0}
                max={safeDuration}
                step={0.1}
                value={Math.min(currentTime, safeDuration)}
                onChange={(e) => onSeek(parseFloat(e.target.value))}
                className="relative z-10 w-full aura-slider bg-transparent"
                style={{ background: 'transparent' }}
              />
            </div>
            <span className="font-mono text-[11px] tabular-nums text-[#8E8D96] w-9">
              {formatTime(safeDuration)}
            </span>
          </div>
        </div>

        {/* Right: Quick 16D toggle & Volume */}
        <div className="hidden md:flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onToggleSpatial}
            aria-pressed={spatialEnabled}
            className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145] ${
              spatialEnabled
                ? 'border-[#E09145]/60 text-[#E09145] bg-[#E09145]/10'
                : 'border-[#34343F] text-[#8E8D96] hover:text-[#F4F3F0]'
            }`}
          >
            {spatialEnabled ? '16D' : 'Stereo'}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted || volume === 0 ? 'Unmute audio' : 'Mute audio'}
            className="w-8 h-8 flex items-center justify-center rounded-md text-[#8E8D96] hover:text-[#F4F3F0] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145]"
          >
            {muted || volume === 0 ? (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <label htmlFor="transport-volume" className="sr-only">
            Master volume
          </label>
          <div className="relative w-24 flex items-center">
            <div className="absolute inset-x-0 h-1 bg-[#26262E] rounded-full pointer-events-none overflow-hidden">
              <div
                className="h-full bg-[#E09145]"
                style={{ width: `${(muted ? 0 : volume) * 100}%` }}
              />
            </div>
            <input
              id="transport-volume"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={muted ? 0 : volume}
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              className="relative z-10 w-full aura-slider"
              style={{ background: 'transparent' }}
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
