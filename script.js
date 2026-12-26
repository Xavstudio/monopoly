"use strict";

const $ = (selector) => document.querySelector(selector);
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const formatIDR = (val) => `${Number(val).toLocaleString("id-ID")} IDR`;

const PLAYER_COLORS = ["#22c55e", "#38bdf8", "#f59e0b", "#f43f5e", "#a855f7", "#14b8a6"];
const AI_LEVELS = ["Easy", "Medium", "Hard", "Extreme", "Insane"];

/** Membuat SVG karakter Stickman berwarna */
function createStickmanSVG(color, className = "pawn-stickman") {
  return `<svg class="${className}" viewBox="0 0 24 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="5.5" r="4" fill="${color}" stroke="#ffffff" stroke-width="1.5"/>
    <line x1="12" y1="9.5" x2="12" y2="21" stroke="${color}" stroke-width="3" stroke-linecap="round"/>
    <line x1="5" y1="14" x2="19" y2="14" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/>
    <line x1="12" y1="21" x2="6" y2="30" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/>
    <line x1="12" y1="21" x2="18" y2="30" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`;
}

/**
 * Helper membuat harga tanah naik 20% secara berurutan dari Iran (100 IDR).
 */
function calcPrice(step) {
  return Math.round(100 * Math.pow(1.2, step));
}

// Urutan 32 petak pada papan 9x9 searah jarum jam
const BOARD_DATA = [
  // Bawah (kiri ke kanan -> Index 0 sampai 8)
  { name: "START", kind: "start", icon: "→" },
  { name: "Iran", kind: "property", group: "g1", color: "#8b5a2b", price: calcPrice(0) },
  { name: "Disaster", kind: "disaster", icon: "⚡" },
  { name: "Kazakhstan", kind: "property", group: "g1", color: "#8b5a2b", price: calcPrice(1) },
  { name: "Pulo Gebang Bus St.", kind: "property", group: "transport", color: "#64748b", price: 250 },
  { name: "Pakistan", kind: "property", group: "g2", color: "#06b6d4", price: calcPrice(2) },
  { name: "Hongkong", kind: "property", group: "g2", color: "#06b6d4", price: calcPrice(3) },
  { name: "Filipina", kind: "property", group: "g2", color: "#06b6d4", price: calcPrice(4) },
  { name: "SELL (Penjara)", kind: "jail", icon: "J" },

  // Kanan (bawah ke atas -> Index 9 sampai 15)
  { name: "Bangladesh", kind: "property", group: "g3", color: "#ec4899", price: calcPrice(5) },
  { name: "Electric Industry", kind: "property", group: "industry", color: "#0ea5e9", price: 250 },
  { name: "Vietnam", kind: "property", group: "g3", color: "#ec4899", price: calcPrice(6) },
  { name: "Shanghai Freeport", kind: "property", group: "transport", color: "#64748b", price: 250 },
  { name: "Malaysia", kind: "property", group: "g4", color: "#f97316", price: calcPrice(7) },
  { name: "Thailand", kind: "property", group: "g4", color: "#f97316", price: calcPrice(8) },
  { name: "UEA", kind: "property", group: "g4", color: "#f97316", price: calcPrice(9) },

  // Atas (kanan ke kiri -> Index 16 sampai 24)
  { name: "Free Parking", kind: "parking", icon: "P" },
  { name: "Singapura", kind: "property", group: "g5", color: "#ef4444", price: calcPrice(10) },
  { name: "Fortune", kind: "fortune", icon: "★" },
  { name: "Taiwan", kind: "property", group: "g5", color: "#ef4444", price: calcPrice(11) },
  { name: "Tokyo Station", kind: "property", group: "transport", color: "#64748b", price: 250 },
  { name: "Saudi Arabia", kind: "property", group: "g6", color: "#eab308", price: calcPrice(12) },
  { name: "Indonesia", kind: "property", group: "g6", color: "#eab308", price: calcPrice(13) },
  { name: "Turkiye", kind: "property", group: "g6", color: "#eab308", price: calcPrice(14) },
  { name: "GO TO SELL", kind: "goToJail", icon: "!" },

  // Kiri (atas ke bawah -> Index 25 sampai 31)
  { name: "Korsel", kind: "property", group: "g7", color: "#22c55e", price: calcPrice(15) },
  { name: "Water/Gas Industry", kind: "property", group: "industry", color: "#0ea5e9", price: 250 },
  { name: "Rusia", kind: "property", group: "g7", color: "#22c55e", price: calcPrice(16) },
  { name: "Changi Airport", kind: "property", group: "transport", color: "#64748b", price: 250 },
  { name: "India", kind: "property", group: "g8", color: "#3b82f6", price: calcPrice(17) },
  { name: "Jepang", kind: "property", group: "g8", color: "#3b82f6", price: calcPrice(18) },
  { name: "Tiongkok", kind: "property", group: "g8", color: "#3b82f6", price: calcPrice(19) }
];

BOARD_DATA.forEach((tile, index) => {
  tile.position = index;
  tile.ownerId = null;
  tile.mortgaged = false;
  tile.houses = 0;
  if (tile.kind === "property" && tile.group !== "transport" && tile.group !== "industry") {
    tile.houseCost = Math.round(tile.price * 0.75);
    tile.hotelCost = Math.round(tile.price * 1.5);
  }
});

