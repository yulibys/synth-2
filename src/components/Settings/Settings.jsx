import { useEffect, useRef } from 'react'
import { constellationTypes, waves } from '../../javascript/music/sky.js'
import * as actions from '../../javascript/actions.js'
import EnvelopeChart from '../EnvelopeChart/EnvelopeChart.jsx'

function Level({ title, value, change, tempo = false }) {
  const number = tempo ? value : Math.round(value * 100)
  const progress = tempo ? (number - 50) / 1.1 : number
  return (
    <label className="settingRange">
      <span>{title}</span><span>{number}{tempo ? ' BPM' : '%'}</span>
      <input type="range" aria-label={title} min={tempo ? 50 : 0} max={tempo ? 160 : 100}
        style={{ '--level': progress + '%' }} value={number}
        onChange={event => change(event.target.valueAsNumber / (tempo ? 1 : 100))} />
    </label>
  )
}

const shapes = [
  'M1 12 Q6 -4 12 12 T23 12 T34 12 T45 12',
  'M1 19 V5 H12 V19 H23 V5 H34 V19 H45',
  'M1 19 L15 5 V19 L30 5 V19 L45 5',
  'M1 12 L7 4 L18 20 L29 4 L40 20 L45 12'
]

export default function Settings({ state, night, close }) {
  const modal = useRef(null)
  const id = state.selectedId
  const voice = state.settings[id]
  const drums = id === 'horologium'
  const editEnvelope = (key, value) => actions.setEnvelope(id, key, value)
  useEffect(() => {
    const element = modal.current
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog className="settings" ref={modal} aria-label="Настройки синтезатора"
      onCancel={close} onClick={event => {
        if (event.target !== modal.current) return
        const rect = modal.current.getBoundingClientRect()
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) close()
      }}>
      <header>
        <h1>Настройки</h1>
        <button onClick={actions.togglePlaying} aria-label={state.playing ? 'Пауза' : 'Играть'}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <path d={state.playing ? 'M3 2h3v12H3zM10 2h3v12h-3z' : 'M3 1L15 8L3 15Z'}/>
          </svg>
        </button>
        <span>{state.bpm} BPM</span>
        <button onClick={close} aria-label="Закрыть настройки" title="Закрыть (I или Esc)">
          <svg width="18" height="18" stroke="currentColor"><path d="M3 3L15 15M3 15L15 3"/></svg>
        </button>
      </header>
      <nav aria-label="Голос">
        {constellationTypes.map(type => (
          <button key={type.id} aria-pressed={type.id === id}
            onClick={() => actions.selectConstellation(type.id)}>
            <kbd>{type.key}</kbd>{type.name}
          </button>
        ))}
      </nav>
      <div className="settingsGrid">
        <section>
          <h2>Голос</h2>
          <div className="modes">
            <button aria-pressed={voice.muted} onClick={() => actions.toggleMute(id)}>Заглушить</button>
            <button aria-pressed={voice.solo} onClick={() => actions.toggleSolo(id)}>Соло</button>
          </div>
          {[['volume','Уровень голоса'],['cutoff','Частота среза'],['resonance','Резонанс'],
            ...(['lyra','cetus'].includes(id) ? [['glide','Глайд']] : [])
          ].map(([key,title]) => <Level key={key} title={title} value={voice[key]}
            change={v => actions.setSetting(id,key,v)} />)}
        </section>
        <section>
          <h2>{drums ? 'Ударные' : 'Форма волны'}</h2>
          {!drums && <>
            <div className="modes">
              {waves.map(({name,title},i) => <button key={name} title={title} aria-label={title}
                aria-pressed={voice.wave === name} onClick={() => actions.setSetting(id,'wave',name)}>
                <svg width="34" height="22" viewBox="0 0 46 24"><path d={shapes[i]} stroke="currentColor" strokeWidth="1.7" fill="none"/></svg>
              </button>)}
            </div>
            <h2>Огибающая</h2>
            <EnvelopeChart envelope={voice.envelope} handleChange={editEnvelope}/>
          </>}
          <div className="envelopeLevels">
            {(drums ? [['decay','Спад']] : [['attack','Атака'],['decay','Спад'],['sustain','Уровень'],['release','Затухание']])
              .map(([key,title]) => <Level key={key} title={title} value={voice.envelope[key]} change={v => editEnvelope(key,v)}/>)}
          </div>
          {drums && <p>Спад задаёт длительность звучания бочки и тома.</p>}
        </section>
        <section>
          <h2>Общий микс</h2>
          <Level title="Темп" tempo value={state.bpm} change={actions.setBpm}/>
          {[['volume','Громкость'],['swing','Свинг'],['rotation','Вращение фильтра'],
            ['light','Фильтр'],['shimmer','Хорус'],['echo','Эхо'],['space','Реверберация']].map(([key,title]) =>
            <Level key={key} title={title} value={state.master[key] ?? night.sky[key]}
              change={v => (key in state.master ? actions.setMaster : actions.setSky)(key,v)} />)}
        </section>
      </div>
      <footer>
        <select aria-label="Ночь" value={state.queuedNightIndex ?? state.nightIndex}
          onChange={e => actions.chooseNight(Number(e.target.value))}>
          {state.nights.map((scene,i) => <option value={i} key={scene.id}>{i+1} · {scene.title}</option>)}
        </select>
        {state.queuedNightIndex != null && <span>Со следующего такта</span>}
        <button onClick={() => actions.randomizeConstellation(id)}>Новый рисунок</button>
        <button onClick={() => actions.shuffleConstellation(id)}>Перемешать</button>
        <button onClick={() => actions.clearConstellation(id)}>Очистить партию</button>
      </footer>
    </dialog>
  )
}
