import { Volume2, VolumeX } from 'lucide-react'
import { desk, useDesk } from '@/lib/desk'
import { goTo } from '@/lib/stage'

const links = [['episodes', 'Episodes'], ['host', 'The host'], ['chair', 'Take the chair']] as const

export function TopBar() {
  const { sound } = useDesk()
  return (
    <header className="top-bar fixed inset-x-0 top-0 z-30 flex h-18 items-center justify-between px-5 text-(--ink-top) sm:px-10">
      <a href="#hero" onClick={(e) => { e.preventDefault(); goTo('top') }} className="display inline-flex min-h-11 items-center text-xl [font-stretch:120%]">Dead Air</a>
      <nav aria-label="Main" className="flex items-center gap-1 font-medium sm:gap-3">
        {links.map(([id, label]) => (
          <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); goTo(id) }} className="hidden min-h-11 items-center px-2.5 decoration-2 underline-offset-[0.35em] hover:underline md:inline-flex">{label}</a>
        ))}
        <button type="button" onClick={() => desk.setSound(!sound)} aria-pressed={sound} className="-mr-2 inline-flex min-h-11 cursor-pointer items-center gap-2 px-2 decoration-2 underline-offset-[0.35em] hover:underline">
          {sound ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
          {sound ? 'Sound on' : 'Sound off'}
        </button>
      </nav>
    </header>
  )
}
