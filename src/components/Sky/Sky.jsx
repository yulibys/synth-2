import { useEffect, useRef, useState } from 'react'
import SkyRenderer from '../../javascript/render/SkyRenderer.js'
import { snap, STAGE } from '../../javascript/sky/geometry.js'
import * as actions from '../../javascript/actions.js'
import { Link, Border, segment } from '../LineSign/LineSign.jsx'
import { Ribbons, Drift } from '../SkyOrbits/SkyOrbits.jsx'
import { Satellite } from '../MasterDials/MasterDials.jsx'
import { TempoDial } from '../OrbitKnob/OrbitKnob.jsx'

// Карта неба. Клик по пустому узлу ставит звезду, нить от звезды к звезде соединяет их,
// нить в пустоту ставит новую звезду и сразу связывает. Двойной клик убирает звезду
export default function Sky({ store, engine }) {
  const canvas = useRef(null)
  const renderer = useRef(null)

  useEffect(() => {
    renderer.current = new SkyRenderer(canvas.current, store, engine)
    renderer.current.start()
    return () => renderer.current.stop()
  }, [store, engine])

  function getPoint(event) {
    const rect = canvas.current.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * STAGE.width,
      y: ((event.clientY - rect.top) / rect.height) * STAGE.height
    }
  }

  function handlePointerDown(event) {
    const point = getPoint(event)
    const sky = renderer.current
    const hit = sky.findStar(point.x, point.y)
    const { selectedId } = store.getState()

    if (hit) {
      if (hit.id !== selectedId) actions.selectConstellation(hit.id)
      sky.drag = { id: hit.id, star: hit.star }
    } else {
      const node = snap(point.x, point.y)
      if (!node) return
      const star = actions.addStar(selectedId, node.step, node.ring)
      sky.drag = { id: selectedId, star }
    }

    canvas.current.setPointerCapture(event.pointerId)
  }

  function handlePointerMove(event) {
    renderer.current.pointer = getPoint(event)
  }

  function handlePointerUp(event) {
    const sky = renderer.current
    const drag = sky.drag
    sky.drag = null
    if (!drag) return

    const point = getPoint(event)
    const hit = sky.findStar(point.x, point.y)

    if (hit && hit.id === drag.id && hit.star.id !== drag.star.id) {
      actions.toggleLink(drag.id, drag.star.id, hit.star.id)
      return
    }

    const node = snap(point.x, point.y)
    if (
      !hit &&
      node &&
      (node.step !== drag.star.step || node.ring !== drag.star.ring)
    ) {
      actions.extendTo(drag.id, drag.star.id, node.step, node.ring)
    }
  }

  function handlePointerLeave() {
    if (!renderer.current.drag) renderer.current.pointer = null
  }

  function handleDoubleClick(event) {
    const point = getPoint(event)
    const hit = renderer.current.findStar(point.x, point.y)
    if (hit) actions.removeStar(hit.id, hit.star.id)
  }

  return (
    <canvas
      ref={canvas}
      className="Sky"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onDoubleClick={handleDoubleClick}
    />
  )
}

function NoteMaterial() {
  return (
    <defs>
      <radialGradient id="stone" cx=".49" cy=".45" fx=".38" fy=".32" r=".56">
        <stop stopColor="#343434" />
        <stop offset=".46" stopColor="#161616" />
        <stop offset=".73" stopColor="#535353" />
        <stop offset=".97" stopColor="#eee" />
      </radialGradient>
      <linearGradient id="stoneEdge" x1="0" y1="0" x2=".8" y2="1">
        <stop stopColor="#fff" />
        <stop offset=".27" stopColor="#aaa" />
        <stop offset=".58" stopColor="#555" />
        <stop offset="1" stopColor="#eee" />
      </linearGradient>
    </defs>
  )
}

