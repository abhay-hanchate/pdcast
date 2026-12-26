import { useCallback, useState } from 'react'
import { Signal } from './components/signal'

const ignore = () => {}

export function App() {
  const [, setReady] = useState(false)
  const onReady = useCallback(() => setReady(true), [])
  return (
    <>
      <Signal onProgress={ignore} onReady={onReady} />
      <main>
      </main>
    </>
  )
}
