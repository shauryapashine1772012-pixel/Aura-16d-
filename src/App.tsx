import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Headphones, Play, Pause, SlidersHorizontal, X } from 'lucide-react';
import {
  BUILT_IN_PRESETS,
  BUILT_IN_TRACKS,
  DEFAULT_EQ,
  DEFAULT_SPATIAL,
  REVERB_SPACES,
  STORAGE_KEYS,
  WALLPAPERS,
} from './audio/constants';
import { audioEngine } from './audio/engine';
import {
  stripFileExtension,
  validateAudioFile,
  type LibraryFilter,
} from './audio/spatialMath';
import type {
  AppView,
  EqBandId,
  EqGains,
  PlaybackSnapshot,
  RepeatMode,
  SpatialPreset,
  SpatialSettings,
  TrackItem,
  WallpaperId,
} from './types/audio';
import { readStorage, writeStorage } from './utils/storage';
import { CoverArt } from './components/CoverArt';
import { LibraryPanel } from './components/LibraryPanel';
import { PresetsView } from './components/PresetsView';
import { SpatialMotionStrip } from './components/SpatialMotionStrip';
import { SpatialRack } from './components/SpatialRack';
import { SpectrumBar } from './components/SpectrumBar';
import { TopBar } from './components/TopBar';
import { TransportBar } from './components/TransportBar';
import { WallpaperBackdrop } from './components/WallpaperBackdrop';

