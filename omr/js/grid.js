// Calibration marks are measured on each image. These nominal coordinates
// also align the editor on archives that only store a JPEG and fixed-width text.
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
export function template(right = 1536) {
  return {
    digitX: range(30, i => i < 18 ? right - 682.6 - (17-i)*45.5 : right - 86 - (29-i)*45.5),
    digitY: range(10, i => 187.5 + i*43.25),
    answerX: range(24, i => 151 + Math.floor(i/6)*348.3 + i%6*45.5),
    answerY: range(20, i => 937.5 + i*43.28)
  }
}

export function eachCell(grid, visit) {
  grid.digitX.forEach((x, col) => grid.digitY.forEach((y, row) =>
    visit(x, y, col < 18 ? 'id' : 'version', col < 18 ? col : col - 18, row)))
  grid.answerX.forEach((x, col) => grid.answerY.forEach((y, row) =>
    visit(x, y, 'answers', Math.floor(col / 6) * 20 + row, col % 6)))
}

export function toggle(sheet, field, index, value) {
  if (field === 'answers') sheet.answers[index] ^= 1 << value
  else {
    const digits = [...sheet[field]]
    digits[index] = digits[index] === String(value) ? ' ' : String(value)
    sheet[field] = digits.join('')
  }
}
