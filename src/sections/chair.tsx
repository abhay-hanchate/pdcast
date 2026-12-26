import { Download, Mic, Square } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { chairLines } from '@/data/episodes'
import { desk, useDesk } from '@/lib/desk'
import { saveKeepsake } from '@/lib/keepsake'
import { clock } from '@/lib/utils'
import { Station } from './station'

type Phase = 'empty' | 'greeting' | 'listening' | 'done' | 'blocked'

/** The one interview where somebody answers. */
export function Chair() {
  const [phase, setPhase] = useState<Phase>('empty')
  const [spoken, setSpoken] = useState(0)
  const levels = useRef<number[]>([])
  const { playing } = useDesk()

  const sit = async () => {
    levels.current = []
    setSpoken(0)
    try {
      await desk.openMic()
      // Keep the visitor off air until Moxie has finished the question.
      setPhase('greeting')
      await desk.greet(() => setPhase('listening'))
    } catch { setPhase('blocked') }
  }
  const stand = useCallback(() => { desk.closeMic(); setPhase('done') }, [])

  useEffect(() => {
    if (phase !== 'listening') return
    // Short gaps between words still count as talking.
    let voiced = 0, hold = 0
    const id = setInterval(() => {
      const l = desk.level()
      levels.current.push(l)
      hold = l > 0.04 ? 9 : hold - 1
      if (hold > 0) { voiced += 0.05; setSpoken(voiced) }
    }, 50)
    return () => clearInterval(id)
  }, [phase])
  // Scrolling away stops the greeting, so the microphone has to close with it.
  useEffect(() => { if (phase === 'greeting' && playing !== 'chair') { const t = setTimeout(() => { desk.closeMic(); setPhase((p) => (p === 'greeting' ? 'empty' : p)) }, 400); return () => clearTimeout(t) } }, [phase, playing])
  useEffect(() => () => desk.closeMic(), [])

  const big = 'display text-[clamp(2.5rem,6vw,6.2rem)] [font-stretch:92%] text-balance'
  return (
    <Station id="chair" aria-labelledby="chair-title" className="flex min-h-svh flex-col">
      <div className="flex grow flex-col justify-end px-5 pt-[52svh] pb-10 sm:px-10 wide:justify-center wide:pt-24">
        <div aria-live="polite" className="max-w-[46rem]">
          <h2 id="chair-title" className={big}>
            {phase === 'empty' && 'The chair is still empty'}
            {phase === 'blocked' && 'Your microphone is off'}
            {phase === 'greeting' && chairLines[0]}
            {phase === 'listening' && 'What do you wish somebody would ask you?'}
            {phase === 'done' && (spoken < 1 ? 'You kept the silence' : `You filled ${clock(spoken)} of dead air`)}
          </h2>
          <p className="mt-6 max-w-[40ch] text-lg leading-relaxed text-pretty sm:text-xl">
            {phase === 'empty' && 'Sit down and I’ll ask you something. Your voice moves the lines. It stays in this tab, and nothing is recorded or sent.'}
            {phase === 'blocked' && 'Allow the microphone for this page in your browser’s address bar, then take the chair again.'}
            {phase === 'greeting' && chairLines[1]}
            {phase === 'listening' && 'You’re on. Take as long as you like.'}
            {phase === 'done' && (spoken < 1 ? 'That’s allowed. Everybody else did too.' : 'That’s more than Cleopatra managed.')}
          </p>
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          {(phase === 'empty' || phase === 'blocked') && <Button size="lg" onClick={sit}><Mic />Take the chair</Button>}
          {phase === 'listening' && <Button size="lg" onClick={stand}><Square fill="currentColor" />I’m finished</Button>}
          {phase === 'listening' && <span className="text-lg">{clock(spoken)} filled</span>}
          {phase === 'done' && <Button size="lg" onClick={() => void saveKeepsake(levels.current, spoken)}><Download />Save your waveform</Button>}
          {phase === 'done' && <Button size="lg" variant="outline" onClick={sit}><Mic />Take the chair again</Button>}
        </div>
      </div>
      <footer className="flex flex-col gap-6 px-5 pt-8 pb-10 text-base leading-relaxed sm:px-10 md:flex-row md:items-end md:justify-between">
        <p className="max-w-[58ch]">Dead Air is a made-up show with a made-up host and a synthetic voice. None of these guests, living or dead, has appeared on it, agreed to it or heard of it. That is more or less the point.</p>
        <a className="min-h-11 shrink-0 content-center font-medium underline decoration-2 underline-offset-[0.35em]" href="https://github.com/abhay-hanchate/pdcast/blob/main/CREDITS.md">Portrait credits</a>
      </footer>
    </Station>
  )
}