interface Notice {
  tone: 'info' | 'error';
  message: string;
}

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const [activeView, setActiveView] = useState<AppView>('stage');
  const [mobileRackOpen, setMobileRackOpen] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const [wallpaper, setWallpaper] = useState<WallpaperId>(() => {
    const saved = readStorage<string>(STORAGE_KEYS.wallpaper, 'aurora');
    return WALLPAPERS.some((w) => w.id === saved) ? (saved as WallpaperId) : 'aurora';
  });

  const [tracks, setTracks] = useState<TrackItem[]>(BUILT_IN_TRACKS);
  const [currentTrackId, setCurrentTrackId] = useState<string>(BUILT_IN_TRACKS[0].id);
  const [searchQuery, setSearchQuery] = useState('');
  const [libraryFilter, setLibraryFilter] = useState<LibraryFilter>('All');

  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => {
    const saved = readStorage<string[]>(STORAGE_KEYS.favorites, ['track-midnight-monsoon']);
    return new Set(Array.isArray(saved) ? saved : []);
  });

  const [customPresets, setCustomPresets] = useState<SpatialPreset[]>(() => {
    const saved = readStorage<SpatialPreset[]>(STORAGE_KEYS.customPresets, []);
    return Array.isArray(saved) ? saved : [];
  });

  const [spatial, setSpatial] = useState<SpatialSettings>(() => {
    const loaded = {
      ...DEFAULT_SPATIAL,
      ...readStorage<Partial<SpatialSettings>>(STORAGE_KEYS.spatial, {}),
    };
    // Ensure automated 16D motion runs smoothly since manual circle touch mode is removed
    if (loaded.pattern === 'manual') {
      loaded.pattern = 'helix';
    }
    return loaded;
  });

  const [eq, setEq] = useState<EqGains>(() => ({
    ...DEFAULT_EQ,
    ...readStorage<Partial<EqGains>>(STORAGE_KEYS.eq, {}),
  }));

  const [activePresetId, setActivePresetId] = useState<string | null>(() =>
    readStorage<string | null>(STORAGE_KEYS.activePresetId, BUILT_IN_PRESETS[0].id),
  );

  const [volume, setVolume] = useState<number>(() =>
    readStorage<number>(STORAGE_KEYS.volume, 0.82),
  );
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('all');
  const [isExporting, setIsExporting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const [playback, setPlayback] = useState<PlaybackSnapshot>(() =>
    audioEngine.getSnapshot(),
  );

  const allPresets = useMemo(
    () => [...BUILT_IN_PRESETS, ...customPresets],
    [customPresets],
  );

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === currentTrackId) ?? tracks[0],
    [tracks, currentTrackId],
  );

  const showNotice = useCallback((message: string, tone: Notice['tone'] = 'info') => {
    setNotice({ message, tone });
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 4200);
  }, []);

  const tracksRef = useRef(tracks);
  const currentIdRef = useRef(currentTrackId);
  const shuffleRef = useRef(shuffle);
  const repeatRef = useRef(repeat);
  tracksRef.current = tracks;
  currentIdRef.current = currentTrackId;
  shuffleRef.current = shuffle;
  repeatRef.current = repeat;

  useEffect(() => {
    audioEngine.updateSpatial(spatial);
    audioEngine.updateEq(eq);
    audioEngine.setVolume(volume);
    audioEngine.loadTrack(currentTrack, false);

    const unsubscribe = audioEngine.subscribe(setPlayback);
    audioEngine.setOnEnded(() => {
      const list = tracksRef.current;
      if (list.length === 0) return;
      if (repeatRef.current === 'one') {
        audioEngine.seek(0);
        audioEngine.play();
        return;
      }
      const idx = list.findIndex((t) => t.id === currentIdRef.current);
      if (shuffleRef.current && list.length > 1) {
        let nextIdx = idx;
        while (nextIdx === idx) {
          nextIdx = Math.floor(Math.random() * list.length);
        }
        const next = list[nextIdx];
        setCurrentTrackId(next.id);
        audioEngine.loadTrack(next, true);
        return;
      }
      const nextIdx = idx + 1;
      if (nextIdx >= list.length) {
        if (repeatRef.current === 'all') {
          const next = list[0];
          setCurrentTrackId(next.id);
          audioEngine.loadTrack(next, true);
        }
      } else {
        const next = list[nextIdx];
        setCurrentTrackId(next.id);
        audioEngine.loadTrack(next, true);
      }
    });

    return () => {
      unsubscribe();
      audioEngine.setOnEnded(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.wallpaper, wallpaper);
  }, [wallpaper]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.favorites, Array.from(favoriteIds));
  }, [favoriteIds]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.customPresets, customPresets);
  }, [customPresets]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.spatial, spatial);
    audioEngine.updateSpatial(spatial);
  }, [spatial]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.eq, eq);
    audioEngine.updateEq(eq);
  }, [eq]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.activePresetId, activePresetId);
  }, [activePresetId]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.volume, volume);
    audioEngine.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    audioEngine.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditable) return;

      if (e.code === 'Space') {
        e.preventDefault();
        audioEngine.togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        audioEngine.seek(audioEngine.getCurrentTime() + 5);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        audioEngine.seek(audioEngine.getCurrentTime() - 5);
      } else if (e.key.toLowerCase() === 'm') {
        setMuted((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectTrack = useCallback(
    (track: TrackItem) => {
      if (track.id === currentTrackId) {
        audioEngine.togglePlay();
        return;
      }
      setCurrentTrackId(track.id);
      audioEngine.loadTrack(track, true);
    },
    [currentTrackId],
  );

  const handlePrev = useCallback(() => {
    if (audioEngine.getCurrentTime() > 3) {
      audioEngine.seek(0);
      return;
    }
    const idx = tracks.findIndex((t) => t.id === currentTrackId);
    const prevIdx = (idx - 1 + tracks.length) % tracks.length;
    const prev = tracks[prevIdx];
    setCurrentTrackId(prev.id);
    audioEngine.loadTrack(prev, playback.isPlaying);
  }, [tracks, currentTrackId, playback.isPlaying]);

  const handleNext = useCallback(() => {
    const idx = tracks.findIndex((t) => t.id === currentTrackId);
    const nextIdx =
      shuffle && tracks.length > 1
        ? (idx + 1 + Math.floor(Math.random() * (tracks.length - 1))) % tracks.length
        : (idx + 1) % tracks.length;
    const next = tracks[nextIdx];
    setCurrentTrackId(next.id);
    audioEngine.loadTrack(next, playback.isPlaying);
  }, [tracks, currentTrackId, shuffle, playback.isPlaying]);

  const handleToggleFavorite = useCallback((trackId: string) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(trackId)) next.delete(trackId);
      else next.add(trackId);
      return next;
    });
  }, []);

  const handleRemoveTrack = useCallback(
    (trackId: string) => {
      audioEngine.removeUploadedBuffer(trackId);
      setTracks((prev) => {
        const remaining = prev.filter((t) => t.id !== trackId);
        if (trackId === currentTrackId && remaining.length > 0) {
          setCurrentTrackId(remaining[0].id);
          audioEngine.loadTrack(remaining[0], false);
        }
        return remaining;
      });
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        next.delete(trackId);
        return next;
      });
      showNotice('Track removed from your queue.');
    },
    [currentTrackId, showNotice],
  );

  const handleImportFiles = useCallback(
    async (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;
      const file = fileList[0];
      const check = validateAudioFile(file);
      if (!check.valid) {
        showNotice(check.reason, 'error');
        return;
      }

      const id = `upload-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      try {
        const duration = await audioEngine.decodeUploadedFile(id, file);
        const newTrack: TrackItem = {
          id,
          title: stripFileExtension(file.name),
          artist: 'Local Audio',
          album: 'Imported',
          category: 'Uploaded',
          bpm: 120,
          musicalKey: 'Stereo',
          duration,
          motif: 'upload',
          sourceType: 'file',
          fileName: file.name,
        };
        setTracks((prev) => [newTrack, ...prev]);
        setCurrentTrackId(newTrack.id);
        audioEngine.loadTrack(newTrack, true);
        setActiveView('stage');
        showNotice(`Loaded "${newTrack.title}" into 16D stage.`);
      } catch {
        showNotice('Could not decode this audio file. Try an MP3 or WAV track.', 'error');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    },
    [showNotice],
  );

  const handleUpdateSpatial = useCallback((patch: Partial<SpatialSettings>) => {
    setActivePresetId(null);
    setSpatial((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateEq = useCallback((band: EqBandId, value: number) => {
    setActivePresetId(null);
    setEq((prev) => ({ ...prev, [band]: value }));
  }, []);

  const handleResetEq = useCallback(() => {
    setActivePresetId(null);
    setEq({ sub: 0, bass: 0, mid: 0, presence: 0, air: 0 });
  }, []);

  const handleResetSpatial = useCallback(() => {
    setActivePresetId(BUILT_IN_PRESETS[0].id);
    setSpatial({ ...DEFAULT_SPATIAL });
    setEq({ ...DEFAULT_EQ });
    showNotice('Stage reset to 16D Studio Orbit.');
  }, [showNotice]);

  const handleApplyPreset = useCallback(
    (preset: SpatialPreset) => {
      const nextSpatial = { ...preset.spatial };
      if (nextSpatial.pattern === 'manual') nextSpatial.pattern = 'helix';
      setSpatial(nextSpatial);
      setEq({ ...preset.eq });
      setActivePresetId(preset.id);
      showNotice(`Applied "${preset.name}".`);
    },
    [showNotice],
  );

  const handleSavePreset = useCallback(
    (preset: SpatialPreset) => {
      setCustomPresets((prev) => [preset, ...prev]);
      setActivePresetId(preset.id);
      showNotice(`Saved "${preset.name}" to your profiles.`);
    },
    [showNotice],
  );

  const handleDeletePreset = useCallback(
    (presetId: string) => {
      setCustomPresets((prev) => prev.filter((p) => p.id !== presetId));
      if (activePresetId === presetId) setActivePresetId(null);
      showNotice('Custom preset deleted.');
    },
    [activePresetId, showNotice],
  );

  const handleExportWav = useCallback(async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const blob = await audioEngine.export16DWav(currentTrack);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${currentTrack.title.replace(/\s+/g, '_')}_Aura_16D.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showNotice(`Exported "${currentTrack.title}" as 16D WAV.`);
    } catch {
      showNotice('Could not export 16D audio for this track.', 'error');
    } finally {
      setIsExporting(false);
    }
  }, [currentTrack, isExporting, showNotice]);

  const activeReverbLabel =
    REVERB_SPACES.find((s) => s.id === spatial.reverbSpace)?.label ?? 'Concert Hall';

  return (
    <div
      data-playing={playback.isPlaying ? 'true' : 'false'}
      data-spatial={spatial.enabled ? 'on' : 'off'}
      className="relative h-screen flex flex-col overflow-hidden bg-[#070B10] text-[#F4F3F0]"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingFile(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFile(false);
        void handleImportFiles(e.dataTransfer.files);
      }}
    >
      {/* Full-bleed atmospheric wallpaper */}
      <WallpaperBackdrop wallpaper={wallpaper} />

      {/* Hidden native file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.aac"
        className="hidden"
        onChange={(e) => void handleImportFiles(e.target.files)}
      />

      {/* Drag & drop overlay */}
      {isDraggingFile && (
        <div className="fixed inset-0 z-50 bg-[#080A0E]/85 backdrop-blur-sm flex items-center justify-center p-6 pointer-events-none">
          <div className="border-2 border-dashed border-[#E09145] rounded-2xl px-10 py-12 text-center bg-[#141418]">
            <p className="font-display text-xl font-semibold text-[#F4F3F0] mb-1">
              Drop audio file to enter 16D
            </p>
            <p className="text-sm text-[#8E8D96]">Supports MP3, WAV, M4A, OGG, and FLAC</p>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <TopBar
        activeView={activeView}
        onChangeView={setActiveView}
        onTriggerUpload={() => fileInputRef.current?.click()}
      />

      {/* Toast Notice */}
      {notice && (
        <div
          role={notice.tone === 'error' ? 'alert' : 'status'}
          className={`fixed top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-lg text-xs font-medium border shadow-lg backdrop-blur-md ${
            notice.tone === 'error'
              ? 'bg-[#261914]/90 border-[#D97706] text-[#FDE68A]'
              : 'bg-[#12151C]/90 border-white/15 text-[#F4F3F0]'
          }`}
        >
          {notice.message}
        </div>
      )}

      {/* Main Content Workspace */}
      <main className="relative z-10 flex-1 min-h-0 overflow-hidden">
        {activeView === 'stage' && (
          <div className="h-full max-w-[1440px] mx-auto px-4 sm:px-8 py-4 lg:py-5 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5 lg:gap-7 overflow-y-auto lg:overflow-hidden aura-scroll">
            {/* Left / Center: Full-Bleed Now Playing Hero */}
            <section
              aria-label="Now playing 16D stage"
              className="flex flex-col justify-between min-h-0 lg:overflow-y-auto aura-scroll lg:pr-2 gap-4"
            >
              {/* Top Utility Strip: Headphones hint + Wallpaper Selector */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-[#C5C4CD]">
                  <Headphones className="w-3.5 h-3.5 text-[#E09145]" aria-hidden="true" />
                  <span>Live 16D spatial audio · best with headphones</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#9A99A3]">Wallpaper</span>
                  <div
                    role="group"
                    aria-label="Choose wallpaper"
                    className="flex items-center gap-1.5"
                  >
                    {WALLPAPERS.map((wp) => {
                      const active = wallpaper === wp.id;
                      return (
                        <button
                          key={wp.id}
                          type="button"
                          onClick={() => setWallpaper(wp.id)}
                          aria-label={`Set ${wp.label} wallpaper`}
                          aria-pressed={active}
                          title={wp.label}
                          className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145] ${
                            active
                              ? 'bg-[#E09145]/20 text-[#F4F3F0] border-[#E09145]'
                              : 'bg-white/5 text-[#A7A6B0] border-white/10 hover:text-[#F4F3F0] hover:border-white/25'
                          }`}
                        >
                          {wp.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Hero Album Art & Track Details */}
              <div className="flex flex-col sm:flex-row items-start sm:items-end gap-6 sm:gap-8">
                <CoverArt
                  motif={currentTrack.motif}
                  title={currentTrack.title}
                  size="xl"
                />

                <div className="flex-1 min-w-0 space-y-4">
                  <div className="space-y-1.5">
                    <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#F4F3F0] leading-tight">
                      {currentTrack.title}
                    </h1>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-[#C5C4CD]">
                      <span>{currentTrack.artist}</span>
                      <span aria-hidden="true">·</span>
                      <span>{currentTrack.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-xs tabular-nums">
                        {currentTrack.bpm} BPM
                      </span>
                      <span className="hidden sm:inline" aria-hidden="true">
                        ·
                      </span>
                      <span className="hidden sm:inline text-xs">{activeReverbLabel}</span>
                    </div>
                  </div>

                  {/* Hero Actions */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => audioEngine.togglePlay()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#E09145] hover:bg-[#EA9F57] text-[#0C0C0E] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F3F0]"
                    >
                      {playback.isPlaying ? (
                        <Pause className="w-4 h-4 fill-[#0C0C0E]" aria-hidden="true" />
                      ) : (
                        <Play className="w-4 h-4 fill-[#0C0C0E] translate-x-[1px]" aria-hidden="true" />
                      )}
                      {playback.isPlaying ? 'Pause' : 'Play 16D'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveView('library')}
                      className="px-4 py-2.5 text-sm font-medium rounded-lg bg-white/8 hover:bg-white/14 text-[#F4F3F0] border border-white/15 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145]"
                    >
                      Browse Queue
                    </button>

                    <button
                      type="button"
                      onClick={() => setMobileRackOpen(true)}
                      aria-label="Open spatial controls and equalizer"
                      className="lg:hidden inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg bg-white/8 hover:bg-white/14 text-[#F4F3F0] border border-white/15 transition-colors whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-4 h-4 text-[#E09145]" aria-hidden="true" />
                      16D Controls
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick 16D Sound Profiles */}
              <div className="space-y-2">
                <span className="text-xs text-[#A7A6B0]">Sound Profile</span>
                <div className="flex items-center gap-2 overflow-x-auto pb-1 aura-scroll">
                  {BUILT_IN_PRESETS.slice(0, 5).map((preset) => {
                    const active = activePresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleApplyPreset(preset)}
                        className={`px-3.5 py-2 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145] ${
                          active
                            ? 'bg-[#E09145]/20 text-[#F4F3F0] border-[#E09145]'
                            : 'bg-white/5 text-[#C5C4CD] border-white/10 hover:text-[#F4F3F0] hover:border-white/25'
                        }`}
                      >
                        {preset.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Linear Non-Touch 16D Motion Telemetry Strip (circle touch removed) */}
              <SpatialMotionStrip
                spatial={spatial}
                position={playback.position}
                isPlaying={playback.isPlaying}
              />

              {/* Live Frequency Spectrum */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[#A7A6B0]">
                  <span>Live Spectrum</span>
                  <span className="font-mono tabular-nums">
                    {playback.position.azimuthDeg}° · {spatial.speedRpm.toFixed(1)} RPM
                  </span>
                </div>
                <SpectrumBar
                  isPlaying={playback.isPlaying}
                  spatialEnabled={spatial.enabled}
                />
              </div>

              {/* Compact Up Next Horizontal Strip */}
              <div className="pt-2 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#C5C4CD]">Up Next</span>
                  <button
                    type="button"
                    onClick={() => setActiveView('library')}
                    className="text-xs text-[#A7A6B0] hover:text-[#E09145] transition-colors"
                  >
                    View all
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                  {tracks.slice(0, 5).map((track) => {
                    const isCurrent = track.id === currentTrack.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => handleSelectTrack(track)}
                        className={`flex items-center gap-2.5 p-2 rounded-lg border text-left transition-colors min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145] ${
                          isCurrent
                            ? 'bg-[#E09145]/15 border-[#E09145]/60'
                            : 'bg-white/5 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        <CoverArt motif={track.motif} title={track.title} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-xs font-medium truncate ${
                              isCurrent ? 'text-[#E09145]' : 'text-[#F4F3F0]'
                            }`}
                          >
                            {track.title}
                          </p>
                          <p className="text-[11px] text-[#9A99A3] truncate">
                            {track.category}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Right: Frosted Floating 16D Spatial & EQ Console */}
            <div className="hidden lg:flex flex-col min-h-0 rounded-2xl border border-white/12 bg-[#0B0D12]/65 backdrop-blur-xl overflow-hidden shadow-2xl shadow-black/40">
              <SpatialRack
                spatial={spatial}
                eq={eq}
                isExporting={isExporting}
                onUpdateSpatial={handleUpdateSpatial}
                onUpdateEq={handleUpdateEq}
                onResetEq={handleResetEq}
                onResetSpatial={handleResetSpatial}
                onExportWav={() => void handleExportWav()}
              />
            </div>
          </div>
        )}

        {activeView === 'library' && (
          <div className="h-full overflow-y-auto aura-scroll">
            <LibraryPanel
              tracks={tracks}
              currentTrackId={currentTrack.id}
              isPlaying={playback.isPlaying}
              favoriteIds={favoriteIds}
              searchQuery={searchQuery}
              activeFilter={libraryFilter}
              onSearchChange={setSearchQuery}
              onFilterChange={setLibraryFilter}
              onSelectTrack={(track) => {
                handleSelectTrack(track);
                setActiveView('stage');
              }}
              onToggleFavorite={handleToggleFavorite}
              onRemoveTrack={handleRemoveTrack}
              onTriggerUpload={() => fileInputRef.current?.click()}
              variant="page"
            />
          </div>
        )}

        {activeView === 'presets' && (
          <div className="h-full overflow-y-auto aura-scroll">
            <PresetsView
              presets={allPresets}
              activePresetId={activePresetId}
              currentSpatial={spatial}
              currentEq={eq}
              onApplyPreset={handleApplyPreset}
              onSavePreset={handleSavePreset}
              onDeletePreset={handleDeletePreset}
            />
          </div>
        )}

        {/* Mobile Spatial Controls Slide-Over Sheet */}
        {mobileRackOpen && (
          <div
            className="lg:hidden fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileRackOpen(false)}
          >
            <div
              className="w-full max-w-xs h-full bg-[#0D1016]/95 backdrop-blur-xl border-l border-white/12 flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-end px-3 pt-3">
                <button
                  type="button"
                  onClick={() => setMobileRackOpen(false)}
                  aria-label="Close spatial controls"
                  className="w-9 h-9 flex items-center justify-center rounded-md text-[#9A99A3] hover:text-[#F4F3F0]"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 min-h-0">
                <SpatialRack
                  spatial={spatial}
                  eq={eq}
                  isExporting={isExporting}
                  onUpdateSpatial={handleUpdateSpatial}
                  onUpdateEq={handleUpdateEq}
                  onResetEq={handleResetEq}
                  onResetSpatial={handleResetSpatial}
                  onExportWav={() => void handleExportWav()}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Transport Deck */}
      <TransportBar
        track={currentTrack}
        isPlaying={playback.isPlaying}
        currentTime={playback.currentTime}
        duration={playback.duration}
        isFavorite={favoriteIds.has(currentTrack.id)}
        shuffle={shuffle}
        repeat={repeat}
        volume={volume}
        muted={muted}
        spatialEnabled={spatial.enabled}
        onTogglePlay={() => audioEngine.togglePlay()}
        onPrev={handlePrev}
        onNext={handleNext}
        onSeek={(sec) => audioEngine.seek(sec)}
        onToggleFavorite={() => handleToggleFavorite(currentTrack.id)}
        onToggleShuffle={() => setShuffle((prev) => !prev)}
        onCycleRepeat={() =>
          setRepeat((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'))
        }
        onVolumeChange={(v) => {
          setMuted(false);
          setVolume(v);
        }}
        onToggleMute={() => setMuted((prev) => !prev)}
        onToggleSpatial={() => handleUpdateSpatial({ enabled: !spatial.enabled })}
      />
    </div>
  );
}
