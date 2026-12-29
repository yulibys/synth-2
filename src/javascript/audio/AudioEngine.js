import * as Tone from 'tone'
import { createVoices, applySettings } from './instruments.js'
import { getMidi } from '../music/scales.js'
import { constellationTypes } from '../music/sky.js'
import { STEPS } from '../sky/geometry.js'
import { makeCurve } from '../utilities.js'
import * as actions from '../actions.js'

// Звуковой движок. React его не трогает:
// движок сам подписан на стор и раз в шестнадцатую смотрит, какие звёзды стоят на текущем меридиане.
// Звучат только соединённые звёзды. Всё, что рисуется каждый кадр, лежит в visual.

const OCTAVE = { lyra: 1, cetus: -1, nebula: 0, pleiades: 2 }

function lightToFrequency(light) {
  return 320 * Math.pow(55, light)
}

function getDegrees(constellation) {
  const degrees = new Map()
  constellation.links.forEach(([a, b]) => {
    degrees.set(a, (degrees.get(a) || 0) + 1)
    degrees.set(b, (degrees.get(b) || 0) + 1)
  })
  return degrees
}

export default class AudioEngine {
  constructor(store) {
    this.store = store
    this.ready = false
    this.step = 0
    this.barInNight = 0
    this.nightIndex = store.getState().nightIndex
    this.previousState = store.getState()
    this.lastTimes = {}

    this.visual = {
      pulses: new Map(),
      step: -1
    }
  }

  async init() {
    if (this.ready) return

    await Tone.start()
    this.nightIndex = this.store.getState().nightIndex

    this.limiter = new Tone.Limiter(-1).toDestination()
    this.outputMeter = new Tone.Meter({normalRange:true,smoothing:.64})
    this.limiter.connect(this.outputMeter)
    this.makeup = new Tone.Gain(2.2).connect(this.limiter)
    this.masterVolume = new Tone.Volume(0).connect(this.makeup)
    this.reverb = new Tone.Reverb({ decay: 7, preDelay: 0.03, wet: 0.5 }).connect(this.masterVolume)
    this.delay = new Tone.FeedbackDelay({ delayTime: '8n.', feedback: 0.4, wet: 0.25 }).connect(this.reverb)
    this.shimmer = new Tone.Chorus({ frequency: 0.8, delayTime: 4, depth: 0.7, wet: 0.3 }).connect(this.delay).start()
    this.light = new Tone.Filter({ type: 'lowpass', frequency: 4000, Q: 0.7 }).connect(this.shimmer)
    this.bus = new Tone.Gain(1).connect(this.light)

    // Шумовой подъём между ночами
    this.riserGain = new Tone.Gain(0).connect(this.reverb)
    this.riserFilter = new Tone.Filter({ frequency: 600, type: 'bandpass', Q: 2.5 }).connect(this.riserGain)
    this.riser = new Tone.Noise('pink').connect(this.riserFilter).start()

    this.voices = createVoices(this.bus)
    await this.reverb.ready

    const state = this.store.getState()
    constellationTypes.forEach(({ id }) => applySettings(id, this.voices[id], state.settings[id]))

    this.transport = Tone.getTransport()
    this.transport.bpm.value = state.bpm
    this.transport.swingSubdivision = '16n'
    this.transport.scheduleRepeat(this.handleStep, '16n')

    this.applyMaster(state.master)
    this.applySky(this.getNight(state).sky, Tone.now(), 0.05)

    this.store.subscribe(this.handleStoreChange)
    this.ready = true
  }

  getNight(state = this.store.getState(), index = this.nightIndex) {
    return state.nights[index]
  }

  getBarSeconds() {
    return (60 / this.transport.bpm.value) * 4
  }

  // Плейхед в шагах с дробной частью, для плавного луча на карте
  getPlayhead() {
    if (!this.ready || this.transport.state !== 'started') return null
    const bar = this.transport.PPQ * 4
    return ((this.transport.ticks % bar) / bar) * STEPS
  }

  getNightProgress() {
    const night = this.getNight()
    const playhead = this.getPlayhead()
    if (playhead === null || !night) return 0
    return Math.min(1, (this.barInNight + playhead / STEPS) / night.bars)
  }

