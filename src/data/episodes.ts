import raw from './episodes.json'
import tapes from './tape.json'

export type Cue = { kind: 'intro' | 'question'; start: number; end: number; silence?: number; text: string }
export type Episode = {
  id: string
  name: [string, string]
  fullName: string
  year: number
  yearLabel: string
  life: string
  title: string
  note: string
  duration: number
  peaks: number[]
  cues: Cue[]
  questions: { text: string; silence: number }[]
}
type Tape = { duration: number; peaks: number[]; cues: { kind: string; start: number; end: number; silence?: number }[] }
const tapeOf = tapes as Record<string, Tape>

/** The scripts are typed plainly for the voice; readers get real apostrophes. */
const set = (s: string) => s.replaceAll("'", '’')

export const episodes: Episode[] = raw.map((e) => {
  const tape = tapeOf[e.id]
  const questions = e.questions.map((q) => ({ ...q, text: set(q.text) }))
  const lines = [set(e.intro), ...questions.map((q) => q.text)]
  return {
    ...e,
    questions,
    title: set(e.title),
    note: set(e.note),
    life: set(e.life),
    name: e.name as [string, string],
    fullName: e.name.join(' '),
    duration: tape.duration,
    peaks: tape.peaks,
    cues: tape.cues.map((c, i) => ({ ...c, kind: c.kind as Cue['kind'], text: lines[i] })),
  }
})

export const chairLines = ['Oh. You came. Nobody has ever come before.', 'The microphone is on. What do you wish somebody would ask you?']
