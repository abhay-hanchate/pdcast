// Joins the page to the signal: scroll position in, tuning, colours and sound out.
import Lenis from 'lenis'
import { FIRST_GUEST, LAST_GUEST, stopIndex, stops } from '@/signal/stops'
import type { SignalEngine } from '@/signal/engine'
import { desk } from './desk'
import { restingPoint, tuningAt, type Span } from './tuning'
import { clamp, prefersReducedMotion, smooth } from './utils'

let lenis: Lenis | undefined
let spans: Span[] = []
let sections: HTMLElement[] = []
let cover: Span = { top: 0, height: 0 }
let view = 1
/** Where the needle is, in stops. Fractions are the static between them. */
export let needle = 0

function measure(canvas: HTMLElement) {
  view = canvas.clientHeight || window.innerHeight
  sections = stops.map((s) => document.querySelector<HTMLElement>(`[data-stop="${s.id}"]`)!).filter(Boolean)
  const span = (el: HTMLElement): Span => ({ top: el.getBoundingClientRect().top + window.scrollY, height: el.offsetHeight })
  spans = sections.map(span)
  const index = document.getElementById('episodes')
  if (index) cover = span(index)
}

export function openStage(engine: SignalEngine, canvas: HTMLElement) {
  lenis = new Lenis({ lerp: 0.11, autoRaf: false })
  measure(canvas)
  const watch = new ResizeObserver(() => { lenis?.resize(); measure(canvas) })
  watch.observe(document.body)
  const root = document.documentElement
  engine.listen = desk.listen
  engine.tick = () => {
    lenis?.raf(performance.now())
    if (!spans.length) return
    const scroll = window.scrollY
    const t = tuningAt(scroll, view, spans)
    engine.tuning = t
    needle = t.a + smooth(t.mix)
    const lost = Math.sin(clamp(t.mix) * Math.PI)
    desk.tune(lost, Math.abs(lenis?.velocity ?? 0))

    sections[t.a].style.setProperty('--p', t.pa.toFixed(4))
    sections[t.a].style.setProperty('--out', t.mix.toFixed(4))
    if (t.b !== t.a) {
      sections[t.b].style.setProperty('--p', t.pb.toFixed(4))
      sections[t.b].style.setProperty('--out', '0')
    }
    // The top and bottom bars change ink at the moment the colour boundary passes them.
    const covered = (y: number) => scroll + y >= cover.top && scroll + y < cover.top + cover.height
    const inkAt = (y: number) => (covered(y) ? '#1722e8' : (1 - t.mix) * view < y ? stops[t.b].ink : stops[t.a].ink)
    root.style.setProperty('--ink-top', inkAt(36))
    root.style.setProperty('--ink-bottom', inkAt(window.innerHeight - 44))
    root.style.setProperty('--needle', String(clamp((needle - FIRST_GUEST) / (LAST_GUEST - FIRST_GUEST))))
    root.toggleAttribute('data-covered', covered(36))
    root.toggleAttribute('data-dial', needle > 0.6 && needle < LAST_GUEST + 0.4)

    // Leaving a station takes you off its interview.
    const { playing } = desk.state
    if (playing && !lenis?.isLocked && Math.abs(needle - stopIndex(playing)) > 0.72) desk.pause()
  }
  return () => { watch.disconnect(); lenis?.destroy(); lenis = undefined; engine.tick = undefined }
}

const glide = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

export function goTo(id: string, then?: () => void) {
  const i = stopIndex(id)
  if (i >= 0 && !spans[i]) { document.getElementById(id)?.scrollIntoView(); then?.(); return }
  const target = i >= 0 ? restingPoint(spans[i], view) : (document.getElementById(id)?.offsetTop ?? 0)
  if (!lenis) { window.scrollTo(0, target); then?.(); return }
  const far = Math.abs(target - window.scrollY) / view
  if (far < 0.05) { then?.(); return }
  lenis.scrollTo(target, { duration: clamp(0.9 + far * 0.16, 1, 4.2), easing: glide, lock: !!then, force: true, immediate: prefersReducedMotion(), onComplete: then })
}

export const holdScroll = (on: boolean) => { if (on) lenis?.stop(); else lenis?.start() }
