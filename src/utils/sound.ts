import { useEffect, useSyncExternalStore } from 'react'

// Auction sounds, synthesised with Web Audio so there are no files to ship or license.
// The context starts on the first sound, which always follows a click or key press,
// so browsers allow it to play.

const MUTED_KEY = 'npl-auction:muted'

let context: AudioContext | null = null
let muted = readMuted()
const listeners = new Set<() => void>()

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTED_KEY) === '1'
  } catch {
    return false
  }
}

export function isMuted(): boolean {
  return muted
}

export function setMuted(next: boolean) {
  muted = next
  try {
    localStorage.setItem(MUTED_KEY, next ? '1' : '0')
  } catch {
    // Private windows can refuse storage; the setting then lasts until reload.
  }
  listeners.forEach((listener) => listener())
}

export function useMuted(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange)
      return () => listeners.delete(onChange)
    },
    isMuted,
  )
}

// M mutes or unmutes on any page, unless someone is typing.
export function useMuteShortcut() {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement
      if (event.key.toLowerCase() !== 'm' || event.repeat) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (target.closest('input, select, textarea, [contenteditable]')) return
      event.preventDefault()
      setMuted(!muted)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}

function audio(): AudioContext | null {
  if (muted || typeof AudioContext === 'undefined') return null
  context ??= new AudioContext()
  if (context.state === 'suspended') void context.resume()
  return context
}

function envelope(
  ctx: AudioContext,
  start: number,
  peak: number,
  attack: number,
  decay: number,
  out: AudioNode = ctx.destination,
) {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(peak, start + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + decay)
  gain.connect(out)
  return gain
}

function tone(
  ctx: AudioContext,
  { type = 'sine', from, to = from, start = 0, length, peak = 0.2, out }: {
    type?: OscillatorType
    from: number
    to?: number
    start?: number
    length: number
    peak?: number
    out?: AudioNode
  },
) {
  const at = ctx.currentTime + start
  const osc = ctx.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(from, at)
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + length)
  osc.connect(envelope(ctx, at, peak, 0.005, length, out))
  osc.start(at)
  osc.stop(at + length + 0.05)
}

// White noise, optionally shaped sample by sample (used to build applause).
function noise(ctx: AudioContext, seconds: number, shape?: (t: number) => number): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * (shape ? shape(i / ctx.sampleRate) : 1)
  }
  return buffer
}

// Soft clipping, for brass that growls instead of buzzing.
function distortion(ctx: AudioContext, amount: number): WaveShaperNode {
  const shaper = ctx.createWaveShaper()
  const curve = new Float32Array(1024)
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1
    curve[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x))
  }
  shaper.curve = curve
  shaper.oversample = '4x'
  return shaper
}

// A brass-like note: a bright sawtooth whose filter opens as it sounds, like a horn blast.
// `drive` adds distortion for a heavier, film-trailer horn.
function brass(
  ctx: AudioContext,
  frequency: number,
  start: number,
  length: number,
  peak: number,
  { out = ctx.destination, drive = 0 }: { out?: AudioNode; drive?: number } = {},
) {
  const at = ctx.currentTime + start
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(400, at)
  filter.frequency.exponentialRampToValueAtTime(2600, at + 0.08)
  filter.frequency.exponentialRampToValueAtTime(1200, at + length)
  const output = envelope(ctx, at, peak, 0.03, length, out)
  if (drive > 0) filter.connect(distortion(ctx, drive)).connect(output)
  else filter.connect(output)
  // Two slightly detuned voices make it sound like a section rather than one player.
  for (const detune of [-6, 6]) {
    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.value = frequency
    osc.detune.value = detune
    osc.connect(filter)
    osc.start(at)
    osc.stop(at + length + 0.05)
  }
}

// The intro's mix bus: a long generated hall reverb and a compressor, so a laptop speaker
// sounds closer to a stadium PA and the loud hits do not clip.
let introBus: AudioNode | null = null

