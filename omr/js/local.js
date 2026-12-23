// SPDX-License-Identifier: MIT
// Generated local-file entry. Edit the original JS modules, then rebuild.
// The zip implementation is fflate (MIT). See licenses.txt.
(() => {
  function runWorker() {
    let url
    function childURL() {
      return url ??= URL.createObjectURL(new Blob(
        ['(',runWorker.toString(),')()'], { type:'text/javascript' }
      ))
    }
    function craftInvokerFunction(humanName,argTypes,classType,invoke,fn,isAsync) {
  if (isAsync) throw new Error('Async OpenCV bindings are unsupported.')
  const method = argTypes[1] !== null && classType !== null
  const stack = usesDestructorStack(argTypes)
  const returns = argTypes[0].name !== 'void'
  return createNamedFunction(humanName,function (...args) {
    if (args.length !== argTypes.length - 2) throwBindingError('Invalid argument count for ' + humanName)
    const destructors = stack ? [] : null
    const wired = []
    if (method) wired.push(argTypes[1].toWireType(destructors,this))
    for (let i=0; i<args.length; i++) wired.push(argTypes[i+2].toWireType(destructors,args[i]))
    const value = invoke(fn,...wired)
    if (stack) runDestructors(destructors)
    else for (let i=0; i<wired.length; i++) {
      const type = argTypes[i + (method ? 1 : 2)]
      if (type.destructorFunction !== null) type.destructorFunction(wired[i])
    }
    if (returns) return argTypes[0].fromWireType(value)
  })
}
function methodCaller(argCount,argTypes,kind) {
  const types = emval_lookupTypes(argCount,argTypes)
  const result = types.shift()
  return emval_addMethodCaller(function (obj,fn,destructors,ptr) {
    const args = []
    for (const t of types) {
      args.push(t.readValueFromPointer(ptr))
      ptr += t.argPackAdvance
    }
    const value = kind === 1 ? new fn(...args) : fn.apply(obj,args)
    if (!result.isVoid) return emval_returnValue(result,destructors,value)
  })
}
function adaptBindings(bytes) {
  const source = new TextDecoder().decode(bytes)
  const adapted = source
    .replace(/function newFunc\(constructor,argumentList\)[\s\S]*?(?=var heap32VectorToArray=)/,
      () => String(craftInvokerFunction))
    .replace(/var __emval_get_method_caller=[\s\S]*?(?=;var __emval_)/,
      () => 'var __emval_get_method_caller=' + methodCaller)
  if (!adapted.includes('function methodCaller(') || adapted.includes('newFunc(Function,'))
    throw new Error('Unsupported OpenCV.js bindings.')
  return adapted
}
    var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err2) => function __init() {
  if (err2) throw err2[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err2 = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// js/engines.js
var engines_exports = {};
__export(engines_exports, {
  cv: () => cv,
  initOpenCV: () => initOpenCV,
  loadEngines: () => loadEngines
});
async function download(path, integrity) {
  for (const base of sources) {
    try {
      const response = await fetch(base + path, {
        integrity,
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(36e3)
      });
      if (response.ok) return await response.arrayBuffer();
    } catch {
    }
  }
  throw new Error("Cannot load or verify " + path.split("/").pop() + ". Check access to cdn.jsdelivr.net or unpkg.com, then click Process again.");
}
function verifiedScript(bytes, commonJS = false) {
  const parts = commonJS ? ["const module = { exports: {} };\n", bytes, "\nexport default module.exports;"] : [bytes];
  return new Blob(parts, { type: "text/javascript" });
}
async function importScript(script) {
  const url = URL.createObjectURL(script);
  try {
    return await import(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}
async function loadOpenCV() {
  const js = await download(
    opencv + "opencv.js",
    "sha384-oavEdO4ZHMHZLyB8LRX8Vmsn9BuESS2RmefVDvsZOcvAlEtuRiiUj4CZGMEL1fPU"
  );
  return verifiedScript(adaptBindings(js), true);
}
async function loadPDFium() {
  const js = await download(
    pdfium + "index.esm.browser.js",
    "sha384-kIDTE3TQgq9IZbOQuLiQ+1IQDKTI/pE/5CHUbvVNDJHqySIVIRf60L5Njq3FTm5B"
  );
  return (await importScript(verifiedScript(js))).PDFiumLibrary;
}
async function initOpenCV(script) {
  cv = await (await importScript(script)).default;
}
async function loadEngines() {
  const [openCV, PDFiumLibrary, binary] = await Promise.all([
    loadOpenCV(),
    loadPDFium(),
    download(
      pdfium + "pdfium.wasm",
      "sha384-7rXNLLa7n9b0EkaUUi88weHakRWieDETcDFHIDi3Jzt92zrudI31HoaSeZzGamuj"
    )
  ]);
  return { openCV, PDFiumLibrary, wasmBinary: new Uint8Array(binary) };
}
var sources, opencv, pdfium, cv;
var init_engines = __esm({
  "js/engines.js"() {
    sources = ["https://cdn.jsdelivr.net/npm/", "https://unpkg.com/"];
    opencv = "@techstark/opencv-js@4.11.0-release.1/dist/";
    pdfium = "@hyzyla/pdfium@3.0.1/dist/";
  }
});

// js/pdf-render.js
function renderPage(page, scale) {
  const pdf = page.module;
  const { malloc, free } = pdf.wasmExports;
  const params = malloc(48);
  if (!params) throw new Error("Could not allocate PDFium parameters.");
  let bitmap = 0;
  try {
    if (!pdf._FPDF_GetPageSizeByIndexF(page.documentIdx, page.number, params))
      throw new Error("Cannot read PDF page size.");
    const f = new Float32Array(pdf.HEAPU8.buffer, params, 12);
    scale = Math.fround(scale);
    const width2 = Math.trunc(Math.fround(f[0] * scale));
    const height2 = Math.trunc(Math.fround(f[1] * scale));
    if (width2 < 1 || height2 < 1 || width2 * height2 > 33554432)
      throw new Error("Page dimensions exceed the local rendering limit.");
    const sx = Math.fround(Math.trunc(f[0]) / f[0]) * scale;
    const sy = Math.fround(Math.trunc(f[1]) / f[1]) * scale;
    f.set([sx, 0, 0, sy, 0, 0, 0, height2, width2, 0], 2);
    bitmap = pdf._FPDFBitmap_CreateEx(width2, height2, 4, 0, 0);
    if (!bitmap) throw new Error("Could not allocate PDFium bitmap.");
    pdf._FPDFBitmap_FillRect(bitmap, 0, 0, width2, height2, 4294967295);
    pdf._FPDF_RenderPageBitmapWithMatrix(bitmap, page.pageIdx, params + 8, params + 32, 1);
    const start = pdf._FPDFBitmap_GetBuffer(bitmap);
    const stride = pdf._FPDFBitmap_GetStride(bitmap);
    if (stride !== width2 * 4 || !start) throw new Error("Invalid PDFium BGRA buffer.");
    return { width: width2, height: height2, bgra: true, data: pdf.HEAPU8.slice(start, start + stride * height2) };
  } finally {
    if (bitmap) pdf._FPDFBitmap_Destroy(bitmap);
    free(params);
  }
}
var init_pdf_render = __esm({
  "js/pdf-render.js"() {
  }
});

// js/grid.js
function template(right = 1536) {
  return {
    digitX: range(30, (i2) => i2 < 18 ? right - 682.6 - (17 - i2) * 45.5 : right - 86 - (29 - i2) * 45.5),
    digitY: range(10, (i2) => 187.5 + i2 * 43.25),
    answerX: range(24, (i2) => 151 + Math.floor(i2 / 6) * 348.3 + i2 % 6 * 45.5),
    answerY: range(20, (i2) => 937.5 + i2 * 43.28)
  };
}
var range;
var init_grid = __esm({
  "js/grid.js"() {
    range = (n, fn) => Array.from({ length: n }, (_, i2) => fn(i2));
  }
});

// js/registration.js
function polygon(coords) {
  const count = coords.length / 2;
  if (count !== 4 && count !== 6) return;
  const points = [];
  for (let i2 = 0; i2 < coords.length; i2 += 2) points.push([coords[i2], coords[i2 + 1]]);
  const sides = points.map((p, i2) => subtract(points[(i2 + 1) % count], p));
  const lengths = sides.map((d) => Math.sqrt(size2(d)));
  for (let k = 0; k < count; k++) {
    const j = (k + 1) % count;
    const [a, b] = sides[k], [c, d] = sides[j];
    const dot = Math.abs(a * c + b * d);
    const scale = lengths[k] * lengths[j];
    if (!scale || Math.round(1e4 * dot / scale) > 1e4 * maxCos) return;
  }
  return { points, lengths };
}
function markers(cv2, edges, keep) {
  const paths = keep(new cv2.MatVector());
  const simplified = keep(new cv2.Mat());
  const squares = [], notches = [];
  cv2.findContours(edges, paths, keep(new cv2.Mat()), cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE);
  for (let n = 0; n < paths.size(); n++) {
    const path = paths.get(n);
    try {
      const epsilon = cv2.arcLength(path, true) / 20;
      cv2.approxPolyDP(path, simplified, epsilon, true);
      if (simplified.rows !== 4 && simplified.rows !== 6) continue;
      const candidate = polygon(simplified.data32S);
      if (!candidate) continue;
      if (candidate.points.length === 4) squares.push(candidate);
      else notches.push(candidate);
    } finally {
      path.delete();
    }
  }
  return { squares, notches };
}
function axes({ points, lengths }) {
  const longest = [...lengths].sort((a, b) => b - a);
  const joint = lengths.findIndex((length, i2) => length >= longest[1] && lengths[i2 + 1] >= longest[1]);
  if (joint < 0) return;
  const unit = (longest[0] / 2 + longest[1] / 2 + longest.slice(2).reduce((a, b) => a + b)) / 6;
  if (!longest.every((length, i2) => insideBand(length, unit * (i2 < 2 ? 2 : 1)))) return;
  const origin = points[joint + 1];
  const v = subtract(points[joint], origin);
  const u = subtract(points[(joint + 5) % 6], points[joint]);
  const area = cross(u, v);
  if (!area) return;
  return { origin, unit, locate(center) {
    const delta = subtract(center, origin);
    return [Math.trunc(cross(delta, v) / area), Math.trunc(cross(u, delta) / area)];
  } };
}
function centerOf(points) {
  return [0, 1].map((axis) => {
    const values = points.map((p) => p[axis]);
    return Math.floor((Math.min(...values) + Math.max(...values)) / 2);
  });
}
function outside(points, center) {
  let best, score = -1;
  for (const p of points) {
    const radius = size2(subtract(p, center));
    if (radius >= score) {
      best = p;
      score = radius;
    }
  }
  return best;
}
function sheetFrame(cv2, edges, keep) {
  const { squares, notches } = markers(cv2, edges, keep);
  const targets = [[40, 0.5], [40, 32], [0.5, 32]];
  for (const notch of notches) {
    const basis = axes(notch);
    if (!basis) continue;
    const hits = /* @__PURE__ */ new Map();
    for (const square of squares) {
      if (!square.lengths.every((v) => insideBand(v, basis.unit))) continue;
      const [x2, y] = basis.locate(centerOf(square.points));
      const slot = targets.findIndex(([u, v]) => Math.max(Math.abs(u - x2), Math.abs(v - y)) < 12);
      if (slot < 0 || hits.has(slot)) continue;
      hits.set(slot, square.points);
      if (hits.size === 3) {
        const a = basis.origin;
        const c = outside(hits.get(1), a);
        const mid = centerOf([a, c]);
        return [a, outside(hits.get(0), mid), c, outside(hits.get(2), mid)];
      }
    }
  }
  return null;
}
var tolerance, insideBand, subtract, cross, size2, maxCos;
var init_registration = __esm({
  "js/registration.js"() {
    tolerance = 0.15;
    insideBand = (v, unit) => Math.abs(v - unit) <= tolerance * unit;
    subtract = ([x2, y], [u, v]) => [x2 - u, y - v];
    cross = ([x2, y], [u, v]) => x2 * v - y * u;
    size2 = ([x2, y]) => x2 * x2 + y * y;
    maxCos = Math.sin(tolerance * Math.PI / 2);
  }
});

// js/marks.js
function sampleSheet(cv2, page, grid, keep) {
  const paper = keep(new cv2.Mat());
  const sums = keep(new cv2.Mat());
  const kernel = keep(cv2.getStructuringElement(cv2.MORPH_RECT, new cv2.Size(3, 3)));
  cv2.dilate(page, paper, kernel);
  cv2.integral(paper, sums, cv2.CV_32S);
  const width2 = page.cols;
  const stride = sums.cols;
  const data = sums.data32S;
  function collect(columns, rows, start, end) {
    return rows.map((cy) => {
      const top = Math.min(end - 1, Math.max(start, cy - 18));
      const bottom = Math.min(end, top + 36);
      return columns.map((cx) => {
        const left = Math.min(width2 - 1, Math.max(0, cx - 18));
        const right = Math.min(left + 36, width2);
        const total = data[bottom * stride + right] + data[top * stride + left] - data[top * stride + right] - data[bottom * stride + left];
        const pixels = (right - left) * (bottom - top);
        return 1 - total * (1 / pixels) / 255;
      });
    });
  }
  const numbers = collect(grid.digitX, grid.digitY, 100, 620);
  const choices = collect(grid.answerX, grid.answerY, 920, page.rows);
  return classify(numbers, choices);
}
function digitThreshold(samples) {
  const list = samples.slice().sort((x2, y) => x2 - y);
  const lower = list[Math.floor(list.length / 4)];
  const upper = list[Math.floor(3 * list.length / 4)];
  return Math.min(0.45, upper + (upper - lower) * 1.5);
}
function answerThreshold(samples) {
  const count = samples.length;
  let average = 0, squaredError = 0;
  for (const value of samples) average += value;
  average /= count;
  for (const value of samples) squaredError += (value - average) ** 2;
  return Math.max(0.1, average + 2 * Math.sqrt(squaredError / count));
}
function classify(numbers, choices) {
  function numberField(start, end) {
    const cutoff2 = digitThreshold(numbers.flatMap((row) => row.slice(start, end)));
    let text = "";
    for (let col = start; col < end; col++) {
      const digit = numbers.findLastIndex((row) => row[col] > cutoff2);
      text += digit < 0 ? " " : String(digit);
    }
    return text;
  }
  const cutoff = answerThreshold(choices.flat());
  const answers = Array.from({ length: 80 }, (_, index) => {
    const offset = Math.floor(index / 20) * 6;
    const row = choices[index % 20];
    let bits2 = 0;
    for (let bit = 0; bit < 6; bit++) {
      if (row[offset + bit] > cutoff) bits2 |= 1 << bit;
    }
    return bits2;
  });
  return { id: numberField(0, 18), version: numberField(18, 30), answers };
}
var init_marks = __esm({
  "js/marks.js"() {
  }
});

// js/recognize.js
function nearestEven(x2) {
  const integer = Math.floor(x2);
  return x2 - integer === 0.5 && integer % 2 === 0 ? integer : Math.round(x2);
}
function edgeDots(plane, y0, y1, keep) {
  const strip = keep(plane.roi(new cv.Rect(0, y0, width, y1 - y0)));
  const centers = keep(new cv.Mat());
  cv.HoughCircles(strip, centers, cv.HOUGH_GRADIENT, 1, 20, 100, 20, 10, 50);
  const v = centers.data32F;
  if (!v.length) return null;
  let right = 0, bottom = 0;
  for (let p = 3; p < v.length; p += 3) {
    if (v[p] > v[right]) right = p;
    if (v[p + 1] > v[bottom + 1]) bottom = p;
  }
  const rows = [], columns = [];
  let sum = 0;
  for (let p = 0; p < v.length; p += 3) {
    if (v[right] - v[p] <= 10 && Math.abs(v[p + 2] - v[right + 2]) <= 3) {
      sum += v[p];
      rows.push(y0 + Math.floor(v[p + 1]));
    }
    if (v[bottom + 1] - v[p + 1] <= 10 && Math.abs(v[p + 2] - v[bottom + 2]) <= 3)
      columns.push(Math.floor(v[p]));
  }
  const order = (a, b) => a - b;
  return { rows: rows.sort(order), columns: columns.sort(order), anchor: Math.trunc(Math.fround(sum / rows.length)) };
}
function rectifier(frame, keep) {
  const vertices = (points) => keep(cv.matFromArray(4, 1, cv.CV_32FC2, points));
  const matrix = keep(cv.getPerspectiveTransform(vertices(frame.flat()), vertices(outputFrame)));
  const size = new cv.Size(width, height);
  return (input) => {
    const result = keep(new cv.Mat());
    cv.warpPerspective(input, result, matrix, size);
    return result;
  };
}
function detectGrid(warped, keep) {
  const digits = edgeDots(warped, 100, 620, keep);
  const responses = edgeDots(warped, 920, height, keep);
  if (!digits || !responses) return { issue: NO_CORNERS };
  const slots = template(digits.anchor).digitX;
  if (digits.rows.length !== 10 || slots[0] < 0 || responses.rows.length !== 20 || responses.columns.length < 24) return { issue: NO_GRID };
  return {
    digitX: slots.map(nearestEven),
    digitY: digits.rows,
    answerX: responses.columns,
    answerY: responses.rows
  };
}
function recognize(raster) {
  const resources = [];
  function keep(resource) {
    resources.push(resource);
    return resource;
  }
  const image = () => keep(new cv.Mat());
  try {
    const color = keep(cv.matFromImageData(raster));
    const luminance = image();
    cv.cvtColor(color, luminance, raster.bgra ? cv.COLOR_BGRA2GRAY : cv.COLOR_RGBA2GRAY);
    const sigma = Math.min(color.rows, color.cols) * 56569e-8;
    cv.GaussianBlur(luminance, luminance, new cv.Size(0, 0), sigma);
    const outline = image();
    cv.Canny(luminance, outline, 100, 300, 3, true);
    const frame = sheetFrame(cv, outline, keep);
    if (!frame) return { issue: NO_CORNERS };
    const rectify = rectifier(frame, keep);
    const grid = detectGrid(rectify(outline), keep);
    if (grid.issue) return grid;
    const enhance = keep(new cv.CLAHE(4, new cv.Size(8, 8)));
    enhance.apply(luminance, luminance);
    cv.threshold(luminance, luminance, 0, 255, cv.THRESH_OTSU);
    const sheet = sampleSheet(cv, rectify(luminance), grid, keep);
    const preview = rectify(color);
    if (raster.bgra) cv.cvtColor(preview, preview, cv.COLOR_BGRA2RGBA);
    grid.answerX.length = 24;
    const data = Uint8ClampedArray.from(preview.data);
    return { sheet, grid, image: { width, height, data } };
  } finally {
    while (resources.length) resources.pop().delete();
  }
}
var NO_CORNERS, NO_GRID, width, height, outputFrame;
var init_recognize = __esm({
  "js/recognize.js"() {
    init_engines();
    init_grid();
    init_registration();
    init_marks();
    NO_CORNERS = "Cannot find the OMR alignment markers.";
    NO_GRID = "Grid generation incomplete or missing bubble points within rows.";
    width = 1560;
    height = 1840;
    outputFrame = [0, 0, width - 1, 0, width - 1, height - 1, 0, height - 1];
  }
});

// js/scan.js
var scan_exports = {};
__export(scan_exports, {
  LIMIT: () => LIMIT,
  scanPdf: () => scanPdf
});
async function readPage(page, read, progress) {
  let issue = NO_CORNERS;
  for (const [i2, scale] of SCALES.entries()) {
    if (i2) progress(i2 + 1);
    try {
      const result = await read(() => renderPage(page, scale));
      if (result.sheet || result.encodingError) return result;
      issue = result.issue;
    } catch (e) {
      issue = "System processing exception: " + String(e.message || e).replace(/[\r\n]+/g, " ").slice(0, 220);
    }
  }
  return { issue };
}
async function scanPdf(bytes, { PDFiumLibrary, wasmBinary, openReaders, progress }) {
  if (!bytes.length || bytes.length > LIMIT) throw new Error("Choose a non-empty PDF up to 500 MB.");
  const library = await PDFiumLibrary.init({ wasmBinary });
  let doc;
  try {
    doc = await library.loadDocument(bytes);
    const total = doc.getPageCount();
    if (!total || total > 65534) throw new Error("PDF must contain 1 to 65,534 pages.");
    const sheets = [], images = [], grids = [];
    progress({ index: 0, total });
    const readers = await openReaders(total);
    let next = 0, completed = 0;
    async function scan(i2, read) {
      let page;
      try {
        page = doc.getPage(i2);
        const result = await readPage(page, read, (attempt) => progress({ index: completed, total, attempt, page: i2 + 1 }));
        if (result.encodingError) throw new Error(result.encodingError);
        if (result.issue) sheets[i2] = { error: "# Error on page " + (i2 + 1) + ": " + result.issue };
        else {
          images[i2] = result.image;
          grids[i2] = result.grid;
          sheets[i2] = result.sheet;
        }
      } catch (e) {
        const message = String(e.message || e).replace(/[\r\n]+/g, " ").slice(0, 220);
        sheets[i2] = { error: "# Error processing page " + (i2 + 1) + ": " + message };
      } finally {
        page?.close();
      }
    }
    await Promise.all(readers.map(async (read) => {
      while (next < total) {
        await scan(next++, read);
        progress({ index: ++completed, total });
      }
    }));
    return { sheets, images, grids };
  } finally {
    doc?.destroy();
    library.destroy();
  }
}
var LIMIT, SCALES;
var init_scan = __esm({
  "js/scan.js"() {
    init_pdf_render();
    init_recognize();
    LIMIT = 500 * 1024 * 1024;
    SCALES = [3, 2.5, 2.7, 3.3, 3.5, 4];
  }
});

// js/readers.js
var readers_exports = {};
__export(readers_exports, {
  createReaders: () => createReaders,
  readRaster: () => readRaster
});
async function readRaster(raster) {
  const result = recognize(raster);
  if (result.issue) return result;
  try {
    const { data, width: width2, height: height2 } = result.image;
    const canvas = new OffscreenCanvas(width2, height2);
    canvas.getContext("2d").putImageData(new ImageData(data, width2, height2), 0, 0);
    result.image = await canvas.convertToBlob({ type: "image/jpeg", quality: 0.94 });
    return result;
  } catch (error) {
    return { encodingError: error.message || String(error) };
  }
}
function readerCount(pages, bytes) {
  const cores = navigator.hardwareConcurrency || 2;
  const memory = navigator.deviceMemory || 4;
  if (cores < 4 || memory < 4 || pages < 4) return 1;
  const cap = memory < 8 || bytes > 256 * 1024 * 1024 ? 2 : 4;
  return Math.min(cap, Math.floor(cores / 2), Math.floor(pages / 2));
}
function request(worker, message, transfer = []) {
  let timer;
  return new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new Error("Reader timed out.")), 6e4);
    worker.onmessage = ({ data }) => data.error ? reject(new Error(data.error)) : resolve(data.result);
    worker.onerror = (event) => {
      event.preventDefault();
      reject(new Error(event.message || "Reader unavailable."));
    };
    worker.onmessageerror = () => reject(new Error("Invalid reader response."));
    worker.postMessage(message, transfer);
  }).finally(() => {
    clearTimeout(timer);
    worker.onmessage = worker.onerror = worker.onmessageerror = null;
  });
}
function createReaders(script, size) {
  const workers = /* @__PURE__ */ new Set();
  let local;
  const prepare = () => local ??= initOpenCV(script);
  const readLocal = (render) => readRaster(render());
  function close() {
    for (const worker of workers) worker.terminate();
    workers.clear();
  }
  async function start() {
    const worker = new Worker(childURL());
    workers.add(worker);
    await request(worker, { script });
    return async (render) => {
      if (workers.has(worker)) {
        const raster = render();
        try {
          return await request(worker, { raster }, [raster.data.buffer]);
        } catch {
          worker.terminate();
          workers.delete(worker);
        }
      }
      await prepare();
      return readLocal(render);
    };
  }
  async function open(pages) {
    const count = readerCount(pages, size);
    if (count > 1) {
      try {
        return await Promise.all(Array.from({ length: count }, start));
      } catch {
        close();
      }
    }
    await prepare();
    return [readLocal];
  }
  return { open, close };
}
var init_readers = __esm({
  "js/readers.js"() {
    init_engines();
    init_recognize();
  }
});

// vendor/fflate.js
var u8 = Uint8Array;
var u16 = Uint16Array;
var i32 = Int32Array;
var fleb = new u8([
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  1,
  1,
  1,
  1,
  2,
  2,
  2,
  2,
  3,
  3,
  3,
  3,
  4,
  4,
  4,
  4,
  5,
  5,
  5,
  5,
  0,
  /* unused */
  0,
  0,
  /* impossible */
  0
]);
var fdeb = new u8([
  0,
  0,
  0,
  0,
  1,
  1,
  2,
  2,
  3,
  3,
  4,
  4,
  5,
  5,
  6,
  6,
  7,
  7,
  8,
  8,
  9,
  9,
  10,
  10,
  11,
  11,
  12,
  12,
  13,
  13,
  /* unused */
  0,
  0
]);
var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var freb = function(eb, start) {
  var b = new u16(31);
  for (var i2 = 0; i2 < 31; ++i2) {
    b[i2] = start += 1 << eb[i2 - 1];
  }
  var r = new i32(b[30]);
  for (var i2 = 1; i2 < 30; ++i2) {
    for (var j = b[i2]; j < b[i2 + 1]; ++j) {
      r[j] = j - b[i2] << 5 | i2;
    }
  }
  return { b, r };
};
var _a = freb(fleb, 2);
var fl = _a.b;
var revfl = _a.r;
fl[28] = 258, revfl[258] = 28;
var _b = freb(fdeb, 0);
var fd = _b.b;
var revfd = _b.r;
var rev = new u16(32768);
for (i = 0; i < 32768; ++i) {
  x = (i & 43690) >> 1 | (i & 21845) << 1;
  x = (x & 52428) >> 2 | (x & 13107) << 2;
  x = (x & 61680) >> 4 | (x & 3855) << 4;
  rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
}
var x;
var i;
var hMap = (function(cd, mb, r) {
  var s = cd.length;
  var i2 = 0;
  var l = new u16(mb);
  for (; i2 < s; ++i2) {
    if (cd[i2])
      ++l[cd[i2] - 1];
  }
  var le = new u16(mb);
  for (i2 = 1; i2 < mb; ++i2) {
    le[i2] = le[i2 - 1] + l[i2 - 1] << 1;
  }
  var co;
  if (r) {
    co = new u16(1 << mb);
    var rvb = 15 - mb;
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        var sv = i2 << 4 | cd[i2];
        var r_1 = mb - cd[i2];
        var v = le[cd[i2] - 1]++ << r_1;
        for (var m = v | (1 << r_1) - 1; v <= m; ++v) {
          co[rev[v] >> rvb] = sv;
        }
      }
    }
  } else {
    co = new u16(s);
    for (i2 = 0; i2 < s; ++i2) {
      if (cd[i2]) {
        co[i2] = rev[le[cd[i2] - 1]++] >> 15 - cd[i2];
      }
    }
  }
  return co;
});
var flt = new u8(288);
for (i = 0; i < 144; ++i)
  flt[i] = 8;
