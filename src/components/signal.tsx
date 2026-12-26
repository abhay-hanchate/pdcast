import { useEffect, useRef } from 'react'
import { openStage } from '@/lib/stage'
import { prefersReducedMotion, smooth } from '@/lib/utils'
import type { SignalEngine } from '@/signal/engine'

/** The one canvas behind the whole page. */
export function Signal({ onProgress, onReady }: { onProgress: (p: number) => void; onReady: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const root = document.documentElement
    let engine: SignalEngine | undefined
    let close: (() => void) | undefined
    let gone = false
    let raf = 0
    const begin = async () => {
      // three.js is most of the download, so the words arrive first.
      const { SignalEngine } = await import('@/signal/engine')
      if (gone) return
      engine = new SignalEngine(canvas.current!)
      await engine.load(onProgress)
      if (gone) return
      close = openStage(engine, canvas.current!)
      engine.start()
      const from = performance.now(), span = prefersReducedMotion() ? 1 : 1900
      const rise = () => { const t = Math.min(1, (performance.now() - from) / span); engine!.rise = smooth(t); if (t < 1) raf = requestAnimationFrame(rise) }
      rise()
    }
    void begin()
      // Without WebGL the stations keep their colours and every interview still plays.
      .catch(() => root.setAttribute('data-plain', ''))
      .finally(() => { if (!gone) onReady() })
    return () => { gone = true; cancelAnimationFrame(raf); close?.(); engine?.dispose() }
  }, [onProgress, onReady])
  return <canvas ref={canvas} aria-hidden className="signal fixed inset-x-0 top-0 -z-10 h-lvh w-full" />
}
