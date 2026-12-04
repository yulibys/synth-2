import { createId } from '../utilities.js'

// Созвездия. Каждое созвездие это голос, а линия на карте показывает, чей он:
// так в старых атласах разные линии обозначали разные границы и связи.
const constellationTypes = [
  { id: 'lyra', name: 'Лира', role: 'мелодия', voice: 'стилофон', line: 'solid', key: 'Q' },
  { id: 'cetus', name: 'Кит', role: 'бас', voice: 'квадрат', line: 'double', key: 'W' },
  { id: 'horologium', name: 'Часы', role: 'ритм', voice: 'щелчки', line: 'dash', key: 'E' },
  { id: 'nebula', name: 'Туман', role: 'гул', voice: 'дрон', line: 'dot', key: 'R' },
  { id: 'pleiades', name: 'Плеяды', role: 'искры', voice: 'колокольчики', line: 'thin', key: 'T' }
]

const waves = [
  { name: 'sine', title: 'синус' },
  { name: 'square', title: 'квадрат' },
  { name: 'sawtooth', title: 'пила' },
  { name: 'triangle', title: 'треугольник' }
]

function createSettings() {
  return {
    lyra: { volume: 0.8, muted: false, solo: false, wave: 'square', cutoff: 0.64, resonance: 0.3, glide: 0.35, envelope: { attack: 0.05, decay: 0.35, sustain: 0.7, release: 0.2 } },
    cetus: { volume: 0.7, muted: false, solo: false, wave: 'square', cutoff: 0.42, resonance: 0.45, glide: 0.2, envelope: { attack: 0.05, decay: 0.4, sustain: 0.6, release: 0.3 } },
    horologium: { volume: 0.6, muted: false, solo: false, wave: 'triangle', cutoff: 0.8, resonance: 0.2, glide: 0, envelope: { attack: 0, decay: 0.3, sustain: 0, release: 0.1 } },
    nebula: { volume: 0.5, muted: false, solo: false, wave: 'sawtooth', cutoff: 0.38, resonance: 0.2, glide: 0, envelope: { attack: 0.7, decay: 0.5, sustain: 0.8, release: 0.7 } },
    pleiades: { volume: 0.55, muted: false, solo: false, wave: 'sine', cutoff: 0.85, resonance: 0.15, glide: 0, envelope: { attack: 0.02, decay: 0.45, sustain: 0.1, release: 0.5 } }
  }
}

// Созвездие из цепочки точек: каждая следующая звезда связана с предыдущей
function chain(points, extra = []) {
  const stars = points.map(([step, ring]) => ({ id: createId('star'), step, ring }))
  const links = []

  for (let i = 1; i < stars.length; i++) links.push([stars[i - 1].id, stars[i].id])
  extra.forEach(([a, b]) => links.push([stars[a].id, stars[b].id]))

  return { stars, links }
}

function empty() {
  return { stars: [], links: [] }
}

// Пять ночей. Ночь это часть композиции: свой лад, своё небо, свои созвездия.
// Ночи идут друг за другом, а после пятой небо снова начинается с первой.
function createNights() {
  return [
    {
      id: 'night-1',
      numeral: 'I',
      mode: 'aeolian',
      root: 57,
      bars: 8,
      sky: { space: 0.75, echo: 0.45, light: 0.42, shimmer: 0.3 },
      constellations: {
        lyra: chain([[0, 5], [3, 4], [6, 6], [10, 5], [13, 3]]),
        cetus: empty(),
        horologium: chain([[0, 1], [8, 2]]),
        nebula: chain([[0, 1], [8, 3]]),
        pleiades: chain([[11, 6], [12, 7], [14, 6]])
      }
    },
    {
      id: 'night-2',
      numeral: 'II',
      mode: 'dorian',
      root: 50,
      bars: 8,
      sky: { space: 0.55, echo: 0.35, light: 0.58, shimmer: 0.25 },
      constellations: {
        lyra: chain([[0, 3], [2, 5], [4, 4], [6, 6], [7, 5], [10, 3], [12, 4], [14, 2]], [[3, 6]]),
        cetus: chain([[0, 1], [3, 1], [6, 3], [8, 1], [11, 2]]),
        horologium: chain([[0, 1], [4, 6], [6, 3], [8, 1], [12, 6], [14, 3]]),
        nebula: chain([[0, 1], [8, 2]]),
        pleiades: chain([[5, 7], [13, 6]])
      }
    },
    {
      id: 'night-3',
      numeral: 'III',
      mode: 'ionian',
      root: 48,
      bars: 8,
      sky: { space: 0.6, echo: 0.3, light: 0.78, shimmer: 0.2 },
      constellations: {
        lyra: chain([[0, 6], [1, 5], [3, 5.5], [5, 4], [6, 5], [7, 3], [9, 4], [11, 6], [13, 7], [15, 5]].map(([s, r]) => [s, Math.round(r)]), [[3, 6]]),
        cetus: chain([[0, 1], [2, 1], [4, 2], [6, 1], [8, 3], [10, 2], [12, 1], [14, 2]]),
        horologium: chain([[0, 1], [2, 6], [4, 3], [6, 6], [8, 1], [10, 6], [11, 1], [12, 3], [14, 7]]),
        nebula: chain([[0, 3], [8, 4]]),
        pleiades: chain([[7, 6], [8, 7], [9, 6], [15, 7]], [[0, 2]])
      }
    },
    {
      id: 'night-4',
      numeral: 'IV',
      mode: 'lydian',
      root: 53,
      bars: 4,
      sky: { space: 0.85, echo: 0.6, light: 0.5, shimmer: 0.55 },
      constellations: {
        lyra: chain([[0, 7], [4, 6], [8, 4], [12, 5]]),
        cetus: chain([[0, 1], [8, 3]]),
        horologium: empty(),
        nebula: chain([[0, 1], [4, 5], [8, 3]]),
        pleiades: chain([[2, 6], [3, 7], [6, 6], [10, 7], [11, 6], [14, 7]])
      }
    },
    {
      id: 'night-5',
      numeral: 'V',
      mode: 'phrygian',
      root: 52,
      bars: 8,
      sky: { space: 0.9, echo: 0.55, light: 0.32, shimmer: 0.35 },
      constellations: {
        lyra: chain([[0, 4], [6, 3], [10, 2], [14, 1]]),
        cetus: chain([[0, 1], [12, 1]]),
        horologium: chain([[0, 1], [8, 1]]),
        nebula: chain([[0, 2], [8, 1]]),
        pleiades: chain([[7, 7], [15, 6]])
      }
    }
  ]
}

export { constellationTypes, waves, createSettings, createNights, chain }