var i;
for (i = 144; i < 256; ++i)
  flt[i] = 9;
var i;
for (i = 256; i < 280; ++i)
  flt[i] = 7;
var i;
for (i = 280; i < 288; ++i)
  flt[i] = 8;
var i;
var fdt = new u8(32);
for (i = 0; i < 32; ++i)
  fdt[i] = 5;
var i;
var flrm = /* @__PURE__ */ hMap(flt, 9, 1);
var fdrm = /* @__PURE__ */ hMap(fdt, 5, 1);
var max = function(a) {
  var m = a[0];
  for (var i2 = 1; i2 < a.length; ++i2) {
    if (a[i2] > m)
      m = a[i2];
  }
  return m;
};
var bits = function(d, p, m) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8) >> (p & 7) & m;
};
var bits16 = function(d, p) {
  var o = p / 8 | 0;
  return (d[o] | d[o + 1] << 8 | d[o + 2] << 16) >> (p & 7);
};
var shft = function(p) {
  return (p + 7) / 8 | 0;
};
var slc = function(v, s, e) {
  if (s == null || s < 0)
    s = 0;
  if (e == null || e > v.length)
    e = v.length;
  return new u8(v.subarray(s, e));
};
var ec = [
  "unexpected EOF",
  "invalid block type",
  "invalid length/literal",
  "invalid distance",
  "stream finished",
  "no stream handler",
  ,
  // determined by compression function
  "no callback",
  "invalid UTF-8 data",
  "invalid extra field",
  "date not in range 1980-2099",
  "filename too long",
  "stream finishing",
  "invalid zip data",
  // determined by unknown compression method
  "comment too long"
];
var err = function(ind, msg, nt) {
  var e = new Error(msg || ec[ind]);
  e.code = ind;
  if (Error.captureStackTrace)
    Error.captureStackTrace(e, err);
  if (!nt)
    throw e;
  return e;
};
var inflt = function(dat, st, buf, dict) {
  var sl = dat.length, dl = dict ? dict.length : 0, tbts = sl * 8;
  var noBuf = !buf, fst = st.i;
  var resize = noBuf || fst != 2;
  var final = st.f || 0, pos = st.p || 0, bt = st.b || 0, lm = st.l, dm = st.d, lbt = st.m, dbt = st.n;
  if (!sl || final && !lm)
    return noBuf ? new u8(0) : buf.subarray(0, st.b || 0);
  if (noBuf)
    buf = new u8(sl * 3);
  var cbuf = function(l2) {
    var bl = buf.length;
    if (l2 > bl) {
      var nbuf = new u8(Math.max(bl * 2, l2));
      nbuf.set(buf);
      buf = nbuf;
    }
  };
  do {
    if (!lm) {
      final = bits(dat, pos, 1);
      var type = bits(dat, pos + 1, 3);
      pos += 3;
      if (!type) {
        var s = shft(pos) + 4, l = dat[s - 4] | dat[s - 3] << 8, t = s + l;
        if (t > sl) {
          if (fst)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + l);
        buf.set(dat.subarray(s, Math.min(t, s + buf.length - bt)), bt);
        st.b = bt += l, st.p = pos = t * 8, st.f = final;
        continue;
      } else if (type == 1)
        lm = flrm, dm = fdrm, lbt = 9, dbt = 5;
      else if (type == 2) {
        var hLit = bits(dat, pos, 31) + 257, hcLen = bits(dat, pos + 10, 15) + 4;
        var tl = hLit + bits(dat, pos + 5, 31) + 1;
        pos += 14;
        var ldt = new u8(tl);
        var clt = new u8(19);
        for (var i2 = 0; i2 < hcLen; ++i2) {
          clt[clim[i2]] = bits(dat, pos + i2 * 3, 7);
        }
        pos += hcLen * 3;
        var clb = max(clt), clbmsk = (1 << clb) - 1;
        var clm = hMap(clt, clb, 1);
        for (var i2 = 0; i2 < tl; ) {
          var r = clm[bits(dat, pos, clbmsk)];
          pos += r & 15;
          var s = r >> 4;
          if (s < 16) {
            ldt[i2++] = s;
          } else {
            var c = 0, n = 0;
            if (s == 16)
              n = 3 + bits(dat, pos, 3), pos += 2, c = ldt[i2 - 1];
            else if (s == 17)
              n = 3 + bits(dat, pos, 7), pos += 3;
            else if (s == 18)
              n = 11 + bits(dat, pos, 127), pos += 7;
            while (n--)
              ldt[i2++] = c;
          }
        }
        var lt = ldt.subarray(0, hLit), dt = ldt.subarray(hLit);
        lbt = max(lt);
        dbt = max(dt);
        lm = hMap(lt, lbt, 1);
        dm = hMap(dt, dbt, 1);
      } else
        err(1);
      if (pos > tbts) {
        if (fst)
          err(0);
        break;
      }
    }
    if (resize)
      cbuf(bt + 131072);
    var lms = (1 << lbt) - 1, dms = (1 << dbt) - 1;
    var lpos = pos;
    for (; ; lpos = pos) {
      var c = lm[bits16(dat, pos) & lms], sym = c >> 4;
      pos += c & 15;
      if (pos > tbts) {
        if (fst)
          err(0);
        break;
      }
      if (!c)
        err(2);
      if (sym < 256)
        buf[bt++] = sym;
      else if (sym == 256) {
        lpos = pos, lm = null;
        break;
      } else {
        var add = sym - 254;
        if (sym > 264) {
          var i2 = sym - 257, b = fleb[i2];
          add = bits(dat, pos, (1 << b) - 1) + fl[i2];
          pos += b;
        }
        var d = dm[bits16(dat, pos) & dms], dsym = d >> 4;
        if (!d)
          err(3);
        pos += d & 15;
        var dt = fd[dsym];
        if (dsym > 3) {
          var b = fdeb[dsym];
          dt += bits16(dat, pos) & (1 << b) - 1, pos += b;
        }
        if (pos > tbts) {
          if (fst)
            err(0);
          break;
        }
        if (resize)
          cbuf(bt + 131072);
        var end = bt + add;
        if (bt < dt) {
          var shift = dl - dt, dend = Math.min(dt, end);
          if (shift + bt < 0)
            err(3);
          for (; bt < dend; ++bt)
            buf[bt] = dict[shift + bt];
        }
        for (; bt < end; ++bt)
          buf[bt] = buf[bt - dt];
      }
    }
    st.l = lm, st.p = lpos, st.b = bt, st.f = final;
    if (lm)
      final = 1, st.m = lbt, st.d = dm, st.n = dbt;
  } while (!final && (resize || bt < buf.length));
  return bt != buf.length && noBuf ? slc(buf, 0, bt) : buf.subarray(0, bt);
};
var et = /* @__PURE__ */ new u8(0);
var b2 = function(d, b) {
  return d[b] | d[b + 1] << 8;
};
var b4 = function(d, b) {
  return (d[b] | d[b + 1] << 8 | d[b + 2] << 16 | d[b + 3] << 24) >>> 0;
};
var b8 = function(d, b) {
  return b4(d, b) + b4(d, b + 4) * 4294967296;
};
function inflateSync(data, opts) {
  return inflt(data, { i: 2 }, opts && opts.out, opts && opts.dictionary);
}
var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
var tds = 0;
try {
  td.decode(et, { stream: true });
  tds = 1;
} catch (e) {
}
var dutf8 = function(d) {
  for (var r = "", i2 = 0; ; ) {
    var c = d[i2++];
    var eb = (c > 127) + (c > 223) + (c > 239);
    if (i2 + eb > d.length)
      return { s: r, r: slc(d, i2 - 1) };
    if (!eb)
      r += String.fromCharCode(c);
    else if (eb == 3) {
      c = ((c & 15) << 18 | (d[i2++] & 63) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63) - 65536, r += String.fromCharCode(55296 | c >> 10, 56320 | c & 1023);
    } else if (eb & 1)
      r += String.fromCharCode((c & 31) << 6 | d[i2++] & 63);
    else
      r += String.fromCharCode((c & 15) << 12 | (d[i2++] & 63) << 6 | d[i2++] & 63);
  }
};
function strFromU8(dat, latin1) {
  if (latin1) {
    var r = "";
    for (var i2 = 0; i2 < dat.length; i2 += 16384)
      r += String.fromCharCode.apply(null, dat.subarray(i2, i2 + 16384));
    return r;
  } else if (td) {
    return td.decode(dat);
  } else {
    var _a2 = dutf8(dat), s = _a2.s, r = _a2.r;
    if (r.length)
      err(8);
    return s;
  }
}
var slzh = function(d, b) {
  return b + 30 + b2(d, b + 26) + b2(d, b + 28);
};
var dzs = function(d, u, c) {
  return u ? strFromU8(d) : c ? c(d) : strFromU8(d, true);
};
var rzd = function(e) {
  return new Date((e >> 25) + 1980, (e >> 21 & 15) - 1, e >> 16 & 31, e >> 11 & 31, e >> 5 & 63, (e & 31) << 1);
};
var zh = function(d, b, c) {
  var fnl = b2(d, b + 28), efl = b2(d, b + 30), fn = dzs(d.subarray(b + 46, b + 46 + fnl), b2(d, b + 8) & 2048, c), es = b + 46 + fnl;
  var _a2 = z64hs(d, es, efl, b4(d, b + 20), b4(d, b + 24), b4(d, b + 42)), sc = _a2[0], su = _a2[1], off = _a2[2];
  return [b2(d, b + 10), rzd(b4(d, b + 12)), sc, su, fn, es + efl + b2(d, b + 32), b4(d, b + 38), off];
};
var z64hs = function(d, b, l, sc, su, off) {
  var nsc = sc == 4294967295, nsu = su == 4294967295, noff = off == 4294967295, e = b + l;
  var nf = nsc + nsu + noff;
  if (nf) {
    for (; b + 4 < e; b += 4 + b2(d, b + 2)) {
      if (b2(d, b) == 1) {
        return [
          nsc ? b8(d, b + 4 + 8 * nsu) : sc,
          nsu ? b8(d, b + 4) : su,
          noff ? b8(d, b + 4 + 8 * (nsu + nsc)) : off,
          1
        ];
      }
    }
  }
  return [sc, su, off, 0];
};
function unzipSync(data, opts) {
  var files = /* @__PURE__ */ Object.create(null);
  var l = data.length;
  var e = l - 22;
  for (; b4(data, e) != 101010256; --e) {
    if (e < 0 || l - e > 65558)
      err(13);
  }
  ;
  var c = b2(data, e + 8);
  var o = b4(data, e + 16);
  if (b4(data, e - 20) == 117853008) {
    var ze = b8(data, e - 12);
    if (b4(data, ze) == 101075792) {
      c = b4(data, ze + 32);
      o = b8(data, ze + 48);
    }
  }
  if (!c)
    return files;
  var fltr = opts && opts.filter;
  var fnd = opts && opts.filenameDecoder;
  for (var i2 = 0; i2 < c; ++i2) {
    var _a2 = zh(data, o, fnd), c_1 = _a2[0], mtm = _a2[1], sc = _a2[2], su = _a2[3], fn = _a2[4], no = _a2[5], ea = _a2[6], off = _a2[7], b = slzh(data, off);
    o = no;
    if (o > l || b + sc > l || c_1 == 8 && su > sc * 1032)
      err(13);
    if (!fltr || fltr({
      name: fn,
      compression: c_1,
      mtime: mtm,
      attrs: ea,
      size: sc,
      originalSize: su
    })) {
      if (!c_1)
        files[fn] = slc(data, b, b + sc);
      else if (c_1 == 8)
        files[fn] = inflateSync(data.subarray(b, b + sc), { out: new u8(su) });
      else
        err(14, "unknown compression type " + c_1);
    }
  }
  return files;
}

