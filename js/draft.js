// ============================================================
// SIMULATEUR DE DRAFT
// Tout l'affichage se déduit de `state` : on modifie l'état,
// puis update() le sauvegarde et redessine ce qui a changé.
// ============================================================

const SAVE_KEY = "draftforge_state"

// Ordre compétitif, écrit pour une équipe bleue qui a le first pick
const DRAFT_ORDER = [
  // Phase 1 — bans
  { team: "blue", type: "ban",  index: 0 },
  { team: "red",  type: "ban",  index: 0 },
  { team: "blue", type: "ban",  index: 1 },
  { team: "red",  type: "ban",  index: 1 },
  { team: "blue", type: "ban",  index: 2 },
  { team: "red",  type: "ban",  index: 2 },
  // Phase 1 — picks
  { team: "blue", type: "pick", index: 0 },
  { team: "red",  type: "pick", index: 0 },
  { team: "red",  type: "pick", index: 1 },
  { team: "blue", type: "pick", index: 1 },
  { team: "blue", type: "pick", index: 2 },
  { team: "red",  type: "pick", index: 2 },
  // Phase 2 — bans
  { team: "red",  type: "ban",  index: 3 },
  { team: "blue", type: "ban",  index: 3 },
  { team: "red",  type: "ban",  index: 4 },
  { team: "blue", type: "ban",  index: 4 },
  // Phase 2 — picks
  { team: "red",  type: "pick", index: 3 },
  { team: "blue", type: "pick", index: 3 },
  { team: "blue", type: "pick", index: 4 },
  { team: "red",  type: "pick", index: 4 },
]

const state = {
  seriesFormat:  3,         // 1, 3 ou 5
  wins:          [],        // vainqueur de chaque game : ["blue", "red"...]
  fearlessPool:  new Set(), // champions des games précédentes (picks et bans)
  usedChampions: [],        // game en cours, dans l'ordre de DRAFT_ORDER
  sidesSwapped:  false,     // true = l'équipe rouge a le first pick
}

const champions = new Map() // id → champion
const cards     = new Map() // id → carte dans la grille
let ready = false           // true une fois la sauvegarde relue

const el = id => document.getElementById(id)
const teamInputs = { blue: el("team-name-blue"), red: el("team-name-red") }
const boButtons  = document.querySelectorAll(".bo-btn")
const refilter   = setupChampionFilter(el("search-input"), document.querySelectorAll(".role-btn"), ".champ-card")


// ============================================================
// VALEURS DÉDUITES DE L'ÉTAT
// ============================================================
function isDraftFinished() { return state.usedChampions.length === DRAFT_ORDER.length }
function countWins(team)   { return state.wins.filter(w => w === team).length }

// "blue", "red", ou null si la série continue.
// Il faut 1 victoire en BO1, 2 en BO3, 3 en BO5.
function getSeriesWinner() {
  const needed = Math.ceil(state.seriesFormat / 2)
  return ["blue", "red"].find(team => countWins(team) >= needed) || null
}

function getStep(turn) {
  const step = DRAFT_ORDER[turn]
  if (!state.sidesSwapped) return step
  return { ...step, team: step.team === "blue" ? "red" : "blue" }
}

function getSlot({ team, type, index }) {
  return document.querySelector(`.${type}-slot[data-team="${team}"][data-index="${index}"]`)
}

function getPhaseKey(turn) {
  if (turn < 6)  return "phase1bans"
  if (turn < 12) return "phase1picks"
  if (turn < 16) return "phase2bans"
  return "phase2picks"
}


// ============================================================
// SAUVEGARDE
// ============================================================
function save() {
  if (!ready) return
  localStorage.setItem(SAVE_KEY, JSON.stringify({
    ...state,
    fearlessPool: [...state.fearlessPool],
    teamBlue:     teamInputs.blue.value,
    teamRed:      teamInputs.red.value,
  }))
}

