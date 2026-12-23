// SPDX-License-Identifier: MIT
import { initOpenCV } from './engines.js'
import { recognize } from './recognize.js'

export async function readRaster(raster) {
  const result = recognize(raster)
  if (result.issue) return result
  try {
    const { data, width, height } = result.image
    const canvas = new OffscreenCanvas(width, height)
    canvas.getContext('2d').putImageData(new ImageData(data, width, height), 0, 0)
    result.image = await canvas.convertToBlob({ type: 'image/jpeg', quality: .94 })
    return result
  } catch (error) {
    return { encodingError: error.message || String(error) }
  }
}

function readerCount(pages, bytes) {
  const cores = navigator.hardwareConcurrency || 2
  const memory = navigator.deviceMemory || 4
  if (cores < 4 || memory < 4 || pages < 4) return 1
  const cap = memory < 8 || bytes > 256 * 1024 * 1024 ? 2 : 4
  return Math.min(cap, Math.floor(cores / 2), Math.floor(pages / 2))
}

// Each worker receives the verified OpenCV script once and one raster per request.
function request(worker, message, transfer = []) {
  let timer
  return new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error('Reader timed out.')), 60000)
    worker.onmessage = ({ data }) => data.error ? reject(new Error(data.error)) : resolve(data.result)
    worker.onerror = event => {
      event.preventDefault()
      reject(new Error(event.message || 'Reader unavailable.'))
    }
    worker.onmessageerror = () => reject(new Error('Invalid reader response.'))
    worker.postMessage(message, transfer)
  }).finally(() => {
    clearTimeout(timer)
    worker.onmessage = worker.onerror = worker.onmessageerror = null
  })
}

export function createReaders(script, size) {
  const workers = new Set()
  let local
  const prepare = () => local ??= initOpenCV(script)
  const readLocal = render => readRaster(render())
  function close() {
    for (const worker of workers) worker.terminate()
    workers.clear()
  }
  async function start() {
    const worker = new Worker(self.location.href, { type: 'module' })
    workers.add(worker)
    await request(worker, { script })
    return async render => {
      if (workers.has(worker)) {
        const raster = render()
        try {
          return await request(worker, { raster }, [raster.data.buffer])
        } catch {
          worker.terminate()
          workers.delete(worker)
        }
      }
      // The transferred buffer is detached. Re-render at the same scale.
      await prepare()
      return readLocal(render)
    }
  }
  async function open(pages) {
    const count = readerCount(pages, size)
    if (count > 1) {
      try { return await Promise.all(Array.from({ length: count }, start)) }
      catch { close() }
    }
    await prepare()
    return [readLocal]
  }
  return { open, close }
}
