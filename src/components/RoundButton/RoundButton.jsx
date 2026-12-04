import classnames from 'classnames'

// Маленькая круглая кнопка, как обведённая буква на чертеже
export default function RoundButton({ text, title, isActive, handleClick }) {
  const classes = classnames('RoundButton', { active: isActive })

  return (
    <button className={classes} title={title} onClick={handleClick}>
      {text}
    </button>
  )
}
