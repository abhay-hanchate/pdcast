import { useEffect, useLayoutEffect, useRef } from 'react'
import { clamp, prefersReducedMotion } from '@/lib/utils'

const REST = 100

/** The name of the show as a tuning display: letters near the pointer widen and the rest give way, so the line always fits. */
export function Title({ open }: { open: boolean }) {
  const root = useRef<HTMLHeadingElement>(null)

  useLayoutEffect(() => {
    const el = root.current!
    const fit = () => {
      for (const row of el.querySelectorAll<HTMLElement>('[data-row]')) {
        if (!row.offsetParent) continue
        const letters = [...row.children] as HTMLElement[]
        letters.forEach((l) => { l.style.fontStretch = `${REST}%` })
        row.style.fontSize = '100px'
        const natural = letters.reduce((n, l) => n + l.getBoundingClientRect().width, 0)
        row.style.fontSize = `${(100 * el.clientWidth * 0.985) / natural}px`
      }
    }
    fit()
    void document.fonts.load('900 100px "Anybody Variable"').then(fit)
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  useEffect(() => {
    if (!open) return
    const el = root.current!
    const letters = [...el.querySelectorAll<HTMLElement>('[data-row] > *')].filter((l) => l.offsetParent)
    const now = letters.map(() => 50)
    const still = prefersReducedMotion()
    if (still) { letters.forEach((l) => { l.style.fontStretch = `${REST}%` }); return }
    let x = -1, raf = 0, seen = true
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') x = e.clientY > window.innerHeight * 0.35 ? e.clientX : -1 }
    const watch = new IntersectionObserver(([i]) => { seen = i.isIntersecting })
    watch.observe(el)
    window.addEventListener('pointermove', move, { passive: true })
    const draw = () => {
      raf = requestAnimationFrame(draw)
      if (!seen) return
      const box = el.getBoundingClientRect()
      const pull = letters.map((_, i) => { if (x < 0) return 0; const c = box.left + ((i + 0.5) / letters.length) * box.width; return Math.exp(-(((c - x) / (box.width * 0.13)) ** 2)) })
      const mean = pull.reduce((a, b) => a + b, 0) / pull.length
      letters.forEach((l, i) => {
        now[i] += (clamp(REST + (pull[i] - mean) * 62, 52, 150) - now[i]) * 0.085
        l.style.fontStretch = `${now[i].toFixed(2)}%`
      })
    }
    draw()
    return () => { cancelAnimationFrame(raf); watch.disconnect(); window.removeEventListener('pointermove', move) }
  }, [open])

  const row = (word: string, className: string) => (
    <span data-row aria-hidden className={`flex justify-between whitespace-pre ${className}`}>
      {[...word].map((c, i) => <span key={i} style={{ fontStretch: '50%' }}>{c}</span>)}
    </span>
  )
  return (
    <h1 ref={root} aria-label="Dead Air" data-open={open} className="title display w-full">
      {row('Dead Air', 'hidden sm:flex')}
      {row('Dead', 'sm:hidden')}
      {row('Air', 'sm:hidden')}
    </h1>
  )
}
