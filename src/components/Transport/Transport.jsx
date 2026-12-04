import { useRef } from 'react'
import { useDrag } from '../../javascript/useDrag.js'
import * as actions from '../../javascript/actions.js'

// Внизу по центру, как подпись под картой: игра, темп и действия с созвездием
export default function Transport({ playing, bpm, selectedId }) {
  const startBpm = useRef(bpm)
  const drag = useDrag(
    (event, { dy }) => actions.setBpm(startBpm.current - dy / 3),
    () => {
      startBpm.current = bpm
    }
  )

  return (
    <section className="Transport clearing">
      <button className="action" onClick={() => actions.randomizeConstellation(selectedId)}>
        рандом
      </button>
      <button className="action" onClick={() => actions.shuffleConstellation(selectedId)}>
        шафл
      </button>

      <button className="play" title="пробел" onClick={actions.togglePlaying}>
        <svg width="64" height="64" viewBox="-32 -32 64 64">
          <circle className="outer" r="30" />
          <circle className="disc" r="22" />
          {playing ? (
            <g className="glyph">
              <rect x="-6" y="-8" width="4" height="16" />
              <rect x="2" y="-8" width="4" height="16" />
            </g>
          ) : (
            <path className="glyph" d="M -5 -9 L 9 0 L -5 9 Z" />
          )}
        </svg>
      </button>

      <span className="tempo" title="тянуть вверх и вниз" {...drag}>
        {bpm}
        <small>ударов в минуту</small>
      </span>

      <button className="action" onClick={() => actions.clearConstellation(selectedId)}>
        стереть
      </button>
    </section>
  )
}
