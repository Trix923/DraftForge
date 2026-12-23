// ============================================================
// TIER LIST
// ============================================================

const SAVE_KEY  = "draftforge_tl_state"
const TITLE_KEY = "draftforge_tl_title"

const DEFAULT_TIERS = [
  { label: "S", color: "#e5a100" },
  { label: "A", color: "#3fa84a" },
  { label: "B", color: "#1a78c2" },
  { label: "C", color: "#7b4fce" },
  { label: "D", color: "#c23b1a" },
  { label: "E", color: "#5a3a1a" },
]
const NEW_TIER = { label: "?", color: "#445566" }

const PALETTE_COLORS = [
  "#e5a100", "#f0c040", "#3fa84a", "#50c878",
  "#1a78c2", "#5aabff", "#7b4fce", "#b07fff",
  "#c23b1a", "#e85050", "#c96aa0", "#ff99cc",
  "#888888", "#aaaaaa", "#333355", "#2a3a2a",
]

const el       = id => document.getElementById(id)
const tiersEl  = el("tl-tiers")
const pool     = el("tl-pool")
const quickbar = el("tl-quickbar")
const cards    = new Map() // id → carte
let selected   = null      // carte sélectionnée au clic / au doigt
let ready      = false     // true une fois les champions placés
const refilter = setupChampionFilter(el("tl-search"), document.querySelectorAll(".role-btn"), ".tl-champ")


// ============================================================
// SAUVEGARDE
// ============================================================
function save() {
  if (!ready) return
  const tiers = [...tiersEl.querySelectorAll(".tier-row")].map(row => ({
    label:  row.querySelector(".tier-label-text").textContent,
    color:  row.querySelector(".tier-label").style.background,
    champs: [...row.querySelectorAll(".tl-champ")].map(card => card.dataset.id),
  }))
  localStorage.setItem(SAVE_KEY, JSON.stringify({ tiers }))
  renderResetButton()
}

function readSavedTiers() {
  try {
    const { tiers } = JSON.parse(localStorage.getItem(SAVE_KEY))
    // `columns` : ancien format de sauvegarde
    return tiers.map(tier => ({ ...tier, champs: tier.champs || tier.columns.flat() }))
  } catch (e) {
    return DEFAULT_TIERS
  }
}

function renderResetButton() {
  el("tl-reset").disabled = !tiersEl.querySelector(".tl-champ")
}


// ============================================================
// TIERS
// ============================================================
function createTier({ label, color }) {
  const wrap = document.createElement("div")
  wrap.className = "tier-row-wrap"
  wrap.innerHTML = `
    <div class="tier-row">
      <div class="tier-label">
        <div class="tier-label-text" contenteditable="true" spellcheck="false"></div>
        <button class="tier-color-btn" data-i18n-title="tlColor" title="${t("tlColor")}"></button>
      </div>
      <div class="tier-drop"></div>
    </div>
    <div class="tier-move">
      <button class="tier-move-btn" data-move="up" data-i18n-title="tlMoveUp" title="${t("tlMoveUp")}">▲</button>
      <button class="tier-move-btn" data-move="down" data-i18n-title="tlMoveDown" title="${t("tlMoveDown")}">▼</button>
    </div>
    <button class="tier-delete" data-i18n-title="tlDelete" title="${t("tlDelete")}">×</button>`

  const labelBox  = wrap.querySelector(".tier-label")
  const labelText = wrap.querySelector(".tier-label-text")
  const zone      = wrap.querySelector(".tier-drop")
  labelBox.style.background = color
  labelText.textContent     = label

  labelText.addEventListener("input", save)
  wrap.querySelector(".tier-color-btn").addEventListener("click", e => openPalette(e.target, labelBox))
  wrap.querySelectorAll(".tier-move-btn").forEach(btn => btn.addEventListener("click", () => moveTier(wrap, btn.dataset.move)))
  wrap.querySelector(".tier-delete").addEventListener("click", () => confirmDialog({
    title: "tlConfirmDeleteTitle", message: "tlConfirmDeleteMsg", yes: "confirmClearYes", no: "confirmClearNo",
  }, () => {
    select(null)
    pool.append(...zone.children)
    wrap.remove()
    save()
  }))
  setupZone(zone)

  tiersEl.appendChild(wrap)
  return zone
}

// Échange un tier avec son voisin du dessus ou du dessous.
// C'est le voisin qu'on déplace : le bouton cliqué garde ainsi le focus.
function moveTier(wrap, direction) {
  const neighbour = direction === "up" ? wrap.previousElementSibling : wrap.nextElementSibling
  if (!neighbour) return
  if (direction === "up") wrap.after(neighbour)
  else wrap.before(neighbour)
  renderQuickbar()
  save()
}

