// SH records contain significant spaces, including leading spaces and zeros.
export function parseLine(line) {
  if (line.startsWith('#')) return { error: line }
  if (!/^[ 0-9]{18} [ 0-9]{12} (?:[0-5][0-9]|6[0-3]){80}$/.test(line))
    throw new Error('Expected a 192-character OMR record or a # error line.')
  return { id: line.slice(0, 18), version: line.slice(19, 31),
    answers: line.slice(32).match(/../g).map(Number) }
}

export function formatLine(sheet) {
  if (sheet.error) return sheet.error
  return sheet.id + ' ' + sheet.version + ' ' + sheet.answers.map(n => String(n).padStart(2, '0')).join('')
}

export function parseResults(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r\n?|\n/)
  while (lines.at(-1) === '') lines.pop()
  if (!lines.length) throw new Error('The results file is empty.')
  return lines.map((line, i) => {
    try { return parseLine(line) }
    catch (e) { throw new Error('Invalid line ' + (i+1) + '. ' + e.message) }
  })
}
export const resultText = sheets => sheets.map(formatLine).join('\r\n')
export const imageName = i => String(i).padStart(6, '0') + '.jpg'
export const stem = name => name.split(/[\\/]/).pop().replace(/\.[^.]+$/, '').replace(/[<>:"|?*\x00-\x1f]/g, '_') || 'results'
