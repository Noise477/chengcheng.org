import { openArchive } from './archive.js'
import { stem } from './format.js'

async function encode({ data, width, height }) {
  const canvas = new OffscreenCanvas(width, height)
  canvas.getContext('2d').putImageData(new ImageData(data, width, height), 0, 0)
  return canvas.convertToBlob({ type: 'image/jpeg', quality: .94 })
}

async function run({ file, companion }) {
  if (/\.zip$/i.test(file.name)) {
    if (file.size > 1536 * 1024 * 1024 || companion?.size > 16 * 1024 * 1024)
      throw new Error('File too large. Choose a smaller batch.')
    return openArchive(new Uint8Array(await file.arrayBuffer()), file.name, await companion?.text())
  }
  if (!file.size || file.size > 500 * 1024 * 1024) throw new Error('Choose a non-empty PDF up to 500 MB.')
  if (typeof OffscreenCanvas === 'undefined')
    throw new Error('Please open the app in a recent version of Chrome or Edge.')
  const { wasmBinary } = await import('./engines.js')
  const { scanPdf } = await import('./scan.js')
  const bytes = new Uint8Array(await file.arrayBuffer())
  const result = await scanPdf(bytes, {
    wasmBinary, encode, progress: progress => self.postMessage({ progress })
  })
  return { ...result, name: stem(file.name) }
}

self.onmessage = async event => {
  try {
    self.postMessage({ result: await run(event.data) })
  } catch (error) {
    self.postMessage({ error: error.message || String(error) })
  }
}
