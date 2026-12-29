import OrbitKnob from '../OrbitKnob/OrbitKnob.jsx'
import * as actions from '../../javascript/actions.js'
import { useRef } from 'react'
import { Sphere } from '../RoundButton/RoundButton.jsx'
import { setMaster, setSky } from '../../javascript/actions.js'

// Мастер: общая громкость, свинг и вращение неба
export default function MasterDials({ master }) {
  return (
    <section className="MasterDials clearing">
      <h2 className="heading">Мастер</h2>
      <div className="dials">
        <OrbitKnob
          label="громкость"
          value={master.volume}
          handleChange={(value) => actions.setMaster('volume', value)}
        />
        <OrbitKnob
          label="свинг"
          value={master.swing}
          handleChange={(value) => actions.setMaster('swing', value)}
        />
        <OrbitKnob
          label="вращение"
          value={master.rotation}
          handleChange={(value) => actions.setMaster('rotation', value)}
        />
      </div>
    </section>
  )
}

// Drag relative to the starting value so grabbing a sphere never resets it.
export function Satellite({ name, label, x, y, value }) {
  const origin = useRef(null)
  const percent = Math.round(value * 100)
  function change(n) {
    const clamped = Math.max(0, Math.min(100, Math.round(n)))
    if (clamped !== percent)
      (name === 'volume' ? setMaster : setSky)(name, clamped / 100)
  }
  function start(e) {
    if (e.button !== 0 || !e.isPrimary) return
    e.currentTarget.setPointerCapture(e.pointerId)
    origin.current = { x: e.clientX, y: e.clientY, percent }
  }
  function adjust(e) {
    const p = origin.current
    if (!p || !e.isPrimary) return
    const dx = e.clientX - p.x,
      dy = p.y - e.clientY
    const travel = Math.abs(dx) >= Math.abs(dy) ? dx : dy
    change(p.percent + travel / (e.shiftKey ? 6 : 1.55))
  }
  function key(e) {
    const delta = e.shiftKey ? 10 : 1
    const target = {
      Home: 0,
      End: 100,
      ArrowRight: percent + delta,
      ArrowLeft: percent - delta,
      ArrowUp: percent + delta,
      ArrowDown: percent - delta,
      PageUp: percent + 10,
      PageDown: percent - 10
    }[e.key]
    if (target === undefined) return
    e.stopPropagation()
    e.preventDefault()
    change(target)
  }
  return (
    <div
      className={
        'satellite ' +
        (y < 450 ? 'upper' : 'lower') +
        (x < 720 ? ' westControl' : ' eastControl')
      }
      role="slider"
      aria-label={label}
      aria-valuetext={percent + '%'}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      tabIndex={0}
      style={{
        left: (x / 1440) * 100 + '%',
        top: (y / 900) * 100 + '%',
        '--turn': value * 270 - 135 + 'deg'
      }}
      onPointerDown={start}
      onPointerMove={adjust}
      onLostPointerCapture={() => (origin.current = null)}
      onKeyDown={key}
    >
      <Sphere />
      <span className="reading" aria-hidden="true">
        {label} {percent}%
      </span>
    </div>
  )
}
