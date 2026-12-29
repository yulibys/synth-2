import classnames from 'classnames'
import { useId } from 'react'

// Маленькая круглая кнопка, как обведённая буква на чертеже
export default function RoundButton({ text, title, isActive, handleClick }) {
  const classes = classnames('RoundButton', { active: isActive })

  return (
    <button className={classes} title={title} onClick={handleClick}>
      {text}
    </button>
  )
}

const moving =
  typeof window === 'undefined' ||
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches
const paths = [
  'M-60 28 C44 152 134 -38 260 65 L260 280 H-60Z',
  'M-60 92 C52 -53 132 147 260 11 L260 280 H-60Z',
  'M-60 6 C17 91 172 108 260 10 L260 280 H-60Z'
]
const timing = {
  repeatCount: 'indefinite',
  calcMode: 'spline',
  keySplines: '.42 0 .58 1;.42 0 .58 1;.42 0 .58 1'
}
function Core({ id }) {
  return [0, 1, 2].map((i) => {
    const name = id + i,
      duration = [6.4, 8.1, 5.7][i] + 's'
    const frames = [0, 1, 2, 0].map((k) => paths[(i + k) % 3]).join(';')
    return (
      <g key={i} transform={'rotate(' + [12, 188, 292][i] + ' 100 100)'}>
        <defs>
          <linearGradient
            id={name}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="8"
            x2="0"
            y2="135"
          >
            <stop stopColor="white" stopOpacity=".08" />
            <stop offset=".27" stopColor="white" stopOpacity=".64" />
            <stop offset=".49" stopColor="white" stopOpacity=".23" />
            <stop offset=".82" stopColor="white" stopOpacity=".035" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
            {moving && (
              <animateTransform
                attributeName="gradientTransform"
                type="rotate"
                values="-32 100 60;19 100 60;40 100 60;-32 100 60"
                dur={duration}
                {...timing}
              />
            )}
          </linearGradient>
        </defs>
        <path
          d={paths[i]}
          fill={'url(#' + name + ')'}
          opacity={i === 2 ? 0.35 : 0.63}
        >
          {moving && (
            <animate
              attributeName="d"
              values={frames}
              dur={duration}
              {...timing}
            />
          )}
        </path>
      </g>
    )
  })
}
export function Sphere({ core = false }) {
  const id = 'fold' + useId().replace(/[^a-z0-9]/gi, '')
  return (
    <span className="membrane" aria-hidden="true">
      <svg viewBox="0 0 200 200" preserveAspectRatio="none">
        {core ? (
          <Core id={id} />
        ) : (
          <>
            <defs>
              <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="white" stopOpacity=".52" />
                <stop offset=".18" stopColor="white" stopOpacity=".12" />
                <stop offset=".66" stopColor="white" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              className="crest"
              d="M-12 49 C52 109 124 -31 217 61 V162 H-12Z"
              fill={`url(#${id})`}
            />
            <path
              className="trough"
              d="M-12 40 C60 119 133 -26 210 49 V138 H-12Z"
              fill={`url(#${id})`}
            />
          </>
        )}
      </svg>
    </span>
  )
}
