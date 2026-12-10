/**
 * Unified 4-Track Web Audio Studio Mixer, Procedural Ambience & Tri-Mode TTS Lip-Sync Engine (Mixel Phase A1)
 *
 * - Track 1: Scene-matched BGM player (1.0s crossfade, custom MP3 upload, standalone Web Audio synth fallback)
 * - Track 2: 0 KB procedural ambient soundscapes (rain on window, sakura breeze + wind chimes, café vinyl, cosmic pad)
 * - Track 3: Tri-mode Voice & TTS (Free Browser Web Speech, OpenAI-compat / local Kokoro & Voicebox, Audio Clip upload)
 *            routed through 4 KB FFT `VowelFormantAnalyzer` for exact A/I/U/E/O 5-vowel lip-sync + inline emotion cues!
 * - Track 4: Subtle tactile Micro-SFX (cheek pinch boing, head-pat sparkle chime, puffed pop)
 * - Sidechain Auto-Ducking: ducks BGM smoothly when voice speaks
 * - Recording Mux Output: `getRecordableAudioStream()` feeds directly into `StageVideoRecorder` for audio-muxed 1080p clips!
 */

import {
  BGM_TRACKS,
  estimateSyllableVowel,
  parseVoiceScript,
  VOWEL_PRESETS,
  type AmbienceId,
  type ExpressionId,
  type HostedAnimeVoiceId,
  type MotionId,
  type VowelId,
} from '@mixel/live2d-engine';
import { VowelFormantAnalyzer, type LipSyncVowelFrame } from '@mixel/live2d-tracker';
import { getHostBridge } from '../services/api';

export type TtsProviderMode = 'browser' | 'mixel-credits' | 'openai-compat';

export interface TtsSettings {
  mode: TtsProviderMode;
  voiceLang: 'ja-JP' | 'en-US' | 'zh-CN' | 'ko-KR';
  hostedVoiceId: HostedAnimeVoiceId;
  teaseOnClick: boolean;
  browserVoiceUri: string;
  pitch: number; // 0.7..1.5
  rate: number; // 0.7..1.4
  apiBaseUrl: string; // e.g. https://api.openai.com/v1 or http://127.0.0.1:8880/v1 (Kokoro)
  apiKey: string;
  model: string; // e.g. gpt-4o-mini-tts or kokoro
  voice: string; // e.g. nova / shimmer / af_heart
}

export interface StudioMixerState {
  bgmPlaying: boolean;
  bgmTrackId: string;
  customBgmName: string | null;
  autoMatchRoom: boolean;
  ambience: AmbienceId;
  bgmVolume: number; // 0..1
  ambienceVolume: number; // 0..1
  voiceVolume: number; // 0..1
  sfxVolume: number; // 0..1
  speaking: boolean;
  hasLastVoiceBlob: boolean;
}

export interface SpeakCallbacks {
  onExpression?: (id: ExpressionId) => void;
  onMotion?: (id: MotionId) => void;
  onStateChange?: (speaking: boolean) => void;
  onEnd?: () => void;
  onError?: (msg: string) => void;
}

const TTS_CFG_KEY = 'mixel_live2d_tts_cfg_v1';
const TTS_KEY_SESSION = 'mixel_live2d_tts_apikey_v1';

