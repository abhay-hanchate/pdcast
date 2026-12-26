import { ArrowDown } from 'lucide-react'
import { Title } from '@/components/title'
import { Button } from '@/components/ui/button'
import { goTo } from '@/lib/stage'
import { Station } from './station'

const premise = 'Every episode has one chair, one microphone and three questions. The guest never comes. Some of them are busy and most of them are dead. I ask anyway, and I leave the silence in, so you can answer.'

export function Hero({ ready }: { ready: boolean }) {
  return (
    <Station id="hero">
      <div className="flex min-h-svh flex-col justify-end px-5 pb-6 sm:px-10 sm:pb-8 short:pt-18">
        <div data-open={ready} className="hero-copy mb-6 max-w-[27rem] sm:mb-10 short:mb-4">
          <p className="text-xl leading-snug font-medium text-pretty sm:text-[1.6rem] short:text-lg">Moxie Varga interviews people who can’t come to the studio, living or dead.</p>
          <Button size="lg" className="mt-6 short:mt-3 short:h-11" onClick={() => goTo('chalamet')}><ArrowDown />Tune in to the first guest</Button>
        </div>
        <div className="short:w-[58vw]"><Title open={ready} /></div>
      </div>
      <div className="h-[230svh]">
        <div className="leaves sticky top-0 flex h-svh items-end px-5 pb-10 sm:px-10 wide:items-center wide:pb-0">
          <p className="premise max-w-[19ch] text-[clamp(1.7rem,3.9vw,4.2rem)] leading-[1.08] font-semibold tracking-[-0.02em] short:text-[1.35rem]">
            {premise.split(' ').map((w, i, all) => <span key={i} style={{ '--at': i / all.length } as React.CSSProperties}>{w} </span>)}
          </p>
        </div>
      </div>
    </Station>
  )
}