// js/format.js
function parseLine(line) {
  if (line.startsWith("#")) return { error: line };
  if (!/^[ 0-9]{18} [ 0-9]{12} (?:[0-5][0-9]|6[0-3]){80}$/.test(line))
    throw new Error("Expected a 192-character OMR record or a # error line.");
  return {
    id: line.slice(0, 18),
    version: line.slice(19, 31),
    answers: line.slice(32).match(/../g).map(Number)
  };
}
function parseResults(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r\n?|\n/);
  while (lines.at(-1) === "") lines.pop();
  if (!lines.length) throw new Error("The results file is empty.");
  return lines.map((line, i2) => {
    try {
      return parseLine(line);
    } catch (e) {
      throw new Error("Invalid line " + (i2 + 1) + ". " + e.message);
    }
  });
}
var stem = (name) => name.split(/[\\/]/).pop().replace(/\.[^.]+$/, "").replace(/[<>:"|?*\x00-\x1f]/g, "_") || "results";

// js/archive.js
var MAX_TEXT = 16 * 1024 * 1024;
var MAX_ARCHIVE = 1536 * 1024 * 1024;
function extract(bytes, imagesOnly = false) {
  const names = /* @__PURE__ */ new Set();
  let total = 0;
  return unzipSync(bytes, { filter({ name, size, originalSize }) {
    if (name.startsWith("__MACOSX/") || /(^|\/)\._/.test(name)) return false;
    const jpeg = /(?:^|\/)\d{1,6}\.jpe?g$/i.test(name);
    const txt = /\.txt$/i.test(name);
    if (!jpeg && (imagesOnly || !(txt || /\.zip$/i.test(name)))) return false;
    if (names.has(name)) throw new Error("Duplicate archive entry.");
    names.add(name);
    const limit = jpeg ? 32 * 1024 * 1024 : txt ? MAX_TEXT : MAX_ARCHIVE;
    const amount = Math.max(size, originalSize);
    total += amount;
    if (amount > limit || total > MAX_ARCHIVE) throw new Error("Archive exceeds the size limit.");
    return true;
  } });
}
function openArchive(bytes, fileName, companionText) {
  if (!bytes.length || bytes.length > MAX_ARCHIVE) throw new Error("Invalid or oversized ZIP file.");
  const outer = extract(bytes);
  const keys = Object.keys(outer);
  const texts = keys.filter((k) => /\.txt$/i.test(k)), zips = keys.filter((k) => /\.zip$/i.test(k));
  if (texts.length > 1 || zips.length > 1) throw new Error("Select one results archive at a time.");
  if (!texts.length && companionText == null) throw new Error("This image ZIP needs its matching results TXT.");
  const text = texts.length ? strFromU8(outer[texts[0]]) : companionText;
  const sheets = parseResults(text);
  if (sheets.length > 65534) throw new Error("Too many pages.");
  const entries = zips.length ? extract(outer[zips[0]], true) : outer;
  const images = [];
  for (const [key, jpg] of Object.entries(entries)) {
    const m = key.match(/(?:^|\/)(\d{1,6})\.jpe?g$/i);
    if (!m) continue;
    const i2 = Number(m[1]);
    if (i2 >= sheets.length || images[i2]) throw new Error("Image numbers do not match the TXT rows.");
    if (jpg[0] !== 255 || jpg[1] !== 216) throw new Error("Invalid JPEG on page " + (i2 + 1) + ".");
    images[i2] = new Blob([jpg], { type: "image/jpeg" });
  }
  return { name: stem(texts[0] || fileName), sheets, images, grids: [] };
}

// js/worker.js
async function run({ file, companion }) {
  if (/\.zip$/i.test(file.name)) {
    if (file.size > 1536 * 1024 * 1024 || companion?.size > 16 * 1024 * 1024)
      throw new Error("File too large. Choose a smaller batch.");
    return openArchive(new Uint8Array(await file.arrayBuffer()), file.name, await companion?.text());
  }
  if (!file.size || file.size > 500 * 1024 * 1024) throw new Error("Choose a non-empty PDF up to 500 MB.");
  if (typeof OffscreenCanvas === "undefined")
    throw new Error("Please open the app in a recent version of Chrome or Edge.");
  const [engines, { scanPdf: scanPdf2 }, { createReaders: createReaders2 }, buffer] = await Promise.all([
    Promise.resolve().then(() => (init_engines(), engines_exports)).then((module) => module.loadEngines()),
    Promise.resolve().then(() => (init_scan(), scan_exports)),
    Promise.resolve().then(() => (init_readers(), readers_exports)),
    file.arrayBuffer()
  ]);
  const readers = createReaders2(engines.openCV, file.size);
  try {
    const result = await scanPdf2(new Uint8Array(buffer), {
      ...engines,
      openReaders: readers.open,
      progress: (progress) => self.postMessage({ progress })
    });
    return { ...result, name: stem(file.name) };
  } finally {
    readers.close();
  }
}
self.onmessage = async (event) => {
  try {
    const { script, raster } = event.data;
    if (script) {
      const { initOpenCV: initOpenCV2 } = await Promise.resolve().then(() => (init_engines(), engines_exports));
      await initOpenCV2(script);
      self.postMessage({ ready: true });
    } else if (raster) {
      const { readRaster: readRaster2 } = await Promise.resolve().then(() => (init_readers(), readers_exports));
      self.postMessage({ result: await readRaster2(raster) });
    } else self.postMessage({ result: await run(event.data) });
  } catch (error) {
    self.postMessage({ error: error.message || String(error) });
  }
};

  }
  const localWorkerURL = URL.createObjectURL(new Blob(
    ['(',runWorker.toString(),')()'], { type:'text/javascript' }
  ));
  (() => {
  // vendor/fflate.js
  var u8 = Uint8Array;
  var u16 = Uint16Array;
  var i32 = Int32Array;
  var fleb = new u8([
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    1,
    1,
    1,
    1,
    2,
    2,
    2,
    2,
    3,
    3,
    3,
    3,
    4,
    4,
    4,
    4,
    5,
    5,
    5,
    5,
    0,
    /* unused */
    0,
    0,
    /* impossible */
    0
  ]);
  var fdeb = new u8([
    0,
    0,
    0,
    0,
    1,
    1,
    2,
    2,
    3,
    3,
    4,
    4,
    5,
    5,
    6,
    6,
    7,
    7,
    8,
    8,
    9,
    9,
    10,
    10,
    11,
    11,
    12,
    12,
    13,
    13,
    /* unused */
    0,
    0
  ]);
  var clim = new u8([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
  var freb = function(eb, start2) {
    var b = new u16(31);
    for (var i2 = 0; i2 < 31; ++i2) {
      b[i2] = start2 += 1 << eb[i2 - 1];
    }
    var r = new i32(b[30]);
    for (var i2 = 1; i2 < 30; ++i2) {
      for (var j = b[i2]; j < b[i2 + 1]; ++j) {
        r[j] = j - b[i2] << 5 | i2;
      }
    }
    return { b, r };
  };
  var _a = freb(fleb, 2);
  var fl = _a.b;
  var revfl = _a.r;
  fl[28] = 258, revfl[258] = 28;
  var _b = freb(fdeb, 0);
  var fd = _b.b;
  var revfd = _b.r;
  var rev = new u16(32768);
  for (i = 0; i < 32768; ++i) {
    x = (i & 43690) >> 1 | (i & 21845) << 1;
    x = (x & 52428) >> 2 | (x & 13107) << 2;
    x = (x & 61680) >> 4 | (x & 3855) << 4;
    rev[i] = ((x & 65280) >> 8 | (x & 255) << 8) >> 1;
  }
  var x;
  var i;
  var flt = new u8(288);
  for (i = 0; i < 144; ++i)
    flt[i] = 8;
  var i;
  for (i = 144; i < 256; ++i)
    flt[i] = 9;
  var i;
  for (i = 256; i < 280; ++i)
    flt[i] = 7;
  var i;
  for (i = 280; i < 288; ++i)
    flt[i] = 8;
  var i;
  var fdt = new u8(32);
  for (i = 0; i < 32; ++i)
    fdt[i] = 5;
  var i;
  var slc = function(v, s, e) {
    if (s == null || s < 0)
      s = 0;
    if (e == null || e > v.length)
      e = v.length;
    return new u8(v.subarray(s, e));
  };
  var ec = [
    "unexpected EOF",
    "invalid block type",
    "invalid length/literal",
    "invalid distance",
    "stream finished",
    "no stream handler",
    ,
    // determined by compression function
    "no callback",
    "invalid UTF-8 data",
    "invalid extra field",
    "date not in range 1980-2099",
    "filename too long",
    "stream finishing",
    "invalid zip data",
    // determined by unknown compression method
    "comment too long"
  ];
  var err = function(ind, msg, nt) {
    var e = new Error(msg || ec[ind]);
    e.code = ind;
    if (Error.captureStackTrace)
      Error.captureStackTrace(e, err);
    if (!nt)
      throw e;
    return e;
  };
  var et = /* @__PURE__ */ new u8(0);
  var crct = /* @__PURE__ */ (function() {
    var t = new Int32Array(256);
    for (var i2 = 0; i2 < 256; ++i2) {
      var c = i2, k = 9;
      while (--k)
        c = (c & 1 && -306674912) ^ c >>> 1;
      t[i2] = c;
    }
    return t;
  })();
  var crc = function() {
    var c = -1;
    return {
      p: function(d) {
        var cr = c;
        for (var i2 = 0; i2 < d.length; ++i2)
          cr = crct[cr & 255 ^ d[i2]] ^ cr >>> 8;
        c = cr;
      },
      d: function() {
        return ~c;
      }
    };
  };
  var mrg = function(a, b) {
    var o = {};
    for (var k in a)
      o[k] = a[k];
    for (var k in b)
      o[k] = b[k];
    return o;
  };
  var wbytes = function(d, b, v) {
    for (; v; ++b)
      d[b] = v, v >>>= 8;
  };
  var wbytes8 = function(d, b, v) {
    for (; v; ++b)
      v -= d[b] = v % 256, v /= 256;
  };
  var te = typeof TextEncoder != "undefined" && /* @__PURE__ */ new TextEncoder();
  var td = typeof TextDecoder != "undefined" && /* @__PURE__ */ new TextDecoder();
  var tds = 0;
  try {
    td.decode(et, { stream: true });
    tds = 1;
  } catch (e) {
  }
  function strToU8(str, latin1) {
    if (latin1) {
      var ar_1 = new u8(str.length);
      for (var i2 = 0; i2 < str.length; ++i2)
        ar_1[i2] = str.charCodeAt(i2);
      return ar_1;
    }
    if (te)
      return te.encode(str);
    var l = str.length;
    var ar = new u8(str.length + (str.length >> 1));
    var ai = 0;
    var w = function(v) {
      ar[ai++] = v;
    };
    for (var i2 = 0; i2 < l; ++i2) {
      if (ai + 5 > ar.length) {
        var n = new u8(ai + 8 + (l - i2 << 1));
        n.set(ar);
        ar = n;
      }
      var c = str.charCodeAt(i2);
      if (c < 128 || latin1)
        w(c);
      else if (c < 2048)
        w(192 | c >> 6), w(128 | c & 63);
      else if (c > 55295 && c < 57344)
        c = 65536 + ((c & 1023) << 10) | str.charCodeAt(++i2) & 1023, w(240 | c >> 18), w(128 | c >> 12 & 63), w(128 | c >> 6 & 63), w(128 | c & 63);
      else
        w(224 | c >> 12), w(128 | c >> 6 & 63), w(128 | c & 63);
    }
    return slc(ar, 0, ai);
  }
  var exfl = function(ex) {
    var le = 0;
    if (ex) {
      for (var k in ex) {
        var l = ex[k].length;
        le += l + 4;
      }
    }
    if (le > 65535)
      err(9);
    return le;
  };
  var z64es = function(su, sc, lh) {
    return Math.max(su, sc, lh) > 4294967295 ? lh < 0 ? 20 : 28 : 0;
  };
  var wzh = function(d, b, f, fn, u, c, ce, co) {
    var fl2 = fn.length, col = co && co.length;
    var ex = f.extra, su = f.size;
    if (ex && ex[1])
      err(9);
    wbytes(d, b, ce >= 0 ? 33639248 : 67324752), b += 4;
    if (ce >= 0)
      d[b++] = 20, d[b++] = f.os;
    d[b] = 20, b += 2;
    d[b++] = f.flag << 1 | (c < 0 && 8), d[b++] = u && 8;
    d[b++] = f.compression, d[b++] = f.compression >> 8;
    var dt = new Date(f.mtime == null ? Date.now() : f.mtime), y = dt.getFullYear() - 1980;
    if (y < 0 || y > 119)
      err(10);
    wbytes(d, b, y << 25 | dt.getMonth() + 1 << 21 | dt.getDate() << 16 | dt.getHours() << 11 | dt.getMinutes() << 5 | dt.getSeconds() >> 1), b += 4;
    if (c >= 0) {
      var z64s = z64es(su, c, ce);
      if (z64s) {
        var z64e = new u8(z64s - 4);
        ex = mrg(ex || {}, { 1: z64e });
        wbytes8(z64e, 0, su);
        wbytes8(z64e, 8, c);
        if (ce >= 0) {
          wbytes8(z64e, 16, ce);
          ce = 4294967295;
        }
        su = c = 4294967295;
      }
      wbytes(d, b, f.crc);
      wbytes(d, b + 4, c);
      wbytes(d, b + 8, su);
    }
    wbytes(d, b + 12, fl2);
    wbytes(d, b + 14, exfl(ex)), b += 16;
    if (ce >= 0) {
      wbytes(d, b, col);
      wbytes(d, b + 6, f.attrs);
      wbytes(d, b + 10, ce), b += 14;
    }
    d.set(fn, b);
    b += fl2;
    for (var k in ex) {
      var exf = ex[k], l = exf.length;
      wbytes(d, b, +k);
      wbytes(d, b + 2, l);
      d.set(exf, b + 4), b += 4 + l;
    }
    if (col)
      d.set(co, b), b += col;
    return b;
  };
  var zfl = function(c, e) {
    return c > 65535 || e > 4294967295 ? 98 : 22;
  };
  var wzf = function(o, b, p, c, d, e) {
    if (c > 65535 || e > 4294967295) {
      wbytes(o, b, 101075792);
      o[b + 4] = 44;
      o[b + 12] = o[b + 14] = 45;
      wbytes8(o, b + 24, c);
      wbytes8(o, b + 32, c);
      wbytes8(o, b + 40, d);
      wbytes8(o, b + 48, e);
      wbytes(o, b + 56, 117853008);
      wbytes8(o, b + 64, b + p);
      o[b + 72] = 1;
      c = 65535, d = e = 4294967295, b += 76;
    }
    wbytes(o, b, 101010256);
    wbytes(o, b + 8, c);
    wbytes(o, b + 10, c);
    wbytes(o, b + 12, d);
    wbytes(o, b + 16, e);
  };
  var ZipPassThrough = /* @__PURE__ */ (function() {
    function ZipPassThrough2(filename) {
      this.filename = filename;
      this.c = crc();
      this.size = 0;
      this.compression = 0;
    }
    ZipPassThrough2.prototype.process = function(chunk, final) {
      this.ondata(null, chunk, final);
    };
    ZipPassThrough2.prototype.push = function(chunk, final) {
      if (!this.ondata)
        err(5);
      this.c.p(chunk);
      this.size += chunk.length;
      if (final)
        this.crc = this.c.d();
      this.process(chunk, final || false);
    };
    return ZipPassThrough2;
  })();
  var Zip = /* @__PURE__ */ (function() {
    function Zip2(cb) {
      this.ondata = cb;
      this.u = [];
      this.d = 1;
    }
    Zip2.prototype.add = function(file) {
      var _this = this;
      if (!this.ondata)
        err(5);
      try {
        if (this.d & 2)
          err(4 + (this.d & 1) * 8);
        var f = strToU8(file.filename), fl_1 = f.length;
        var com = file.comment, o = com && strToU8(com), ol = o ? o.length : 0;
        var u = fl_1 != file.filename.length || o && com.length != ol;
        var hl_1 = fl_1 + exfl(file.extra) + 30;
        if (fl_1 > 65535)
          err(11);
        if (ol > 65535)
          err(15);
        var header = new u8(hl_1);
        wzh(header, 0, file, f, u, -1, -1);
        var chks_1 = [header];
        var pAll_1 = function() {
          for (var _i = 0, chks_2 = chks_1; _i < chks_2.length; _i++) {
            var chk = chks_2[_i];
            _this.ondata(null, chk, false);
          }
          chks_1 = [];
        };
        var tr_1 = this.d;
        this.d = 0;
        var ind_1 = this.u.length;
        var uf_1 = mrg(file, {
          f,
          u,
          o,
          t: function() {
            if (file.terminate)
              file.terminate();
          },
          r: function() {
            pAll_1();
            if (tr_1) {
              var nxt = _this.u[ind_1 + 1];
              if (nxt)
                mt(nxt.r);
              else
                _this.d = 1;
            }
            tr_1 = 1;
          }
        });
        var cl_1 = 0;
        file.ondata = function(err2, dat, final) {
          if (err2) {
            _this.ondata(err2, dat, final);
            _this.terminate();
          } else {
            cl_1 += dat.length;
            chks_1.push(dat);
            if (final) {
              var z64 = Math.max(cl_1, file.size) > 4294967295;
              var dd = new u8(z64 ? 24 : 16);
              wbytes(dd, 0, 134695760);
              wbytes(dd, 4, file.crc);
              wbytes8(dd, 8, cl_1);
              wbytes8(dd, z64 ? 16 : 12, file.size);
              chks_1.push(dd);
              uf_1.c = cl_1, uf_1.b = hl_1 + cl_1 + dd.length, uf_1.crc = file.crc, uf_1.size = file.size;
              if (tr_1)
                uf_1.r();
              tr_1 = 1;
            } else if (tr_1)
              pAll_1();
          }
        };
        this.u.push(uf_1);
      } catch (e) {
        this.ondata(e, null, null);
      }
    };
    Zip2.prototype.end = function() {
      var _this = this;
      if (this.d & 2) {
        this.ondata(err(4 + (this.d & 1) * 8, 0, 1), null, null);
        return;
      }
      if (this.d)
        this.e();
      else
        this.u.push({
          r: function() {
            if (!(_this.d & 1))
              return;
            _this.u.splice(-1, 1);
            _this.e();
          },
          t: function() {
          }
        });
      this.d = 3;
    };
    Zip2.prototype.e = function() {
      var bt = 0, l = 0, tl = 0, p = 0;
      for (var _i = 0, _a2 = this.u; _i < _a2.length; _i++) {
        var f = _a2[_i];
        tl += 46 + f.f.length + exfl(f.extra) + z64es(f.size, f.c, p) + (f.o ? f.o.length : 0), p += f.b;
      }
      var out = new u8(tl + zfl(this.u.length, p));
      for (var _b2 = 0, _c = this.u; _b2 < _c.length; _b2++) {
        var f = _c[_b2];
        bt = wzh(out, bt, f, f.f, f.u, f.c, l, f.o), l += f.b;
      }
      wzf(out, bt, p, this.u.length, tl, l);
      this.ondata(null, out, true);
      this.d = 2;
    };
    Zip2.prototype.terminate = function() {
      for (var _i = 0, _a2 = this.u; _i < _a2.length; _i++) {
        var f = _a2[_i];
        f.t();
      }
      this.d = 2;
    };
    return Zip2;
  })();
  var mt = typeof queueMicrotask == "function" ? queueMicrotask : typeof setTimeout == "function" ? setTimeout : function(fn) {
    fn();
  };

  // js/format.js
  function formatLine(sheet) {
    if (sheet.error) return sheet.error;
    return sheet.id + " " + sheet.version + " " + sheet.answers.map((n) => String(n).padStart(2, "0")).join("");
  }
  var resultText = (sheets) => sheets.map(formatLine).join("\r\n");
  var imageName = (i2) => String(i2).padStart(6, "0") + ".jpg";

  // js/archive.js
  var MAX_TEXT = 16 * 1024 * 1024;
  var MAX_ARCHIVE = 1536 * 1024 * 1024;
  async function makeArchive({ sheets, images, name }, flat = false) {
    const chunks = [];
    let size = 0;
    let jpegBytes, sourceBlob;
    const capture = (err2, data) => {
      if (err2) throw err2;
      size += data.length;
      if (size > MAX_ARCHIVE) throw new Error("Result archive too large. Split this batch into smaller PDFs.");
      chunks.push(data === jpegBytes && sourceBlob ? sourceBlob : data);
    };
    const outer = new Zip(capture);
    let inner = outer;
    if (!flat) {
      const txt = new ZipPassThrough(name + ".txt");
      outer.add(txt);
      txt.push(strToU8(resultText(sheets)), true);
      const files = new ZipPassThrough(name + ".zip");
      outer.add(files);
      inner = new Zip((err2, chunk, final) => {
        if (err2) throw err2;
        files.push(chunk, final);
      });
    }
    for (let i2 = 0; i2 < sheets.length; i2++) {
      if (!images[i2]) continue;
      const jpg = new ZipPassThrough(imageName(i2));
      inner.add(jpg);
      sourceBlob = images[i2] instanceof Blob ? images[i2] : null;
      jpegBytes = sourceBlob ? new Uint8Array(await sourceBlob.arrayBuffer()) : images[i2];
      jpg.push(jpegBytes, true);
      jpegBytes = sourceBlob = null;
    }
    inner.end();
    if (!flat) outer.end();
    return new Blob(chunks, { type: "application/zip" });
  }

  // js/grid.js
  var range = (n, fn) => Array.from({ length: n }, (_, i2) => fn(i2));
  function template(right = 1536) {
    return {
      digitX: range(30, (i2) => i2 < 18 ? right - 682.6 - (17 - i2) * 45.5 : right - 86 - (29 - i2) * 45.5),
      digitY: range(10, (i2) => 187.5 + i2 * 43.25),
      answerX: range(24, (i2) => 151 + Math.floor(i2 / 6) * 348.3 + i2 % 6 * 45.5),
      answerY: range(20, (i2) => 937.5 + i2 * 43.28)
    };
  }
  function eachCell(grid2, visit) {
    grid2.digitX.forEach((x2, col) => grid2.digitY.forEach((y, row) => visit(x2, y, col < 18 ? "id" : "version", col < 18 ? col : col - 18, row)));
    grid2.answerX.forEach((x2, col) => grid2.answerY.forEach((y, row) => visit(x2, y, "answers", Math.floor(col / 6) * 20 + row, col % 6)));
  }
  function toggle(sheet, field, index, value) {
    if (field === "answers") sheet.answers[index] ^= 1 << value;
    else {
      const digits = [...sheet[field]];
      digits[index] = digits[index] === String(value) ? " " : String(value);
      sheet[field] = digits.join("");
    }
  }

  // js/review.js
  function mode(values) {
    const counts = /* @__PURE__ */ new Map();
    let max = 0, best = null;
    for (const value of values) {
      const key = JSON.stringify(value), count = (counts.get(key) || 0) + 1;
      counts.set(key, count);
      if (count > max) {
        best = value;
        max = count;
      }
    }
    return best;
  }
  function range2(answers) {
    const first = answers.findIndex(Boolean);
    if (first < 0) return null;
    const bits = answers.reduce((a, b) => a | b, 0);
    return {
      questions: [first, answers.findLastIndex(Boolean)],
      options: [31 - Math.clz32(bits & -bits), 31 - Math.clz32(bits)]
    };
  }
  function baseline({ sheets, images }) {
    const valid = sheets.filter((s, i2) => !s.error && images[i2]);
    const ranges = valid.map((s) => range2(s.answers)).filter(Boolean);
    return {
      count: mode(valid.map((s) => s.answers.filter(Boolean).length)),
      questions: mode(ranges.map((x2) => x2.questions)),
      options: mode(ranges.map((x2) => x2.options))
    };
  }
  function assess(sheet, image, base2, roster2) {
    if (sheet.error || !image) return { flagged: true, unavailable: sheet.error || "The page image is missing." };
    const id = sheet.id.trim();
    const idIssue = !/^\d+$/.test(id) ? "Missing or interrupted ID" : roster2.size && !roster2.has(id) ? "ID not found in roster" : "";
    const versionIssue = !/^\d{12}$/.test(sheet.version);
    const count = sheet.answers.filter(Boolean).length;
    const countIssue = base2.count != null && count !== base2.count;
    const allowed = base2.options ? (2 << base2.options[1]) - (1 << base2.options[0]) : 63;
    const questions = [];
    sheet.answers.forEach((bits, i2) => {
      const inRange = base2.questions && i2 >= base2.questions[0] && i2 <= base2.questions[1];
      if (bits & bits - 1 || bits & ~allowed || base2.questions && inRange !== Boolean(bits))
        questions.push(i2 + 1);
    });
    const flagged = Boolean(idIssue || versionIssue || countIssue || questions.length);
    return { idIssue, versionIssue, count, countIssue, questions, flagged };
  }
  function readRoster(text2) {
    const roster2 = /* @__PURE__ */ new Map();
    for (const line of text2.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const [id, ...name] = line.trim().split(/\s+/);
      if (!/^\d{1,18}$/.test(id)) throw new Error("Each roster line must start with a 1–18 digit student ID.");
      roster2.set(id, name.join(" "));
    }
    if (!roster2.size) throw new Error("The roster is empty.");
    return roster2;
  }
  function oneExtra(long, short) {
    if (long.length !== short.length + 1) return false;
    let i2 = 0;
    while (i2 < short.length && long[i2] === short[i2]) i2++;
    return long.slice(i2 + 1) === short.slice(i2);
  }
  function similar(a, b) {
    if (a.replace(/^0+/, "") === b || a.replace(/0+$/, "") === b) return true;
    if (a.length !== b.length) return oneExtra(a, b) || oneExtra(b, a);
    const diff = [];
    for (let i3 = 0; i3 < a.length; i3++) if (a[i3] !== b[i3]) diff.push(i3);
    const [i2, j] = diff;
    if (diff.length === 1) return Math.abs(Number(a[i2]) - Number(b[i2])) === 1;
    return diff.length === 2 && j === i2 + 1 && a[i2] === b[j] && a[j] === b[i2];
  }
  function suggest(raw, roster2) {
    const id = raw.replaceAll(" ", "");
    if (!id || !roster2.size) return null;
    if (roster2.has(id)) return id;
    let match = null;
    for (const candidate of roster2.keys()) {
      if (!similar(id, candidate)) continue;
      if (match) return null;
      match = candidate;
    }
    return match;
  }

  // js/app.js
  var $ = (id) => document.getElementById(id);
  var text = (id, value) => {
    $(id).textContent = value;
  };
  var canvas = $("marks");
  var ctx = canvas.getContext("2d");
  var job;
  var timer;
  var pendingScan;
  var imageURL;
  var batch;
  var base;
  var reports;
  var current = 0;
  var roster = /* @__PURE__ */ new Map();
  var history = [];
  var dirty = false;
  var revision = 0;
  var isAvailable = () => batch && !reports[current].unavailable;
  var grid = () => batch.grids[current] || template();
  function screen(active) {
    for (const id of ["home", "busy", "ready", "review"]) $(id).hidden = id !== active;
    $("notice").hidden = true;
    $("oldResults").hidden = active !== "home";
  }
  function notice(message) {
    text("notice", message);
    $("notice").hidden = false;
    $("notice").scrollIntoView({ block: "nearest" });
  }
  function stop() {
    clearTimeout(timer);
    if (job) {
      job.worker?.terminate();
      job = null;
    }
  }
  function fail(message) {
    stop();
    screen("home");
    if (message.includes("matching results TXT") && $("zipFile").files.length) {
      text("pairName", "This ZIP contains images only. Select the matching results TXT.");
      $("pair").hidden = false;
      $("pair").scrollIntoView({ block: "nearest" });
      return;
    }
    notice(message);
  }
  function watchdog() {
    clearTimeout(timer);
    timer = setTimeout(() => fail("No progress for 90 seconds. Try a smaller batch or check the file."), 9e4);
  }
  function start(file, companion, list = /* @__PURE__ */ new Map()) {
    if (!file || job) return;
    if (!/\.(zip|pdf)$/i.test(file.name)) return notice("Choose a PDF or a results ZIP.");
    const zip = /\.zip$/i.test(file.name);
    screen("busy");
    text("busyName", file.name);
    text("status", zip ? "Opening results…" : "Loading OpenCV and PDFium online… Your PDF stays on this device.");
    $("progress").removeAttribute("value");
    try {
      job = {};
      const worker = job.worker = new Worker(localWorkerURL);
      worker.onerror = (e) => fail(e.message || "Could not start the local reader.");
      worker.onmessageerror = () => fail("Could not read the results from the worker.");
      worker.onmessage = ({ data }) => {
        if (job?.worker !== worker) return;
        if (data.error) return fail(data.error);
        if (data.progress) {
          const { index, total, attempt, page } = data.progress;
          $("progress").max = total;
          $("progress").value = index;
          text("status", index + " of " + total + " sheets processed" + (attempt > 1 ? " · Sheet " + page + " · Alignment attempt " + attempt : ""));
          watchdog();
        } else {
          stop();
          if (zip) openBatch(data.result, file.name, list);
          else {
            pendingScan = data.result;
            screen("ready");
          }
        }
      };
      worker.postMessage({ file, companion });
      watchdog();
    } catch (e) {
      fail(e.message);
    }
  }
  function fileInput(id, callback) {
    $(id).onchange = () => {
      const file = $(id).files[0];
      $(id).value = "";
      if (file) callback(file);
    };
  }
  function selectArchive(open) {
    $("have_result").hidden = !open;
    $("oldResults").setAttribute("aria-expanded", String(open));
    text("oldResults", open ? "Hide existing results" : "Already have scan results?");
  }
  $("oldResults").onclick = () => selectArchive($("have_result").hidden);
  $("process").onclick = () => {
    const file = $("pdf").files[0];
    if (!file || !/\.pdf$/i.test(file.name)) return notice("Please choose a PDF file.");
    start(file);
  };
  $("pdfUpload").ondragover = (event) => {
    event.preventDefault();
    $("pdfUpload").classList.add("drag");
  };
  $("pdfUpload").ondragleave = () => $("pdfUpload").classList.remove("drag");
  $("pdfUpload").ondrop = (event) => {
    event.preventDefault();
    $("pdfUpload").classList.remove("drag");
    if (event.dataTransfer.files.length !== 1) return notice("Choose one file at a time.");
    const file = event.dataTransfer.files[0];
    if (/\.zip$/i.test(file.name)) {
      selectArchive(true);
      $("zipFile").files = event.dataTransfer.files;
      $("zipFile").onchange();
      $("openZip").click();
    } else {
      $("pdf").files = event.dataTransfer.files;
      $("process").click();
    }
  };
  $("zipFile").onchange = () => {
    $("companion").value = "";
    $("pair").hidden = true;
    $("notice").hidden = true;
  };
  $("cancel").onclick = () => {
    stop();
    screen("home");
  };
  for (const id of ["pdf", "companion", "studentIDInput", "zipRoster"]) {
    $(id).onchange = () => {
      $("notice").hidden = true;
    };
  }
  async function selectedRoster(file) {
    if (!file) return /* @__PURE__ */ new Map();
    if (file.size > 16 * 1024 * 1024) throw new Error("Roster too large.");
    return readRoster(await file.text());
  }
  async function verify(zip) {
    $("notice").hidden = true;
    const file = zip ? $("zipFile").files[0] : $("pdf").files[0];
    if (zip && !/\.zip$/i.test(file?.name || "")) return notice("Please choose a results ZIP.");
    const companion = $("companion").files[0];
    if (zip && !$("pair").hidden && !companion) return notice("Please choose the matching results TXT.");
    const button2 = $(zip ? "openZip" : "verifyCurrentZip");
    button2.disabled = true;
    try {
      const list = await selectedRoster($(zip ? "zipRoster" : "studentIDInput").files[0]);
      if (zip) start(file, companion, list);
      else if (pendingScan) openBatch(pendingScan, file.name, list);
    } catch (e) {
      notice(e.message);
    } finally {
      button2.disabled = false;
    }
  }
  $("openZip").onclick = () => verify(true);
  $("verifyCurrentZip").onclick = () => verify(false);
  for (const id of ["guide", "credits"]) {
    $(id + "Btn").onclick = () => $(id).showModal();
    $(id).querySelector(".close").onclick = () => $(id).close();
  }
  $("creditsBtn").addEventListener("click", async () => {
    const pre = $("credits").querySelector("pre");
    try {
      pre.textContent = 'MIT License\n\nCopyright (c) 2026 OMR Processor contributors\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the "Software"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ncopies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR\nIMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,\nFITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE\nAUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER\nLIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,\nOUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE\nSOFTWARE.';
      const link = document.createElement("a");
      link.textContent = "Full credits and third-party licences";
      link.href = "./licenses.txt";
      link.target = "_blank";
      link.rel = "noopener";
      pre.append("\n\n", link);
    } catch {
      pre.textContent = "See licenses.txt in the site folder.";
    }
  });
  function openBatch(result, filename, list) {
    pendingScan = null;
    setRoster(list);
    batch = result;
    base = baseline(batch);
    reports = batch.sheets.map(report);
    history = [];
    dirty = false;
    revision++;
    text("fileName", filename);
    text("total", batch.sheets.length);
    $("page").max = batch.sheets.length;
    text("saveInfo", "");
    $("batchDetails").open = false;
    $("showMarks").checked = true;
    setZoom(false);
    screen("review");
    showPage(Math.max(0, reports.findIndex((r) => r.flagged)));
    window.scrollTo(0, 0);
  }
  function report(sheet, i2) {
    return assess(sheet, batch.images[i2], base, roster);
  }
  function releaseImage() {
    $("image").onerror = null;
    $("image").removeAttribute("src");
    if (imageURL) URL.revokeObjectURL(imageURL);
    imageURL = null;
  }
  function showPage(i2) {
    if (!batch || !Number.isInteger(i2) || i2 < 0 || i2 >= reports.length) {
      $("page").value = current + 1;
      return;
    }
    releaseImage();
    current = i2;
    $("page").value = i2 + 1;
    text("percentage", Math.round((i2 + 1) * 100 / reports.length) + "%");
    $("prev").disabled = !i2;
    $("next").disabled = i2 === reports.length - 1;
    $("search").value = "";
    $("matches").replaceChildren();
    if (isAvailable()) {
      imageURL = URL.createObjectURL(batch.images[i2]);
      $("image").onerror = () => {
        reports[i2] = { flagged: true, unavailable: "The image could not be decoded." };
        showPage(i2);
      };
      $("image").src = imageURL;
    }
    document.querySelector(".sheetScroll").scrollTo(0, 0);
    update();
  }
  function flagTarget(step) {
    for (let i2 = current + step; i2 >= 0 && i2 < reports.length; i2 += step)
      if (reports[i2].flagged) return i2;
    return -1;
  }
  function button(label, click) {
    const el = document.createElement("button");
    el.textContent = label;
    el.onclick = click;
    return el;
  }
  function summary() {
    const flagged = [], unavailable = reports.filter((r) => r.unavailable).length;
    reports.forEach((r, i2) => {
      if (r.flagged) flagged.push(i2);
    });
    text("summary", reports.length - unavailable + " of " + reports.length + " readable · " + flagged.length + " flagged" + (unavailable ? " (" + unavailable + " unavailable)" : ""));
    $("prevIssue").disabled = flagTarget(-1) < 0;
    $("nextIssue").disabled = flagTarget(1) < 0;
    const at = flagged.findIndex((i2) => i2 >= current);
    const start2 = Math.max(0, Math.min(flagged.length - 60, (at < 0 ? flagged.length : at) - 25));
    $("flags").replaceChildren(...flagged.slice(start2, start2 + 60).map((i2) => {
      const b = button(i2 + 1, () => showPage(i2));
      b.title = reports[i2].unavailable || "Review sheet " + (i2 + 1);
      if (i2 === current) b.setAttribute("aria-current", "page");
      return b;
    }));
  }
  function update() {
    summary();
    const r = reports[current], s = batch.sheets[current];
    const unavailable = !!r.unavailable;
    $("paper").hidden = $("details").hidden = document.querySelector(".paperTools").hidden = unavailable;
    $("missing").hidden = !unavailable;
    $("lookup").hidden = !roster.size || unavailable;
    $("studentIDSign").hidden = !r.idIssue;
    $("studentIDSign").title = r.idIssue || "";
    $("scriptVersionSign").hidden = !r.versionIssue;
    $("verification").hidden = unavailable;
    $("studentIdCheck").replaceChildren();
    text("problem_questions", r.questions?.length ? "Potentially problematic questions: " + r.questions.join(", ") : "");
    if (unavailable) {
      text("reason", r.unavailable);
      return;
    }
    $("undo").disabled = !history.length;
    text("idValue", s.id.trim() || "—");
    text("versionValue", s.version.trim() || "—");
    text("digits", s.id.replaceAll(" ", "").length);
    text("answered", r.count + " questions answered");
    $("answered").classList.toggle("error", r.countIssue);
    const info = [
      r.idIssue,
      r.versionIssue && "Expected 12 script digits",
      r.countIssue && "Typical answer count in this batch is " + base.count
    ];
    text("issues", info.filter(Boolean).join(" · "));
    if (r.idIssue && roster.size) {
      const suggested = suggest(s.id, roster);
      text("studentIdCheck", r.idIssue);
      if (suggested) {
        const apply = button("Apply " + labelFor(suggested), () => applyID(suggested));
        apply.className = "link";
        $("studentIdCheck").append(apply);
      }
    }
    draw();
  }
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!$("showMarks").checked || !isAvailable()) return;
    const sheet = batch.sheets[current], issues = reports[current].questions;
    ctx.lineWidth = 2.5;
    eachCell(grid(), (x2, y, field, index, value) => {
      const answer = field === "answers", code = sheet[field][index];
      if (answer && value === 0 && issues.includes(index + 1)) {
        ctx.strokeStyle = "#ff00ff";
        ctx.beginPath();
        ctx.arc(x2 - 67, y, 22, 0, 2 * Math.PI);
        ctx.stroke();
      }
      if (answer ? code & 1 << value : code === String(value)) {
        ctx.strokeStyle = answer && code & code - 1 ? "red" : "blue";
        ctx.strokeRect(x2 - 22.5, y - 21.5, 45, 43);
      }
    });
  }
  function edit(change) {
    if (!isAvailable()) return;
    const s = batch.sheets[current];
    history.push({ i: current, before: structuredClone(s) });
    if (history.length > 200) history.shift();
    change(s);
    changed(current);
    update();
  }
  function changed(i2) {
    dirty = true;
    revision++;
    reports[i2] = report(batch.sheets[i2], i2);
    text("saveInfo", "Unsaved edits. Save ZIP to resume later or export the verified TXT.");
  }
  $("undo").onclick = () => {
    const entry = history.pop();
    if (!entry) return;
    batch.sheets[entry.i] = entry.before;
    changed(entry.i);
    showPage(entry.i);
  };
  canvas.onclick = (e) => {
    if (!isAvailable() || !$("showMarks").checked) return;
    const rect = canvas.getBoundingClientRect();
    const x2 = (e.clientX - rect.left) * canvas.width / rect.width;
    const y = (e.clientY - rect.top) * canvas.height / rect.height;
    let nearest = 22 * 22, hit;
    eachCell(grid(), (cx, cy, field, index, value) => {
      const d = (x2 - cx) ** 2 + (y - cy) ** 2;
      if (d < nearest) {
        nearest = d;
        hit = [field, index, value];
      }
    });
    if (hit) edit((sheet) => toggle(sheet, ...hit));
  };
  function setZoom(large) {
    $("paper").classList.toggle("large", large);
    text("zoom", large ? "Fit width" : "Zoom in");
  }
  $("zoom").onclick = () => setZoom(!$("paper").classList.contains("large"));
  $("showMarks").onchange = draw;
  $("prev").onclick = () => showPage(current - 1);
  $("next").onclick = () => showPage(current + 1);
  $("prevIssue").onclick = () => showPage(flagTarget(-1));
  $("nextIssue").onclick = () => showPage(flagTarget(1));
  $("page").onchange = () => showPage(Number($("page").value) - 1);
  $("page").onkeydown = (e) => {
    if (e.key === "Enter") e.target.blur();
  };
  document.addEventListener("keydown", (e) => {
    if (!batch || e.target.tagName === "INPUT" || document.querySelector("dialog[open]") || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      const step = e.key === "ArrowRight" ? 1 : -1;
      showPage(e.shiftKey ? flagTarget(step) : current + step);
    }
  });
  function labelFor(id) {
    return roster.get(id) ? id + " · " + roster.get(id) : id;
  }
  function applyID(id) {
    edit((s) => {
      s.id = id.padEnd(18);
    });
    $("search").value = "";
    $("matches").replaceChildren();
  }
  function setRoster(list) {
    roster = list;
    $("notice").hidden = true;
    $("remove").hidden = !list.size;
    $("chooseRoster").hidden = !!list.size;
    text("rosterInfo", list.size ? list.size + " IDs loaded. Click a match to apply it." : "Optional. Check IDs against a TXT file.");
    $("matches").replaceChildren();
    $("search").value = "";
    if (batch) {
      reports = batch.sheets.map(report);
      update();
    }
  }
  $("chooseRoster").onclick = () => $("roster").click();
  $("remove").onclick = () => setRoster(/* @__PURE__ */ new Map());
  fileInput("roster", async (file) => {
    const target = batch;
    try {
      const list = await selectedRoster(file);
      if (batch === target) setRoster(list);
    } catch (e) {
      notice(e.message);
    }
  });
  $("search").oninput = () => {
    const term = $("search").value.trim().toLowerCase(), results = $("matches");
    results.replaceChildren();
    if (!term) return;
    for (const [id, name] of roster) {
      if (id.includes(term) || name.toLowerCase().includes(term))
        results.append(button(labelFor(id), () => applyID(id)));
      if (results.childElementCount === 40) break;
    }
    if (!results.childElementCount) results.textContent = "No matches";
  };
  function download(blob, name, savedRevision) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
    if (savedRevision === revision) {
      dirty = false;
      if (batch) text("saveInfo", "Download started for " + name);
    }
  }
  $("exportTxt").onclick = () => download(
    new Blob([resultText(batch.sheets)], { type: "text/plain;charset=utf-8" }),
    batch.name + "_updated.txt",
    revision
  );
  async function saveZip(source) {
    const controls = ["scanZip", "verifyCurrentZip", "back", "exportZip", "reset"];
    for (const id of controls) $(id).disabled = true;
    const saved = revision;
    if (batch) text("saveInfo", "Preparing ZIP…");
    else text("scanZip", "Preparing ZIP…");
    try {
      download(await makeArchive(source), source.name + "_results.zip", saved);
    } catch (e) {
      notice(e.message);
      text("saveInfo", "Could not save ZIP. You can still export TXT.");
    } finally {
      for (const id of controls) $(id).disabled = false;
      text("scanZip", "Save scan results ZIP for later verification");
    }
  }
  $("scanZip").onclick = () => saveZip(pendingScan);
  $("exportZip").onclick = () => saveZip(batch);
  $("back").onclick = $("reset").onclick = () => {
    if (dirty && !confirm("Discard unsaved edits and start a new batch?")) return;
    releaseImage();
    pendingScan = batch = base = reports = null;
    for (const input of document.querySelectorAll('input[type="file"]')) input.value = "";
    selectArchive(false);
    $("pair").hidden = true;
    history = [];
    dirty = false;
    setRoster(/* @__PURE__ */ new Map());
    screen("home");
    window.scrollTo(0, 0);
  };
  window.addEventListener("beforeunload", (event) => {
    if (dirty) {
      event.preventDefault();
      event.returnValue = true;
    }
  });
})();

})()
