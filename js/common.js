// ============================================================
// COMMUN AUX QUATRE PAGES : langue, menu, bas de page, popup
// Chargé tout en haut du <body> : le menu s'affiche directement
// dans la bonne langue, sans clignoter.
// ============================================================

const PAGES = [
  { id: "home",     href: "index.html",    label: "navHome" },
  { id: "draft",    href: "draft.html",    label: "navDraft" },
  { id: "tierlist", href: "tierlist.html", label: "navTierlist" },
  { id: "board",    href: "board.html",    label: "navBoard" },
]

const VERSION = "v0.1.0-beta"
const REPO    = "https://github.com/Trix923/DraftForge"

const LANGUAGES = [
  { id: "en", flags: ["us", "gb"] },
  { id: "fr", flags: ["fr"] },
  { id: "es", flags: ["es"] },
]


// ============================================================
// LANGUE
// ============================================================
const savedLang = localStorage.getItem("lang")
let currentLang = savedLang in TRANSLATIONS ? savedLang : "en"
const languageCallbacks = []

function t(key) { return TRANSLATIONS[currentLang][key] || key }

// À appeler pour les textes que le JavaScript génère lui-même
function onLanguageChange(callback) { languageCallbacks.push(callback) }

// data-i18n = texte, data-i18n-ph = placeholder, data-i18n-title = infobulle
function applyTranslations() {
  document.documentElement.lang = currentLang
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n) })
  document.querySelectorAll("[data-i18n-ph]").forEach(el => { el.placeholder = t(el.dataset.i18nPh) })
  document.querySelectorAll("[data-i18n-title]").forEach(el => { el.title = t(el.dataset.i18nTitle) })
  document.querySelectorAll(".lang-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.lang === currentLang)
  })
}

function setLanguage(lang) {
  currentLang = lang
  localStorage.setItem("lang", lang)
  applyTranslations()
  languageCallbacks.forEach(callback => callback())
}


// ============================================================
// MENU ET BAS DE PAGE
// <body data-page="..."> indique la page active.
// ============================================================
function renderNavbar() {
  const links = PAGES.map(page => `
      <a class="nav-link${page.id === document.body.dataset.page ? " active" : ""}" href="${page.href}" data-i18n="${page.label}"></a>`).join("")

  // Deux drapeaux (anglais) = coupés en diagonale
  const flags = lang => lang.flags.length === 1
    ? `<img class="flag-img" src="assets/flags/${lang.flags[0]}.svg" alt="">`
    : `<span class="flag-diagonal">
          <img class="flag-diag flag-diag-top" src="assets/flags/${lang.flags[0]}.svg" alt="">
          <img class="flag-diag flag-diag-bot" src="assets/flags/${lang.flags[1]}.svg" alt="">
        </span>`

  const langs = LANGUAGES.map(lang => `
        <button class="lang-btn" data-lang="${lang.id}">${flags(lang)}${lang.id.toUpperCase()}</button>`).join("")

  document.body.insertAdjacentHTML("afterbegin", `
  <nav class="navbar">
    <a class="nav-logo nav-box" href="index.html">
      <img class="nav-logo-img" src="assets/img/logo.webp" alt="" width="42" height="42">DraftForge
    </a>
    <div class="nav-links nav-box">${links}
    </div>
    <div class="nav-right nav-box">
      <span class="nav-group-label" data-i18n="labelLang"></span>
      <div class="lang-selector">${langs}
      </div>
    </div>
  </nav>`)

  document.querySelectorAll(".lang-btn").forEach(btn => {
    btn.addEventListener("click", () => setLanguage(btn.dataset.lang))
  })
}

function renderFooter() {
  document.body.insertAdjacentHTML("beforeend", `
  <footer class="site-footer">
    <p class="footer-note" data-i18n="footerNote"></p>
    <p class="footer-credits">
      <span data-i18n="createdBy"></span> <a class="footer-link" href="https://x.com/Trix9232" target="_blank" rel="noopener">Trix</a>
      <span class="footer-sep">·</span> ${VERSION}
      <span class="footer-sep">·</span> <a class="footer-link" href="${REPO}" target="_blank" rel="noopener">GitHub</a>
      <span class="footer-sep">·</span> <a class="footer-link" href="${REPO}/issues/new" target="_blank" rel="noopener" data-i18n="reportBug"></a>
    </p>
  </footer>`)
}


// ============================================================
// POPUP DE CONFIRMATION
// Les paramètres sont des clés de traduction.
// ============================================================
function confirmDialog({ title, message, yes, no }, onConfirm) {
  const overlay = document.createElement("div")
  overlay.className = "confirm-overlay"
  overlay.innerHTML = `
    <div class="confirm-box" role="dialog" aria-modal="true">
      <p class="confirm-title">${t(title)}</p>
      <p class="confirm-msg">${t(message)}</p>
      <div class="confirm-btns">
        <button class="btn btn-danger confirm-yes">${t(yes)}</button>
        <button class="btn confirm-no">${t(no)}</button>
      </div>
    </div>`

  const close = () => {
    overlay.remove()
    document.removeEventListener("keydown", onKey)
  }
  const onKey = e => { if (e.key === "Escape") close() }

  overlay.addEventListener("click", e => {
    if (e.target.closest(".confirm-yes")) { close(); onConfirm() }
    else if (e.target === overlay || e.target.closest(".confirm-no")) close()
  })
  document.addEventListener("keydown", onKey)
  document.body.appendChild(overlay)
  overlay.querySelector(".confirm-no").focus()
}


// ============================================================
// DÉMARRAGE
// ============================================================
renderNavbar()
applyTranslations()

document.addEventListener("DOMContentLoaded", () => {
  renderFooter()
  applyTranslations()
})
