// ============================================================
// TABLEAU STRATÉGIQUE
// Les positions (champions et traits) sont stockées entre 0 et 1,
// par rapport à la carte : elles restent justes quelle que soit la
// taille de l'écran, et la sauvegarde reste légère.
// ============================================================

const SAVE_KEY  = "draftforge_board"
const MAX_UNDO  = 50
const MAX_ZOOM  = 6

const board = {
  tokens:  [], // { id, champId, imgSrc, xPct, yPct, team }
  strokes: [], // { color, size, points: [[x, y], ...] }
}
const undoStack = []
const redoStack = []

const view  = { zoom: 1, x: 0, y: 0 }
const brush = { color: "#e84040", size: 5 }
let tool        = "hand" // "hand" ou "pen"
let team        = "blue"
let nextTokenId = 0

const el       = id => document.getElementById(id)
const canvas   = el("board-canvas")
const ctx      = canvas.getContext("2d")
const mapOuter = el("board-map-outer")
const mapInner = el("board-map-inner")
const tokensEl = el("board-tokens")
const strip    = el("board-champs-strip")
const toolbar  = document.querySelector(".board-toolbar")

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const round = value => Math.round(value * 10000) / 10000

// Position du pointeur sur la carte, entre 0 et 1 (zoom compris)
function mapPosition(e) {
  const rect = mapInner.getBoundingClientRect()
  return [
    round(clamp((e.clientX - rect.left) / rect.width,  0, 1)),
    round(clamp((e.clientY - rect.top)  / rect.height, 0, 1)),
  ]
}

// Garde un seul bouton actif dans un groupe
function activate(buttons, active) {
  buttons.forEach(btn => btn.classList.toggle("active", btn === active))
}


// ============================================================
// SAUVEGARDE, ANNULER / RÉTABLIR
// ============================================================
function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(board))
  } catch (e) {
    console.warn("Sauvegarde du tableau impossible (stockage plein)")
  }
  renderButtons()
}

function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY))
    if (!saved) return
    board.tokens  = (saved.tokens || []).map(token => ({ ...token, id: nextTokenId++ }))
    board.strokes = saved.strokes || []
  } catch (e) {
    localStorage.removeItem(SAVE_KEY)
  }
}

// Un trait n'est jamais modifié après coup : copier la liste suffit
function snapshot() {
  return { tokens: board.tokens.map(token => ({ ...token })), strokes: [...board.strokes] }
}

// À appeler juste avant chaque modification
function pushUndo() {
  undoStack.push(snapshot())
  if (undoStack.length > MAX_UNDO) undoStack.shift()
  redoStack.length = 0
}

function travel(from, to) {
  if (!from.length) return
  to.push(snapshot())
  Object.assign(board, from.pop())
  render()
  save()
}
const undo = () => travel(undoStack, redoStack)
const redo = () => travel(redoStack, undoStack)

function clearBoard() {
  board.tokens  = []
  board.strokes = []
  undoStack.length = 0
  redoStack.length = 0
  render()
  save()
}


// ============================================================
// AFFICHAGE
// ============================================================
function render() {
  tokensEl.replaceChildren(...board.tokens.map(createToken))
  redrawStrokes()
  renderButtons()
}

function renderButtons() {
  el("btn-undo").disabled  = !undoStack.length
  el("btn-redo").disabled  = !redoStack.length
  el("btn-clear").disabled = !(board.tokens.length || board.strokes.length || undoStack.length)
}

function drawStroke({ color, size, points }, from = 0) {
  ctx.strokeStyle = color
  ctx.lineWidth   = size * canvas.width
  ctx.lineCap = ctx.lineJoin = "round"
  ctx.beginPath()
  points.slice(from).forEach(([x, y], i) => {
    if (i === 0) ctx.moveTo(x * canvas.width, y * canvas.height)
    ctx.lineTo(x * canvas.width, y * canvas.height)
  })
  ctx.stroke()
}

function redrawStrokes() {
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  board.strokes.forEach(stroke => drawStroke(stroke))
}