function hallBus(ctx: AudioContext): AudioNode {
  if (introBus) return introBus
  const compressor = ctx.createDynamicsCompressor()
  compressor.threshold.value = -20
  compressor.ratio.value = 6
  compressor.attack.value = 0.003
  compressor.release.value = 0.3
  compressor.connect(ctx.destination)

  // Impulse response: stereo noise fading over 3.5 seconds, the tail of a large room.
  const seconds = 3.5
  const impulse = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const data = impulse.getChannelData(channel)
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3
    }
  }
  const reverb = ctx.createConvolver()
  reverb.buffer = impulse
  const wet = ctx.createGain()
  wet.gain.value = 0.5
  reverb.connect(wet).connect(compressor)

  const input = ctx.createGain()
  input.connect(compressor)
  input.connect(reverb)
  introBus = input
  return input
}

// Filtered noise with its own gain curve: risers, cymbals and the punch of an impact.
function noiseSweep(
  ctx: AudioContext,
  out: AudioNode,
  { start, length, type, from, to = from, q = 1, peak, attack }: {
    start: number
    length: number
    type: BiquadFilterType
    from: number
    to?: number
    q?: number
    peak: number
    attack: number
  },
) {
  const at = ctx.currentTime + start
  const source = ctx.createBufferSource()
  source.buffer = noise(ctx, length + 0.1)
  const filter = ctx.createBiquadFilter()
  filter.type = type
  filter.Q.value = q
  filter.frequency.setValueAtTime(from, at)
  if (to !== from) filter.frequency.exponentialRampToValueAtTime(to, at + length)
  source.connect(filter).connect(envelope(ctx, at, peak, attack, length - attack, out))
  source.start(at)
}

// A deep drum hit (a timpani or floor tom), used for the roll before the impact.
function drum(ctx: AudioContext, out: AudioNode, start: number, peak: number) {
  tone(ctx, { from: 110, to: 55, start, length: 0.35, peak, out })
  noiseSweep(ctx, out, { start, length: 0.08, type: 'lowpass', from: 1500, peak: peak * 0.5, attack: 0.002 })
}

// The hit that follows the announcer: sub boom, punch, gavel and a big major chord with a
// short horn call on top.
function impact(ctx: AudioContext, hall: AudioNode) {
  if (muted) return
  tone(ctx, { from: 65, to: 30, length: 1.6, peak: 0.9, out: hall })
  noiseSweep(ctx, hall, { start: 0, length: 0.3, type: 'lowpass', from: 1800, to: 150, peak: 0.6, attack: 0.003 })
  knock(ctx, 0, 0.8)
  // C across four octaves with the fifth and third.
  for (const frequency of [65.4, 130.8, 196, 261.6, 329.6, 392]) {
    brass(ctx, frequency, 0, 2.2, 0.07, { out: hall, drive: 2.5 })
  }
  brass(ctx, 784, 0.7, 0.18, 0.05, { out: hall, drive: 1.5 })
  brass(ctx, 1047, 0.88, 1.3, 0.05, { out: hall, drive: 1.5 })
}

// The announcer. Speech comes from the browser, so the voice depends on the computer; this
// prefers a deep English voice where one is installed, local voices first since they start
// without a network round trip.
const PREFERRED_VOICES = [
  'Daniel',
  'Arthur',
  'Rishi',
  'Microsoft George',
  'Microsoft Ryan',
  'Microsoft David',
  'Google UK English Male',
  'Aaron',
  'Alex',
]
// "Let's begin!" lasts about this long once the voice starts; its "end" event comes later,
// after the voice's trailing silence.
const LINE_MS = 1300
// macOS ships joke voices (singing, bubbling, whispering); never fall back to one of those.
const NOVELTY_VOICES = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Grandma|Grandpa|Junior)/

// Held while speaking: Chrome can garbage-collect an utterance nothing refers to, and then
// its "end" event never fires.
let speaking: SpeechSynthesisUtterance | null = null

