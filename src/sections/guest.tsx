import { Pause, Play } from 'lucide-react'
import { Questions } from '@/components/questions'
import { Button } from '@/components/ui/button'
import { Waveform } from '@/components/waveform'
import type { Episode } from '@/data/episodes'
import { desk, useDesk } from '@/lib/desk'
import { clock, cn } from '@/lib/utils'
import { stops } from '@/signal/stops'
import { Station } from './station'

export function Guest({ episode: e }: { episode: Episode }) {
  const state = useDesk()
  const playing = state.playing === e.id
  const right = stops.find((s) => s.id === e.id)!.shift < 0
  const cue = playing ? e.cues[Math.max(0, state.cue)] : undefined
  return (
    <Station id={e.id} aria-label={e.fullName} className="h-[235svh]">
      <div className={cn('leaves sticky top-0 flex h-svh flex-col justify-end gap-3 px-5 pt-24 pb-24 sm:px-10 sm:pb-32 wide:justify-between short:gap-1 short:pt-16 short:pb-20', right && 'wide:items-end')}>
        <h2 className="guest-name display wide:w-[44vw]">
          <span className="block">{e.name[0]}</span>
          <span className="block">{e.name[1]}</span>
        </h2>
        <div className="wide:w-[44vw] wide:*:max-w-[40rem]">
          <div className="grid min-h-[9.5rem] items-end sm:min-h-[13rem] short:min-h-0 [&>*]:[grid-area:1/1]">
            {cue ? (
              <div aria-live="polite">
                <p key={cue.text} className={cn('caption text-[clamp(1.4rem,2.7vw,2.75rem)] leading-[1.12] font-semibold tracking-[-0.015em] text-balance transition-opacity duration-700 short:text-xl', state.hush >= 0 && 'opacity-65')}>{cue.text}</p>
                <p aria-hidden={state.hush < 0} className={cn('mt-4 text-lg font-medium transition-opacity short:mt-1 short:text-base', state.hush < 0 && 'opacity-0')}>Dead air, {clock(Math.max(0, state.hush))}</p>
              </div>
            ) : (
              <>
                <div className="beat-one">
                  <p className="text-base font-medium sm:text-lg">{e.life}</p>
                  <p className="mt-2 max-w-[46ch] text-base leading-relaxed text-pretty sm:mt-3 sm:text-xl short:hidden">{e.note}</p>
                </div>
                <p className="beat-two text-[clamp(1.4rem,2.7vw,2.75rem)] leading-[1.12] font-semibold tracking-[-0.015em] text-balance short:text-xl">{e.questions[0].text}</p>
              </>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 sm:mt-6 sm:gap-x-6 short:mt-2">
            <Button size="lg" className="short:h-11" onClick={() => desk.toggle(e.id)}>
              {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
              <span>{playing ? 'Pause' : 'Play'}<span className={playing ? 'sr-only' : 'max-sm:sr-only short:sr-only'}> the interview</span><span className="sr-only"> with {e.fullName}</span></span>
              <span className="opacity-80">{clock(e.duration)}</span>
            </Button>
            {playing ? <Waveform id={e.id} peaks={e.peaks} live className="h-10 min-w-24 flex-1" /> : (
              <Questions episode={e}><Button variant="quiet" size="bare" className="sm:text-lg">Read the questions</Button></Questions>
            )}
          </div>
          {state.failed && !playing && <p role="alert" className="mt-3 font-medium">The tape didn’t load. Check your connection and press play again.</p>}
        </div>
      </div>
    </Station>
  )
}