function restore() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY))
    if (!saved) return
    state.seriesFormat  = saved.seriesFormat  ?? 3
    state.wins          = saved.wins          ?? []
    state.fearlessPool  = new Set(saved.fearlessPool ?? [])
    state.usedChampions = saved.usedChampions ?? []
    state.sidesSwapped  = saved.sidesSwapped  ?? false
    teamInputs.blue.value = saved.teamBlue || ""
    teamInputs.red.value  = saved.teamRed  || ""
  } catch (e) {
    localStorage.removeItem(SAVE_KEY)
  }
}


// ============================================================
// AFFICHAGE
// ============================================================
function update() {
  save()
  render()
}

function render() {
  renderSlots()
  renderCards()
  renderGameCounter()
  renderTurnIndicator()
  renderButtons()
}

function renderSlots() {
  const turn   = state.usedChampions.length
  const active = isDraftFinished() || getSeriesWinner() ? null : getSlot(getStep(turn))

  DRAFT_ORDER.forEach((_, i) => {
    const step = getStep(i)
    const slot = getSlot(step)
    const id   = state.usedChampions[i] || ""
    slot.classList.toggle("slot-active", slot === active)
    if ((slot.dataset.champ || "") === id) return // déjà à jour
    slot.dataset.champ = id
    slot.classList.toggle("slot-filled", id !== "")
    const champ = champions.get(id)
    if (step.type === "ban") slot.replaceChildren(...(champ ? [championIcon(champ)] : []))
    else slot.replaceChildren(...pickContent(champ, slot.dataset.role))
  })
}

// Contenu d'un emplacement de pick : le champion, ou juste le rôle s'il est vide
function pickContent(champ, role) {
  const content = document.createElement("div")
  content.className = "slot-content"
  if (!champ) {
    content.innerHTML = `<span class="slot-role-label">${role}</span>`
    return [content]
  }

  const splash = document.createElement("img")
  splash.className = "slot-splash"
  splash.alt       = ""
  splash.src       = championSplash(champ.id)

  const overlay = document.createElement("div")
  overlay.className = "slot-overlay"

  const info = document.createElement("div")
  info.className = "slot-info"
  info.innerHTML = `<span class="slot-name"></span><span class="slot-role">${role}</span>`
  info.firstChild.textContent = champ.name

  content.append(championIcon(champ, "slot-icon"), info)
  return [splash, overlay, content]
}

function renderCards() {
  const used = new Set(state.usedChampions)
  cards.forEach((card, id) => {
    card.classList.toggle("champ-taken",    used.has(id))
    card.classList.toggle("champ-fearless", state.fearlessPool.has(id))
  })
}

function renderGameCounter() {
  const seriesOver = getSeriesWinner() !== null
  const played     = state.wins.length
  el("game-dots").replaceChildren(...Array.from({ length: state.seriesFormat }, (_, i) => {
    const dot = document.createElement("div")
    dot.className = "game-dot"
    if (i < played) dot.classList.add("done-" + state.wins[i])
    else if (i === played && !seriesOver) dot.classList.add("current")
    return dot
  }))
  el("game-label").textContent = `${t("game")} ${seriesOver ? played : played + 1} / ${state.seriesFormat}`
}

function renderTurnIndicator() {
  const winner = getSeriesWinner()
  const turn   = state.usedChampions.length
  let style, main, action = "", phase = ""

  if (winner) {
    const score = countWins(winner)
    style = winner
    main  = `${t(winner === "blue" ? "winBlue" : "winRed")} ${score}–${state.wins.length - score}`
    phase = t("seriesDone")
  } else if (isDraftFinished()) {
    style = "done"
    main  = t("draftDone")
  } else {
    const step = getStep(turn)
    style  = step.team
    main   = t(step.team === "blue" ? "blueTeam" : "redTeam")
    action = step.type
    phase  = t(getPhaseKey(turn))
  }

  el("turn-indicator").className = "turn-indicator turn-" + style
  el("turn-team").textContent    = main
  el("turn-action").className    = "turn-action action-" + (action || "done")
  el("turn-action").textContent  = action.toUpperCase()
  el("turn-phase").textContent   = phase
}