const regions = {
  lyra: [443, 210, 'Lyra'],
  cetus: [237, 425, 'Cetus'],
  horologium: [355, 715, 'Horologium'],
  nebula: [1145, 245, 'Nebula'],
  pleiades: [1124, 670, 'Pleiades']
}
const series = (n) => Array.from({ length: n }, (_, i) => i)
const point = (x, y, step, ring) => [
  x + (step - 7.5) * 16,
  y + (4 - ring) * 21 + Math.sin(step * 0.31) * 18
]

function Coordinates() {
  return (
    <g fill="none" stroke="white" pointerEvents="none">
      <g className="coordinates" strokeWidth=".7" opacity=".105">
        {series(14).map((i) => {
          const x = (i - 6.5) * 126
          return (
            <path key={i} d={`M${720 + x * 0.81} -15 q${x * 0.38} 465 0 930`} />
          )
        })}
        {series(9)
          .filter((i) => i !== 4)
          .map((i) => {
            const y = (i - 4) * 104
            return (
              <path
                key={i}
                d={`M-5 ${450 + y * 1.25} q725 ${-y * 0.5} 1450 0`}
              />
            )
          })}
      </g>
    </g>
  )
}
function Light({ volume, space }) {
  const rays = [
    [false, 104, 302, volume],
    [false, -104, 805, space * 0.52],
    [false, -312, 427, 0.31],
    [false, 312, 951, 0.39],
    [true, -567, 622, 0.42],
    [true, 189, 740, 0.25]
  ]
  return (
    <g fill="none" pointerEvents="none" opacity="var(--light)">
      {rays.map(([v, k, center, power], i) => {
        const d = v
          ? `M${720 + k * 0.81} -15 q${k * 0.38} 465 0 930`
          : `M-5 ${450 + k * 1.25} q725 ${-k * 0.5} 1450 0`
        const r = i < 2 ? 285 : 178
        return (
          <g
            key={i}
            stroke={'url(#light' + i + ')'}
            opacity={0.24 + 0.74 * power}
          >
            <defs>
              <linearGradient
                id={'light' + i}
                gradientUnits="userSpaceOnUse"
                x1={v ? 0 : center - r}
                x2={v ? 0 : center + r}
                y1={v ? center - r : 0}
                y2={v ? center + r : 0}
              >
                {[0, 0.32, 0.5, 0.68, 1].map((x, j) => (
                  <stop
                    key={j}
                    offset={x}
                    stopColor={j === 2 ? 'white' : '#ababab'}
                    stopOpacity={[0, 0.31, 1, 0.31, 0][j]}
                  />
                ))}
                <Drift
                  vertical={v}
                  span={i < 2 ? 39 : 28}
                  time={24 + i}
                  phase={i * 2.7}
                />
              </linearGradient>
            </defs>
            <path d={d} strokeWidth=".58" vectorEffect="non-scaling-stroke" />
            <path
              d={d}
              strokeWidth="3"
              opacity=".32"
              style={{ filter: 'blur(5px)' }}
            />
          </g>
        )
      })}
    </g>
  )
}
const xy = (id, s) =>
  s.position || point(...regions[id].slice(0, 2), s.step, s.ring)
