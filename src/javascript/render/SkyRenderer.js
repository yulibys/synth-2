import {
  STAGE,
  STEPS,
  RINGS,
  POLE,
  getRingRadius,
  getStepAngle,
  project,
  snap
} from '../sky/geometry.js'
import { getMidi, getNoteName } from '../music/scales.js'
import { constellationTypes } from '../music/sky.js'

// Звёздная карта на канвасе.
// Статичный слой (фон, сетка, Млечный Путь, рамка) рисуется один раз,
// а звёзды, мерцание, фоновые созвездия, луч и связи рисуются каждый кадр.

const INK = '236,239,250'
const NIGHT = '#040509'
const DPR = 2
const PULSE_TIME = 700

const ink = (alpha) => `rgba(${INK},${alpha})`

function seeded(seed) {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return value / 2147483647
  }
}

function createGlow(size) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d')
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, ink(0.9))
  gradient.addColorStop(0.25, ink(0.35))
  gradient.addColorStop(1, ink(0))
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)
  return canvas
}

export default class SkyRenderer {
  constructor(canvas, store, engine) {
    this.canvas = canvas
    this.store = store
    this.engine = engine
    this.context = canvas.getContext('2d')
    this.pointer = null
    this.drag = null
    this.time = 0
    this.ambient = []
    this.nextAmbient = 0
    this.glow = createGlow(128)

    canvas.width = STAGE.width * DPR
    canvas.height = STAGE.height * DPR

    this.createFieldStars()
    this.staticLayer = this.drawStatic()
  }

  start() {
    let last = performance.now()

    const loop = (now) => {
      const delta = Math.min(0.05, (now - last) / 1000)
      last = now
      this.time += delta
      this.update(delta, now)
      this.draw(now)
      this.frame = requestAnimationFrame(loop)
    }

    this.frame = requestAnimationFrame(loop)
  }

  stop() {
    cancelAnimationFrame(this.frame)
  }

  // Фоновые звёзды живут в координатах полюса, поэтому небо может вращаться
  createFieldStars() {
    const random = seeded(17)
    this.field = Array.from({ length: 720 }, () => {
      const size = random()
      return {
        radius: 1350 + random() * 1450,
        angle: 1.05 + random() * 1.05,
        size: size > 0.97 ? 2.2 : size > 0.85 ? 1.4 : size > 0.5 ? 0.9 : 0.6,
        alpha: 0.25 + size * 0.6,
        phase: random() * Math.PI * 2,
        speed: 0.6 + random() * 2.4
      }
    })
  }

  getFieldPosition(star) {
    return {
      x: POLE.x + Math.cos(star.angle) * star.radius,
      y: POLE.y + Math.sin(star.angle) * star.radius
    }
  }

  isVisible({ x, y }) {
    return x > 24 && x < STAGE.width - 24 && y > 24 && y < STAGE.height - 24
  }

  update(delta, now) {
    const { rotation } = this.store.getState().master
    const speed = 0.0015 + rotation * 0.009

    this.field.forEach((star) => {
      star.angle -= speed * delta
      if (star.angle < 1.05) star.angle += 1.05
    })

    // Фоновые созвездия сами собираются и гаснут, как в живом атласе
    if (now > this.nextAmbient && this.ambient.length < 7) {
      this.spawnAmbient(now)
      this.nextAmbient = now + 700 + Math.random() * 900
    }
    this.ambient = this.ambient.filter((item) => now - item.born < item.life)
  }

  spawnAmbient(now) {
    const visible = this.field
      .map((star, index) => ({ index, ...this.getFieldPosition(star) }))
      .filter((point) => this.isVisible(point))
    if (visible.length < 6) return

    const start = visible[Math.floor(Math.random() * visible.length)]
    const chain = [start]
    const count = 3 + Math.floor(Math.random() * 3)

    while (chain.length < count) {
      const tail = chain[chain.length - 1]
      const next = visible
        .filter((point) => !chain.includes(point))
        .map((point) => ({ point, d: Math.hypot(point.x - tail.x, point.y - tail.y) }))
        .filter(({ d }) => d > 30 && d < 140)
        .sort((a, b) => a.d - b.d)[Math.floor(Math.random() * 2)]
      if (!next) break
      chain.push(next.point)
    }

    if (chain.length < 3) return
    this.ambient.push({ indexes: chain.map((point) => point.index), born: now, life: 5200 })
  }

