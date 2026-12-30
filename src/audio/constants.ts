import type {
  EqBandMeta,
  EqGains,
  ReverbSpace,
  SpatialPattern,
  SpatialPreset,
  SpatialSettings,
  TrackItem,
} from '../types/audio';

export const EQ_BANDS: EqBandMeta[] = [
  { id: 'sub', label: 'Sub', freqLabel: '60 Hz', frequency: 60, type: 'lowshelf' },
  { id: 'bass', label: 'Bass', freqLabel: '230 Hz', frequency: 230, type: 'peaking' },
  { id: 'mid', label: 'Mid', freqLabel: '910 Hz', frequency: 910, type: 'peaking' },
  { id: 'presence', label: 'Vocal', freqLabel: '3.6 kHz', frequency: 3600, type: 'peaking' },
  { id: 'air', label: 'Air', freqLabel: '12 kHz', frequency: 12000, type: 'highshelf' },
];

export const DEFAULT_EQ: EqGains = {
  sub: 2,
  bass: 1,
  mid: 0,
  presence: 1.5,
  air: 2,
};

export const DEFAULT_SPATIAL: SpatialSettings = {
  enabled: true,
  pattern: 'helix',
  speedRpm: 6.0,
  radius: 2.8,
  elevationDepth: 2.0,
  reverbMix: 0.36,
  reverbSpace: 'concert',
  echoMix: 0.16,
  immersion: 0.92,
  bassBoost: 4.0,
  manualX: 0.5,
  manualZ: -0.6,
  manualY: 0.25,
  reverse: false,
};

export const SPATIAL_PATTERNS: Array<{
  id: SpatialPattern;
  label: string;
  hint: string;
}> = [
  { id: 'helix', label: 'Helix', hint: '360° orbit with overhead lift' },
  { id: 'circle', label: 'Orbit', hint: 'Smooth horizontal surround circle' },
  { id: 'figure8', label: 'Figure 8', hint: 'Cross-ear infinity sweep' },
  { id: 'pendulum', label: 'Arc', hint: 'Wide left-right stereo swing' },
  { id: 'breathing', label: 'Pulse', hint: 'Close-to-far radial zoom' },
];

export const REVERB_SPACES: Array<{
  id: ReverbSpace;
  label: string;
  durationSec: number;
  decay: number;
  preDelaySec: number;
  damping: number;
}> = [
  { id: 'studio', label: 'Studio', durationSec: 1.1, decay: 3.2, preDelaySec: 0.012, damping: 0.55 },
  { id: 'concert', label: 'Concert Hall', durationSec: 2.5, decay: 2.3, preDelaySec: 0.028, damping: 0.42 },
  { id: 'cathedral', label: 'Cathedral', durationSec: 4.2, decay: 1.7, preDelaySec: 0.045, damping: 0.3 },
  { id: 'tunnel', label: 'Deep Tunnel', durationSec: 3.1, decay: 2.0, preDelaySec: 0.036, damping: 0.65 },
  { id: 'openair', label: 'Open Air', durationSec: 1.6, decay: 2.9, preDelaySec: 0.018, damping: 0.7 },
];