const GRID_POSITIONS = [
  [9, 1], [9, 2], [9, 3], [9, 4], [9, 5], [9, 6], [9, 7], [9, 8], [9, 9],
  [8, 9], [7, 9], [6, 9], [5, 9], [4, 9], [3, 9], [2, 9],
  [1, 9], [1, 8], [1, 7], [1, 6], [1, 5], [1, 4], [1, 3], [1, 2], [1, 1],
  [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [7, 1], [8, 1]
];

const state = {
  players: [],
  currentIndex: 0,
  phase: "setup",
  started: false,
  busy: false,
  pendingProperty: null,
  lastRoll: 0,
  doubleCount: 0,
  housingStock: 64,
  hotelStock: 24,
  disasterDeck: [],
  fortuneDeck: [],
  gameOver: false
};

const elements = {
  board: $("#board"),
  setupModal: $("#setup-modal"),
  setupForm: $("#setup-form"),
  playerCount: $("#player-count"),
  playerConfigs: $("#player-configs"),
  playersList: $("#players-list"),
  turnBadge: $("#turn-badge"),
  gameLog: $("#game-log"),
  turnMessage: $("#turn-message"),
  centerTitle: $("#center-title"),
  diceDisplay: $("#dice-display"),
  rollBtn: $("#roll-btn"),
  buyBtn: $("#buy-btn"),
  buildBtn: $("#build-btn"),
  endTurnBtn: $("#end-turn-btn"),
  propertyAction: $("#property-action"),
  propertySelect: $("#property-select"),
  mortgageBtn: $("#mortgage-btn"),
  rulesModal: $("#rules-modal"),
  txContainer: $("#tx-toast-container"),
  cardModal: $("#card-modal"),
  cardBadge: $("#card-badge"),
  cardTitle: $("#card-title"),
  cardDesc: $("#card-desc"),
  cardNextBtn: $("#card-next-btn"),
  tileInfoModal: $("#tile-info-modal"),
  tileInfoBar: $("#tile-info-bar"),
  tileInfoCategory: $("#tile-info-category"),
  tileInfoName: $("#tile-info-name"),
  tileInfoBody: $("#tile-info-body")
};

/**
 * Menampilkan notifikasi transaksi dengan animasi masuk 750ms,
 * bertahan selama 5000ms (5 detik), lalu keluar 750ms.
 */
function showTransactionToast(title, message, color = "#22c55e") {
  const toast = document.createElement("div");
  toast.className = "tx-toast";
  toast.style.setProperty("--tx-color", color);
  toast.innerHTML = `<div class="tx-toast-title">${title}</div><div>${message}</div>`;
  elements.txContainer.prepend(toast);

  setTimeout(() => {
    toast.classList.add("leaving");
    setTimeout(() => toast.remove(), 750);
  }, 5000);
}

/**
 * Menampilkan modal kartu Fortune / Disaster dan menunggu pemain menekan tombol Next.
 */
function showCardModal(kind, player, cardText) {
  return new Promise((resolve) => {
    const isDisaster = kind === "disaster";
    elements.cardBadge.textContent = isDisaster ? "⚡ DISASTER" : "★ FORTUNE";
    elements.cardBadge.className = `card-badge ${isDisaster ? "disaster" : ""}`;
    elements.cardTitle.textContent = `${player.name}`;
    elements.cardDesc.textContent = cardText;
    elements.cardModal.hidden = false;

    const handleNext = () => {
      elements.cardModal.hidden = true;
      elements.cardNextBtn.removeEventListener("click", handleNext);
      resolve();
    };
    elements.cardNextBtn.addEventListener("click", handleNext);

    // Jika yang dapat kartu adalah AI, otomatis lanjut setelah 2.5 detik agar tidak macet
    if (player.type === "ai") {
      setTimeout(() => {
        if (!elements.cardModal.hidden) handleNext();
      }, 2500);
    }
  });
}

/** Menampilkan modal informasi detail ketika petak tanah diklik */
function showTileInfo(tile) {
  elements.tileInfoBar.style.setProperty("--tile-color", tile.color || "#475569");
  elements.tileInfoName.textContent = tile.icon ? `${tile.icon} ${tile.name}` : tile.name;

  if (tile.kind !== "property") {
    elements.tileInfoCategory.textContent = "Petak Khusus";
    const descMap = {
      start: "Lewati atau mendarat di sini untuk menerima gaji 500 IDR.",
      jail: "Tempat tahanan. Bayar 50 IDR atau lempar dadu kembar untuk keluar.",
      goToJail: "Mendarat di sini akan langsung mengirim pemain ke SELL (Penjara).",
      parking: "Tempat istirahat gratis, tidak ada biaya atau hadiah.",
      disaster: "Mengambil 1 kartu Disaster acak (10 kemungkinan).",
      fortune: "Mengambil 1 kartu Fortune acak (10 kemungkinan)."
    };
    elements.tileInfoBody.innerHTML = `<p style="color:#cbd5e1;margin:0;line-height:1.5">${descMap[tile.kind] || ""}</p>`;
  } else {
    const owner = state.players.find((p) => p.id === tile.ownerId);
    const ownerText = owner ? `${owner.name}${tile.mortgaged ? " (Dijual Bank)" : ""}` : "Belum ada pemilik";
    let html = `
      <div class="info-row"><span>Harga Tanah</span><strong>${formatIDR(tile.price)}</strong></div>
      <div class="info-row"><span>Pemilik</span><strong>${ownerText}</strong></div>
    `;

    if (tile.group === "transport") {
      elements.tileInfoCategory.textContent = "Transportasi";
      html += `
        <div class="info-row"><span>Sewa 1 Stasiun</span><strong>50 IDR</strong></div>
        <div class="info-row"><span>Sewa 2 Stasiun</span><strong>100 IDR</strong></div>
        <div class="info-row"><span>Sewa 3 Stasiun</span><strong>175 IDR</strong></div>
        <div class="info-row"><span>Sewa 4 Stasiun</span><strong>250 IDR</strong></div>
      `;
    } else if (tile.group === "industry") {
      elements.tileInfoCategory.textContent = "Industri";
      html += `
        <div class="info-row"><span>Tanpa Bangunan</span><strong>25 IDR</strong></div>
        <div class="info-row"><span>Ada Rumah</span><strong>50 IDR × Total Rumah</strong></div>
        <div class="info-row"><span>Ada Hotel</span><strong>250 IDR × Total Hotel</strong></div>
      `;
    } else {
      elements.tileInfoCategory.textContent = "Properti Negara";
      html += `
        <div class="info-row"><span>Biaya Bangun Rumah (75%)</span><strong>${formatIDR(tile.houseCost)}</strong></div>
        <div class="info-row"><span>Upgrade Hotel (150%)</span><strong>${formatIDR(tile.hotelCost)}</strong></div>
        <div class="info-row"><span>Sewa Tanah Kosong (25%)</span><strong>${formatIDR(Math.round(tile.price * 0.25))}</strong></div>
        <div class="info-row"><span>Sewa 1 Rumah (50%)</span><strong>${formatIDR(Math.round(tile.price * 0.5))}</strong></div>
        <div class="info-row"><span>Sewa 2 Rumah (100%)</span><strong>${formatIDR(tile.price)}</strong></div>
        <div class="info-row"><span>Sewa 3 Rumah (150%)</span><strong>${formatIDR(Math.round(tile.price * 1.5))}</strong></div>
        <div class="info-row"><span>Sewa 4 Rumah (200%)</span><strong>${formatIDR(tile.price * 2)}</strong></div>
        <div class="info-row"><span>Sewa Hotel (400%)</span><strong>${formatIDR(tile.price * 4)}</strong></div>
      `;
    }
    html += `
      <div class="info-row"><span>Jual ke Bank (40%)</span><strong>${formatIDR(Math.round(tile.price * 0.4))}</strong></div>
      <div class="info-row"><span>Tebus dari Bank (80%)</span><strong>${formatIDR(Math.round(tile.price * 0.8))}</strong></div>
    `;
    elements.tileInfoBody.innerHTML = html;
  }

  elements.tileInfoModal.hidden = false;
}

function createCardDecks() {
  const disaster = [
    { text: "Pajak darurat! Bayar 100 IDR.", type: "money", amount: -100 },
    { text: "Denda lingkungan! Bayar 150 IDR.", type: "money", amount: -150 },
    { text: "Kebocoran pipa: bayar 40 IDR per rumah & 100 IDR per hotel.", type: "repair", perHouse: 40, perHotel: 100 },
    { text: "Masuk SELL (Penjara)!", type: "jail" },
    { text: "Inflasi mendadak! Bayar 200 IDR.", type: "money", amount: -200 },
    { text: "Kecelakaan logistik! Mundur 3 petak.", type: "moveSteps", steps: -3 },
    { text: "Sanksi administrasi! Bayar 75 IDR.", type: "money", amount: -75 },
    { text: "Tagihan energi industri! Bayar 120 IDR.", type: "money", amount: -120 },
    { text: "Renovasi wajib! Bayar 25 IDR per rumah & 75 IDR per hotel.", type: "repair", perHouse: 25, perHotel: 75 },
    { text: "Kerugian pasar! Bayar 50 IDR ke setiap pemain lain.", type: "payAll", amount: 50 }
  ];

  const fortune = [
    { text: "Bonus investasi! Terima 200 IDR.", type: "money", amount: 200 },
    { text: "Dividen tahunan! Terima 150 IDR.", type: "money", amount: 150 },
    { text: "Maju ke START dan terima 500 IDR!", type: "moveTo", target: 0 },
    { text: "Hadiah pariwisata! Terima 100 IDR.", type: "money", amount: 100 },
    { text: "Subsidi pemerintah! Terima 250 IDR.", type: "money", amount: 250 },
    { text: "Maju 3 petak.", type: "moveSteps", steps: 3 },
    { text: "Klaim asuransi! Terima 120 IDR.", type: "money", amount: 120 },
    { text: "Menang lelang! Terima 300 IDR.", type: "money", amount: 300 },
    { text: "Kunjungi Pulo Gebang Bus Station.", type: "moveTo", target: 4 },
    { text: "Hadiah ulang tahun! Terima 50 IDR dari setiap pemain lain.", type: "collectAll", amount: 50 }
  ];

  state.disasterDeck = shuffle(disaster);
  state.fortuneDeck = shuffle(fortune);
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function renderBoard() {
  elements.board.innerHTML = "";
  BOARD_DATA.forEach((data, index) => {
    const tile = document.createElement("article");
    const isCorner = ["start", "jail", "parking", "goToJail"].includes(data.kind);
    const isSpecial = ["disaster", "fortune"].includes(data.kind);
    tile.className = `tile ${isCorner ? "corner" : ""} ${isSpecial ? "special" : ""}`;
    tile.dataset.index = index;
    tile.style.gridRow = GRID_POSITIONS[index][0];
    tile.style.gridColumn = GRID_POSITIONS[index][1];

    const colorBar = document.createElement("span");
    colorBar.className = "color-bar";
    colorBar.style.setProperty("--tile-color", data.color || "transparent");

    const name = document.createElement("span");
    name.className = "tile-name";
    name.textContent = data.icon ? `${data.icon} ${data.name}` : data.name;

    const price = document.createElement("span");
    price.className = "tile-price";
    price.textContent = data.price ? formatIDR(data.price) : "";

    const owner = document.createElement("span");
    owner.className = "tile-owner";
    owner.hidden = true;

    const houses = document.createElement("span");
    houses.className = "tile-houses";

    const pawns = document.createElement("span");
    pawns.className = "pawns";

    tile.append(colorBar, name, price, owner, houses, pawns);
    // Tekan petak untuk melihat informasi detail harga tanah/rumah/hotel
    tile.addEventListener("click", () => showTileInfo(data));
    elements.board.append(tile);
  });
  renderBoardState();
}

function renderBoardState() {
  BOARD_DATA.forEach((data, index) => {
    const tileElement = elements.board.querySelector(`[data-index="${index}"]`);
    if (!tileElement) return;
    const ownerBadge = tileElement.querySelector(".tile-owner");
    const houseBadge = tileElement.querySelector(".tile-houses");
    const pawns = tileElement.querySelector(".pawns");
    const owner = state.players.find((player) => player.id === data.ownerId);

    ownerBadge.hidden = !owner;
    if (owner) ownerBadge.style.setProperty("--owner-color", owner.color);
    houseBadge.textContent = data.houses === 5 ? "HOTEL" : data.houses > 0 ? `${data.houses}R` : "";
    tileElement.classList.toggle("mortgaged", Boolean(data.mortgaged));

    const playersHere = state.players.filter((player) => player.active && player.position === index);
    pawns.innerHTML = playersHere.map((player) => createStickmanSVG(player.color)).join("");
    tileElement.classList.toggle("current", state.players[state.currentIndex]?.position === index);
  });
}

function renderSetupConfigs() {
  const count = Number(elements.playerCount.value);
  elements.playerConfigs.innerHTML = "";
  for (let i = 0; i < count; i += 1) {
    const config = document.createElement("section");
    config.className = "player-config";
    config.innerHTML = `
      <div class="player-config-head">
        <span class="config-dot" style="background:${PLAYER_COLORS[i]}"></span>
        <span>Pemain ${i + 1}</span>
      </div>
      <label for="type-${i}">Jenis</label>
      <select id="type-${i}" data-type="${i}">
        <option value="human" ${i === 0 ? "selected" : ""}>Pemain Manusia</option>
        <option value="ai" ${i > 0 ? "selected" : ""}>Bot AI</option>
      </select>
      <label for="level-${i}">Kesulitan bot</label>
      <select id="level-${i}" data-level="${i}">
        ${AI_LEVELS.map((level) => `<option value="${level}" ${level === "Medium" ? "selected" : ""}>${level}</option>`).join("")}
      </select>
    `;
    elements.playerConfigs.append(config);
  }
  updateLevelAvailability();
}

function updateLevelAvailability() {
  elements.playerConfigs.querySelectorAll("[data-type]").forEach((typeSelect) => {
    const index = typeSelect.dataset.type;
    const levelSelect = elements.playerConfigs.querySelector(`[data-level="${index}"]`);
    levelSelect.disabled = typeSelect.value === "human";
  });
}

function startGame(event) {
  event?.preventDefault();
  const count = Number(elements.playerCount.value);
  state.players = [];
  for (let i = 0; i < count; i += 1) {
    const type = elements.playerConfigs.querySelector(`[data-type="${i}"]`).value;
    const level = elements.playerConfigs.querySelector(`[data-level="${i}"]`).value;
    state.players.push({
      id: i,
      name: type === "human" ? `Pemain ${i + 1}` : `Bot ${i + 1}`,
      color: PLAYER_COLORS[i],
      type,
      level: type === "ai" ? level : null,
      cash: 2500, // Uang awal diselaraskan menjadi 2.500 IDR
      position: 0,
      active: true,
      inJail: false,
      jailTurns: 0
    });
  }

  BOARD_DATA.forEach((tile) => {
    tile.ownerId = null;
    tile.mortgaged = false;
    tile.houses = 0;
  });

  state.currentIndex = 0;
  state.phase = "roll";
  state.started = true;
  state.busy = false;
  state.gameOver = false;
  state.pendingProperty = null;
  state.doubleCount = 0;
  createCardDecks();
  elements.gameLog.innerHTML = "";
  elements.setupModal.hidden = true;
  renderBoard();
  renderPlayers();
  log("Permainan dimulai! Saldo awal 2.500 IDR.", "#22c55e");
  showTransactionToast("Game Dimulai", "Semua pemain menerima modal awal 2.500 IDR.", "#22c55e");
  beginTurn();
}

function beginTurn() {
  if (state.gameOver) return;
  const player = getCurrentPlayer();
  if (!player?.active) {
    nextPlayer();
    return;
  }
  state.phase = "roll";
  state.doubleCount = 0;
  state.pendingProperty = null;
  elements.centerTitle.textContent = player.name;
  elements.turnMessage.textContent = player.inJail
    ? "Anda di SELL (Penjara). Bayar 50 IDR atau lempar double."
    : `${player.name}, lempar dadu untuk bergerak.`;
  renderAll();
  if (player.type === "ai") {
    state.busy = true;
    setTimeout(runAiTurn, 600);
  }
}

function getCurrentPlayer() {
  return state.players[state.currentIndex];
}

function renderAll() {
  renderPlayers();
  renderBoardState();
  renderControls();
  renderPropertyAction();
}

function renderPlayers() {
  elements.playersList.innerHTML = "";
  state.players.forEach((player, index) => {
    const card = document.createElement("article");
    card.className = `player-card ${index === state.currentIndex && !state.gameOver ? "active" : ""} ${player.cash < 0 ? "negative" : ""}`;
    const propertyCount = BOARD_DATA.filter((tile) => tile.ownerId === player.id).length;
    card.innerHTML = `
      <div class="player-stickman-mini">${createStickmanSVG(player.color, "pawn-stickman")}</div>
      <div>
        <div class="player-name">${player.name}</div>
        <div class="player-meta">${player.type === "ai" ? `AI ${player.level}` : "Manusia"} · ${propertyCount} aset</div>
      </div>
      <span class="player-cash">${formatIDR(player.cash)}</span>
    `;
    elements.playersList.append(card);
  });
  const current = getCurrentPlayer();
  elements.turnBadge.textContent = current?.active ? current.name : "Menunggu";
}

function renderControls() {
  const player = getCurrentPlayer();
  const humanTurn = player?.type === "human" && !state.busy;
  elements.rollBtn.disabled = !(humanTurn && state.phase === "roll");
  elements.buyBtn.disabled = !(humanTurn && state.phase === "buy");
  elements.buildBtn.disabled = !(humanTurn && state.phase === "end" && getBuildCandidates(player).length > 0);
  elements.endTurnBtn.disabled = !(humanTurn && (state.phase === "buy" || state.phase === "end"));
  elements.endTurnBtn.textContent = state.phase === "buy" ? "Lewati" : "Akhiri Giliran";
}

function renderPropertyAction() {
  const player = getCurrentPlayer();
  const owned = BOARD_DATA.filter((tile) => tile.ownerId === player?.id && tile.kind === "property");
  elements.propertyAction.hidden = !(player?.type === "human" && owned.length > 0);
  elements.propertySelect.innerHTML = "";
  owned.forEach((tile) => {
    const option = document.createElement("option");
    option.value = BOARD_DATA.indexOf(tile);
    const status = tile.mortgaged ? "Dijual ke Bank (Tebus 80%)" : "Aktif (Jual 40%)";
    option.textContent = `${tile.name} · ${status}`;
    elements.propertySelect.append(option);
  });
  updateMortgageButton();
}

function updateMortgageButton() {
  const tile = BOARD_DATA[Number(elements.propertySelect.value)];
  elements.mortgageBtn.textContent = tile?.mortgaged ? "Tebus (80%)" : "Jual Bank (40%)";
  elements.mortgageBtn.disabled = !tile || tile.houses > 0;
}

function log(message, color = "#22c55e") {
  const entry = document.createElement("div");
  entry.className = "log-entry";
  entry.style.setProperty("--log-color", color);
  entry.innerHTML = `<strong>${message}</strong><small>${new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</small>`;
  elements.gameLog.prepend(entry);
}

async function rollDiceAndAnimate() {
  const dice = elements.diceDisplay.querySelectorAll(".die");
  dice.forEach((die) => die.classList.add("rolling"));
  await delay(500);
  const values = [randomDie(), randomDie()];
  dice.forEach((die, index) => {
    die.classList.remove("rolling");
    die.textContent = values[index];
  });
  return values;
}

function randomDie() {
  return Math.floor(Math.random() * 6) + 1;
}

async function handleHumanRoll() {
  if (state.busy || state.phase !== "roll") return;
  const player = getCurrentPlayer();
  state.busy = true;
  renderControls();
  await rollForPlayer(player, true);
  state.busy = false;
  renderAll();
}

async function runAiTurn() {
  const player = getCurrentPlayer();
  if (!player || player.type !== "ai") {
    state.busy = false;
    return;
  }
  await delay(550);
  let continueRoll = true;
  while (continueRoll && player.active && !state.gameOver) {
    await rollForPlayer(player, false);
    continueRoll = state.doubleCount > 0 && state.doubleCount < 4 && !player.inJail;
    if (continueRoll) {
      elements.turnMessage.textContent = `${player.name} mendapat double dan lempar lagi.`;
      await delay(550);
    }
  }
  if (player.active) {
    await delay(500);
    endTurn();
  }
}

async function rollForPlayer(player, isHuman) {
  const jailDecision = await handleJailBeforeRoll(player, isHuman);
  if (!jailDecision.moveAllowed) {
    state.phase = "end";
    elements.turnMessage.textContent = `${player.name} tetap di SELL (Penjara).`;
    renderAll();
    return;
  }

  const values = await rollDiceAndAnimate();
  const sum = values[0] + values[1];
  state.lastRoll = sum;
  const isDouble = values[0] === values[1];
  state.doubleCount = isDouble ? state.doubleCount + 1 : 0;

  if (state.doubleCount >= 4) {
    sendToJail(player, "empat kali double");
    state.phase = "end";
    elements.turnMessage.textContent = `${player.name} masuk SELL setelah empat double.`;
    return;
  }

  movePlayer(player, sum);
  const pending = await resolveLanding(player);
  if (pending) {
    state.phase = "buy";
    elements.turnMessage.textContent = `${player.name} mendarat di ${state.pendingProperty.name} (${formatIDR(state.pendingProperty.price)}).`;
  } else if (isDouble && !player.inJail) {
    state.phase = "roll";
    elements.turnMessage.textContent = `${player.name} mendapat double. Lempar lagi!`;
  } else {
    state.phase = "end";
    elements.turnMessage.textContent = `${player.name} selesai bergerak.`;
  }

  if (player.type === "ai") {
    if (state.phase === "buy") {
      if (AIController.decideBuy(player, state.pendingProperty, state)) buyPendingProperty();
      else state.pendingProperty = null;
      state.phase = "end";
    }
    const buildTile = AIController.decideBuild(player, state);
    if (buildTile) buildHouse(buildTile);
  }
  renderAll();
}

async function handleJailBeforeRoll(player) {
  if (!player.inJail) return { moveAllowed: true };
  const payFine = player.type === "ai" ? true : window.confirm("Bayar 50 IDR untuk keluar dari SELL?");
  if (payFine) {
    player.cash -= 50;
    player.inJail = false;
    player.jailTurns = 0;
    log(`${player.name} membayar 50 IDR dan keluar dari SELL.`, "#f59e0b");
    showTransactionToast("Bebas Penjara", `${player.name} membayar denda -50 IDR.`, "#f59e0b");
    return { moveAllowed: true };
  }

  const values = await rollDiceAndAnimate();
  state.lastRoll = values[0] + values[1];
  if (values[0] === values[1]) {
    player.inJail = false;
    player.jailTurns = 0;
    log(`${player.name} lempar double dan keluar dari SELL.`, "#22c55e");
    movePlayer(player, state.lastRoll);
    await resolveLanding(player);
    state.phase = "end";
    return { moveAllowed: false };
  }

  player.jailTurns += 1;
  if (player.jailTurns >= 3) {
    player.cash -= 50;
    player.inJail = false;
    player.jailTurns = 0;
    log(`${player.name} gagal 3x; bayar 50 IDR dan jalan.`, "#ef4444");
    showTransactionToast("Denda Penjara", `${player.name} membayar -50 IDR (gagal 3x).`, "#ef4444");
    return { moveAllowed: true };
  }
  log(`${player.name} gagal double dan tetap di SELL.`, "#ef4444");
  return { moveAllowed: false };
}

function movePlayer(player, steps) {
  const oldPosition = player.position;
  const nextPosition = (oldPosition + steps + BOARD_DATA.length) % BOARD_DATA.length;
  player.position = nextPosition;
  if (steps > 0 && nextPosition < oldPosition) {
    player.cash += 500; // Bonus 1x putaran 500 IDR
    log(`${player.name} melewati START dan mendapat 500 IDR!`, "#22c55e");
    showTransactionToast("Bonus Putaran", `${player.name} menerima +500 IDR dari START.`, "#22c55e");
  }
  log(`${player.name} maju ${steps} petak ke ${BOARD_DATA[nextPosition].name}.`, player.color);
}

function moveTo(player, target) {
  const oldPosition = player.position;
  if (target < oldPosition) {
    player.cash += 500;
    log(`${player.name} melewati START dan mendapat 500 IDR!`, "#22c55e");
    showTransactionToast("Bonus Putaran", `${player.name} menerima +500 IDR dari START.`, "#22c55e");
  }
  player.position = target;
  log(`${player.name} pindah ke ${BOARD_DATA[target].name}.`, player.color);
}

async function resolveLanding(player) {
  const tile = BOARD_DATA[player.position];
  if (tile.kind === "property") {
    if (tile.ownerId === null) {
      state.pendingProperty = tile;
      return true;
    }
    if (tile.ownerId !== player.id) payRent(player, tile);
    return false;
  }
  if (tile.kind === "disaster") return await drawCard(player, "disaster");
  if (tile.kind === "fortune") return await drawCard(player, "fortune");
  if (tile.kind === "goToJail") sendToJail(player, "mendarat di GO TO SELL");
  return false;
}

async function drawCard(player, kind) {
  const deck = kind === "disaster" ? state.disasterDeck : state.fortuneDeck;
  const card = deck.shift();
  deck.push(card);
  const label = kind === "disaster" ? "Disaster" : "Fortune";
  const color = kind === "disaster" ? "#ef4444" : "#38bdf8";

  log(`${player.name} dapat kartu ${label}: ${card.text}`, color);
  // Tampilkan modal dan tunggu pemain menekan tombol Next
  await showCardModal(kind, player, card.text);

  if (card.type === "money") {
    player.cash += card.amount;
    const sign = card.amount >= 0 ? "+" : "";
    showTransactionToast(`Kartu ${label}`, `${player.name}: ${sign}${formatIDR(card.amount)}`, color);
  } else if (card.type === "moveTo") {
    moveTo(player, card.target);
    return await resolveLanding(player);
  } else if (card.type === "moveSteps") {
    movePlayer(player, card.steps);
    return await resolveLanding(player);
  } else if (card.type === "jail") {
    sendToJail(player, `kartu ${label}`);
  } else if (card.type === "repair") {
    const owned = BOARD_DATA.filter((t) => t.ownerId === player.id);
    const houses = owned.reduce((sum, t) => sum + (t.houses < 5 ? t.houses : 0), 0);
    const hotels = owned.filter((t) => t.houses === 5).length;
    const cost = houses * card.perHouse + hotels * card.perHotel;
    player.cash -= cost;
    log(`${player.name} membayar perbaikan ${formatIDR(cost)}.`, "#ef4444");
    showTransactionToast("Biaya Perbaikan", `${player.name} membayar -${formatIDR(cost)}.`, "#ef4444");
  } else if (card.type === "payAll") {
    let total = 0;
    state.players.forEach((other) => {
      if (other.id !== player.id && other.active) {
        player.cash -= card.amount;
        other.cash += card.amount;
        total += card.amount;
      }
    });
    showTransactionToast("Kerugian Pasar", `${player.name} membayar total -${formatIDR(total)} ke pemain lain.`, "#ef4444");
  } else if (card.type === "collectAll") {
    let total = 0;
    state.players.forEach((other) => {
      if (other.id !== player.id && other.active) {
        other.cash -= card.amount;
        player.cash += card.amount;
        total += card.amount;
      }
    });
    showTransactionToast("Hadiah Kolektif", `${player.name} menerima total +${formatIDR(total)} dari pemain lain.`, "#22c55e");
  }
  return false;
}

function sendToJail(player, reason) {
  player.position = 8;
  player.inJail = true;
  player.jailTurns = 0;
  state.doubleCount = 0;
  log(`${player.name} masuk SELL karena ${reason}.`, "#ef4444");
  showTransactionToast("Masuk Penjara", `${player.name} masuk SELL (${reason}).`, "#ef4444");
}

function payRent(player, tile) {
  const owner = state.players.find((item) => item.id === tile.ownerId);
  if (!owner || !owner.active || tile.mortgaged) return;
  const amount = getRent(tile);
  player.cash -= amount;
  owner.cash += amount;
  const debtNote = player.cash < 0 ? " (Saldo Minus/Hutang!)" : "";
  log(`${player.name} membayar sewa ${formatIDR(amount)} kepada ${owner.name} (${tile.name}).${debtNote}`, "#f59e0b");
  showTransactionToast(
    "Pembayaran Sewa",
    `${player.name} membayar <strong>-${formatIDR(amount)}</strong> ke ${owner.name} (${tile.name})${debtNote}`,
    "#f59e0b"
  );
}

function getRent(tile) {
  if (tile.mortgaged || tile.ownerId === null) return 0;

  if (tile.group === "transport") {
    const count = BOARD_DATA.filter((item) => item.group === "transport" && item.ownerId === tile.ownerId && !item.mortgaged).length;
    const fees = [0, 50, 100, 175, 250];
    return fees[count] || 50;
  }

  if (tile.group === "industry") {
    const ownerProps = BOARD_DATA.filter((item) => item.ownerId === tile.ownerId && item.kind === "property");
    const totalHotels = ownerProps.filter((t) => t.houses === 5).length;
    const totalHouses = ownerProps.reduce((sum, t) => sum + (t.houses < 5 ? t.houses : 0), 0);
    if (totalHotels > 0) return 250 * totalHotels;
    if (totalHouses > 0) return 50 * totalHouses;
    return 25;
  }

  if (tile.houses === 0) return Math.round(tile.price * 0.25);
  if (tile.houses === 5) return Math.round(tile.price * 4.0);
  return Math.round(tile.price * (0.5 * tile.houses));
}

function buyPendingProperty() {
  const player = getCurrentPlayer();
  const tile = state.pendingProperty;
  if (!tile || tile.ownerId !== null) {
    state.pendingProperty = null;
    return false;
  }
  player.cash -= tile.price;
  tile.ownerId = player.id;
  const debtNote = player.cash < 0 ? " (Berhutang)" : "";
  log(`${player.name} membeli ${tile.name} seharga ${formatIDR(tile.price)}.${debtNote}`, player.color);
  showTransactionToast(
    "Pembelian Properti",
    `${player.name} membeli ${tile.name} seharga <strong>-${formatIDR(tile.price)}</strong>${debtNote}`,
    player.color
  );
  state.pendingProperty = null;
  renderAll();
  return true;
}

function completeHumanAction() {
  if (state.phase === "buy") state.pendingProperty = null;
  if (state.doubleCount > 0 && state.doubleCount < 4 && !getCurrentPlayer().inJail) {
    state.phase = "roll";
    elements.turnMessage.textContent = "Double! Lempar dadu lagi.";
  } else {
    state.phase = "end";
    elements.turnMessage.textContent = "Giliran selesai. Akhiri giliran untuk lanjut.";
  }
  renderAll();
}

function endTurn() {
  if (state.gameOver) return;
  state.busy = false;
  state.pendingProperty = null;
  state.doubleCount = 0;
  nextPlayer();
}

function nextPlayer() {
  let attempts = 0;
  do {
    state.currentIndex = (state.currentIndex + 1) % state.players.length;
    attempts += 1;
  } while (!state.players[state.currentIndex].active && attempts <= state.players.length);
  beginTurn();
}

function getBuildCandidates(player) {
  if (!player?.active) return [];
  const candidates = BOARD_DATA.filter((tile) => tile.kind === "property" && tile.ownerId === player.id && tile.houseCost);
  return candidates.filter((tile) => {
    if (tile.mortgaged || tile.houses >= 5) return false;
    const group = BOARD_DATA.filter((item) => item.group === tile.group);
    if (!group.every((item) => item.ownerId === player.id) || group.some((item) => item.mortgaged)) return false;
    const minHouses = Math.min(...group.map((item) => item.houses));
    if (tile.houses > minHouses) return false;
    const cost = tile.houses === 4 ? tile.hotelCost : tile.houseCost;
    if (tile.houses < 4 && state.housingStock <= 0) return false;
    if (tile.houses === 4 && state.hotelStock <= 0) return false;
    return player.cash >= cost;
  }).sort((a, b) => a.houses - b.houses);
}

function buildHouse(tile) {
  const player = getCurrentPlayer();
  if (!tile || tile.ownerId !== player.id) return false;
  let cost = 0;
  if (tile.houses < 4) {
    cost = tile.houseCost;
    tile.houses += 1;
    state.housingStock -= 1;
    player.cash -= cost;
    log(`${player.name} membangun rumah ke-${tile.houses} di ${tile.name} (${formatIDR(cost)}).`, "#f59e0b");
    showTransactionToast("Bangun Rumah", `${player.name} membangun rumah di ${tile.name} (<strong>-${formatIDR(cost)}</strong>).`, "#f59e0b");
  } else if (tile.houses === 4) {
    cost = tile.hotelCost;
    tile.houses = 5;
    state.hotelStock -= 1;
    state.housingStock += 4;
    player.cash -= cost;
    log(`${player.name} upgrade HOTEL di ${tile.name} (${formatIDR(cost)}).`, "#f59e0b");
    showTransactionToast("Upgrade Hotel", `${player.name} membangun HOTEL di ${tile.name} (<strong>-${formatIDR(cost)}</strong>).`, "#f59e0b");
  }
  renderAll();
  return true;
}

function toggleMortgage() {
  const player = getCurrentPlayer();
  const tile = BOARD_DATA[Number(elements.propertySelect.value)];
  if (!tile || tile.ownerId !== player.id || tile.houses > 0) return;

  if (!tile.mortgaged) {
    tile.mortgaged = true;
    const value = Math.round(tile.price * 0.4);
    player.cash += value;
    log(`${player.name} menjual ${tile.name} ke bank dan mendapat ${formatIDR(value)} (40%).`, "#f59e0b");
    showTransactionToast("Jual ke Bank", `${player.name} menjual ${tile.name} (<strong>+${formatIDR(value)}</strong>).`, "#f59e0b");
  } else {
    const cost = Math.round(tile.price * 0.8);
    player.cash -= cost;
    tile.mortgaged = false;
    log(`${player.name} melunasi/tebus ${tile.name} seharga ${formatIDR(cost)} (80%).`, "#22c55e");
    showTransactionToast("Tebus Properti", `${player.name} menebus ${tile.name} (<strong>-${formatIDR(cost)}</strong>).`, "#22c55e");
  }
  renderAll();
}

class AIController {
  static decideBuy(player, tile) {
    if (!tile) return false;
    const level = player.level;
    if (level === "Easy") return player.cash > 200 && Math.random() >= 0.4;
    if (level === "Medium") return player.cash - tile.price >= 150;
    if (level === "Hard") return player.cash - tile.price >= 0;
    if (level === "Extreme") return player.cash - tile.price >= -200;
    return true;
  }

  static decideBuild(player) {
    const candidates = getBuildCandidates(player);
    if (candidates.length === 0) return null;
    if (player.level === "Easy") return Math.random() < 0.2 ? candidates[0] : null;
    return candidates[0];
  }
}

function openSetup() {
  elements.setupModal.hidden = false;
}

function bindEvents() {
  elements.playerCount.addEventListener("change", renderSetupConfigs);
  elements.playerConfigs.addEventListener("change", updateLevelAvailability);
  elements.setupForm.addEventListener("submit", startGame);
  elements.rollBtn.addEventListener("click", handleHumanRoll);
  elements.buyBtn.addEventListener("click", () => {
    if (state.phase !== "buy") return;
    buyPendingProperty();
    completeHumanAction();
  });
  elements.endTurnBtn.addEventListener("click", () => {
    if (state.phase === "buy") completeHumanAction();
    else if (state.phase === "end") endTurn();
  });
  elements.buildBtn.addEventListener("click", () => {
    const candidate = getBuildCandidates(getCurrentPlayer())[0];
    if (candidate) buildHouse(candidate);
  });
  elements.propertySelect.addEventListener("change", updateMortgageButton);
  elements.mortgageBtn.addEventListener("click", toggleMortgage);
  $("#new-game-btn").addEventListener("click", () => {
    if (state.started && !window.confirm("Mulai game baru dan hapus progress saat ini?")) return;
    openSetup();
  });
  $("#close-setup-btn").addEventListener("click", () => {
    if (state.started) elements.setupModal.hidden = true;
  });
  $("#rules-btn").addEventListener("click", () => { elements.rulesModal.hidden = false; });
  $("#close-rules-btn").addEventListener("click", () => { elements.rulesModal.hidden = true; });
  $("#close-tile-info-btn").addEventListener("click", () => { elements.tileInfoModal.hidden = true; });
  $("#tile-info-modal").addEventListener("click", (e) => {
    if (e.target === elements.tileInfoModal) elements.tileInfoModal.hidden = true;
  });
  $("#clear-log-btn").addEventListener("click", () => { elements.gameLog.innerHTML = ""; });
}

renderSetupConfigs();
bindEvents();
renderBoard();