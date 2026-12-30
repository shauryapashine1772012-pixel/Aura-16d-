import type {
  EqGains,
  PlaybackSnapshot,
  ReverbSpace,
  SpatialPosition,
  SpatialSettings,
  TrackItem,
} from '../types/audio';
import { DEFAULT_EQ, DEFAULT_SPATIAL, EQ_BANDS, REVERB_SPACES } from './constants';
import {
  buildWavBuffer,
  clamp,
  computePinnaCutoffHz,
  computeSpatialPosition,
  computeStereoPan,
  generateImpulseSamples,
} from './spatialMath';
import { synthesizeTrackBuffer } from './synthTracks';

type Listener = (snapshot: PlaybackSnapshot) => void;

export class AuraAudioEngine {
  private ctx: AudioContext | null = null;
  private source: AudioBufferSourceNode | null = null;
  private preGain: GainNode | null = null;
  private bassShelf: BiquadFilterNode | null = null;
  private eqNodes: BiquadFilterNode[] = [];
  private pinnaFilter: BiquadFilterNode | null = null;
  private panner: PannerNode | null = null;
  private stereoPanner: StereoPannerNode | null = null;
  private stereoBlendGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private delayLeft: DelayNode | null = null;
  private delayRight: DelayNode | null = null;
  private delayFbLeft: GainNode | null = null;
  private delayFbRight: GainNode | null = null;
  private delayPanLeft: StereoPannerNode | null = null;
  private delayPanRight: StereoPannerNode | null = null;
  private delayGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;

  private activeBuffer: AudioBuffer | null = null;
  private activeTrack: TrackItem | null = null;
  private uploadedBuffers = new Map<string, AudioBuffer>();
  private impulseCache = new Map<string, AudioBuffer>();

  private isPlaying = false;
  private startCtxTime = 0;
  private pausedOffset = 0;
  private duration = 48;
  private phaseRad = 0;
  private lastFrameTime = 0;
  private rafId = 0;
  private volume = 0.82;
  private muted = false;
  private spatial: SpatialSettings = { ...DEFAULT_SPATIAL };
  private eq: EqGains = { ...DEFAULT_EQ };
  private lastPosition: SpatialPosition = computeSpatialPosition(0, DEFAULT_SPATIAL);

  private listeners = new Set<Listener>();
  private onEndedCallback: (() => void) | null = null;
  private freqData = new Uint8Array(64);
  private waveData = new Uint8Array(128);

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public setOnEnded(cb: () => void): void {
    this.onEndedCallback = cb;
  }

  public getSnapshot(): PlaybackSnapshot {
    return {
      isPlaying: this.isPlaying,
      currentTime: this.getCurrentTime(),
      duration: this.duration,
      phaseRad: this.phaseRad,
      position: this.lastPosition,
    };
  }

  public getCurrentTime(): number {
    if (!this.isPlaying || !this.ctx) {
      return clamp(this.pausedOffset, 0, Math.max(0.01, this.duration));
    }
    const elapsed = Math.max(0, this.ctx.currentTime - this.startCtxTime);
    return clamp(this.pausedOffset + elapsed, 0, Math.max(0.01, this.duration));
  }

  public getPhaseRad(): number {
    return this.phaseRad;
  }

  public getSpatialPosition(): SpatialPosition {
    return this.lastPosition;
  }

  public getFrequencyData(): Uint8Array {
    if (this.analyser && this.isPlaying) {
      this.analyser.getByteFrequencyData(this.freqData);
    } else {
      for (let i = 0; i < this.freqData.length; i++) {
        this.freqData[i] = Math.max(0, this.freqData[i] - 4);
      }
    }
    return this.freqData;
  }

  public getWaveformData(): Uint8Array {
    if (this.analyser && this.isPlaying) {
      this.analyser.getByteTimeDomainData(this.waveData);
    } else {
      this.waveData.fill(128);
    }
    return this.waveData;
  }

