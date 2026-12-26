import {
  BufferAttribute, BufferGeometry, DataTexture, GLSL3, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter,
  LinearMipmapLinearFilter, Mesh, NoColorSpace, PerspectiveCamera, RedFormat, RepeatWrapping, Scene, ShaderMaterial,
  Texture, TextureLoader, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { clamp, lerp, prefersReducedMotion, smooth } from '@/lib/utils'
import { fieldFragment, fieldVertex, lineFragment, lineVertex } from './shaders'
import { stops, type Pose, type Stop } from './stops'

export const WAVE = 256
const ROWS = 128
const SPAN = 1.14
const FOV = 28

export type Tuning = { a: number; b: number; mix: number; pa: number; pb: number }

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return new Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}
const between = (p: Pose, q: Pose, t: number): Pose => ({
  yaw: lerp(p.yaw, q.yaw, t), pitch: lerp(p.pitch, q.pitch, t), zoom: lerp(p.zoom, q.zoom, t), y: lerp(p.y, q.y, t),
})

export class SignalEngine {
  tuning: Tuning = { a: 0, b: 1, mix: 0, pa: 0, pb: 0 }
  /** 0 is a flat line, 1 is the full relief. */
  rise = 0
  voice = 0
  /** Called once per frame; fill the row with the sound happening now. */
  listen?: (row: Uint8Array) => void
  /** Called at the top of every frame, before anything is drawn. */
  tick?: (dt: number) => void

