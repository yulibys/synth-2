// Общие помощники: геометрия, изинги, случайности

function getRectWithoutBorder(element) {
  const rect = element.getBoundingClientRect()

  // clientTop и clientLeft равны толщине верхней и левой рамок в пикселях
  const top = rect.top + element.clientTop
  const left = rect.left + element.clientLeft

  // clientWidth и clientHeight равны ширине и высоте внутри рамок (включая padding)
  const width = element.clientWidth
  const height = element.clientHeight

  return {
    top,
    left,
    width,
    height,
    right: left + width,
    bottom: top + height
  }
}

// Изинги для плавных переходов и автоматизации.
// Ключи совпадают с вариантами перехода в интерфейсе.
const easings = {
  linear: (t) => t,
  soft: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  slow: (t) => t * t * t,
  drop: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  wave: (t) => (1 - Math.cos(Math.PI * 2 * t)) / 2
}

function ease(name, t) {
  const easing = easings[name] || easings.linear
  return easing(clamp(t, 0, 1))
}

// Кривая значений для setValueCurveAtTime.
// log: true интерполирует в логарифмах, это нужно для частот.
function makeCurve(from, to, easingName, steps = 64, log = false) {
  const values = new Float32Array(steps)

  for (let i = 0; i < steps; i++) {
    const k = ease(easingName, i / (steps - 1))

    if (log) {
      const a = Math.log(Math.max(from, 1))
      const b = Math.log(Math.max(to, 1))
      values[i] = Math.exp(a + (b - a) * k)
    } else {
      values[i] = from + (to - from) * k
    }
  }

  return values
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function lerp(a, b, k) {
  return a + (b - a) * k
}

function random(min, max) {
  return min + Math.random() * (max - min)
}

function randomItem(array) {
  return array[Math.floor(Math.random() * array.length)]
}

// Выбор ключа по весам: { pearl: 0.5, veil: 0.3 }
function randomWeighted(weights) {
  const entries = Object.entries(weights)
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0)
  let point = Math.random() * total

  for (const [key, weight] of entries) {
    point -= weight
    if (point <= 0) return key
  }

  return entries[entries.length - 1][0]
}

function shuffle(array) {
  const result = array.slice()

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }

  return result
}

let idCounter = 0

function createId(prefix = 'stone') {
  idCounter += 1
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`
}

export {
  getRectWithoutBorder,
  easings,
  ease,
  makeCurve,
  clamp,
  lerp,
  random,
  randomItem,
  randomWeighted,
  shuffle,
  createId
}
