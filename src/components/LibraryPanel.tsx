import { Heart, Play, Pause, Search, Trash2, Upload, X } from 'lucide-react';
import { formatTime, filterTracks, type LibraryFilter } from '../audio/spatialMath';
import type { TrackItem } from '../types/audio';
import { CoverArt } from './CoverArt';

interface LibraryPanelProps {
  tracks: TrackItem[];
  currentTrackId: string;
  isPlaying: boolean;
  favoriteIds: Set<string>;
  searchQuery: string;
  activeFilter: LibraryFilter;
  onSearchChange: (q: string) => void;
  onFilterChange: (f: LibraryFilter) => void;
  onSelectTrack: (track: TrackItem) => void;
  onToggleFavorite: (trackId: string) => void;
  onRemoveTrack: (trackId: string) => void;
  onTriggerUpload: () => void;
  variant?: 'sidebar' | 'page';
}

const FILTERS: LibraryFilter[] = ['All', 'Favorites', 'Ambient', 'Raga', 'Electronic', 'Uploaded'];

export function LibraryPanel({
  tracks,
  currentTrackId,
  isPlaying,
  favoriteIds,
  searchQuery,
  activeFilter,
  onSearchChange,
  onFilterChange,
  onSelectTrack,
  onToggleFavorite,
  onRemoveTrack,
  onTriggerUpload,
  variant = 'sidebar',
}: LibraryPanelProps) {
  const filtered = filterTracks(tracks, searchQuery, activeFilter, favoriteIds);
  const isPage = variant === 'page';

  return (
    <section
      aria-label="Audio library"
      className={`flex flex-col min-h-0 ${isPage ? 'max-w-4xl mx-auto w-full py-6 px-4 sm:px-6' : 'h-full p-4'}`}
    >
      <div className="flex items-baseline justify-between gap-4 mb-3">
        <h2 className="font-display text-base font-semibold tracking-tight text-[#F4F3F0]">
          {isPage ? 'Library' : 'Queue'}
        </h2>
        <span className="font-mono text-xs tabular-nums text-[#6F6E78]">
          {filtered.length} {filtered.length === 1 ? 'track' : 'tracks'}
        </span>
      </div>

      {/* Live Search */}
      <div className="relative mb-3">
        <Search
          className="w-3.5 h-3.5 text-[#6F6E78] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <label htmlFor={`library-search-${variant}`} className="sr-only">
          Search tracks
        </label>
        <input
          id={`library-search-${variant}`}
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search tracks or artists"
          className="w-full h-9 pl-8 pr-8 text-xs bg-[#141418] text-[#F4F3F0] placeholder:text-[#6F6E78] border border-[#26262E] rounded-lg focus:outline-none focus:border-[#E09145] transition-colors"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#6F6E78] hover:text-[#F4F3F0]"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Interactive Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter library"
        className={`flex items-center gap-1 mb-3 ${
          isPage ? 'overflow-x-auto pb-1 aura-scroll' : 'flex-wrap'
        }`}
      >
        {FILTERS.map((f) => {
          const active = activeFilter === f;
          return (
            <button
              key={f}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => onFilterChange(f)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145] ${
                active
                  ? 'bg-[#E09145]/15 text-[#E09145]'
                  : 'text-[#8E8D96] hover:text-[#F4F3F0] hover:bg-[#1B1B21]'
              }`}
            >
              {f}
            </button>
          );
        })}
      </div>

      {/* Track List */}
      <div className="flex-1 overflow-y-auto min-h-0 aura-scroll -mx-1 px-1">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-12 px-4 border border-dashed border-[#26262E] rounded-xl">
            <p className="text-sm font-medium text-[#F4F3F0] mb-1">
              {activeFilter === 'Uploaded'
                ? 'No local audio uploaded yet'
                : activeFilter === 'Favorites'
                  ? 'No favorite tracks saved'
                  : 'No matching tracks'}
            </p>
            <p className="text-xs text-[#8E8D96] max-w-[24ch] mb-4">
              {activeFilter === 'Uploaded'
                ? 'Import any MP3, WAV, M4A, or FLAC song to experience it in 16D.'
                : 'Try clearing your filters or importing a local audio file.'}
            </p>
            {activeFilter === 'Uploaded' ? (
              <button
                type="button"
                onClick={onTriggerUpload}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#0C0C0E] bg-[#E09145] hover:bg-[#EA9F57] rounded-lg transition-colors whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Upload Audio File
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  onFilterChange('All');
                }}
                className="px-3.5 py-2 text-xs font-medium text-[#F4F3F0] border border-[#34343F] hover:border-[#E09145] rounded-lg transition-colors whitespace-nowrap"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-[#1E1E24]">
            {filtered.map((track) => {
              const isCurrent = track.id === currentTrackId;
              const isFav = favoriteIds.has(track.id);
              return (
                <li
                  key={track.id}
                  className={`group flex items-center gap-2 py-2.5 px-2 rounded-lg transition-colors ${
                    isCurrent ? 'bg-[#19181C]' : 'hover:bg-[#141418]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTrack(track)}
                    aria-label={`${isCurrent && isPlaying ? 'Pause' : 'Play'} ${track.title} by ${track.artist}`}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145] rounded-md"
                  >
                    <div className="relative shrink-0">
                      <CoverArt motif={track.motif} title={track.title} size="sm" />
                      <span
                        aria-hidden="true"
                        className={`absolute inset-0 rounded-md flex items-center justify-center bg-black/55 transition-opacity ${
                          isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="w-4 h-4 text-[#E09145] fill-[#E09145]" />
                        ) : (
                          <Play className="w-4 h-4 text-[#F4F3F0] fill-[#F4F3F0] translate-x-[1px]" />
                        )}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium truncate ${
                          isCurrent ? 'text-[#E09145]' : 'text-[#F4F3F0]'
                        }`}
                      >
                        {track.title}
                      </p>
                      <div className="flex items-center gap-1.5 text-xs text-[#8E8D96] truncate">
                        <span className="truncate">{track.artist}</span>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0">{track.category}</span>
                      </div>
                    </div>

                    {isPage && (
                      <span className="font-mono text-xs tabular-nums text-[#6F6E78] shrink-0">
                        {formatTime(track.duration)}
                      </span>
                    )}
                  </button>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(track.id)}
                      aria-label={isFav ? `Remove ${track.title} from favorites` : `Save ${track.title} to favorites`}
                      aria-pressed={isFav}
                      className={`w-8 h-8 flex items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145] ${
                        isFav ? 'text-[#E09145]' : 'text-[#6F6E78] hover:text-[#F4F3F0]'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-[#E09145]' : ''}`} aria-hidden="true" />
                    </button>

                    {track.sourceType === 'file' && (
                      <button
                        type="button"
                        onClick={() => onRemoveTrack(track.id)}
                        aria-label={`Remove ${track.title}`}
                        className="w-8 h-8 flex items-center justify-center rounded-md text-[#6F6E78] hover:text-[#F4F3F0] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145]"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Subtle Upload hint at bottom of sidebar */}
      <div className="pt-3 mt-3 border-t border-[#26262E]">
        <button
          type="button"
          onClick={onTriggerUpload}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-medium text-[#C5C4CD] hover:text-[#F4F3F0] bg-[#141418] hover:bg-[#1B1B21] border border-[#26262E] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145]"
        >
          <Upload className="w-3.5 h-3.5 text-[#E09145]" aria-hidden="true" />
          Convert Local Song to 16D
        </button>
      </div>
    </section>
  );
}
