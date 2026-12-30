import { useState, type FormEvent } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import type { EqGains, SpatialPreset, SpatialSettings } from '../types/audio';
import { createCustomPreset } from '../audio/spatialMath';

interface PresetsViewProps {
  presets: SpatialPreset[];
  activePresetId: string | null;
  currentSpatial: SpatialSettings;
  currentEq: EqGains;
  onApplyPreset: (preset: SpatialPreset) => void;
  onSavePreset: (preset: SpatialPreset) => void;
  onDeletePreset: (presetId: string) => void;
}

export function PresetsView({
  presets,
  activePresetId,
  currentSpatial,
  currentEq,
  onApplyPreset,
  onSavePreset,
  onDeletePreset,
}: PresetsViewProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = createCustomPreset(name, description, currentSpatial, currentEq, presets);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setError(null);
    onSavePreset(res.preset);
    setName('');
    setDescription('');
  };

  const factoryPresets = presets.filter((p) => !p.isCustom);
  const customPresets = presets.filter((p) => p.isCustom);

  return (
    <section
      aria-label="16D acoustic presets"
      className="max-w-5xl mx-auto w-full py-8 px-4 sm:px-6 space-y-10"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#26262E] pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F3F0]">
            Acoustic Presets
          </h1>
          <p className="text-sm text-[#8E8D96] mt-1 max-w-xl">
            Switch between tuned 16D listening chambers or capture your current orbit, reverb, and equalizer settings.
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-[#6F6E78] whitespace-nowrap">
          {presets.length} profiles
        </span>
      </div>

      {/* Save Current Settings Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 md:grid-cols-[1fr_1.4fr_auto] gap-3 items-start bg-[#141418] border border-[#26262E] rounded-xl p-4 sm:p-5"
      >
        <div className="space-y-1">
          <label htmlFor="preset-name-input" className="block text-xs font-medium text-[#C5C4CD]">
            Preset Name
          </label>
          <input
            id="preset-name-input"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. Late Drive 16D"
            className="w-full h-10 px-3 text-sm bg-[#0C0C0E] text-[#F4F3F0] placeholder:text-[#6F6E78] border border-[#26262E] rounded-lg focus:outline-none focus:border-[#E09145]"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="preset-desc-input" className="block text-xs font-medium text-[#C5C4CD]">
            Note (optional)
          </label>
          <input
            id="preset-desc-input"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Deep hall reverb with slow overhead lift"
            className="w-full h-10 px-3 text-sm bg-[#0C0C0E] text-[#F4F3F0] placeholder:text-[#6F6E78] border border-[#26262E] rounded-lg focus:outline-none focus:border-[#E09145]"
          />
        </div>

        <button
          type="submit"
          className="h-10 md:mt-5 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold text-[#0C0C0E] bg-[#E09145] hover:bg-[#EA9F57] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F3F0]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Save Current
        </button>

        {error && (
          <p role="alert" className="md:col-span-3 text-xs text-[#F59E0B]">
            {error}
          </p>
        )}
      </form>

      {/* Saved Custom Presets */}
      {customPresets.length > 0 && (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F4F3F0]">Your Saved Profiles</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {customPresets.map((preset) => {
              const active = preset.id === activePresetId;
              return (
                <div
                  key={preset.id}
                  className={`flex flex-col justify-between p-4 rounded-xl border transition-colors ${
                    active
                      ? 'bg-[#1A1612] border-[#E09145]'
                      : 'bg-[#141418] border-[#26262E] hover:border-[#34343F]'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <h3 className="font-display text-base font-semibold text-[#F4F3F0]">
                        {preset.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onDeletePreset(preset.id)}
                        aria-label={`Delete preset ${preset.name}`}
                        className="p-1 text-[#6F6E78] hover:text-[#F4F3F0] rounded-md transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="text-xs text-[#8E8D96] leading-relaxed mb-4">
                      {preset.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#26262E]/70">
                    <span className="font-mono text-[11px] tabular-nums text-[#6F6E78]">
                      {preset.spatial.speedRpm.toFixed(1)} RPM · {preset.spatial.radius.toFixed(1)}m
                    </span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(preset)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#E09145] text-[#0C0C0E]'
                          : 'bg-[#1B1B21] text-[#F4F3F0] hover:bg-[#272730]'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      {active ? 'Active' : 'Apply'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Factory Presets */}
      <div className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#F4F3F0]">Studio Profiles</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {factoryPresets.map((preset) => {
            const active = preset.id === activePresetId;
            return (
              <div
                key={preset.id}
                className={`flex flex-col justify-between p-4 rounded-xl border transition-colors ${
                  active
                    ? 'bg-[#1A1612] border-[#E09145]'
                    : 'bg-[#141418] border-[#26262E] hover:border-[#34343F]'
                }`}
              >
                <div>
                  <h3 className="font-display text-base font-semibold text-[#F4F3F0] mb-1.5">
                    {preset.name}
                  </h3>
                  <p className="text-xs text-[#8E8D96] leading-relaxed mb-4">
                    {preset.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#26262E]/70">
                  <span className="font-mono text-[11px] tabular-nums text-[#6F6E78]">
                    {preset.spatial.speedRpm.toFixed(1)} RPM · {preset.spatial.reverbSpace}
                  </span>
                  <button
                    type="button"
                    onClick={() => onApplyPreset(preset)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#E09145] text-[#0C0C0E]'
                        : 'bg-[#1B1B21] text-[#F4F3F0] hover:bg-[#272730]'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    {active ? 'Active' : 'Apply'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
