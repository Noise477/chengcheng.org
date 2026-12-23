import { renderPage } from './pdf-render.js'
import { NO_CORNERS } from './recognize.js'

export const LIMIT = 500 * 1024 * 1024
const SCALES = [3, 2.5, 2.7, 3.3, 3.5, 4]

async function readPage(page, read, progress) {
  let issue = NO_CORNERS
  for (const [i,scale] of SCALES.entries()) {
    if (i) progress(i+1)
    try {
      const result = await read(() => renderPage(page,scale))
      if (result.sheet || result.encodingError) return result
      issue = result.issue
    } catch (e) {
      issue = 'System processing exception: ' + String(e.message || e).replace(/[\r\n]+/g,' ').slice(0,220)
    }
  }
  return { issue }
}

export async function scanPdf(bytes, { PDFiumLibrary, wasmBinary, openReaders, progress }) {
  if (!bytes.length || bytes.length > LIMIT) throw new Error('Choose a non-empty PDF up to 500 MB.')
  const library = await PDFiumLibrary.init({ wasmBinary })
  let doc
  try {
    doc = await library.loadDocument(bytes)
    const total = doc.getPageCount()
    if (!total || total > 65534) throw new Error('PDF must contain 1 to 65,534 pages.')
    const sheets = [], images = [], grids = []
    progress({ index: 0, total })
    const readers = await openReaders(total)
    let next = 0, completed = 0
    async function scan(i, read) {
      let page
      try {
        page = doc.getPage(i)
        const result = await readPage(page, read, attempt =>
          progress({ index: completed, total, attempt, page: i+1 }))
        if (result.encodingError) throw new Error(result.encodingError)
        if (result.issue) sheets[i] = { error: '# Error on page ' + (i+1) + ': ' + result.issue }
        else {
          images[i] = result.image
          grids[i] = result.grid
          sheets[i] = result.sheet
        }
      } catch (e) {
        const message = String(e.message || e).replace(/[\r\n]+/g, ' ').slice(0, 220)
        sheets[i] = { error: '# Error processing page ' + (i+1) + ': ' + message }
      } finally {
        page?.close()
      }
    }
    // Each reader holds at most one page. Store by PDF index, even on retries.
    await Promise.all(readers.map(async read => {
      while (next < total) {
        await scan(next++, read)
        progress({ index: ++completed, total })
      }
    }))
    return { sheets, images, grids }
  } finally {
    doc?.destroy()
    library.destroy()
  }
}
