import { makeArchive } from './archive.js'
import { resultText } from './format.js'
import { eachCell, template, toggle } from './grid.js'
import { baseline, assess, suggest, readRoster } from './review.js'

const $ = id => document.getElementById(id)
const text = (id, value) => { $(id).textContent = value }
const canvas = $('marks'), ctx = canvas.getContext('2d')
let job, timer, pendingScan, imageURL
let batch, base, reports, current = 0, roster = new Map(), history = []
let dirty = false, revision = 0
const isAvailable = () => batch && !reports[current].unavailable
const grid = () => batch.grids[current] || template()

function screen(active) {
  for (const id of ['home', 'busy', 'ready', 'review']) $(id).hidden = id !== active
  $('notice').hidden = true
  $('oldResults').hidden = active !== 'home'
}
function notice(message) {
  text('notice', message)
  $('notice').hidden = false
  $('notice').scrollIntoView({ block: 'nearest' })
}
function stop() {
  clearTimeout(timer)
  if (job) {
    job.worker?.terminate()
    job = null
  }
}
function fail(message) {
  stop()
  screen('home')
  if (message.includes('matching results TXT') && $('zipFile').files.length) {
    text('pairName', 'This ZIP contains images only. Select the matching results TXT.')
    $('pair').hidden = false
    $('pair').scrollIntoView({ block: 'nearest' })
    return
  }
  notice(message)
}
function watchdog() {
  clearTimeout(timer)
  timer = setTimeout(() => fail('No progress for 90 seconds. Try a smaller batch or check the file.'), 90000)
}

function start(file, companion, list = new Map()) {
  if (!file || job) return
  if (!/\.(zip|pdf)$/i.test(file.name)) return notice('Choose a PDF or a results ZIP.')
  const zip = /\.zip$/i.test(file.name)
  screen('busy')
  text('busyName', file.name)
  text('status', zip ? 'Opening results…' : 'Loading OpenCV and PDFium online… Your PDF stays on this device.')
  $('progress').removeAttribute('value')
  try {
    job = {}
    const worker = job.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
    worker.onerror = e => fail(e.message || 'Could not start the local reader.')
    worker.onmessageerror = () => fail('Could not read the results from the worker.')
    worker.onmessage = ({ data }) => {
      if (job?.worker !== worker) return
      if (data.error) return fail(data.error)
      if (data.progress) {
        const { index, total, attempt, page } = data.progress
        $('progress').max = total
        $('progress').value = index
        text('status', index + ' of ' + total + ' sheets processed' +
          (attempt > 1 ? ' · Sheet ' + page + ' · Alignment attempt ' + attempt : ''))
        watchdog()
      } else {
        stop()
        if (zip) openBatch(data.result, file.name, list)
        else {
          pendingScan = data.result
          screen('ready')
        }
      }
    }
    worker.postMessage({ file, companion })
    watchdog()
  } catch (e) { fail(e.message) }
}

function fileInput(id, callback) {
  $(id).onchange = () => {
    const file = $(id).files[0]
    $(id).value = ''
    if (file) callback(file)
  }
}
function selectArchive(open) {
  $('have_result').hidden = !open
  $('oldResults').setAttribute('aria-expanded', String(open))
  text('oldResults', open ? 'Hide existing results' : 'Already have scan results?')
}

$('oldResults').onclick = () => selectArchive($('have_result').hidden)
$('process').onclick = () => {
  const file = $('pdf').files[0]
  if (!file || !/\.pdf$/i.test(file.name)) return notice('Please choose a PDF file.')
  start(file)
}
$('pdfUpload').ondragover = event => { event.preventDefault(); $('pdfUpload').classList.add('drag') }
$('pdfUpload').ondragleave = () => $('pdfUpload').classList.remove('drag')
$('pdfUpload').ondrop = event => {
  event.preventDefault()
  $('pdfUpload').classList.remove('drag')
  if (event.dataTransfer.files.length !== 1) return notice('Choose one file at a time.')
  const file = event.dataTransfer.files[0]
  if (/\.zip$/i.test(file.name)) {
    selectArchive(true)
    $('zipFile').files = event.dataTransfer.files
    $('zipFile').onchange()
    $('openZip').click()
  } else {
    $('pdf').files = event.dataTransfer.files
    $('process').click()
  }
}
$('zipFile').onchange = () => {
  $('companion').value = ''
  $('pair').hidden = true
  $('notice').hidden = true
}
$('cancel').onclick = () => { stop(); screen('home') }
for (const id of ['pdf','companion','studentIDInput','zipRoster']) {
  $(id).onchange = () => { $('notice').hidden = true }
}