// Speaks the line, then calls `onDone` as it finishes, so the music hits right after it:
// LINE_MS after the voice starts, or at "end" if that comes sooner. Chrome sometimes fires
// neither event (seen with Google's online voices), so a longer timer covers that case;
// without speech it calls straight on.
function announce(text: string, onDone: () => void) {
  let done = false
  const finish = () => {
    if (done) return
    done = true
    speaking = null
    onDone()
  }
  if (muted || typeof speechSynthesis === 'undefined') return finish()
  const voices = speechSynthesis.getVoices()
  const voice =
    PREFERRED_VOICES.map((name) => voices.find((v) => v.name.startsWith(name))).find(Boolean) ??
    voices.find((v) => v.lang.startsWith('en') && !NOVELTY_VOICES.test(v.name))
  const line = new SpeechSynthesisUtterance(text)
  if (voice) line.voice = voice
  line.rate = 0.9
  line.pitch = 0.7
  line.volume = 1
  line.onstart = () => window.setTimeout(finish, LINE_MS)
  line.onend = finish
  line.onerror = finish
  speaking = line
  speechSynthesis.cancel()
  speechSynthesis.speak(speaking)
  window.setTimeout(finish, LINE_MS + 900)
}

// Voices load in the background; asking once early means they are ready for the intro.
if (typeof speechSynthesis !== 'undefined') speechSynthesis.getVoices()

function knock(ctx: AudioContext, start: number, peak: number, out: AudioNode = ctx.destination) {
  const at = ctx.currentTime + start
  const source = ctx.createBufferSource()
  source.buffer = noise(ctx, 0.12)
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 900
  band.Q.value = 1.2
  source.connect(band).connect(envelope(ctx, at, peak, 0.002, 0.1, out))
  source.start(at)
  tone(ctx, { from: 160, to: 60, start, length: 0.16, peak: peak * 0.9, out })
}

