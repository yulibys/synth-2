import classnames from 'classnames'
import { waves } from '../../javascript/music/sky.js'

const paths = {
  sine: 'M 0 0 C 6 -14 14 -14 20 0 S 34 14 40 0',
  square: 'M 0 8 V -8 H 10 V 8 H 20 V -8 H 30 V 8 H 40',
  sawtooth: 'M 0 8 L 13 -8 V 8 L 26 -8 V 8 L 39 -8 V 8',
  triangle: 'M 0 8 L 10 -8 L 20 8 L 30 -8 L 40 8'
}

// Форма волны: выбранную обводим овалом, как пометку на чертеже
export default function WaveChoice({ value, handleChange }) {
  return (
    <div className="WaveChoice">
      {waves.map((wave) => (
        <button
          key={wave.name}
          className={classnames('wave', { active: wave.name === value })}
          title={wave.title}
          onClick={() => handleChange(wave.name)}
        >
          <svg width="64" height="36" viewBox="-12 -18 64 36">
            <ellipse className="mark" cx="20" cy="0" rx="31" ry="16" />
            <path d={paths[wave.name]} />
          </svg>
        </button>
      ))}
    </div>
  )
}