async function selectedRoster(file) {
  if (!file) return new Map()
  if (file.size > 16*1024*1024) throw new Error('Roster too large.')
  return readRoster(await file.text())
}

// Both entry points accept an optional roster before selecting the first flagged sheet.
async function verify(zip) {
  $('notice').hidden = true
  const file = zip ? $('zipFile').files[0] : $('pdf').files[0]
  if (zip && !/\.zip$/i.test(file?.name || '')) return notice('Please choose a results ZIP.')
  const companion = $('companion').files[0]
  if (zip && !$('pair').hidden && !companion) return notice('Please choose the matching results TXT.')
  const button = $(zip ? 'openZip' : 'verifyCurrentZip')
  button.disabled = true
  try {
    const list = await selectedRoster($(zip ? 'zipRoster' : 'studentIDInput').files[0])
    if (zip) start(file, companion, list)
    else if (pendingScan) openBatch(pendingScan, file.name, list)
  } catch (e) { notice(e.message) }
  finally { button.disabled = false }
}
$('openZip').onclick = () => verify(true)
$('verifyCurrentZip').onclick = () => verify(false)
for (const id of ['guide','credits']) {
  $(id+'Btn').onclick = () => $(id).showModal()
  $(id).querySelector('.close').onclick = () => $(id).close()
}
$('creditsBtn').addEventListener('click', async () => {
  const pre = $('credits').querySelector('pre')
  try {
    const response = await fetch(new URL('../licenses.txt',import.meta.url))
    if (!response.ok) throw new Error()
    pre.textContent = await response.text()
  } catch { pre.textContent = 'See licenses.txt in the site folder.' }
})

function openBatch(result, filename, list) {
  pendingScan = null
  setRoster(list)
  batch = result
  base = baseline(batch)
  reports = batch.sheets.map(report)
  history = []
  dirty = false
  revision++
  text('fileName', filename)
  text('total', batch.sheets.length)
  $('page').max = batch.sheets.length
  text('saveInfo', '')
  $('batchDetails').open = false
  $('showMarks').checked = true
  setZoom(false)
  screen('review')
  showPage(Math.max(0, reports.findIndex(r => r.flagged)))
  window.scrollTo(0,0)
}
function report(sheet, i) { return assess(sheet, batch.images[i], base, roster) }
function releaseImage() {
  $('image').onerror = null
  $('image').removeAttribute('src')
  if (imageURL) URL.revokeObjectURL(imageURL)
  imageURL = null
}
function showPage(i) {
  if (!batch || !Number.isInteger(i) || i < 0 || i >= reports.length) {
    $('page').value = current + 1
    return
  }
  releaseImage()
  current = i
  $('page').value = i+1
  text('percentage', Math.round((i+1) * 100 / reports.length) + '%')
  $('prev').disabled = !i
  $('next').disabled = i === reports.length-1
  $('search').value = ''
  $('matches').replaceChildren()
  if (isAvailable()) {
    imageURL = URL.createObjectURL(batch.images[i])
    $('image').onerror = () => {
      reports[i] = { flagged: true, unavailable: 'The image could not be decoded.' }
      showPage(i)
    }
    $('image').src = imageURL
  }
  document.querySelector('.sheetScroll').scrollTo(0,0)
  update()
}

