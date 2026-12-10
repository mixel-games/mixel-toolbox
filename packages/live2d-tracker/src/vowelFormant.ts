/**
 * Zero-Dependency 4 KB Auto-Calibrating FFT Formant Vowel Lip-Sync (Mixel P3)
 *
 * Classifies live voice or audio PCM/power spectra into round (O/U), open (A/E),
 * and wide (I/E) mouth visemes by measuring two formant band ratios:
 * - back  = dB(300..900 Hz / 1800..3500 Hz): high for O/U (~30+ dB), low for I/E (~9 dB)
 * - close = dB(250..650 Hz / 650..1300 Hz):  high for I/U, negative for open A
 *
 * Automatically tracks the speaker's vocal balance (`centerDb`) over voiced frames so
 * deep baritone voices, bright soprano voices, and dull microphones all produce crisp,
 * balanced A/I/U/E/O lip-sync without getting stuck on one mouth shape.
 */

import type { VowelId } from '@mixel/live2d-engine';

const BACK_LO = 300;
const BACK_MID = 900;
const BACK_HI_LO = 1800;
const BACK_HI_HI = 3500;

const CLOSE_LO = 250;
const CLOSE_MID = 650;
const CLOSE_HI = 1300;

const PRIOR_CENTER_DB = 15.0;
const ROUND_SPAN_DB = 10.0;
const WIDE_SPAN_DB = 3.2;
const CLOSE_GATE_DB = 7.5;

export interface LipSyncVowelFrame {
  mouthOpenY: number;
  mouthForm: number;
  mouthFunnel: number;
  mouthPucker: number;
  /** Continuous vowel axis: -1 (round O/U) .. 0 (open A/E) .. +1 (wide I/E) */
  vowelCue: number;
  vowel: VowelId;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** In-place radix-2 Cooley-Tukey FFT on power-of-two arrays. */
export function radix2Fft(re: Float32Array, im: Float32Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    const half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < half; k++) {
        const p = i + k;
        const q = p + half;
        const tr = re[q] * cr - im[q] * ci;
        const ti = re[q] * ci + im[q] * cr;
        re[q] = re[p] - tr;
        im[q] = im[p] - ti;
        re[p] += tr;
        im[p] += ti;
        const nextCr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nextCr;
      }
    }
  }
}

/** Compute Blackman-windowed linear power spectrum from time-domain PCM samples (length must be power of two). */
export function computePowerSpectrum(samples: ArrayLike<number>): Float32Array {
  const n = samples.length;
  const re = new Float32Array(n);
  const im = new Float32Array(n);
  const denom = Math.max(1, n - 1);
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / denom;
    const win = 0.42 - 0.5 * Math.cos(a) + 0.08 * Math.cos(2 * a);
    re[i] = samples[i] * win;
  }
  radix2Fft(re, im);
  const bins = n >> 1;
  const power = new Float32Array(bins);
  for (let k = 0; k < bins; k++) {
    power[k] = re[k] * re[k] + im[k] * im[k];
  }
  return power;
}

export class VowelFormantAnalyzer {
  public centerDb = PRIOR_CENTER_DB;
  public vowelCue = 0;
  private voicedSec = 0;

  public reset(): void {
    this.centerDb = PRIOR_CENTER_DB;
    this.vowelCue = 0;
    this.voicedSec = 0;
  }

  /**
   * Push one frame of linear power spectrum (`bin k` sits at `k * binHz`).
   * `loudness` is normalized `[0..1]`; `dtSec` is elapsed seconds since last frame.
   */
  public pushPowerSpectrum(
    power: ArrayLike<number>,
    binHz: number,
    loudness: number,
    dtSec: number
  ): LipSyncVowelFrame {
    const dt = clamp(dtSec, 0.004, 0.1);
    const sumBand = (fLo: number, fHi: number): number => {
      let s = 1e-12;
      const k0 = Math.max(1, Math.ceil(fLo / Math.max(1e-3, binHz)));
      const k1 = Math.min(power.length - 1, Math.floor(fHi / Math.max(1e-3, binHz)));
      for (let k = k0; k <= k1; k++) {
        s += Math.max(0, power[k]);
      }
      return s;
    };

    const backDb = 10 * Math.log10(sumBand(BACK_LO, BACK_MID) / sumBand(BACK_HI_LO, BACK_HI_HI));
    const closeDb = 10 * Math.log10(sumBand(CLOSE_LO, CLOSE_MID) / sumBand(CLOSE_MID, CLOSE_HI));

    let targetCue = 0;
    if (loudness > 0.12) {
      if (loudness > 0.28) {
        this.voicedSec += dt;
        const adaptK = Math.min(1, dt / Math.min(3.0, 0.35 + this.voicedSec));
        this.centerDb += (clamp(backDb, 8, 24) - this.centerDb) * adaptK;
      }
      const roundScore = (backDb - this.centerDb) / ROUND_SPAN_DB;
      const wideGate = clamp((closeDb - (CLOSE_GATE_DB - 4)) / 4.5, 0, 1);
      const wideScore = ((this.centerDb - backDb) / WIDE_SPAN_DB) * wideGate;
      targetCue = clamp(wideScore > 0 ? wideScore : -Math.max(0, roundScore), -1, 1);
    }

    // ~38ms smoothing holds vowel plateaus cleanly without consonant jitter
    this.vowelCue += (targetCue - this.vowelCue) * Math.min(1, dt / 0.038);

    const open = clamp(loudness, 0, 1);
    const round = Math.max(0, -this.vowelCue);
    const wide = Math.max(0, this.vowelCue);

    let vowel: VowelId = 'REST';
    if (open > 0.1) {
      if (round > 0.42) vowel = open > 0.42 ? 'O' : 'U';
      else if (wide > 0.38) vowel = open > 0.48 ? 'E' : 'I';
      else vowel = open > 0.56 ? 'A' : 'E';
    }

    return {
      mouthOpenY: open,
      mouthForm: clamp(wide * 0.88 - round * 0.52, -1, 1),
      mouthFunnel: clamp(round * (0.55 + open * 0.45), 0, 1),
      mouthPucker: clamp(round * (1 - open * 0.35) * 0.72, 0, 1),
      vowelCue: this.vowelCue,
      vowel,
    };
  }

  /** Convenience helper for raw time-domain PCM buffers (length must be power-of-two, e.g. 512/1024). */
  public pushTimeDomain(
    samples: ArrayLike<number>,
    sampleRate: number,
    loudness: number,
    dtSec: number
  ): LipSyncVowelFrame {
    const power = computePowerSpectrum(samples);
    const binHz = sampleRate / Math.max(2, samples.length);
    return this.pushPowerSpectrum(power, binHz, loudness, dtSec);
  }
}
