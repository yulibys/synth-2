import RoundButton from '../RoundButton/RoundButton.jsx'
import LineSign from '../LineSign/LineSign.jsx'
import WaveChoice from '../WaveChoice/WaveChoice.jsx'
import EnvelopeChart from '../EnvelopeChart/EnvelopeChart.jsx'
import OrbitKnob from '../OrbitKnob/OrbitKnob.jsx'
import { constellationTypes } from '../../javascript/music/sky.js'
import * as actions from '../../javascript/actions.js'

// Выбранное созвездие: его голос подписан справа, как пояснение на полях карты
export default function ConstellationCard({ selectedId, settings }) {
  const type = constellationTypes.find((item) => item.id === selectedId)
  const item = settings[selectedId]
  const set = (key) => (value) => actions.setSetting(selectedId, key, value)

  return (
    <section className="ConstellationCard clearing">
      <div className="title">
        <h2>{type.name}</h2>
        <span className="buttons">
          <RoundButton text="m" title="заглушить" isActive={item.muted} handleClick={() => actions.toggleMute(selectedId)} />
          <RoundButton text="s" title="соло" isActive={item.solo} handleClick={() => actions.toggleSolo(selectedId)} />
        </span>
      </div>
      <p className="subheading">
        <LineSign line={type.line} width={34} />
        {type.role}, {type.voice}
      </p>

      <h3 className="caption">волна</h3>
      <WaveChoice value={item.wave} handleChange={set('wave')} />

      <h3 className="caption">огибающая</h3>
      <EnvelopeChart envelope={item.envelope} handleChange={(key, value) => actions.setEnvelope(selectedId, key, value)} />

      <div className="dials">
        <OrbitKnob label="срез" size={54} value={item.cutoff} handleChange={set('cutoff')} />
        <OrbitKnob label="резонанс" size={54} value={item.resonance} handleChange={set('resonance')} />
        <OrbitKnob label="глайд" size={54} value={item.glide} handleChange={set('glide')} />
      </div>
    </section>
  )
}