  // Статичный слой: фон, сетка карты, Млечный Путь, рамка
  drawStatic() {
    const layer = document.createElement('canvas')
    layer.width = STAGE.width * DPR
    layer.height = STAGE.height * DPR
    const x = layer.getContext('2d')
    x.scale(DPR, DPR)
    const random = seeded(7)

    const background = x.createRadialGradient(720, 440, 0, 720, 440, 900)
    background.addColorStop(0, '#0b0e1d')
    background.addColorStop(1, NIGHT)
    x.fillStyle = background
    x.fillRect(0, 0, STAGE.width, STAGE.height)

    // Звёздная пыль
    for (let i = 0; i < 1400; i++) {
      x.fillStyle = ink(random() * 0.22)
      x.fillRect(random() * STAGE.width, random() * STAGE.height, 0.8, 0.8)
    }

    // Млечный Путь по диагонали
    for (let i = 0; i < 34000; i++) {
      const t = random()
      const px = -80 + t * (STAGE.width + 160)
      const py = 760 - t * 560 + Math.sin(t * 5 + 1) * 60
      const spread = (52 + 34 * Math.sin(t * 11)) * (random() + random() + random() - 1.5)
      x.fillStyle = ink(0.04 + random() * 0.26)
      x.fillRect(px, py + spread, 1, 1)
    }

    // Параллели: ноты. Основные семь ярче
    for (let ring = -6; ring <= 15; ring++) {
      const main = ring >= 1 && ring <= RINGS
      x.strokeStyle = ink(main ? 0.3 : 0.1)
      x.lineWidth = main ? 0.9 : 0.7
      x.setLineDash(main ? [] : [2, 5])
      x.beginPath()
      x.arc(POLE.x, POLE.y, getRingRadius(ring), 0.9, 2.25)
      x.stroke()
    }
    x.setLineDash([])

    // Меридианы: шаги ритма
    for (let step = -24; step < STEPS + 24; step++) {
      const main = step >= 0 && step < STEPS
      const angle = getStepAngle(step)
      const from = getRingRadius(main ? 0.4 : -8)
      const to = getRingRadius(main ? RINGS + 0.6 : 17)
      x.strokeStyle = ink(main ? (step % 4 === 0 ? 0.42 : 0.24) : 0.1)
      x.lineWidth = main && step % 4 === 0 ? 1 : 0.7
      x.beginPath()
      x.moveTo(POLE.x + Math.cos(angle) * from, POLE.y + Math.sin(angle) * from)
      x.lineTo(POLE.x + Math.cos(angle) * to, POLE.y + Math.sin(angle) * to)
      x.stroke()
    }

    // Подпись Млечного Пути разрядкой вдоль полосы, как на старой карте
    x.save()
    x.translate(990, 330)
    x.rotate(-0.4)
    x.font = '400 12px Onest, "PT Root UI", sans-serif'
    x.fillStyle = ink(0.55)
    x.textAlign = 'center'
    x.fillText('Млечный Путь', 0, 0)
    x.restore()

    // Рамка как у гравюры: двойная линия и шкала
    x.strokeStyle = ink(0.7)
    x.lineWidth = 1.2
    x.strokeRect(14.5, 14.5, STAGE.width - 29, STAGE.height - 29)
    x.strokeStyle = ink(0.3)
    x.lineWidth = 0.8
    x.strokeRect(20.5, 20.5, STAGE.width - 41, STAGE.height - 41)

    for (let step = -24; step < STEPS + 24; step++) {
      const angle = getStepAngle(step)
      ;[17.5, STAGE.height - 17.5].forEach((y) => {
        const radius = (y - POLE.y) / Math.sin(angle)
        const px = POLE.x + Math.cos(angle) * radius
        if (px < 24 || px > STAGE.width - 24) return
        const main = step >= 0 && step < STEPS
        x.fillStyle = ink(main ? 0.8 : 0.4)
        x.fillRect(px - 0.5, y - (main ? 3 : 1.5), 1, main ? 6 : 3)
      })
    }

    return layer
  }

