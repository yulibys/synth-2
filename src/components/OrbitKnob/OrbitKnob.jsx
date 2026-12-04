import { useRef } from 'react'
import { useDrag } from '../../javascript/useDrag.js'
import { clamp } from '../../javascript/utilities.js'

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
          <path className="trail" d={`M ${sx} ${sy} A ${r} ${r} 0 ${large} 1 ${px} ${py}`} />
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
