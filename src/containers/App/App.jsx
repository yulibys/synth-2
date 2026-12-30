import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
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
  const starting = useRef(false)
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

    const unsubscribe = store.subscribe((next) => {
      if (next.started || starting.current) return
      const voice = Object.values(getNight(next).constellations).find(
        (item) => item.links.length > 0
      )
      if (!voice) return
      const first = voice.stars.find((star) => star.id === voice.links[0][0])
      handleStart(first?.step ?? 0)
    })

    window.addEventListener('keydown', listener)
    return () => {
      unsubscribe()
      window.removeEventListener('keydown', listener)
    }
  }, [])

  async function handleStart(step = 0) {
    if (starting.current || store.getState().started) return
    starting.current = true
    try {
      await engine.init()
      actions.setStarted(true)
      actions.setPlaying(true)
      // start() resets the counter before the first scheduled tick.
      if (Number.isInteger(step)) engine.step = step
    } catch (error) {
      console.error('Не удалось запустить звук', error)
    } finally {
      starting.current = false
    }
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