  draw(now) {
    const x = this.context
    const state = this.store.getState()
    const night = state.nights[state.nightIndex]

    x.setTransform(1, 0, 0, 1, 0, 0)
    x.drawImage(this.staticLayer, 0, 0)
    x.setTransform(DPR, 0, 0, DPR, 0, 0)

    this.drawField(x)
    this.drawAmbient(x, now)
    this.drawPlayhead(x)
    this.drawNotes(x, night)
    this.drawLeaders(x, night, state)
    constellationTypes.forEach((type) => this.drawConstellation(x, type, night, state, now))
    this.drawPointer(x, night, state)
  }

  drawField(x) {
    this.field.forEach((star) => {
      const point = this.getFieldPosition(star)
      if (!this.isVisible(point)) return
      const twinkle = 0.65 + 0.35 * Math.sin(this.time * star.speed + star.phase)
      x.fillStyle = ink(star.alpha * twinkle)
      x.beginPath()
      x.arc(point.x, point.y, star.size, 0, Math.PI * 2)
      x.fill()

      if (star.size > 2) {
        const size = 26 * twinkle
        x.globalAlpha = 0.5
        x.drawImage(this.glow, point.x - size / 2, point.y - size / 2, size, size)
        x.globalAlpha = 1
      }
    })
  }

  drawAmbient(x, now) {
    this.ambient.forEach((item) => {
      const age = now - item.born
      const grow = Math.min(1, age / 1600)
      const fade = age > item.life - 1400 ? (item.life - age) / 1400 : 1
      const points = item.indexes.map((index) => this.getFieldPosition(this.field[index]))
      const segments = points.length - 1
      const drawn = grow * segments

      x.strokeStyle = ink(0.32 * fade)
      x.lineWidth = 0.7
      x.beginPath()
      x.moveTo(points[0].x, points[0].y)
      for (let i = 0; i < segments; i++) {
        const k = Math.min(1, Math.max(0, drawn - i))
        if (k <= 0) break
        const a = points[i]
        const b = points[i + 1]
        x.lineTo(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k)
      }
      x.stroke()

      points.forEach((point, i) => {
        if (i > drawn + 0.01) return
        x.fillStyle = ink(0.8 * fade)
        x.beginPath()
        x.arc(point.x, point.y, 1.6, 0, Math.PI * 2)
        x.fill()
      })
    })
  }

  drawPlayhead(x) {
    const playhead = this.engine?.getPlayhead()
    if (playhead === null || playhead === undefined) return

    const angle = getStepAngle(playhead)
    const near = getRingRadius(0.2)
    const far = getRingRadius(RINGS + 0.8)

    x.fillStyle = ink(0.07)
    x.beginPath()
    x.arc(POLE.x, POLE.y, near, angle, angle + 0.012)
    x.arc(POLE.x, POLE.y, far, angle + 0.012, angle, true)
    x.closePath()
    x.fill()

    x.strokeStyle = ink(0.95)
    x.lineWidth = 1.5
    x.beginPath()
    x.moveTo(POLE.x + Math.cos(angle) * near, POLE.y + Math.sin(angle) * near)
    x.lineTo(POLE.x + Math.cos(angle) * far, POLE.y + Math.sin(angle) * far)
    x.stroke()
  }

  // Ноты подписаны по краям листа, там где параллели упираются в рамку
  drawNotes(x, night) {
    x.font = '400 12px Onest, "PT Root UI", sans-serif'
    x.textBaseline = 'middle'

    for (let ring = 1; ring <= RINGS; ring++) {
      const radius = getRingRadius(ring)
      const name = getNoteName(getMidi(night.mode, night.root, ring))
      ;[
        [STAGE.width / 2 - 700, 'left', 26],
        [STAGE.width / 2 + 700, 'right', STAGE.width - 26]
      ].forEach(([edge, align, tx]) => {
        const dx = edge - POLE.x
        const y = POLE.y + Math.sqrt(radius * radius - dx * dx)
        x.textAlign = align
        x.fillStyle = ink(0.55)
        x.fillText(name, tx, y)
      })
    }
  }

