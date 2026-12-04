import * as Tone from 'tone'

// Голоса созвездий. Звук вдохновлён стилофоном и самодельными синтами:
// пульс с глайдом, тёплый квадратный бас, щелчки, гудящий дрон и стеклянные колокольчики.
// У каждого голоса своя цепочка: голос → фильтр → канал (громкость, заглушить, соло) → общая шина.

const BASE_VOLUME = { lyra: -16, cetus: -12, horologium: -6, nebula: -20, pleiades: -15 }

function cutoffToFrequency(cutoff) {
  return 60 * Math.pow(2, cutoff * 8.3)
}

function mapEnvelope({ attack, decay, sustain, release }) {
  return {
    attack: 0.003 + attack * attack * 2,
    decay: 0.04 + decay * 1.4,
    sustain,
    release: 0.04 + release * release * 5
  }
}

function createChannel(id, output) {
  const channel = new Tone.Channel({ volume: BASE_VOLUME[id] }).connect(output)
  const filter = new Tone.Filter({ type: 'lowpass', frequency: 8000, Q: 1 }).connect(channel)
  return { channel, filter }
}

function createVoices(output) {
  const voices = {}

  // Лира: стилофон. Монофонический пульс с глайдом и вибрато
  {
    const { channel, filter } = createChannel('lyra', output)
    const vibrato = new Tone.Vibrato({ frequency: 5.6, depth: 0.06 }).connect(filter)
    const synth = new Tone.MonoSynth({
      oscillator: { type: 'square' },
      filter: { type: 'lowpass', Q: 1, rolloff: -12 },
      filterEnvelope: { attack: 0.002, decay: 0.2, sustain: 0.8, release: 0.1, baseFrequency: 1800, octaves: 2 }
    }).connect(vibrato)
    voices.lyra = { channel, filter, synth, mono: true }
  }

  // Кит: тёплый квадратный бас
  {
    const { channel, filter } = createChannel('cetus', output)
    const synth = new Tone.MonoSynth({
      oscillator: { type: 'fatsquare', count: 2, spread: 14 },
      filter: { type: 'lowpass', Q: 2, rolloff: -24 },
      filterEnvelope: { attack: 0.01, decay: 0.35, sustain: 0.3, release: 0.3, baseFrequency: 120, octaves: 3.4 }
    }).connect(filter)
    voices.cetus = { channel, filter, synth, mono: true, fat: true }
  }

  // Часы: лоу-фай ударные. Кольцо решает, что звучит: снизу бочка, выше том, шум и щелчки
  {
    const { channel, filter } = createChannel('horologium', output)
    const kick = new Tone.MembraneSynth({
      pitchDecay: 0.04,
      octaves: 5,
      envelope: { attack: 0.001, decay: 0.38, sustain: 0, release: 0.1 },
      volume: -2
    }).connect(filter)
    const tom = new Tone.MembraneSynth({
      pitchDecay: 0.02,
      octaves: 2.5,
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.001, decay: 0.16, sustain: 0, release: 0.05 },
      volume: -10
    }).connect(filter)
    const hatFilter = new Tone.Filter({ frequency: 6500, type: 'highpass' }).connect(filter)
    const hat = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.02 },
      volume: -14
    }).connect(hatFilter)
    const click = new Tone.Synth({
      oscillator: { type: 'square' },
      envelope: { attack: 0.001, decay: 0.025, sustain: 0, release: 0.01 },
      volume: -20
    }).connect(filter)
    voices.horologium = { channel, filter, kick, tom, hat, click, drums: true }
  }

  // Туман: гудящий дрон
  {
    const { channel, filter } = createChannel('nebula', output)
    const chorus = new Tone.Chorus({ frequency: 0.5, delayTime: 3.5, depth: 0.6, wet: 0.5 }).connect(filter).start()
    const synth = new Tone.PolySynth(Tone.Synth, {
      maxPolyphony: 8,
      oscillator: { type: 'fatsawtooth', count: 3, spread: 18 }
    }).connect(chorus)
    voices.nebula = { channel, filter, synth, fat: true }
  }

  // Плеяды: стеклянные колокольчики
  {
    const { channel, filter } = createChannel('pleiades', output)
    const synth = new Tone.PolySynth(Tone.FMSynth, {
      maxPolyphony: 10,
      harmonicity: 3.01,
      modulationIndex: 9,
      modulation: { type: 'sine' },
      modulationEnvelope: { attack: 0.002, decay: 0.3, sustain: 0, release: 0.4 }
    }).connect(filter)
    voices.pleiades = { channel, filter, synth }
  }

  return voices
}

// Применяем настройки из стора к голосу
function applySettings(id, voice, settings, time = Tone.now()) {
  const { volume, muted, solo, wave, cutoff, resonance, glide, envelope } = settings

  voice.channel.volume.rampTo(volume <= 0.001 ? -80 : BASE_VOLUME[id] + Tone.gainToDb(volume), 0.08, time)
  voice.channel.mute = muted
  voice.channel.solo = solo
  voice.filter.frequency.rampTo(cutoffToFrequency(cutoff), 0.08, time)
  voice.filter.Q.rampTo(0.4 + resonance * 12, 0.08, time)

  if (voice.drums) {
    const decay = 0.08 + envelope.decay * 0.6
    voice.kick.envelope.decay = decay
    voice.tom.envelope.decay = decay * 0.45
    return
  }

  const type = voice.fat ? `fat${wave}` : wave
  const options = { oscillator: { type }, envelope: mapEnvelope(envelope) }

  if (voice.mono) {
    voice.synth.set({ ...options, portamento: glide * glide * 0.35 })
  } else {
    voice.synth.set(options)
  }
}

export { createVoices, applySettings, cutoffToFrequency }
