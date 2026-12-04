import OrbitKnob from '../OrbitKnob/OrbitKnob.jsx'
import * as actions from '../../javascript/actions.js'

// Мастер: общая громкость, свинг и вращение неба
export default function MasterDials({ master }) {
  return (
    <section className="MasterDials clearing">
      <h2 className="heading">Мастер</h2>
      <div className="dials">
        <OrbitKnob label="громкость" value={master.volume} handleChange={(value) => actions.setMaster('volume', value)} />
        <OrbitKnob label="свинг" value={master.swing} handleChange={(value) => actions.setMaster('swing', value)} />
        <OrbitKnob label="вращение" value={master.rotation} handleChange={(value) => actions.setMaster('rotation', value)} />
      </div>
    </section>
  )
}
