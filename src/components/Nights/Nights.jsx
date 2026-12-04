import { useEffect, useRef } from 'react'
import classnames from 'classnames'
import * as actions from '../../javascript/actions.js'
import { modes } from '../../javascript/music/scales.js'

const C = 150
const R = 96

// Луна в нужной фазе: от серпа в первую ночь к полной луне в третью и снова к серпу
function Moon({ x, y, r, phase }) {
  const full = 0.25 + 0.75 * (1 - Math.abs(phase - 0.5) * 2)
  const shift = (phase <= 0.5 ? -1 : 1) * r * (0.35 + 1.75 * full)

  return (
    <g className="moon">
      <circle className="lit" cx={x} cy={y} r={r} />
      <circle className="shadow" cx={x + shift} cy={y} r={r * 0.94} />
      <circle className="edge" cx={x} cy={y} r={r} />
    </g>
  )
}

// Ночи: части композиции. Нарисованы как фазы луны вокруг солнца, идут по кругу
export default function Nights({ nights, nightIndex, queuedNightIndex, engine }) {
  const progress = useRef(null)

  // Прогресс текущей ночи рисуем каждый кадр, без перерисовки React
  useEffect(() => {
    let frame

    const loop = () => {
      const value = engine?.getNightProgress() || 0
      const from = -Math.PI / 2 + (nightIndex / nights.length) * Math.PI * 2
      const to = from + (value * Math.PI * 2) / nights.length
      const a = [C + Math.cos(from) * R, C + Math.sin(from) * R]
      const b = [C + Math.cos(to) * R, C + Math.sin(to) * R]
      if (progress.current) {
        progress.current.setAttribute('d', value > 0.001 ? `M ${a[0]} ${a[1]} A ${R} ${R} 0 0 1 ${b[0]} ${b[1]}` : '')
      }
      frame = requestAnimationFrame(loop)
    }

    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [engine, nightIndex, nights.length])

  const rays = Array.from({ length: 32 }, (_, i) => (i / 32) * Math.PI * 2)

  return (
    <section className="Nights clearing">
      <h2 className="heading">Ночи</h2>
      <p className="subheading">части композиции</p>
      <svg width="300" height="300" viewBox="0 0 300 300">
        <circle className="orbit" cx={C} cy={C} r={R} />
        <circle className="inner" cx={C} cy={C} r={R * 0.52} />
        <path ref={progress} className="progress" />
        <g className="sun">
          {rays.map((angle, i) => (
            <line
              key={i}
              x1={C + Math.cos(angle) * 12}
              y1={C + Math.sin(angle) * 12}
              x2={C + Math.cos(angle) * (i % 2 ? 17 : 22)}
              y2={C + Math.sin(angle) * (i % 2 ? 17 : 22)}
            />
          ))}
          <circle cx={C} cy={C} r="10" />
        </g>

        {nights.map((night, index) => {
          const angle = -Math.PI / 2 + (index / nights.length) * Math.PI * 2
          const x = C + Math.cos(angle) * R
          const y = C + Math.sin(angle) * R
          const current = index === nightIndex
          const queued = index === queuedNightIndex
          const phase = index / (nights.length - 1)

          return (
            <g
              key={night.id}
              className={classnames('night', { current, queued })}
              onClick={() => actions.chooseNight(index)}
            >
              {current && <line className="ray" x1={C} y1={C} x2={x} y2={y} />}
              <circle className="hit" cx={x} cy={y} r="22" />
              <circle className="halo" cx={x} cy={y} r={current ? 17 : 13} />
              <Moon x={x} y={y} r={current ? 11 : 8.5} phase={phase} />
              {(current || queued) && <circle className="ring" cx={x} cy={y} r="17" />}
              <text className="numeral" x={C + Math.cos(angle) * (R + 34)} y={C + Math.sin(angle) * (R + 34) + 5}>
                {night.numeral}
              </text>
              <text className="mode" x={C + Math.cos(angle) * (R + 36)} y={C + Math.sin(angle) * (R + 36) + (index === 0 ? -12 : 20)}>
                {modes[night.mode].title}
              </text>
            </g>
          )
        })}
      </svg>
    </section>
  )
}
