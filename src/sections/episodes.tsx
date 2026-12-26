import { Pause, Play } from 'lucide-react'
import { Questions } from '@/components/questions'
import { Button } from '@/components/ui/button'
import { Waveform } from '@/components/waveform'
import { episodes } from '@/data/episodes'
import { desk, useDesk } from '@/lib/desk'
import { goTo } from '@/lib/stage'
import { clock } from '@/lib/utils'
import { stops } from '@/signal/stops'

export function Episodes() {
  const { playing } = useDesk()
  return (
    <section id="episodes" aria-labelledby="episodes-title" className="relative z-10 bg-haze px-5 pt-32 pb-28 text-signal sm:px-10 sm:pt-44 sm:pb-40">
      <h2 id="episodes-title" className="display max-w-[14ch] text-[clamp(2.6rem,7.4vw,7.5rem)] [font-stretch:112%]">Eight interviews and no answers</h2>
      <p className="mt-6 max-w-[48ch] text-lg leading-relaxed sm:text-xl">These are the real shapes of the tapes. The flat parts are where the guests would be talking.</p>
      <ul className="mt-14 sm:mt-20">
        {episodes.map((e) => {
          const stop = stops.find((s) => s.id === e.id)!
          const on = playing === e.id
          return (
            <li key={e.id} style={{ '--field': stop.field, '--ink': stop.ink } as React.CSSProperties} className="row group relative -mx-5 grid grid-cols-[auto_1fr_auto] items-center gap-x-5 gap-y-1 px-5 py-4 sm:-mx-10 sm:px-10 lg:grid-cols-[auto_minmax(0,1.15fr)_minmax(0,1fr)_4rem_auto] lg:gap-x-8">
              <button type="button" className="grid size-14 cursor-pointer place-items-center rounded-[5px] bg-signal text-haze transition-colors group-hover:bg-(--ink) group-hover:text-(--field)" aria-label={`${on ? 'Pause' : 'Play'} the interview with ${e.fullName}`} onClick={() => (on ? desk.pause() : goTo(e.id, () => void desk.play(e.id)))}>
                {on ? <Pause className="size-6" fill="currentColor" /> : <Play className="size-6" fill="currentColor" />}
              </button>
              <div className="min-w-0">
                <h3 className="display text-[clamp(1.35rem,2.9vw,2.6rem)] [font-stretch:82%]">{e.fullName}</h3>
                <p className="mt-1 text-base sm:text-lg">{e.title}</p>
              </div>
              <Waveform id={e.id} peaks={e.peaks} className="hidden h-14 lg:block" />
              <p className="text-right text-lg">{clock(e.duration)}</p>
              <div className="col-start-2 lg:col-start-auto">
                <Questions episode={e}><Button variant="quiet" size="bare" aria-label={`Read the questions for ${e.fullName}`}>Read the questions</Button></Questions>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
