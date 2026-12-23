// SPDX-License-Identifier: MIT
import { cv } from './engines.js'
import { template } from './grid.js'
import { sheetFrame } from './registration.js'
import { sampleSheet } from './marks.js'

export const NO_CORNERS = 'Cannot find the OMR alignment markers.'
export const NO_GRID = 'Grid generation incomplete or missing bubble points within rows.'

const width = 1560, height = 1840
const outputFrame = [0,0, width-1,0, width-1,height-1, 0,height-1]

function nearestEven(x) {
  const integer = Math.floor(x)
  return (x-integer === 0.5 && integer%2 === 0) ? integer : Math.round(x)
}

// Hough outputs triples (x, y, radius). Scan indices instead of moving
// the triples, preserving the detector's order when two extrema tie.
function edgeDots(plane, y0, y1, keep) {
  const strip = keep(plane.roi(new cv.Rect(0,y0,width,y1-y0)))
  const centers = keep(new cv.Mat())
  cv.HoughCircles(strip,centers,cv.HOUGH_GRADIENT,1,20,100,20,10,50)
  const v = centers.data32F
  if (!v.length) return null
  let right = 0, bottom = 0
  for (let p=3; p<v.length; p+=3) {
    if (v[p] > v[right]) right = p
    if (v[p+1] > v[bottom+1]) bottom = p
  }
  const rows = [], columns = []
  let sum = 0
  for (let p=0; p<v.length; p+=3) {
    if (v[right]-v[p] <= 10 && Math.abs(v[p+2]-v[right+2]) <= 3) {
      sum += v[p]
      rows.push(y0+Math.floor(v[p+1]))
    }
    if (v[bottom+1]-v[p+1] <= 10 && Math.abs(v[p+2]-v[bottom+2]) <= 3)
      columns.push(Math.floor(v[p]))
  }
  const order = (a,b)=>a-b
  return {rows:rows.sort(order), columns:columns.sort(order), anchor:Math.trunc(Math.fround(sum/rows.length))}
}

// Compute one homography for the edge map, mask and review image.
function rectifier(frame, keep) {
  const vertices = points => keep(cv.matFromArray(4,1,cv.CV_32FC2,points))
  const matrix = keep(cv.getPerspectiveTransform(vertices(frame.flat()),vertices(outputFrame)))
  const size = new cv.Size(width,height)
  return input => {
    const result = keep(new cv.Mat())
    cv.warpPerspective(input,result,matrix,size)
    return result
  }
}

function detectGrid(warped, keep) {
  const digits = edgeDots(warped,100,620,keep)
  const responses = edgeDots(warped,920,height,keep)
  if (!digits || !responses) return {issue:NO_CORNERS}
  const slots = template(digits.anchor).digitX
  if (digits.rows.length !== 10 || slots[0]<0 ||
      responses.rows.length !== 20 || responses.columns.length<24) return {issue:NO_GRID}
  return {
    digitX:slots.map(nearestEven), digitY:digits.rows,
    answerX:responses.columns, answerY:responses.rows
  }
}

export function recognize(raster) {
  const resources = []
  function keep(resource) { resources.push(resource); return resource }
  const image = () => keep(new cv.Mat())
  try {
    const color = keep(cv.matFromImageData(raster))
    const luminance = image()
    cv.cvtColor(color,luminance,raster.bgra ? cv.COLOR_BGRA2GRAY : cv.COLOR_RGBA2GRAY)
    const sigma = Math.min(color.rows,color.cols) * 0.00056569
    cv.GaussianBlur(luminance,luminance,new cv.Size(0,0),sigma)
    const outline = image()
    cv.Canny(luminance,outline,100,300,3,true)
    const frame = sheetFrame(cv,outline,keep)
    if (!frame) return {issue:NO_CORNERS}
    const rectify = rectifier(frame,keep)
    const grid = detectGrid(rectify(outline),keep)
    if (grid.issue) return grid

    // Local contrast and thresholding use the scanner's original resolution.
    const enhance = keep(new cv.CLAHE(4,new cv.Size(8,8)))
    enhance.apply(luminance,luminance)
    cv.threshold(luminance,luminance,0,255,cv.THRESH_OTSU)
    const sheet = sampleSheet(cv,rectify(luminance),grid,keep)
    const preview = rectify(color)
    if (raster.bgra) cv.cvtColor(preview,preview,cv.COLOR_BGRA2RGBA)
    grid.answerX.length = 24
    const data = Uint8ClampedArray.from(preview.data)
    return {sheet,grid,image:{width,height,data}}
  } finally {
    while (resources.length) resources.pop().delete()
  }
}
