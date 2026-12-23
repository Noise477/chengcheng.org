// Mirror PdfReader.RenderPageToMat. PDFium's ordinary render({ scale })
// stretches to integer bounds. The C# reader applies a floating-point
// matrix to the original page and clips it to truncated pixel bounds.
export function renderPage(page, scale) {
  const pdf = page.module
  const { malloc, free } = pdf.wasmExports
  const params = malloc(48)
  if (!params) throw new Error('Could not allocate PDFium parameters.')
  let bitmap = 0
  try {
    if (!pdf._FPDF_GetPageSizeByIndexF(page.documentIdx, page.number, params))
      throw new Error('Cannot read PDF page size.')
    const f = new Float32Array(pdf.HEAPU8.buffer, params, 12)
    scale = Math.fround(scale)
    const width = Math.trunc(Math.fround(f[0] * scale))
    const height = Math.trunc(Math.fround(f[1] * scale))
    if (width < 1 || height < 1 || width * height > 33554432)
      throw new Error('Page dimensions exceed the local rendering limit.')
    // FS_MATRIX followed by FS_RECTF (left, top, right, bottom).
    // PDFium 134 in the C# project builds its page matrix with integer
    // point dimensions. Compensate for the newer WASM renderer using
    // fractional dimensions, without changing the output bitmap size.
    const sx = Math.fround(Math.trunc(f[0]) / f[0]) * scale
    const sy = Math.fround(Math.trunc(f[1]) / f[1]) * scale
    f.set([sx,0,0,sy,0,0, 0,height,width,0], 2)
    bitmap = pdf._FPDFBitmap_CreateEx(width, height, 4, 0, 0)
    if (!bitmap) throw new Error('Could not allocate PDFium bitmap.')
    pdf._FPDFBitmap_FillRect(bitmap, 0, 0, width, height, 0xffffffff)
    pdf._FPDF_RenderPageBitmapWithMatrix(bitmap, page.pageIdx, params+8, params+32, 1)
    const start = pdf._FPDFBitmap_GetBuffer(bitmap)
    const stride = pdf._FPDFBitmap_GetStride(bitmap)
    if (stride !== width * 4 || !start) throw new Error('Invalid PDFium BGRA buffer.')
    return { width, height, bgra: true, data: pdf.HEAPU8.slice(start, start + stride*height) }
  } finally {
    if (bitmap) pdf._FPDFBitmap_Destroy(bitmap)
    free(params)
  }
}
