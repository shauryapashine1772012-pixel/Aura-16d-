import { ArrowLeftRight, ChevronDown, Download, RotateCcw } from 'lucide-react';
import { EQ_BANDS, REVERB_SPACES, SPATIAL_PATTERNS } from '../audio/constants';
import type { EqBandId, EqGains, ReverbSpace, SpatialPattern, SpatialSettings } from '../types/audio';

interface SpatialRackProps {
  spatial: SpatialSettings;
  eq: EqGains;
  isExporting: boolean;
  onUpdateSpatial: (patch: Partial<SpatialSettings>) => void;
  onUpdateEq: (band: EqBandId, value: number) => void;
  onResetEq: () => void;
  onResetSpatial: () => void;
  onExportWav: () => void;
}

interface FaderRowProps {
  id: string;
  label: string;
  valueLabel: string;
  value: number;
  min: number;
  max: number;
  step: number;
  disabled?: boolean;
  onChange: (v: number) => void;
}

function FaderRow({ id, label, valueLabel, value, min, max, step, disabled, onChange }: FaderRowProps) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-1 text-[11px]">
        <label htmlFor={id} className={`truncate ${disabled ? 'text-[#6F6E78]' : 'text-[#C5C4CD]'}`}>
          {label}
        </label>
        <span className="font-mono tabular-nums text-[#F4F3F0] shrink-0">{valueLabel}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full aura-slider disabled:opacity-40"
      />
    </div>
  );
}

