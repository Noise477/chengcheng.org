import { renderPage } from './pdf-render.js'
import { PDFiumLibrary } from './engines.js'
import { NO_CORNERS, recognize } from './recognize.js'

export const LIMIT = 500 * 1024 * 1024
const SCALES = [3, 2.5, 2.7, 3.3, 3.5, 4]

async function readPage(page, progress) {
  let issue = NO_CORNERS
  for (const [i,scale] of SCALES.entries()) {
    progress(i+1)
    try {
      const result = await recognize(renderPage(page,scale))
      if (result.sheet) return result
      issue = result.issue
    } catch (e) {
      issue = 'System processing exception: ' + String(e.message || e).replace(/[\r\n]+/g,' ').slice(0,220)
    }
  }
  return { issue }
}

// Both the local web worker and optional Node adapters use this pipeline.
// Only one page of uncompressed pixel data is needed at a time.
export async function scanPdf(bytes, { wasmBinary, encode, progress = () => {}, signal }) {
  if (!bytes.length || bytes.length > LIMIT) throw new Error('Choose a non-empty PDF up to 500 MB.')
  const library = await PDFiumLibrary.init({ wasmBinary })
  let doc
  try {
    doc = await library.loadDocument(bytes)
    const total = doc.getPageCount()
    if (!total || total > 65534) throw new Error('PDF must contain 1 to 65,534 pages.')
    const sheets = [], images = [], grids = []
    for (let i = 0; i < total; i++) {
      signal?.throwIfAborted()
      let page
      try {
        page = doc.getPage(i)
        const result = await readPage(page, attempt => progress({ index: i, total, attempt }))
        if (result.issue) sheets.push({ error: '# Error on page ' + (i+1) + ': ' + result.issue })
        else {
          images[i] = await encode(result.image)
          grids[i] = result.grid
          sheets.push(result.sheet)
        }
      } catch (e) {
        const message = String(e.message || e).replace(/[\r\n]+/g, ' ').slice(0, 220)
        sheets.push({ error: '# Error processing page ' + (i+1) + ': ' + message })
      } finally {
        page?.close()
      }
    }
    return { sheets, images, grids }
  } finally {
    doc?.destroy()
    library.destroy()
  }
}
