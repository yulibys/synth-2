import { store, getNight } from './store.js'
import { constellationTypes } from './music/sky.js'
import { STEPS, RINGS } from './sky/geometry.js'
import { clamp, createId, random, randomItem, shuffle } from './utilities.js'

// Экшены: единственный способ поменять состояние.
// React вызывает их из обработчиков, звуковой движок из транспорта.

function setStarted(started) {
  store.setState({ started })
}

function setPlaying(playing) {
  store.setState({ playing })
}

function togglePlaying() {
  store.setState((state) => ({ playing: !state.playing }))
}

function setBpm(bpm) {
  store.setState({ bpm: Math.round(clamp(bpm, 50, 160)) })
}

function setMaster(key, value) {
  store.setState((state) => ({ master: { ...state.master, [key]: clamp(value, 0, 1) } }))
}

function selectConstellation(id) {
  store.setState({ selectedId: id })
}

function stepConstellation(delta) {
  const { selectedId } = store.getState()
  const index = constellationTypes.findIndex((type) => type.id === selectedId)
  const next = (index + delta + constellationTypes.length) % constellationTypes.length
  selectConstellation(constellationTypes[next].id)
}

// Настройки голоса созвездия: громкость, волна, фильтр, огибающая
function updateSettings(id, patch) {
  store.setState((state) => ({
    settings: { ...state.settings, [id]: { ...state.settings[id], ...patch } }
  }))
}

function setSetting(id, key, value) {
  updateSettings(id, { [key]: typeof value === 'number' ? clamp(value, 0, 1) : value })
}

function setEnvelope(id, key, value) {
  const { envelope } = store.getState().settings[id]
  updateSettings(id, { envelope: { ...envelope, [key]: clamp(value, 0, 1) } })
}

function toggleMute(id) {
  updateSettings(id, { muted: !store.getState().settings[id].muted })
}

function toggleSolo(id) {
  updateSettings(id, { solo: !store.getState().settings[id].solo })
}

// Небо текущей ночи: простор, эхо, свет, мерцание
function setSky(key, value) {
  updateNight((night) => ({ sky: { ...night.sky, [key]: clamp(value, 0, 1) } }))
}

function updateNight(change, index = store.getState().nightIndex) {
  store.setState((state) => ({
    nights: state.nights.map((night, i) => (i === index ? { ...night, ...change(night) } : night))
  }))
}

function updateConstellation(id, change) {
  updateNight((night) => ({
    constellations: { ...night.constellations, [id]: change(night.constellations[id]) }
  }))
}

function getConstellation(id) {
  return getNight().constellations[id]
}

function findStar(id, step, ring) {
  return getConstellation(id).stars.find((star) => star.step === step && star.ring === ring)
}

// Звёзды и связи. Звезда звучит, только когда её соединили хотя бы с одной другой
function addStar(id, step, ring, position) {
  const existing = findStar(id, step, ring)
  if (existing) return existing

  const star = { id: createId('star'), step, ring, position }
  updateConstellation(id, (constellation) => ({
    ...constellation,
    stars: [...constellation.stars, star]
  }))

  return star
}

function removeStar(id, starId) {
  updateConstellation(id, (constellation) => ({
    stars: constellation.stars.filter((star) => star.id !== starId),
    links: constellation.links.filter(([a, b]) => a !== starId && b !== starId)
  }))
}

function removeLastStar(id) {
  const { stars } = getConstellation(id)
  if (stars.length) removeStar(id, stars[stars.length - 1].id)
}

function hasLink(links, a, b) {
  return links.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
}

function toggleLink(id, a, b) {
  if (a === b) return

  updateConstellation(id, (constellation) => {
    const links = hasLink(constellation.links, a, b)
      ? constellation.links.filter(([x, y]) => !((x === a && y === b) || (x === b && y === a)))
      : [...constellation.links, [a, b]]

    return { ...constellation, links }
  })
}

// Тянем нить от звезды в пустое место: там появляется новая звезда и сразу связывается
function extendTo(id, fromStarId, step, ring, position) {
  const star = addStar(id, step, ring, position)
  if (star.id !== fromStarId && !hasLink(getConstellation(id).links, fromStarId, star.id)) {
    toggleLink(id, fromStarId, star.id)
  }
  return star
}

// Рандом: новое созвездие из нескольких звёзд, связанных по порядку шагов
function randomizeConstellation(id) {
  const count = Math.round(random(4, 8))
  const steps = shuffle([...Array(STEPS).keys()]).slice(0, count).sort((a, b) => a - b)
  const low = id === 'cetus' || id === 'horologium'
  let ring = Math.round(random(1, RINGS))

  const stars = steps.map((step) => {
    ring = clamp(ring + randomItem([-2, -1, -1, 0, 1, 1, 2]), 1, low ? 4 : RINGS)
    return { id: createId('star'), step, ring }
  })

  const links = stars.slice(1).map((star, i) => [stars[i].id, star.id])
  if (stars.length > 4 && Math.random() > 0.5) links.push([stars[0].id, stars[2].id])

  updateConstellation(id, () => ({ stars, links }))
}

// Шафл: звёзды меняются местами по шагам, а связи между ними остаются
function shuffleConstellation(id) {
  updateConstellation(id, (constellation) => {
    const steps = shuffle(constellation.stars.map((star) => star.step))
    const taken = new Set()

    const stars = constellation.stars.map((star, i) => {
      let step = steps[i]
      while (taken.has(`${step}:${star.ring}`)) step = (step + 1) % STEPS
      taken.add(`${step}:${star.ring}`)
      return { ...star, step }
    })

    return { ...constellation, stars }
  })
}

function clearConstellation(id) {
  updateConstellation(id, () => ({ stars: [], links: [] }))
}

// Ночи идут одна за другой. Во время игры выбранная ночь ждёт конца такта
function chooseNight(index) {
  const state = store.getState()

  if (state.playing) {
    store.setState({ queuedNightIndex: index === state.nightIndex ? null : index })
  } else {
    store.setState({ nightIndex: index, queuedNightIndex: null })
  }
}

function stepNight(delta) {
  const state = store.getState()
  const from = state.queuedNightIndex ?? state.nightIndex
  chooseNight((from + delta + state.nights.length) % state.nights.length)
}

function setNightIndex(index) {
  store.setState({ nightIndex: index, queuedNightIndex: null })
}

export {
  setStarted,
  setPlaying,
  togglePlaying,
  setBpm,
  setMaster,
  selectConstellation,
  stepConstellation,
  setSetting,
  setEnvelope,
  toggleMute,
  toggleSolo,
  setSky,
  addStar,
  removeStar,
  removeLastStar,
  toggleLink,
  extendTo,
  randomizeConstellation,
  shuffleConstellation,
  clearConstellation,
  chooseNight,
  stepNight,
  setNightIndex
}
