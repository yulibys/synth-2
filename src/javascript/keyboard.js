import * as actions from './actions.js'
import { constellationTypes } from './music/sky.js'

// Клавиатура: всё основное управление доступно без мыши.
// Пробел играет, 1–5 ночи, Q W E R T созвездия, M и S заглушить и соло,
// G рандом, H шафл, ⌫ убрать последнюю звезду, стрелки темп и ночи

function handleKeyDown(event, store) {
  if (event.target.tagName === 'INPUT' || event.metaKey || event.ctrlKey) return

  const state = store.getState()
  const code = event.code

  if (code === 'Space') {
    event.preventDefault()
    if (state.started) actions.togglePlaying()
    return
  }

  if (/^Digit[1-5]$/.test(code)) {
    actions.chooseNight(Number(code.slice(5)) - 1)
    return
  }

  const type = constellationTypes.find((item) => `Key${item.key}` === code)
  if (type) {
    actions.selectConstellation(type.id)
    return
  }

  switch (code) {
    case 'KeyM':
      actions.toggleMute(state.selectedId)
      break
    case 'KeyS':
      actions.toggleSolo(state.selectedId)
      break
    case 'KeyG':
      actions.randomizeConstellation(state.selectedId)
      break
    case 'KeyH':
      actions.shuffleConstellation(state.selectedId)
      break
    case 'Backspace':
      actions.removeLastStar(state.selectedId)
      break
    case 'ArrowUp':
      event.preventDefault()
      actions.setBpm(state.bpm + 2)
      break
    case 'ArrowDown':
      event.preventDefault()
      actions.setBpm(state.bpm - 2)
      break
    case 'ArrowLeft':
      actions.stepNight(-1)
      break
    case 'ArrowRight':
      actions.stepNight(1)
      break
    case 'Tab':
      event.preventDefault()
      actions.stepConstellation(event.shiftKey ? -1 : 1)
      break
  }
}

export { handleKeyDown }
