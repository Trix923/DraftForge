// ============================================================
// CHAMPIONS : liste, images et rôles
// Utilisé par la draft, la tier list et le tableau.
// ============================================================

const DDRAGON          = "https://ddragon.leagueoflegends.com"
const FALLBACK_VERSION = "16.24.1"          // si Riot ne répond pas
const CHAMPIONS_KEY    = "draftforge_champions"
const CHAMPIONS_TTL    = 6 * 60 * 60 * 1000 // 6 h, puis on revérifie la version

async function fetchJSON(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.json()
}

function readCachedChampions() {
  try {
    const cached = JSON.parse(localStorage.getItem(CHAMPIONS_KEY))
    return cached && cached.list.length ? cached : null
  } catch (e) { return null }
}

// Retourne [{ id, name, icon }] trié par nom.
// La liste est gardée 6 h dans le navigateur : changer de page
// ne la retélécharge pas, et une liste périmée sert de secours.
async function loadChampionList() {
  const cached = readCachedChampions()
  if (cached && Date.now() - cached.date < CHAMPIONS_TTL) return cached.list

  try {
    const version = await fetchJSON(`${DDRAGON}/api/versions.json`)
      .then(versions => versions[0])
      .catch(() => FALLBACK_VERSION)
    const { data } = await fetchJSON(`${DDRAGON}/cdn/${version}/data/en_US/champion.json`)
    const list = Object.values(data)
      .map(champ => ({
        id:   champ.id,
        name: champ.name,
        icon: `${DDRAGON}/cdn/${version}/img/champion/${champ.image.full}`,
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
    try { localStorage.setItem(CHAMPIONS_KEY, JSON.stringify({ date: Date.now(), list })) } catch (e) { /* stockage plein */ }
    return list
  } catch (e) {
    if (cached) return cached.list
    throw e
  }
}

function championSplash(id) { return `${DDRAGON}/cdn/img/champion/splash/${id}_0.jpg` }

// Charge la liste ; en cas d'échec, affiche un message dans `container`
async function loadChampionsInto(container) {
  try {
    return await loadChampionList()
  } catch (e) {
    console.error("Champions indisponibles", e)
    const msg = document.createElement("p")
    msg.className    = "load-error"
    msg.dataset.i18n = "loadError"
    msg.textContent  = t("loadError")
    container.appendChild(msg)
    return null
  }
}

// Vignette carrée d'un champion
function championIcon(champ, className = "") {
  const img = document.createElement("img")
  img.loading   = "lazy"
  img.decoding  = "async"
  img.className = className
  img.alt       = champ.name
  img.src       = champ.icon
  return img
}

// Simplifie un nom pour la recherche : "Kai'Sa" → "kaisa", "Dr. Mundo" → "drmundo"
function normalizeName(name) {
  return name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "")
}

// Recherche + boutons de rôle (draft et tier list).
// `cardSelector` désigne les cartes, qui portent data-id et data-name.
// Retourne la fonction qui réapplique le filtre.
function setupChampionFilter(searchInput, roleButtons, cardSelector) {
  let role = "all"

  function apply() {
    const search = normalizeName(searchInput.value)
    document.querySelectorAll(cardSelector).forEach(card => {
      const visible = card.dataset.name.includes(search)
        && (role === "all" || getChampRoles(card.dataset.id).includes(role))
      card.classList.toggle("is-hidden", !visible)
    })
  }

  searchInput.addEventListener("input", apply)
  roleButtons.forEach(btn => btn.addEventListener("click", () => {
    role = btn.dataset.role
    roleButtons.forEach(b => b.classList.toggle("active", b === btn))
    apply()
  }))
  return apply
}


// ============================================================
// RÔLES
// Les clés sont les identifiants Data Dragon, qui diffèrent parfois
// du nom affiché (Wukong = MonkeyKing, Kai'Sa = Kaisa...).
// Un champion peut avoir plusieurs rôles.
// ============================================================
const CHAMPION_ROLES = {
  Aatrox:       ["top"],
  Ahri:         ["mid"],
  Akali:        ["mid","top"],
  Akshan:       ["mid","top"],
  Alistar:      ["support"],
  Ambessa:      ["top","mid"],
  Amumu:        ["jungle","support"],
  Anivia:       ["mid"],
  Annie:        ["mid","support"],
  Aphelios:     ["adc"],
  Ashe:         ["adc","support"],
  AurelionSol:  ["mid"],
  Aurora:       ["mid","top"],
  Azir:         ["mid"],
  Bard:         ["support"],
  Belveth:      ["jungle"],
  Blitzcrank:   ["support"],
  Brand:        ["support","mid"],
  Braum:        ["support"],
  Briar:        ["jungle"],
  Caitlyn:      ["adc"],
  Camille:      ["top"],
  Cassiopeia:   ["mid"],
  Chogath:      ["top","support"],
  Corki:        ["mid"],
  Darius:       ["top"],
  Diana:        ["jungle","mid"],
  Draven:       ["adc"],
  DrMundo:      ["top","jungle"],
  Ekko:         ["jungle","mid"],
  Elise:        ["jungle"],
  Evelynn:      ["jungle"],
  Ezreal:       ["adc","mid"],
  Fiddlesticks: ["jungle","support"],
  Fiora:        ["top"],
  Fizz:         ["mid"],
  Galio:        ["mid","support"],
  Gangplank:    ["top"],
  Garen:        ["top"],
  Gnar:         ["top"],
  Gragas:       ["jungle","top","support"],
  Graves:       ["jungle"],
  Gwen:         ["top","jungle"],
  Hecarim:      ["jungle"],
  Heimerdinger: ["mid","top","support"],
  Hwei:         ["mid","support"],
  Illaoi:       ["top"],
  Irelia:       ["top","mid"],
  Ivern:        ["jungle"],
  Janna:        ["support"],
  JarvanIV:     ["jungle"],
  Jax:          ["top","jungle"],
  Jayce:        ["top","mid"],
  Jhin:         ["adc"],
  Jinx:         ["adc"],
  Kaisa:        ["adc"],
  Kalista:      ["adc"],
  Karma:        ["support","mid","top"],
  Karthus:      ["jungle","mid","adc"],
  Kassadin:     ["mid"],
  Katarina:     ["mid"],
  Kayle:        ["top","mid"],
  Kayn:         ["jungle"],
  Kennen:       ["top"],
  Khazix:       ["jungle"],
  Kindred:      ["jungle"],
  Kled:         ["top"],
  KogMaw:       ["adc"],
  KSante:       ["top"],
  Leblanc:      ["mid"],
  LeeSin:       ["jungle"],
  Leona:        ["support"],
  Lillia:       ["jungle"],
  Lissandra:    ["mid","top"],
  Locke:        ["mid"],
  Lucian:       ["adc","mid"],
  Lulu:         ["support","top"],
  Lux:          ["support","mid"],
  Malphite:     ["top","support"],
  Malzahar:     ["mid"],
  Maokai:       ["support","top","jungle"],
  MasterYi:     ["jungle"],
  Mel:          ["mid"],
  Milio:        ["support"],
  MissFortune:  ["adc"],
  Mordekaiser:  ["top","mid"],
  Morgana:      ["support","mid"],
  Naafiri:      ["mid"],
  Nami:         ["support"],
  Nasus:        ["top"],
  Nautilus:     ["support"],
  Neeko:        ["mid","support"],
  Nidalee:      ["jungle"],
  Nilah:        ["adc"],
  Nocturne:     ["jungle","mid"],
  Nunu:         ["jungle"],
  Olaf:         ["jungle","top"],
  Orianna:      ["mid"],
  Ornn:         ["top"],
  Pantheon:     ["support","top","mid","jungle"],
  Poppy:        ["top","support","jungle"],
  Pyke:         ["support"],
  Qiyana:       ["mid","jungle"],
  Quinn:        ["top"],
  Rakan:        ["support"],
  Rammus:       ["jungle"],
  RekSai:       ["jungle"],
  Rell:         ["support"],
  Renata:       ["support"],
  Renekton:     ["top"],
  Rengar:       ["jungle","top"],
  Riven:        ["top"],
  Rumble:       ["top","mid"],
  Ryze:         ["mid","top"],
  Samira:       ["adc"],
  Sejuani:      ["jungle"],
  Senna:        ["support","adc"],
  Seraphine:    ["support","mid"],
  Sett:         ["top","support"],
  Shaco:        ["jungle","support"],
  Shen:         ["top"],
  Shyvana:      ["jungle"],
  Singed:       ["top"],
  Sion:         ["top","support"],
  Sivir:        ["adc"],
  Skarner:      ["jungle"],
  Smolder:      ["adc","mid"],
  Sona:         ["support"],
  Soraka:       ["support"],
  Swain:        ["support","mid","top"],
  Sylas:        ["mid","jungle"],
  Syndra:       ["mid"],
  TahmKench:    ["support","top"],
  Taliyah:      ["jungle","mid"],
  Talon:        ["mid","jungle"],
  Taric:        ["support"],
  Teemo:        ["top"],
  Thresh:       ["support"],
  Tristana:     ["adc","mid"],
  Trundle:      ["jungle","top","support"],
  Tryndamere:   ["top","jungle"],
  TwistedFate:  ["mid"],
  Twitch:       ["adc","support"],
  Udyr:         ["jungle","top"],
  Urgot:        ["top"],
  Varus:        ["adc","mid"],
  Vayne:        ["adc","top"],
  Veigar:       ["mid","support"],
  Velkoz:       ["support","mid"],
  Vex:          ["mid"],
  Vi:           ["jungle"],
  Viego:        ["jungle"],
  Viktor:       ["mid"],
  Vladimir:     ["top","mid"],
  Volibear:     ["top","jungle"],
  Warwick:      ["jungle","top"],
  MonkeyKing:   ["jungle","top"],
  Xayah:        ["adc"],
  Xerath:       ["support","mid"],
  XinZhao:      ["jungle"],
  Yasuo:        ["mid","top"],
  Yone:         ["mid","top"],
  Yorick:       ["top"],
  Yunara:       ["adc"],
  Yuumi:        ["support"],
  Zaahen:       ["top","jungle"],
  Zac:          ["jungle"],
  Zed:          ["mid","jungle"],
  Zeri:         ["adc"],
  Ziggs:        ["adc","mid"],
  Zilean:       ["support","mid"],
  Zoe:          ["mid"],
  Zyra:         ["support","mid"],
}

// Retourne les rôles d'un champion (tableau), [] si inconnu
function getChampRoles(championId) {
  return CHAMPION_ROLES[championId] || []
}