  public getAudioEnergy(): number {
    const data = this.getFrequencyData();
    let sum = 0;
    const count = Math.min(20, data.length);
    for (let i = 0; i < count; i++) sum += data[i];
    return count > 0 ? sum / (count * 255) : 0;
  }

  private ensureContext(): AudioContext {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Input gain stage
    const preGain = ctx.createGain();
    preGain.gain.value = 0.92;

    // Dedicated sub-bass boost shelf
    const bassShelf = ctx.createBiquadFilter();
    bassShelf.type = 'lowshelf';
    bassShelf.frequency.value = 85;
    bassShelf.gain.value = this.spatial.bassBoost;

    // 5-band Graphic EQ chain
    const eqNodes = EQ_BANDS.map((band) => {
      const node = ctx.createBiquadFilter();
      node.type = band.type;
      node.frequency.value = band.frequency;
      node.Q.value = band.type === 'peaking' ? 1.15 : 0.7;
      node.gain.value = this.eq[band.id];
      return node;
    });

    // Dynamic Pinna shadowing filter (smoothly dulls highs behind listener's head)
    const pinnaFilter = ctx.createBiquadFilter();
    pinnaFilter.type = 'lowpass';
    pinnaFilter.frequency.value = 18000;
    pinnaFilter.Q.value = 0.65;

    // True HRTF 3D Spatial Panner (front / back / overhead elevation)
    const panner = ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1.15;
    panner.maxDistance = 16;
    panner.rolloffFactor = 1.1;
    panner.coneInnerAngle = 360;
    panner.coneOuterAngle = 360;
    panner.coneOuterGain = 1;

    // Configure listener orientation (looking forward along -Z, +Y up)
    const listener = ctx.listener;
    if (listener.forwardX) {
      listener.forwardX.value = 0;
      listener.forwardY.value = 0;
      listener.forwardZ.value = -1;
      listener.upX.value = 0;
      listener.upY.value = 1;
      listener.upZ.value = 0;
    }

    // Parallel crisp stereo panner sweep (keeps 16D L-R motion vivid on earbuds & speakers)
    const stereoPanner = ctx.createStereoPanner();
    stereoPanner.pan.value = 0;
    const stereoBlendGain = ctx.createGain();
    stereoBlendGain.gain.value = 0.45;

    // Dry / Reverb / Cross-Ear Ping-Pong Echo buses
    const dryGain = ctx.createGain();
    const reverbNode = ctx.createConvolver();
    const reverbGain = ctx.createGain();

    const delayLeft = ctx.createDelay(1.0);
    delayLeft.delayTime.value = 0.21;
    const delayRight = ctx.createDelay(1.0);
    delayRight.delayTime.value = 0.305;
    const delayFbLeft = ctx.createGain();
    delayFbLeft.gain.value = 0.34;
    const delayFbRight = ctx.createGain();
    delayFbRight.gain.value = 0.34;
    const delayPanLeft = ctx.createStereoPanner();
    delayPanLeft.pan.value = -0.88;
    const delayPanRight = ctx.createStereoPanner();
    delayPanRight.pan.value = 0.88;
    const delayGain = ctx.createGain();

    // Master dynamics + volume + analyser
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -12;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.008;
    compressor.release.value = 0.22;

    const masterGain = ctx.createGain();
    masterGain.gain.value = this.muted ? 0 : this.volume;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.8;
    this.freqData = new Uint8Array(analyser.frequencyBinCount);
    this.waveData = new Uint8Array(analyser.fftSize);

    // Wire graph:
    // preGain -> bassShelf -> EQ chain -> pinnaFilter -> { HRTF Panner -> dryGain, StereoPanner -> stereoBlendGain } -> compressor
    // { HRTF Panner + StereoPanner } -> Reverb Convolver -> reverbGain -> compressor
    // pinnaFilter -> Ping-Pong Cross-Ear Delay (L <-> R) -> delayGain -> compressor
    preGain.connect(bassShelf);
    let tail: AudioNode = bassShelf;
    for (const eqNode of eqNodes) {
      tail.connect(eqNode);
      tail = eqNode;
    }
    tail.connect(pinnaFilter);

    pinnaFilter.connect(panner);
    panner.connect(dryGain);
    dryGain.connect(compressor);

    pinnaFilter.connect(stereoPanner);
    stereoPanner.connect(stereoBlendGain);
    stereoBlendGain.connect(compressor);

    panner.connect(reverbNode);
    stereoPanner.connect(reverbNode);
    reverbNode.connect(reverbGain);
    reverbGain.connect(compressor);

    // True ping-pong cross-ear echo: L delay feeds R delay and vice versa
    pinnaFilter.connect(delayLeft);
    delayLeft.connect(delayFbLeft);
    delayFbLeft.connect(delayRight);
    delayRight.connect(delayFbRight);
    delayFbRight.connect(delayLeft);

    delayLeft.connect(delayPanLeft);
    delayRight.connect(delayPanRight);
    delayPanLeft.connect(delayGain);
    delayPanRight.connect(delayGain);
    delayGain.connect(compressor);

    compressor.connect(masterGain);
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);

