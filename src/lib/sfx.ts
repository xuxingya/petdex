'use client';

export const CAPTURE_HIT = 0.4;
export const CAPTURE_WOBBLES = [0.62, 1.04, 1.42] as const;
export const CAPTURE_FANFARE = 1.82;

let context: AudioContext | undefined;
const active = new Set<() => void>();

export function unlockAudio() {
  if (typeof window === 'undefined' || !window.AudioContext) return;
  if (!context) {
    try {
      context = new window.AudioContext();
    } catch {
      return;
    }
  }
  if (context.state !== 'running') void context.resume().catch(() => {});
}

function playSource(ctx: AudioContext, source: AudioScheduledSourceNode, at: number, duration: number,
  volume: number, attack: number, filter?: BiquadFilterNode) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  source.connect(filter ?? gain);
  filter?.connect(gain);
  gain.connect(ctx.destination);
  const disconnect = () => {
    active.delete(stop);
    source.disconnect();
    filter?.disconnect();
    gain.disconnect();
  };
  const stop = () => {
    source.onended = null;
    source.stop();
    disconnect();
  };
  source.onended = disconnect;
  active.add(stop);
  source.start(at);
  source.stop(at + duration);
}

function tone(ctx: AudioContext, at: number, duration: number, pitch: number, volume: number,
  shape: OscillatorType = 'sine', endPitch = pitch) {
  const oscillator = ctx.createOscillator();
  oscillator.type = shape;
  oscillator.frequency.setValueAtTime(pitch, at);
  oscillator.frequency.exponentialRampToValueAtTime(endPitch, at + duration);
  playSource(ctx, oscillator, at, duration, volume, 0.008);
}

function whoosh(ctx: AudioContext, at: number) {
  const duration = 0.37;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(330, at);
  filter.frequency.exponentialRampToValueAtTime(2250, at + duration);
  playSource(ctx, source, at, duration, 0.22, 0.17, filter);
}

export function playCaptureSequence(muted: boolean) {
  if (muted || !context) return;
  const ctx = context;
  const now = ctx.currentTime;
  whoosh(ctx, now);
  tone(ctx, now + CAPTURE_HIT, 0.22, 1046.5, 0.14, 'triangle');
  tone(ctx, now + CAPTURE_HIT + 0.045, 0.18, 1568, 0.1);
  CAPTURE_WOBBLES.forEach((beat, index) => {
    const pitch = [330, 415, 523][index];
    tone(ctx, now + beat, 0.17 - index * 0.02, pitch, 0.15, 'triangle', pitch * 1.55);
  });
  [523.25, 659.25, 783.99, 1046.5].forEach((pitch, index) => {
    tone(ctx, now + CAPTURE_FANFARE + index * 0.05, 0.25, pitch, 0.095, 'triangle');
  });
}

export function playHighFive(muted: boolean) {
  if (muted || !context) return;
  const now = context.currentTime;
  tone(context, now, 0.13, 659.25, 0.19, 'triangle');
  tone(context, now + 0.09, 0.24, 987.77, 0.16, 'triangle');
}

export function playStamp(muted: boolean) {
  if (muted || !context) return;
  const now = context.currentTime;
  tone(context, now, 0.11, 145, 0.27, 'triangle', 50);
  tone(context, now + 0.055, 0.2, 1318.51, 0.12);
}

export function playWarmupPress(muted: boolean) {
  if (muted || !context) return;
  const now = context.currentTime;
  tone(context, now, 0.14, 293.66, 0.12, 'triangle', 440);
}

export function playReadyChime(muted: boolean) {
  if (muted || context?.state !== 'running') return;
  const now = context.currentTime;
  tone(context, now, 0.14, 587.33, 0.12, 'triangle');
  tone(context, now + 0.08, 0.2, 880, 0.13, 'triangle');
}

export function playLostAlert(muted: boolean) {
  if (muted || context?.state !== 'running') return;
  const now = context.currentTime;
  tone(context, now, 0.12, 740, 0.14, 'triangle');
  tone(context, now + 0.16, 0.12, 740, 0.14, 'triangle');
}

export function stopAllSfx() {
  active.forEach((stop) => stop());
}
