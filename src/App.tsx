import { useCallback, useState } from 'react'
import { Signal } from './components/signal'
import { Hero } from './sections/hero'

const ignore = () => {}

export function App() {
  const [ready, setReady] = useState(false)
  const onReady = useCallback(() => setReady(true), [])
  return (
    <>
      <Signal onProgress={ignore} onReady={onReady} />
      <main>
        <Hero ready={ready} />
      </main>
    </>
  )
}
