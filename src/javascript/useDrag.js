import { useRef } from 'react'

// Перетаскивание с захватом указателя: ручки, планеты на орбитах, точки огибающей.
// onDrag получает событие и смещение от начала жеста в экранных пикселях.
function useDrag(onDrag, onStart) {
  const origin = useRef(null)

  function handlePointerDown(event) {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    origin.current = { x: event.clientX, y: event.clientY }
    if (onStart) onStart(event)
    onDrag(event, { dx: 0, dy: 0 })
  }

  function handlePointerMove(event) {
    if (!origin.current) return
    onDrag(event, { dx: event.clientX - origin.current.x, dy: event.clientY - origin.current.y })
  }

  function handlePointerUp() {
    origin.current = null
  }

  return {
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerUp,
    onPointerCancel: handlePointerUp
  }
}

// Точка курсора в координатах svg с учётом масштаба сцены
function getSvgPoint(svg, event) {
  const point = svg.createSVGPoint()
  point.x = event.clientX
  point.y = event.clientY
  return point.matrixTransform(svg.getScreenCTM().inverse())
}

export { useDrag, getSvgPoint }