function flagTarget(step) {
  for (let i = current + step; i >= 0 && i < reports.length; i += step)
    if (reports[i].flagged) return i
  return -1
}
function button(label, click) {
  const el = document.createElement('button')
  el.textContent = label
  el.onclick = click
  return el
}
function summary() {
  const flagged = [], unavailable = reports.filter(r => r.unavailable).length
  reports.forEach((r,i) => { if (r.flagged) flagged.push(i) })
  text('summary', (reports.length - unavailable) + ' of ' + reports.length + ' readable · ' +
    flagged.length + ' flagged' + (unavailable ? ' (' + unavailable + ' unavailable)' : ''))
  $('prevIssue').disabled = flagTarget(-1) < 0
  $('nextIssue').disabled = flagTarget(1) < 0
  const at = flagged.findIndex(i => i >= current)
  const start = Math.max(0, Math.min(flagged.length-60, (at < 0 ? flagged.length : at) - 25))
  $('flags').replaceChildren(...flagged.slice(start, start+60).map(i => {
    const b = button(i+1, () => showPage(i))
    b.title = reports[i].unavailable || 'Review sheet ' + (i+1)
    if (i === current) b.setAttribute('aria-current', 'page')
    return b
  }))
}
function update() {
  summary()
  const r = reports[current], s = batch.sheets[current]
  const unavailable = !!r.unavailable
  $('paper').hidden = $('details').hidden = document.querySelector('.paperTools').hidden = unavailable
  $('missing').hidden = !unavailable
  $('lookup').hidden = !roster.size || unavailable
  $('studentIDSign').hidden = !r.idIssue
  $('studentIDSign').title = r.idIssue || ''
  $('scriptVersionSign').hidden = !r.versionIssue
  $('verification').hidden = unavailable
  $('studentIdCheck').replaceChildren()
  text('problem_questions', r.questions?.length ? 'Potentially problematic questions: ' + r.questions.join(', ') : '')
  if (unavailable) { text('reason', r.unavailable); return }
  $('undo').disabled = !history.length
  text('idValue', s.id.trim() || '—')
  text('versionValue', s.version.trim() || '—')
  text('digits', s.id.replaceAll(' ', '').length)
  text('answered', r.count + ' questions answered')
  $('answered').classList.toggle('error', r.countIssue)
  const info = [
    r.idIssue,
    r.versionIssue && 'Expected 12 script digits',
    r.countIssue && 'Typical answer count in this batch is ' + base.count
  ]
  text('issues', info.filter(Boolean).join(' · '))
  if (r.idIssue && roster.size) {
    const suggested = suggest(s.id, roster)
    text('studentIdCheck', r.idIssue)
    if (suggested) {
      const apply = button('Apply ' + labelFor(suggested), () => applyID(suggested))
      apply.className = 'link'
      $('studentIdCheck').append(apply)
    }
  }
  draw()
}
function draw() {
  ctx.clearRect(0,0,canvas.width,canvas.height)
  if (!$('showMarks').checked || !isAvailable()) return
  const sheet = batch.sheets[current], issues = reports[current].questions
  ctx.lineWidth = 2.5
  eachCell(grid(), (x,y,field,index,value) => {
    const answer = field === 'answers', code = sheet[field][index]
    if (answer && value === 0 && issues.includes(index+1)) {
      ctx.strokeStyle = '#ff00ff'
      ctx.beginPath()
      ctx.arc(x-67,y,22,0,2*Math.PI)
      ctx.stroke()
    }
    if (answer ? (code & (1 << value)) : code === String(value)) {
      ctx.strokeStyle = answer && (code & (code-1)) ? 'red' : 'blue'
      ctx.strokeRect(x-22.5,y-21.5,45,43)
    }
  })
}

