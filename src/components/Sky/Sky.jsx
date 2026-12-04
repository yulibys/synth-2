import { useEffect, useRef } from 'react'
import SkyRenderer from '../../javascript/render/SkyRenderer.js'
import { snap, STAGE } from '../../javascript/sky/geometry.js'
import * as actions from '../../javascript/actions.js'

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
    if (!hit && node && (node.step !== drag.star.step || node.ring !== drag.star.ring)) {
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
