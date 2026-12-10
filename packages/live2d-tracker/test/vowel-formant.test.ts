import test from 'node:test';
import assert from 'node:assert/strict';
import { VowelFormantAnalyzer } from '../src/vowelFormant.ts';

function synthSineMix(
  freqs: Array<{ hz: number; amp: number }>,
  sampleRate = 48000,
  n = 1024
): Float32Array {
  const buf = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    let s = 0;
    for (const f of freqs) {
      s += f.amp * Math.sin(2 * Math.PI * f.hz * t);
    }
    buf[i] = s;
  }
  return buf;
}

test('P3 VowelFormantAnalyzer separates round O/U, wide I/E, and open A with self-calibration', () => {
  const analyzer = new VowelFormantAnalyzer();

  // Warm up with balanced A-like formants (F1 ~ 800 Hz, F2 ~ 1250 Hz, minor high harmonic)
  const vowelA = synthSineMix([
    { hz: 800, amp: 0.7 },
    { hz: 1200, amp: 0.45 },
    { hz: 2400, amp: 0.14 },
  ]);
  for (let i = 0; i < 20; i++) {
    analyzer.pushTimeDomain(vowelA, 48000, 0.75, 0.02);
  }

  // Round "O/U" formant: strong 450 Hz energy, minimal 2000-3200 Hz energy
  const vowelO = synthSineMix([
    { hz: 450, amp: 0.95 },
    { hz: 700, amp: 0.25 },
    { hz: 2400, amp: 0.015 },
  ]);
  let resO = analyzer.pushTimeDomain(vowelO, 48000, 0.72, 0.02);
  for (let i = 0; i < 12; i++) {
    resO = analyzer.pushTimeDomain(vowelO, 48000, 0.72, 0.02);
  }
  assert.ok(resO.vowelCue < -0.35, `Expected negative round vowelCue for O, got ${resO.vowelCue}`);
  assert.ok(resO.mouthFunnel > 0.35, `Expected mouthFunnel > 0.35 for O, got ${resO.mouthFunnel}`);
  assert.equal(resO.vowel, 'O');

  // Wide "I" formant: strong 340 Hz F1 + strong 2600 Hz F2/F3, quiet 800-1200 Hz mid band
  const vowelI = synthSineMix([
    { hz: 340, amp: 0.55 },
    { hz: 2550, amp: 0.65 },
  ]);
  let resI = analyzer.pushTimeDomain(vowelI, 48000, 0.36, 0.02);
  for (let i = 0; i < 14; i++) {
    resI = analyzer.pushTimeDomain(vowelI, 48000, 0.36, 0.02);
  }
  assert.ok(resI.vowelCue > 0.35, `Expected positive wide vowelCue for I, got ${resI.vowelCue}`);
  assert.ok(resI.mouthForm > 0.25, `Expected positive mouthForm grin for I, got ${resI.mouthForm}`);
  assert.equal(resI.vowel, 'I');
});