export function SpatialRack({
  spatial,
  eq,
  isExporting,
  onUpdateSpatial,
  onUpdateEq,
  onResetEq,
  onResetSpatial,
  onExportWav,
}: SpatialRackProps) {
  return (
    <aside
      aria-label="16D spatial controls and equalizer"
      className="h-full flex flex-col min-h-0 overflow-y-auto aura-scroll p-3.5 space-y-3"
    >
      {/* Header & Bypass */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight text-[#F4F3F0]">
            Spatial Console
          </h2>
          <p className="text-xs text-[#8E8D96]">
            {spatial.enabled ? 'HRTF 3D panning active' : 'Direct stereo bypass'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onUpdateSpatial({ enabled: !spatial.enabled })}
          aria-pressed={spatial.enabled}
          className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145] ${
            spatial.enabled
              ? 'bg-[#E09145] text-[#0C0C0E] border-[#E09145]'
              : 'bg-transparent text-[#8E8D96] border-[#34343F] hover:text-[#F4F3F0]'
          }`}
        >
          {spatial.enabled ? '16D On' : '16D Off'}
        </button>
      </div>

      {/* Orbit Pattern Selector */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#C5C4CD]">Orbit Path</span>
          <button
            type="button"
            onClick={() => onUpdateSpatial({ reverse: !spatial.reverse })}
            aria-pressed={spatial.reverse}
            disabled={!spatial.enabled || spatial.pattern === 'manual'}
            className={`inline-flex items-center gap-1 text-xs transition-colors whitespace-nowrap disabled:opacity-35 ${
              spatial.reverse ? 'text-[#E09145]' : 'text-[#8E8D96] hover:text-[#F4F3F0]'
            }`}
          >
            <ArrowLeftRight className="w-3 h-3" aria-hidden="true" />
            {spatial.reverse ? 'Counter-CW' : 'Clockwise'}
          </button>
        </div>

        <div className="grid grid-cols-5 gap-1">
          {SPATIAL_PATTERNS.map((pat) => {
            const active = spatial.pattern === pat.id;
            return (
              <button
                key={pat.id}
                type="button"
                title={pat.hint}
                aria-pressed={active}
                disabled={!spatial.enabled}
                onClick={() => onUpdateSpatial({ pattern: pat.id as SpatialPattern })}
                className={`py-1.5 px-1 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap truncate disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145] ${
                  active
                    ? 'bg-[#E09145]/20 text-[#E09145] border-[#E09145]/70'
                    : 'bg-white/5 text-[#B4B3BC] border-white/10 hover:text-[#F4F3F0] hover:border-white/25'
                }`}
              >
                {pat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Motion & Space Faders — 2-column studio grid */}
      <div className="space-y-2.5">
        <FaderRow
          id="fader-immersion"
          label="16D Immersion Depth"
          valueLabel={`${Math.round((spatial.immersion ?? 0.92) * 100)}%`}
          value={spatial.immersion ?? 0.92}
          min={0.1}
          max={1}
          step={0.02}
          disabled={!spatial.enabled}
          onChange={(v) => onUpdateSpatial({ immersion: v })}
        />

        <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
          <FaderRow
            id="fader-speed"
            label="Speed"
            valueLabel={`${spatial.speedRpm.toFixed(1)} RPM`}
            value={spatial.speedRpm}
            min={0.5}
            max={16}
            step={0.5}
            disabled={!spatial.enabled || spatial.pattern === 'manual'}
            onChange={(v) => onUpdateSpatial({ speedRpm: v })}
          />
          <FaderRow
            id="fader-radius"
            label="Depth"
            valueLabel={`${spatial.radius.toFixed(1)} m`}
            value={spatial.radius}
            min={0.8}
            max={4.5}
            step={0.1}
            disabled={!spatial.enabled}
            onChange={(v) => onUpdateSpatial({ radius: v })}
          />
          <FaderRow
            id="fader-elev"
            label="Elevation"
            valueLabel={`${spatial.elevationDepth.toFixed(1)} m`}
            value={spatial.elevationDepth}
            min={0}
            max={3.2}
            step={0.1}
            disabled={!spatial.enabled}
            onChange={(v) => onUpdateSpatial({ elevationDepth: v })}
          />
          <FaderRow
            id="fader-bass"
            label="Sub Bass"
            valueLabel={`+${spatial.bassBoost.toFixed(1)} dB`}
            value={spatial.bassBoost}
            min={0}
            max={12}
            step={0.5}
            disabled={!spatial.enabled}
            onChange={(v) => onUpdateSpatial({ bassBoost: v })}
          />
          <FaderRow
            id="fader-reverb"
            label="Reverb"
            valueLabel={`${Math.round(spatial.reverbMix * 100)}%`}
            value={spatial.reverbMix}
            min={0}
            max={0.8}
            step={0.02}
            disabled={!spatial.enabled}
            onChange={(v) => onUpdateSpatial({ reverbMix: v })}
          />
          <FaderRow
            id="fader-echo"
            label="Echo"
            valueLabel={`${Math.round(spatial.echoMix * 100)}%`}
            value={spatial.echoMix}
            min={0}
            max={0.45}
            step={0.01}
            disabled={!spatial.enabled}
            onChange={(v) => onUpdateSpatial({ echoMix: v })}
          />
        </div>
      </div>

      {/* Acoustic Chamber Selector */}
      <div className="space-y-1.5">
        <label htmlFor="reverb-space-select" className="block text-xs font-medium text-[#C5C4CD]">
          Acoustic Chamber
        </label>
        <div className="relative">
          <select
            id="reverb-space-select"
            value={spatial.reverbSpace}
            disabled={!spatial.enabled}
            onChange={(e) => onUpdateSpatial({ reverbSpace: e.target.value as ReverbSpace })}
            className="appearance-none w-full h-9 pl-3 pr-9 text-xs bg-[#141418] text-[#F4F3F0] border border-[#26262E] rounded-lg focus:outline-none focus:border-[#E09145] disabled:opacity-40 cursor-pointer"
          >
            {REVERB_SPACES.map((space) => (
              <option key={space.id} value={space.id}>
                {space.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="w-4 h-4 text-[#8E8D96] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* 5-Band Graphic Equalizer */}
      <div className="pt-3 border-t border-[#26262E] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#F4F3F0]">5-Band Equalizer</span>
          <button
            type="button"
            onClick={onResetEq}
            className="inline-flex items-center gap-1 text-xs text-[#8E8D96] hover:text-[#E09145] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            Flat
          </button>
        </div>

        <div className="space-y-2">
          {EQ_BANDS.map((band) => {
            const val = eq[band.id];
            const sign = val > 0 ? '+' : '';
            return (
              <div key={band.id} className="grid grid-cols-[52px_1fr_40px] items-center gap-2">
                <label htmlFor={`eq-${band.id}`} className="text-[11px] text-[#8E8D96] whitespace-nowrap">
                  {band.freqLabel}
                </label>
                <input
                  id={`eq-${band.id}`}
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={val}
                  onChange={(e) => onUpdateEq(band.id, parseFloat(e.target.value))}
                  className="w-full aura-eq-slider"
                />
                <span className="font-mono text-[11px] tabular-nums text-right text-[#F4F3F0]">
                  {sign}
                  {val.toFixed(1)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Utility Actions */}
      <div className="pt-3 border-t border-[#26262E] flex flex-col gap-1.5 mt-auto">
        <button
          type="button"
          onClick={onExportWav}
          disabled={isExporting}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold text-[#F4F3F0] bg-[#1B1B21] hover:bg-[#24242C] border border-[#34343F] hover:border-[#E09145]/70 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E09145]"
        >
          <Download className="w-3.5 h-3.5 text-[#E09145]" aria-hidden="true" />
          {isExporting ? 'Rendering 16D WAV...' : 'Export 16D WAV'}
        </button>

        <button
          type="button"
          onClick={onResetSpatial}
          className="w-full py-1.5 text-xs text-[#8E8D96] hover:text-[#F4F3F0] transition-colors whitespace-nowrap"
        >
          Reset Stage Defaults
        </button>
      </div>
    </aside>
  );
}