  handleStoreChange = (state) => {
    const previous = this.previousState
    this.previousState = state

    if (state.playing !== previous.playing) {
      if (state.playing) this.start()
      else this.stop()
    }

    if (state.bpm !== previous.bpm) this.transport.bpm.rampTo(state.bpm, 0.5)
    if (state.master !== previous.master) this.applyMaster(state.master)

    if (state.settings !== previous.settings) {
      constellationTypes.forEach(({ id }) => {
        if (state.settings[id] !== previous.settings[id]) {
          applySettings(id, this.voices[id], state.settings[id])
        }
      })
    }

    // Ночь выбрали руками, пока звук стоит: небо плавно перетекает
    if (state.nightIndex !== this.nightIndex) {
      this.nightIndex = state.nightIndex
      this.barInNight = 0
      this.applySky(this.getNight(state).sky, Tone.now(), 0.8, 'soft')
      return
    }

    // Подкрутили небо текущей ночи
    const night = this.getNight(state)
    const oldNight = this.getNight(previous)
    if (night && oldNight && night.sky !== oldNight.sky) {
      this.applySky(night.sky, Tone.now(), 0.12, 'linear')
    }
  }

  applyMaster({ volume, swing }) {
    this.masterVolume.volume.rampTo(volume <= 0.001 ? -80 : Tone.gainToDb(volume), 0.1)
    this.transport.swing = swing * 0.6
  }

  // Плавная автоматизация параметра по кривой изинга
  glide(param, to, time, duration, easing = 'soft', log = false) {
    const from = param.getValueAtTime(time)
    param.cancelScheduledValues(time)

    if (duration <= 0.06) {
      param.setValueAtTime(to, time)
      return
    }

    param.setValueCurveAtTime(makeCurve(from, to, easing, 48, log), time, duration)
  }

  applySky({ space, echo, light, shimmer }, time, duration, easing = 'soft') {
    this.glide(this.reverb.wet, 0.15 + space * 0.75, time, duration, easing)
    this.glide(this.delay.wet, echo * 0.6, time, duration, easing)
    this.glide(this.shimmer.wet, shimmer * 0.8, time, duration, easing)
    this.glide(this.light.frequency, lightToFrequency(light), time, duration, easing, true)
  }

  // Вращение неба: раз в такт фильтр шины дышит по кривой волны
  scheduleRotation(time, sky) {
    const { rotation } = this.store.getState().master
    if (rotation < 0.02) return

    const base = lightToFrequency(sky.light)
    const low = base * (1 - rotation * 0.75)
    const half = this.getBarSeconds() / 2
    const param = this.light.frequency

    param.cancelScheduledValues(time)
    param.setValueCurveAtTime(makeCurve(base, low, 'soft', 32, true), time, half)
    param.setValueCurveAtTime(makeCurve(low, base, 'soft', 32, true), time + half, half * 0.98)
  }

  playRiser(time, duration) {
    const gain = this.riserGain.gain
    const peak = 0.2
    const up = duration * 0.7
    gain.cancelScheduledValues(time)
    gain.setValueCurveAtTime(makeCurve(0, peak, 'slow', 32), time, up)
    gain.setValueCurveAtTime(makeCurve(peak, 0, 'drop', 32), time + up, duration - up + 0.5)
    this.glide(this.riserFilter.frequency, 4200, time, up, 'slow', true)
    this.riserFilter.frequency.setValueAtTime(600, time + duration + 0.6)
  }

  start() {
    if (!this.ready) return
    this.step = 0
    this.barInNight = 0

    // Каждый запуск начинается с полной громкости и темпа текущей ночи
    const night = this.getNight()
    this.bus.gain.cancelScheduledValues(Tone.now())
    this.bus.gain.setValueAtTime(1, Tone.now())
    if (night.bpm) queueMicrotask(() => actions.setBpm(night.bpm))

    this.transport.start('+0.05')
  }

  stop() {
    if (!this.ready) return
    this.transport.stop()
    this.voices.lyra.synth.triggerRelease()
    this.voices.cetus.synth.triggerRelease()
    this.voices.nebula.synth.releaseAll()
    this.visual.step = -1
  }

