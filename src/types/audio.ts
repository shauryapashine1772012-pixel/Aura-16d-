export type SpatialPattern =
  | 'circle'
  | 'figure8'
  | 'helix'
  | 'pendulum'
  | 'breathing'
  | 'manual';

export type ReverbSpace =
  | 'studio'
  | 'concert'
  | 'cathedral'
  | 'tunnel'
  | 'openair';

export type TrackCategory = 'Ambient' | 'Raga' | 'Electronic' | 'Uploaded';

export type CoverMotif = 'monsoon' | 'raga' | 'orbital' | 'horizon' | 'analog' | 'upload';

export type RepeatMode = 'off' | 'all' | 'one';

export type EqBandId = 'sub' | 'bass' | 'mid' | 'presence' | 'air';

export type EqGains = Record<EqBandId, number>;

export interface EqBandMeta {
  id: EqBandId;
  label: string;
  freqLabel: string;
  frequency: number;
  type: BiquadFilterType;
}

export interface SpatialSettings {
  enabled: boolean;
  pattern: SpatialPattern;
  /** Orbit speed in revolutions per minute (0.5 to 24). */
  speedRpm: number;
  /** Orbit radius in meters (0.6 to 5.0). */
  radius: number;
  /** Vertical elevation depth in meters (0 to 3.5). */
  elevationDepth: number;
  /** Wet mix of room reverb (0 to 0.85). */
  reverbMix: number;
  /** Acoustic impulse response environment. */
  reverbSpace: ReverbSpace;
  /** Subtle cross-ear delay shimmer (0 to 0.45). */
  echoMix: number;
  /** Live 16D binaural immersion & ear-to-ear sweep strength (0 to 1). */
  immersion: number;
  /** Dedicated sub-bass boost in dB (0 to 12). */
  bassBoost: number;
  /** Manual normalized X position (-1 to 1) when pattern is 'manual'. */
  manualX: number;
  /** Manual normalized Z position (-1 to 1) when pattern is 'manual'. */
  manualZ: number;
  /** Manual vertical offset (-1 to 1) when pattern is 'manual'. */
  manualY: number;
  /** Reverse orbit direction. */
  reverse: boolean;
}

export interface SpatialPosition {
  x: number;
  y: number;
  z: number;
  azimuthDeg: number;
  elevationDeg: number;
  distance: number;
}

export interface TrackItem {
  id: string;
  title: string;
  artist: string;
  album: string;
  category: TrackCategory;
  bpm: number;
  musicalKey: string;
  duration: number;
  motif: CoverMotif;
  sourceType: 'synth' | 'file';
  fileName?: string;
}

export interface SpatialPreset {
  id: string;
  name: string;
  description: string;
  isCustom: boolean;
  spatial: SpatialSettings;
  eq: EqGains;
}

export interface PlaybackSnapshot {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  phaseRad: number;
  position: SpatialPosition;
}

export type AppView = 'stage' | 'library' | 'presets';

export type WallpaperId = 'aurora' | 'dusk' | 'ocean' | 'obsidian';
