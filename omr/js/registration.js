// SPDX-License-Identifier: MIT
// The three square targets and the notched origin form a frame.
// Work in scanner pixels until a complete frame has been selected.
const tolerance = 0.15
const insideBand = (v, unit) => Math.abs(v - unit) <= tolerance * unit
const subtract = ([x,y],[u,v]) => [x-u, y-v]
const cross = ([x,y],[u,v]) => x*v - y*u
const size2 = ([x,y]) => x*x + y*y
const maxCos = Math.sin(tolerance * Math.PI / 2)

function polygon(coords) {
  const count = coords.length / 2
  if (count !== 4 && count !== 6) return
  const points = []
  for (let i=0; i<coords.length; i+=2) points.push([coords[i],coords[i+1]])
  const sides = points.map((p,i) => subtract(points[(i+1)%count],p))
  const lengths = sides.map(d => Math.sqrt(size2(d)))
  for (let k=0; k<count; k++) {
    const j = (k+1)%count
    const [a,b] = sides[k], [c,d] = sides[j]
    const dot = Math.abs(a*c + b*d)
    const scale = lengths[k]*lengths[j]
    if (!scale || Math.round(10000*dot/scale) > 10000*maxCos) return
  }
  return {points, lengths}
}

function markers(cv, edges, keep) {
  const paths = keep(new cv.MatVector())
  const simplified = keep(new cv.Mat())
  const squares = [], notches = []
  cv.findContours(edges,paths,keep(new cv.Mat()),cv.RETR_TREE,cv.CHAIN_APPROX_SIMPLE)
  for (let n=0; n<paths.size(); n++) {
    const path = paths.get(n)
    try {
      const epsilon = cv.arcLength(path,true) / 20
      cv.approxPolyDP(path,simplified,epsilon,true)
      if (simplified.rows !== 4 && simplified.rows !== 6) continue
      const candidate = polygon(simplified.data32S)
      if (!candidate) continue
      if (candidate.points.length === 4) squares.push(candidate)
      else notches.push(candidate)
    } finally { path.delete() }
  }
  return {squares, notches}
}

// Look for a pair of consecutive double-length sides. The scan order
// at the polygon seam matters for compatibility with existing sheets.
function axes({points, lengths}) {
  const longest = [...lengths].sort((a,b)=>b-a)
  const joint = lengths.findIndex((length,i) =>
    length >= longest[1] && lengths[i+1] >= longest[1])
  if (joint < 0) return
  const unit = (longest[0]/2 + longest[1]/2 + longest.slice(2).reduce((a,b)=>a+b)) / 6
  if (!longest.every((length,i)=>insideBand(length,unit*(i<2 ? 2 : 1)))) return

  const origin = points[joint+1]
  const v = subtract(points[joint],origin)
  const u = subtract(points[(joint+5)%6],points[joint])
  const area = cross(u,v)
  if (!area) return
  return {origin, unit, locate(center) {
    const delta = subtract(center,origin)
    return [Math.trunc(cross(delta,v)/area), Math.trunc(cross(u,delta)/area)]
  }}
}

function centerOf(points) {
  return [0,1].map(axis => {
    const values = points.map(p=>p[axis])
    return Math.floor((Math.min(...values)+Math.max(...values))/2)
  })
}

function outside(points, center) {
  let best, score = -1
  for (const p of points) {
    const radius = size2(subtract(p,center))
    if (radius >= score) { best = p; score = radius }
  }
  return best
}

export function sheetFrame(cv, edges, keep) {
  const {squares,notches} = markers(cv,edges,keep)
  // Expected marker centres in the coordinate system of the L.
  const targets = [[40,0.5],[40,32],[0.5,32]]
  for (const notch of notches) {
    const basis = axes(notch)
    if (!basis) continue
    const hits = new Map()
    for (const square of squares) {
      if (!square.lengths.every(v=>insideBand(v,basis.unit))) continue
      const [x,y] = basis.locate(centerOf(square.points))
      const slot = targets.findIndex(([u,v])=>Math.max(Math.abs(u-x),Math.abs(v-y)) < 12)
      if (slot < 0 || hits.has(slot)) continue
      hits.set(slot,square.points)
      if (hits.size === 3) {
        const a = basis.origin
        const c = outside(hits.get(1),a)
        const mid = centerOf([a,c])
        return [a,outside(hits.get(0),mid),c,outside(hits.get(2),mid)]
      }
    }
  }
  return null
}