  private renderer: WebGLRenderer
  private scene = new Scene()
  private camera = new PerspectiveCamera(FOV, 1, 0.1, 60)
  private textures = new Map<string, Texture>()
  private history = new Uint8Array(WAVE * ROWS).fill(128)
  private wave = new DataTexture(this.history, WAVE, ROWS, RedFormat)
  private row = new Uint8Array(WAVE)
  private head = 0
  private raf = 0
  private last = 0
  private time = 0
  private slow = 0
  private dpr = Math.min(window.devicePixelRatio || 1, 1.75)
  private pointer = new Vector2()
  private pointerAim = new Vector2()
  private grip = 0
  private still = prefersReducedMotion()
  private uniforms: Record<string, { value: unknown }>
  private lines: number

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    const small = window.innerWidth < 760
    this.lines = small ? 118 : 158
    this.wave.minFilter = this.wave.magFilter = LinearFilter
    this.wave.wrapT = RepeatWrapping
    this.wave.needsUpdate = true
    this.uniforms = {
      uA: { value: null }, uB: { value: null }, uWave: { value: this.wave },
      uFieldA: { value: rgb(stops[0].field) }, uFieldB: { value: rgb(stops[0].field) },
      uInkA: { value: rgb(stops[0].ink) }, uInkB: { value: rgb(stops[0].ink) },
      uDarkA: { value: 0 }, uDarkB: { value: 0 }, uReliefA: { value: 0.6 }, uReliefB: { value: 0.6 }, uMix: { value: 0 }, uTime: { value: 0 }, uCalm: { value: this.still ? 0 : 1 },
      uVoice: { value: 0 }, uHead: { value: 0 }, uRows: { value: ROWS }, uRise: { value: 0 }, uGrip: { value: 0 },
      uSpan: { value: SPAN }, uSpacing: { value: (SPAN * 2) / this.lines }, uPxScale: { value: 1 }, uFloor: { value: -1 },
      uPointer: { value: new Vector2(9, 9) }, uRes: { value: new Vector2(1, 1) }, uLamp: { value: new Vector2(0.5, 0.5) },
    }
    this.scene.add(this.makeField(), this.makeLines(small ? 300 : 460))
    this.resize()
    window.addEventListener('resize', this.resize)
    window.addEventListener('pointermove', this.onPointer, { passive: true })
    document.addEventListener('visibilitychange', this.onVisibility)
  }

  private makeField() {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
    const m = new ShaderMaterial({ glslVersion: GLSL3, uniforms: this.uniforms, vertexShader: fieldVertex, fragmentShader: fieldFragment, depthTest: false, depthWrite: false })
    const mesh = new Mesh(g, m)
    mesh.frustumCulled = false
    return mesh
  }

  private makeLines(samples: number) {
    const g = new InstancedBufferGeometry()
    const t = new Float32Array(samples * 2), side = new Float32Array(samples * 2), index: number[] = []
    for (let i = 0; i < samples; i++) {
      t[i * 2] = t[i * 2 + 1] = i / (samples - 1)
      side[i * 2] = -1
      side[i * 2 + 1] = 1
      if (i < samples - 1) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
    }
    g.setAttribute('aT', new BufferAttribute(t, 1))
    g.setAttribute('aSide', new BufferAttribute(side, 1))
    g.setAttribute('aLine', new InstancedBufferAttribute(Float32Array.from({ length: this.lines }, (_, i) => i / (this.lines - 1)), 1))
    g.setIndex(index)
    g.instanceCount = this.lines
    const m = new ShaderMaterial({ glslVersion: GLSL3, uniforms: this.uniforms, vertexShader: lineVertex, fragmentShader: lineFragment, transparent: true, depthTest: false, depthWrite: false })
    const mesh = new Mesh(g, m)
    mesh.frustumCulled = false
    mesh.renderOrder = 1
    return mesh
  }

  async load(onProgress: (p: number) => void) {
    const names = [...new Set(stops.map((s) => s.atlas))]
    const loader = new TextureLoader()
    let done = 0
    await Promise.all(names.map(async (name) => {
      const t = await loader.loadAsync(`/signal/${name}.webp`)
      t.format = RedFormat
      t.colorSpace = NoColorSpace
      t.minFilter = LinearMipmapLinearFilter
      t.magFilter = LinearFilter
      this.renderer.initTexture(t)
      this.textures.set(name, t)
      onProgress(++done / names.length)
    }))
  }

  start() {
    this.last = performance.now()
    cancelAnimationFrame(this.raf)
    this.raf = requestAnimationFrame(this.frame)
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    window.removeEventListener('resize', this.resize)
    window.removeEventListener('pointermove', this.onPointer)
    document.removeEventListener('visibilitychange', this.onVisibility)
    for (const t of this.textures.values()) t.dispose()
    this.renderer.dispose()
  }

  private onVisibility = () => { if (document.hidden) cancelAnimationFrame(this.raf); else this.start() }
  private onPointer = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    this.pointerAim.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2)
    this.grip = 1
  }

  private resize = () => {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight
    this.renderer.setPixelRatio(this.dpr)
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    ;(this.uniforms.uRes.value as Vector2).set(w * this.dpr, h * this.dpr)
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame)
    const dt = Math.min((now - this.last) / 1000, 0.1)
    this.last = now
    this.time += dt
    // Quietly trade resolution for frame rate on slower machines.
    this.slow = dt > 0.026 ? this.slow + 1 : Math.max(0, this.slow - 2)
    if (this.slow > 50 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - 0.25); this.slow = 0; this.resize() }
    this.tick?.(dt)
    this.hear()
    this.aim(dt)
    this.renderer.render(this.scene, this.camera)
  }

  private hear() {
    this.row.fill(128)
    this.listen?.(this.row)
    let peak = 0
    for (const v of this.row) peak = Math.max(peak, Math.abs(v - 128))
    this.voice = lerp(this.voice, peak > 4 ? 1 : 0, peak > 4 ? 0.3 : 0.03)
    this.head = (this.head + 1) % ROWS
    this.history.set(this.row, this.head * WAVE)
    this.wave.needsUpdate = true
    this.uniforms.uVoice.value = this.voice
    this.uniforms.uHead.value = this.head
  }

  private aim(dt: number) {
    const u = this.uniforms
    const { a, b, mix, pa, pb } = this.tuning
    const A = stops[a], B = stops[b]
    u.uA.value = this.textures.get(A.atlas) ?? null
    u.uB.value = this.textures.get(B.atlas) ?? null
    u.uFieldA.value = colour(A.field); u.uFieldB.value = colour(B.field)
    u.uInkA.value = colour(A.ink); u.uInkB.value = colour(B.ink)
    u.uDarkA.value = A.dark ? 1 : 0; u.uDarkB.value = B.dark ? 1 : 0
    u.uReliefA.value = A.relief; u.uReliefB.value = B.relief
    u.uMix.value = mix
    u.uTime.value = this.time % 600
    u.uRise.value = this.rise

    const k = smooth(mix)
    const p = between(between(A.from, A.to, pa), between(B.from, B.to, pb), k)
    this.pointer.lerp(this.pointerAim, 1 - Math.exp(-dt * 4))
    this.grip *= Math.exp(-dt * 0.9)
    const sway = this.still ? 0 : 1
    const yaw = p.yaw + (this.pointer.x * 0.16 + Math.sin(this.time * 0.31) * 0.035) * sway
    const pitch = p.pitch + (this.pointer.y * -0.08 + Math.sin(this.time * 0.23) * 0.02) * sway

    const { aspect } = this.camera
    const wide = window.innerWidth >= 768 && window.innerWidth >= window.innerHeight
    const zoom = wide ? p.zoom * 0.9 * Math.min(1, aspect / 1.35) : Math.min(p.zoom, aspect * 1.06, 0.5)
    const shiftX = wide ? lerp(A.shift, B.shift, k) : 0
    const shiftY = wide ? -0.055 : 0.41
    u.uFloor.value = wide ? -1 : lerp(floorOf(A, pa), floorOf(B, pb), k)
    const dist = 1 / (zoom * Math.tan((FOV * Math.PI) / 360))
    this.camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, p.y + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist + 0.12)
    this.camera.lookAt(0, p.y, 0.12)
    this.camera.updateProjectionMatrix()
    this.camera.projectionMatrix.elements[8] = -shiftX
    this.camera.projectionMatrix.elements[9] = -shiftY
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert()

    const res = u.uRes.value as Vector2
    u.uPxScale.value = res.y * 0.5 * this.camera.projectionMatrix.elements[5]
    ;(u.uLamp.value as Vector2).set(shiftX * 0.5 + 0.5, shiftY * 0.5 + 0.5)
    const vh = Math.tan((FOV * Math.PI) / 360) * dist
    ;(u.uPointer.value as Vector2).set((this.pointer.x - shiftX) * vh * aspect, (this.pointer.y - shiftY) * vh + p.y)
    u.uGrip.value = clamp(this.grip)
  }
}

const floorOf = (s: Stop, p: number) => { const [from, to] = s.floor ?? [0.47, 0.47]; return lerp(from, to, Math.min(1, p * 2)) }

const colours = new Map<string, Vector3>()
function colour(hex: string) {
  let c = colours.get(hex)
  if (!c) colours.set(hex, (c = rgb(hex)))
  return c
}
