// The batch baseline is frozen before editing. Errors and missing images
// have no votes, even when the unreadable sheet is the last one.
function mode(values) {
  const counts = new Map()
  let max = 0, best = null
  for (const value of values) {
    const key = JSON.stringify(value), count = (counts.get(key) || 0) + 1
    counts.set(key, count)
    if (count > max) { best = value; max = count }
  }
  return best
}

function range(answers) {
  const first = answers.findIndex(Boolean)
  if (first < 0) return null
  const bits = answers.reduce((a, b) => a | b, 0)
  return { questions: [first, answers.findLastIndex(Boolean)],
    options: [31 - Math.clz32(bits & -bits), 31 - Math.clz32(bits)] }
}

export function baseline({ sheets, images }) {
  const valid = sheets.filter((s,i) => !s.error && images[i])
  const ranges = valid.map(s => range(s.answers)).filter(Boolean)
  return { count: mode(valid.map(s => s.answers.filter(Boolean).length)),
    questions: mode(ranges.map(x => x.questions)), options: mode(ranges.map(x => x.options)) }
}

export function assess(sheet, image, base, roster) {
  if (sheet.error || !image) return { flagged: true, unavailable: sheet.error || 'The page image is missing.' }
  const id = sheet.id.trim()
  const idIssue = !/^\d+$/.test(id) ? 'Missing or interrupted ID'
    : roster.size && !roster.has(id) ? 'ID not found in roster' : ''
  const versionIssue = !/^\d{12}$/.test(sheet.version)
  const count = sheet.answers.filter(Boolean).length
  const countIssue = base.count != null && count !== base.count
  const allowed = base.options ? (2 << base.options[1]) - (1 << base.options[0]) : 63
  const questions = []
  sheet.answers.forEach((bits, i) => {
    const inRange = base.questions && i >= base.questions[0] && i <= base.questions[1]
    if ((bits & (bits - 1)) || (bits & ~allowed) || (base.questions && inRange !== Boolean(bits)))
      questions.push(i + 1)
  })
  const flagged = Boolean(idIssue || versionIssue || countIssue || questions.length)
  return { idIssue, versionIssue, count, countIssue, questions, flagged }
}

export function readRoster(text) {
  const roster = new Map()
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue
    const [id, ...name] = line.trim().split(/\s+/)
    if (!/^\d{1,18}$/.test(id)) throw new Error('Each roster line must start with a 1–18 digit student ID.')
    roster.set(id, name.join(' '))
  }
  if (!roster.size) throw new Error('The roster is empty.')
  return roster
}

function oneExtra(long, short) {
  if (long.length !== short.length + 1) return false
  let i = 0
  while (i < short.length && long[i] === short[i]) i++
  return long.slice(i+1) === short.slice(i)
}

function similar(a,b) {
  if (a.replace(/^0+/, '') === b || a.replace(/0+$/, '') === b) return true
  if (a.length !== b.length) return oneExtra(a,b) || oneExtra(b,a)
  const diff = []
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff.push(i)
  const [i,j] = diff
  if (diff.length === 1) return Math.abs(Number(a[i]) - Number(b[i])) === 1
  return diff.length === 2 && j === i+1 && a[i] === b[j] && a[j] === b[i]
}

// Suggestions require a click. Never assign an ambiguous ID automatically.
export function suggest(raw, roster) {
  const id = raw.replaceAll(' ', '')
  if (!id || !roster.size) return null
  if (roster.has(id)) return id
  let match = null
  for (const candidate of roster.keys()) {
    if (!similar(id, candidate)) continue
    if (match) return null
    match = candidate
  }
  return match
}