// Petite palette de couleurs sous le bouton
function openPalette(button, labelBox) {
  document.querySelector(".color-palette")?.remove()

  const palette = document.createElement("div")
  palette.className = "color-palette"
  PALETTE_COLORS.forEach(color => {
    const swatch = document.createElement("button")
    swatch.className        = "color-swatch"
    swatch.style.background = color
    swatch.addEventListener("click", () => { labelBox.style.background = color; save() })
    palette.appendChild(swatch)
  })

  const rect = button.getBoundingClientRect()
  palette.style.top  = rect.bottom + 6 + "px"
  palette.style.left = Math.max(8, rect.left - 80) + "px"
  document.body.appendChild(palette)
  // Le prochain clic, où qu'il soit, ferme la palette
  setTimeout(() => document.addEventListener("click", () => palette.remove(), { once: true }))
}


// ============================================================
// DÉPLACER UN CHAMPION
// Soit par glisser-déposer, soit au clic / au doigt : on choisit un
// champion, puis le tier (ou le pool pour le retirer). Sur petit
// écran, une barre en bas propose directement les tiers.
// ============================================================
function moveCard(card, zone) {
  select(null)
  if (card.parentElement === zone) return
  zone.appendChild(card)
  save()
}

function select(card) {
  selected?.classList.remove("selected")
  selected = card
  selected?.classList.add("selected")
  renderQuickbar()
}

// Zone de dépôt : un tier ou le pool
function setupZone(zone) {
  zone.addEventListener("dragover", e => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "move"
    zone.classList.add("drag-over")
  })
  zone.addEventListener("dragleave", e => {
    if (!zone.contains(e.relatedTarget)) zone.classList.remove("drag-over")
  })
  zone.addEventListener("drop", e => {
    e.preventDefault()
    zone.classList.remove("drag-over")
    const card = cards.get(e.dataTransfer.getData("text/plain"))
    if (card) moveCard(card, zone)
  })
  zone.addEventListener("click", e => {
    const card = e.target.closest(".tl-champ")
    if (selected && selected.parentElement !== zone) moveCard(selected, zone)
    else if (card) select(card === selected ? null : card)
  })
}

function createCard(champ) {
  const card = document.createElement("div")
  card.className    = "tl-champ"
  card.draggable    = true
  card.dataset.id   = champ.id
  card.dataset.name = normalizeName(champ.name)
  const name = document.createElement("span")
  name.textContent = champ.name
  card.append(championIcon(champ), name)

  card.addEventListener("dragstart", e => {
    select(null)
    card.classList.add("dragging")
    e.dataTransfer.setData("text/plain", champ.id)
    e.dataTransfer.effectAllowed = "move"
    // Un champion déjà classé peut être retiré : le pool se teinte en rouge
    pool.classList.toggle("drag-remove", card.parentElement !== pool)
  })
  card.addEventListener("dragend", () => {
    card.classList.remove("dragging")
    pool.classList.remove("drag-remove")
  })
  return card
}

function renderQuickbar() {
  quickbar.replaceChildren()
  quickbar.classList.toggle("active", selected !== null)
  if (!selected) return

  const addButton = (text, zone, color = "") => {
    const btn = document.createElement("button")
    btn.className        = "tl-quick-btn"
    btn.textContent      = text
    btn.style.background = color
    btn.addEventListener("click", () => moveCard(selected, zone))
    quickbar.appendChild(btn)
    return btn
  }
  tiersEl.querySelectorAll(".tier-row").forEach(row => addButton(
    row.querySelector(".tier-label-text").textContent,
    row.querySelector(".tier-drop"),
    row.querySelector(".tier-label").style.background,
  ))
  // Croix : retire le champion de son tier, ou annule la sélection
  addButton("×", pool).classList.add("tl-quick-cancel")
}


// ============================================================
// DÉMARRAGE
// ============================================================
async function init() {
  const title = el("tl-title")
  title.value = localStorage.getItem(TITLE_KEY) || ""
  title.addEventListener("input", () => localStorage.setItem(TITLE_KEY, title.value))

  const savedTiers = readSavedTiers()
  const zones      = savedTiers.map(createTier)
  setupZone(pool)
  renderResetButton()

  el("tl-add-tier").addEventListener("click", () => { createTier(NEW_TIER); save() })
  el("tl-reset").addEventListener("click", () => confirmDialog({
    title: "tlConfirmResetTitle", message: "tlConfirmResetMsg", yes: "confirmResetYes", no: "confirmResetNo",
  }, () => {
    select(null)
    pool.append(...tiersEl.querySelectorAll(".tl-champ"))
    save()
  }))

  const list = await loadChampionsInto(pool)
  if (!list) return
  list.forEach(champ => cards.set(champ.id, createCard(champ)))
  pool.append(...cards.values())
  savedTiers.forEach((tier, i) => {
    if (!zones[i].isConnected) return // tier supprimé pendant le chargement
    zones[i].append(...(tier.champs || []).map(id => cards.get(id)).filter(Boolean))
  })

  ready = true
  refilter()
  renderResetButton()
}

init()