function edit(change) {
  if (!isAvailable()) return
  const s = batch.sheets[current]
  history.push({ i: current, before: structuredClone(s) })
  if (history.length > 200) history.shift()
  change(s)
  changed(current)
  update()
}
function changed(i) {
  dirty = true
  revision++
  reports[i] = report(batch.sheets[i],i)
  text('saveInfo', 'Unsaved edits. Save ZIP to resume later or export the verified TXT.')
}
$('undo').onclick = () => {
  const entry = history.pop()
  if (!entry) return
  batch.sheets[entry.i] = entry.before
  changed(entry.i)
  showPage(entry.i)
}
canvas.onclick = e => {
  if (!isAvailable() || !$('showMarks').checked) return
  const rect = canvas.getBoundingClientRect()
  const x = (e.clientX - rect.left) * canvas.width / rect.width
  const y = (e.clientY - rect.top) * canvas.height / rect.height
  let nearest = 22*22, hit
  eachCell(grid(), (cx,cy,field,index,value) => {
    const d = (x-cx)**2 + (y-cy)**2
    if (d < nearest) { nearest = d; hit = [field,index,value] }
  })
  if (hit) edit(sheet => toggle(sheet,...hit))
}
function setZoom(large) {
  $('paper').classList.toggle('large', large)
  text('zoom', large ? 'Fit width' : 'Zoom in')
}
$('zoom').onclick = () => setZoom(!$('paper').classList.contains('large'))
$('showMarks').onchange = draw
$('prev').onclick = () => showPage(current-1)
$('next').onclick = () => showPage(current+1)
$('prevIssue').onclick = () => showPage(flagTarget(-1))
$('nextIssue').onclick = () => showPage(flagTarget(1))
$('page').onchange = () => showPage(Number($('page').value)-1)
$('page').onkeydown = e => { if (e.key === 'Enter') e.target.blur() }
document.addEventListener('keydown', e => {
  if (!batch || e.target.tagName === 'INPUT' || document.querySelector('dialog[open]') ||
      e.altKey || e.metaKey || e.ctrlKey) return
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    const step = e.key === 'ArrowRight' ? 1 : -1
    showPage(e.shiftKey ? flagTarget(step) : current+step)
  }
})

function labelFor(id) { return roster.get(id) ? id + ' · ' + roster.get(id) : id }
function applyID(id) {
  edit(s => { s.id = id.padEnd(18) })
  $('search').value = ''
  $('matches').replaceChildren()
}
function setRoster(list) {
  roster = list
  $('notice').hidden = true
  $('remove').hidden = !list.size
  $('chooseRoster').hidden = !!list.size
  text('rosterInfo', list.size ? list.size + ' IDs loaded. Click a match to apply it.' : 'Optional. Check IDs against a TXT file.')
  $('matches').replaceChildren()
  $('search').value = ''
  if (batch) {
    reports = batch.sheets.map(report)
    update()
  }
}
$('chooseRoster').onclick = () => $('roster').click()
$('remove').onclick = () => setRoster(new Map())
fileInput('roster', async file => {
  const target = batch
  try {
    const list = await selectedRoster(file)
    if (batch === target) setRoster(list)
  } catch (e) { notice(e.message) }
})
$('search').oninput = () => {
  const term = $('search').value.trim().toLowerCase(), results = $('matches')
  results.replaceChildren()
  if (!term) return
  for (const [id,name] of roster) {
    if (id.includes(term) || name.toLowerCase().includes(term))
      results.append(button(labelFor(id), () => applyID(id)))
    if (results.childElementCount === 40) break
  }
  if (!results.childElementCount) results.textContent = 'No matches'
}

function download(blob, name, savedRevision) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
  if (savedRevision === revision) {
    dirty = false
    if (batch) text('saveInfo', 'Download started for ' + name)
  }
}
$('exportTxt').onclick = () => download(new Blob([resultText(batch.sheets)], { type: 'text/plain;charset=utf-8' }),
  batch.name + '_updated.txt', revision)
async function saveZip(source) {
  const controls = ['scanZip','verifyCurrentZip','back','exportZip','reset']
  for (const id of controls) $(id).disabled = true
  const saved = revision
  if (batch) text('saveInfo', 'Preparing ZIP…')
  else text('scanZip', 'Preparing ZIP…')
  try { download(await makeArchive(source), source.name + '_results.zip', saved) }
  catch (e) { notice(e.message); text('saveInfo', 'Could not save ZIP. You can still export TXT.') }
  finally {
    for (const id of controls) $(id).disabled = false
    text('scanZip', 'Save scan results ZIP for later verification')
  }
}
$('scanZip').onclick = () => saveZip(pendingScan)
$('exportZip').onclick = () => saveZip(batch)
$('back').onclick = $('reset').onclick = () => {
  if (dirty && !confirm('Discard unsaved edits and start a new batch?')) return
  releaseImage()
  pendingScan = batch = base = reports = null
  for (const input of document.querySelectorAll('input[type="file"]')) input.value = ''
  selectArchive(false)
  $('pair').hidden = true
  history = []
  dirty = false
  setRoster(new Map())
  screen('home')
  window.scrollTo(0,0)
}
window.addEventListener('beforeunload', event => {
  if (dirty) { event.preventDefault(); event.returnValue = true }
})
