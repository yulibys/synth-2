// Геометрия звёздной карты.
// Сетка как на старых картах неба: полюс высоко над экраном,
// меридианы веером расходятся вниз, параллели идут дугами.
// Меридиан это шаг ритма, параллель это нота.

const STAGE = { width: 1440, height: 900 }
const STEPS = 16
const RINGS = 7

const POLE = { x: 720, y: -1500 }
const RING_NEAR = 2200
const RING_FAR = 1700
const RING_GAP = (RING_NEAR - RING_FAR) / (RINGS - 1)
const SPAN = 0.33
const STEP_ANGLE = SPAN / (STEPS - 1)

function getRingRadius(ring) {
  return RING_NEAR - (ring - 1) * RING_GAP
}

function getStepAngle(step) {
  return Math.PI / 2 + SPAN / 2 - step * STEP_ANGLE
}

function project(step, ring) {
  const angle = getStepAngle(step)
  const radius = getRingRadius(ring)

  return {
    x: POLE.x + Math.cos(angle) * radius,
    y: POLE.y + Math.sin(angle) * radius
  }
}

function unproject(x, y) {
  const angle = Math.atan2(y - POLE.y, x - POLE.x)
  const radius = Math.hypot(x - POLE.x, y - POLE.y)

  return {
    step: (Math.PI / 2 + SPAN / 2 - angle) / STEP_ANGLE,
    ring: 1 + (RING_NEAR - radius) / RING_GAP
  }
}

// Ближайший узел сетки, если точка внутри карты
function snap(x, y) {
  const { step, ring } = unproject(x, y)
  const s = Math.round(step)
  const r = Math.round(ring)

  if (s < 0 || s >= STEPS || r < 1 || r > RINGS) return null
  if (Math.abs(step - s) > 0.5 || Math.abs(ring - r) > 0.5) return null

  return { step: s, ring: r }
}

export {
  STAGE,
  STEPS,
  RINGS,
  POLE,
  SPAN,
  STEP_ANGLE,
  getRingRadius,
  getStepAngle,
  project,
  unproject,
  snap
}
