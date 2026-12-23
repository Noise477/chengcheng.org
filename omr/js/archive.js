import { Zip, ZipPassThrough, unzipSync, strToU8, strFromU8 } from '../vendor/fflate.js'
import { imageName, parseResults, resultText, stem } from './format.js'

const MAX_TEXT = 16 * 1024 * 1024
const MAX_ARCHIVE = 1536 * 1024 * 1024

// Feed JPEG chunks directly into the nested ZIP. Avoid building an additional
// full copy of the image archive in memory. The original CLI used a flat ZIP.
export async function makeArchive({ sheets, images, name }, flat = false) {
  const chunks = []
  let size = 0
  let jpegBytes, sourceBlob
  const capture = (err, data) => {
    if (err) throw err
    size += data.length
    if (size > MAX_ARCHIVE) throw new Error('Result archive too large. Split this batch into smaller PDFs.')
    // ZipPassThrough returns the same chunk. Retain the original Blob so
    // a long batch does not need a second in-memory copy of every JPEG.
    chunks.push(data === jpegBytes && sourceBlob ? sourceBlob : data)
  }
  const outer = new Zip(capture)
  let inner = outer
  if (!flat) {
    const txt = new ZipPassThrough(name + '.txt')
    outer.add(txt)
    txt.push(strToU8(resultText(sheets)), true)
    const files = new ZipPassThrough(name + '.zip')
    outer.add(files)
    inner = new Zip((err, chunk, final) => {
      if (err) throw err
      files.push(chunk, final)
    })
  }
  for (let i = 0; i < sheets.length; i++) {
    if (!images[i]) continue
    const jpg = new ZipPassThrough(imageName(i))
    inner.add(jpg)
    sourceBlob = images[i] instanceof Blob ? images[i] : null
    jpegBytes = sourceBlob ? new Uint8Array(await sourceBlob.arrayBuffer()) : images[i]
    jpg.push(jpegBytes, true)
    jpegBytes = sourceBlob = null
  }
  inner.end()
  if (!flat) outer.end()
  return new Blob(chunks, { type: 'application/zip' })
}

function extract(bytes, imagesOnly = false) {
  const names = new Set()
  let total = 0
  return unzipSync(bytes, { filter({ name, size, originalSize }) {
    if (name.startsWith('__MACOSX/') || /(^|\/)\._/.test(name)) return false
    const jpeg = /(?:^|\/)\d{1,6}\.jpe?g$/i.test(name)
    const txt = /\.txt$/i.test(name)
    if (!jpeg && (imagesOnly || !(txt || /\.zip$/i.test(name)))) return false
    if (names.has(name)) throw new Error('Duplicate archive entry.')
    names.add(name)
    const limit = jpeg ? 32 * 1024 * 1024 : txt ? MAX_TEXT : MAX_ARCHIVE
    const amount = Math.max(size, originalSize)
    total += amount
    if (amount > limit || total > MAX_ARCHIVE) throw new Error('Archive exceeds the size limit.')
    return true
  } })
}

export function openArchive(bytes, fileName, companionText) {
  if (!bytes.length || bytes.length > MAX_ARCHIVE) throw new Error('Invalid or oversized ZIP file.')
  const outer = extract(bytes)
  const keys = Object.keys(outer)
  const texts = keys.filter(k => /\.txt$/i.test(k)), zips = keys.filter(k => /\.zip$/i.test(k))
  if (texts.length > 1 || zips.length > 1) throw new Error('Select one results archive at a time.')
  if (!texts.length && companionText == null) throw new Error('This image ZIP needs its matching results TXT.')
  const text = texts.length ? strFromU8(outer[texts[0]]) : companionText
  const sheets = parseResults(text)
  if (sheets.length > 65534) throw new Error('Too many pages.')
  const entries = zips.length ? extract(outer[zips[0]], true) : outer
  const images = []
  for (const [key, jpg] of Object.entries(entries)) {
    const m = key.match(/(?:^|\/)(\d{1,6})\.jpe?g$/i)
    if (!m) continue
    const i = Number(m[1])
    if (i >= sheets.length || images[i]) throw new Error('Image numbers do not match the TXT rows.')
    if (jpg[0] !== 255 || jpg[1] !== 216) throw new Error('Invalid JPEG on page ' + (i+1) + '.')
    images[i] = new Blob([jpg], { type: 'image/jpeg' })
  }
  return { name: stem(texts[0] || fileName), sheets, images, grids: [] }
}