export function loadStoredTtsSettings(): TtsSettings {
  const defaults: TtsSettings = {
    mode: 'browser',
    voiceLang: 'ja-JP',
    hostedVoiceId: 'mixel_cute_ja',
    teaseOnClick: true,
    browserVoiceUri: '',
    pitch: 1.24,
    rate: 1.06,
    apiBaseUrl: 'https://api.openai.com/v1',
    apiKey: '',
    model: 'gpt-4o-mini-tts',
    voice: 'coral',
  };
  try {
    const raw = localStorage.getItem(TTS_CFG_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const apiKey = sessionStorage.getItem(TTS_KEY_SESSION) || '';
    return { ...defaults, ...parsed, apiKey };
  } catch {
    return defaults;
  }
}

export function saveStoredTtsSettings(cfg: TtsSettings): void {
  try {
    const { apiKey, ...nonSecret } = cfg;
    localStorage.setItem(TTS_CFG_KEY, JSON.stringify(nonSecret));
    if (apiKey.trim()) sessionStorage.setItem(TTS_KEY_SESSION, apiKey.trim());
    else sessionStorage.removeItem(TTS_KEY_SESSION);
  } catch {
    // ignore storage errors
  }
}

export class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private recordDest: MediaStreamAudioDestinationNode | null = null;

  // Track 1: BGM
  private bgmBus: GainNode | null = null;
  private bgmDuckGain: GainNode | null = null;
  private bgmAnalyser: AnalyserNode | null = null;
  private bgmFreqBuf: Uint8Array<ArrayBuffer> | null = null;
  private bgmSource: AudioBufferSourceNode | null = null;
  private bgmSourceGain: GainNode | null = null;
  private bgmSynthTimer: number | null = null;
  private bgmBufferCache = new Map<string, AudioBuffer>();
  private customBgmUrl: string | null = null;
  private customBgmName: string | null = null;
  private bgmPlaying = false;
  private bgmTrackId = 'lofi-1';
  private bgmLoadSeq = 0;

  // Track 2: Ambience
  private ambBus: GainNode | null = null;
  private ambNoiseSrc: AudioBufferSourceNode | null = null;
  private ambChimeTimer: number | null = null;
  private ambKind: AmbienceId = 'none';
  private pinkNoiseBuf: AudioBuffer | null = null;

  // Track 3: Voice & TTS
  private voiceBus: GainNode | null = null;
  private voiceAnalyser: AnalyserNode | null = null;
  private voiceTimeBuf: Uint8Array<ArrayBuffer> | null = null;
  private voiceFreqDbBuf: Float32Array<ArrayBuffer> | null = null;
  private voicePowerBuf: Float32Array | null = null;
  private voiceSource: AudioBufferSourceNode | null = null;
  private formant = new VowelFormantAnalyzer();
  private speaking = false;
  private speechModeActive: 'none' | 'buffer' | 'browser' = 'none';
  private browserVowel: VowelId = 'REST';
  private browserPulsePhase = 0;
  private browserSyllableDecay = 0;
  private cueTimers: number[] = [];
  private lastVoiceBlob: Blob | null = null;

  // Track 4: Micro-SFX
  private sfxBus: GainNode | null = null;

  // Mixer volumes
  private bgmVol = 0.42;
  private ambVol = 0.35;
  private voiceVol = 0.92;
  private sfxVol = 0.45;
  private autoMatchRoom = true;

  private listeners = new Set<() => void>();

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    for (const fn of this.listeners) fn();
  }

  public getState(): StudioMixerState {
    return {
      bgmPlaying: this.bgmPlaying,
      bgmTrackId: this.bgmTrackId,
      customBgmName: this.customBgmName,
      autoMatchRoom: this.autoMatchRoom,
      ambience: this.ambKind,
      bgmVolume: this.bgmVol,
      ambienceVolume: this.ambVol,
      voiceVolume: this.voiceVol,
      sfxVolume: this.sfxVol,
      speaking: this.speaking,
      hasLastVoiceBlob: Boolean(this.lastVoiceBlob),
    };
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const ctx = new AudioContext();
      this.ctx = ctx;

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = 1.0;
      this.masterGain.connect(ctx.destination);

      if (typeof ctx.createMediaStreamDestination === 'function') {
        this.recordDest = ctx.createMediaStreamDestination();
        this.masterGain.connect(this.recordDest);
      }

      // BGM chain
      this.bgmBus = ctx.createGain();
      this.bgmBus.gain.value = this.bgmVol;
      this.bgmDuckGain = ctx.createGain();
      this.bgmDuckGain.gain.value = 1.0;
      this.bgmAnalyser = ctx.createAnalyser();
      this.bgmAnalyser.fftSize = 256;
      this.bgmFreqBuf = new Uint8Array(new ArrayBuffer(this.bgmAnalyser.frequencyBinCount));
      this.bgmBus.connect(this.bgmDuckGain);
      this.bgmDuckGain.connect(this.bgmAnalyser);
      this.bgmAnalyser.connect(this.masterGain);

      // Ambience chain
      this.ambBus = ctx.createGain();
      this.ambBus.gain.value = this.ambVol;
      this.ambBus.connect(this.masterGain);

      // Voice / TTS chain
      this.voiceBus = ctx.createGain();
      this.voiceBus.gain.value = this.voiceVol;
      this.voiceAnalyser = ctx.createAnalyser();
      this.voiceAnalyser.fftSize = 1024;
      this.voiceAnalyser.smoothingTimeConstant = 0.42;
      this.voiceTimeBuf = new Uint8Array(new ArrayBuffer(this.voiceAnalyser.fftSize));
      this.voiceFreqDbBuf = new Float32Array(new ArrayBuffer(this.voiceAnalyser.frequencyBinCount * 4));
      this.voicePowerBuf = new Float32Array(this.voiceAnalyser.frequencyBinCount);
      this.voiceBus.connect(this.voiceAnalyser);
      this.voiceAnalyser.connect(this.masterGain);

      // Micro-SFX chain
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = this.sfxVol;
      this.sfxBus.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** Returns live MediaStream containing BGM + Ambience + Neural/Clip Voice + SFX for 1080p recording. */
  public getRecordableAudioStream(): MediaStream | null {
    if (!this.ctx || !this.recordDest) return null;
    if (!this.bgmPlaying && this.ambKind === 'none' && !this.speaking) return null;
    return this.recordDest.stream;
  }

  public setAutoMatchRoom(on: boolean): void {
    this.autoMatchRoom = on;
    this.emit();
  }

  public setBgmVolume(v: number): void {
    this.bgmVol = Math.max(0, Math.min(1, v));
    if (this.bgmBus && this.ctx) {
      this.bgmBus.gain.setTargetAtTime(this.bgmVol, this.ctx.currentTime, 0.04);
    }
    this.emit();
  }

  public setAmbienceVolume(v: number): void {
    this.ambVol = Math.max(0, Math.min(1, v));
    if (this.ambBus && this.ctx) {
      this.ambBus.gain.setTargetAtTime(this.ambVol, this.ctx.currentTime, 0.05);
    }
    this.emit();
  }

  public setVoiceVolume(v: number): void {
    this.voiceVol = Math.max(0, Math.min(1, v));
    if (this.voiceBus && this.ctx) {
      this.voiceBus.gain.setTargetAtTime(this.voiceVol, this.ctx.currentTime, 0.04);
    }
    this.emit();
  }

  public setSfxVolume(v: number): void {
    this.sfxVol = Math.max(0, Math.min(1, v));
    if (this.sfxBus && this.ctx) {
      this.sfxBus.gain.setTargetAtTime(this.sfxVol, this.ctx.currentTime, 0.03);
    }
    this.emit();
  }

  private duckBgm(duck: boolean): void {
    if (!this.bgmDuckGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.bgmDuckGain.gain.cancelScheduledValues(now);
    this.bgmDuckGain.gain.setTargetAtTime(duck ? 0.24 : 1.0, now, duck ? 0.08 : 0.22);
  }

  private stopCurrentBgmNodes(fadeSec = 0.45): void {
    if (this.bgmSynthTimer !== null) {
      window.clearInterval(this.bgmSynthTimer);
      this.bgmSynthTimer = null;
    }
    const oldSrc = this.bgmSource;
    const oldGain = this.bgmSourceGain;
    this.bgmSource = null;
    this.bgmSourceGain = null;
    if (oldSrc && oldGain && this.ctx) {
      const now = this.ctx.currentTime;
      oldGain.gain.cancelScheduledValues(now);
      oldGain.gain.setValueAtTime(oldGain.gain.value, now);
      oldGain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      window.setTimeout(() => {
        try {
          oldSrc.stop();
          oldSrc.disconnect();
          oldGain.disconnect();
        } catch {
          // already stopped
        }
      }, Math.round(fadeSec * 1000) + 60);
    }
  }

  /** Soft procedural Web Audio pad loop fallback when running standalone without /mixel-radio MP3s. */
  private startProceduralBgmFallback(style: 'synthwave' | 'lofi' | 'guofeng' | 'arcade' | 'boss'): void {
    const ctx = this.ensureContext();
    const chords: Record<typeof style, number[][]> = {
      lofi: [[261.6, 329.6, 392.0, 493.9], [220.0, 261.6, 329.6, 392.0], [174.6, 220.0, 261.6, 329.6], [196.0, 246.9, 293.7, 392.0]],
      synthwave: [[146.8, 220.0, 293.7, 349.2], [116.5, 174.6, 233.1, 293.7], [130.8, 196.0, 261.6, 329.6], [110.0, 164.8, 220.0, 261.6]],
      guofeng: [[293.7, 329.6, 440.0, 587.3], [246.9, 293.7, 392.0, 493.9], [220.0, 293.7, 329.6, 440.0], [261.6, 329.6, 392.0, 523.3]],
      arcade: [[261.6, 329.6, 392.0, 523.3], [293.7, 369.9, 440.0, 587.3], [246.9, 311.1, 392.0, 493.9], [220.0, 261.6, 329.6, 440.0]],
      boss: [[146.8, 174.6, 220.0, 293.7], [130.8, 164.8, 196.0, 261.6], [116.5, 146.8, 174.6, 233.1], [110.0, 138.6, 164.8, 220.0]],
    };
    const seq = chords[style];
    let step = 0;

    const triggerChord = () => {
      if (!this.bgmPlaying || !this.bgmBus || !this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = seq[step % seq.length];
      step++;
      for (const freq of notes) {
        const osc = ctx.createOscillator();
        const filt = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = style === 'synthwave' ? 'sawtooth' : 'triangle';
        osc.frequency.value = freq;
        filt.type = 'lowpass';
        filt.frequency.value = style === 'synthwave' ? 920 : 680;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.055, now + 0.45);
        g.gain.exponentialRampToValueAtTime(0.001, now + 2.35);
        osc.connect(filt);
        filt.connect(g);
        g.connect(this.bgmBus);
        osc.start(now);
        osc.stop(now + 2.4);
      }
    };

    triggerChord();
    this.bgmSynthTimer = window.setInterval(triggerChord, 2300);
  }

  public async playBgm(trackId?: string): Promise<void> {
    const ctx = this.ensureContext();
    const targetId = trackId ?? this.bgmTrackId;
    this.bgmTrackId = targetId;
    this.bgmPlaying = true;
    this.emit();

    const seq = ++this.bgmLoadSeq;
    const isCustom = targetId === 'custom' && Boolean(this.customBgmUrl);
    const spec = BGM_TRACKS.find((t) => t.id === targetId) ?? BGM_TRACKS[0];
    const url = isCustom ? this.customBgmUrl! : spec.url;

    try {
      let buf = this.bgmBufferCache.get(url);
      if (!buf) {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const arr = await res.arrayBuffer();
        buf = await ctx.decodeAudioData(arr);
        if (!isCustom) this.bgmBufferCache.set(url, buf);
      }
      if (seq !== this.bgmLoadSeq || !this.bgmPlaying) return;

      this.stopCurrentBgmNodes(0.85);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(1.0, now + 0.95);
      src.connect(gain);
      gain.connect(this.bgmBus!);
      src.start(now);
      this.bgmSource = src;
      this.bgmSourceGain = gain;
    } catch {
      if (seq !== this.bgmLoadSeq || !this.bgmPlaying) return;
      // Standalone OSS fallback when /mixel-radio/*.mp3 isn't mounted
      this.stopCurrentBgmNodes(0.3);
      this.startProceduralBgmFallback(spec.synthStyle);
    }
  }

  public stopBgm(): void {
    this.bgmLoadSeq++;
    this.bgmPlaying = false;
    this.stopCurrentBgmNodes(0.35);
    this.emit();
  }

  public toggleBgm(): void {
    if (this.bgmPlaying) this.stopBgm();
    else void this.playBgm();
  }

  public async setCustomBgmFile(file: File): Promise<void> {
    if (this.customBgmUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(this.customBgmUrl);
    }
    this.customBgmUrl = URL.createObjectURL(file);
    this.customBgmName = file.name.replace(/\.[^.]+$/, '').slice(0, 28);
    await this.playBgm('custom');
  }

  /** Normalized live BGM energy [0..1] for 3D Cyber Room LED equalizer bars! */
  public getBgmEnergy(): number {
    if (!this.bgmPlaying || !this.bgmAnalyser || !this.bgmFreqBuf) return 0;
    this.bgmAnalyser.getByteFrequencyData(this.bgmFreqBuf);
    let sum = 0;
    const bins = Math.min(36, this.bgmFreqBuf.length);
    for (let i = 1; i < bins; i++) sum += this.bgmFreqBuf[i];
    return Math.min(1, (sum / (bins * 255)) * 1.45);
  }

  // ---- TRACK 2: Procedural Ambient Soundscapes (0 KB!) ----
  private ensurePinkNoise(ctx: AudioContext): AudioBuffer {
    if (this.pinkNoiseBuf && this.pinkNoiseBuf.sampleRate === ctx.sampleRate) {
      return this.pinkNoiseBuf;
    }
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const out = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.045;
        b6 = w * 0.115926;
      }
    }
    this.pinkNoiseBuf = buf;
    return buf;
  }

  public setAmbience(kind: AmbienceId): void {
    this.ambKind = kind;
    if (this.ambNoiseSrc) {
      try {
        this.ambNoiseSrc.stop();
        this.ambNoiseSrc.disconnect();
      } catch {
        // ignore
      }
      this.ambNoiseSrc = null;
    }
    if (this.ambChimeTimer !== null) {
      window.clearInterval(this.ambChimeTimer);
      this.ambChimeTimer = null;
    }

    if (kind === 'none') {
      this.emit();
      return;
    }

    const ctx = this.ensureContext();
    const src = ctx.createBufferSource();
    src.buffer = this.ensurePinkNoise(ctx);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (kind === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 0.55;
      gain.gain.value = 0.72;
    } else if (kind === 'breeze_chime') {
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      gain.gain.value = 0.42;
      // Periodic delicate glass wind-chime pings
      const chimeFreqs = [1046.5, 1174.7, 1318.5, 1568.0, 1760.0];
      this.ambChimeTimer = window.setInterval(() => {
        if (this.ambKind !== 'breeze_chime' || !this.ctx || !this.ambBus) return;
        if (Math.random() > 0.52) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const cg = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = chimeFreqs[Math.floor(Math.random() * chimeFreqs.length)];
        cg.gain.setValueAtTime(0.0001, now);
        cg.gain.linearRampToValueAtTime(0.055, now + 0.02);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);
        osc.connect(cg);
        cg.connect(this.ambBus);
        osc.start(now);
        osc.stop(now + 1.9);
      }, 2400);
    } else if (kind === 'cafe_vinyl') {
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      gain.gain.value = 0.34;
    } else {
      // cosmic deep shimmer
      filter.type = 'lowpass';
      filter.frequency.value = 280;
      gain.gain.value = 0.45;
    }

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambBus!);
    src.start();
    this.ambNoiseSrc = src;
    this.emit();
  }

  // ---- TRACK 4: Micro-SFX Synthesizer ----
  public playSfx(kind: 'pat' | 'pinch' | 'puffed'): void {
    if (this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!this.sfxBus) return;
    const now = ctx.currentTime;

    if (kind === 'pinch') {
      // Cute elastic mochi boing
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(290, now);
      osc.frequency.exponentialRampToValueAtTime(480, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.18);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (kind === 'pat') {
      // Soft two-note warm sparkle chime
      [659.25, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const t0 = now + idx * 0.065;
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(0.1, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
        osc.connect(g);
        g.connect(this.sfxBus!);
        osc.start(t0);
        osc.stop(t0 + 0.34);
      });
    } else if (kind === 'puffed') {
      // Playful comic pout pop
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.14);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.18);
    }
  }

  // ---- TRACK 3: Tri-Mode Voice & TTS Director ----
  private clearCueTimers(): void {
    for (const id of this.cueTimers) window.clearTimeout(id);
    this.cueTimers = [];
  }

  public stopVoice(): void {
    this.clearCueTimers();
    if (this.voiceSource) {
      try {
        this.voiceSource.stop();
        this.voiceSource.disconnect();
      } catch {
        // ignore
      }
      this.voiceSource = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    this.speaking = false;
    this.speechModeActive = 'none';
    this.browserVowel = 'REST';
    this.browserSyllableDecay = 0;
    this.duckBgm(false);
    this.emit();
  }

  public async playVoiceBlob(
    blob: Blob,
    cues: Array<{ progress: number; kind: 'expression' | 'motion'; id: ExpressionId | MotionId }> = [],
    callbacks: SpeakCallbacks = {}
  ): Promise<void> {
    this.stopVoice();
    const ctx = this.ensureContext();
    const arr = await blob.arrayBuffer();
    const buf = await ctx.decodeAudioData(arr);

    this.lastVoiceBlob = blob;
    this.formant.reset();
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.voiceBus!);
    this.voiceSource = src;

    this.speaking = true;
    this.speechModeActive = 'buffer';
    this.duckBgm(true);
    callbacks.onStateChange?.(true);
    this.emit();

    const durationMs = Math.max(250, buf.duration * 1000);
    for (const cue of cues) {
      const delay = Math.round(cue.progress * durationMs);
      const tid = window.setTimeout(() => {
        if (cue.kind === 'expression') callbacks.onExpression?.(cue.id as ExpressionId);
        else callbacks.onMotion?.(cue.id as MotionId);
      }, delay);
      this.cueTimers.push(tid);
    }

    src.onended = () => {
      if (this.voiceSource === src) {
        this.voiceSource = null;
        this.speaking = false;
        this.speechModeActive = 'none';
        this.clearCueTimers();
        this.duckBgm(false);
        callbacks.onStateChange?.(false);
        callbacks.onEnd?.();
        this.emit();
      }
    };

    src.start();
  }

  public async replayLastVoice(callbacks: SpeakCallbacks = {}): Promise<void> {
    if (!this.lastVoiceBlob) return;
    await this.playVoiceBlob(this.lastVoiceBlob, [], callbacks);
  }

  public downloadLastVoice(filename = 'mixel_voice.mp3'): void {
    if (!this.lastVoiceBlob) return;
    const url = URL.createObjectURL(this.lastVoiceBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  public async speakScript(
    rawScript: string,
    ttsCfg: TtsSettings,
    locale: string,
    callbacks: SpeakCallbacks = {},
    options: { fallbackToBrowserOnError?: boolean; overridePitch?: number; overrideRate?: number; overrideLang?: string; overrideHostedVoice?: HostedAnimeVoiceId } = {}
  ): Promise<void> {
    const parsed = parseVoiceScript(rawScript);
    if (!parsed.plainText) return;

    this.stopVoice();

    // Mode C: Mixel Hosted AI Credits High-Fidelity Japanese Anime Voices (/api/toolbox/live2d/tts · 2 Credits)
    if (ttsCfg.mode === 'mixel-credits') {
      try {
        const host = getHostBridge();
        const gateway = (host?.creditsGatewayUrl || '/backend/api/toolbox/live2d').replace(/\/+$/, '');
        const res = await fetch(`${gateway}/tts`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: parsed.plainText.slice(0, 320),
            voiceId: options.overrideHostedVoice || ttsCfg.hostedVoiceId || 'mixel_cute_ja',
            speed: options.overrideRate || ttsCfg.rate || 1.04,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || typeof data?.audioUrl !== 'string') {
          throw new Error(data?.message || data?.error || `Hosted TTS unavailable (${res.status})`);
        }
        if (typeof data?.aiCreditsBalance === 'number') {
          host?.onBalanceChange?.(data.aiCreditsBalance);
        }
        const audioBlob = await (await fetch(data.audioUrl)).blob();
        await this.playVoiceBlob(audioBlob, parsed.cues, callbacks);
        return;
      } catch (err) {
        if (!options.fallbackToBrowserOnError) throw err;
        // Graceful fallback to cute Japanese Browser TTS for teasing interactions
      }
    }

    // Mode B: OpenAI-Compatible / Local Neural TTS (OpenAI, SiliconFlow, Kokoro-FastAPI, Voicebox)
    if (ttsCfg.mode === 'openai-compat') {
      try {
        const base = (ttsCfg.apiBaseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (ttsCfg.apiKey.trim()) {
          headers.Authorization = `Bearer ${ttsCfg.apiKey.trim()}`;
        }
        const res = await fetch(`${base}/audio/speech`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model: ttsCfg.model || 'gpt-4o-mini-tts',
            voice: ttsCfg.voice || 'coral',
            input: parsed.plainText,
            response_format: 'mp3',
            speed: Math.max(0.5, Math.min(2.0, options.overrideRate || ttsCfg.rate || 1.0)),
          }),
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          throw new Error(`TTS request failed (${res.status}): ${errText.slice(0, 140)}`);
        }
        const blob = await res.blob();
        await this.playVoiceBlob(blob, parsed.cues, callbacks);
        return;
      } catch (err) {
        if (!options.fallbackToBrowserOnError) throw err;
      }
    }

    // Mode A: Free Zero-Key Browser Web Speech API (Japanese cute/teasing female voice prioritized!)
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      throw new Error('Browser Speech Synthesis is unavailable in this browser.');
    }

    this.ensureContext();
    const speechLang = options.overrideLang || ttsCfg.voiceLang || (locale === 'ja' ? 'ja-JP' : 'ja-JP');
    const utter = new SpeechSynthesisUtterance(parsed.plainText);
    utter.lang = speechLang;
    utter.pitch = Math.max(0.5, Math.min(1.8, options.overridePitch ?? ttsCfg.pitch ?? 1.24));
    utter.rate = Math.max(0.6, Math.min(1.6, options.overrideRate ?? ttsCfg.rate ?? 1.06));
    utter.volume = this.voiceVol;

    const voices = window.speechSynthesis.getVoices();
    const langPrefix = speechLang.slice(0, 2).toLowerCase();
    const picked =
      (ttsCfg.browserVoiceUri
        ? voices.find((v) => v.voiceURI === ttsCfg.browserVoiceUri && v.lang.toLowerCase().startsWith(langPrefix))
        : undefined) ||
      voices.find(
        (v) =>
          v.lang.toLowerCase().startsWith(langPrefix) &&
          /nanami|google 日本語|kyoko|haruka|o-ren|ayumi|sayaka|shiori|xiaoxiao|aria|samantha|female/i.test(v.name)
      ) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
    if (picked) utter.voice = picked;

    const firedCues = new Set<number>();
    const fireUpTo = (charIdx: number) => {
      parsed.cues.forEach((cue, i) => {
        if (!firedCues.has(i) && cue.charIndex <= charIdx) {
          firedCues.add(i);
          if (cue.kind === 'expression') callbacks.onExpression?.(cue.id as ExpressionId);
          else callbacks.onMotion?.(cue.id as MotionId);
        }
      });
    };

    utter.onstart = () => {
      this.speaking = true;
      this.speechModeActive = 'browser';
      this.browserPulsePhase = 0;
      this.browserSyllableDecay = 1;
      this.duckBgm(true);
      callbacks.onStateChange?.(true);
      this.emit();
      fireUpTo(0);

      // Fallback timer schedule in case a voice does not emit `onboundary` (common on some CJK system voices)
      const estMs = Math.max(1200, (parsed.plainText.length / Math.max(4, 11 * utter.rate)) * 1000);
      parsed.cues.forEach((cue, i) => {
        const tid = window.setTimeout(() => {
          if (!firedCues.has(i) && this.speaking) {
            firedCues.add(i);
            if (cue.kind === 'expression') callbacks.onExpression?.(cue.id as ExpressionId);
            else callbacks.onMotion?.(cue.id as MotionId);
          }
        }, Math.round(cue.progress * estMs));
        this.cueTimers.push(tid);
      });
    };

    utter.onboundary = (ev) => {
      const idx = ev.charIndex || 0;
      fireUpTo(idx);
      const frag = parsed.plainText.slice(idx, idx + Math.max(1, ev.charLength || 2));
      this.browserVowel = estimateSyllableVowel(frag);
      this.browserSyllableDecay = 1.0;
    };

    const finish = () => {
      this.clearCueTimers();
      this.speaking = false;
      this.speechModeActive = 'none';
      this.browserVowel = 'REST';
      this.browserSyllableDecay = 0;
      this.duckBgm(false);
      callbacks.onStateChange?.(false);
      callbacks.onEnd?.();
      this.emit();
    };
    utter.onend = finish;
    utter.onerror = (ev) => {
      finish();
      if (ev.error !== 'interrupted' && ev.error !== 'canceled') {
        callbacks.onError?.(`Speech synthesis error: ${ev.error}`);
      }
    };

    window.speechSynthesis.speak(utter);
  }

  /**
   * Sample live 5-vowel lip-sync frame inside StageViewport's 60 FPS `tick` loop!
   * - For Neural TTS / Audio Clip: runs exact 4 KB FFT formant analysis on live Web Audio PCM!
   * - For Free Browser Web Speech: synthesizes smooth organic syllable mouth kinematics!
   */
  public getLiveVoiceLipSync(dtSec: number): LipSyncVowelFrame | null {
    if (!this.speaking) return null;

    if (
      this.speechModeActive === 'buffer' &&
      this.voiceAnalyser &&
      this.ctx &&
      this.voiceTimeBuf &&
      this.voiceFreqDbBuf &&
      this.voicePowerBuf
    ) {
      this.voiceAnalyser.getByteTimeDomainData(this.voiceTimeBuf);
      let sum = 0;
      for (let i = 0; i < this.voiceTimeBuf.length; i++) {
        const n = (this.voiceTimeBuf[i] - 128) / 128;
        sum += n * n;
      }
      const rms = Math.sqrt(sum / this.voiceTimeBuf.length);
      const loudness = Math.max(0, Math.min(1, (rms - 0.012) * 5.8));

      this.voiceAnalyser.getFloatFrequencyData(this.voiceFreqDbBuf);
      for (let i = 0; i < this.voiceFreqDbBuf.length; i++) {
        const db = this.voiceFreqDbBuf[i];
        this.voicePowerBuf[i] = Number.isFinite(db) && db > -140 ? Math.pow(10, db / 10) : 0;
      }
      const binHz = this.ctx.sampleRate / this.voiceAnalyser.fftSize;
      return this.formant.pushPowerSpectrum(this.voicePowerBuf, binHz, loudness, dtSec);
    }

    if (this.speechModeActive === 'browser') {
      this.browserPulsePhase += dtSec * 15.5;
      this.browserSyllableDecay = Math.max(0.28, this.browserSyllableDecay * Math.exp(-3.4 * dtSec));
      const cadence = 0.42 + 0.58 * Math.abs(Math.sin(this.browserPulsePhase));
      const open = Math.min(0.92, cadence * this.browserSyllableDecay * 0.85);
      const v: VowelId = this.browserVowel === 'REST' ? 'A' : this.browserVowel;
      const preset = VOWEL_PRESETS.find((p) => p.id === v);
      return {
        mouthOpenY: open,
        mouthForm: (preset?.params.mouthForm ?? 0) * 0.85,
        mouthFunnel: (preset?.params.mouthFunnel ?? 0) * open,
        mouthPucker: (preset?.params.mouthPucker ?? 0) * open,
        vowelCue: v === 'O' || v === 'U' ? -0.7 : v === 'I' ? 0.7 : 0,
        vowel: v,
      };
    }

    return null;
  }
}

export const studioAudioEngine = new StudioAudioEngine();
