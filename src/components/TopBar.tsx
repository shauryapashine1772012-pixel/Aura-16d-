import { Upload } from 'lucide-react';
import type { AppView } from '../types/audio';

interface TopBarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  onTriggerUpload: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'stage', label: 'Stage' },
  { id: 'library', label: 'Library' },
  { id: 'presets', label: 'Presets' },
];

export function TopBar({ activeView, onChangeView, onTriggerUpload }: TopBarProps) {
  return (
    <header className="relative z-20 h-14 shrink-0 flex items-center justify-between gap-8 px-4 sm:px-6 border-b border-white/10 bg-[#0A0C10]/55 backdrop-blur-xl">
      {/* Zone 1: Single-element display wordmark */}
      <button
        type="button"
        onClick={() => onChangeView('stage')}
        className="font-display text-lg font-semibold tracking-tight text-[#F4F3F0] hover:text-[#E09145] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145] rounded-sm"
      >
        Aura
      </button>

      {/* Zone 2: Concise single-line navigation links */}
      <nav aria-label="Primary navigation" className="flex items-center gap-5 sm:gap-7">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145] rounded-sm ${
                isActive ? 'text-[#F4F3F0]' : 'text-[#8E8D96] hover:text-[#F4F3F0]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-[#E09145]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onTriggerUpload}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#0C0C0E] bg-[#E09145] hover:bg-[#EA9F57] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F3F0] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0C0C0E]"
        >
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Add Audio</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>
    </header>
  );
}
