/**
 * The game's sounds, made on the spot with the Web Audio API: no files to load.
 * Paper is filtered noise, a card coming home is a plucked note that rises along
 * the row. Everything is quiet and short; `muted` is remembered in localStorage.
 *
 * A browser only lets sound start after the player has touched the page, so the
 * first deal is silent. Where there is no Web Audio (the tests) nothing happens.
 */

const KEY = 'cornball.muted';
/** A major pentatonic scale, in semitones: twelve steps for the twelve cards of a row. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];
const ROOT = 293.66;

let context: AudioContext | undefined;
let master: GainNode | undefined;
let noise: AudioBuffer | undefined;
let muted = read();
const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(value: boolean): void {
  muted = value;
  try {
    localStorage.setItem(KEY, value ? '1' : '0');
  } catch {
    // Private browsing: the choice lasts for this visit.
  }
  listeners.forEach((listener) => listener());
}

export function onMutedChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The audio context, once the page is allowed to make sound; undefined until then. */
function audio(): AudioContext | undefined {
  if (muted || typeof AudioContext === 'undefined') {
    return undefined;
  }
  if (!context) {
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.7;
    master.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i += 1) {
      samples[i] = Math.random() * 2 - 1;
    }
  }
  if (context.state === 'suspended') {
    // Before the player has touched the page nothing may sound, and nothing is queued up for later.
    if ('userActivation' in navigator && !navigator.userActivation.hasBeenActive) {
      return undefined;
    }
    void context.resume().catch(() => undefined);
  }
  return context;
}

/** A gain that rises at once and dies away over `length` seconds. */
function envelope(ctx: AudioContext, at: number, peak: number, length: number): GainNode {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(master!);
  return gain;
}

function paper(ctx: AudioContext, at: number, peak: number, length: number, type: BiquadFilterType, frequency: number): void {
  const source = ctx.createBufferSource();
  source.buffer = noise!;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = 0.8;
  source.connect(filter).connect(envelope(ctx, at, peak, length));
  source.start(at, Math.random() * 0.5, length + 0.02);
}

function tone(ctx: AudioContext, at: number, frequency: number, peak: number, length: number, type: OscillatorType = 'triangle'): void {
  const oscillator = ctx.createOscillator();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  oscillator.connect(envelope(ctx, at, peak, length));
  oscillator.start(at);
  oscillator.stop(at + length + 0.02);
}

const pitch = (step: number, transpose = 0) => ROOT * 2 ** ((SCALE[Math.min(step, SCALE.length - 1)]! + transpose) / 12);

/** `delay` is in milliseconds from now, so a sound can be set to the moment an animation lands. */
function schedule(delay: number, play: (ctx: AudioContext, at: number) => void): void {
  const ctx = audio();
  if (ctx) {
    play(ctx, ctx.currentTime + delay / 1000);
  }
}

export const sound = {
  /** A card is picked up. */
  lift: () => schedule(0, (ctx, at) => paper(ctx, at, 0.1, 0.07, 'bandpass', 2600)),

  /** A card is put down. */
  land: (delay = 0) => schedule(delay, (ctx, at) => {
    paper(ctx, at, 0.22, 0.08, 'lowpass', 1100);
    tone(ctx, at, 110, 0.12, 0.09, 'sine');
  }),

  /** A card is where it belongs: one note, higher the further along the row. */
  home: (column: number, delay = 0) => schedule(delay, (ctx, at) => {
    tone(ctx, at, pitch(column), 0.1, 0.45);
    tone(ctx, at, pitch(column) * 2, 0.03, 0.3, 'sine');
  }),

  /** That is not allowed. */
  error: () => schedule(0, (ctx, at) => {
    tone(ctx, at, 98, 0.16, 0.09, 'sine');
    tone(ctx, at + 0.09, 82, 0.16, 0.12, 'sine');
  }),

  /** The loose cards are swept together. */
  gather: () => schedule(0, (ctx, at) => paper(ctx, at, 0.14, 0.32, 'bandpass', 1800)),

  /** One card after the other is dealt: `count` soft flicks, `stagger` milliseconds apart. */
  deal: (count: number, delay: number, stagger: number) => schedule(delay, (ctx, at) => {
    for (let i = 0; i < count; i += 1) {
      paper(ctx, at + (i * stagger) / 1000, 0.07, 0.05, 'bandpass', 2200 + (i % 5) * 180);
    }
  }),

  /** A finished row is run through, at the end of a won game; each row a little higher. */
  row: (row: number, delay: number, stagger: number) => schedule(delay, (ctx, at) => {
    for (let column = 0; column < SCALE.length; column += 1) {
      tone(ctx, at + (column * stagger) / 1000, pitch(column, row * 2), 0.05, 0.3);
    }
  }),

  /** The game is won. */
  win: (delay = 0) => schedule(delay, (ctx, at) => {
    [0, 4, 7, 12].forEach((semitones, i) => {
      tone(ctx, at + i * 0.07, ROOT * 2 ** (semitones / 12), 0.1, 1.4);
      tone(ctx, at + i * 0.07, ROOT * 2 ** (semitones / 12 + 1), 0.04, 1.1, 'sine');
    });
  })
};
