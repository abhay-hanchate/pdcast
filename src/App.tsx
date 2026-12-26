import { useCallback, useState } from 'react'
import { Dial } from './components/dial'
import { Signal } from './components/signal'
import { TopBar } from './components/top-bar'
import { episodes } from './data/episodes'
import { Chair } from './sections/chair'
import { Episodes } from './sections/episodes'
import { Guest } from './sections/guest'
import { Hero } from './sections/hero'
import { Host } from './sections/host'

const ignore = () => {}

export function App() {
  const [ready, setReady] = useState(false)
  const onReady = useCallback(() => setReady(true), [])
  return (
    <>
      <Signal onProgress={ignore} onReady={onReady} />
      <TopBar />
      <main>
        <Hero ready={ready} />
        {episodes.map((e) => <Guest key={e.id} episode={e} />)}
        <Host />
        <Episodes />
        <Chair />
      </main>
      <Dial />
    </>
  )
}
