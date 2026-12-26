import { useEffect, useState } from 'react'
import { episodes } from '@/data/episodes'
import { goTo, needle } from '@/lib/stage'
import { clamp } from '@/lib/utils'
import { FIRST_GUEST } from '@/signal/stops'
import { Slider } from './ui/slider'

const last = episodes.length - 1
const TICKS = last * 12

/** The radio dial: each guest is a station, tuned by the year they were born. */
export function Dial() {
  const [at, setAt] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setAt(clamp(Math.round(needle - FIRST_GUEST), 0, last)), 120)
    return () => clearInterval(id)
  }, [])
  const e = episodes[at]
  return (
    <div className="dial fixed inset-x-0 bottom-0 z-30 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-(--ink-bottom) sm:px-10">
      <Slider min={0} max={last} step={1} value={[at]} onValueChange={([v]) => goTo(episodes[v].id)} thumbLabel="Tune to a guest" valueText={`${e.fullName}, ${e.yearLabel}`} className="h-16">
        <svg viewBox={`0 0 ${TICKS} 10`} preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-7 w-full overflow-visible" aria-hidden>
          {Array.from({ length: TICKS + 1 }, (_, i) => (
            <line key={i} x1={i} x2={i} y1={i % 12 ? (i % 6 ? 6.6 : 4.8) : 1} y2={10} stroke="currentColor" vectorEffect="non-scaling-stroke" strokeWidth={i % 12 ? 1 : 2} opacity={i % 12 ? 0.55 : 1} />
          ))}
        </svg>
        {episodes.map((g, i) => (
          <span key={g.id} data-on={i === at} className="absolute bottom-9 hidden text-sm whitespace-nowrap font-medium tabular-nums opacity-75 transition-opacity data-[on=true]:font-bold data-[on=true]:opacity-100 sm:block" style={{ left: `${(i / last) * 100}%`, transform: `translateX(${(-i / last) * 100}%)` }}>{g.yearLabel}</span>
        ))}
        <span className="needle pointer-events-none absolute bottom-0 h-8 w-1.5 -translate-x-1/2 rounded-full bg-current group-has-[:focus-visible]/slider:outline-3 group-has-[:focus-visible]/slider:outline-offset-4 group-has-[:focus-visible]/slider:outline-current">
          <span className="absolute bottom-full mb-1 text-sm font-bold whitespace-nowrap sm:hidden" style={{ left: 0, transform: `translateX(${(-at / last) * 100}%)` }}>{e.yearLabel}</span>
        </span>
      </Slider>
    </div>
  )
}
