import { useRef } from 'react'
import { useDrag } from '../../javascript/useDrag.js'
import { clamp } from '../../javascript/utilities.js'
import { Sphere } from '../RoundButton/RoundButton.jsx'
import { setBpm } from '../../javascript/actions.js'

const START = Math.PI * 0.75
const END = Math.PI * 2.25

function polar(r, angle) {
  return [Math.cos(angle) * r, Math.sin(angle) * r]
}

// Ручка-орбита: планета на круговой орбите показывает значение.
// Тянем вверх и вниз или крутим колесом
export default function OrbitKnob({ value, label, size = 60, handleChange }) {
  const startValue = useRef(value)
  const r = size / 2 - 6
  const angle = START + (END - START) * value
  const [px, py] = polar(r, angle)
  const [sx, sy] = polar(r, START)
  const large = angle - START > Math.PI ? 1 : 0

  const drag = useDrag(
    (event, { dy }) => handleChange(clamp(startValue.current - dy / 160, 0, 1)),
    () => {
      startValue.current = value
    }
  )

  function handleWheel(event) {
    handleChange(clamp(value - event.deltaY / 1200, 0, 1))
  }

  return (
    <div className="OrbitKnob">
      <svg
        className="dial"
        width={size}
        height={size}
        viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`}
        onWheel={handleWheel}
        {...drag}
      >
        <circle className="orbit" r={r} />
        <circle className="inner" r={r * 0.5} />
        {value > 0.001 && (
          <path
            className="trail"
            d={`M ${sx} ${sy} A ${r} ${r} 0 ${large} 1 ${px} ${py}`}
          />
        )}
        <line className="ray" x1="0" y1="0" x2={px} y2={py} />
        <circle className="sun" r="2.4" />
        <circle className="halo" cx={px} cy={py} r="7" />
        <circle className="planet" cx={px} cy={py} r="4.4" />
      </svg>
      <div className="label">{label}</div>
      <div className="value">{Math.round(value * 100)}</div>
    </div>
  )
}

export function turn(previous, next) {
  return Math.atan2(Math.sin(next - previous), Math.cos(next - previous))
}

function angle(e) {
  const box = e.currentTarget.getBoundingClientRect()
  return Math.atan2(
    e.clientY - box.top - box.height / 2,
    e.clientX - box.left - box.width / 2
  )
}

export function TempoDial({ bpm, play, playing }) {
  const drag = useRef(null)
  function start(e) {
    if (!e.isPrimary || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { angle: angle(e), value: bpm }
  }
  function move(e) {
    const d = drag.current
    if (!d || !e.isPrimary) return
    const a = angle(e)
    d.value = Math.max(
      50,
      Math.min(160, d.value + (turn(d.angle, a) * 66) / Math.PI)
    )
    d.angle = a
    setBpm(d.value)
  }
  return (
    <h1
      onWheel={(e) => {
        const el = e.currentTarget
        el.classList.add('adjusting')
        clearTimeout(el.timer)
        el.timer = setTimeout(() => el.classList.remove('adjusting'), 650)
        setBpm(bpm - Math.sign(e.deltaY) * 2)
      }}
      style={{ '--tempo': ((bpm - 50) * 270) / 110 - 83 + 'deg' }}
    >
      <Sphere core />
      <div
        className="rim"
        role="slider"
        aria-label="Темп"
        aria-valuenow={bpm}
        aria-valuemin={50}
        aria-valuemax={160}
        tabIndex={0}
        onPointerDown={start}
        onPointerMove={move}
        onLostPointerCapture={() => (drag.current = null)}
        onKeyDown={(e) => {
          if (e.key.startsWith('Arrow')) {
            e.stopPropagation()
            e.preventDefault()
            setBpm(bpm + (['ArrowRight', 'ArrowUp'].includes(e.key) ? 1 : -1))
          }
        }}
      />
      <button onClick={play} aria-label={playing ? 'Пауза' : 'Играть'}>
        <b>AstroSynth</b>
        <output>{bpm} BPM</output>
      </button>
    </h1>
  )
}
