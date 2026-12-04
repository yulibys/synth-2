import { useRef } from 'react'
import { useDrag, getSvgPoint } from '../../javascript/useDrag.js'
import { clamp } from '../../javascript/utilities.js'

const W = 286
const H = 96
const TOP = 12
const BOTTOM = 80
const SUSTAIN_END = 196

// Огибающая как маленькое созвездие: её точки тянутся мышью
function Point({ svg, x, y, size, handleMove }) {
  const drag = useDrag((event) => handleMove(getSvgPoint(svg.current, event)))

  return (
    <g className="point" {...drag}>
      <circle className="hit" cx={x} cy={y} r="13" />
      <circle className="halo" cx={x} cy={y} r={size + 3} />
      <circle className="star" cx={x} cy={y} r={size} />
    </g>
  )
}

export default function EnvelopeChart({ envelope, handleChange }) {
  const svg = useRef(null)
  const { attack, decay, sustain, release } = envelope

  const a = { x: 8 + attack * 70, y: TOP }
  const d = { x: a.x + 10 + decay * 70, y: BOTTOM - sustain * (BOTTOM - TOP) }
  const s = { x: SUSTAIN_END, y: d.y }
  const r = { x: SUSTAIN_END + 10 + release * 70, y: BOTTOM }
  const points = [{ x: 4, y: BOTTOM }, a, d, s, r]

  return (
    <svg ref={svg} className="EnvelopeChart" width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <line className="ground" x1="0" y1={BOTTOM} x2={W} y2={BOTTOM} />
      <polyline className="line" points={points.map((p) => `${p.x},${p.y}`).join(' ')} />
      <circle className="star" cx="4" cy={BOTTOM} r="2" />
      <Point svg={svg} x={a.x} y={a.y} size={4} handleMove={(p) => handleChange('attack', clamp((p.x - 8) / 70, 0, 1))} />
      <Point
        svg={svg}
        x={d.x}
        y={d.y}
        size={3.4}
        handleMove={(p) => {
          handleChange('decay', clamp((p.x - a.x - 10) / 70, 0, 1))
          handleChange('sustain', clamp((BOTTOM - p.y) / (BOTTOM - TOP), 0, 1))
        }}
      />
      <circle className="star" cx={s.x} cy={s.y} r="2.4" />
      <Point svg={svg} x={r.x} y={r.y} size={3} handleMove={(p) => handleChange('release', clamp((p.x - SUSTAIN_END - 10) / 70, 0, 1))} />
      {[
        ['A', (4 + a.x) / 2],
        ['D', (a.x + d.x) / 2],
        ['S', (d.x + s.x) / 2],
        ['R', (s.x + r.x) / 2]
      ].map(([letter, x]) => (
        <text key={letter} className="letter" x={x} y={BOTTOM + 15}>
          {letter}
        </text>
      ))}
    </svg>
  )
}