  handleBar(time, state) {
    const night = this.getNight(state)
    const bar = this.getBarSeconds()

    if (this.step > 0) {
      this.barInNight += 1
      const queued = state.queuedNightIndex
      if (night.loop && queued === null) this.barInNight %= night.bars
      const finished = this.barInNight >= night.bars

      // Последняя ночь гаснет за шесть тактов до конца, и сет останавливается сам
      if (night.final && queued === null) {
        if (this.barInNight === night.bars - 6) {
          this.glide(this.bus.gain, 0.001, time, bar * 6, 'soft')
        }
        if (finished) {
          Tone.getDraw().schedule(() => {
            actions.setPlaying(false)
            actions.setNightIndex(0)
          }, time)
          return
        }
      }

      // Предупреждаем переход: за такт до смены ночи поднимается шум
      if (queued === null && !night.loop && !night.final && this.barInNight === night.bars - 1) {
        this.playRiser(time, bar)
      }

      if (queued !== null || finished) {
        const next = queued ?? (this.nightIndex + 1) % state.nights.length
        const nextNight = this.getNight(state, next)
        this.nightIndex = next
        this.barInNight = 0
        if (queued !== null) this.playRiser(time, bar * 0.5)
        this.bus.gain.cancelScheduledValues(time)
        this.bus.gain.setValueAtTime(1, time)
        this.applySky(nextNight.sky, time, bar, 'soft')

        // Темп тоже перетекает: каждая ночь дышит в своём темпе
        if (nextNight.bpm) this.transport.bpm.rampTo(nextNight.bpm, bar, time)

        Tone.getDraw().schedule(() => {
          actions.setNightIndex(next)
          if (nextNight.bpm) actions.setBpm(nextNight.bpm)
        }, time)
        return
      }
    }

    this.scheduleRotation(time, night.sky)
  }

  freeTime(id, time) {
    const last = this.lastTimes[id] || 0
    const free = time <= last ? last + 0.002 : time
    this.lastTimes[id] = free
    return free
  }

  handleStep = (time) => {
    const state = this.store.getState()
    const step = this.step % STEPS

    if (step === 0) this.handleBar(time, state)

    const night = this.getNight(state)
    const sixteenth = this.getBarSeconds() / STEPS
    const played = []

    constellationTypes.forEach(({ id }) => {
      const constellation = night.constellations[id]
      const degrees = getDegrees(constellation)
      const stars = constellation.stars
        .filter((star) => star.step === step && degrees.get(star.id))
        .sort((a, b) => b.ring - a.ring)

      if (!stars.length) return

      const voice = this.voices[id]
      const settings = state.settings[id]

      try {
        if (id === 'horologium') {
          stars.forEach((star) => this.playDrum(voice, star, time, degrees.get(star.id)))
        } else if (voice.mono) {
          const star = stars[0]
          const velocity = Math.min(1, 0.55 + 0.15 * degrees.get(star.id))
          const length = sixteenth * (id === 'cetus' ? 2 : 1 + degrees.get(star.id))
          const midi = getMidi(night.mode, night.root, star.ring, OCTAVE[id])
          voice.synth.triggerAttackRelease(Tone.Frequency(midi, 'midi'), length, this.freeTime(id, time), velocity)
        } else {
          stars.forEach((star) => {
            const midi = getMidi(night.mode, night.root, star.ring, OCTAVE[id])
            const velocity = Math.min(1, 0.5 + 0.15 * degrees.get(star.id))
            const length = id === 'nebula' ? this.getDroneLength(constellation, star, degrees) * sixteenth : sixteenth * 2
            voice.synth.triggerAttackRelease(Tone.Frequency(midi, 'midi'), length, time, velocity)
          })
        }
      } catch (error) {
        console.warn(error)
      }

      if (!settings.muted) stars.forEach((star) => played.push(star.id))
    })

    Tone.getDraw().schedule(() => {
      const now = performance.now()
      played.forEach((id) => this.visual.pulses.set(id, now))
      this.visual.step = step
    }, time)

    this.step += 1
  }

  playDrum(voice, star, time, degree) {
    const velocity = Math.min(1, 0.6 + 0.12 * degree)
    const t = this.freeTime(`drum-${star.ring}`, time)

    if (star.ring <= 2) voice.kick.triggerAttackRelease(star.ring === 1 ? 'C1' : 'G1', '8n', t, velocity)
    else if (star.ring <= 4) voice.tom.triggerAttackRelease(star.ring === 3 ? 'G2' : 'D3', '16n', t, velocity)
    else if (star.ring === 5) voice.hat.triggerAttackRelease('32n', t, velocity)
    else voice.click.triggerAttackRelease(star.ring === 6 ? 'C6' : 'G6', '64n', t, velocity)
  }

  // Дрон тянется до следующей звезды тумана
  getDroneLength(constellation, star, degrees) {
    const steps = constellation.stars
      .filter((item) => degrees.get(item.id) && item.step !== star.step)
      .map((item) => (item.step - star.step + STEPS) % STEPS)
    return Math.max(4, steps.length ? Math.min(...steps) : STEPS)
  }
}
