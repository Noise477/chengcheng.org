const sources = ['https://cdn.jsdelivr.net/npm/', 'https://unpkg.com/']
const opencv = '@techstark/opencv-js@4.11.0-release.1/dist/'
const pdfium = '@hyzyla/pdfium@3.0.1/dist/'

async function download(path, integrity) {
  for (const base of sources) {
    try {
      const response = await fetch(base + path, {
        integrity, credentials: 'omit', referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(36000)
      })
      if (response.ok) return await response.arrayBuffer()
    } catch {
      // Retry the next mirror with the same integrity check.
    }
  }
  throw new Error('Cannot load or verify ' + path.split('/').pop() +
    '. Check access to cdn.jsdelivr.net or unpkg.com, then click Process again.')
}

// OpenCV.js expects a CommonJS module even when loaded via import().
async function importVerified(bytes, commonJS = false) {
  const parts = commonJS
    ? ['const module = { exports: {} };\n', bytes, '\nexport default module.exports;']
    : [bytes]
  const url = URL.createObjectURL(new Blob(parts, { type: 'text/javascript' }))
  try { return await import(url) }
  finally { URL.revokeObjectURL(url) }
}

async function loadOpenCV() {
  const js = await download(opencv + 'opencv.js',
    'sha384-oavEdO4ZHMHZLyB8LRX8Vmsn9BuESS2RmefVDvsZOcvAlEtuRiiUj4CZGMEL1fPU')
  return (await importVerified(js, true)).default
}

async function loadPDFium() {
  const js = await download(pdfium + 'index.esm.browser.js',
    'sha384-kIDTE3TQgq9IZbOQuLiQ+1IQDKTI/pE/5CHUbvVNDJHqySIVIRf60L5Njq3FTm5B')
  return (await importVerified(js)).PDFiumLibrary
}

const [cv, PDFiumLibrary, binary] = await Promise.all([
  loadOpenCV(),
  loadPDFium(),
  download(pdfium + 'pdfium.wasm',
    'sha384-7rXNLLa7n9b0EkaUUi88weHakRWieDETcDFHIDi3Jzt92zrudI31HoaSeZzGamuj')
])
export { cv, PDFiumLibrary }
export const wasmBinary = new Uint8Array(binary)
