// SPDX-License-Identifier: MIT
// Process the entire rectified sheet once. An integral image stores the
// sum above and to the left of every pixel, including an empty first row
// and column. Each 36 px sample takes four lookups, with no per-cell Mats.
export function sampleSheet(cv, page, grid, keep) {
  const paper = keep(new cv.Mat())
  const sums = keep(new cv.Mat())
  const kernel = keep(cv.getStructuringElement(cv.MORPH_RECT,new cv.Size(3,3)))
  cv.dilate(page,paper,kernel)
  cv.integral(paper,sums,cv.CV_32S)
  const width = page.cols
  const stride = sums.cols
  const data = sums.data32S

  function collect(columns, rows, start, end) {
    return rows.map(cy => {
      const top = Math.min(end-1, Math.max(start,cy-18))
      const bottom = Math.min(end,top+36)
      return columns.map(cx => {
        const left = Math.min(width-1,Math.max(0,cx-18))
        const right = Math.min(left+36,width)
        const total = data[bottom*stride+right] + data[top*stride+left]
                    - data[top*stride+right] - data[bottom*stride+left]
        const pixels = (right-left)*(bottom-top)
        return 1 - total*(1/pixels)/255
      })
    })
  }
  const numbers = collect(grid.digitX,grid.digitY,100,620)
  const choices = collect(grid.answerX,grid.answerY,920,page.rows)
  return classify(numbers,choices)
}

export function digitThreshold(samples) {
  const list = samples.slice().sort((x,y)=>x-y)
  const lower = list[Math.floor(list.length/4)]
  const upper = list[Math.floor(3*list.length/4)]
  return Math.min(.45,upper + (upper-lower)*1.5)
}

export function answerThreshold(samples) {
  const count = samples.length
  let average = 0, squaredError = 0
  for (const value of samples) average += value
  average /= count
  for (const value of samples) squaredError += (value-average)**2
  return Math.max(.1,average + 2*Math.sqrt(squaredError/count))
}

export function classify(numbers, choices) {
  function numberField(start, end) {
    const cutoff = digitThreshold(numbers.flatMap(row=>row.slice(start,end)))
    let text = ''
    for (let col=start; col<end; col++) {
      const digit = numbers.findLastIndex(row=>row[col] > cutoff)
      text += digit < 0 ? ' ' : String(digit)
    }
    return text
  }
  // Extra detected columns contribute to statistics but not to the 80 answers.
  const cutoff = answerThreshold(choices.flat())
  const answers = Array.from({length:80},(_,index)=>{
    const offset = Math.floor(index/20)*6
    const row = choices[index%20]
    let bits = 0
    for (let bit=0; bit<6; bit++) {
      if (row[offset+bit] > cutoff) bits |= 1 << bit
    }
    return bits
  })
  return {id:numberField(0,18),version:numberField(18,30),answers}
}
