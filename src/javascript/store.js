import { createSettings, createNights } from './music/sky.js'

// Стор: единственный источник правды.
// Интерфейс на React читает состояние и вызывает экшены,
// звуковой движок подписан на стор и сам меняет параметры Tone.
// Данные текут в одну сторону: экшен → стор → React и звук.

function createStore(initialState) {
  let state = initialState
  const listeners = new Set()

  return {
    getState() {
      return state
    },

    setState(patch) {
      const next = typeof patch === 'function' ? patch(state) : patch
      state = { ...state, ...next }
      listeners.forEach((listener) => listener(state))
    },

    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    }
  }
}

function createInitialState() {
  return {
    started: false,
    playing: false,
    bpm: 84,
    master: { volume: 0.8, swing: 0.15, rotation: 0.45 },
    selectedId: 'lyra',
    settings: createSettings(),
    nights: createNights(),
    nightIndex: 0,
    queuedNightIndex: null
  }
}

const store = createStore(createInitialState())

function getNight(state = store.getState()) {
  return state.nights[state.nightIndex]
}

export { store, createStore, getNight }
