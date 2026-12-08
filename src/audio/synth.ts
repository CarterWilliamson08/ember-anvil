import type { StageId } from '@/game/data'
import type { Shift } from '@/game/time'

type Pad = {
  low: OscillatorNode
  high: OscillatorNode
  filter: BiquadFilterNode
}

const SHIFT_PAD: Record<Shift, { low: number; high: number; cutoff: number }> = {
  dawn: { low: 110, high: 164.81, cutoff: 700 },
  midday: { low: 130.81, high: 196, cutoff: 1100 },
  dusk: { low: 98, high: 146.83, cutoff: 520 },
}

export class ForgeAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private noise: AudioBuffer | null = null
  private pad: Pad | null = null
  muted = false
  volume = 0.7
  private shift: Shift = 'midday'
  private unlocked = false

  unlock(): void {
    this.unlocked = true
    this.ensure()
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    this.applyGain()
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume))
    this.applyGain()
  }

  setShift(shift: Shift): void {
    this.shift = shift
    if (!this.ctx || !this.pad) return
    const tone = SHIFT_PAD[shift]
    const t = this.ctx.currentTime
    this.pad.low.frequency.linearRampToValueAtTime(tone.low, t + 1.4)
    this.pad.high.frequency.linearRampToValueAtTime(tone.high, t + 1.4)
    this.pad.filter.frequency.linearRampToValueAtTime(tone.cutoff, t + 1.4)
  }

  playStage(stage: StageId, pitch = 0): void {
    if (stage === 'heat') this.bellows()
    else if (stage === 'hammer') this.strike(pitch)
    else if (stage === 'quench') this.quench()
    else this.hone(pitch)
  }

  strike(pitch = 0): void {
    const live = this.live()
    if (!live) return
    const { ctx, master } = live
    const t = ctx.currentTime
    // Low body thud — the weight of the head
    this.noiseBurst(ctx, master, t, {
      duration: 0.28,
      gain: 0.42,
      type: 'lowpass',
      frequency: 220,
      q: 0.6,
      endFrequency: 90,
    })
    // Bright impact crack
    this.noiseBurst(ctx, master, t, {
      duration: 0.14,
      gain: 0.3,
      type: 'bandpass',
      frequency: note(1200, pitch),
      q: 0.85,
    })
    // Longer ringing metal
    this.tone(ctx, master, t, note(180, pitch), 0.38, 0.16, 'sine')
    this.tone(ctx, master, t, note(420, pitch), 0.32, 0.11, 'triangle')
    this.tone(ctx, master, t, note(760, pitch), 0.24, 0.05, 'sine')
    this.tone(ctx, master, t + 0.02, note(1180, pitch), 0.18, 0.03, 'sine')
  }

  bellows(): void {
    const live = this.live()
    if (!live) return
    const { ctx, master } = live
    const t = ctx.currentTime
    const source = ctx.createBufferSource()
    source.buffer = this.noise
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(280, t)
    filter.frequency.exponentialRampToValueAtTime(900, t + 0.28)
    filter.frequency.exponentialRampToValueAtTime(220, t + 0.55)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.16, t + 0.12)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.58)
    source.connect(filter)
    filter.connect(gain)
    gain.connect(master)
    source.start(t)
    source.stop(t + 0.6)
  }

  quench(): void {
    const live = this.live()
    if (!live) return
    const { ctx, master } = live
    const t = ctx.currentTime
    this.noiseBurst(ctx, master, t, {
      duration: 0.45,
      gain: 0.2,
      type: 'lowpass',
      frequency: 1800,
      q: 0.4,
      endFrequency: 240,
    })
    this.tone(ctx, master, t, 220, 0.3, 0.04, 'sine')
  }

  hone(pitch = 0): void {
    const live = this.live()
    if (!live) return
    const { ctx, master } = live
    const t = ctx.currentTime
    this.noiseBurst(ctx, master, t, {
      duration: 0.28,
      gain: 0.12,
      type: 'bandpass',
      frequency: note(2200, pitch),
      q: 2.4,
    })
  }

  bell(): void {
    const live = this.live()
    if (!live) return
    const { ctx, master } = live
    const t = ctx.currentTime
    this.tone(ctx, master, t, 392, 0.35, 0.06, 'sine')
    this.tone(ctx, master, t, 588, 0.28, 0.03, 'sine')
  }

  villager(): void {
    const live = this.live()
    if (!live) return
    const { ctx, master } = live
    const t = ctx.currentTime
    this.tone(ctx, master, t, 392, 0.16, 0.06, 'sine')
    this.tone(ctx, master, t + 0.12, 523.25, 0.22, 0.05, 'sine')
  }

  coin(): void {
    const live = this.live()
    if (!live) return
    const { ctx, master } = live
    const t = ctx.currentTime
    this.tone(ctx, master, t, 1568, 0.12, 0.05, 'triangle')
    this.tone(ctx, master, t + 0.06, 2093, 0.14, 0.035, 'sine')
  }

  deny(): void {
    const live = this.live()
    if (!live) return
    const { ctx, master } = live
    this.tone(ctx, master, ctx.currentTime, 140, 0.12, 0.05, 'triangle')
  }

  private live(): { ctx: AudioContext; master: GainNode } | null {
    if (!this.unlocked) return null
    this.ensure()
    if (!this.ctx || !this.master) return null
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    return { ctx: this.ctx, master: this.master }
  }

  private ensure(): void {
    if (this.ctx) return
    const ctx = new AudioContext()
    const master = ctx.createGain()
    master.connect(ctx.destination)
    this.ctx = ctx
    this.master = master
    this.noise = noiseBuffer(ctx)
    this.startPad(ctx, master)
    this.startCrackle(ctx, master)
    this.applyGain()
    this.setShift(this.shift)
  }

  private applyGain(): void {
    if (!this.master || !this.ctx) return
    const level = this.muted ? 0 : this.volume
    this.master.gain.setTargetAtTime(level, this.ctx.currentTime, 0.03)
  }

  private startPad(ctx: AudioContext, master: GainNode): void {
    const low = ctx.createOscillator()
    const high = ctx.createOscillator()
    low.type = 'sine'
    high.type = 'sine'
    const gain = ctx.createGain()
    gain.gain.value = 0.03
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    low.connect(gain)
    high.connect(gain)
    gain.connect(filter)
    filter.connect(master)
    low.start()
    high.start()
    this.pad = { low, high, filter }
  }

  private startCrackle(ctx: AudioContext, master: GainNode): void {
    if (!this.noise) return
    const source = ctx.createBufferSource()
    source.buffer = this.noise
    source.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1400
    filter.Q.value = 0.6
    const gain = ctx.createGain()
    gain.gain.value = 0.018
    source.connect(filter)
    filter.connect(gain)
    gain.connect(master)
    source.start()
  }

  private tone(
    ctx: AudioContext,
    master: GainNode,
    time: number,
    frequency: number,
    duration: number,
    peak: number,
    type: OscillatorType,
  ): void {
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.value = frequency
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), time + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration)
    osc.connect(gain)
    gain.connect(master)
    osc.start(time)
    osc.stop(time + duration + 0.02)
  }

  private noiseBurst(
    ctx: AudioContext,
    master: GainNode,
    time: number,
    options: {
      duration: number
      gain: number
      type: BiquadFilterType
      frequency: number
      q: number
      endFrequency?: number
    },
  ): void {
    if (!this.noise) return
    const source = ctx.createBufferSource()
    source.buffer = this.noise
    const filter = ctx.createBiquadFilter()
    filter.type = options.type
    filter.Q.value = options.q
    filter.frequency.setValueAtTime(Math.max(40, options.frequency), time)
    if (options.endFrequency) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(40, options.endFrequency),
        time + options.duration,
      )
    }
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, time)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, options.gain), time + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, time + options.duration)
    source.connect(filter)
    filter.connect(gain)
    gain.connect(master)
    source.start(time)
    source.stop(time + options.duration + 0.02)
  }
}

export const forgeAudio = new ForgeAudio()

function note(frequency: number, semitones: number): number {
  return frequency * 2 ** (semitones / 12)
}

function noiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 1.2)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
  return buffer
}
