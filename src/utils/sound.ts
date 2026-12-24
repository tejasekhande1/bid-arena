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

function envelope(ctx: AudioContext, start: number, peak: number, attack: number, decay: number) {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(peak, start + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + decay)
  gain.connect(ctx.destination)
  return gain
}

function tone(
  ctx: AudioContext,
  { type = 'sine', from, to = from, start = 0, length, peak = 0.2 }: {
    type?: OscillatorType
    from: number
    to?: number
    start?: number
    length: number
    peak?: number
  },
) {
  const at = ctx.currentTime + start
  const osc = ctx.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(from, at)
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + length)
  osc.connect(envelope(ctx, at, peak, 0.005, length))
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

function knock(ctx: AudioContext, start: number, peak: number) {
  const at = ctx.currentTime + start
  const source = ctx.createBufferSource()
  source.buffer = noise(ctx, 0.12)
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 900
  band.Q.value = 1.2
  source.connect(band).connect(envelope(ctx, at, peak, 0.002, 0.1))
  source.start(at)
  tone(ctx, { from: 160, to: 60, start, length: 0.16, peak: peak * 0.9 })
}

export const sounds = {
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

  // Two strikes of the gavel.
  gavel() {
    const ctx = audio()
    if (!ctx) return
    knock(ctx, 0, 0.6)
    knock(ctx, 0.22, 0.8)
  },

  // Applause: noise cut into hundreds of overlapping claps that swell and fade.
  cheer(seconds = 2.4) {
    const ctx = audio()
    if (!ctx) return
    const rate = ctx.sampleRate
    const level = new Float32Array(Math.ceil(rate * seconds))
    const clapLength = Math.round(rate * 0.03)
    for (let clap = 0; clap < seconds * 70; clap++) {
      const start = Math.floor(Math.random() * level.length)
      for (let i = 0; i < clapLength && start + i < level.length; i++) {
        level[start + i] += Math.exp((-i / rate) * 160)
      }
    }
    const swell = (t: number) => Math.min(1, t / 0.3) * Math.min(1, (seconds - t) / 1.2)
    const buffer = noise(ctx, seconds, (t) => {
      const i = Math.min(level.length - 1, Math.floor(t * rate))
      return Math.min(1, level[i]) * swell(t)
    })
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = 1800
    band.Q.value = 0.6
    const gain = ctx.createGain()
    gain.gain.value = 0.5
    source.connect(band).connect(gain).connect(ctx.destination)
    source.start()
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
