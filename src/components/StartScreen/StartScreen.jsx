import classnames from 'classnames'

// Звук в браузере можно включить только по клику, поэтому небо открывается кнопкой
export default function StartScreen({ isHidden, handleStart }) {
  return (
    <div className={classnames('StartScreen', { hidden: isHidden })}>
      <h1>Astra Synth</h1>
      <p className="subheading">звёздный синтезатор</p>
      <button className="enter" onClick={handleStart}>
        <svg width="88" height="88" viewBox="-44 -44 88 88">
          <circle className="outer" r="42" />
          <circle className="disc" r="30" />
          <path className="glyph" d="M -7 -12 L 13 0 L -7 12 Z" />
        </svg>
        <span>открыть небо</span>
      </button>
    </div>
  )
}
