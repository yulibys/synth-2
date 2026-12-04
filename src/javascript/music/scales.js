// Лады ночей. Кольцо карты это ступень лада: чем дальше от горизонта, тем выше нота

const modes = {
  aeolian: { title: 'эолийский', steps: [0, 2, 3, 5, 7, 8, 10] },
  dorian: { title: 'дорийский', steps: [0, 2, 3, 5, 7, 9, 10] },
  ionian: { title: 'ионийский', steps: [0, 2, 4, 5, 7, 9, 11] },
  lydian: { title: 'лидийский', steps: [0, 2, 4, 6, 7, 9, 11] },
  phrygian: { title: 'фригийский', steps: [0, 1, 3, 5, 7, 8, 10] }
}

const noteNames = ['до', 'до♯', 'ре', 'ре♯', 'ми', 'фа', 'фа♯', 'соль', 'соль♯', 'ля', 'ля♯', 'си']

function getMidi(mode, root, ring, octave = 0) {
  const { steps } = modes[mode] || modes.aeolian
  const degree = ring - 1
  const shift = Math.floor(degree / steps.length)
  const index = ((degree % steps.length) + steps.length) % steps.length

  return root + steps[index] + 12 * (shift + octave)
}

function getNoteName(midi) {
  return noteNames[((midi % 12) + 12) % 12]
}

export { modes, getMidi, getNoteName }
