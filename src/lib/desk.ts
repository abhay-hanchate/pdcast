// The sound desk: one interview channel, one channel of static, one microphone.
import { useSyncExternalStore } from 'react'
import { episodes } from '@/data/episodes'
import { clamp } from './utils'

export type DeskState = {
  sound: boolean
  playing: string | null
  /** Index into the episode's cues, or -1 before the first line. */
  cue: number
  /** Whole seconds of silence since the current line ended, or -1 while Moxie is speaking. */
  hush: number
  failed: boolean
}

class Desk {
  state: DeskState = { sound: false, playing: null, cue: -1, hush: -1, failed: false }
  private subs = new Set<() => void>()
  private ctx?: AudioContext
  private master!: GainNode
  private channel!: GainNode
  private hiss!: GainNode
  private whistle!: GainNode
  private tone!: OscillatorNode
  private ears!: AnalyserNode
  private scratch = new Uint8Array(1024)
  private tape = new Audio()
  private mic?: { stream: MediaStream; node: MediaStreamAudioSourceNode }
  private onEnd?: () => void

  constructor() {
    this.tape.preload = 'none'
    this.tape.addEventListener('ended', () => { const f = this.onEnd; this.onEnd = undefined; this.set({ playing: null, cue: -1, hush: -1 }); f?.() })
  }

  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f) } }
  private set(p: Partial<DeskState>) { this.state = { ...this.state, ...p }; this.subs.forEach((f) => f()) }

  /** Browsers only allow sound after a click, so the desk is wired up on the first one. */
  private wake() {
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext())
      this.master = c.createGain(); this.master.gain.value = 0; this.master.connect(c.destination)
      this.ears = c.createAnalyser(); this.ears.fftSize = 1024; this.ears.smoothingTimeConstant = 0
      this.channel = c.createGain(); this.channel.connect(this.master)
      const src = c.createMediaElementSource(this.tape)
      src.connect(this.channel); src.connect(this.ears)

      const noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = noise.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() > 0.997 ? 2.4 : 0.8)
      const loop = c.createBufferSource(); loop.buffer = noise; loop.loop = true
      const band = c.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 1700; band.Q.value = 0.5
      this.hiss = c.createGain(); this.hiss.gain.value = 0
      loop.connect(band).connect(this.hiss).connect(this.master); loop.start()

      this.tone = c.createOscillator(); this.whistle = c.createGain(); this.whistle.gain.value = 0
      this.tone.connect(this.whistle).connect(this.master); this.tone.start()
    }
    void this.ctx.resume()
  }

  setSound(on: boolean) {
    this.wake()
    this.master.gain.setTargetAtTime(on ? 1 : 0, this.ctx!.currentTime, 0.08)
    this.set({ sound: on })
  }

  private async roll(src: string, id: string, onEnd?: () => void) {
    this.setSound(true)
    this.onEnd = onEnd
    if (!this.tape.src.endsWith(src)) this.tape.src = src
    if (this.tape.ended) this.tape.currentTime = 0
    this.set({ playing: id, failed: false })
    try { await this.tape.play() } catch (e) {
      // Switching tapes interrupts the previous play(); only a real failure is worth reporting.
      if ((e as Error).name !== 'AbortError') this.set({ playing: null, failed: true })
    }
  }
  play(id: string) { return this.roll(`/audio/${id}.mp3`, id) }
  greet(onEnd: () => void) { this.tape.removeAttribute('src'); return this.roll('/audio/chair.mp3', 'chair', onEnd) }
  pause() { this.tape.pause(); this.onEnd = undefined; this.set({ playing: null, hush: -1 }) }
  toggle(id: string) { if (this.state.playing === id) this.pause(); else void this.play(id) }
  progress(id: string) { return this.tape.src.includes(`/${id}.mp3`) && this.tape.duration ? this.tape.currentTime / this.tape.duration : 0 }

  /** Per frame: how lost the signal is (0 tuned, 1 between stations) and how fast the dial is moving. */
  tune(lost: number, speed: number) {
    if (this.ctx) {
      const t = this.ctx.currentTime
      this.hiss.gain.setTargetAtTime(lost * (0.05 + clamp(speed / 60) * 0.12), t, 0.04)
      this.whistle.gain.setTargetAtTime(lost * clamp(speed / 40) * 0.012, t, 0.05)
      this.tone.frequency.setTargetAtTime(320 + lost * 1500 + speed * 6, t, 0.03)
      this.channel.gain.setTargetAtTime(1 - lost * 0.85, t, 0.05)
    }
    this.follow()
  }

  private follow() {
    const { playing } = this.state
    const ep = playing && episodes.find((e) => e.id === playing)
    if (!ep) return
    const now = this.tape.currentTime
    let cue = -1
    ep.cues.forEach((c, i) => { if (now >= c.start - 0.15) cue = i })
    const c = ep.cues[cue]
    const hush = c?.kind === 'question' && now > c.end + 0.25 ? Math.floor(now - c.end) : -1
    if (cue !== this.state.cue || hush !== this.state.hush) this.set({ cue, hush })
  }

  listen = (row: Uint8Array) => {
    if (!this.ctx || (!this.state.playing && !this.mic)) return
    this.ears.getByteTimeDomainData(this.scratch)
    const step = this.scratch.length / row.length, gain = this.mic ? 3.4 : 2
    for (let i = 0; i < row.length; i++) row[i] = clamp(128 + (this.scratch[Math.floor(i * step)] - 128) * gain, 0, 255)
  }

  /** Nothing is recorded or sent; the microphone only feeds the analyser. */
  async openMic() {
    this.wake()
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const node = this.ctx!.createMediaStreamSource(stream)
    node.connect(this.ears)
    this.mic = { stream, node }
  }
  closeMic() {
    this.mic?.node.disconnect()
    this.mic?.stream.getTracks().forEach((t) => t.stop())
    this.mic = undefined
  }
  level() {
    if (!this.mic) return 0
    this.ears.getByteTimeDomainData(this.scratch)
    let m = 0
    for (const v of this.scratch) m = Math.max(m, Math.abs(v - 128))
    return m / 128
  }
}

export const desk = new Desk()
export const useDesk = () => useSyncExternalStore(desk.subscribe, () => desk.state)
