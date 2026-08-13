/**
 * Cross-platform pure-tone player for hearing screening.
 *
 * Web   → Web Audio API (AudioContext + OscillatorNode + StereoPanner)
 * Native → PCM stereo WAV generated in-memory, written to cache dir,
 *           played via expo-av.
 *
 * The target ear receives the signal; the other channel is silent — matching
 * monaural clinical tone presentation over stereo headphones.
 *
 * IMPORTANT: expo-av and expo-file-system must be statically imported
 * (not via dynamic import()) so that Metro can resolve the native modules.
 */

import { Platform } from 'react-native';
import { Audio } from 'expo-av';
// expo-file-system v57 restructured its API; the legacy helpers are still
// emitted at runtime but TypeScript no longer declares them in the main types.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const FileSystem = require('expo-file-system') as {
  writeAsStringAsync: (uri: string, contents: string, options?: { encoding?: string }) => Promise<void>;
  documentDirectory: string | null;
  cacheDirectory: string | null;
  EncodingType: { Base64: string; UTF8: string };
};

export type ToneEar = 'left' | 'right';

// ─── WAV generation ───────────────────────────────────────────────────────────

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

/**
 * Build a stereo 16-bit PCM WAV with a pure sine tone on one channel only.
 * A 20 ms linear fade-in/out removes audible clicks at tone edges.
 */
function buildStereoWav(
  frequency: number,
  ear: ToneEar,
  duration: number,
  sampleRate = 22050,
): Uint8Array {
  const numSamples = Math.floor(sampleRate * duration);
  const channels = 2;
  const bitsPerSample = 16;
  const blockAlign = channels * (bitsPerSample / 8);
  const dataSize = numSamples * blockAlign;

  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);

  // RIFF / WAVE header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');

  // fmt chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);                          // PCM
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);    // byte-rate
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);

  // data chunk
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  const fadeSamples = Math.min(Math.floor(0.02 * sampleRate), numSamples / 4);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let env = 1;
    if (i < fadeSamples) env = i / fadeSamples;
    else if (i > numSamples - fadeSamples) env = (numSamples - i) / fadeSamples;

    const raw = Math.sin(2 * Math.PI * frequency * t) * env * 0.65;
    const s16 = Math.max(-32768, Math.min(32767, Math.round(raw * 32767)));

    const offset = 44 + i * blockAlign;
    view.setInt16(offset,     ear === 'left'  ? s16 : 0, true); // L channel
    view.setInt16(offset + 2, ear === 'right' ? s16 : 0, true); // R channel
  }

  return new Uint8Array(buf);
}

// ─── Web implementation (Web Audio API) ──────────────────────────────────────

let _webCtx: AudioContext | null = null;
let _webOsc: OscillatorNode | null = null;
let _webGain: GainNode | null = null;

function webPlay(frequency: number, ear: ToneEar) {
  webStop();
  try {
    _webCtx  = new AudioContext();
    const panner = _webCtx.createStereoPanner();
    _webGain = _webCtx.createGain();
    _webOsc  = _webCtx.createOscillator();

    _webOsc.type = 'sine';
    _webOsc.frequency.value = frequency;
    panner.pan.value = ear === 'left' ? -1 : 1;

    _webOsc.connect(panner);
    panner.connect(_webGain);
    _webGain.connect(_webCtx.destination);

    // Smooth fade-in (avoids click)
    _webGain.gain.setValueAtTime(0, _webCtx.currentTime);
    _webGain.gain.linearRampToValueAtTime(0.6, _webCtx.currentTime + 0.03);
    _webOsc.start();
  } catch (e) {
    console.warn('[tonePlayer] Web AudioContext error:', e);
  }
}

function webStop() {
  if (_webGain && _webCtx) {
    try {
      _webGain.gain.linearRampToValueAtTime(0, _webCtx.currentTime + 0.03);
    } catch {}
  }
  if (_webOsc) {
    try { _webOsc.stop((_webCtx?.currentTime ?? 0) + 0.05); } catch {}
    _webOsc = null;
  }
  if (_webCtx) {
    const ctx = _webCtx;
    _webCtx = null;
    _webGain = null;
    setTimeout(() => ctx.close().catch(() => {}), 200);
  }
}

// ─── Native implementation (expo-av + expo-file-system) ──────────────────────

let _nativeSound: Audio.Sound | null = null;

async function nativePlay(frequency: number, ear: ToneEar, duration: number) {
  await nativeStop();

  // Allow playback through iOS silent switch
  await Audio.setAudioModeAsync({
    playsInSilentModeIOS: true,
    staysActiveInBackground: false,
  });

  // Build WAV → base64 → write to cache file
  const wav  = buildStereoWav(frequency, ear, duration);
  const b64  = Buffer.from(wav).toString('base64');
  const uri  = (FileSystem.documentDirectory ?? '') + `hearcare_${frequency}_${ear}.wav`;

  await FileSystem.writeAsStringAsync(uri, b64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const { sound } = await Audio.Sound.createAsync(
    { uri },
    { shouldPlay: true, volume: 1.0 },
  );
  _nativeSound = sound;

  // Auto-unload when playback finishes
  sound.setOnPlaybackStatusUpdate((status) => {
    if (status.isLoaded && status.didJustFinish) {
      sound.unloadAsync().catch(() => {});
      if (_nativeSound === sound) _nativeSound = null;
    }
  });
}

async function nativeStop() {
  if (_nativeSound) {
    const s = _nativeSound;
    _nativeSound = null;
    try {
      await s.stopAsync();
      await s.unloadAsync();
    } catch {}
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Start playing a pure sine tone at `frequency` Hz in the specified `ear`.
 * Runs until `stopTone()` is called (or `duration` seconds elapse on native).
 */
export async function playTone(
  frequency: number,
  ear: ToneEar,
  duration = 2.5,
): Promise<void> {
  if (Platform.OS === 'web') {
    webPlay(frequency, ear);
  } else {
    await nativePlay(frequency, ear, duration);
  }
}

/** Stop and release any currently playing tone immediately. */
export async function stopTone(): Promise<void> {
  if (Platform.OS === 'web') {
    webStop();
  } else {
    await nativeStop();
  }
}
