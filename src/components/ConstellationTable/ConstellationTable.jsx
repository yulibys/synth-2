import classnames from 'classnames'
import { useRef } from 'react'
import LineSign from '../LineSign/LineSign.jsx'
import RoundButton from '../RoundButton/RoundButton.jsx'
import { constellationTypes } from '../../javascript/music/sky.js'
import { useDrag } from '../../javascript/useDrag.js'
import { clamp } from '../../javascript/utilities.js'
import * as actions from '../../javascript/actions.js'

// Громкость в таблице: число, которое тянется вверх и вниз
function VolumeCell({ id, value }) {
  const startValue = useRef(value)
  const drag = useDrag(
    (event, { dy }) => actions.setSetting(id, 'volume', clamp(startValue.current - dy / 160, 0, 1)),
    () => {
      startValue.current = value
    }
  )

  return (
    <span className="volume" onClick={(event) => event.stopPropagation()} {...drag}>
      {Math.round(value * 100)}
    </span>
  )
}

// Таблица созвездий, как таблица расстояний планет на старой карте
export default function ConstellationTable({ selectedId, settings, night }) {
  return (
    <section className="ConstellationTable clearing">
      <h2 className="heading">Созвездия</h2>
      <p className="subheading">и их голоса</p>

      <div className="rule" />
      <div className="row head">
        <span>знак</span>
        <span>имя</span>
        <span className="number">гр.</span>
        <span className="number">звёзд</span>
        <span className="buttons">m  s</span>
      </div>

      {constellationTypes.map((type) => {
        const item = settings[type.id]
        const stars = night.constellations[type.id].stars.length
        const classes = classnames('row', {
          active: type.id === selectedId,
          muted: item.muted
        })

        return (
          <div key={type.id} className={classes} onClick={() => actions.selectConstellation(type.id)}>
            <LineSign line={type.line} />
            <span className="name">
              {type.name}
              <small>{type.role}</small>
            </span>
            <VolumeCell id={type.id} value={item.volume} />
            <span className="number">{stars}</span>
            <span className="buttons" onClick={(event) => event.stopPropagation()}>
              <RoundButton text="m" title="заглушить" isActive={item.muted} handleClick={() => actions.toggleMute(type.id)} />
              <RoundButton text="s" title="соло" isActive={item.solo} handleClick={() => actions.toggleSolo(type.id)} />
            </span>
          </div>
        )
      })}
      <div className="rule" />
    </section>
  )
}
