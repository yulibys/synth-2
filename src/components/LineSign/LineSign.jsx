import { useId } from 'react'

// Знак созвездия: две звезды и линия, как в легенде старого атласа
export default function LineSign({ line, width = 40 }) {
  const y = 7
  const dash = line === 'dash' ? '6 4' : line === 'dot' ? '1 4' : undefined

  return (
    <svg
      className="LineSign"
      width={width}
      height="14"
      viewBox={`0 0 ${width} 14`}
    >
      {line === 'double' ? (
        <>
          <line
            className="stroke"
            x1="4"
            y1={y - 2.2}
            x2={width - 4}
            y2={y - 2.2}
          />
          <line
            className="stroke"
            x1="4"
            y1={y + 2.2}
            x2={width - 4}
            y2={y + 2.2}
          />
        </>
      ) : (
        <line
          className={line === 'thin' ? 'stroke thin' : 'stroke'}
          x1="4"
          y1={y}
          x2={width - 4}
          y2={y}
          strokeDasharray={dash}
        />
      )}
      <circle className="star" cx="4" cy={y} r="2.6" />
      <circle className="star" cx={width - 4} cy={y} r="2.6" />
    </svg>
  )
}

export const segment = (a, b) => 'M' + a + ' L' + b
export function Link({ a, b, start, end }) {
  const id = 'strand' + useId().replace(/[^a-z0-9]/gi, '')
  if (a[0] === b[0] && a[1] === b[1]) return null
  return (
    <g className="strand" data-start={start} data-end={end} fill="none">
      <defs>
        <linearGradient
          id={id}
          gradientUnits="userSpaceOnUse"
          x1={a[0]}
          y1={a[1]}
          x2={b[0]}
          y2={b[1]}
        >
          {[0.93, 0.62, 0.78, 0.58, 0.96].map((alpha, i) => (
            <stop
              key={i}
              offset={i / 4}
              stopColor="white"
              stopOpacity={alpha}
            />
          ))}
        </linearGradient>
      </defs>
      <path
        className="thread"
        d={segment(a, b)}
        vectorEffect="non-scaling-stroke"
        stroke={`url(#${id})`}
        strokeWidth=".55"
      />
    </g>
  )
}

const folds = [
  'M-300 -8 C-50 150 85 -57 300 30 S590 24 790 9 S1000 116 1300 -6',
  'M-300 47 C-75 -48 104 86 260 40 S460 -36 670 48 S1020 -25 1300 40',
  'M-300 10 C-150 96 24 -14 160 10 S338 99 515 39 S709 -18 880 31 S1112 53 1300 5',
  'M-300 30 C-134 -32 100 8 230 51 S505 -40 688 21 S1007 76 1300 -8'
]
// Tapered bands crossing the broad folds. Their shadows fall only inside the frame.
const bands = [
  'M-300 9 C-16 106 75 -36 278 22 S502 85 693 20 S973 -17 1300 41 C970 7 865 -2 693 31 S435 101 278 24 S-60 133 -300 9Z',
  'M-300 30 C-64 -34 55 95 226 37 S488 2 658 29 S947 85 1300 7 C920 112 784 45 658 32 S366 12 226 50 S-60 -29 -300 30Z'
]
function Pleat({ side, n, index }) {
  const ref = 'pleat' + side + index
  const curve = bands[index]
  return (
    <g
      className="pleat"
      style={{
        animationDuration: 18 + index * 9 + 's',
        animationDelay: -(n * 5 + index * 8) + 's',
        animationDirection: index ? 'alternate-reverse' : 'alternate'
      }}
    >
      <defs>
        <linearGradient id={ref} x1="0" x2="1" y1="0" y2=".04">
          {[0, 0.17, 0.27, 0.39, 0.5, 0.6, 0.72, 0.84, 1].map((x, i) => (
            <stop
              key={x}
              offset={x}
              stopColor="white"
              stopOpacity={[0, 0.05, 0.54, 0.08, 0, 0.29, 0.03, 0.5, 0][i]}
            />
          ))}
        </linearGradient>
      </defs>
      <path d={curve} transform="translate(0 5)" fill="black" opacity=".46" />
      <path d={curve} fill={'url(#' + ref + ')'} opacity=".65" />
      {[0, 3.8, 7.6].map((y, i) => (
        <path
          key={y}
          transform={'translate(0 ' + y + ')'}
          d={curve}
          stroke={'url(#' + ref + ')'}
          strokeWidth=".65"
          vectorEffect="non-scaling-stroke"
          fill="none"
          opacity={0.95 - i * 0.29}
        />
      ))}
    </g>
  )
}
export function Border() {
  return (
    <div className="perimeter" aria-hidden="true">
      {['north', 'east', 'south', 'west'].map((side, n) => (
        <div key={side} className={'silken ' + side}>
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 1000 100"
            preserveAspectRatio="none"
          >
            {folds.map((curve, i) => {
              const id = 'layer' + side + i
              return (
                <g
                  key={i}
                  style={{
                    animationDuration: 13 + i * 3 + 's',
                    animationDelay: -(n * 4 + i * 2) + 's',
                    animationDirection:
                      i % 2 ? 'alternate-reverse' : 'alternate'
                  }}
                >
                  <defs>
                    <linearGradient
                      id={id}
                      gradientUnits="userSpaceOnUse"
                      x1={i % 2 ? 850 : 70}
                      x2={i % 2 ? 130 : 930}
                      y1="0"
                      y2="0"
                    >
                      {[0, 0.17, 0.34, 0.49, 0.64, 0.78, 1].map((x, j) => (
                        <stop
                          key={j}
                          offset={x}
                          stopColor="white"
                          stopOpacity={
                            [0.02, 0.37, 0.09, 0.04, 0.48, 0.11, 0.02][
                              (j + i) % 7
                            ]
                          }
                        />
                      ))}
                    </linearGradient>
                  </defs>
                  <path
                    d={curve + ' L1300 -90 H-300 Z'}
                    fill={'url(#' + id + ')'}
                    opacity=".60"
                  />
                  <path
                    d={curve}
                    stroke={'url(#' + id + ')'}
                    strokeWidth=".65"
                    vectorEffect="non-scaling-stroke"
                    fill="none"
                  />
                </g>
              )
            })}
            <Pleat side={side} n={n} index={0} />
            <Pleat side={side} n={n} index={1} />
          </svg>
        </div>
      ))}
    </div>
  )
}