function Drawing({ night }) {
  const pending = useRef(null)
  useEffect(() => {
    function cancel(e) {
      if (e.key === 'Escape') pending.current = null
    }
    function release(e) {
      if (e.key === 'Shift' && pending.current?.chain) pending.current = null
    }
    window.addEventListener('keydown', cancel)
    window.addEventListener('keyup', release)
    return () => {
      window.removeEventListener('keydown', cancel)
      window.removeEventListener('keyup', release)
    }
  }, [])
  const [drag, set] = useState(null)
  const current = useRef(null)
  function locate(e, lock) {
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM().inverse()
    )
    let id = lock,
      best = Infinity,
      hit = null
    for (const [key, [a, b]] of Object.entries(regions)) {
      if (lock && key !== lock) continue
      const dist = Math.hypot(x - a, y - b)
      if (dist < best) {
        best = dist
        id = key
      }
      for (const star of night.constellations[key].stars) {
        const [u, v] = xy(key, star),
          gap = Math.hypot(x - u, y - v)
        if (gap < 15 && (!hit || gap < hit.gap))
          hit = { id: key, star, gap, position: [u, v] }
      }
    }
    if (hit) return hit
    const [a, b] = regions[id]
    return {
      id,
      position: [x, y],
      step: (((Math.round((x - a) / 25) + 8) % 16) + 16) % 16,
      ring: Math.max(1, Math.min(7, 4 - Math.round((y - b) / 47)))
    }
  }
  function commit(p, from) {
    const { id, position } = p
    let { step, ring } = p.star || p
    if (!p.star) {
      const used = night.constellations[id].stars
      let n = 0
      while (
        n++ < 16 &&
        (used.some((s) => s.step === step && s.ring === ring) ||
          (from?.step === step && from?.ring === ring))
      )
        step = (step + 1) % 16
    }
    return from
      ? actions.extendTo(id, from.id, step, ring, position)
      : actions.addStar(id, step, ring, position)
  }
  function reset() {
    current.current = null
    set(null)
  }
  return (
    <>
      {drag && (
        <path
          d={segment(drag.a.position, drag.b.position)}
          stroke="#aaa"
          strokeWidth=".55"
          vectorEffect="non-scaling-stroke"
          pointerEvents="none"
        />
      )}
      <rect
        width="1440"
        height="900"
        fill="transparent"
        cursor="crosshair"
        onPointerDown={(e) => {
          if (e.button !== 0 || !e.isPrimary) return
          const a = locate(e)
          current.current = a
          set({ a, b: a })
          e.currentTarget.setPointerCapture(e.pointerId)
          actions.selectConstellation(a.id)
        }}
        onPointerMove={(e) => {
          const a = current.current
          if (a && e.isPrimary) set({ a, b: locate(e, a.id) })
        }}
        onPointerUp={(e) => {
          const a = current.current
          if (!a || !e.isPrimary) return
          const b = locate(e, a.id)
          const prev = pending.current
          pending.current = null
          if (Math.hypot(...a.position.map((x, i) => x - b.position[i])) > 8) {
            const final = commit(b, commit(a))
            if (e.shiftKey)
              pending.current = { id: a.id, star: final, chain: true }
          } else if (
            prev &&
            night.constellations[prev.id].stars.some(
              (s) => s.id === prev.star.id
            )
          ) {
            const target = locate(e, prev.id)
            actions.selectConstellation(prev.id)
            const final = commit(target, prev.star)
            if (e.shiftKey && final.id !== prev.star.id)
              pending.current = { id: prev.id, star: final, chain: true }
          } else {
            pending.current = { id: a.id, star: commit(a) }
          }
          reset()
        }}
        onPointerCancel={reset}
        onLostPointerCapture={reset}
        onContextMenu={(e) => {
          pending.current = null
          e.preventDefault()
          const p = locate(e)
          if (p.star) actions.removeStar(p.id, p.star.id)
        }}
      />
    </>
  )
}
function Voice({ id, data, selected, settings }) {
  const positions = new Map(data.stars.map((s) => [s.id, xy(id, s)]))
  const pos = (key) => positions.get(key)
  return (
    <g
      className="voice"
      pointerEvents="none"
      opacity={settings.muted ? 0.25 : selected ? 1 : 0.86}
    >
      {data.links.map(([a, b]) => (
        <Link key={a + b} start={a} end={b} a={pos(a)} b={pos(b)} />
      ))}
      {data.stars.map((s) => (
        <circle
          key={s.id}
          data-note={s.id}
          cx={xy(id, s)[0]}
          cy={xy(id, s)[1]}
          r="2.75"
          fill="url(#stone)"
          stroke="url(#stoneEdge)"
          vectorEffect="non-scaling-stroke"
          strokeWidth=".65"
        />
      ))}
    </g>
  )
}
export function SkyMap({ state, night, engine, play }) {
  const map = useRef(null)
  const space = night.sky.space
  useEffect(() => {
    let frame,
      level = 0,
      previous = 0,
      lastRead = -1000,
      amplitude = 0
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    function draw() {
      const root = map.current
      if (!root) return
      const now = performance.now()
      const delta = Math.min(80, now - previous)
      previous = now
      if (now - lastRead >= 30) {
        amplitude = engine.outputMeter
          ? Math.min(
              1,
              Math.sqrt(Math.max(0, engine.outputMeter.getValue())) * 1.65
            )
          : 0
        lastRead = now
      }
      level +=
        (amplitude - level) *
        (1 - Math.exp(-delta / (amplitude > level ? 48 : 330)))
      let energy = 0
      root.querySelectorAll('[data-note]').forEach((node) => {
        const age =
          performance.now() -
          (engine.visual.pulses.get(node.dataset.note) ?? -2000)
        energy = Math.max(energy, 1 - age / 750)
        node.setAttribute(
          'r',
          2.75 + (reduced.matches ? 0 : 1.05 * Math.max(0, 1 - age / 550))
        )
      })
      const strength = reduced.matches
        ? 0
        : Math.min(1, level * (0.85 + energy * 0.55))
      root.querySelectorAll('.strand').forEach((node) => {
        const { start, end } = node.dataset
        const pulses = engine.visual.pulses
        const age =
          now - Math.max(pulses.get(start) ?? -2000, pulses.get(end) ?? -2000)
        const pulse =
          state.playing && strength > 0
            ? Math.max(0, 1 - age / 580) * Math.min(1, age / 70) * strength
            : 0
        if (pulse > 0 || node.style.getPropertyValue('--accent')) {
          if (pulse > 0)
            node.style.setProperty('--accent', (pulse * 0.46).toFixed(3))
          else node.style.removeProperty('--accent')
        }
      })
      root.style.setProperty('--light', (0.71 + strength * 0.29).toFixed(3))
      root.style.setProperty('--sound', strength.toFixed(3))
      frame = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [state.playing, engine])
  useEffect(() => {
    function exportKey(e) {
      if ((e.metaKey || e.ctrlKey) && e.code === 'KeyS') {
        e.preventDefault()
        if (!e.repeat) save()
      }
    }
    window.addEventListener('keydown', exportKey)
    return () => window.removeEventListener('keydown', exportKey)
  }, [state])
  function save() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              nights: state.nights,
              settings: state.settings,
              master: state.master,
              bpm: state.bpm
            },
            null,
            2
          )
        ],
        { type: 'application/json' }
      )
    )
    a.download = 'AstroSynth.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <div className="SkyMap" ref={map}>
      <div className="edge" aria-hidden="true" />

      <Border />
      <section aria-label="Звёздная карта">
        <svg viewBox="0 0 1440 900" preserveAspectRatio="none">
          <NoteMaterial />
          <Coordinates />
          <Ribbons />
          <Light space={space} volume={state.master.volume} />
          <Drawing key={night.id} night={night} />
          {Object.keys(regions).map((id) => (
            <Voice
              key={night.id + id}
              id={id}
              selected={id === state.selectedId}
              settings={state.settings[id]}
              data={night.constellations[id]}
            />
          ))}
        </svg>
        <TempoDial bpm={state.bpm} play={play} playing={state.playing} />
        <Satellite
          name="volume"
          label="Громкость"
          x={296}
          y={691}
          value={state.master.volume}
        />
        <Satellite
          name="space"
          label="Реверберация"
          x={1144}
          y={209}
          value={space}
        />
        <Satellite
          name="echo"
          label="Эхо"
          x={296}
          y={209}
          value={night.sky.echo}
        />
        <Satellite
          name="shimmer"
          label="Хорус"
          x={1144}
          y={691}
          value={night.sky.shimmer}
        />
      </section>
    </div>
  )
}