function resizeCanvas() {
  const ratio  = window.devicePixelRatio || 1
  const width  = Math.round(mapOuter.clientWidth  * ratio)
  const height = Math.round(mapOuter.clientHeight * ratio)
  if (canvas.width === width && canvas.height === height) return
  canvas.width  = width
  canvas.height = height
  redrawStrokes()
}


// ============================================================
// ZOOM ET DÉPLACEMENT DE LA CARTE
// ============================================================
function applyView() {
  // Ne jamais laisser voir le fond autour de la carte
  view.x = clamp(view.x, mapOuter.clientWidth  * (1 - view.zoom), 0)
  view.y = clamp(view.y, mapOuter.clientHeight * (1 - view.zoom), 0)
  mapInner.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`
}

function onWheel(e) {
  e.preventDefault()
  const rect   = mapOuter.getBoundingClientRect()
  const mouseX = e.clientX - rect.left
  const mouseY = e.clientY - rect.top
  const zoom   = clamp(view.zoom * (e.deltaY < 0 ? 1.12 : 0.88), 1, MAX_ZOOM)
  // Le point sous la souris ne bouge pas
  view.x = mouseX - (mouseX - view.x) * (zoom / view.zoom)
  view.y = mouseY - (mouseY - view.y) * (zoom / view.zoom)
  view.zoom = zoom
  applyView()
}


// ============================================================
// GESTES (souris, doigt, stylet)
// Suit le pointeur jusqu'à ce qu'il soit relâché.
// ============================================================
function trackPointer(e, target, onMove, onEnd = () => {}) {
  e.preventDefault()
  target.setPointerCapture(e.pointerId)
  const end = () => {
    target.removeEventListener("pointermove", onMove)
    target.removeEventListener("pointerup", end)
    target.removeEventListener("pointercancel", end)
    onEnd()
  }
  target.addEventListener("pointermove", onMove)
  target.addEventListener("pointerup", end)
  target.addEventListener("pointercancel", end)
}

function startPan(e) {
  // Au doigt, on laisse la page défiler
  if (tool !== "hand" || e.pointerType !== "mouse" || e.button !== 0 || e.target.closest(".board-token")) return
  const startX = e.clientX - view.x
  const startY = e.clientY - view.y
  mapOuter.classList.add("panning")
  trackPointer(e, mapOuter, ev => {
    view.x = ev.clientX - startX
    view.y = ev.clientY - startY
    applyView()
  }, () => mapOuter.classList.remove("panning"))
}

function startStroke(e) {
  if (!e.isPrimary || e.button !== 0) return
  pushUndo()
  const stroke = { ...brush, size: round(brush.size / mapOuter.clientWidth), points: [mapPosition(e)] }
  board.strokes.push(stroke)
  drawStroke(stroke)
  trackPointer(e, canvas, ev => {
    stroke.points.push(mapPosition(ev))
    drawStroke(stroke, stroke.points.length - 2)
  }, save)
}

// Relâcher un champion hors de la carte le supprime
function startTokenDrag(e, token, node) {
  if (!e.isPrimary || e.button !== 0) return
  let moved   = false
  let outside = false

  trackPointer(e, node, ev => {
    if (!moved) { pushUndo(); moved = true }
    ;[token.xPct, token.yPct] = mapPosition(ev)
    placeToken(node, token)
    outside = !mapOuter.contains(document.elementFromPoint(ev.clientX, ev.clientY))
    node.classList.toggle("removing", outside)
    strip.classList.toggle("drag-remove", outside)
  }, () => {
    strip.classList.remove("drag-remove")
    if (!moved) return
    if (outside) {
      board.tokens = board.tokens.filter(other => other !== token)
      node.remove()
    }
    save()
  })
}


// ============================================================
// CHAMPIONS
// ============================================================
function placeToken(node, token) {
  node.style.left = token.xPct * 100 + "%"
  node.style.top  = token.yPct * 100 + "%"
}

function createToken(token) {
  const node = document.createElement("div")
  node.className  = "board-token team-" + token.team
  node.dataset.id = token.id
  const img = document.createElement("img")
  img.src = token.imgSrc
  img.alt = token.champId
  node.appendChild(img)
  placeToken(node, token)
  node.addEventListener("pointerdown", e => startTokenDrag(e, token, node))
  return node
}

function addToken(champ, [xPct, yPct]) {
  pushUndo()
  const token = { id: nextTokenId++, champId: champ.id, imgSrc: champ.icon, xPct, yPct, team }
  board.tokens.push(token)
  tokensEl.appendChild(createToken(token))
  save()
}

async function loadStrip() {
  const list = await loadChampionsInto(strip)
  if (!list) return

  const champions = new Map(list.map(champ => [champ.id, champ]))
  strip.append(...list.map(champ => {
    const card = document.createElement("div")
    card.className    = "board-champ-card"
    card.draggable    = true
    card.title        = champ.name
    card.dataset.name = normalizeName(champ.name)
    card.appendChild(championIcon(champ))
    card.addEventListener("dragstart", e => e.dataTransfer.setData("text/plain", champ.id))
    card.addEventListener("click", () => addToken(champ, [0.5, 0.5]))
    return card
  }))

  mapOuter.addEventListener("dragover", e => e.preventDefault())
  mapOuter.addEventListener("drop", e => {
    e.preventDefault()
    const champ = champions.get(e.dataTransfer.getData("text/plain"))
    if (champ) addToken(champ, mapPosition(e))
  })
  el("board-search").addEventListener("input", e => {
    const search = normalizeName(e.target.value)
    strip.querySelectorAll(".board-champ-card").forEach(card => {
      card.classList.toggle("is-hidden", !card.dataset.name.includes(search))
    })
  })
}


// ============================================================
// DÉMARRAGE
// ============================================================
function setTool(name) {
  tool = name
  activate(toolButtons, [...toolButtons].find(btn => btn.dataset.tool === name))
  toolbar.classList.toggle("pen-inactive", name !== "pen")
  mapOuter.dataset.tool = name // le CSS gère le curseur et ce qui reçoit les clics
}

const toolButtons  = document.querySelectorAll(".board-tool")
const colorButtons = document.querySelectorAll(".board-color")
const teamButtons  = document.querySelectorAll(".board-team")

toolButtons.forEach(btn => btn.addEventListener("click", () => setTool(btn.dataset.tool)))
colorButtons.forEach(btn => btn.addEventListener("click", () => {
  activate(colorButtons, btn)
  brush.color = btn.dataset.color
}))
teamButtons.forEach(btn => btn.addEventListener("click", () => {
  activate(teamButtons, btn)
  team = strip.dataset.team = btn.dataset.team
}))
el("brush-size").addEventListener("input", e => {
  brush.size = Number(e.target.value)
  el("brush-label").textContent = brush.size + "px"
})

el("btn-undo").addEventListener("click", undo)
el("btn-redo").addEventListener("click", redo)
el("btn-clear").addEventListener("click", () => confirmDialog({
  title: "confirmClearTitle", message: "confirmClearMsg", yes: "confirmClearYes", no: "confirmClearNo",
}, clearBoard))
document.addEventListener("keydown", e => {
  if (!(e.ctrlKey || e.metaKey) || e.target.matches("input[type=text]")) return
  const key = e.key.toLowerCase()
  if (key !== "z" && key !== "y") return
  e.preventDefault()
  if (key === "y" || e.shiftKey) redo()
  else undo()
})

mapOuter.addEventListener("pointerdown", startPan)
// Au doigt, évite que l'appui qui suit un geste rapide soit ignoré par le navigateur
mapOuter.addEventListener("touchstart", e => {
  if (tool === "pen" || e.target.closest(".board-token")) e.preventDefault()
}, { passive: false })
mapOuter.addEventListener("wheel", onWheel, { passive: false })
canvas.addEventListener("pointerdown", startStroke)
window.addEventListener("resize", () => { resizeCanvas(); applyView() })

setTool("hand")
restore()
resizeCanvas()
render()
loadStrip()