function renderButtons() {
  const seriesOver   = getSeriesWinner() !== null
  const draftStarted = state.usedChampions.length > 0
  const seriesBegun  = draftStarted || state.wins.length > 0
  const hasNames     = Object.values(teamInputs).some(input => input.value.trim() !== "")

  // Le format se choisit avant le premier ban de la série
  boButtons.forEach(btn => {
    btn.disabled = seriesBegun
    btn.classList.toggle("active", Number(btn.dataset.bo) === state.seriesFormat)
  })
  el("fp-blue").hidden = state.sidesSwapped
  el("fp-red").hidden  = !state.sidesSwapped

  const showWin = isDraftFinished() && !seriesOver
  el("btn-win-blue").hidden = !showWin
  el("btn-win-red").hidden  = !showWin

  el("btn-swap").disabled         = seriesOver || draftStarted
  el("btn-reset").disabled        = seriesOver || !draftStarted
  el("btn-reset-series").disabled = !(seriesBegun || state.sidesSwapped || hasNames)
}

// Fait clignoter des boutons, en les ramenant à l'écran si besoin
function flash(...buttons) {
  scrollToButton(buttons[0])
  buttons.forEach(btn => {
    btn.classList.remove("btn-flash")
    void btn.offsetWidth // relance l'animation
    btn.classList.add("btn-flash")
  })
}
function scrollToButton(btn) { btn.scrollIntoView({ behavior: "smooth", block: "nearest" }) }


// ============================================================
// ACTIONS
// ============================================================
function assignChampion(id) {
  if (getSeriesWinner())  return flash(el("btn-reset-series"))
  if (isDraftFinished())  return flash(el("btn-win-blue"), el("btn-win-red"))
  if (state.usedChampions.includes(id) || state.fearlessPool.has(id)) return

  state.usedChampions.push(id)
  update()
  // Sur téléphone, les boutons de victoire sont tout en haut de la page
  if (isDraftFinished()) scrollToButton(el("btn-win-blue"))
}

function clearDraft() {
  state.usedChampions = []
  el("search-input").value = ""
  refilter()
}

function recordWin(winner) {
  if (!isDraftFinished() || getSeriesWinner()) return
  state.wins.push(winner)
  state.usedChampions.forEach(id => state.fearlessPool.add(id))
  clearDraft()
  update()
}

function resetSeries() {
  state.wins         = []
  state.fearlessPool = new Set()
  state.sidesSwapped = false
  teamInputs.blue.value = ""
  teamInputs.red.value  = ""
  clearDraft()
  update()
}


// ============================================================
// DÉMARRAGE
// ============================================================
function createCard(champ) {
  const card = document.createElement("div")
  card.className    = "champ-card"
  card.dataset.id   = champ.id
  card.dataset.name = normalizeName(champ.name)
  const name = document.createElement("span")
  name.textContent = champ.name
  card.append(championIcon(champ), name)
  return card
}

async function init() {
  render()

  boButtons.forEach(btn => btn.addEventListener("click", () => {
    state.seriesFormat = Number(btn.dataset.bo)
    update()
  }))
  Object.values(teamInputs).forEach(input => input.addEventListener("input", () => { save(); renderButtons() }))

  el("btn-win-blue").addEventListener("click", () => recordWin("blue"))
  el("btn-win-red").addEventListener("click",  () => recordWin("red"))
  el("btn-swap").addEventListener("click", () => { state.sidesSwapped = !state.sidesSwapped; update() })
  el("btn-reset").addEventListener("click", () => { clearDraft(); update() })
  el("btn-reset-series").addEventListener("click", () => {
    if (getSeriesWinner()) return resetSeries() // série finie : rien à perdre
    confirmDialog({
      title: "confirmResetTitle", message: "confirmResetMsg", yes: "confirmResetYes", no: "confirmResetNo",
    }, resetSeries)
  })
  onLanguageChange(() => { renderGameCounter(); renderTurnIndicator() })

  const grid = el("champions-grid")
  const list = await loadChampionsInto(grid)
  if (!list) return
  list.forEach(champ => {
    champions.set(champ.id, champ)
    cards.set(champ.id, createCard(champ))
  })
  grid.append(...cards.values())
  grid.addEventListener("click", e => {
    const card = e.target.closest(".champ-card")
    if (card) assignChampion(card.dataset.id)
  })

  restore()
  ready = true
  refilter()
  render()
}

init()
