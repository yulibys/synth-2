import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import Sky from '../../components/Sky/Sky.jsx'
import Title from '../../components/Title/Title.jsx'
import ConstellationTable from '../../components/ConstellationTable/ConstellationTable.jsx'
import SkyOrbits from '../../components/SkyOrbits/SkyOrbits.jsx'
import MasterDials from '../../components/MasterDials/MasterDials.jsx'
import ConstellationCard from '../../components/ConstellationCard/ConstellationCard.jsx'
import Nights from '../../components/Nights/Nights.jsx'
import Transport from '../../components/Transport/Transport.jsx'
import StartScreen from '../../components/StartScreen/StartScreen.jsx'
import AudioEngine from '../../javascript/audio/AudioEngine.js'
import { store, getNight } from '../../javascript/store.js'
import { STAGE } from '../../javascript/sky/geometry.js'
import { handleKeyDown } from '../../javascript/keyboard.js'
import * as actions from '../../javascript/actions.js'

// Сцена 1440×900 целиком вписывается в окно, как лист атласа
function useStageScale() {
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const handleResize = () => {
      setScale(Math.min(window.innerWidth / STAGE.width, window.innerHeight / STAGE.height))
    }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  return scale
}

export default function App() {
  const state = useSyncExternalStore(store.subscribe, store.getState)
  const engine = useMemo(() => new AudioEngine(store), [])
  const scale = useStageScale()
  const night = getNight(state)

  useEffect(() => {
    const listener = (event) => handleKeyDown(event, store)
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
      <div className="stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
        <Sky store={store} engine={engine} />
        <Title night={night} nightIndex={state.nightIndex} />
        <ConstellationTable selectedId={state.selectedId} settings={state.settings} night={night} />
        <SkyOrbits sky={night.sky} />
        <MasterDials master={state.master} />
        <ConstellationCard selectedId={state.selectedId} settings={state.settings} />
        <Nights
          nights={state.nights}
          nightIndex={state.nightIndex}
          queuedNightIndex={state.queuedNightIndex}
          engine={engine}
        />
        <Transport playing={state.playing} bpm={state.bpm} selectedId={state.selectedId} />
        <StartScreen isHidden={state.started} handleStart={handleStart} />
      </div>
    </main>
  )
}
