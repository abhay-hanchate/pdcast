import { useEffect, useMemo, useRef } from 'react'
import { desk } from '@/lib/desk'
import { cn } from '@/lib/utils'

/** The real shape of the tape. The flat parts are where the answers would be. */
export function Waveform({ id, peaks, live, className }: { id: string; peaks: number[]; live?: boolean; className?: string }) {
  const played = useRef<SVGSVGElement>(null)
  const d = useMemo(() => {
    const top = Math.max(...peaks)
    return peaks.map((p, i) => { const h = Math.max(0.8, (p / top) * 23); return `M${i * 3 + 1.5} ${24 - h}v${h * 2}` }).join('')
  }, [peaks])
  useEffect(() => {
    if (!live) return
    let raf = 0
    const draw = () => {
      if (played.current) played.current.style.clipPath = `inset(0 ${100 - desk.progress(id) * 100}% 0 0)`
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [live, id])
  const svg = { viewBox: `0 0 ${peaks.length * 3} 48`, preserveAspectRatio: 'none', 'aria-hidden': true } as const
  return (
    <span className={cn('relative block h-12', className)}>
      <svg {...svg} className={cn('absolute inset-0 size-full', live && 'opacity-40')}><path d={d} stroke="currentColor" strokeWidth="1.7" /></svg>
      {live && <svg {...svg} ref={played} className="absolute inset-0 size-full" style={{ clipPath: 'inset(0 100% 0 0)' }}><path d={d} stroke="currentColor" strokeWidth="1.7" /></svg>}
    </span>
  )
}
