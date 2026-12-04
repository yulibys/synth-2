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

// Пять ночей: сет примерно на четыре минуты.
// Пробуждение → Пульс → Подъём → Кульминация → Рассвет.
// Все лады из одного набора нот (белые клавиши), поэтому ночи перетекают друг в друга мягко,
// а центр тяжести смещается: от тёмного ля к светлому до в кульминации и обратно к ля.
// Ночи идут сами одна за другой, после пятой сет гаснет и останавливается.
function createNights() {
  return [
    {
      id: 'night-1',
      numeral: 'I',
      title: 'пробуждение',
      mode: 'aeolian',
      root: 57,
      bpm: 84,
      bars: 16,
      sky: { space: 0.85, echo: 0.55, light: 0.34, shimmer: 0.45 },
      constellations: {
        lyra: chain([[0, 5], [6, 4], [10, 6], [14, 5]]),
        cetus: empty(),
        horologium: chain([[4, 6], [12, 6]]),
        nebula: chain([[0, 1], [8, 3]]),
        pleiades: chain([[3, 7], [11, 6]])
      }
    },
    {
      id: 'night-2',
      numeral: 'II',
      title: 'пульс',
      mode: 'dorian',
      root: 50,
      bpm: 92,
      bars: 16,
      sky: { space: 0.6, echo: 0.38, light: 0.55, shimmer: 0.3 },
      constellations: {
        lyra: chain([[0, 3], [2, 5], [4, 4], [7, 6], [10, 5], [12, 3], [14, 4]], [[1, 3]]),
        cetus: chain([[0, 1], [3, 1], [6, 3], [8, 1], [11, 2], [14, 3]]),
        horologium: chain([[0, 1], [4, 5], [8, 1], [10, 1], [12, 5], [14, 6]]),
        nebula: chain([[0, 1], [8, 2]]),
        pleiades: chain([[6, 7], [15, 6]])
      }
    },
    {
      id: 'night-3',
      numeral: 'III',
      title: 'подъём',
      mode: 'lydian',
      root: 53,
      bpm: 96,
      bars: 16,
      sky: { space: 0.7, echo: 0.5, light: 0.7, shimmer: 0.5 },
      constellations: {
        lyra: chain([[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [8, 1], [9, 3], [10, 5], [11, 7], [12, 6], [13, 5], [14, 4], [15, 3]]),
        cetus: chain([[0, 1], [4, 1], [8, 2], [12, 3]]),
        horologium: chain([[0, 1], [2, 6], [4, 1], [6, 6], [8, 1], [10, 6], [12, 1], [13, 5], [14, 5], [15, 5]]),
        nebula: chain([[0, 4], [8, 5]]),
        pleiades: chain([[2, 7], [6, 7], [10, 7], [14, 7]])
      }
    },
    {
      id: 'night-4',
      numeral: 'IV',
      title: 'кульминация',
      mode: 'ionian',
      root: 48,
      bpm: 100,
      bars: 24,
      sky: { space: 0.65, echo: 0.42, light: 0.95, shimmer: 0.6 },
      constellations: {
        lyra: chain([[0, 7], [2, 6], [3, 7], [4, 5], [6, 6], [8, 7], [10, 5], [11, 6], [12, 4], [14, 5], [15, 6]], [[0, 5], [5, 10]]),
        cetus: chain([[0, 1], [2, 1], [3, 3], [4, 1], [6, 2], [8, 1], [10, 1], [11, 3], [12, 2], [14, 1]]),
        horologium: chain([[0, 1], [2, 6], [4, 3], [6, 6], [7, 1], [8, 1], [10, 6], [12, 3], [13, 5], [14, 6], [15, 5]]),
        nebula: chain([[0, 3], [4, 5], [8, 4], [12, 6]]),
        pleiades: chain([[1, 6], [3, 7], [5, 6], [7, 7], [9, 6], [11, 7], [13, 6], [15, 7]])
      }
    },
    {
      id: 'night-5',
      numeral: 'V',
      title: 'рассвет',
      mode: 'aeolian',
      root: 57,
      bpm: 84,
      bars: 18,
      final: true,
      sky: { space: 0.95, echo: 0.62, light: 0.26, shimmer: 0.4 },
      constellations: {
        lyra: chain([[0, 5], [4, 4], [8, 3], [12, 1]]),
        cetus: chain([[0, 1], [8, 1]]),
        horologium: chain([[0, 1], [8, 2]]),
        nebula: chain([[0, 1], [8, 1]]),
        pleiades: chain([[6, 7], [14, 6]])
      }
    }
  ]
}

export { constellationTypes, waves, createSettings, createNights, chain }