export const BUILT_IN_PRESETS: SpatialPreset[] = [
  {
    id: 'preset-16d-helix',
    name: '16D Studio Orbit',
    description: 'Elevated helical orbit inside a warm concert hall with balanced clarity.',
    isCustom: false,
    spatial: { ...DEFAULT_SPATIAL },
    eq: { ...DEFAULT_EQ },
  },
  {
    id: 'preset-8d-classic',
    name: '8D Classic Sweep',
    description: 'Iconic smooth circular panning around the head with deep hall reverb.',
    isCustom: false,
    spatial: {
      enabled: true,
      pattern: 'circle',
      speedRpm: 7.0,
      radius: 2.8,
      elevationDepth: 0.4,
      reverbMix: 0.42,
      reverbSpace: 'concert',
      echoMix: 0.14,
      immersion: 0.95,
      bassBoost: 2.5,
      manualX: 0,
      manualZ: -0.8,
      manualY: 0,
      reverse: false,
    },
    eq: { sub: 1.5, bass: 1, mid: 0, presence: 2, air: 2.5 },
  },
  {
    id: 'preset-infinity-weave',
    name: 'Infinity Cross-Ear',
    description: 'Binaural figure-eight motion sweeping closely behind both ears.',
    isCustom: false,
    spatial: {
      enabled: true,
      pattern: 'figure8',
      speedRpm: 7.5,
      radius: 2.4,
      elevationDepth: 1.6,
      reverbMix: 0.3,
      reverbSpace: 'studio',
      echoMix: 0.22,
      immersion: 1.0,
      bassBoost: 3,
      manualX: 0,
      manualZ: -0.7,
      manualY: 0,
      reverse: false,
    },
    eq: { sub: 2, bass: 1.5, mid: -0.5, presence: 2, air: 3 },
  },
  {
    id: 'preset-bass-tunnel',
    name: 'Bass Tunnel',
    description: 'Heavy low-end pulse zooming close and far through an echoing chamber.',
    isCustom: false,
    spatial: {
      enabled: true,
      pattern: 'breathing',
      speedRpm: 5.0,
      radius: 3.1,
      elevationDepth: 1.4,
      reverbMix: 0.52,
      reverbSpace: 'tunnel',
      echoMix: 0.28,
      immersion: 0.95,
      bassBoost: 7.5,
      manualX: 0,
      manualZ: -0.7,
      manualY: 0,
      reverse: false,
    },
    eq: { sub: 5.5, bass: 4, mid: -1, presence: 0.5, air: 1.5 },
  },
  {
    id: 'preset-cathedral',
    name: 'Sacred Cathedral',
    description: 'Slow meditative orbit suspended overhead in expansive stone acoustics.',
    isCustom: false,
    spatial: {
      enabled: true,
      pattern: 'helix',
      speedRpm: 3.2,
      radius: 3.6,
      elevationDepth: 2.8,
      reverbMix: 0.62,
      reverbSpace: 'cathedral',
      echoMix: 0.2,
      immersion: 0.85,
      bassBoost: 2,
      manualX: 0,
      manualZ: -0.8,
      manualY: 0.5,
      reverse: false,
    },
    eq: { sub: 1, bass: 0.5, mid: 0.5, presence: 1, air: 3.5 },
  },
  {
    id: 'preset-night-focus',
    name: 'Late Night Arc',
    description: 'Gentle front-stage stereo pendulum with intimate room warmth.',
    isCustom: false,
    spatial: {
      enabled: true,
      pattern: 'pendulum',
      speedRpm: 3.5,
      radius: 2.0,
      elevationDepth: 0.6,
      reverbMix: 0.22,
      reverbSpace: 'studio',
      echoMix: 0.1,
      immersion: 0.75,
      bassBoost: 1.5,
      manualX: 0,
      manualZ: -0.8,
      manualY: 0,
      reverse: false,
    },
    eq: { sub: 1, bass: 1.5, mid: 0.5, presence: 0.5, air: 1 },
  },
];

export const BUILT_IN_TRACKS: TrackItem[] = [
  {
    id: 'track-midnight-monsoon',
    title: 'Midnight Monsoon',
    artist: 'Aura Sessions',
    album: 'Nocturne Chambers',
    category: 'Ambient',
    bpm: 78,
    musicalKey: 'D Minor',
    duration: 48,
    motif: 'monsoon',
    sourceType: 'synth',
  },
  {
    id: 'track-amber-raga',
    title: 'Amber Courtyard',
    artist: 'Devika & Ensemble',
    album: 'Dusk Raag',
    category: 'Raga',
    bpm: 72,
    musicalKey: 'C Yaman',
    duration: 48,
    motif: 'raga',
    sourceType: 'synth',
  },
  {
    id: 'track-orbital-drift',
    title: 'Orbital Drift',
    artist: 'Karan Mehta',
    album: 'Spatial Studies',
    category: 'Electronic',
    bpm: 108,
    musicalKey: 'A Minor',
    duration: 48,
    motif: 'orbital',
    sourceType: 'synth',
  },
  {
    id: 'track-velvet-horizon',
    title: 'Velvet Horizon',
    artist: 'Solis Acoustic',
    album: 'Tidal Glass',
    category: 'Ambient',
    bpm: 64,
    musicalKey: 'F Major',
    duration: 48,
    motif: 'horizon',
    sourceType: 'synth',
  },
  {
    id: 'track-analog-pulse',
    title: 'Analog Pulse',
    artist: 'Signal Foundry',
    album: 'Warm Filament',
    category: 'Electronic',
    bpm: 118,
    musicalKey: 'E Minor',
    duration: 48,
    motif: 'analog',
    sourceType: 'synth',
  },
];

export const WALLPAPERS: Array<{
  id: 'aurora' | 'dusk' | 'ocean' | 'obsidian';
  label: string;
  swatch: string;
}> = [
  { id: 'aurora', label: 'Aurora', swatch: 'linear-gradient(135deg, #0D1F26, #1B4242, #D89448)' },
  { id: 'dusk', label: 'Warm Dusk', swatch: 'linear-gradient(135deg, #1B1316, #4C2A24, #E09145)' },
  { id: 'ocean', label: 'Deep Sea', swatch: 'linear-gradient(135deg, #0B1524, #143659, #4D88A8)' },
  { id: 'obsidian', label: 'Obsidian', swatch: 'linear-gradient(135deg, #0C0C0F, #1F1F26, #3A342C)' },
];

export const STORAGE_KEYS = {
  favorites: 'aura16d_favorites_v1',
  customPresets: 'aura16d_custom_presets_v1',
  spatial: 'aura16d_spatial_v1',
  eq: 'aura16d_eq_v1',
  volume: 'aura16d_volume_v1',
  activePresetId: 'aura16d_active_preset_v1',
  wallpaper: 'aura16d_wallpaper_v1',
} as const;