export const sounds = {
  // The auction intro: a riser and a speeding drum roll, then quiet while the announcer says
  // "Let's begin!", then the hit as the line ends (sub boom, punch and a distorted brass chord
  // in a big hall). Nothing plays under the voice, so it stays clear.
  start() {
    const ctx = audio()
    if (!ctx) return
    const hall = hallBus(ctx)
    const roll = 1.6

    // Build-up: rising filtered noise and a low saw climbing an octave and a half.
    noiseSweep(ctx, hall, {
      start: 0,
      length: roll,
      type: 'bandpass',
      from: 200,
      to: 2500,
      q: 4,
      peak: 0.12,
      attack: roll - 0.05,
    })
    const climb = ctx.createOscillator()
    const climbGain = ctx.createGain()
    climb.type = 'sawtooth'
    climb.frequency.setValueAtTime(98, ctx.currentTime)
    climb.frequency.exponentialRampToValueAtTime(294, ctx.currentTime + roll)
    climbGain.gain.setValueAtTime(0.0001, ctx.currentTime)
    climbGain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + roll - 0.02)
    climbGain.gain.setValueAtTime(0.0001, ctx.currentTime + roll)
    climb.connect(climbGain).connect(hall)
    climb.start()
    climb.stop(ctx.currentTime + roll)

    // Drum roll: hits closing in from 0.2 s apart to 0.05 s, getting louder.
    for (let t = 0.2, gap = 0.2; t < roll - 0.04; t += gap, gap = Math.max(0.05, gap * 0.82)) {
      drum(ctx, hall, t, 0.15 + 0.35 * (t / roll))
    }

    window.setTimeout(() => announce("Let's begin!", () => impact(ctx, hall)), roll * 1000)
  },

  // A short rising ping for every bid.
  bid() {
    const ctx = audio()
    if (!ctx) return
    tone(ctx, { from: 880, length: 0.08, peak: 0.12 })
    tone(ctx, { from: 1320, start: 0.06, length: 0.14, peak: 0.1 })
  },

  // A soft click as the captain draw highlight hops from card to card.
  tick() {
    const ctx = audio()
    if (!ctx) return
    tone(ctx, { type: 'square', from: 1800, length: 0.025, peak: 0.04 })
  },

  // "Going once", "going twice": a single wooden tap, higher the second time.
  going(stage: number) {
    const ctx = audio()
    if (!ctx) return
    tone(ctx, { type: 'triangle', from: stage === 1 ? 330 : 440, length: 0.25, peak: 0.25 })
  },

  // The hammer comes down: a light tap, then a heavy strike with a sub boom in the hall,
  // a short "ta-ta-taaa" horn stinger and the crowd. Big sales (records, premiums) get a
  // brighter stinger and a longer, louder roar.
  sold(big = false) {
    const ctx = audio()
    if (!ctx) return
    const hall = hallBus(ctx)
    const strike = 0.18
    knock(ctx, 0, 0.5, hall)
    knock(ctx, strike, 1, hall)
    tone(ctx, { from: 70, to: 35, start: strike, length: 0.9, peak: 0.7, out: hall })
    noiseSweep(ctx, hall, {
      start: strike,
      length: 0.25,
      type: 'lowpass',
      from: 2000,
      to: 200,
      peak: 0.4,
      attack: 0.003,
    })

    // G, G, then a C major chord held, a fourth higher for big sales.
    const lift = big ? 4 / 3 : 1
    const horn = strike + 0.12
    brass(ctx, 392 * lift, horn, 0.09, 0.08, { out: hall, drive: 1.5 })
    brass(ctx, 392 * lift, horn + 0.14, 0.09, 0.08, { out: hall, drive: 1.5 })
    for (const frequency of [130.8, 261.6, 329.6, 392, 523.3]) {
      brass(ctx, frequency * lift, horn + 0.28, big ? 1.4 : 0.9, 0.06, { out: hall, drive: 2 })
    }

    window.setTimeout(() => sounds.cheer(big ? 3.2 : 2.2, big ? 0.32 : 0.18), (strike + 0.2) * 1000)
  },

  // A crowd roar: smooth band-limited noise that swells in, breathes and fades out. No sharp
  // transients, so it reads as a crowd rather than crackling.
  cheer(seconds = 2.4, peak = 0.22) {
    const ctx = audio()
    if (!ctx) return
    const at = ctx.currentTime
    const source = ctx.createBufferSource()
    source.buffer = noise(ctx, seconds)
    const low = ctx.createBiquadFilter()
    low.type = 'lowpass'
    low.frequency.value = 1600
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 650
    band.Q.value = 0.6
    // A slow wobble in level, like voices rising and falling.
    const breathe = ctx.createGain()
    const lfo = ctx.createOscillator()
    const depth = ctx.createGain()
    lfo.frequency.value = 0.8
    depth.gain.value = 0.25
    lfo.connect(depth).connect(breathe.gain)
    const swell = ctx.createGain()
    swell.gain.setValueAtTime(0.0001, at)
    swell.gain.linearRampToValueAtTime(peak, at + 0.5)
    swell.gain.setValueAtTime(peak, at + seconds - 1.2)
    swell.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
    source.connect(low).connect(band).connect(breathe).connect(swell).connect(ctx.destination)
    source.start(at)
    lfo.start(at)
    lfo.stop(at + seconds)
  },

  // A rising arpeggio when a bid passes the auction's record price.
  record() {
    const ctx = audio()
    if (!ctx) return
    ;[523, 659, 784, 1047].forEach((from, i) =>
      tone(ctx, { type: 'triangle', from, start: i * 0.09, length: 0.3, peak: 0.14 }),
    )
  },

  // A falling note when nobody bids.
  unsold() {
    const ctx = audio()
    if (!ctx) return
    tone(ctx, { type: 'sawtooth', from: 220, to: 110, length: 0.5, peak: 0.08 })
  },
}
