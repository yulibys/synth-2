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
          <Orbit
            key={orbit.key}
            svg={svg}
            orbit={orbit}
            value={sky[orbit.key]}
          />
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

const motion =
  typeof window === 'undefined' ||
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches
export function Drift({ vertical = false, span = 125, time = 9, phase = 0 }) {
  const delta = vertical ? '0 ' + span : span + ' 0'
  return motion ? (
    <animateTransform
      attributeName="gradientTransform"
      type="translate"
      values={
        (vertical ? '0 -' + span : '-' + delta) +
        ';' +
        delta +
        ';' +
        (vertical ? '0 -' + span : '-' + delta)
      }
      dur={time + 's'}
      begin={-phase + 's'}
      repeatCount="indefinite"
      calcMode="spline"
      keySplines=".42 0 .58 1;.42 0 .58 1"
    />
  ) : null
}
// Two continuous diagonals. Every filament passes through both controls.
export function filament(i, t) {
  const a = i * (4.4 + t * 2.35)
  return `M0 900 C90 ${844 + a} 155 ${740 - a} 296 691 C437 ${642 + a} 563 ${510 - a} 720 450 C877 ${390 + a} 1003 ${258 - a} 1144 209 C1285 ${160 + a} 1350 ${56 - a} 1440 0`
}
function Ribbon({ mirror = false }) {
  const silk = mirror ? 'silkReflected' : 'silk'
  const travel = mirror ? 'travelReflected' : 'travel'
  return (
    <g
      className="diagonal"
      transform={mirror ? 'translate(0 900) scale(1 -1)' : undefined}
      opacity={mirror ? 0.77 : 0.93}
    >
      <defs>
        <linearGradient
          id={silk}
          gradientUnits="userSpaceOnUse"
          x1="-60"
          x2="1500"
        >
          {['#222', '#eee', '#666', '#fff', '#666', '#eee', '#171717'].map(
            (c, i) => (
              <stop key={i} offset={i / 6} stopColor={c} />
            )
          )}
          <Drift span={165} time={mirror ? 13 : 10} phase={mirror ? 5 : 0} />
        </linearGradient>
        <linearGradient
          id={travel}
          gradientUnits="userSpaceOnUse"
          x1="-720"
          x2="720"
          spreadMethod="repeat"
        >
          {[0, 0.24, 0.43, 0.5, 0.57, 0.76, 1].map((x, i) => (
            <stop
              key={i}
              offset={x}
              stopColor={i === 3 ? 'white' : '#ccc'}
              stopOpacity={[0, 0.05, 0.57, 1, 0.57, 0.05, 0][i]}
            />
          ))}
          {motion && (
            <animateTransform
              attributeName="gradientTransform"
              type="translate"
              from="0 0"
              to="1440 0"
              dur={mirror ? '8s' : '7s'}
              repeatCount="indefinite"
            />
          )}
        </linearGradient>
      </defs>
      {[-3, -2, -1, 0, 1, 2, 3].map((i) => (
        <path
          pathLength="1"
          key={i}
          d={filament(i, 0)}
          stroke={`url(#${silk})`}
          vectorEffect="non-scaling-stroke"
          strokeWidth={i ? 0.48 : 0.62}
          opacity={i ? 0.34 : 0.53}
        >
          {motion && i !== 0 && (
            <animate
              attributeName="d"
              values={[0, 1, 0, -1, 0].map((t) => filament(i, t)).join(';')}
              dur={mirror ? '10s' : '8s'}
              begin={(mirror ? -3 : 0) - 0.22 * Math.abs(i) + 's'}
              repeatCount="indefinite"
              calcMode="spline"
              keySplines=".37 .55 .63 1;.37 0 .63 .45;.37 .55 .63 1;.37 0 .63 .45"
            />
          )}
        </path>
      ))}
      <path
        pathLength="1"
        d={filament(0, 0)}
        stroke={`url(#${travel})`}
        vectorEffect="non-scaling-stroke"
        strokeWidth=".62"
        opacity=".84"
      />
    </g>
  )
}
export function Ribbons() {
  return (
    <g fill="none" pointerEvents="none" className="beams">
      <Ribbon />
      <Ribbon mirror />
    </g>
  )
}