  drawLink(x, a, b, line, alpha) {
    x.strokeStyle = ink(alpha)
    x.lineCap = 'round'
    x.lineWidth = line === 'thin' ? 0.8 : 1.4
    if (line === 'dash') x.setLineDash([7, 5])
    if (line === 'dot') x.setLineDash([1, 5])

    if (line === 'double') {
      const dx = b.x - a.x
      const dy = b.y - a.y
      const length = Math.hypot(dx, dy) || 1
      const nx = (-dy / length) * 2.2
      const ny = (dx / length) * 2.2
      x.lineWidth = 1
      ;[1, -1].forEach((side) => {
        x.beginPath()
        x.moveTo(a.x + nx * side, a.y + ny * side)
        x.lineTo(b.x + nx * side, b.y + ny * side)
        x.stroke()
      })
    } else {
      x.beginPath()
      x.moveTo(a.x, a.y)
      x.lineTo(b.x, b.y)
      x.stroke()
    }

    x.setLineDash([])
  }

  drawConstellation(x, type, night, state, now) {
    const constellation = night.constellations[type.id]
    if (!constellation.stars.length) return

    const settings = state.settings[type.id]
    const selected = state.selectedId === type.id
    const alpha = settings.muted ? 0.28 : selected ? 1 : 0.62
    const positions = new Map(constellation.stars.map((star) => [star.id, project(star.step, star.ring)]))
    const degrees = new Map()

    constellation.links.forEach(([a, b]) => {
      degrees.set(a, (degrees.get(a) || 0) + 1)
      degrees.set(b, (degrees.get(b) || 0) + 1)
      if (positions.has(a) && positions.has(b)) {
        this.drawLink(x, positions.get(a), positions.get(b), type.line, alpha * 0.9)
      }
    })

    constellation.stars.forEach((star) => {
      const point = positions.get(star.id)
      const degree = degrees.get(star.id) || 0
      const radius = degree ? Math.min(5, 2 + degree * 0.9) : 2.6
      const pulse = this.engine?.visual.pulses.get(star.id)
      const age = pulse ? now - pulse : Infinity

      x.fillStyle = NIGHT
      x.beginPath()
      x.arc(point.x, point.y, radius + 3.5, 0, Math.PI * 2)
      x.fill()

      if (age < PULSE_TIME) {
        const k = 1 - age / PULSE_TIME
        const size = 40 + 50 * k
        x.globalAlpha = k * alpha
        x.drawImage(this.glow, point.x - size / 2, point.y - size / 2, size, size)
        x.globalAlpha = 1
        this.drawSpikes(x, point, radius + 2 * k, alpha * k)
      }

      if (degree) {
        x.fillStyle = ink(alpha)
        x.beginPath()
        x.arc(point.x, point.y, radius, 0, Math.PI * 2)
        x.fill()
      } else {
        x.strokeStyle = ink(alpha)
        x.lineWidth = 1
        x.beginPath()
        x.arc(point.x, point.y, radius, 0, Math.PI * 2)
        x.stroke()
      }

      if (selected && degree >= 3) {
        x.strokeStyle = ink(0.7)
        x.lineWidth = 0.8
        x.beginPath()
        x.arc(point.x, point.y, radius + 5, 0, Math.PI * 2)
        x.stroke()
      }
    })

    // Подпись созвездия курсивом вдоль первой нити, как на гравюре
    const first = constellation.links.find(([a, b]) => positions.has(a) && positions.has(b))
    let a = positions.get(constellation.stars[0].id)
    let b = { x: a.x + 60, y: a.y }
    if (first) {
      a = positions.get(first[0])
      b = positions.get(first[1])
      if (b.x < a.x) [a, b] = [b, a]
    }
    x.save()
    x.translate((a.x + b.x) / 2, (a.y + b.y) / 2)
    x.rotate(Math.atan2(b.y - a.y, b.x - a.x))
    x.font = `${selected ? 500 : 400} 12px Onest, "PT Root UI", sans-serif`
    x.textAlign = 'center'
    x.textBaseline = 'alphabetic'
    x.fillStyle = ink(alpha * 0.9)
    x.fillText(type.name, 0, -8)
    x.restore()
  }

