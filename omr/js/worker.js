import { openArchive } from './archive.js'
import { stem } from './format.js'

async function run({ file, companion }) {
  if (/\.zip$/i.test(file.name)) {
    if (file.size > 1536 * 1024 * 1024 || companion?.size > 16 * 1024 * 1024)
      throw new Error('File too large. Choose a smaller batch.')
    return openArchive(new Uint8Array(await file.arrayBuffer()), file.name, await companion?.text())
  }
  if (!file.size || file.size > 500 * 1024 * 1024) throw new Error('Choose a non-empty PDF up to 500 MB.')
  if (typeof OffscreenCanvas === 'undefined')
    throw new Error('Please open the app in a recent version of Chrome or Edge.')
  const [engines, { scanPdf }, { createReaders }, buffer] = await Promise.all([
    import('./engines.js').then(module => module.loadEngines()),
    import('./scan.js'), import('./readers.js'), file.arrayBuffer()
  ])
  const readers = createReaders(engines.openCV, file.size)
  try {
    const result = await scanPdf(new Uint8Array(buffer), {
      ...engines, openReaders: readers.open, progress: progress => self.postMessage({ progress })
    })
    return { ...result, name: stem(file.name) }
  } finally { readers.close() }
}

self.onmessage = async event => {
  try {
    const { script, raster } = event.data
    if (script) {
      const { initOpenCV } = await import('./engines.js')
      await initOpenCV(script)
      self.postMessage({ ready: true })
    } else if (raster) {
      const { readRaster } = await import('./readers.js')
      self.postMessage({ result: await readRaster(raster) })
    } else self.postMessage({ result: await run(event.data) })
  } catch (error) {
    self.postMessage({ error: error.message || String(error) })
  }
}