    this.preGain = preGain;
    this.bassShelf = bassShelf;
    this.eqNodes = eqNodes;
    this.pinnaFilter = pinnaFilter;
    this.panner = panner;
    this.stereoPanner = stereoPanner;
    this.stereoBlendGain = stereoBlendGain;
    this.dryGain = dryGain;
    this.reverbNode = reverbNode;
    this.reverbGain = reverbGain;
    this.delayLeft = delayLeft;
    this.delayRight = delayRight;
    this.delayFbLeft = delayFbLeft;
    this.delayFbRight = delayFbRight;
    this.delayPanLeft = delayPanLeft;
    this.delayPanRight = delayPanRight;
    this.delayGain = delayGain;
    this.compressor = compressor;
    this.masterGain = masterGain;
    this.analyser = analyser;

    this.applyReverbImpulse(this.spatial.reverbSpace);
    this.applyMixNodes();
    this.applyPannerPosition(this.lastPosition);

    return ctx;
  }

  private getImpulseBuffer(ctx: BaseAudioContext, space: ReverbSpace): AudioBuffer {
    const key = `${space}_${ctx.sampleRate}`;
    const cached = this.impulseCache.get(key);
    if (cached && ctx === this.ctx) return cached;

    const spec = REVERB_SPACES.find((s) => s.id === space) ?? REVERB_SPACES[1];
    const samples = generateImpulseSamples(
      ctx.sampleRate,
      spec.durationSec,
      spec.decay,
      spec.preDelaySec,
      spec.damping,
    );
    const buffer = ctx.createBuffer(2, samples.left.length, ctx.sampleRate);
    buffer.getChannelData(0).set(samples.left);
    buffer.getChannelData(1).set(samples.right);
    if (ctx === this.ctx) {
      this.impulseCache.set(key, buffer);
    }
    return buffer;
  }

  private applyReverbImpulse(space: ReverbSpace): void {
    if (!this.ctx || !this.reverbNode) return;
    this.reverbNode.buffer = this.getImpulseBuffer(this.ctx, space);
  }

  private applyMixNodes(): void {
    if (
      !this.ctx ||
      !this.dryGain ||
      !this.reverbGain ||
      !this.delayGain ||
      !this.bassShelf ||
      !this.stereoBlendGain
    ) {
      return;
    }
    const now = this.ctx.currentTime;
    const immersion = clamp(this.spatial.immersion ?? 0.92, 0, 1);
    if (this.spatial.enabled) {
      const wet = clamp(this.spatial.reverbMix, 0, 0.85);
      const echo = clamp(this.spatial.echoMix, 0, 0.45);
      this.dryGain.gain.setTargetAtTime(0.62 - wet * 0.18, now, 0.04);
      this.stereoBlendGain.gain.setTargetAtTime(0.32 + immersion * 0.34, now, 0.04);
      this.reverbGain.gain.setTargetAtTime(wet * 0.72, now, 0.04);
      this.delayGain.gain.setTargetAtTime(echo * (0.55 + immersion * 0.35), now, 0.04);
      this.bassShelf.gain.setTargetAtTime(this.spatial.bassBoost, now, 0.05);
    } else {
      this.dryGain.gain.setTargetAtTime(1, now, 0.04);
      this.stereoBlendGain.gain.setTargetAtTime(0, now, 0.04);
      this.reverbGain.gain.setTargetAtTime(0, now, 0.04);
      this.delayGain.gain.setTargetAtTime(0, now, 0.04);
      this.bassShelf.gain.setTargetAtTime(0, now, 0.05);
    }
  }

  private applyPannerPosition(pos: SpatialPosition): void {
    if (!this.ctx || !this.panner) return;
    const now = this.ctx.currentTime;
    const immersion = clamp(this.spatial.immersion ?? 0.92, 0, 1);
    const target = this.spatial.enabled ? pos : { x: 0, y: 0, z: -1.4 };

    if (this.panner.positionX) {
      this.panner.positionX.setTargetAtTime(target.x, now, 0.04);
      this.panner.positionY.setTargetAtTime(target.y, now, 0.04);
      this.panner.positionZ.setTargetAtTime(target.z, now, 0.04);
    } else {
      this.panner.setPosition(target.x, target.y, target.z);
    }

    if (this.stereoPanner) {
      const pan = this.spatial.enabled
        ? computeStereoPan(target.x, this.spatial.radius, immersion)
        : 0;
      this.stereoPanner.pan.setTargetAtTime(pan, now, 0.035);
    }

    if (this.pinnaFilter) {
      const cutoff = this.spatial.enabled
        ? computePinnaCutoffHz(target.z, this.spatial.radius, immersion)
        : 19500;
      this.pinnaFilter.frequency.setTargetAtTime(cutoff, now, 0.055);
    }
  }

  public async decodeUploadedFile(trackId: string, file: File): Promise<number> {
    const ctx = this.ensureContext();
    const arrayBuffer = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    this.uploadedBuffers.set(trackId, decoded);
    return decoded.duration;
  }

  public removeUploadedBuffer(trackId: string): void {
    this.uploadedBuffers.delete(trackId);
  }

  public loadTrack(track: TrackItem, autoplay = false): void {
    this.stopSourceOnly();
    this.activeTrack = track;
    this.pausedOffset = 0;

    if (track.sourceType === 'file') {
      const buf = this.uploadedBuffers.get(track.id) ?? null;
      this.activeBuffer = buf;
      this.duration = buf ? buf.duration : track.duration;
    } else {
      this.duration = track.duration;
      if (this.ctx) {
        this.activeBuffer = synthesizeTrackBuffer(this.ctx, track.motif, track.duration);
      } else {
        this.activeBuffer = null;
      }
    }

    if (autoplay) {
      this.play();
    } else {
      this.emit();
    }
  }

  public play(): void {
    if (!this.activeTrack) return;
    const ctx = this.ensureContext();

    if (!this.activeBuffer) {
      if (this.activeTrack.sourceType === 'file') {
        this.activeBuffer = this.uploadedBuffers.get(this.activeTrack.id) ?? null;
      } else {
        this.activeBuffer = synthesizeTrackBuffer(
          ctx,
          this.activeTrack.motif,
          this.activeTrack.duration,
        );
      }
    }

    if (!this.activeBuffer || !this.preGain) return;

    this.stopSourceOnly();
    const source = ctx.createBufferSource();
    source.buffer = this.activeBuffer;
    source.connect(this.preGain);

    const offset = clamp(this.pausedOffset, 0, Math.max(0, this.duration - 0.05));
    this.startCtxTime = ctx.currentTime;
    this.pausedOffset = offset;
    this.isPlaying = true;

    source.onended = () => {
      if (this.source !== source) return;
      if (this.isPlaying) {
        this.isPlaying = false;
        this.pausedOffset = 0;
        this.source = null;
        this.stopLoop();
        this.emit();
        if (this.onEndedCallback) {
          this.onEndedCallback();
        }
      }
    };

    source.start(0, offset);
    this.source = source;
    this.lastFrameTime = performance.now();
    this.startLoop();
    this.emit();
  }

  public pause(): void {
    if (!this.isPlaying) return;
    this.pausedOffset = this.getCurrentTime();
    this.isPlaying = false;
    this.stopSourceOnly();
    this.stopLoop();
    this.emit();
  }

  public togglePlay(): void {
    if (this.isPlaying) this.pause();
    else this.play();
  }

  public seek(seconds: number): void {
    const clamped = clamp(seconds, 0, Math.max(0, this.duration - 0.05));
    this.pausedOffset = clamped;
    if (this.isPlaying) {
      this.play();
    } else {
      this.emit();
    }
  }

  public setVolume(value: number): void {
    this.volume = clamp(value, 0, 1);
    if (this.ctx && this.masterGain && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.025);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.025,
      );
    }
  }

  public updateSpatial(next: SpatialSettings): void {
    const spaceChanged = next.reverbSpace !== this.spatial.reverbSpace;
    this.spatial = { ...next };
    this.lastPosition = computeSpatialPosition(this.phaseRad, this.spatial);
    if (this.ctx) {
      if (spaceChanged) {
        this.applyReverbImpulse(next.reverbSpace);
      }
      this.applyMixNodes();
      this.applyPannerPosition(this.lastPosition);
    }
    this.emit();
  }

  public updateEq(next: EqGains): void {
    this.eq = { ...next };
    if (!this.ctx || this.eqNodes.length === 0) return;
    const now = this.ctx.currentTime;
    EQ_BANDS.forEach((band, idx) => {
      const node = this.eqNodes[idx];
      if (node) {
        node.gain.setTargetAtTime(clamp(next[band.id], -12, 12), now, 0.03);
      }
    });
  }

  private stopSourceOnly(): void {
    if (this.source) {
      const prev = this.source;
      this.source = null;
      prev.onended = null;
      try {
        prev.stop();
      } catch {
        // Already stopped
      }
      prev.disconnect();
    }
  }

  private startLoop(): void {
    this.stopLoop();
    let lastEmit = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;

      if (this.isPlaying && this.spatial.enabled && this.spatial.pattern !== 'manual') {
        const dir = this.spatial.reverse ? -1 : 1;
        const radPerSec = (this.spatial.speedRpm * 2 * Math.PI) / 60;
        this.phaseRad += dir * radPerSec * dt;
      }

      this.lastPosition = computeSpatialPosition(this.phaseRad, this.spatial);
      this.applyPannerPosition(this.lastPosition);

      // Throttle React subscriber updates to ~12 Hz so 60fps canvas runs free of React overhead
      if (now - lastEmit >= 80) {
        lastEmit = now;
        this.emit();
      }

      if (this.isPlaying) {
        this.rafId = requestAnimationFrame(tick);
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((listener) => listener(snap));
  }

  /**
   * Renders the current track through the full 16D spatial + EQ + Reverb chain offline into a downloadable WAV Blob.
   */
  public async export16DWav(track: TrackItem): Promise<Blob> {
    const sampleRate = 44100;
    let sourceBuf: AudioBuffer;
    if (track.sourceType === 'file') {
      const existing = this.uploadedBuffers.get(track.id);
      if (!existing) throw new Error('Audio buffer is not loaded yet.');
      sourceBuf = existing;
    } else {
      const tempCtx = this.ensureContext();
      sourceBuf = synthesizeTrackBuffer(tempCtx, track.motif, Math.min(track.duration, 48));
    }

    // Cap offline export to 90 seconds to stay responsive inside browsers
    const renderDuration = Math.min(sourceBuf.duration, 90);
    const frameCount = Math.floor(renderDuration * sampleRate);
    const offline = new OfflineAudioContext(2, frameCount, sampleRate);

    const src = offline.createBufferSource();
    src.buffer = sourceBuf;

    const bassShelf = offline.createBiquadFilter();
    bassShelf.type = 'lowshelf';
    bassShelf.frequency.value = 85;
    bassShelf.gain.value = this.spatial.enabled ? this.spatial.bassBoost : 0;

    let tail: AudioNode = bassShelf;
    src.connect(bassShelf);
    for (const band of EQ_BANDS) {
      const node = offline.createBiquadFilter();
      node.type = band.type;
      node.frequency.value = band.frequency;
      node.Q.value = band.type === 'peaking' ? 1.15 : 0.7;
      node.gain.value = this.eq[band.id];
      tail.connect(node);
      tail = node;
    }

    const pinnaFilter = offline.createBiquadFilter();
    pinnaFilter.type = 'lowpass';
    pinnaFilter.frequency.value = 18500;
    pinnaFilter.Q.value = 0.65;

    const panner = offline.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1.15;
    panner.maxDistance = 16;
    panner.rolloffFactor = 1.1;

    const stereoPanner = offline.createStereoPanner();
    const stereoBlend = offline.createGain();
    const immersion = clamp(this.spatial.immersion ?? 0.92, 0, 1);
    stereoBlend.gain.value = this.spatial.enabled ? 0.32 + immersion * 0.34 : 0;

    // Schedule 16D spatial orbit + pinna shadowing + stereo sweep keyframes
    const stepSec = 0.08;
    const dir = this.spatial.reverse ? -1 : 1;
    const radPerSec = (this.spatial.speedRpm * 2 * Math.PI) / 60;
    for (let t = 0; t <= renderDuration; t += stepSec) {
      const phase =
        this.spatial.enabled && this.spatial.pattern !== 'manual' ? dir * radPerSec * t : 0;
      const pos = this.spatial.enabled
        ? computeSpatialPosition(phase, this.spatial)
        : { x: 0, y: 0, z: -1.4 };
      panner.positionX.setValueAtTime(pos.x, t);
      panner.positionY.setValueAtTime(pos.y, t);
      panner.positionZ.setValueAtTime(pos.z, t);
      stereoPanner.pan.setValueAtTime(
        this.spatial.enabled ? computeStereoPan(pos.x, this.spatial.radius, immersion) : 0,
        t,
      );
      pinnaFilter.frequency.setValueAtTime(
        this.spatial.enabled ? computePinnaCutoffHz(pos.z, this.spatial.radius, immersion) : 19500,
        t,
      );
    }

    const wet = this.spatial.enabled ? clamp(this.spatial.reverbMix, 0, 0.85) : 0;
    const dryGain = offline.createGain();
    dryGain.gain.value = this.spatial.enabled ? 0.62 - wet * 0.18 : 1;

    const reverb = offline.createConvolver();
    reverb.buffer = this.getImpulseBuffer(offline, this.spatial.reverbSpace);
    const reverbGain = offline.createGain();
    reverbGain.gain.value = wet * 0.72;

    const comp = offline.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.ratio.value = 4;

    tail.connect(pinnaFilter);
    pinnaFilter.connect(panner);
    panner.connect(dryGain);
    dryGain.connect(comp);
    pinnaFilter.connect(stereoPanner);
    stereoPanner.connect(stereoBlend);
    stereoBlend.connect(comp);
    panner.connect(reverb);
    stereoPanner.connect(reverb);
    reverb.connect(reverbGain);
    reverbGain.connect(comp);
    comp.connect(offline.destination);

    src.start(0);
    const rendered = await offline.startRendering();
    const chL = rendered.getChannelData(0);
    const chR = rendered.numberOfChannels > 1 ? rendered.getChannelData(1) : chL;
    const wavBytes = buildWavBuffer([chL, chR], sampleRate);
    return new Blob([wavBytes], { type: 'audio/wav' });
  }

  public dispose(): void {
    this.pause();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const audioEngine = new AuraAudioEngine();