  // Выноски, как на гравюре: от строки таблицы и от карточки голоса тонкая линия
  // идёт к самому созвездию на карте, так подписи на полях связаны с небом
  drawLeaders(x, night, state) {
    const constellation = night.constellations[state.selectedId]
    if (!constellation.stars.length) return

    const rect = this.canvas.getBoundingClientRect()
    const k = STAGE.width / rect.width
    const toStage = (cx, cy) => ({ x: (cx - rect.left) * k, y: (cy - rect.top) * k })
    const points = constellation.stars.map((star) => project(star.step, star.ring))

    const leader = (from, side) => {
      const target = points.reduce((best, point) =>
        Math.hypot(point.x - from.x, point.y - from.y) < Math.hypot(best.x - from.x, best.y - from.y) ? point : best
      )
      const elbow = { x: from.x + side * 28, y: from.y }

      x.strokeStyle = ink(0.42)
      x.lineWidth = 0.8
      x.beginPath()
      x.moveTo(from.x, from.y)
      x.lineTo(elbow.x, elbow.y)
      x.lineTo(target.x, target.y)
      x.stroke()

      x.fillStyle = ink(0.8)
      x.beginPath()
      x.arc(from.x, from.y, 1.8, 0, Math.PI * 2)
      x.fill()

      x.strokeStyle = ink(0.55)
      x.beginPath()
      x.arc(target.x, target.y, 10, 0, Math.PI * 2)
      x.stroke()
    }

    const row = document.querySelector('.ConstellationTable .row.active')
    if (row) {
      const box = row.getBoundingClientRect()
      leader(toStage(box.right + 8, box.top + box.height / 2), 1)
    }

    const title = document.querySelector('.ConstellationCard h2')
    if (title) {
      const box = title.getBoundingClientRect()
      leader(toStage(box.left - 10, box.top + box.height / 2), -1)
    }
  }

  drawSpikes(x, point, radius, alpha) {
    x.strokeStyle = ink(alpha)
    x.lineWidth = 0.8
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2
      const length = radius * (i % 2 ? 2 : 3.4)
      x.beginPath()
      x.moveTo(point.x + Math.cos(angle) * radius, point.y + Math.sin(angle) * radius)
      x.lineTo(point.x + Math.cos(angle) * length, point.y + Math.sin(angle) * length)
      x.stroke()
    }
  }

  drawPointer(x, night, state) {
    if (!this.pointer) return
    const node = snap(this.pointer.x, this.pointer.y)

    if (this.drag) {
      const from = project(this.drag.star.step, this.drag.star.ring)
      const to = node ? project(node.step, node.ring) : this.pointer
      x.strokeStyle = ink(0.9)
      x.lineWidth = 1.3
      x.setLineDash([3, 4])
      x.beginPath()
      x.moveTo(from.x, from.y)
      x.lineTo(to.x, to.y)
      x.stroke()
      x.setLineDash([])
    }

    if (!node) return
    const point = project(node.step, node.ring)
    x.strokeStyle = ink(0.85)
    x.lineWidth = 1
    x.beginPath()
    x.arc(point.x, point.y, 9, 0, Math.PI * 2)
    x.stroke()

    x.font = '400 12px Onest, "PT Root UI", sans-serif'
    x.textAlign = 'left'
    x.textBaseline = 'middle'
    x.fillStyle = ink(0.95)
    x.fillText(getNoteName(getMidi(night.mode, night.root, node.ring)), point.x + 15, point.y + 1)
  }

  // Звезда под курсором: сначала у выбранного созвездия
  findStar(px, py) {
    const state = this.store.getState()
    const night = state.nights[state.nightIndex]
    const order = [state.selectedId, ...constellationTypes.map((type) => type.id).filter((id) => id !== state.selectedId)]

    for (const id of order) {
      const star = night.constellations[id].stars.find((item) => {
        const point = project(item.step, item.ring)
        return Math.hypot(point.x - px, point.y - py) < 11
      })
      if (star) return { id, star }
    }

    return null
  }
}
