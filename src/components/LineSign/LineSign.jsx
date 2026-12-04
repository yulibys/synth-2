// Знак созвездия: две звезды и линия, как в легенде старого атласа
export default function LineSign({ line, width = 40 }) {
  const y = 7
  const dash = line === 'dash' ? '6 4' : line === 'dot' ? '1 4' : undefined

  return (
    <svg className="LineSign" width={width} height="14" viewBox={`0 0 ${width} 14`}>
      {line === 'double' ? (
        <>
          <line className="stroke" x1="4" y1={y - 2.2} x2={width - 4} y2={y - 2.2} />
          <line className="stroke" x1="4" y1={y + 2.2} x2={width - 4} y2={y + 2.2} />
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
