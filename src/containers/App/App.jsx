import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { SkyMap } from '../../components/Sky/Sky.jsx'
import Settings from '../../components/Settings/Settings.jsx'
import AudioEngine from '../../javascript/audio/AudioEngine.js'
import { store, getNight } from '../../javascript/store.js'
import { handleKeyDown } from '../../javascript/keyboard.js'
import * as actions from '../../javascript/actions.js'

export default function App() {
  const state = useSyncExternalStore(
    store.subscribe,
    store.getState,
    store.getState
  )
  const engine = useMemo(() => new AudioEngine(store), [])
  const [panels, setPanels] = useState(false)
  const night = getNight(state)

  useEffect(() => {
    const listener = (event) => {
      if (
        event.defaultPrevented ||
        event.code === 'Tab'
      )
        return
      if (
        event.code === 'KeyI' &&
        !event.repeat &&
        !event.metaKey &&
        !event.ctrlKey &&
        store.getState().started
      ) {
        setPanels((value) => !value)
        return
      }
      if (event.code === 'Escape') return setPanels(false)
      if (event.target.closest('dialog') && (
        event.code === 'Enter' || (event.code === 'Space' && event.target.closest('button')) ||
        (event.target.matches('input') && event.code.startsWith('Arrow'))
      )) return
      if (event.code === 'Space' && !store.getState().started) {
        event.preventDefault()
        if (!event.repeat) handleStart()
      } else handleKeyDown(event, store)
    }

    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  async function handleStart() {
    await engine.init()
    actions.setStarted(true)
    actions.setPlaying(true)
  }

  return (
    <main className="App">
      <SkyMap
        state={state}
        night={night}
        engine={engine}
        play={state.started ? actions.togglePlaying : handleStart}
      />
      {panels && <Settings state={state} night={night} close={() => setPanels(false)} />}
    </main>
  )
}
