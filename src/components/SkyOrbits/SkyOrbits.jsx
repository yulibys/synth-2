import { useRef } from 'react'
import { useDrag, getSvgPoint } from '../../javascript/useDrag.js'
import { clamp } from '../../javascript/utilities.js'
import * as actions from '../../javascript/actions.js'

const SUN = { x: 18, y: 120 }
const FROM = -0.52
const TO = 0.52

const orbits = [
  { key: 'space', label: 'простор', radius: 84 },
  { key: 'echo', label: 'эхо', radius: 130 },
  { key: 'light', label: 'свет', radius: 176 },
  { key: 'shimmer', label: 'мерцание', radius: 222 }
]

function arc(radius, from, to) {
  const a = [SUN.x + Math.cos(from) * radius, SUN.y + Math.sin(from) * radius]
  const b = [SUN.x + Math.cos(to) * radius, SUN.y + Math.sin(to) * radius]
  return `M ${a[0]} ${a[1]} A ${radius} ${radius} 0 0 1 ${b[0]} ${b[1]}`
}

// Одна орбита: планету тянут по дуге
function Orbit({ svg, orbit, value }) {
  const angle = FROM + (TO - FROM) * value
  const x = SUN.x + Math.cos(angle) * orbit.radius
  const y = SUN.y + Math.sin(angle) * orbit.radius

  const drag = useDrag((event) => {
    const point = getSvgPoint(svg.current, event)
    const a = Math.atan2(point.y - SUN.y, point.x - SUN.x)
    actions.setSky(orbit.key, clamp((a - FROM) / (TO - FROM), 0, 1))
  })

  return (
    <g className="orbit">
      <path className="track" d={arc(orbit.radius, FROM - 0.08, TO + 0.08)} />
      <path className="trail" d={arc(orbit.radius, FROM, angle)} />
      <g className="planet" {...drag}>
        <circle className="hit" cx={x} cy={y} r="14" />
        <circle className="halo" cx={x} cy={y} r="8" />
        <circle className="body" cx={x} cy={y} r="5" />
      </g>
      <text className="label" x={x + 13} y={y - 3}>
        {orbit.label}
      </text>
      <text className="value" x={x + 13} y={y + 13}>
        {Math.round(value * 100)}
      </text>
    </g>
  )
}

// Небо ночи как схема солнечной системы: у каждого эффекта своя орбита
export default function SkyOrbits({ sky }) {
  const svg = useRef(null)
  const rays = Array.from({ length: 36 }, (_, i) => (i / 36) * Math.PI * 2)

  return (
    <section className="SkyOrbits clearing">
      <h2 className="heading">Небо</h2>
      <p className="subheading">эффекты ночи</p>
      <svg ref={svg} width="300" height="240" viewBox="0 0 300 240">
        {orbits.map((orbit) => (
          <Orbit key={orbit.key} svg={svg} orbit={orbit} value={sky[orbit.key]} />
        ))}
        <g className="sun">
          {rays.map((angle, i) => (
            <line
              key={i}
              x1={SUN.x + Math.cos(angle) * 18}
              y1={SUN.y + Math.sin(angle) * 18}
              x2={SUN.x + Math.cos(angle) * (i % 2 ? 24 : 30)}
              y2={SUN.y + Math.sin(angle) * (i % 2 ? 24 : 30)}
            />
          ))}
          <circle cx={SUN.x} cy={SUN.y} r="15" />
        </g>
      </svg>
    </section>
  )
}
