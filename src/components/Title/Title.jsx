const ordinals = ['первая', 'вторая', 'третья', 'четвёртая', 'пятая']

// Название сверху по центру, как заглавие гравюры. Под ним текущая ночь и её имя
export default function Title({ night, nightIndex }) {
  return (
    <header className="Title clearing">
      <h1>Astra Synth</h1>
      <p className="subheading">
        ночь {ordinals[nightIndex]}, {night.title}
      </p>
    </header>
  )
}
