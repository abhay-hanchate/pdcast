import type { ReactNode } from 'react'
import type { Episode } from '@/data/episodes'
import { holdScroll } from '@/lib/stage'
import { stops } from '@/signal/stops'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from './ui/dialog'

export function Questions({ episode: e, children }: { episode: Episode; children: ReactNode }) {
  const stop = stops.find((s) => s.id === e.id)!
  return (
    <Dialog onOpenChange={holdScroll}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent style={{ '--field': stop.field, '--ink': stop.ink } as React.CSSProperties}>
        <DialogTitle className="display max-w-[12ch] pr-12 text-5xl [font-stretch:92%] sm:text-6xl">{e.fullName}</DialogTitle>
        <DialogDescription className="mt-6 max-w-[52ch] text-lg leading-relaxed">{e.note}</DialogDescription>
        <ol className="mt-12 space-y-10">
          {e.questions.map((q) => (
            <li key={q.text}>
              <p className="max-w-[24ch] text-2xl leading-tight font-semibold text-balance sm:text-3xl">{q.text}</p>
              {/* The gap on the page is as long as the gap on the tape. */}
              <p className="mt-4 flex items-center gap-4 text-base">
                <span className="h-0.5 bg-(--ink)" style={{ width: `${q.silence * 7}%` }} />
                {q.silence} seconds of silence
              </p>
            </li>
          ))}
        </ol>
      </DialogContent>
    </Dialog>
  )
}
