(() => {
  const { T } = I18n;
  // "1 turn", "2 turns" for the English side of T.
  const units = (n, unit) => n.toLocaleString() + " " + unit + (n === 1 ? "" : "s");
  const c = document.querySelector("#game"),
    g = c.getContext("2d"),
    $ = (s) => document.querySelector(s),
    ui = {
      hp: $("#hp"),
      xp: $("#xp"),
      level: $("#playerLevel"),
      xpProgress: $("#xpProgress"),
      xpFill: $("#xpProgressFill"),
      heldSlots: [...document.querySelectorAll(".held-trait-slot")],
      heldDetails: $("#heldTraitDetails"),
      enemyTraitTip: $("#enemyTraitTip"),
      enemyTraitTipName: $("#enemyTraitTipName"),
      enemyTraitTipCopy: $("#enemyTraitTipCopy"),
      heldName: $("#heldTraitName"),
      heldCopy: $("#heldTraitCopy"),
      heldClose: $("#heldTraitClose"),
      growthNotice: $("#growthNotice"),
      growthKind: $("#growthKind"),
      growthName: $("#growthName"),
      growthCopy: $("#growthCopy"),
      score: $("#score"),
      scoreMultiplier: $("#scoreMultiplier"),
      phase: $("#phaseLabel"),
      beat: $("#beatText"),
      hint: $("#hint"),
      meter: $("#meterFill"),
      meterTrack: $(".meter"),
      app: $("#app"),
      rewindControls: $("#rewindControls"),
      rewindPrev: $("#rewindPrev"),
      rewindNext: $("#rewindNext"),
      rewindDone: $("#rewindDone"),
      rewindLabel: $("#rewindLabel"),
      rewindDots: $("#rewindDots"),
      start: $("#startScreen"),
      upgrade: $("#upgradeScreen"),
      upgradePanel: $("#upgradeScreen .panel"),
      coopRewardNote: $("#coopRewardNote"),
      upgradeEyebrow: $("#upgradeEyebrow"),
      upgradeTitle: $("#upgradeTitle"),
      choices: [...document.querySelectorAll(".upgrade-choice")],
      choiceGroups: [...document.querySelectorAll(".upgrade-option")],
      choiceInfo: [...document.querySelectorAll(".upgrade-info")],
      upgradeDetail: $("#upgradeDetail"),
      upgradeDetailName: $("#upgradeDetailName"),
      upgradeDetailCopy: $("#upgradeDetailCopy"),
      reroll: $("#traitReroll"),
      risk: $("#riskScreen"),
      riskAccept: $("#riskAccept"),
      riskDecline: $("#riskDecline"),
      riskVotes: $("#riskVotes"),
      over: $("#gameOverScreen"),
      resultScore: $("#resultScore"),
      result: $("#resultText"),
      resultRank: $("#resultRank"),
      rankRetry: $("#rankRetry"),
      devBar: $("#devBar"),
      devToggle: $("#devToggle"),
      buildVersion: $("#buildVersion"),
      modeToggles: $("#modeToggles"),
      preModeButton: $("#preModeButton"),
      preModeScreen: $("#preModeScreen"),
      pieceSelect: $("#pieceSelectScreen"),
      pieceSelectList: $("#pieceSelectList"),
      preLegacyButton: $("#preLegacyButton"),
      preModeClose: $("#preModeClose"),
      devPassword: $("#devPasswordScreen"),
      devPasswordInput: $("#devPasswordInput"),
      devPasswordStatus: $("#devPasswordStatus"),
      devPasswordSubmit: $("#devPasswordSubmit"),
      devPasswordCancel: $("#devPasswordCancel"),
      devSpeed: $("#devSpeed"),
      devAuto: $("#devAuto"),
      devPick: $("#devPickScreen"),
      devPickTitle: $("#devPickTitle"),
      devPickOptions: $("#devPickOptions"),
      soundToggle: $("#soundToggle"),
      soundPanel: $("#soundPanel"),
      statusChips: $("#statusChips"),
      langSelect: $("#langSelect"),
      bgmSelect: $("#bgmSelect"),
      bgmVolumeRange: $("#bgmVolumeRange"),
      bgmVolumeValue: $("#bgmVolumeValue"),
      sfxVolumeRange: $("#sfxVolumeRange"),
      sfxVolumeValue: $("#sfxVolumeValue"),
      offscreenIndicatorToggle: $("#offscreenIndicatorToggle"),
      enemyTrailToggle: $("#enemyTrailToggle"),
      uiScaleSelect: $("#uiScaleSelect"),
      combo: $("#comboToast"),
      ranking: $("#rankingScreen"),
      rankingButton: $("#rankingButton"),
      traitCodex: $("#traitCodexScreen"),
      traitCodexButton: $("#traitCodexButton"),
      traitCodexList: $("#traitCodexList"),
      traitCodexClose: $("#traitCodexClose"),
      tutorial: $("#tutorialScreen"),
      tutorialButton: $("#tutorialButton"),
      tutorialStep: $("#tutorialStep"),
      tutorialTitle: $("#tutorialTitle"),
      tutorialCopy: $("#tutorialCopy"),
      tutorialVisual: $("#tutorialVisual"),
      tutorialPrev: $("#tutorialPrev"),
      tutorialNext: $("#tutorialNext"),
      tutorialSkip: $("#tutorialSkip"),
      gameOverRanking: $("#gameOverRanking"),
      mainMenuButton: $("#mainMenuButton"),
      rankingClose: $("#rankingClose"),
      leaderboardList: $("#leaderboardList"),
      rankingPrev: $("#rankingPrev"),
      rankingPage: $("#rankingPage"),
      rankingNext: $("#rankingNext"),
      rankingTabs: $("#rankingTabs"),
      scoreSubmit: $("#scoreSubmit"),
      scoreSubmitTitle: $("#scoreSubmitTitle"),
      scoreSubmitIntro: $("#scoreSubmitIntro"),
      quitButton: $("#quitButton"),
      quitAsk: $("#quitAsk"),
      scoreName: $("#scoreName"),
      scoreMessage: $("#scoreMessage"),
      scoreButton: $("#submitScoreButton"),
      scoreStatus: $("#scoreStatus"),
    },
    glyph = {
      pawn: "♟",
      knight: "♞",
      bishop: "♝",
      rook: "♜",
      queen: "♛",
      king: "♚",
    },
    enemyGlyph = {
      pawn: "♟",
      knight: "♞",
      bishop: "♝",
      rook: "♜",
      queen: "♛",
      king: "♚",
    },
    preSvgImages = new Map(),
    pieceSprites = new Map(),
    backdrop = { last: "", key: "", canvas: null },
    S = {
      running: false,
      dev: false,
      pre: false,
      lastDraw: 0,
      devSpeed: 1,
      autoPlay: false,
      autoElapsed: 0,
      phase: "enemy",
      elapsed: 0,
      beat: 1.65,
      flash: 0,
      wave: 0,
      kills: 0,
      score: 0,
      chain: 0,
      runTicket: null,
      runRequestId: 0,
      camera: { x: 0, y: 0 },
      // Cells the view is shifted by to show moves beyond the screen edge.
      player: null,
      enemies: [],
      items: [],
      terrain: [],
      wormholeId: 0,
      terrainNotice: "",
      itemCooldown: 0,
      invincibleBeats: 0,
      rangeBoostMoves: 0,
      extendedMoves: 0,
      moves: [],
      moveReach: { x: 1, y: 1 },
      particles: [],
      effects: [],
      trail: [],
      enemyTrail: [],
      rewindHistory: [],
      rewind: null,
      deathReason: "",
      upgradeOptions: [],
      upgradeMode: "",
      riskBeats: 0,
      showOffscreenIndicators: true,
      showEnemyTrail: true,
    };
  let coopSession = null, coopExecuting = false;
  let W = 0,
    H = 0,
    D = 1,
    last = 0,
    // Where the board canvas starts in #app pixels; the HUD owns the band above it.
    boardTop = 0,
    // How far above the bottom of #app it ends; on landscape phones the beat meter owns the band below it.
    boardBottom = 0,
    // Set by fitBoard on every resize, so size() does not ask matchMedia for each cell it draws.
    landscapePhone = false,
    portraitPhone = false,
    cameraResting = false,
    boardInset = { top: 0, bottom: 0, side: 0 };
  const DEV_PASSWORD_HASH = "c4876de490dcf38b74d6c0d4f120cf01126c3d6a3a49b93ec81caae38ea1497e";
  let devUnlocked = sessionStorage.getItem("its-my-turn-dev-unlocked") === "1",
    passwordTarget = "dev",
    preMode = "normal";
  const K = (x, y) => x + "," + y,
    dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y),
    COMBO_COLORS = ["#ff4d6d", "#ff9f43", "#ffd166", "#6ee7b7", "#53f0e4", "#758bff", "#d66efd"],
    // Every enemy is red; a number on the piece says how many hits are left. Cyan means a move and
    // green the co-op partner, so an enemy never wears those colours.
    // An enemy's colour is its remaining hits: red takes one, orange two, violet seven.
    hpColor = (hp = 1) => COMBO_COLORS[Math.max(0, Math.min(6, hp - 1))],
    CELL_LIGHT = "#181b3b",
    CELL_DARK = "#0c0e22",
    DISPLAY_FONT = "'Bungee', 'Gowun Batang', sans-serif",
    TEXT_FONT = "'Gowun Batang', serif",
    FIELD_ITEMS = {
      aegis: { icon: "✦", name: "KING'S AEGIS", color: "#8eeaff" },
      stride: { icon: "↔", name: "LONG STRIDE RUNE", color: "#7dffb2" },
      necklace: { icon: "☾", name: "SILVER NECKLACE", color: "#e6e9ff" },
      judgement: { icon: "ϟ", name: "JUDGEMENT", color: "#ffd166" },
      chest: { icon: "▣", name: "TREASURE CHEST", color: "#ffba47" },
    },
    knightCorner = (a, b) => {
      let dx = Math.abs(a.x - b.x),
        dy = Math.abs(a.y - b.y),
        isL = (dx === 1 && (dy === 2 || dy === 3)) || (dy === 1 && (dx === 2 || dx === 3));
      return isL
        ? dx > dy
          ? { x: b.x, y: a.y }
          : { x: a.x, y: b.y }
        : null;
    };
  // Two turns open: one is not enough for a rook that had to leave both lines, or for a king or knight.
  const BOSS_OPEN_TURNS = 2,
    // Left alone, a boss rages after this many turns and gives way to the next one when that is due.
    BOSS_RAGE_TURNS = 15,
    BOSS_EVERY = 30,
    // A hit after this many kills in a row takes two health instead of one.
    BOSS_CHAIN = 5,
    BOSS_DASH = 5,
    BOSS_SCAR_TURNS = 6,
    BLOOD_OPEN_TURNS = 3,
    // One fight each; CROWN QUEEN goes through all four.
    BOSS_PATTERNS = ["charge", "blood", "void", "sanctuary"],
    ALL_AXES = ["row", "column", "diagDown", "diagUp"],
    PATTERN_AXES = { charge: ["row", "column"], void: ["diagDown", "diagUp"] },
    AXIS_STEP = { row: [1, 0], column: [0, 1], diagDown: [1, 1], diagUp: [1, -1] };
  const BOSS_TYPES = {
    rook: { name: "IRON ROOK", hp: 3, xp: 5, score: 5000, gimmick: "charge" },
    bishop: { name: "VOID BISHOP", hp: 4, xp: 6, score: 6500, gimmick: "void" },
    queen: { name: "CROWN QUEEN", hp: 4, xp: 8, score: 8000, gimmick: "crown" },
    bloodQueen: { name: "BLOOD QUEEN", piece: "queen", hp: 4, xp: 10, score: 10000, gimmick: "blood" },
    checkmateBishop: { name: "CHECKMATE BISHOP", piece: "bishop", hp: 4, xp: 9, score: 9000, gimmick: "sanctuary" },
  };
  const SUPABASE_URL = "https://ganvrpzlsmvbmcilerpq.supabase.co",
    SUPABASE_KEY = "sb_publishable_9VAPG9uz4EonoI_naGXemw_PCGDqOc4",
    // The result screen's TOP 10 check; the ranking pages hold fewer rows on short screens.
    LEADERBOARD_TOP = 10,
    LEADERBOARD_VIEW_LIMIT = 1000,
    // Keep in sync with the .leaderboard-panel --rows media queries in index.html.
    LEADERBOARD_COMPACT_QUERY = "(max-height: 799px)",
    LEADERBOARD_TIGHT_QUERY = "(max-height: 519px)",
    LEADERBOARD_STORE_LIMIT = 10000,
    // v0.20.0 (start piece choice and score multipliers) went live with PR #29.
    // Solo boards and rank checks count later records; earlier ones keep a 레거시 tab.
    LEADERBOARD_SINCE = "2026-11-11T15:48:55Z";
  let leaderboardPage = 0,
    // Two-player runs rank on their own board (coop_leaderboard) with both names.
    leaderboardMode = "solo",
    // Solo category tab: null is the overall board, a start piece, or "legacy".
    leaderboardPiece = null;
  function leaderboardPageSize() {
    return matchMedia(LEADERBOARD_TIGHT_QUERY).matches ? 3 : matchMedia(LEADERBOARD_COMPACT_QUERY).matches ? 5 : 10;
  }
  function soloFilter(category = null) {
    if (category === "legacy") return "&created_at=lt." + LEADERBOARD_SINCE;
    return "&created_at=gte." + LEADERBOARD_SINCE + (category ? "&piece=eq." + category : "");
  }
  async function leaderboardRequest(path, { withTotal = false, ...options } = {}) {
    let response = await fetch(SUPABASE_URL + "/rest/v1/" + path, {
      ...options,
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: "Bearer " + SUPABASE_KEY,
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
    if (!response.ok) {
      let body = await response.text();
      throw new Error(body || "랭킹 서버에 연결할 수 없습니다.");
    }
    let body = await response.text(),
      rows = body ? JSON.parse(body) : null;
    if (!withTotal) return rows;
    // With Prefer: count=exact the Content-Range header ends in the total, e.g. "0-9/37".
    let total = response.headers?.get("content-range")?.match(/\/(\d+)$/)?.[1];
    return { rows, total: total === undefined ? null : Number(total) };
  }
  async function leaderboardFunction(body) {
    let response = await fetch(SUPABASE_URL + "/functions/v1/leaderboard", {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: "Bearer " + SUPABASE_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    let result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Leaderboard verification failed");
    return result;
  }
  async function startVerifiedRun(attempt = 0) {
    if (!attempt) S.runTicket = null;
    let requestId = attempt ? S.runRequestId : ++S.runRequestId;
    try {
      let ticket = await leaderboardFunction({ action: "start" });
      if (S.runRequestId === requestId) S.runTicket = ticket;
    } catch (_) {
      if (S.runRequestId !== requestId) return;
      S.runTicket = { failed: true };
      // A dropped connection or a waking server would otherwise cost the whole
      // run its ranking, so keep retrying with backoff while the run lasts.
      setTimeout(() => {
        if (S.runRequestId === requestId && S.running && S.runTicket?.failed) startVerifiedRun(attempt + 1);
      }, Math.min(60000, 5000 * 2 ** attempt));
    }
  }
  const PIECE_NAMES = { pawn: T("폰", "Pawn"), knight: T("나이트", "Knight"), bishop: T("비숍", "Bishop"), rook: T("룩", "Rook"), queen: T("퀸", "Queen"), king: T("킹", "King") };
  // "폰에게 잡힘": the death line on the result, replay and co-op screens. A record, so it stays Korean until shown.
  const PIECE_RECORDS = { pawn: "폰", knight: "나이트", bishop: "비숍", rook: "룩", queen: "퀸", king: "킹" };
  const captureReason = (type) => (PIECE_RECORDS[type] || "적") + "에게 잡힘";
  // Older records predate the piece column and show the name alone.
  function leaderboardName(name, piece) {
    let wrap = document.createElement("span");
    if (glyph[piece]) {
      let icon = document.createElement("span");
      icon.className = "leaderboard-piece";
      icon.textContent = glyph[piece] + "\uFE0E";
      icon.title = PIECE_NAMES[piece];
      icon.setAttribute("aria-label", PIECE_NAMES[piece]);
      wrap.append(icon);
    }
    wrap.append(name);
    return wrap;
  }
  function leaderboardDate(value) {
    let date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;
  }
  // Loading, empty and error notes sit in the middle of the list.
  function showLeaderboardNote(text) {
    let note = document.createElement("p");
    note.className = "leaderboard-empty";
    note.textContent = text;
    ui.leaderboardList.replaceChildren(note);
  }
  function renderLeaderboard(rows, offset = 0) {
    ui.leaderboardList.textContent = "";
    if (!rows.length) {
      showLeaderboardNote(T("기록이 아직 없습니다.\n첫 번째 기록을 남겨보세요.", "No scores yet.\nBe the first to set one."));
      return;
    }
    rows.forEach((row, index) => {
      let item = document.createElement("div"),
        rank = document.createElement("span"),
        name = document.createElement("strong"),
        score = document.createElement("span");
      item.className = "leaderboard-row";
      rank.className = "leaderboard-rank";
      name.className = "leaderboard-name";
      score.className = "leaderboard-score";
      rank.textContent = String(offset + index + 1).padStart(2, "0");
      if (leaderboardMode === "coop") name.append(leaderboardName(row.name1, row.piece1), " & ", leaderboardName(row.name2, row.piece2));
      else name.append(leaderboardName(row.name, row.piece));
      score.textContent = Number(row.score).toLocaleString() + " PTS";
      let date = document.createElement("small");
      date.className = "leaderboard-date";
      date.textContent = leaderboardDate(row.created_at);
      score.appendChild(date);
      item.append(rank, name, score);
      if (row.message) {
        let message = document.createElement("span");
        message.className = "leaderboard-message";
        message.textContent = row.message;
        // Messages are clipped to one line so every row keeps the same height.
        message.title = row.message;
        item.appendChild(message);
      }
      ui.leaderboardList.appendChild(item);
    });
  }
  function updateLeaderboardPager(rows, total, size) {
    // Without a total (count header missing) fall back to the full TOP 1,000 range.
    let maxPage = total === null ? LEADERBOARD_VIEW_LIMIT / size - 1 : Math.max(0, Math.ceil(Math.min(total, LEADERBOARD_VIEW_LIMIT) / size) - 1);
    ui.rankingPage.textContent = `${leaderboardPage + 1} / ${maxPage + 1}`;
    ui.rankingPrev.disabled = leaderboardPage === 0;
    ui.rankingNext.disabled = leaderboardPage === maxPage || rows.length < size;
  }
  async function loadLeaderboard(page = 0) {
    const size = leaderboardPageSize();
    leaderboardPage = Math.max(0, Math.min(LEADERBOARD_VIEW_LIMIT / size - 1, page));
    showLeaderboardNote(T("기록을 불러오는 중…", "Loading scores…"));
    ui.rankingPrev.disabled = true;
    ui.rankingNext.disabled = true;
    try {
      const mode = leaderboardMode,
        piece = mode === "solo" ? leaderboardPiece : null,
        { rows, total } = await leaderboardRequest(
          (mode === "coop" ? "coop_leaderboard?select=name1,name2,piece1,piece2,score,wave,created_at" : "leaderboard?select=name,piece,score,message,created_at" + soloFilter(piece)) +
            "&order=score.desc,created_at.asc&limit=" +
            size +
            "&offset=" +
            leaderboardPage * size,
          { withTotal: true, headers: { Prefer: "count=exact" } },
        );
      if (mode !== leaderboardMode || piece !== (mode === "solo" ? leaderboardPiece : null)) return rows;
      renderLeaderboard(rows, leaderboardPage * size);
      updateLeaderboardPager(rows, total, size);
      return rows;
    } catch (error) {
      showLeaderboardNote(T("랭킹을 불러오지 못했습니다.\n잠시 후 다시 시도해주세요.", "Couldn’t load the ranking.\nPlease try again later."));
      throw error;
    }
  }
  function isTopTenScore(score, rows) {
    return score > 0 && (rows.length < LEADERBOARD_TOP || score > rows[rows.length - 1].score);
  }
  // The overall solo TOP 10, whatever tab or page size the ranking screen shows.
  function leaderboardTopTen() {
    return leaderboardRequest("leaderboard?select=score" + soloFilter() + "&order=score.desc,created_at.asc&limit=" + LEADERBOARD_TOP);
  }
  async function leaderboardCutoff() {
    let rows = await leaderboardRequest(
      "leaderboard?select=score" + soloFilter() + "&order=score.desc,created_at.asc&offset=" +
        (LEADERBOARD_STORE_LIMIT - 1) +
        "&limit=1",
    );
    return rows[0]?.score ?? null;
  }
  async function leaderboardRank(score) {
    let response = await fetch(
      SUPABASE_URL + "/rest/v1/leaderboard?select=score" + soloFilter() + "&score=gt." + encodeURIComponent(score),
      {
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: "Bearer " + SUPABASE_KEY,
          Prefer: "count=exact",
          Range: "0-0",
        },
      },
    );
    if (!response.ok) throw new Error("랭킹을 계산할 수 없습니다.");
    let total = response.headers.get("content-range")?.match(/\/(\d+)$/)?.[1];
    if (total === undefined) throw new Error("랭킹 수를 받지 못했습니다.");
    return Number(total) + 1;
  }
  // One tab strip: 종합 (null), a tab per start piece, 레거시, then the 2인 board.
  function selectRankingTab(tab) {
    leaderboardMode = tab === "coop" ? "coop" : "solo";
    leaderboardPiece = tab === "coop" ? null : tab;
    for (const button of ui.rankingTabs.children) button.setAttribute("aria-selected", String((button.dataset.category || null) === tab));
  }
  function renderRankingTabs() {
    ui.rankingTabs.replaceChildren(
      ...[null, ...START_PIECES.map((option) => option.piece), "legacy", "coop"].map((tab) => {
        let button = document.createElement("button");
        button.className = "leaderboard-tab";
        button.setAttribute("role", "tab");
        if (tab) button.dataset.category = tab;
        if (glyph[tab]) {
          button.innerHTML = `<span class="leaderboard-piece" aria-hidden="true">${glyph[tab]}\uFE0E</span><span class="leaderboard-tab-name">${PIECE_NAMES[tab]}</span>`;
          button.setAttribute("aria-label", PIECE_NAMES[tab]);
        } else button.textContent = tab === "coop" ? T("2인", "2P") : tab ? T("레거시", "Legacy") : T("종합", "All");
        button.addEventListener("click", () => {
          if ((leaderboardMode === "coop" ? "coop" : leaderboardPiece) === tab) return;
          selectRankingTab(tab);
          loadLeaderboard(0).catch(() => {});
        });
        return button;
      }),
    );
    selectRankingTab(null);
  }
  async function openRanking() {
    selectRankingTab(null);
    ui.ranking.classList.remove("hidden");
    try {
      await loadLeaderboard(0);
    } catch (_) {}
  }
  function closeRanking() {
    ui.ranking.classList.add("hidden");
  }
  function renderTraitCodex() {
    ui.traitCodexList.textContent = "";
    const level = Number($("#traitLevelFilter [aria-checked='true']")?.dataset.level) || 1;
    TRAITS.map((trait) => TraitSystem.atLevel(trait.id, level)).forEach((trait) => {
      let entry = document.createElement("article");
      entry.className = "trait-codex-entry";
      let icon = document.createElement("div");
      icon.innerHTML = traitIcon(trait.id);
      let copy = document.createElement("div");
      let kind = document.createElement("p");
      kind.className = "trait-codex-kind";
      entry.dataset.level = String(level);
      kind.textContent = "Lv. " + level;
      let name = document.createElement("h3");
      name.textContent = trait.name;
      let description = document.createElement("p");
      description.textContent = trait.desc;
      copy.append(kind, name, description);
      entry.append(icon, copy);
      ui.traitCodexList.appendChild(entry);
    });
  }
  function openTraitCodex() {
    renderTraitCodex();
    ui.traitCodex.classList.remove("hidden");
  }
  function closeTraitCodex() {
    ui.traitCodex.classList.add("hidden");
  }
  // ⚙ → 메인 화면으로 asks once, because the run is lost.
  function askQuit(ask) {
    ui.quitAsk.classList.toggle("hidden", !ask);
    ui.quitButton.classList.toggle("hidden", ask || !S.running || Boolean(coopSession));
  }
  function quitRun() {
    ui.soundPanel.classList.add("hidden");
    ui.upgrade.classList.add("hidden");
    $("#riskScreen").classList.add("hidden");
    closeHeldTrait();
    clearTimeout(S.comboStepTimer);
    clearTimeout(S.comboHideTimer);
    ui.combo.classList.remove("show");
    returnToMenu();
  }
  function returnToMenu() {
    S.running = false;
    askQuit(false);
    S.dev = false;
    reset();
    closeRanking();
    ui.over.classList.add("hidden");
    ui.devBar.classList.add("hidden");
    ui.start.classList.remove("hidden");
  }
  // Solo runs start as a chosen piece. Weaker pieces earn a score multiplier.
  const START_PIECES = [
    { piece: "queen", name: PIECE_NAMES.queen, move: T("8방향 직선 3칸", "3 tiles in any direction"), multiplier: 1 },
    { piece: "rook", name: PIECE_NAMES.rook, move: T("상하좌우 직선 3칸", "3 tiles orthogonally"), multiplier: 1.5 },
    { piece: "bishop", name: PIECE_NAMES.bishop, move: T("대각선 3칸 · 위로 1칸", "3 tiles diagonally · 1 up"), multiplier: 1.5 },
    { piece: "knight", name: PIECE_NAMES.knight, move: T("L자로 뛰어넘기", "Jumps in an L"), multiplier: 1.5 },
    { piece: "king", name: PIECE_NAMES.king, move: T("8방향 1칸", "1 tile in any direction"), multiplier: 2 },
  ];
  const TUTORIAL_ITEMS = [
      ["aegis", T("다음 적 턴 2회 동안 무적", "Invincible for the next 2 enemy turns")],
      ["stride", T("다음 3회 이동 사거리 +2", "Range +2 for your next 3 moves")],
      ["necklace", T("공격 없이 이동해도 2회까지 턴 유지", "Keep your turn after moving without an attack, up to 2 times")],
      ["judgement", T("보드 위 모든 적에게 1 피해", "1 damage to every enemy on the board")],
      ["chest", T("현재 턴 × 100점", "Current turn × 100 pts")],
    ],
    TUTORIAL_TERRAIN = [
      [T("벽", "Wall"), "WALL", "#aeb7d3", T("지나갈 수 없고, 벽 너머로도 이동할 수 없음", "Blocks movement, including moves past it"), [[-1, 0], [0, 0], [1, 0], [1, -1]]],
      [T("증폭 지대", "Amplifier"), "AMPLIFIER", "#5a8dff", T("여기서 출발하면 사거리 +1", "Range +1 when you move from here"), [[-1, -1], [-1, 0], [0, 0], [1, 0]]],
      [T("감쇠 지대", "Inhibitor"), "INHIBITOR", "#ff5577", T("여기서 출발하면 사거리 −1", "Range −1 when you move from here"), [[-1, 0], [0, 0], [0, 1], [1, 1]]],
      [T("웜홀", "Wormhole"), "WORMHOLE", "#b971ff", T("들어가면 같은 색 웜홀로 나옴", "Takes you to the wormhole of the same color"), [[-1, 0], [1, 0]]],
    ],
    // Captured from staged runs of the real game; width/height keep the
    // panel's measured height right before the images finish loading.
    tutorialShot = (name, width, height, alt) =>
      '<img class="tutorial-shot" src="assets/tutorial/' + name + '.webp" width="' + width + '" height="' + height + '" alt="' + alt + '">',
    tutorialScene = (scene, color, name, desc) =>
      '<div class="tutorial-entry tutorial-scene-entry" style="color:' + color + '"><canvas data-tutorial-scene=\'' + JSON.stringify(scene) + '\' aria-hidden="true"></canvas><b>' + name + '</b><span>' + desc + '</span></div>';
  const TUTORIAL_PAGES = [
    {
      title: T("시작 기물", "Starting piece"),
      copy: T("PLAY를 누르면 기물을 고르고, 그 기물로 끝까지 싸웁니다. 다루기 어려운 기물일수록 최종 점수 배율이 큽니다.\n\n2인 모드도 방에서 각자 기물을 고르며, 팀 점수에는 두 기물 배율의 평균이 붙습니다.", "Press PLAY, choose a piece and play the whole run as that piece. Harder pieces earn a higher final score multiplier.\n\nIn 2P mode, each player chooses a piece in the room. The team score uses the average of the two multipliers."),
      visual: '<div class="tutorial-pieces">' + START_PIECES.map((option) =>
        '<div class="tutorial-piece"><span>' + PieceArt.icon(option.piece) + '</span><b>' + option.name + '</b><small>×' + option.multiplier.toFixed(1) + '</small></div>'
      ).join("") + '</div>',
    },
    {
      title: T("이동과 공격", "Move and attack"),
      copy: T("빛나는 칸 중 한 곳으로 이동합니다. 적이 있는 칸으로 이동하면 공격입니다.\n\n공격했다면 한 번 더 움직이고, 공격하지 않았다면 적의 턴이 시작됩니다.", "Move to one of the glowing tiles. Moving onto an enemy attacks it.\n\nIf you attack, you move again. If you don’t, the enemy turn begins."),
      visual: tutorialShot("move", 600, 330, T("나이트가 빛나는 칸 중 적이 있는 칸을 공격할 수 있는 장면", "A knight with glowing tiles, one of them holding an enemy it can attack")),
    },
    {
      title: T("적 내구도", "Enemy durability"),
      copy: T("적의 색은 남은 내구도입니다. 빨강은 한 번, 주황은 두 번, 보라는 일곱 번 공격해야 쓰러집니다.\n\n쓰러뜨리지 못해도 공격했다면 턴은 이어집니다.", "An enemy’s color shows how much durability it has left. Red takes one hit, orange two and violet seven.\n\nAttacking keeps your turn going, even if the enemy survives."),
      visual: '<figure class="tutorial-shot-frame">' + tutorialShot("durability", 600, 170, T("내구도 1부터 7까지 색이 다른 적 일곱", "Seven enemies in different colors, durability 1 to 7")) +
        '<figcaption class="tutorial-durability">' + COMBO_COLORS.map((color, i) => '<span style="color:' + color + ';left:' + (50 + (i - 3) * 76 / 6).toFixed(2) + '%">' + (i + 1) + '</span>').join("") + '</figcaption></figure>',
    },
    {
      title: T("적 이동 거리", "Enemy movement"),
      copy: T("적은 적의 턴마다 내 쪽으로 한 번 움직입니다. 룩·비숍·퀸은 직선으로 최대 3칸, 나이트는 L자, 폰과 킹은 1칸입니다.\n\n4칸 이상 떨어진 룩·비숍·퀸은 다음 적 턴에 나를 공격하지 못합니다. 점선은 방금 움직인 길입니다.", "Each enemy moves toward you once per enemy turn. Rooks, bishops and queens slide up to 3 tiles, knights move in an L, and pawns and kings move 1 tile.\n\nA rook, bishop or queen 4 or more tiles away can’t attack you on the next enemy turn. Dotted lines show the moves they just made."),
      visual: tutorialShot("enemy-reach", 600, 380, T("룩·비숍·퀸이 각각 3칸씩 움직인 점선 자국", "Dotted lines where a rook, a bishop and a queen each moved 3 tiles")),
    },
    {
      title: T("적 특성", "Enemy traits"),
      copy: T("적 기물 오른쪽 위의 배지는 특성입니다. 적에 마우스를 올리거나 길게 누르면 설명이 나옵니다.\n\n잔불이 남은 칸에서 턴을 끝내면 다음 적 턴에 폭발합니다.", "A badge at the top right of an enemy is its trait. Hover over the enemy or press and hold it to read more.\n\nIf you end your turn on a tile with an ember, it explodes on the next enemy turn."),
      visual: tutorialShot("traits", 600, 250, T("특성 배지를 단 적 넷과 잔불이 남은 칸", "Four enemies with trait badges and a tile with an ember")) + '<div class="tutorial-codex">' + Object.entries(EnemyTraits.definitions).map(([id, data]) =>
        '<div class="tutorial-entry"><canvas width="64" height="64" style="width:32px;height:32px;float:right" data-enemy-badge="' + id + '" aria-hidden="true"></canvas><b>' + data.name + '</b><span>' + data.desc + '</span></div>'
      ).join("") + '</div>',
    },
    {
      title: T("필드 아이템", "Field items"),
      copy: T("적이 움직인 뒤 빈 칸에 가끔 나타나고, 밟으면 효과가 적용됩니다.\n\n보드에는 한 번에 하나만 놓이며, 14턴 안에 밟지 않으면 사라집니다.", "Items sometimes appear after the enemies move. Step on one to use it.\n\nOnly one appears at a time. It lasts 14 turns."),
      visual: '<div class="tutorial-codex tutorial-codex-wide">' + TUTORIAL_ITEMS.map(([type, desc]) =>
        tutorialScene({ items: [type] }, FIELD_ITEMS[type].color, FIELD_ITEMS[type].icon + " " + FIELD_ITEMS[type].name, desc)
      ).join("") + '</div>',
    },
    {
      title: T("보스 몬스터", "Bosses"),
      copy: T("보스는 청록색으로 빛날 때만 공격할 수 있습니다. 5연속 처치 뒤에 때리면 피해가 2입니다.\n화살표 돌진은 벽이나 적에 부딪히게 하고, SAFE 칸은 금색을 고르면 바로 공격할 수 있습니다.", "You can attack a boss only while it glows cyan. After a 5-kill streak, your hit deals 2 damage.\nWhen a boss charges along an arrow, make it hit a wall or another enemy. When SAFE tiles appear, the gold one lets you attack right away."),
      visual: '<div class="tutorial-boss-compare"><figure class="tutorial-boss-card">' + tutorialShot(T("boss-locked", "boss-locked-en"), 300, 300, T("붉게 잠긴 보스", "A locked boss glowing red")) +
        '<figcaption>' + T("공격 불가", "Can’t attack") + '</figcaption></figure><figure class="tutorial-boss-card open">' + tutorialShot(T("boss-open", "boss-open-en"), 300, 300, T("청록색으로 열린 보스", "An open boss glowing cyan")) + '<figcaption>' + T("공격 가능", "Can attack") + '</figcaption></figure></div>',
    },
    {
      title: T("특수 지형", "Special terrain"),
      copy: T("턴이 지날수록 보드 곳곳에 새로 생깁니다. 벽·증폭·감쇠 지대는 여러 칸이 이어진 모양으로 나타납니다.", "New terrain appears on the board as turns pass. Walls, amplifiers and inhibitors cover several connected tiles."),
      visual: '<div class="tutorial-codex">' + TUTORIAL_TERRAIN.map(([name, label, color, desc, cells]) =>
        tutorialScene({ terrain: label.toLowerCase(), cells }, color, T(name + " · " + label, name), desc)
      ).join("") + '</div>',
    },
  ];
  // Paints a patch of the real board with the in-game item and terrain
  // drawers, so each entry looks the way it does during a run.
  function drawTutorialScene(canvas) {
    let scene = JSON.parse(canvas.dataset.tutorialScene),
      w = canvas.clientWidth || 240,
      h = canvas.clientHeight || 80,
      dpr = devicePixelRatio || 1,
      s = 36,
      ctx = canvas.getContext("2d"),
      at = (x, y) => ({ x: w / 2 + x * s, y: h / 2 + y * s });
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.scale(dpr, dpr);
    for (let y = -2; y <= 2; y++)
      for (let x = -Math.ceil(w / s / 2) - 1; x <= Math.ceil(w / s / 2) + 1; x++) {
        let q = at(x, y);
        ctx.fillStyle = (x + y) & 1 ? CELL_LIGHT : CELL_DARK;
        ctx.fillRect(q.x - s / 2, q.y - s / 2, s, s);
        ctx.strokeStyle = "#8f9bff12";
        ctx.strokeRect(q.x - s / 2, q.y - s / 2, s, s);
      }
    (scene.cells || []).forEach(([x, y]) => terrainTile({ type: scene.terrain, x, y, pair: 1 }, ctx, at(x, y), s, 0.9));
    (scene.items || []).forEach((type) => fieldItem({ type, life: 14 }, ctx, at(0, 0), s, 0.96));
  }
  let tutorialPage = 0,
    tutorialStartsRun = false;
  function renderTutorial() {
    let page = TUTORIAL_PAGES[tutorialPage];
    ui.tutorialStep.textContent = String(tutorialPage + 1).padStart(2, "0") + " / " + String(TUTORIAL_PAGES.length).padStart(2, "0");
    ui.tutorialTitle.textContent = page.title;
    ui.tutorialCopy.textContent = page.copy;
    ui.tutorialVisual.innerHTML = page.visual;
    ui.tutorialVisual.querySelectorAll("[data-enemy-badge]").forEach((canvas) =>
      EnemyTraitIcons.draw(canvas.getContext("2d"), 32, 32, 56, canvas.dataset.enemyBadge));
    ui.tutorialVisual.querySelectorAll("[data-tutorial-scene]").forEach(drawTutorialScene);
    ui.tutorialPrev.disabled = tutorialPage === 0;
    ui.tutorialNext.textContent = tutorialPage === TUTORIAL_PAGES.length - 1 ? (tutorialStartsRun ? T("시작하기", "Start") : T("닫기", "Close")) : T("다음", "Next");
    ui.tutorialSkip.setAttribute("aria-label", tutorialStartsRun ? T("건너뛰고 시작", "Skip and start") : T("닫기", "Close"));
    ui.tutorialSkip.title = tutorialStartsRun ? T("건너뛰고 시작", "Skip and start") : T("닫기", "Close");
  }
  // Size the panel to its tallest page so the buttons stay put while paging.
  function fitTutorialPanel() {
    let panel = ui.tutorial.querySelector(".tutorial-panel"),
      current = tutorialPage,
      tallest = 0;
    panel.style.minHeight = "";
    for (tutorialPage = 0; tutorialPage < TUTORIAL_PAGES.length; tutorialPage++) {
      renderTutorial();
      // Content height plus borders, not the box height: max-height caps the box, which hid the overflow.
      tallest = Math.max(tallest, panel.scrollHeight + panel.offsetHeight - panel.clientHeight);
    }
    tutorialPage = current;
    // The panel lives in a zoomed layer, so the window height is measured in its units.
    let room = (innerHeight / uiScale()) * 0.9;
    // scrollHeight is rounded, so one spare pixel keeps the tallest page from growing the panel.
    panel.style.minHeight = Math.min(tallest + 1, room) + "px";
    panel.classList.toggle("scrolls", tallest > room);
    renderTutorial();
  }
  function openTutorial(startAfter = false) {
    tutorialPage = 0;
    tutorialStartsRun = startAfter;
    ui.tutorial.classList.remove("hidden");
    fitTutorialPanel();
  }
  let startPiece = START_PIECES.some((option) => option.piece === localStorage.getItem("its-my-turn-start-piece"))
    ? localStorage.getItem("its-my-turn-start-piece")
    : "queen";
  function scoreMultiplier() {
    return START_PIECES.find((option) => option.piece === S.startPiece)?.multiplier || 1;
  }
  function openPieceSelect() {
    ui.pieceSelectList.replaceChildren(
      ...START_PIECES.map((option) => {
        let button = document.createElement("button");
        button.className = "piece-choice";
        button.dataset.piece = option.piece;
        button.setAttribute("aria-pressed", String(option.piece === startPiece));
        button.innerHTML = `<span class="piece-choice-glyph">${PieceArt.icon(option.piece)}</span><strong>${option.name}</strong><span class="piece-choice-move">${option.move}</span><span class="piece-choice-bonus">${T("점수", "Score")} ×${option.multiplier.toFixed(1)}</span>`;
        button.addEventListener("click", () => {
          startPiece = option.piece;
          localStorage.setItem("its-my-turn-start-piece", startPiece);
          ui.pieceSelect.classList.add("hidden");
          beginRun();
        });
        return button;
      }),
    );
    ui.pieceSelect.classList.remove("hidden");
  }
  function applyStartPiece() {
    S.startPiece = startPiece;
    S.player.piece = startPiece;
  }
  function beginRun() {
    reset();
    applyStartPiece();
    S.dev = ui.devToggle.checked && devUnlocked;
    S.pre = preMode === "legacy";
    S.lastDraw = 0;
    // DEV tools start hidden even in DEV mode; ⚙ ×5 (or D) shows them.
    ui.devBar.classList.add("hidden");
    S.running = true;
    ui.soundPanel.classList.add("hidden"); // opened again, it locks the language for this run
    askQuit(false);
    startVerifiedRun();
    startBgm();
    ui.start.classList.add("hidden");
  }
  function openPreModePicker() {
    if (!devUnlocked) {
      openDevPassword("pre");
      return;
    }
    ui.preModeScreen.classList.remove("hidden");
  }
  function choosePreMode(mode) {
    preMode = mode;
    let labels = {
      legacy: "PRE MODE · LEGACY PIECES",
    };
    ui.preModeButton.lastChild.textContent = "PRE";
    ui.preModeButton.title = labels[mode];
    ui.preModeButton.setAttribute("aria-label", labels[mode]);
    ui.preModeButton.classList.add("active");
    ui.preModeScreen.classList.add("hidden");
  }
  function closeTutorial(startRun = false) {
    ui.tutorial.classList.add("hidden");
    if (startRun || tutorialPage === TUTORIAL_PAGES.length - 1)
      localStorage.setItem("its-my-turn-tutorial-seen", "1");
    if (startRun) {
      openPieceSelect();
    }
  }
  // The rank line is gold when it reports a rank, and muted while loading, for a 0-point run or an error.
  function rankLine(text, muted) {
    ui.resultRank.textContent = text;
    ui.resultRank.classList.toggle("muted", muted);
  }
  // A dropped connection can leave the lookup hanging instead of failing. After this long it
  // counts as failed, so the retry button shows instead of "확인하는 중…" staying for good.
  const RANK_LOOKUP_TIMEOUT = 8000;
  let scoreOffer = 0;
  async function offerScoreSubmission(score) {
    const call = ++scoreOffer;
    // A newer lookup, or leaving the result screen, makes this answer stale.
    const stale = () => call !== scoreOffer || ui.over.classList.contains("hidden");
    ui.scoreSubmit.classList.add("hidden");
    ui.rankRetry.classList.add("hidden");
    // A 0-point run can never be recorded, so skip the rank estimate ("예상 2위" next to "TOP 10,000 밖").
    if (!(score > 0)) {
      rankLine(T("0점 기록은 랭킹에 오르지 않습니다.", "A score of 0 isn’t ranked."), true);
      ui.scoreStatus.textContent = T("적을 잡아 점수를 얻고 다시 도전해보세요.", "Kill enemies to score points, then try again.");
      return;
    }
    rankLine(T("현재 점수의 순위를 계산하는 중…", "Checking your rank…"), true);
    ui.scoreStatus.textContent = T("글로벌 랭킹을 확인하는 중…", "Checking the global ranking…");
    let timer;
    try {
      let [rows, cutoff, rank] = await Promise.race([
          Promise.all([
            leaderboardTopTen(),
            leaderboardCutoff(),
            leaderboardRank(score).catch(() => null),
          ]),
          new Promise((_, reject) => (timer = setTimeout(() => reject(new Error("timeout")), RANK_LOOKUP_TIMEOUT))),
        ]),
        topTen = isTopTenScore(score, rows),
        qualifies = score > 0 && (cutoff === null || score > cutoff);
      if (stale()) return;
      rankLine(rank
        ? rank <= LEADERBOARD_STORE_LIMIT
          ? T("현재 점수 기준 예상 " + rank.toLocaleString() + "위", "Estimated rank #" + rank.toLocaleString())
          : T("현재 점수 기준 TOP 10,000 밖", "Outside the TOP 10,000")
        : T("현재 점수의 순위를 불러오지 못했습니다.", "Couldn’t load your rank."), !rank);
      if (qualifies) {
        S.scoreSubmissionTopTen = topTen;
        ui.scoreSubmit.classList.remove("hidden");
        ui.scoreSubmitTitle.textContent = topTen ? T("TOP 10 달성!", "You made the TOP 10!") : T("TOP 10,000 진입!", "You made the TOP 10,000!");
        ui.scoreSubmitIntro.textContent = topTen
          ? T("이 기록을 남기고 한 줄 소감을 적어주세요.", "Save this score and leave a short message.")
          : T("이 기록을 글로벌 랭킹에 남겨주세요.", "Save this score to the global ranking.");
        ui.scoreMessage.disabled = !topTen;
        ui.scoreMessage.placeholder = topTen
          ? T("한 줄 소감 (선택, 최대 120자)", "Short message (optional, up to 120 characters)")
          : T("한 줄 소감은 TOP 10만 작성할 수 있습니다.", "Only TOP 10 scores can leave a message.");
        ui.scoreStatus.textContent = "";
        ui.scoreName.focus();
      } else {
        ui.scoreStatus.textContent = T("이번 기록은 TOP 10,000 밖입니다. 다시 도전해보세요.", "This score didn’t make the TOP 10,000. Try again.");
      }
    } catch (_) {
      if (stale()) return;
      // Without the lookup the record form never opens, so offer another try.
      rankLine(T("현재 점수의 순위를 불러오지 못했습니다.", "Couldn’t load your rank."), true);
      ui.scoreStatus.textContent = "";
      ui.rankRetry.classList.remove("hidden");
    } finally {
      clearTimeout(timer);
    }
  }
  async function submitScore() {
    let name = ui.scoreName.value.trim(),
      message = S.scoreSubmissionTopTen ? ui.scoreMessage.value.trim() : "",
      score = S.finalScore;
    if (!name) {
      ui.scoreStatus.textContent = T("닉네임을 입력해주세요.", "Enter a nickname.");
      ui.scoreName.focus();
      return;
    }
    if (!Number.isInteger(score) || score <= 0) return;
    if (!S.runTicket || S.runTicket.failed) {
      ui.scoreStatus.textContent = T("검증된 게임 기록을 준비하지 못했습니다. 새 게임으로 다시 도전해주세요.", "This run couldn’t be verified. Please try again in a new game.");
      return;
    }
    let lastSubmit = Number(localStorage.getItem("its-my-turn-last-score-submit") || 0);
    if (Date.now() - lastSubmit < 15000) {
      ui.scoreStatus.textContent = T("기록 등록은 잠시 후 다시 시도해주세요.", "Please wait a moment before submitting again.");
      return;
    }
    ui.scoreButton.disabled = true;
    ui.scoreStatus.textContent = T("기록을 남기는 중…", "Submitting…");
    try {
      await leaderboardFunction({
        action: "submit",
        runId: S.runTicket.runId,
        runToken: S.runTicket.runToken,
        name,
        piece: S.startPiece || S.player.piece,
        score,
        message,
      });
      localStorage.setItem("its-my-turn-last-score-submit", String(Date.now()));
      ui.scoreSubmit.classList.add("hidden");
      ui.scoreStatus.textContent = T("기록을 남겼습니다! GLOBAL RANKING에서 확인하세요.", "Score submitted! See it in GLOBAL RANKING.");
      loadLeaderboard().catch(() => {});
    } catch (error) {
      let reason = error instanceof Error ? error.message : "";
      if (reason.includes("verified time limit")) {
        ui.scoreStatus.textContent = T("너무 빠른 플레이로 점수 검증 한도를 넘었습니다. 잠시 뒤 다시 시도하거나 다음 판에서 등록해주세요.", "This score came too fast to verify. Try again shortly, or submit your next run.");
      } else if (reason.includes("expired") || reason.includes("already")) {
        ui.scoreStatus.textContent = T("이 게임 기록의 제출 시간이 만료됐습니다. 새 게임에서 다시 도전해주세요.", "The time to submit this run has passed. Please try again in a new game.");
      } else if (reason.includes("not verified") || reason.includes("run token")) {
        ui.scoreStatus.textContent = T("게임 기록 검증에 실패했습니다. 새 게임에서 다시 도전해주세요.", "This run couldn’t be verified. Please try again in a new game.");
      } else {
        ui.scoreStatus.textContent = T("기록 등록에 실패했습니다. 잠시 후 다시 시도해주세요.", "Couldn’t submit your score. Please try again later.");
      }
    } finally {
      ui.scoreButton.disabled = false;
    }
  }
  const legacyVolumeRaw = localStorage.getItem("checkbeat-volume-v5"),
    legacyVolume = legacyVolumeRaw === null ? NaN : Number(legacyVolumeRaw),
    // A missing key must fall back to the default; Number(null) would read as 0% (muted).
    storedVolume = (key) => { const raw = localStorage.getItem(key); return raw === null ? NaN : Number(raw); },
    savedBgmVolume = storedVolume("checkbeat-bgm-volume-v1"),
    savedSfxVolume = storedVolume("checkbeat-sfx-volume-v1");
  const initialVolume = Number.isFinite(legacyVolume) ? legacyVolume : 100;
  const audio = {
    ctx: null,
    master: null,
    bgm: null,
    sfx: null,
    timer: null,
    step: 0,
    // The picked song: "" is the built-in tune, the rest are assets/bgm/<name>.mp3.
    song: "",
    buffer: null,
    source: null,
    previewUntil: 0,
    // The UI remains 0–100%, while 100% deliberately maps to 500% internal gain.
    bgmVolume: Number.isFinite(savedBgmVolume) ? Math.max(0, Math.min(5, savedBgmVolume * 0.05)) : initialVolume * 0.05,
    sfxVolume: Number.isFinite(savedSfxVolume) ? Math.max(0, Math.min(5, savedSfxVolume * 0.05)) : initialVolume * 0.05,
  };
  function setBusVolume(bus, value) {
    let slider = Math.max(0, Math.min(100, value));
    audio[bus + "Volume"] = slider * 0.05;
    localStorage.setItem("checkbeat-" + bus + "-volume-v1", Math.round(slider));
    ui[bus + "VolumeRange"].value = Math.round(slider);
    ui[bus + "VolumeValue"].textContent = Math.round(slider) + "%";
    if (audio[bus]) audio[bus].gain.setTargetAtTime(audio[bus + "Volume"], audio.ctx.currentTime, 0.025);
  }
  const SONGS = ["board", "rush", "boss", "duo", "climb"],
    // A two-bar build-up plays once, then 64 bars repeat. Files are at -16 LUFS; the built-in tune is at -20 with the bus at 5.
    SONG_LOOP = { start: 3.04, end: 100.32 },
    SONG_GAIN = 0.126;
  function stopSong() {
    if (!audio.source) return;
    audio.source.stop();
    audio.source = null;
  }
  function playSong() {
    if (audio.source || !audio.buffer) return;
    let source = audio.ctx.createBufferSource(), gain = audio.ctx.createGain();
    source.buffer = audio.buffer;
    source.loop = true;
    source.loopStart = SONG_LOOP.start;
    source.loopEnd = SONG_LOOP.end;
    gain.gain.value = SONG_GAIN;
    source.connect(gain).connect(audio.bgm);
    source.start();
    audio.source = source;
  }
  // Songs are downloaded only when picked. If that fails, the built-in tune plays.
  async function loadSong() {
    const song = audio.song;
    if (!song || audio.buffer || audio.loading === song) return;
    audio.loading = song;
    try {
      const response = await fetch("assets/bgm/" + song + ".mp3");
      if (!response.ok) throw new Error("HTTP " + response.status);
      const buffer = await audio.ctx.decodeAudioData(await response.arrayBuffer());
      if (audio.song === song) audio.buffer = buffer;
    } catch {
      if (audio.song === song) audio.failed = true;
    }
    if (audio.loading === song) audio.loading = null;
  }
  function setSong(song) {
    audio.song = SONGS.includes(song) ? song : "";
    localStorage.setItem("its-my-turn-bgm-v1", audio.song);
    ui.bgmSelect.value = audio.song;
    stopSong();
    audio.buffer = null;
    audio.failed = false;
    audio.step = 0;
  }
  // Outside a run nothing is playing, so a picked song is heard for a few seconds.
  function pickSong(song) {
    setSong(song);
    if (!S.running) audio.previewUntil = performance.now() + 8000;
    startBgm();
  }
  function setOffscreenIndicators(enabled) {
    S.showOffscreenIndicators = enabled;
    localStorage.setItem("its-my-turn-offscreen-indicators-v1", enabled ? "1" : "0");
    ui.offscreenIndicatorToggle.checked = enabled;
  }
  // Text and panels grow on large screens (ui-scale.js). Canvas overlays drawn
  // at fixed pixel sizes multiply by this too.
  function uiScale() {
    return window.UiScale ? window.UiScale.value() : 1;
  }
  function syncUiScaleSelect() {
    if (!ui.uiScaleSelect || !window.UiScale) return;
    ui.uiScaleSelect.value = window.UiScale.mode();
    ui.uiScaleSelect.options[0].textContent = "AUTO (" + Math.round(window.UiScale.compute("auto", innerWidth, innerHeight) * 100) + "%)";
  }
  // Red dashed lines for the routes enemies just took. The death rewind always shows them.
  function setEnemyTrail(enabled) {
    S.showEnemyTrail = enabled;
    localStorage.setItem("its-my-turn-enemy-trail-v1", enabled ? "1" : "0");
    ui.enemyTrailToggle.checked = enabled;
  }
  function audioReady() {
    if (!window.AudioContext && !window.webkitAudioContext) return null;
    if (!audio.ctx) {
      audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
      audio.master = audio.ctx.createGain();
      audio.bgm = audio.ctx.createGain();
      audio.sfx = audio.ctx.createGain();
      let limiter = audio.ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.knee.value = 8;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.16;
      audio.master.gain.value = 1;
      audio.bgm.gain.value = audio.bgmVolume;
      audio.sfx.gain.value = audio.sfxVolume;
      audio.bgm.connect(audio.master);
      audio.sfx.connect(audio.master);
      audio.master.connect(limiter).connect(audio.ctx.destination);
    }
    if (audio.ctx.state === "suspended") audio.ctx.resume();
    return audio.ctx;
  }
  function tone(freq, duration, type = "sine", volume = 0.2, slide = 1, bus = "sfx") {
    let ctx = audioReady();
    if (!ctx) return;
    let osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(audio[bus]);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }
  function noise(duration = 0.08, volume = 0.08, bus = "sfx") {
    let ctx = audioReady();
    if (!ctx) return;
    let buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate),
      data = buffer.getChannelData(0),
      source = ctx.createBufferSource(),
      gain = ctx.createGain();
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    source.buffer = buffer;
    gain.gain.value = volume;
    source.connect(gain).connect(audio[bus]);
    source.start();
  }
  function sfx(kind, chain = 1) {
    if (!audio.ctx) return;
    if (kind === "move") tone(330, 0.07, "triangle", 0.13, 1.35);
    if (kind === "capture") {
      // Half a semitone per chain, capped at a clean fifth above the base sound.
      let pitch = Math.pow(2, Math.min(12, Math.max(0, chain - 1)) / 24);
      tone(180 * pitch, 0.12, "sawtooth", 0.22, 0.55);
      tone(620 * pitch, 0.09, "square", 0.11, 0.72);
      noise(0.07, 0.12);
    }
    if (kind === "enemy") { tone(95, 0.11, "square", 0.1, 0.78); noise(0.045, 0.04); }
    if (kind === "upgrade") { tone(440, 0.13, "triangle", 0.16, 1.5); tone(660, 0.23, "sine", 0.13, 1.5); }
    if (kind === "death") { tone(180, 0.6, "sawtooth", 0.25, 0.18); noise(0.28, 0.14); }
    if (kind === "shockwave") tone(105, 0.2, "sawtooth", 0.12, 0.45);
    if (kind === "magnet") tone(250, 0.2, "sine", 0.1, 1.9);
    if (kind === "echo") tone(720, 0.16, "square", 0.09, 0.55);
    if (kind === "spark") tone(820, 0.09, "triangle", 0.09, 1.6);
  }
  function startBgm() {
    audioReady();
    if (!audio.ctx || audio.timer) return;
    let notes = [110, 0, 164.81, 196, 220, 196, 164.81, 0, 130.81, 0, 196, 246.94, 261.63, 246.94, 196, 0];
    let loop = () => {
      if ((!S.running && performance.now() >= audio.previewUntil) || coopSession?.suspended) { stopSong(); audio.timer = null; return; }
      audio.timer = setTimeout(loop, 190);
      if (audio.song && !audio.failed) {
        // A song would go on in a hidden tab or a locked phone.
        if (document.hidden) stopSong();
        else { loadSong(); playSong(); }
        return;
      }
      let n = notes[audio.step % notes.length];
      if (n) tone(n * 2, 0.16, "triangle", 0.055, 0.995, "bgm");
      if (audio.step % 4 === 0) tone(n || 110, 0.22, "sine", 0.08, 0.98, "bgm");
      audio.step++;
    };
    loop();
  }
  function resize() {
    D = Math.min(devicePixelRatio || 1, 2);
    let r = c.getBoundingClientRect(),
      gap = matchMedia("(max-width:560px)").matches
        ? Math.max(0, Math.min(24, (screen.width - r.width) / 2))
        : 0;
    document.documentElement.style.setProperty(
      "--mobile-center-offset",
      gap + "px",
    );
    W = r.width;
    H = r.height;
    c.width = W * D;
    c.height = H * D;
    g.setTransform(D, 0, 0, D, 0, 0);
    S.lastDraw = 0; // resizing cleared the board: draw it in this very frame
  }
  // The board starts just below the HUD, so no cell, piece or edge marker is drawn
  // (or tapped) under it, and the player is centred in the space that is left.
  // Rewind and the co-op replay hide the HUD and get the whole screen back.
  // A landscape phone is too short for a queen's 7 rows at full size, so there the board also
  // ends above the beat meter and size() shrinks the cells to fit between the two bands.
  const LANDSCAPE_PHONE = "(max-height: 519px) and (min-width: 561px)";
  function fitBoard(force = false) {
    const bar = ui.xpProgress.getBoundingClientRect(), app = ui.app.getBoundingClientRect();
    let top = ui.app.classList.contains("rewinding") || !bar.height ? 0 : Math.max(0, Math.round(bar.top + bar.height - app.top + 6));
    // A view this short (a co-op DEV split on a phone) would keep almost no board, so its HUD floats over the board as before.
    if (top > app.height * 0.4) top = 0;
    landscapePhone = matchMedia(LANDSCAPE_PHONE).matches;
    portraitPhone = matchMedia("(max-width:560px)").matches;
    const meter = ui.meterTrack.getBoundingClientRect(),
      bottom = top && meter.height && landscapePhone ? Math.max(0, Math.round(app.bottom - meter.top + 6)) : 0;
    if (top !== boardTop || bottom !== boardBottom) {
      boardTop = top;
      boardBottom = bottom;
      c.style.setProperty("--board-top", top + "px");
      c.style.setProperty("--board-bottom", bottom + "px");
    }
    // The parts of the board that chips and corner buttons cover: moves there count as off-screen.
    const portrait = portraitPhone,
      chips = portrait && ui.statusChips.children.length ? ui.statusChips.getBoundingClientRect() : null;
    boardInset.top = chips?.height ? Math.max(0, chips.top + chips.height - app.top - top) : 0;
    boardInset.bottom = landscapePhone ? 0 : portrait ? 62 : coopSession ? 66 : 38;
    boardInset.side = landscapePhone ? 62 : 0;
    const r = c.getBoundingClientRect();
    if (force || r.width !== W || r.height !== H) resize();
  }
  addEventListener("resize", () => fitBoard(true));
  addEventListener("resize", () => {
    if (!ui.tutorial.classList.contains("hidden")) fitTutorialPanel();
  });
  // Status chips, web fonts and the UI size all change the HUD's height. This runs after the frame
  // was drawn and resizing clears the canvas, so draw again or the board is blank for one frame.
  if (typeof ResizeObserver === "function") new ResizeObserver(() => { fitBoard(); draw(); }).observe(ui.xpProgress.closest(".hud"));
  fitBoard(true);
  const TRAITS = TraitSystem.traits;
  const TRAIT_SVG = {
    shockwave: '<path d="M32 5l5 18 18 5-18 5-5 18-5-18-18-5 18-5z"/><circle cx="32" cy="28" r="8"/>',
    diagonalBurst: '<path d="M12 48L48 12M17 20l-5-8M25 17l-2-10M44 52l8 5M47 44l10 2"/><path d="M32 22l4 6 7 1-5 5 1 7-7-3-7 3 1-7-5-5 7-1z"/>',
    longStride: '<path d="M7 32h50M7 32l10-10M7 32l10 10M57 32L47 22M57 32L47 42"/><path d="M22 21h20M22 43h20" opacity=".45"/>',
    royalStep: '<path d="M13 47h38M17 47l4-24 11 10 11-10 4 24zM18 18l7 8 7-14 7 14 7-8"/><circle cx="18" cy="18" r="2"/><circle cx="32" cy="10" r="2"/><circle cx="46" cy="18" r="2"/>',
    magnet: '<path d="M17 16v15a15 15 0 0030 0V16M17 16h9v11M47 16h-9v11"/><path d="M17 12h9M38 12h9"/><path d="M32 39l5-6M32 39l-5-6"/>',
    chainSpark: '<path d="M35 5L15 34h15l-2 20 21-31H34z"/><path d="M10 48h10M44 48h10" opacity=".5"/>',
    echoBlade: '<path d="M8 32h38M35 17l15 15-15 15M14 21h19M14 43h19"/><circle cx="10" cy="32" r="3"/>',
    fork: '<path d="M18 48V30a14 14 0 0128 0v18M18 48h11M35 48h11M25 18l7-11 7 11"/><circle cx="18" cy="30" r="3"/><circle cx="46" cy="30" r="3"/>',
    astralCrown: '<circle cx="32" cy="32" r="4"/><circle cx="32" cy="32" r="22" stroke-dasharray="9 8.3"/><path d="M32 4v6M32 54v6M4 32h6M54 32h6"/>',
    echoMonarch: '<path d="M10 32L46 11a42 42 0 010 42z"/><path d="M10 32h40M10 32l38-11M10 32l38 11" opacity=".5"/><circle cx="10" cy="32" r="3"/>',
    circuitSovereign: '<path d="M32 18v28M18 32h28"/><circle cx="32" cy="10" r="3"/><circle cx="32" cy="54" r="3"/><circle cx="10" cy="32" r="3"/><circle cx="54" cy="32" r="3"/><path d="M13 13l6 6M51 13l-6 6M13 51l6-6M51 51l-6-6"/>',
    crossCheck: '<path d="M32 7v50M7 32h50"/><path d="M32 15l-5 6M32 15l5 6M32 49l-5-6M32 49l5-6M15 32l6-5M15 32l6 5M49 32l-6-5M49 32l-6 5"/>',
    slipstream: '<path d="M7 22c8-12 16 12 24 0s16 12 26 0M7 36c8-12 16 12 24 0s16 12 26 0"/><path d="M45 15l12 7-12 7"/>',
    tether: '<circle cx="13" cy="32" r="6"/><circle cx="51" cy="32" r="6"/><path d="M19 32h26M28 24l4 8-4 8M36 24l4 8-4 8"/>',
    pincer: '<path d="M12 52L44 20M52 52L20 20"/><path d="M40 16l8-4-4 8M24 16l-8-4 4 8"/><circle cx="32" cy="36" r="4"/>',
    rally: '<circle cx="20" cy="40" r="6"/><circle cx="44" cy="40" r="6"/><path d="M8 20h48M46 12l10 8-10 8"/>',
    join: '<circle cx="46" cy="32" r="7"/><path d="M8 32h24M24 24l8 8-8 8" /><path d="M38 20a14 14 0 010 24" opacity=".5"/>',
    resonance: '<circle cx="32" cy="32" r="6"/><circle cx="32" cy="32" r="15" opacity=".7"/><circle cx="32" cy="32" r="24" opacity=".4"/>',
    pin: '<circle cx="10" cy="54" r="5"/><circle cx="54" cy="10" r="5"/><path d="M14 50l36-36" opacity=".5"/><path d="M25 25l14 14M39 25L25 39"/>',
    guard: '<path d="M32 7l20 8v15c0 13-9 22-20 27-11-5-20-14-20-27V15z"/><path d="M23 32l7 7 12-14"/>',
    castling: '<path d="M10 22h40M42 14l8 8-8 8M54 42H14M22 34l-8 8 8 8"/>',
    relay: '<path d="M8 44c10-2 16-12 22-22"/><path d="M24 18l7 3-2 7"/><path d="M34 46c10-2 16-12 22-22"/><path d="M50 20l7 3-2 7"/>',
  };
  function traitIcon(id) {
    let body = TRAIT_SVG[id] || TRAIT_SVG.shockwave;
    return '<svg class="trait-svg-icon" viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  }
  function reset() {
    S.phase = "enemy";
    S.noMove = false;
    S.elapsed = S.flash = S.wave = S.kills = S.score = S.death = S.chain = S.riskBeats = 0;
    S.items = [];
    S.emberHazards = [];
    S.elapsedPlaySeconds = 0;
    S.difficultyClockAt = performance.now();
    S.difficultyClockActive = false;
    $("#devTime").textContent = T("+5분 (0분)", "+5 min (0 min)");
    S.traitRerolls = 2;
    S.discoveredSynergies = [];
    S.growthNotices = [];
    S.growthNoticeActive = null;
    ui.growthNotice.classList.add("hidden");
    closeHeldTrait();
    S.terrain = [];
    S.wormholeId = 0;
    S.bossOrder = rollBossOrder();
    S.terrainNotice = "";
    S.itemCooldown = S.invincibleBeats = S.rangeBoostMoves = S.extendedMoves = 0;
    S.displayChain = 0;
    S.devSpeed = 1;
    S.autoPlay = false;
    S.autoElapsed = 0;
    ui.devAuto.textContent = "[8] AUTO OFF";
    S.beat = 0.45;
    S.grace = 3;
    S.camera = { x: 0, y: 0 };
    peek = { x: 0, y: 0 };
    clearTouchTip();
    S.particles = [];
    S.effects = [];
    S.trail = [];
    S.enemyTrail = [];
    S.rewindHistory = [];
    S.rewind = null;
    S.deathReason = "";
    ui.rewindControls.classList.add("hidden");
    ui.app.classList.remove("rewinding");
    fitBoard();
    S.upgradeOptions = [];
    // beginRun/restart set the chosen piece, and co-op sets "coop" when both players
    // chose; a pawn start (tests, old co-op) keeps the promotion path.
    S.startPiece = null;
    S.player = { x: 0, y: 0, hp: 5, xp: 0, rank: 0, piece: "pawn", traits: [], traitLevels: {}, traitXp: {}, mastered: {}, masteryEscapeReady: false, moveNumber: 0, directKills: 0, traitMemory: {} };
    S.enemies = [
      { x: 0, y: -6, type: "pawn", face: { x: 0, y: 1 }, hp: 1, maxHp: 1 },
      { x: -2, y: -7, type: "pawn", face: { x: 0, y: 1 }, hp: 1, maxHp: 1 },
    ];
    moves();
    hud();
  }
  function rememberRewind(label) {
    if (coopSession) return;
    if (!S.running || ["dead", "rewind"].includes(S.phase)) return;
    let snapshot = {
      label,
      wave: S.wave,
      score: S.score,
      player: { ...S.player, traits: [...S.player.traits], traitLevels: { ...S.player.traitLevels }, traitXp: { ...S.player.traitXp }, mastered: { ...S.player.mastered } },
      enemies: S.enemies.map((enemy) => ({ ...enemy, enemyTraits: EnemyTraits.traitsOf(enemy), face: enemy.face && { ...enemy.face }, safeCells: enemy.safeCells?.map((cell) => ({ ...cell })) })),
      items: S.items.map((item) => ({ ...item })),
      emberHazards: S.emberHazards.map((hazard) => ({ ...hazard })),
      terrain: S.terrain.map((tile) => ({ ...tile })),
      trail: S.trail.map((trail) => ({ ...trail, via: trail.via && { ...trail.via } })),
      enemyTrail: S.enemyTrail.map((trail) => ({ ...trail, via: trail.via && { ...trail.via } })),
    };
    S.rewindHistory.push(snapshot);
    if (S.rewindHistory.length > 5) S.rewindHistory.shift();
  }
  // Co-op team progress pools both players' XP, so each level costs more.
  function xpNeed(rank = S.player.rank) {
    const scale = coopSession?.balance.teamTraits ? coopSession.balance.xpScale : 1;
    return Math.ceil((3 + rank * 2) * scale);
  }
  function hud() {
    const requiredXp = xpNeed();
    const progress = Math.max(0, Math.min(requiredXp, S.player.xp));
    ui.hp.textContent = S.wave;
    ui.level.textContent = "Lv. " + (S.player.rank + 1);
    ui.xp.textContent = S.player.xp + " / " + requiredXp;
    ui.xpFill.style.width = progress / requiredXp * 100 + "%";
    ui.xpProgress.setAttribute("aria-valuemax", String(requiredXp));
    ui.xpProgress.setAttribute("aria-valuenow", String(progress));
    ui.xpProgress.setAttribute("aria-valuetext", S.player.xp + " / " + requiredXp);
    ui.score.textContent = S.score.toLocaleString();
    // A co-op team plays for the mean of both pieces' multipliers (coop.js teamMultiplier).
    const factor = S.startPiece === "coop" ? coopSession.roster.reduce((sum, p) => sum + (START_PIECES.find((option) => option.piece === p.piece)?.multiplier || 1), 0) / coopSession.roster.length : scoreMultiplier();
    ui.scoreMultiplier.textContent = S.startPiece && factor !== 1 ? "×" + factor.toFixed(2).replace(/0$/, "") : "";
    const synergies = TraitSystem.activeSynergies(S.player.traits);
    const traitKey = S.player.traits.map((id) => id + ":" + (S.player.traitLevels[id] || 1) + ":" + Boolean(S.player.mastered[id])).join("|");
    if (S.heldTraitKey !== traitKey) {
      S.heldTraitKey = traitKey;
      closeHeldTrait();
      ui.heldSlots.forEach((button, index) => {
        clearHeldTraitFx(button);
        const id = S.player.traits[index];
        const trait = id ? TraitSystem.atLevel(id, S.player.traitLevels[id] || 1, Boolean(S.player.mastered[id])) : null;
        button.disabled = !trait;
        button.innerHTML = trait ? traitIcon(trait.id) : "";
        // No native title: the hover tip below shows the full description.
        button.setAttribute("aria-label", trait ? trait.name + (trait.mastered ? T(" · 달인", " · Mastered") : " · Lv. " + trait.level) + T(" 설명", " details") : T("빈 특성 슬롯 ", "Empty trait slot ") + (index + 1));
        button.setAttribute("aria-expanded", "false");
        if (trait) button.dataset.level = String(trait.level);
        else delete button.dataset.level;
        button.dataset.mastered = String(Boolean(trait?.mastered));
        button.dataset.synergy = String(synergies.some((synergy) => synergy.recipe.includes(id)));
        const synergy = synergies.find((entry) => entry.recipe.includes(id));
        if (synergy) button.style.setProperty("--synergy-color", synergy.color);
        else button.style.removeProperty("--synergy-color");
      });
    }
  }
  // Rule-critical counters the board does not draw: shown as chips under the XP bar.
  function statusChips() {
    const chips = [], turnWord = (n) => (n === 1 ? "turn" : "turns");
    if (S.phase === "enemy" && S.noMove) chips.push(["#ff5577", T("갈 수 있는 칸 없음", "No moves available")]);
    if (S.grace > 0) chips.push(["#53f0e4", T("준비 턴 <b>" + S.grace + "</b> · 잡히지 않음", "Safe for <b>" + S.grace + "</b> " + turnWord(S.grace))]);
    if (S.invincibleBeats > 0) chips.push([FIELD_ITEMS.aegis.color, T("무적 <b>" + S.invincibleBeats + "</b>턴", "Invincible <b>" + S.invincibleBeats + "</b> " + turnWord(S.invincibleBeats))]);
    if (S.rangeBoostMoves > 0) chips.push([FIELD_ITEMS.stride.color, T("사거리 +2 · <b>" + S.rangeBoostMoves + "</b>회", "Range +2 · <b>" + S.rangeBoostMoves + "</b> " + (S.rangeBoostMoves === 1 ? "move" : "moves"))]);
    if (S.extendedMoves > 0) chips.push([FIELD_ITEMS.necklace.color, T("처치 없이 턴 유지 <b>" + S.extendedMoves + "</b>회", "Extra moves <b>" + S.extendedMoves + "</b>")]);
    if (S.riskBeats > 0) chips.push(["#f45cf4", T("위험 계약 <b>" + S.riskBeats + "</b>턴", "Risky Contract <b>" + S.riskBeats + "</b> " + turnWord(S.riskBeats))]);
    return chips;
  }
  function renderStatusChips() {
    const chips = S.running ? statusChips() : [];
    const key = chips.map((chip) => chip.join()).join("|");
    if (S.statusChipKey === key) return;
    S.statusChipKey = key;
    ui.statusChips.innerHTML = chips.map(([color, text]) => '<li style="--chip:' + color + '">' + text + "</li>").join("");
  }
  function closeHeldTrait() {
    S.heldTraitIndex = null;
    ui.heldDetails.classList.add("hidden");
    ui.heldSlots.forEach((button) => button.setAttribute("aria-expanded", "false"));
  }
  // Matches the .hud [data-level] colours; the hover tip sits outside the HUD.
  const TRAIT_LEVEL_COLORS = { 1: "#b9c5dc", 2: "#6ee7b7", 3: "#d66efd", 4: "#ffd166", 5: "#ff9f43" };
  // Name and description of a held trait, shared by the tap panel and the hover tip.
  function heldTraitInfo(index) {
    const id = S.player?.traits[index];
    if (!id) return null;
    const trait = TraitSystem.atLevel(id, S.player.traitLevels[id] || 1, Boolean(S.player.mastered[id]));
    const synergies = TraitSystem.activeSynergies(S.player.traits).filter((synergy) => synergy.recipe.includes(id));
    const effectCopy = trait.desc.replaceAll(" / ", "\n").replaceAll(" · 재사용 ", "\n재사용 ").replace(/ · (?=\d+-turn cooldown)/g, "\n");
    return {
      trait,
      name: trait.name + (trait.mastered ? T(" · 달인", " · Mastered") : " · Lv. " + trait.level),
      copy: effectCopy + synergies.map((synergy) =>
        "\n\n" + T("시너지", "Synergy") + " · " + synergy.name + "\n" + synergy.recipe.map((part) => TraitSystem.atLevel(part).name).join(" + ") + "\n" + synergy.desc
      ).join("") + (!trait.mastered && trait.level >= (TraitSystem.MASTERIES[id]?.level || TraitSystem.MAX_LEVEL) && S.player.traitXp[id] > 0 ? T("\n\n낯선 힘이 응축되고 있습니다.", "\n\nA strange power is gathering.") : ""),
      color: trait.mastered ? "#ffe69b" : TRAIT_LEVEL_COLORS[trait.level] || TRAIT_LEVEL_COLORS[1],
    };
  }
  function toggleHeldTrait(index) {
    const info = heldTraitInfo(index);
    if (!info) return;
    const trait = info.trait;
    if (S.heldTraitIndex === index) { closeHeldTrait(); return; }
    S.heldTraitIndex = index;
    ui.heldName.textContent = info.name;
    ui.heldCopy.textContent = info.copy;
    ui.heldDetails.dataset.level = String(trait.level);
    ui.heldDetails.classList.remove("hidden");
    ui.heldSlots.forEach((button, i) => button.setAttribute("aria-expanded", String(i === index)));
  }
  function gainXp(amount) {
    let multiplier = S.player.piece === "king" ? 1.5 : 1;
    S.player.xp = Math.round((S.player.xp + amount * multiplier) * 2) / 2;
  }
  function clearHeldTraitFx(button) {
    button.traitAnimation?.cancel();
    (button.traitParticles || []).forEach(({node, animation}) => {
      animation.cancel();
      node.remove();
    });
    button.traitParticles = [];
  }
  function hiddenTraitFx(kind, x, y, color = "#ffd166") {
    if (S.effects.length < 80) S.effects.push({type: "hiddenGrowth", kind, x, y, color, life: 0.6, max: 0.6});
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const count = kind === "mastery" ? 20 : 10;
    for (let i = 0; i < count && S.particles.length < 280; i++) {
      const angle = i * Math.PI * 2 / count;
      const speed = 1.6 + (i % 3) * 0.5;
      S.particles.push({x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        color, life: 0.35 + (i % 3) * 0.06, size: 2 + i % 3, metal: true,
        drag: 0.92, angle, spin: i % 2 ? 7 : -7});
    }
  }
  function advanceGrowthNotice(dt = 0) {
    if (S.growthNoticeActive) {
      S.growthNoticeActive.life -= dt;
      if (S.growthNoticeActive.life > 0) return;
      S.growthNoticeActive = null;
    }
    const next = S.growthNotices.shift();
    if (!next) { ui.growthNotice.classList.add("hidden"); return; }
    S.growthNoticeActive = {...next, life: 2.8};
    ui.growthKind.textContent = next.kind === "mastery" ? T("달인 진화", "Mastery") : T("숨겨진 시너지", "Hidden synergy");
    // Co-op sends the queue to the partner, so it holds ids and each player reads the text in their own language.
    const shown = next.kind === "mastery" ? TraitSystem.MASTERIES[next.id] : TraitSystem.SYNERGIES.find((synergy) => synergy.id === next.id);
    ui.growthName.textContent = shown?.name || "";
    ui.growthCopy.textContent = next.kind === "mastery" ? T("숙련이 완성되어 특성이 진화했습니다.", "This trait has reached its mastered form.") : shown?.desc || "";
    ui.growthNotice.dataset.kind = next.kind;
    ui.growthNotice.style.setProperty("--growth-color", next.color);
    ui.growthNotice.classList.remove("hidden");
  }
  function updateHiddenGrowth(credits = {}) {
    const masteries = TraitSystem.creditMastery(S.player, credits);
    const synergies = TraitSystem.activeSynergies(S.player.traits).filter((synergy) => !S.discoveredSynergies.includes(synergy.id));
    synergies.forEach((synergy) => {
      S.discoveredSynergies.push(synergy.id);
      S.growthNotices.push({kind: "synergy", id: synergy.id, color: synergy.color});
      hiddenTraitFx("synergy", S.player.x, S.player.y, synergy.color);
    });
    masteries.forEach((id) => {
      S.growthNotices.push({kind: "mastery", id, color: "#ffd166"});
      hiddenTraitFx("mastery", S.player.x, S.player.y);
    });
    if (masteries.length || synergies.length) {
      moves();
      hud();
      sfx("upgrade");
    }
    if (!S.growthNoticeActive) advanceGrowthNotice();
    return {masteries, synergies: synergies.map((synergy) => synergy.id)};
  }
  // Trait slots flash in the chain colour when their trait fires. CHAIN 1–2 keep the
  // small pulse; from CHAIN 3 the bounce, glow and sparks grow until CHAIN 10, CHAIN 5+
  // adds a shock ring, and CHAIN 8+ turns the sparks into every chain colour with a second ring.
  function flashHeldTraits(ids, chain = S.chain) {
    const color = COMBO_COLORS[(Math.max(1, chain) - 1) % COMBO_COLORS.length],
      heat = Math.max(0, Math.min(1, (chain - 2) / 8)),
      rings = chain >= 8 ? 2 : chain >= 5 ? 1 : 0,
      sparks = Math.min(18, 6 + 2 * Math.max(0, chain - 2)),
      duration = Math.round(320 + 280 * heat);
    ui.heldSlots.forEach((button, index) => {
      if (!ids.has(S.player.traits[index])) return;
      if (!button.animate) return;
      clearHeldTraitFx(button);
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches,
        lift = +(3 + 5 * heat).toFixed(1), grow = +(1.08 + 0.17 * heat).toFixed(2),
        ring = +(2 + 6 * heat).toFixed(1), glow = +(3 + 9 * heat).toFixed(1);
      button.traitAnimation = button.animate([
        { color, borderColor: color, boxShadow: "0 0 0 0 " + color + "88", filter: "drop-shadow(0 0 2px " + color + ")", transform: "translateY(0) scale(1)" },
        { color, borderColor: color, boxShadow: "0 0 0 " + ring + "px " + color + "44", filter: "drop-shadow(0 0 " + glow + "px " + color + ")" + (heat > 0.6 ? " brightness(1.4)" : ""), transform: reduced ? "none" : "translateY(-" + lift + "px) scale(" + grow + ")" + (heat > 0.3 ? " rotate(" + (index % 2 ? -1 : 1) * Math.round(6 * heat) + "deg)" : ""), offset: 0.3 },
        { color: "var(--trait-color)", borderColor: "var(--trait-color)", boxShadow: "0 0 0 " + +(4 + 8 * heat).toFixed(1) + "px " + color + "00", filter: "none", transform: "translateY(0) scale(1)" },
      ], { duration, easing: "ease-out" });
      if (reduced) return;
      const track = (node, animation) => {
        button.appendChild(node);
        button.traitParticles.push({node, animation});
        animation.onfinish = () => {
          node.remove();
          button.traitParticles = button.traitParticles.filter((particle) => particle.node !== node);
        };
      };
      for (let i = 0; i < sparks; i++) {
        const angle = i * 2 * Math.PI / sparks + Math.PI / 6;
        const dx = Math.cos(angle), dy = Math.sin(angle), reach = 10 + 16 * heat, spin = i * 360 / sparks;
        const node = document.createElement("span");
        node.className = "trait-slot-spark";
        node.setAttribute("aria-hidden", "true");
        node.style.background = chain >= 8 ? COMBO_COLORS[i % COMBO_COLORS.length] : color;
        node.style.left = (50 + dx * 44) + "%";
        node.style.top = (50 + dy * 44) + "%";
        if (heat > 0) { node.style.width = (2 + heat).toFixed(1) + "px"; node.style.height = (4 + 3 * heat).toFixed(1) + "px"; }
        track(node, node.animate([
          {opacity: 0.9, transform: "translate(-50%, -50%) rotate(" + spin + "deg) scale(" + (1 + 0.5 * heat).toFixed(2) + ")"},
          {opacity: 0, transform: "translate(calc(-50% + " + (dx * reach).toFixed(1) + "px), calc(-50% + " + (dy * reach).toFixed(1) + "px)) rotate(" + (spin + 25 + 90 * heat) + "deg) scale(0.3)"},
        ], {duration: Math.round(300 + 200 * heat) + i * 12, easing: "ease-out"}));
      }
      for (let r = 0; r < rings; r++) {
        const node = document.createElement("span");
        node.className = "trait-slot-ring";
        node.setAttribute("aria-hidden", "true");
        node.style.borderColor = r ? COMBO_COLORS[(chain + 2) % COMBO_COLORS.length] : color;
        track(node, node.animate([
          {opacity: 0.95, transform: "scale(1)"},
          {opacity: 0, transform: "scale(" + (1.7 + 0.5 * heat + 0.4 * r).toFixed(2) + ")"},
        ], {duration: 420 + 160 * r, delay: 90 * r, easing: "ease-out"}));
      }
    });
  }
  function chainMultiplier(chain) {
    return 1 + Math.min(9, Math.max(0, chain - 1)) * 0.25;
  }
  function showCombo(chain, fromChain = chain - 1) {
    clearTimeout(S.comboStepTimer);
    clearTimeout(S.comboHideTimer);
    let first = Math.max(1, Math.min(chain, fromChain + 1));
    function showStep(value) {
      let color = COMBO_COLORS[(value - 1) % COMBO_COLORS.length];
      S.displayChain = value;
      ui.combo.textContent = "CHAIN × " + value;
      ui.combo.style.color = color;
      ui.combo.style.textShadow = "0 3px 0 #08091a, 0 0 22px " + color + "99";
      ui.combo.classList.remove("show");
      void ui.combo.offsetWidth;
      ui.combo.classList.add("show");
      if (value < chain) {
        S.comboStepTimer = setTimeout(() => showStep(value + 1), 92);
      } else {
        S.comboHideTimer = setTimeout(() => ui.combo.classList.remove("show"), 980);
      }
    }
    showStep(first);
  }
  function dirs(piece, traits = S.player.traits) {
    let p = S.player,
      king = [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ],
      base;
    let augmentation = TraitSystem.movement(traits, p.traitLevels, p.mastered),
      fieldStride = S.rangeBoostMoves > 0,
      terrainType = terrainAt(p.x, p.y)?.type,
      terrainStride = terrainType === "amplifier",
      terrainDrag = terrainType === "inhibitor",
      relayStride = (S.relayMoves > 0 ? S.relayBoost || 1 : 0) + (coopSession?.rallyStride() || 0),
      extraRange = (fieldStride ? 2 : 0) + relayStride + (terrainStride ? 1 : 0) - (terrainDrag ? 1 : 0);
    if (piece === "pawn" || piece === "king")
      base = king.flatMap(([x, y]) =>
        Array.from({ length: Math.max(1, 1 + augmentation.stride + extraRange) }, (_, i) => [x * (i + 1), y * (i + 1)]),
      );
    else if (piece === "knight") {
      base = [
        [1, 2],
        [2, 1],
        [2, -1],
        [1, -2],
        [-1, -2],
        [-2, -1],
        [-2, 1],
        [-1, 2],
      ];
      let knightRange = Math.max(0, augmentation.stride + (fieldStride ? 2 : 0) + relayStride + (terrainStride ? 1 : 0) - (terrainDrag ? 1 : 0));
      for (let n = 3; n <= 2 + knightRange; n++)
        base.push(
          [1, n], [n, 1], [n, -1], [1, -n],
          [-1, -n], [-n, -1], [-n, 1], [-1, n],
        );
    }
    else {
      let b =
        piece === "bishop"
          ? [
              [1, 1],
              [1, -1],
              [-1, 1],
              [-1, -1],
            ]
          : piece === "queen"
            ? king
            : [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
              ],
        range = Math.max(1, 3 + augmentation.stride + extraRange);
      base = b.flatMap(([x, y]) =>
        Array.from({ length: range }, (_, i) => [x * (i + 1), y * (i + 1)]),
      );
      if (piece === "bishop") base.push([0, -1]);
    }
    if (!augmentation.royal) return base;
    // Royal Step extends each straight line past the piece's own reach, so a
    // king, rook or queen gains range from level 1 just like a knight does.
    let royal = [[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([x, y]) => {
      let reach = 0;
      while (base.some(([a, b]) => a === x * (reach + 1) && b === y * (reach + 1))) reach++;
      return Array.from({length: augmentation.royal}, (_, i) => [x * (reach + i + 1), y * (reach + i + 1)]);
    });
    return [...base, ...royal].filter(([x, y], i, all) => all.findIndex(([a, b]) => a === x && b === y) === i);
  }
  // Edge arrows slide the view without moving the piece. It belongs to this screen, not to the run,
  // so a partner's suggestion or a snapshot leaves it alone. It ends once the watched piece moves.
  let peek = { x: 0, y: 0 }, peekedFrom = "", peekSettles = 0;
  // The moves drawn on this screen: the partner's while they plan, otherwise your own.
  const shownMoves = () => (coopSession?.hintMoves?.length ? coopSession.hintMoves : S.moves);
  function moves() {
    let p = S.player;
    S.moves = dirs(p.piece)
      .map(([x, y]) => ({ x: p.x + x, y: p.y + y }))
      .filter((m) => !isWall(m.x, m.y) && pathClear(p, m, p.piece))
      .filter((m) => {
        let exit = wormholeExit(m.x, m.y);
        return !S.enemies.some(
          (e) =>
            e.boss &&
            e.bossPhase !== "vulnerable" &&
            ((e.x === m.x && e.y === m.y) || (exit && e.x === exit.x && e.y === exit.y)),
        );
      });
    S.moveReach = {
      x: Math.max(1, ...S.moves.map((m) => Math.abs(m.x - p.x))),
      y: Math.max(1, ...S.moves.map((m) => Math.abs(m.y - p.y))),
    };
    if (coopSession) S.moves = S.moves.filter(m => {
      const exit = wormholeExit(m.x, m.y) || m;
      return !coopSession.roster.some(p => p !== S.player && p.alive && ((p.x===m.x&&p.y===m.y)||(p.x===exit.x&&p.y===exit.y)));
    });
    const castle = coopSession?.castleTarget();
    if (castle) S.moves.push({ x: castle.x, y: castle.y, castle: true });
    for (const cell of coopSession?.joinTargets() || [])
      if (!S.moves.some((m) => m.x === cell.x && m.y === cell.y)) S.moves.push({ ...cell, join: true });
  }
  function terrainAt(x, y) {
    return S.terrain.find((t) => t.x === x && t.y === y);
  }
  function isWall(x, y) {
    return terrainAt(x, y)?.type === "wall" || Boolean(boss()?.scars?.some((cell) => cell.x === x && cell.y === y));
  }
  function pathClear(from, to, piece) {
    if (piece === "knight") return true;
    let dx = to.x - from.x,
      dy = to.y - from.y,
      steps = Math.max(Math.abs(dx), Math.abs(dy)),
      sx = Math.sign(dx),
      sy = Math.sign(dy);
    for (let i = 1; i <= steps; i++) if (isWall(from.x + sx * i, from.y + sy * i)) return false;
    return true;
  }
  function wormholeExit(x, y) {
    let gate = terrainAt(x, y);
    if (gate?.type !== "wormhole") return null;
    return S.terrain.find((t) => t.type === "wormhole" && t.pair === gate.pair && t !== gate) || null;
  }
  function burst(x, y, color = "#53f0e4", n = 12) {
    for (let i = 0; i < n; i++) {
      let a = Math.random() * Math.PI * 2,
        v = 0.18 + Math.random() * 0.7;
      S.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.35 + Math.random() * 0.45,
        color,
        size: 4 + Math.random() * 3,
      });
    }
  }
  function traitFx(type, x, y, extra = {}) {
    S.effects.push({ type, x, y, life: extra.life || 0.42, max: extra.life || 0.42, ...extra });
    if (["shockwave", "magnet", "echo", "spark", "fork", "cross"].includes(type))
      sfx(type === "fork" || type === "cross" ? "echo" : type);
  }
  function captureBurst(x, y, combo) {
    let color = COMBO_COLORS[(combo - 1) % COMBO_COLORS.length];
    for (let i = 0; i < 26; i++) {
      let a = Math.random() * Math.PI * 2,
        v = 2.6 + Math.random() * 5.7;
      S.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.3 + Math.random() * 0.32,
        color,
        size: 3 + Math.random() * 7,
        drag: 0.95,
        metal: true,
        spin: (Math.random() - 0.5) * 20,
        angle: Math.random() * 6.28,
      });
    }
  }
  function hitBurst(x, y, combo) {
    let color = COMBO_COLORS[(combo - 1) % COMBO_COLORS.length];
    for (let i = 0; i < 12; i++) {
      let a = Math.random() * Math.PI * 2,
        v = 1.2 + Math.random() * 2.5;
      S.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.2 + Math.random() * 0.18,
        color,
        size: 2 + Math.random() * 4,
        drag: 0.9,
        metal: true,
        spin: (Math.random() - 0.5) * 15,
        angle: Math.random() * 6.28,
      });
    }
  }
  function damageEnemies(targets, combo, hitSet, damage = 1, source = "direct") {
    let victims = [...new Set(targets)].filter(
      (e) => S.enemies.includes(e) && !hitSet?.has(e) && (!e.boss || e.bossPhase === "vulnerable") &&
        (source !== "trait" || !EnemyTraits.isProtected(e, S.enemies)),
    );
    if (!victims.length) return { hits: 0, kills: 0, points: 0, dead: [] };
    victims.forEach((e) => hitSet?.add(e));
    let dead = [];
    victims.forEach((e) => {
      e.hp = (e.hp || 1) - (e.boss ? (combo > BOSS_CHAIN ? 2 : 1) : Math.max(1, Math.min(3, Math.floor(damage) || 1)));
      if (e.hp <= 0) {
        dead.push(e);
        captureBurst(e.x, e.y, combo);
      } else {
        if (e.boss) e.bossPhase = "recover";
        hitBurst(e.x, e.y, combo);
      }
    });
    S.enemies = S.enemies.filter((e) => !dead.includes(e));
    dead.forEach((enemy) => {
      if (EnemyTraits.has(enemy, "ember")) {
        if (!S.emberHazards.some((hazard) => hazard.x === enemy.x && hazard.y === enemy.y))
          S.emberHazards.push({x: enemy.x, y: enemy.y, detonateWave: S.wave + 1});
      }
      if (EnemyTraits.has(enemy, "split")) {
        const children = EnemyTraits.splitChildren(enemy, S.enemies, (x, y) =>
          (S.player.x === x && S.player.y === y) || Boolean(terrainAt(x, y)) || S.items.some((item) => item.x === x && item.y === y));
        S.enemies.push(...children.map((child) => ({...child})));
        if (children.length) burst(enemy.x, enemy.y, "#c084fc", 12);
      }
    });
    let sealedBoss = boss(),
      minionKills = dead.filter((e) => !e.boss).length;
    if (sealedBoss?.gimmick === "blood" && sealedBoss.bossPhase === "sealed" && minionKills) {
      sealedBoss.seals = Math.max(0, sealedBoss.seals - minionKills);
      burst(sealedBoss.x, sealedBoss.y, sealedBoss.seals ? "#ff5577" : "#53f0e4", sealedBoss.seals ? 12 : 34);
      if (!sealedBoss.seals) {
        sealedBoss.bossPhase = "vulnerable";
        sealedBoss.bossAxis = null;
      }
    }
    if (dead.length) {
      gainXp(dead.reduce((sum, e) => sum + (e.boss ? e.bossXp : e.risk ? 2 : 1), 0));
      S.kills += dead.length;
    }
    return {
      hits: victims.length,
      kills: dead.length,
      dead,
      points: dead.reduce((sum, e) => sum + (e.boss ? e.bossScore : 100 * (e.maxHp || 1) * (e.risk ? 1.5 : 1)), 0),
    };
  }
  function rollFieldItem() {
    let roll = Math.random() * 100;
    return roll < 40 ? "chest" : roll < 65 ? "necklace" : roll < 85 ? "stride" : roll < 95 ? "aegis" : "judgement";
  }
  function spawnFieldItem() {
    if (S.items.length || S.itemCooldown) return;
    let p = S.player,
      r = 5 + Math.min(S.wave, 6),
      side = Math.floor(Math.random() * 4),
      x = p.x,
      y = p.y;
    if (side === 0) { x += Math.floor(Math.random() * (r * 2 + 1)) - r; y -= r; }
    if (side === 1) { x += r; y += Math.floor(Math.random() * (r * 2 + 1)) - r; }
    if (side === 2) { x += Math.floor(Math.random() * (r * 2 + 1)) - r; y += r; }
    if (side === 3) { x -= r; y += Math.floor(Math.random() * (r * 2 + 1)) - r; }
    if (isWall(x, y) || S.items.some((item) => item.x === x && item.y === y) || S.enemies.some((e) => e.x === x && e.y === y) || (x === p.x && y === p.y)) return;
    let type = rollFieldItem();
    S.items.push({ type, x, y, life: 14 });
    S.itemCooldown = 2;
    burst(x, y, FIELD_ITEMS[type].color, 14);
  }
  function terrainSpot(minDistance = 4) {
    let p = S.player;
    for (let i = 0; i < 36; i++) {
      let radius = minDistance + Math.floor(Math.random() * 5),
        x = p.x + Math.floor(Math.random() * (radius * 2 + 1)) - radius,
        y = p.y + Math.floor(Math.random() * (radius * 2 + 1)) - radius;
      if (
        Math.max(Math.abs(x - p.x), Math.abs(y - p.y)) >= minDistance &&
        !terrainAt(x, y) &&
        !S.items.some((item) => item.x === x && item.y === y) &&
        !S.enemies.some((e) => e.x === x && e.y === y)
      )
        return { x, y };
    }
    return null;
  }
  function randomTerrainShape(type) {
    let size = type === "wall" ? 3 + Math.floor(Math.random() * 4) : 3 + Math.floor(Math.random() * 3),
      cells = [{ x: 0, y: 0 }],
      dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (cells.length < size) {
      let base = cells[Math.floor(Math.random() * cells.length)],
        [dx, dy] = dirs[Math.floor(Math.random() * dirs.length)],
        next = { x: base.x + dx, y: base.y + dy };
      if (!cells.some((cell) => cell.x === next.x && cell.y === next.y)) cells.push(next);
    }
    let minX = Math.min(...cells.map((cell) => cell.x)),
      minY = Math.min(...cells.map((cell) => cell.y));
    return cells.map((cell) => ({ x: cell.x - minX, y: cell.y - minY }));
  }
  const TERRAIN_NOTICES = {
    wall: T("새 지형: 벽 — 랜덤 장벽을 통과할 수 없고, 장거리 이동도 막습니다.", "New terrain: Wall — you can’t move through it or past it."),
    amplifier: T("새 지형: 증폭 지대 — 랜덤 구역에서 출발하면 사거리가 +1입니다.", "New terrain: Amplifier — range +1 when you move from it."),
    inhibitor: T("새 지형: 감쇠 지대 — 랜덤 구역에서 출발하면 사거리가 −1입니다.", "New terrain: Inhibitor — range −1 when you move from it."),
    wormhole: T("새 지형: 웜홀 — 같은 색의 출구로 이동합니다.", "New terrain: Wormhole — it takes you to the exit of the same color."),
  };
  function addTerrain(type) {
    if (type === "wormhole") {
      let a = terrainSpot(5),
        b = terrainSpot(5);
      if (!a || !b || (a.x === b.x && a.y === b.y)) return false;
      let pair = ++S.wormholeId;
      S.terrain.push({ ...a, type, pair }, { ...b, type, pair });
      burst(a.x, a.y, "#b971ff", 20);
      burst(b.x, b.y, "#b971ff", 20);
      S.terrainNotice = type;
      return true;
    }
    let pattern = randomTerrainShape(type),
      cells = null;
    for (let i = 0; i < 28; i++) {
      let spot = terrainSpot(5);
      if (!spot) break;
      let candidate = pattern.map(({ x, y }) => ({ x: spot.x + x, y: spot.y + y }));
      if (
        candidate.every(
          (cell) =>
            Math.max(Math.abs(cell.x - S.player.x), Math.abs(cell.y - S.player.y)) >= 3 &&
            !terrainAt(cell.x, cell.y) &&
            !S.items.some((item) => item.x === cell.x && item.y === cell.y) &&
            !S.enemies.some((e) => e.x === cell.x && e.y === cell.y),
        )
      ) {
        cells = candidate;
        break;
      }
    }
    if (!cells) return false;
    S.terrain.push(...cells.map((cell) => ({ ...cell, type })));
    let amplifier = type === "amplifier",
      inhibitor = type === "inhibitor";
    cells.forEach((cell) => burst(cell.x, cell.y, amplifier ? "#5a8dff" : inhibitor ? "#ff5577" : "#6d718d", 10));
    S.terrainNotice = type;
    return true;
  }
  function spawnTerrainByWave() {
    let count = (type) => S.terrain.filter((t) => t.type === type).length;
    if (S.wave >= 12 && S.wave % 12 === 0 && count("wall") < 9) addTerrain("wall");
    if (S.wave >= 24 && (S.wave - 24) % 18 === 0 && count("amplifier") < 8) addTerrain("amplifier");
    if (S.wave >= 42 && (S.wave - 42) % 24 === 0 && count("inhibitor") < 8) addTerrain("inhibitor");
    if (S.wave >= 60 && (S.wave - 60) % 30 === 0 && count("wormhole") < 6) addTerrain("wormhole");
  }
  function collectItemsAt(x, y, combo, hitSet) {
    let picked = S.items.filter((item) => item.x === x && item.y === y),
      result = { hits: 0, kills: 0, points: 0, names: [] };
    if (!picked.length) return result;
    S.items = S.items.filter((item) => !picked.includes(item));
    picked.forEach((item) => {
      let data = FIELD_ITEMS[item.type];
      result.names.push(data.name);
      burst(x, y, data.color, 24);
      if (item.type === "aegis") S.invincibleBeats = Math.max(S.invincibleBeats, 2);
      if (item.type === "stride") S.rangeBoostMoves = Math.max(S.rangeBoostMoves, 3);
      if (item.type === "necklace") S.extendedMoves = Math.max(S.extendedMoves, 2);
      if (item.type === "chest") {
        let gold = S.wave * 100;
        S.score += gold;
        result.names[result.names.length - 1] += " +" + gold.toLocaleString() + T("점", " pts");
      }
      if (item.type === "judgement") {
        let hit = damageEnemies([...S.enemies], combo, hitSet);
        result.hits += hit.hits;
        result.kills += hit.kills;
        result.points += hit.points;
      }
    });
    return result;
  }
  function deathBurst(x, y) {
    for (let i = 0; i < 34; i++) {
      let a = Math.random() * Math.PI * 2,
        v = 0.6 + Math.random() * 2.3;
      S.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.72 + Math.random() * 0.55,
        color: i % 3 ? "#ff315d" : "#fff1f5",
        size: 7 + Math.random() * 13,
        shard: true,
        spin: (Math.random() - 0.5) * 18,
        angle: Math.random() * 6.28,
      });
    }
  }
  function spawn() {
    let p = S.player,
      r = 7 + Math.min(S.wave, 8),
      side = Math.floor(Math.random() * 4),
      x = p.x,
      y = p.y,
      face = { x: 0, y: 1 };
    if (side === 0) {
      x += Math.floor(Math.random() * (r * 2 + 1)) - r;
      y -= r;
      face = { x: 0, y: 1 };
    }
    if (side === 1) {
      x += r;
      y += Math.floor(Math.random() * (r * 2 + 1)) - r;
      face = { x: -1, y: 0 };
    }
    if (side === 2) {
      x += Math.floor(Math.random() * (r * 2 + 1)) - r;
      y += r;
      face = { x: 0, y: -1 };
    }
    if (side === 3) {
      x -= r;
      y += Math.floor(Math.random() * (r * 2 + 1)) - r;
      face = { x: 1, y: 0 };
    }
    let ts =
      p.rank === 0
        ? ["pawn"]
        : p.rank === 1
          ? ["pawn", "pawn", "pawn", "knight"]
          : p.rank === 2
            ? ["pawn", "pawn", "knight", "knight", "bishop", "rook"]
            : p.rank === 3
              ? ["pawn", "knight", "rook", "bishop", "bishop", "king"]
              : ["pawn", "knight", "rook", "bishop", "king", "queen"];
    // Durability tiers use the same seven-color rainbow as the chain.
    // Heavier tiers arrive gradually, then become more common over time.
    let highestTier =
        S.wave < 14 ? 1 : Math.min(7, 2 + Math.floor((S.wave - 14) / 16)),
      heavyChance = S.wave < 14 ? 0 : Math.min(0.7, 0.22 + (S.wave - 14) * 0.008),
      maxHp =
        Math.random() < heavyChance
          ? 2 + Math.floor(Math.pow(Math.random(), 1.65) * (highestTier - 1))
          : 1,
      risk = S.riskBeats > 0;
    if (terrainAt(x, y) || S.enemies.some((enemy) => enemy.x === x && enemy.y === y) || coopSession?.roster.some(p=>p.alive&&p.x===x&&p.y===y)) return;
    const enemyTraits = S.wave <= 3 ? [] : EnemyTraits.rollTraits(S.elapsedPlaySeconds, risk, Math.random);
    S.enemies.push({
      x,
      y,
      type: ts[Math.floor(Math.random() * ts.length)],
      face,
      hp: maxHp,
      maxHp,
      risk,
      enemyTraits,
      trait: enemyTraits[0] || null,
      splitsLeft: enemyTraits.includes("split") ? 2 : 0,
    });
  }
  function boss() {
    return S.enemies.find((e) => e.boss);
  }
  function axisThreat(e, axis, target = S.player) {
    if (axis === "row") return target.y === e.y;
    if (axis === "column") return target.x === e.x;
    if (axis === "diagDown") return target.x - e.x === target.y - e.y;
    return target.x - e.x === -(target.y - e.y);
  }
  // Which way a dash goes is fixed when it is announced, so it does not swing round while the player moves.
  function bossDashStep(e) {
    let [x, y] = AXIS_STEP[e.bossAxis];
    if (e.dash?.axis !== e.bossAxis) {
      let along = ((S.player.x - e.x) * x + (S.player.y - e.y) * y) / (Math.abs(x) + Math.abs(y));
      // Just past the player: any further and a king could not catch up while the boss is open.
      e.dash = { axis: e.bossAxis, sign: Math.sign(along) || 1, length: Math.max(2, Math.min(BOSS_DASH, Math.ceil(Math.abs(along)) + 1)) };
    }
    return [x * e.dash.sign, y * e.dash.sign];
  }
  function playerSlot() {
    return coopSession ? coopSession.roster.indexOf(S.player) : 0;
  }
  function playerOn(x, y) {
    return coopSession ? coopSession.roster.some((p) => p.alive && p.x === x && p.y === y) : S.player.x === x && S.player.y === y;
  }
  // The cells a dash covers. A charge stops at the first wall or enemy; a void dash goes through both.
  function bossDash(e) {
    let [dx, dy] = bossDashStep(e), cells = [], crash = null;
    for (let i = 1; i <= e.dash.length && !crash; i++) {
      let x = e.x + dx * i, y = e.y + dy * i;
      if (e.gimmick === "charge") {
        let victim = S.enemies.find((other) => other !== e && other.x === x && other.y === y);
        if (isWall(x, y)) { crash = { x, y }; break; }
        if (victim) crash = { x, y, victim };
      }
      cells.push({ x, y });
    }
    return { cells, crash };
  }
  function bossLineThreat(e, target = S.player) {
    let main = e.gimmick === "charge" ? e.bossAxis && bossDash(e).cells.some((cell) => cell.x === target.x && cell.y === target.y) : e.bossAxis && axisThreat(e, e.bossAxis, target);
    return Boolean(main || (e.rageAxis && axisThreat(e, e.rageAxis, target)));
  }
  // Would the boss catch someone standing there on its next turn?
  function bossHits(e, target = S.player) {
    if (e.bossPhase === "sanctuary") return Boolean(e.safeCells?.length) && !e.safeCells.some((cell) => cell.x === target.x && cell.y === target.y);
    return ["telegraph", "sealed"].includes(e.bossPhase) && bossLineThreat(e, target);
  }
  function chooseSafeCells(e) {
    // A wormhole takes the player elsewhere, so it can never be a SAFE cell.
    let open = S.moves.filter((m) => !wormholeExit(m.x, m.y)),
      visible = open.filter((m) => {
        let q = pos(m.x, m.y);
        return q.x > 40 && q.x < W - 40 && q.y > 40 && q.y < H - 40;
      }),
      emptyVisible = visible.filter((m) => !S.enemies.some((enemy) => enemy.x === m.x && enemy.y === m.y)),
      candidates = emptyVisible.length ? emptyVisible : visible.length ? visible : open.length ? open : S.moves,
      // Half of the cells at first, fewer with every judgement.
      share = 1 + Math.min(4, e.trials || 1) + (e.enraged ? 1 : 0),
      cells = [...candidates].sort(() => Math.random() - 0.5),
      calm = cells.findIndex((cell) => !projectedEnemyCapture(cell));
    // At least one SAFE cell is out of the other enemies' reach, if there is such a cell at all.
    if (calm > 0) cells.unshift(...cells.splice(calm, 1));
    e.safeCells = cells.slice(0, Math.max(2, Math.ceil(candidates.length / share)));
    // The boss appears where it can be struck from the gold SAFE cell.
    let anchor = e.safeCells[0];
    if (!anchor) return;
    let spots = dirs(S.player.piece)
      .map(([x, y]) => ({ x: anchor.x + x, y: anchor.y + y }))
      .filter((cell) => !terrainAt(cell.x, cell.y) && !isWall(cell.x, cell.y) && pathClear(anchor, cell, S.player.piece) && !playerOn(cell.x, cell.y) && !S.enemies.some((enemy) => enemy !== e && enemy.x === cell.x && enemy.y === cell.y))
      .sort((a, b) => dist(a, anchor) - dist(b, anchor));
    // No gold cell when there is nowhere to land. In co-op each player gets their own.
    let slot = playerSlot();
    e.anchors = [...(e.anchors || []).filter((gold) => gold.slot !== slot), ...(spots[0] ? [{ slot, x: anchor.x, y: anchor.y, land: spots[0] }] : [])];
  }
  // The first four come in a new order every run, so the first boss is not always the same. CROWN QUEEN is always last.
  function rollBossOrder() {
    let order = ["rook", "bloodQueen", "bishop", "checkmateBishop"];
    for (let i = order.length - 1; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return [...order, "queen"];
  }
  function nextBossKind() {
    return S.bossOrder[Math.max(0, Math.floor(S.wave / BOSS_EVERY) - 1) % S.bossOrder.length];
  }
  // Prefers a cell from which its next line runs through the player.
  function bossRelocate(e, axis) {
    let directions = e.type === "rook"
        ? [[1, 0], [-1, 0], [0, 1], [0, -1]]
        : e.type === "bishop"
          ? [[1, 1], [1, -1], [-1, 1], [-1, -1]]
          : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]],
      occupied = new Set(S.enemies.filter((other) => other !== e).map((other) => K(other.x, other.y))),
      choices = [];
    directions.forEach(([dx, dy]) => {
      for (let step = 1; step <= 2; step++) {
        let q = { x: e.x + dx * step, y: e.y + dy * step };
        if (isWall(q.x, q.y) || occupied.has(K(q.x, q.y))) break;
        if (dist(q, S.player) >= 3 && !coopSession?.roster.some(p=>p.alive&&p.x===q.x&&p.y===q.y)) choices.push(q);
      }
    });
    if (!choices.length) return false;
    let aimed = (cell) => Number(Boolean(axis) && axisThreat(cell, axis));
    choices.sort((a, b) => aimed(b) - aimed(a) || dist(a, S.player) - dist(b, S.player) || Math.random() - 0.5);
    let from = { x: e.x, y: e.y },
      to = choices[0];
    e.x = to.x;
    e.y = to.y;
    S.enemyTrail.push({ x1: from.x, y1: from.y, x2: to.x, y2: to.y, boss: true });
    burst(to.x, to.y, e.enraged ? "#ff9f43" : "#ff5577", 18);
    return true;
  }
  function spawnBoss(kind = nextBossKind()) {
    let old = boss();
    if (old && !(S.wave - old.bornWave >= BOSS_EVERY)) return;
    let data = BOSS_TYPES[kind];
    if (!data) return;
    let p = S.player,
      spots = [[0, -4], [4, 0], [0, 4], [-4, 0]]
        .sort(() => Math.random() - 0.5)
        .map(([x, y]) => ({ x: p.x + x, y: p.y + y })),
      q = spots.find((spot) => !terrainAt(spot.x, spot.y) && !S.enemies.some((e) => e.x === spot.x && e.y === spot.y) && (!coopSession || !coopSession.players().some((ally) => ally.alive && ally.x === spot.x && ally.y === spot.y)));
    if (!q) return;
    if (old) {
      S.enemies = S.enemies.filter((e) => e !== old);
      burst(old.x, old.y, "#ff5577", 24);
    }
    // Every round of five makes them tougher.
    let hp = data.hp + Math.min(3, Math.max(0, Math.floor((S.wave / BOSS_EVERY - 1) / S.bossOrder.length)));
    let fresh = {
      x: q.x,
      y: q.y,
      bornWave: S.wave,
      replaced: old?.bossName || "",
      type: data.piece || kind,
      bossType: kind,
      hp,
      maxHp: hp,
      boss: true,
      bossName: data.name,
      bossXp: data.xp,
      bossScore: data.score,
      bossPhase: "recover",
      bossAxis: null,
      rageAxis: null,
      gimmick: data.gimmick,
      seals: 0,
      safeCells: [],
      scars: [],
      enraged: false,
    };
    S.enemies.push(fresh);
    beginBossPattern(fresh, true);
    burst(q.x, q.y, "#ff5577", 42);
  }
  function bossRage(e) {
    e.enraged = e.hp * 2 <= e.maxHp || S.wave - e.bornWave >= BOSS_RAGE_TURNS;
  }
  // Announces the next attack. The line never runs the same way twice in a row.
  function beginBossPattern(e, first = false) {
    let kind = BOSS_TYPES[e.bossType || e.type].gimmick, last = e.lastAxis;
    delete e.openTurns;
    if (!first) bossRage(e);
    if (kind === "crown") {
      e.step = (e.step ?? -1) + 1;
      e.gimmick = BOSS_PATTERNS[e.step % BOSS_PATTERNS.length];
    }
    e.bossAxis = e.rageAxis = e.dash = null;
    if (e.gimmick === "blood") {
      if (!first) bossRelocate(e);
      e.bossPhase = "sealed";
      e.seals = e.sealMax = kind === "crown" ? 2 : first ? 4 : 3;
      e.resealed = !first;
      return;
    }
    if (e.gimmick === "sanctuary") {
      if (!first) bossRelocate(e);
      e.bossPhase = "sanctuary";
      e.safeCells = [];
      e.anchors = [];
      e.trials = (e.trials || 0) + 1;
      return;
    }
    let axes = PATTERN_AXES[e.gimmick], fresh = axes.filter((axis) => axis !== last),
      aimed = fresh.filter((axis) => axisThreat(e, axis)), pool = aimed.length ? aimed : fresh,
      axis = pool[Math.floor(Math.random() * pool.length)];
    if (!first) bossRelocate(e, axis);
    e.bossPhase = "telegraph";
    e.bossAxis = e.lastAxis = axis;
    e.rageAxis = e.enraged ? axes.find((other) => other !== axis) : null;
    bossDashStep(e);
  }
  function landBoss(e, cell) {
    if (!cell || (cell.x === e.x && cell.y === e.y)) return;
    S.enemyTrail.push({ x1: e.x, y1: e.y, x2: cell.x, y2: cell.y, boss: true });
    e.x = cell.x;
    e.y = cell.y;
  }
  function resolveBossDash(e) {
    let { cells, crash } = bossDash(e),
      free = (cell) => !terrainAt(cell.x, cell.y) && !playerOn(cell.x, cell.y) && !S.enemies.some((other) => other !== e && other.x === cell.x && other.y === cell.y);
    if (crash?.victim) {
      S.enemies = S.enemies.filter((other) => other !== crash.victim);
      burst(crash.x, crash.y, "#ff9f43", 26);
    }
    let from = { x: e.x, y: e.y }, stop = cells.findLastIndex((cell) => free(cell) && !isWall(cell.x, cell.y));
    landBoss(e, cells[stop]);
    if (e.gimmick === "void" && stop >= 0) e.scars = [...(e.scars || []), ...[from, ...cells.slice(0, stop)].filter((cell) => free(cell) && !S.items.some((item) => item.x === cell.x && item.y === cell.y)).map((cell) => ({ ...cell, until: S.wave + BOSS_SCAR_TURNS }))];
    // Luring a charge into a wall or an enemy costs the boss one health, but never the last one.
    if (crash) {
      e.hp = Math.max(1, e.hp - 1);
      burst(e.x, e.y, "#ffd166", 40);
    }
  }
  // Closed cells open again only after the attack, so it ends exactly where it was announced.
  function advanceBoss(shielded = false) {
    let e = boss(),
      strike = e ? resolveBossTurn(e, shielded) : null;
    if (e?.scars?.length) e.scars = e.scars.filter((cell) => cell.until > S.wave);
    return strike;
  }
  // `shielded`: the hit is blocked or already dealt with, so the attack ends as if it had missed.
  function resolveBossTurn(e, shielded) {
    if (!shielded && bossHits(e)) return { boss: e, from: { x: e.x, y: e.y }, sanctuary: e.bossPhase === "sanctuary" };
    if (e.bossPhase === "sealed") {
      // The first seal is harmless. Later, or when left too long, a line comes every other turn.
      bossRage(e);
      e.bossAxis = e.bossAxis || !(e.resealed || e.enraged) ? null : ALL_AXES.find((axis) => axisThreat(e, axis)) || ALL_AXES[Math.floor(Math.random() * ALL_AXES.length)];
      return null;
    }
    if (e.bossPhase === "sanctuary" || e.bossPhase === "telegraph") {
      if (e.bossPhase === "telegraph") resolveBossDash(e);
      else {
        let players = coopSession ? coopSession.roster : [S.player],
          open = (e.anchors || []).filter(({ land }) => !terrainAt(land.x, land.y) && !isWall(land.x, land.y) && !playerOn(land.x, land.y) && !S.enemies.some((other) => other !== e && other.x === land.x && other.y === land.y)),
          taken = open.find((gold) => players[gold.slot]?.alive !== false && players[gold.slot]?.x === gold.x && players[gold.slot]?.y === gold.y);
        landBoss(e, (taken || open[0])?.land);
      }
      e.bossPhase = "vulnerable";
      burst(e.x, e.y, "#53f0e4", 34);
      return null;
    }
    // BLOOD QUEEN stays open after a hit until her seals come back; the others close.
    if (e.bossPhase === "vulnerable" || e.gimmick === "blood") {
      e.openTurns = (e.openTurns ?? (e.gimmick === "blood" ? BLOOD_OPEN_TURNS : BOSS_OPEN_TURNS)) - 1;
      if (e.openTurns > 0) {
        e.bossPhase = "vulnerable";
        return null;
      }
    }
    beginBossPattern(e);
    return null;
  }
  function toward(e, target = S.player) {
    let p = target,
      occupied = new Set(
        S.enemies.filter((o) => o !== e).map((o) => K(o.x, o.y)),
      ),
      opts = [],
      king = [
        [-1, -1],
        [0, -1],
        [1, -1],
        [-1, 0],
        [1, 0],
        [-1, 1],
        [0, 1],
        [1, 1],
      ],
      slide = (ds) => {
        for (let [dx, dy] of ds) {
          for (let n = 1; n <= 3; n++) {
            let q = { x: e.x + dx * n, y: e.y + dy * n };
            if (occupied.has(K(q.x, q.y)) || isWall(q.x, q.y)) break;
            opts.push(q);
          }
        }
      };
    if (e.type === "knight")
      opts = [
        [1, 2],
        [2, 1],
        [2, -1],
        [1, -2],
        [-1, -2],
        [-2, -1],
        [-2, 1],
        [-1, 2],
      ].map(([x, y]) => ({ x: e.x + x, y: e.y + y })).filter((q) => !isWall(q.x, q.y) && !occupied.has(K(q.x, q.y)));
    else if (e.type === "bishop")
      slide([
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]);
    else if (e.type === "rook")
      slide([
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]);
    else if (e.type === "queen") slide(king);
    else
      opts = king
        .map(([x, y]) => ({ x: e.x + x, y: e.y + y }))
        .filter((q) => !occupied.has(K(q.x, q.y)) && !isWall(q.x, q.y));
    return (
      opts.sort((a, b) => dist(a, p) - dist(b, p))[0] || { x: e.x, y: e.y }
    );
  }
  // A side-effect-free copy of toward(). Auto play uses this only when it
  // chooses a move, so it can evaluate the same sequential enemy movement
  // that enemyBeat() will execute without touching the live board.
  function projectedToward(e, target, enemies) {
    let occupied = new Set(enemies.filter((other) => other !== e).map((other) => K(other.x, other.y))),
      options = [],
      king = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]],
      slide = (directions) => {
        for (let [dx, dy] of directions) {
          for (let step = 1; step <= 3; step++) {
            let cell = { x: e.x + dx * step, y: e.y + dy * step };
            if (occupied.has(K(cell.x, cell.y)) || isWall(cell.x, cell.y)) break;
            options.push(cell);
          }
        }
      };
    if (e.type === "knight")
      options = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]
        .map(([x, y]) => ({ x: e.x + x, y: e.y + y }))
        .filter((cell) => !isWall(cell.x, cell.y) && !occupied.has(K(cell.x, cell.y)));
    else if (e.type === "bishop") slide([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
    else if (e.type === "rook") slide([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    else if (e.type === "queen") slide(king);
    else
      options = king
        .map(([x, y]) => ({ x: e.x + x, y: e.y + y }))
        .filter((cell) => !occupied.has(K(cell.x, cell.y)) && !isWall(cell.x, cell.y));
    return options.sort((a, b) => dist(a, target) - dist(b, target))[0] || { x: e.x, y: e.y };
  }
  function projectedEnemyCapture(target, held = new Set()) {
    if (S.grace > 0 || S.invincibleBeats > 0) return false;
    if (S.emberHazards.some((hazard) => hazard.x === target.x && hazard.y === target.y && hazard.detonateWave <= S.wave + 1)) return true;
    let activeBoss = boss(),
      // Every boss but a sealed one may move before ordinary enemies do. Keep
      // their future square unknown rather than treating their old square as
      // a wall; this deliberately overestimates danger and prevents a queen
      // or rook from being considered blocked by a boss that will move away.
      bossWillRelocate = activeBoss && activeBoss.bossPhase !== "sealed",
      state = S.enemies
        .filter((enemy) => !(enemy.boss && bossWillRelocate))
        .map((enemy) => ({ ...enemy, held: held.has(enemy) })),
      enemies = state.filter((enemy) => !enemy.boss),
      used = new Set();
    enemies
      .sort((a, b) => dist(a, target) - dist(b, target))
      .forEach((enemy) => {
        if (used.has("CAPTURE") || enemy.held) return;
        let next = projectedToward(enemy, target, state);
        if (next.x === target.x && next.y === target.y) {
          used.add("CAPTURE");
          return;
        }
        if (!used.has(K(next.x, next.y))) {
          enemy.x = next.x;
          enemy.y = next.y;
          used.add(K(next.x, next.y));
        }
      });
    return used.has("CAPTURE");
  }
  function enemyBeat() {
    rememberRewind("ENEMY TURN");
    S.wave++;
    let invulnerable = S.invincibleBeats > 0;
    if (invulnerable) S.invincibleBeats--;
    const detonating = S.emberHazards.filter((hazard) => hazard.detonateWave <= S.wave);
    S.emberHazards = S.emberHazards.filter((hazard) => hazard.detonateWave > S.wave);
    detonating.forEach((hazard) => burst(hazard.x, hazard.y, "#ff9f43", 18));
    if (!invulnerable && S.grace <= 0 && detonating.some((hazard) => hazard.x === S.player.x && hazard.y === S.player.y)) {
      S.phase = "captured";
      S.captureTimer = 0.34;
      S.flash = 0;
      S.deathReason = "잔불 폭발";
      ui.hint.textContent = T("잔불이 남은 칸에서 턴을 끝냈습니다.", "You ended your turn on an ember.");
      return;
    }
    S.itemCooldown = Math.max(0, S.itemCooldown - 1);
    S.items = S.items.filter((item) => --item.life > 0);
    S.trail = [];
    S.enemyTrail = [];
    S.chain = 0;
    S.displayChain = 0;
    clearTimeout(S.comboStepTimer);
    clearTimeout(S.comboHideTimer);
    ui.combo.classList.remove("show");
    sfx("enemy");
    let blocked = invulnerable && boss() && bossHits(boss()),
      bossStrike = advanceBoss(invulnerable);
    if (bossStrike) {
      let e = bossStrike.boss;
      if (!bossStrike.sanctuary) {
        e.x = S.player.x;
        e.y = S.player.y;
        S.enemyTrail.push({ x1: bossStrike.from.x, y1: bossStrike.from.y, x2: e.x, y2: e.y });
        burst(e.x, e.y, "#ff5577", 36);
      } else {
        burst(S.player.x, S.player.y, "#ff5577", 48);
      }
      S.phase = "captured";
      S.captureTimer = 0.34;
      S.flash = 0;
      ui.phase.textContent = "CHECKMATE";
      ui.beat.textContent = bossStrike.sanctuary ? "JUDGEMENT" : "BOSS STRIKE";
      ui.hint.textContent = bossStrike.sanctuary
        ? T(e.bossName + "의 심판 때 SAFE 칸에 있지 않았습니다.", "You weren’t on a SAFE tile for " + e.bossName + "’s judgement.")
        : T(e.bossName + "의 예고선을 피하지 못했습니다.", "You were on " + e.bossName + "’s warning line.");
      S.deathReason = bossStrike.sanctuary ? e.bossName + "의 심판" : e.bossName + "의 예고 공격";
      return;
    }
    if (blocked) burst(S.player.x, S.player.y, "#8eeaff", 26);
    let used = new Set(),
      captured = false,
      killer = null;
    S.enemies
      .filter((e) => !e.boss)
      .sort((a, b) => dist(a, S.player) - dist(b, S.player))
      .forEach((e) => {
        let from = { x: e.x, y: e.y },
          n = toward(e);
        if (n.x === S.player.x && n.y === S.player.y) {
          captured = true;
          if (!killer && S.grace <= 0 && !invulnerable) {
            killer = e;
            e.x = S.player.x;
            e.y = S.player.y;
            used.add(K(e.x, e.y));
            S.enemyTrail.push({
              x1: from.x,
              y1: from.y,
              x2: e.x,
              y2: e.y,
              via: e.type === "knight" ? knightCorner(from, e) : null,
            });
            burst(e.x, e.y, "#ff5577", 28);
          }
          return;
        }
        if (!used.has(K(n.x, n.y))) {
          e.x = n.x;
          e.y = n.y;
          used.add(K(e.x, e.y));
          if (from.x !== e.x || from.y !== e.y)
            S.enemyTrail.push({ x1: from.x, y1: from.y, x2: e.x, y2: e.y, via: e.type === "knight" ? knightCorner(from, e) : null });
        }
      });
    if (captured && S.grace <= 0 && !invulnerable) {
      S.phase = "captured";
      S.captureTimer = 0.34;
      S.flash = 0;
      ui.phase.textContent = "CHECKMATE";
      ui.beat.textContent = "CAPTURED";
      ui.hint.textContent = T("적 말이 당신의 칸을 점령했습니다.", "An enemy captured you.");
      S.deathReason = captureReason(killer?.type);
      return;
    }
    if (captured && invulnerable) burst(S.player.x, S.player.y, "#8eeaff", 20);
    EnemyTraits.heal(S.enemies).forEach(({healer, target}) => {
      target.hp = Math.min(target.maxHp, target.hp + 1);
      S.effects.push({type: "enemyHeal", x: healer.x, y: healer.y, x2: target.x, y2: target.y, life: 0.45, max: 0.45});
    });
    S.grace = Math.max(0, S.grace - 1);
    let enemySpawns = S.wave % 4 === 0 ? 2 : 1;
    for (let i = 0; i < enemySpawns; i++) spawn();
    if (S.wave % BOSS_EVERY === 0) spawnBoss();
    spawnTerrainByWave();
    if (Math.random() < 1 - Math.pow(0.92, enemySpawns)) spawnFieldItem();
    if (S.riskBeats > 0) S.riskBeats--;
    hud();
    if (S.wave % 20 === 0) {
      offerRisk();
      return;
    }
    beginPlayerTurn();
  }
  function vulnerableHint(e) {
    const turns = e.openTurns ?? (e.gimmick === "blood" ? BLOOD_OPEN_TURNS : BOSS_OPEN_TURNS);
    return T(e.bossName + " 코어 노출! " + (turns === 1 ? "이번 턴이 마지막 기회입니다." : turns + "턴 안에 보스를 밟으세요.") + " " + BOSS_CHAIN + "연속 처치 뒤에 때리면 피해가 2입니다.",
      e.bossName + " is open! " + (turns === 1 ? "This turn is your last chance." : "Attack it within " + turns + " turns.") + " After a " + BOSS_CHAIN + "-kill streak, your hit deals 2 damage.");
  }
  function beginPlayerTurn() {
    S.phase = "player";
    S.flash = 1;
    moves();
    S.noMove = !S.moves.length;
    if (S.noMove) {
      S.phase = "enemy";
      S.elapsed = 0;
      ui.phase.textContent = "ENEMY TURN";
      ui.beat.textContent = "NO MOVE";
      ui.hint.textContent = T("갈 수 있는 칸이 없습니다 — 적 턴으로 넘어갑니다.", "You have no moves — the enemy turn begins.");
      return;
    }
    ui.phase.textContent = "YOUR MOVE";
    ui.beat.textContent = "MOVE NOW";
    let activeBoss = boss();
    if (activeBoss?.bossPhase === "sanctuary" && !activeBoss.safeCells?.length) {
      chooseSafeCells(activeBoss);
    }
    let terrainNotice = TERRAIN_NOTICES[S.terrainNotice] || "";
    S.terrainNotice = "";
    let missed = activeBoss?.replaced ? T(activeBoss.replaced + " 처치 실패 — ", activeBoss.replaced + " got away — ") : "";
    if (missed) activeBoss.replaced = "";
    ui.hint.textContent = missed + (terrainNotice || (S.grace
      ? T("준비 박자 " + S.grace + " — 아직은 잡히지 않습니다.", "You can’t be captured for " + units(S.grace, "more turn") + ".")
      : activeBoss?.bossPhase === "sealed"
        ? T(activeBoss.bossName + " 봉인 " + activeBoss.seals + "/" + (activeBoss.sealMax || 4) + " — 일반 적을 처치해 봉인을 푸세요." + (activeBoss.bossAxis ? " 붉은 선도 피해야 합니다." : ""),
            activeBoss.bossName + " seals " + activeBoss.seals + "/" + (activeBoss.sealMax || 4) + " — kill regular enemies to break them." + (activeBoss.bossAxis ? " Avoid the red line too." : ""))
        : activeBoss?.bossPhase === "sanctuary"
          ? T(activeBoss.bossName + "의 심판 — SAFE 칸으로 이동해야 살아남습니다. 금색 SAFE 칸에서는 보스를 바로 공격할 수 있습니다.",
              activeBoss.bossName + "’s judgement — move to a SAFE tile to survive. From a gold one you can attack the boss right away.")
      : activeBoss?.bossPhase === "telegraph"
        ? activeBoss.bossName + (activeBoss.enraged ? T(" RAGE — 두 예고선 밖으로 이동하세요.", " RAGE — move off both warning lines.")
          : activeBoss.gimmick === "charge" ? T("의 돌진 — 화살표 길에서 벗어나세요. 보스가 벽이나 적에 부딪히면 내구도가 1 줄어듭니다.", "’s charge — get out of the arrow’s path. Hitting a wall or an enemy costs the boss 1 durability.")
          : T("의 대각선 돌진 — 붉은 선 밖으로 이동하세요. 지나간 칸은 막힙니다.", "’s diagonal charge — move off the red line. The tiles it crosses are blocked."))
        : activeBoss?.bossPhase === "vulnerable"
          ? vulnerableHint(activeBoss)
      : S.riskBeats
        ? T("위험 계약 " + S.riskBeats + "턴 남음 — 특성 적 등장 확률 ×2 · 계약 중 등장한 적 XP ×2 · 점수 ×1.5",
            "Risky Contract, " + units(S.riskBeats, "turn") + " left — trait enemy chance ×2 · new enemies give XP ×2 · Score ×1.5")
        : T("빛나는 칸을 한 번 선택하세요 — 적을 밟으면 XP를 얻습니다.", "Pick a glowing tile — land on an enemy to earn XP.")));
  }
  function offerRisk() {
    S.phase = "risk";
    ui.risk.classList.remove("hidden");
    ui.hint.textContent = T("위험 계약을 수락하거나 거절하세요.", "Accept or skip the Risky Contract.");
  }
  function resolveRisk(accept) {
    if (coopSession && !coopExecuting) { coopSession.request({type:"risk",index:accept}); return; }
    if (S.phase !== "risk") return;
    ui.risk.classList.add("hidden");
    if (accept) {
      S.riskBeats = 10;
      ui.hint.textContent = T("위험 계약 체결 — 특성 적 등장 확률 ×2 · 계약 중 등장한 적 XP ×2 · 점수 ×1.5!", "Risky Contract accepted — trait enemy chance ×2 · new enemies give XP ×2 · Score ×1.5!");
      sfx("capture", 4);
    } else {
      ui.hint.textContent = T("계약을 거절했습니다. 안전한 전투를 계속합니다.", "You skipped the contract. Nothing changes.");
    }
    beginPlayerTurn();
  }
  function playerMove(m) {
    if (coopSession && !coopExecuting) { coopSession.request({type:"move",move:{x:m.x,y:m.y}}); return; }
    if (S.phase !== "player") return;
    rememberRewind("MY TURN");
    let p = S.player,
      from = { x: p.x, y: p.y },
      usedRangeBoost = S.rangeBoostMoves > 0,
      usedRelay = S.relayMoves > 0,
      castle = Boolean(coopSession?.castleTarget() && S.moves.some((move) => move.castle && move.x === m.x && move.y === m.y)),
      join = Boolean(coopSession && S.moves.some((move) => move.join && move.x === m.x && move.y === m.y)),
      gained = 0,
      earned = 0,
      scoreGain = 0,
      attacked = false,
      directKilled = 0,
      struck = new Set(),
      combo = S.chain + 1,
      dx = Math.sign(m.x - from.x),
      dy = Math.sign(m.y - from.y),
      caught = S.enemies.filter((e) => e.x === m.x && e.y === m.y);
    const activatedTraits = new Set();
    const masteryCredits = {};
    const credit = (id, kills) => { if (kills > 0) masteryCredits[id] = (masteryCredits[id] || 0) + kills; };
    const escapeAssisted = p.masteryEscapeReady;
    p.masteryEscapeReady = false;
    const directDamage = p.traits.reduce((damage, id) => Math.max(damage,
      TraitSystem.atLevel(id, p.traitLevels[id] || 1, Boolean(p.mastered[id])).rule.directDamage || 1), 1);
    const moveX = m.x - from.x, moveY = m.y - from.y;
    const includesMove = (offsets) => offsets.some(([x, y]) => x === moveX && y === moveY);
    if (!includesMove(dirs(p.piece, []))) {
      p.traits.forEach((id) => {
        const rule = TraitSystem.atLevel(id, p.traitLevels[id] || 1, Boolean(p.mastered[id])).rule;
        if ((rule.stride || rule.royal) && includesMove(dirs(p.piece, [id]))) activatedTraits.add(id);
      });
    }
    const movementContributors = [...activatedTraits];
    const movementSynergy = TraitSystem.activeSynergies(p.traits).find((synergy) => synergy.id === "royalVector");
    if (!includesMove(dirs(p.piece, [])) && includesMove(dirs(p.piece)) && movementSynergy && !movementContributors.length) {
      movementContributors.push(movementSynergy.recipe[0]);
      movementSynergy.recipe.forEach((id) => activatedTraits.add(id));
    }
    // Rally earns mastery from kills made while it extends this move.
    const rallied = Boolean(coopSession?.rallyStride());
    if (join) { coopSession.join(); credit("join", 1); }
    if (castle) {
      credit("castling", 1);
      coopSession.castle(from);
      traitFx("echo", m.x, m.y, { x2: from.x, y2: from.y });
    }
    p.x = m.x;
    p.y = m.y;
    p.moveNumber = (p.moveNumber || 0) + 1;
    if (usedRangeBoost) S.rangeBoostMoves--;
    if (usedRelay) S.relayMoves--;
    sfx("move");
    S.trail.push({ x1: from.x, y1: from.y, x2: p.x, y2: p.y, via: p.piece === "knight" ? knightCorner(from, p) : null, life: 1 });
    if (TraitSystem.movement(p.traits, p.traitLevels, p.mastered).stride && (Math.abs(m.x - from.x) > 1 || Math.abs(m.y - from.y) > 1))
      traitFx("stride", p.x, p.y, { dx, dy });
    if (TraitSystem.movement(p.traits, p.traitLevels, p.mastered).royal) traitFx("royal", p.x, p.y);
    let pickup = collectItemsAt(p.x, p.y, combo, struck);
    attacked ||= pickup.hits > 0;
    gained += pickup.kills;
    earned += pickup.points;
    if (caught.length) {
      let r = damageEnemies(caught, combo, struck, directDamage);
      directKilled += r.kills;
      attacked ||= r.hits > 0;
      gained += r.kills;
      earned += r.points;
    }
    let exit = wormholeExit(p.x, p.y);
    if (exit) {
      let entrance = { x: p.x, y: p.y };
      p.x = exit.x;
      p.y = exit.y;
      S.trail.push({ x1: entrance.x, y1: entrance.y, x2: p.x, y2: p.y, life: 1 });
      burst(entrance.x, entrance.y, "#b971ff", 18);
      burst(p.x, p.y, "#b971ff", 18);
      let warpPickup = collectItemsAt(p.x, p.y, combo, struck);
      attacked ||= warpPickup.hits > 0;
      gained += warpPickup.kills;
      earned += warpPickup.points;
      let exitCaught = S.enemies.filter((e) => e.x === p.x && e.y === p.y);
      if (exitCaught.length) {
        let r = damageEnemies(exitCaught, combo, struck, directDamage);
        directKilled += r.kills;
        attacked ||= r.hits > 0;
        gained += r.kills;
        earned += r.points;
      }
      ui.hint.textContent = T("웜홀을 통과했습니다.", "You went through a wormhole.");
    }
    p.directKills += directKilled;
    if (movementContributors.length) credit(movementContributors[0], directKilled);
    if (escapeAssisted) credit("slipstream", directKilled);
    const augmentation = TraitSystem.resolve(p.traits, {
      from, to: p, directKill: directKilled > 0, directKills: p.directKills,
      chain: S.chain + gained, wave: S.wave,
      enemies: S.enemies.filter((enemy) => !struck.has(enemy) && !EnemyTraits.isProtected(enemy, S.enemies)), isWall,
    }, p.traitMemory, p.traitLevels, p.mastered);
    if (augmentation.targets.length) {
      augmentation.fx.forEach((effect) => {
        const collateral = damageEnemies(effect.targets.filter((enemy) => !enemy.boss), combo, struck, effect.damage || 1, "trait");
        gained += collateral.kills;
        earned += collateral.points;
        credit(effect.id, collateral.kills);
        activatedTraits.add(effect.id);
        effect.targets.forEach((enemy) => {
          traitFx(effect.type, p.x, p.y, { x2: enemy.x, y2: enemy.y, via: effect.type === "fork" ? knightCorner(p, enemy) : null });
        });
      });
    }
    // Co-op team traits: strikes from the ally (or where it fell) or along the line to it, and relay.
    const anchor = coopSession?.anchor();
    if (anchor && directKilled > 0) {
      TraitSystem.coopStrikes(p.traits, p.traitLevels, {
        me: p, ally: anchor, mastered: p.mastered, enemies: S.enemies.filter((enemy) => !struck.has(enemy) && !EnemyTraits.isProtected(enemy, S.enemies)),
      }).forEach((effect) => {
        const collateral = damageEnemies(effect.targets, combo, struck, effect.damage, "trait");
        gained += collateral.kills;
        earned += collateral.points;
        credit(effect.id, collateral.kills);
        activatedTraits.add(effect.id);
        effect.targets.forEach((enemy) => traitFx(effect.type === "tether" ? "echo" : "shockwave", effect.from.x, effect.from.y, { x2: enemy.x, y2: enemy.y }));
        const synergy = effect.synergy && TraitSystem.SYNERGIES.find((entry) => entry.id === effect.synergy);
        if (synergy) {
          hiddenTraitFx("synergy", p.x, p.y, synergy.color);
          synergy.recipe.forEach((id) => activatedTraits.add(id));
        } else if (effect.damage > 1) hiddenTraitFx("masterStrike", p.x, p.y);
      });
      if (rallied) credit("rally", directKilled);
      if (coopSession.relay()) {
        activatedTraits.add("relay");
        credit("relay", directKilled);
      }
    }
    if (castle) activatedTraits.add("castling");
    if (join) activatedTraits.add("join");
    if (augmentation.xp) {
      p.traits.forEach((id) => {
        const rule = TraitSystem.atLevel(id, p.traitLevels[id] || 1, Boolean(p.mastered[id])).rule;
        if (rule.xpEvery && directKilled > 0 && p.directKills % rule.xpEvery === 0) {
          activatedTraits.add(id);
          credit(id, directKilled);
        }
      });
      gainXp(augmentation.xp);
      traitFx("spark", p.x, p.y);
    }
    const empoweredFx = augmentation.fx.filter((effect) => effect.style === "synergy" || effect.style === "master");
    const shownStyles = new Set();
    empoweredFx.forEach((effect) => {
      const key = effect.synergy || effect.id;
      if (shownStyles.has(key) || shownStyles.size >= 3) return;
      shownStyles.add(key);
      const synergy = effect.synergy && TraitSystem.activeSynergies(p.traits).find((entry) => entry.id === effect.synergy);
      hiddenTraitFx(effect.style === "master" ? "masterStrike" : "synergy", p.x, p.y, synergy ? synergy.color : "#ffd166");
      if (synergy) synergy.recipe.forEach((id) => activatedTraits.add(id));
    });
    if (movementContributors.length) {
      if (movementSynergy) hiddenTraitFx("synergy", p.x, p.y, movementSynergy.color);
      else if (movementContributors.some((id) => p.mastered[id])) hiddenTraitFx("masterStrike", p.x, p.y);
    }
    updateHiddenGrowth(masteryCredits);
    if (gained) {
      scoreGain = Math.round(earned * chainMultiplier(S.chain + gained));
      S.score += scoreGain;
    }
    if (attacked) sfx("capture", S.chain + Math.max(1, gained));
    hud();
    flashHeldTraits(activatedTraits, S.chain + gained);
    if (p.xp >= xpNeed(p.rank)) {
      openUpgrade(true, gained);
      return;
    }
    if (attacked) {
      if (gained) {
        let previousChain = S.chain;
        S.chain += gained;
        showCombo(S.chain, previousChain);
      }
      S.flash = 1;
      moves();
      ui.hint.textContent =
        gained
          ? T("연속 수 ×" + S.chain + "! +" + scoreGain.toLocaleString() + "점 · 한 번 더 움직일 수 있습니다.", "Chain ×" + S.chain + "! +" + scoreGain.toLocaleString() + " pts · You can move again.")
          : T("장갑 적을 타격했습니다! 마무리할 때까지 한 번 더 움직이세요.", "Hit! The enemy survived, so move again to finish it.");
      return;
    }
    if (S.extendedMoves > 0) {
      S.extendedMoves--;
      S.flash = 1;
      moves();
      ui.hint.textContent = T("은 목걸이 — 처치 없이 한 번 더 움직입니다. (" + S.extendedMoves + "회 남음)", "Silver Necklace — move again without a kill. (" + S.extendedMoves + " left)");
      return;
    }
    if (TraitSystem.escape(p.traits, S.wave, p.traitMemory, p.traitLevels, p.mastered)) {
      p.masteryEscapeReady = true;
      const escapeRule = (id) => TraitSystem.atLevel(id, p.traitLevels[id] || 1, Boolean(p.mastered[id])).rule.escape;
      const cooldown = Math.min(...p.traits.map((id) => escapeRule(id) || Infinity));
      flashHeldTraits(new Set(p.traits.filter((id) => escapeRule(id) === cooldown)));
      S.flash = 1;
      moves();
      traitFx("slip", p.x, p.y);
      if (p.mastered.slipstream) hiddenTraitFx("masterStrike", p.x, p.y);
      return;
    }
    S.phase = "enemy";
    S.elapsed = 0;
    ui.phase.textContent = "ENEMY BEAT";
    ui.beat.textContent = "CHARGING";
    ui.hint.textContent = T("다음 박자에 모든 적이 동시에 움직입니다.", "All enemies move at once on the next beat.");
  }
  // Co-op team play offers the two-player catalog (BALANCE.traitCatalog); solo keeps its own.
  function coopCatalog() {
    return coopSession?.balance.teamTraits ? coopSession.balance.traitCatalog : "solo";
  }
  function traitRewardPool(previous = []) {
    return TraitSystem.offer(S.player.rank, Math.random, S.player.traits, S.player.traitLevels, previous, coopCatalog());
  }
  function setTraitReward(previous = []) {
    S.upgradeOptions = traitRewardPool(previous);
    S.upgradeMode = S.upgradeOptions.length ? "trait" : "bonus";
    if (S.upgradeMode === "bonus") S.upgradeOptions = [{id: "scoreBonus", icon: "✧", points: 1000}];
    ui.upgradeEyebrow.textContent = "LEVEL UP";
  }
  function canRerollTraits() {
    if (S.upgradeMode !== "trait" || S.traitRerolls <= 0) return false;
    const p = S.player;
    const eligible = p.traits.length < TraitSystem.SLOT_LIMIT
      ? TraitSystem.catalogOf(coopCatalog()).filter((trait) => !p.traits.includes(trait.id))
      : p.traits.filter((id) => (p.traitLevels[id] || 1) < TraitSystem.MAX_LEVEL);
    return eligible.length > S.upgradeOptions.length;
  }
  function rerollTraits() {
    if (coopSession && !coopExecuting) { coopSession.request({type:"reroll"}); return; }
    if (S.phase !== "upgrade" || performance.now() < (S.upgradeLock || 0) || !canRerollTraits()) return;
    const previous = S.upgradeOptions.map((option) => option.id);
    S.traitRerolls--;
    setTraitReward(previous);
    S.upgradeLock = performance.now() + 300;
    renderChoices();
  }
  function openUpgrade(continueTurn = false, chainGain = 0) {
    let p = S.player,
      pieces = ["knight", "bishop", "rook", "queen", "king"],
      // A chosen start piece keeps its piece: no promotion and no piece swap.
      milestone = !S.startPiece && p.rank > 0 && (p.rank + 1) % 5 === 0;
    if (p.rank === 0 && !S.startPiece) {
      S.upgradeMode = "piece";
      S.upgradeOptions = [pieces[Math.floor(Math.random() * pieces.length)]];
      ui.upgradeEyebrow.textContent = "PROMOTION";
    } else if (milestone) {
      S.upgradeMode = "fork";
      S.upgradeOptions = [{kind: "piece", icon: "♛"}, {kind: "trait", icon: "✦"}];
      ui.upgradeEyebrow.textContent = "LEVEL " + (p.rank + 1);
    } else setTraitReward();
    // Co-op: a fallen ally can be revived instead of taking this reward. The
    // first promotion is never offered, so nobody stays a pawn forever.
    const fallen = p.rank > 0 && coopSession?.fallenAlly();
    if (fallen && !fallen.wait) {
      S.upgradeHeld = {mode: S.upgradeMode, options: S.upgradeOptions, eyebrow: ui.upgradeEyebrow.textContent};
      S.upgradeMode = "revive";
      S.upgradeOptions = [{kind: "revive", icon: "♙"}, {kind: "reward", icon: "✦"}];
      ui.upgradeEyebrow.textContent = "ALLY DOWN";
    }
    S.phase = "upgrade";
    S.upgradeContinueTurn = continueTurn;
    S.upgradeChainGain = chainGain;
    S.upgradeLock = performance.now() + 550;
    renderChoices();
    ui.upgrade.classList.remove("hidden");
    ui.hint.textContent = fallen?.wait ? T(fallen.label + " 부활까지 " + fallen.wait + "턴 · 레벨업 보상을 선택하세요.", units(fallen.wait, "turn") + " until " + fallen.label + " can be revived · Choose a level-up reward.") : T("레벨업 보상을 선택하세요.", "Choose a level-up reward.");
  }
  // The reward screen's title and card text. The partner sees the same choice in co-op, so the text is
  // made here from the choice itself, in the language of the player reading it.
  function rewardTitle() {
    const p = S.player, fallen = S.upgradeMode === "revive" && coopSession?.fallenAlly();
    if (fallen) return T(fallen.label + (fallen.slot ? "를" : "을") + " 살릴까요?", "Revive " + fallen.label + "?");
    if (S.upgradeMode === "piece") return p.rank === 0 ? T("새 말로 승급합니다", "You’re promoted") : T("새 말이 정해졌습니다", "Your new piece");
    if (S.upgradeMode === "fork") return T("이번에는 무엇을 고를까요?", "Choose your reward");
    if (S.upgradeMode === "bonus") return T("모든 특성 강화 완료", "All traits are maxed out");
    return p.traits.length < TraitSystem.SLOT_LIMIT ? T("특성을 선택하세요", "Choose a trait") : T("강화할 특성을 선택하세요", "Choose a trait to upgrade");
  }
  function rewardCopy(option) {
    const p = S.player, fallen = option.kind === "revive" && coopSession?.fallenAlly();
    if (S.upgradeMode === "trait") return TraitSystem.atLevel(option.id, option.level);
    if (fallen) return {name: T(fallen.label + " 부활", "Revive " + fallen.label), desc: T("이번 보상 대신 동료가 내 옆에서 돌아옵니다", "Your partner returns next to you instead of this reward")};
    if (option.kind === "reward") return {name: T("내 보상 받기", "Take My Reward"), desc: T("동료는 그대로 두고 이번 보상을 받습니다", "Take this reward and leave your partner down")};
    if (option.id === "scoreBonus") return {name: T("점수 보너스", "Score Bonus"), desc: T("모든 특성이 최대 레벨입니다. 점수 +1,000", "Every trait is at max level. Score +1,000")};
    if (option.kind === "piece") return {name: T("말 바꾸기", "Change Piece"), desc: T("현재 말이 무작위 기물로 바뀝니다", "Become a random different piece")};
    if (option.kind === "trait") {
      const full = p.traits.length >= TraitSystem.SLOT_LIMIT;
      if (full && p.traits.every((id) => (p.traitLevels[id] || 1) >= TraitSystem.MAX_LEVEL)) return {name: T("점수 보너스", "Score Bonus"), desc: T("점수 +1,000", "Score +1,000")};
      return full ? {name: T("특성 강화", "Upgrade Trait"), desc: T("보유 특성 하나의 레벨을 올립니다", "Raise the level of a trait you hold")}
        : {name: T("특성 획득", "New Trait"), desc: T("새 특성 하나를 선택합니다", "Choose one new trait")};
    }
    return {name: "", desc: ""};
  }
  function renderChoices() {
    const isTrait = S.upgradeMode === "trait";
    ui.upgradePanel.dataset.mode = S.upgradeMode;
    ui.upgradeTitle.textContent = rewardTitle();
    S.upgradeDescriptionIndex = null;
    ui.upgradeDetail.classList.add("hidden");
    ui.choiceInfo.forEach((button) => {
      button.hidden = true;
      button.setAttribute("aria-expanded", "false");
    });
    ui.reroll.hidden = !isTrait;
    ui.reroll.disabled = !canRerollTraits();
    ui.reroll.textContent = T("리롤", "Reroll") + " · " + S.traitRerolls + " / 2";
    ui.reroll.title = isTrait && !ui.reroll.disabled ? T("새 후보로 변경", "Draw new traits") : T("다른 후보가 없거나 리롤을 모두 사용했습니다", "No rerolls or other traits left");
    ui.choices.forEach((button, index) => {
      const option = S.upgradeOptions[index];
      ui.choiceGroups[index].hidden = !option;
      if (!option) return;
      let icon, name, description;
      if (S.upgradeMode === "piece") {
        icon = glyph[option];
        name = option.toUpperCase();
        description = {knight: T("L자 이동", "Moves in an L"), bishop: T("대각선 3칸 · 위로 1칸", "3 tiles diagonally · 1 up"),
          rook: T("직선 3칸 이동", "3 tiles straight"), queen: T("8방향 3칸 이동", "3 tiles in any direction"), king: T("8방향 1칸 · XP ×1.5", "1 tile in any direction · XP ×1.5")}[option];
      } else {
        icon = option.icon;
        ({ name, desc: description } = rewardCopy(option));
      }
      let current = 0;
      if (isTrait && S.player.traits.includes(option.id)) {
        current = S.player.traitLevels[option.id] || 1;
        description = T("현재", "Now") + " Lv. " + current + " — " + TraitSystem.atLevel(option.id, current).desc +
          "\n→ Lv. " + option.level + " — " + description;
      }
      // In co-op the options come from the partner's device, so their text never becomes HTML.
      if (isTrait) button.querySelector("b").innerHTML = traitIcon(option.id);
      else button.querySelector("b").textContent = icon;
      button.querySelector("strong").textContent = name;
      if (isTrait) button.dataset.level = String(option.level);
      else delete button.dataset.level;
      const levelText = isTrait ? current ? "Lv. " + current + " → " + option.level : "Lv. 1" : "";
      // Each trait card says what it does, or what this upgrade changes, so the three
      // choices compare without opening each description.
      const effect = isTrait ? (current && TraitSystem.changeNote(option.id, current, option.level)) ||
        TraitSystem.atLevel(option.id, option.level).brief : "";
      const effectLine = button.querySelector(".choice-effect");
      effectLine.textContent = T(effect, effect.replaceAll(" · ", "\u00a0· ")); // a wrapped line never starts with the dot
      effectLine.hidden = !effect;
      const choice = name + (isTrait ? " " + levelText + " · " + effect : "");
      button.setAttribute("aria-label", T(choice + " 선택", "Choose " + choice));
      button.querySelector("span").textContent = isTrait ? levelText : description;
      button.querySelector("span").hidden = false;
      ui.choiceInfo[index].hidden = !isTrait;
      ui.choiceInfo[index].setAttribute("aria-label", name + T(" 설명", " details"));
      ui.choiceInfo[index].dataset.description = description;
    });
  }
  function toggleUpgradeDescription(index) {
    if (S.phase !== "upgrade" || S.upgradeMode !== "trait" || !S.upgradeOptions[index] ||
        performance.now() < (S.upgradeLock || 0)) return;
    S.upgradeDescriptionIndex = S.upgradeDescriptionIndex === index ? null : index;
    const expanded = S.upgradeDescriptionIndex !== null;
    ui.upgradeDetail.classList.toggle("hidden", !expanded);
    ui.choiceInfo.forEach((button, i) => button.setAttribute("aria-expanded", String(expanded && i === index)));
    if (expanded) {
      ui.upgradeDetail.dataset.level = String(S.upgradeOptions[index].level);
      ui.upgradeDetailName.textContent = rewardCopy(S.upgradeOptions[index]).name;
      ui.upgradeDetailCopy.textContent = ui.choiceInfo[index].dataset.description;
      // On a landscape phone the panel scrolls; bring the opened text into view.
      ui.upgradeDetail.scrollIntoView?.({ block: "nearest" });
    }
  }
  function chooseUpgrade(index) {
    if (coopSession && !coopExecuting) { coopSession.request({type:"upgrade",index}); return; }
    if (S.phase !== "upgrade" || performance.now() < (S.upgradeLock || 0)) return;
    const p = S.player, option = S.upgradeOptions[index];
    if (!option) return;
    if (S.upgradeMode === "revive") {
      const held = S.upgradeHeld;
      S.upgradeHeld = null;
      if (option.kind === "revive") {
        const ally = coopSession.reviveAlly();
        finishUpgrade();
        ui.hint.textContent = T(ally.label + (ally.slot ? "가" : "이") + " 돌아왔습니다.", ally.label + " is back.");
        burst(ally.x, ally.y, "#f1ffff", 40);
        return;
      }
      S.upgradeMode = held.mode;
      S.upgradeOptions = held.options;
      ui.upgradeEyebrow.textContent = held.eyebrow;
      S.upgradeLock = performance.now() + 300;
      renderChoices();
      return;
    }
    if (S.upgradeMode === "fork") {
      if (option.kind === "piece") {
        const pool = ["knight", "bishop", "rook", "queen", "king"].filter((piece) => piece !== p.piece);
        S.upgradeMode = "piece";
        S.upgradeOptions = [pool[Math.floor(Math.random() * pool.length)]];
        ui.upgradeEyebrow.textContent = "PROMOTION";
      } else setTraitReward();
      S.upgradeLock = performance.now() + 300;
      renderChoices();
      return;
    }
    if (S.upgradeMode === "piece") p.piece = option;
    else if (S.upgradeMode === "bonus") S.score += option.points;
    else if (S.upgradeMode === "trait") {
      if (p.traits.includes(option.id)) {
        const current = p.traitLevels[option.id] || 1;
        if (p.traits.length < TraitSystem.SLOT_LIMIT || current >= TraitSystem.MAX_LEVEL || option.level !== current + 1) return;
        p.traitLevels[option.id] = option.level;
      } else {
        if (p.traits.length >= TraitSystem.SLOT_LIMIT || option.level !== 1) return;
        p.traits.push(option.id);
        p.traitLevels[option.id] = 1;
      }
    } else return;
    finishUpgrade();
  }
  function finishUpgrade() {
    let p = S.player;
    p.rank++;
    p.xp = 0;
    updateHiddenGrowth();
    moves();
    hud();
    ui.upgrade.classList.add("hidden");
    let continueTurn = S.upgradeContinueTurn;
    let chainGain = S.upgradeChainGain || 0;
    S.upgradeContinueTurn = false;
    S.upgradeChainGain = 0;
    S.phase = continueTurn ? "player" : "enemy";
    S.elapsed = 0;
    if (continueTurn) {
      if (chainGain) {
        let previousChain = S.chain;
        S.chain += chainGain;
        showCombo(S.chain, previousChain);
      }
      S.flash = 1;
      ui.phase.textContent = "YOUR MOVE";
      ui.beat.textContent = "MOVE NOW";
    } else {
      ui.phase.textContent = "ENEMY BEAT";
      ui.beat.textContent = "CHARGING";
    }
    ui.hint.textContent =
      S.upgradeMode === "piece"
        ? T(p.piece.toUpperCase() + (continueTurn ? "으로 승진! 한 번 더 움직이세요." : "으로 승진했습니다."), "Promoted to " + p.piece.toUpperCase() + (continueTurn ? "! Move again." : "."))
        : T("특성 보상 선택을 마쳤습니다.", "Reward chosen.");
    burst(p.x, p.y, "#f45cf4", 34);
    sfx("upgrade");
  }
  function die() {
    rememberRewind("CHECKMATE · " + (S.deathReason || "CAPTURED"));
    S.phase = "dead";
    S.death = 0.55;
    ui.phase.textContent = "CHECKMATE";
    ui.beat.textContent = "CAPTURED";
    ui.hint.textContent = T("당신의 말이 체스판에서 부서집니다.", "Your piece shatters on the board.");
    deathBurst(S.player.x, S.player.y);
    sfx("death");
  }
  function beginDeathRewind() {
    if (!S.rewindHistory.length) {
      over();
      return;
    }
    clearTouchTip();
    S.phase = "rewind";
    S.rewind = { index: S.rewindHistory.length - 1 };
    ui.phase.textContent = "LAST 5 MOVES";
    ui.beat.textContent = "REWIND";
    ui.hint.textContent = T("체크메이트까지의 전개를 되돌립니다.", "Look back at the moves that led to checkmate.");
    ui.rewindControls.classList.remove("hidden");
    ui.app.classList.add("rewinding");
    fitBoard();
    updateRewindControls();
  }
  // "CHECKMATE · 폰에게 잡힘": the death reason in a label is a Korean record.
  const sceneLabel = (snapshot) => snapshot.label.split(" · ").map(I18n.record).join(" · ");
  // One diamond per remembered beat; the last one is the checkmate.
  function updateRewindControls() {
    if (!S.rewind) return;
    let { index } = S.rewind,
      total = S.rewindHistory.length;
    ui.rewindLabel.textContent = T("장면 ", "Scene ") + (index + 1) + " / " + total;
    ui.rewindPrev.disabled = index <= 0;
    ui.rewindNext.disabled = index >= total - 1;
    ui.rewindDots.replaceChildren(
      ...S.rewindHistory.map((snapshot, i) => {
        let dot = document.createElement("button");
        dot.className = "rewind-dot" + (i === total - 1 ? " fatal" : "");
        dot.setAttribute("role", "radio");
        dot.setAttribute("aria-checked", String(i === index));
        dot.setAttribute("aria-label", T("장면 ", "Scene ") + (i + 1) + " · " + sceneLabel(snapshot));
        dot.title = sceneLabel(snapshot);
        dot.addEventListener("click", () => moveRewind(i - S.rewind.index));
        return dot;
      }),
    );
  }
  function moveRewind(delta) {
    if (S.phase !== "rewind" || !S.rewind) return;
    S.rewind.index = Math.max(0, Math.min(S.rewindHistory.length - 1, S.rewind.index + delta));
    updateRewindControls();
  }
  function over() {
    S.running = false;
    askQuit(false);
    ui.rewindControls.classList.add("hidden");
    ui.app.classList.remove("rewinding");
    fitBoard();
    let multiplier = scoreMultiplier();
    S.finalScore = Math.round(S.score * multiplier);
    // The score is the headline; one line below says how the run went.
    ui.resultScore.textContent = S.finalScore.toLocaleString() + T("점", " pts");
    ui.result.textContent = [
      multiplier !== 1 && S.score.toLocaleString() + T("점", " pts") + " × " + multiplier.toFixed(1),
      T(S.wave + "턴", units(S.wave, "turn")),
      T(S.kills + "개 처치", units(S.kills, "kill")),
      I18n.record(S.deathReason || "적 기물에게 잡힘"),
    ].filter(Boolean).join(" · ");
    ui.scoreSubmit.classList.add("hidden");
    ui.scoreName.value = localStorage.getItem("its-my-turn-ranking-name") || "";
    ui.scoreMessage.value = "";
    ui.scoreStatus.textContent = "";
    ui.over.classList.remove("hidden");
    offerScoreSubmission(S.finalScore);
  }
  const MIN_CELL = 34,
    // Piece art as a share of its cell.
    PIECE_SCALE = 0.72,
    PLAYER_COLOR = "#f1ffff";
  function size() {
    let base = Math.max(48, Math.min(76, Math.min(W, H) / 8.5)),
      reach = S.moveReach;
    // Persist the scale selected for the current move set through the move
    // animation; it is refreshed only when the next move set is generated.
    if (!(landscapePhone || portraitPhone) || !reach) return base;
    // Shrink the board so the moves fit, but never below a cell a finger can hit and an eye can
    // read. Moves that still fall outside are reached through the edge arrows (peekToward).
    // Portrait: with the board below the HUD, 56px a side keeps the outer moves clear of the chip row and the ⚙.
    // Landscape: the board already stops at the HUD and the meter, and the ⚙ sits right of the moves.
    let margin = landscapePhone ? 0 : boardTop ? 112 : 156,
      fitted = Math.min((W - 28) / (reach.x * 2 + 1.35), (H - margin) / (reach.y * 2 + 1.35));
    // A landscape phone with browser bars has so little height that a plain queen needs smaller cells.
    return Math.max(landscapePhone ? MIN_CELL - 8 : MIN_CELL, Math.min(base, fitted));
  }
  function pos(x, y) {
    let s = size();
    return { x: W / 2 + (x - S.camera.x) * s, y: H / 2 + (y - S.camera.y) * s };
  }
  // The tutorial reuses this drawer on its own canvas, so the context, centre
  // and cell size can be passed in instead of coming from the live board.
  function terrainTile(tile, ctx = g, q = pos(tile.x, tile.y), s = size(), pulse = 0.75 + Math.sin(performance.now() / 260 + tile.x) * 0.16) {
    ctx.save();
    ctx.translate(q.x, q.y);
    if (tile.type === "wall") {
      ctx.fillStyle = "#272b40";
      ctx.strokeStyle = "#78809b";
      ctx.lineWidth = 2;
      ctx.fillRect(-s * 0.4, -s * 0.4, s * 0.8, s * 0.8);
      ctx.strokeRect(-s * 0.4, -s * 0.4, s * 0.8, s * 0.8);
      ctx.strokeStyle = "#a5acc4";
      ctx.globalAlpha = 0.48;
      for (let y = -0.22; y <= 0.22; y += 0.22) {
        ctx.beginPath();
        ctx.moveTo(-s * 0.34, y * s);
        ctx.lineTo(s * 0.34, y * s);
        ctx.stroke();
      }
    } else if (tile.type === "amplifier") {
      ctx.strokeStyle = "#5a8dff";
      ctx.shadowColor = "#5a8dff";
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = "#111a38";
      ctx.fillRect(-s * 0.29, -s * 0.29, s * 0.58, s * 0.58);
      ctx.strokeRect(-s * 0.29, -s * 0.29, s * 0.58, s * 0.58);
      ctx.fillStyle = "#dce7ff";
      ctx.font = "700 " + s * 0.31 + "px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("^", 0, 1);
    } else if (tile.type === "inhibitor") {
      ctx.strokeStyle = "#ff5577";
      ctx.shadowColor = "#ff5577";
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = "#2a101d";
      ctx.fillRect(-s * 0.29, -s * 0.29, s * 0.58, s * 0.58);
      ctx.strokeRect(-s * 0.29, -s * 0.29, s * 0.58, s * 0.58);
      ctx.fillStyle = "#ffdce5";
      ctx.font = "700 " + s * 0.31 + "px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("v", 0, -s * 0.04);
    } else if (tile.type === "wormhole") {
      let colors = ["#b971ff", "#53f0e4", "#ff72c9"],
        col = colors[(tile.pair - 1) % colors.length];
      ctx.strokeStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 3;
      ctx.globalAlpha = pulse;
      ctx.fillStyle = "#11172c";
      ctx.fillRect(-s * 0.31, -s * 0.31, s * 0.62, s * 0.62);
      ctx.strokeRect(-s * 0.31, -s * 0.31, s * 0.62, s * 0.62);
      ctx.globalAlpha = 0.45;
      ctx.strokeRect(-s * 0.15, -s * 0.15, s * 0.3, s * 0.3);
    }
    ctx.restore();
  }
  function drawPrePiece(type, x, y, scale, color) {
    let key = type + color,
      image = preSvgImages.get(key);
    if (!image) {
      image = new Image();
      image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(PieceArt.svg(type, color));
      preSvgImages.set(key, image);
    }
    if (image.complete && image.naturalWidth) {
      // Drawn from a cached bitmap: the shaded outline and its glow (the current shadow) are costly to draw every frame.
      let rasterScale = Math.round(scale * 10) / 10,
        blur = Math.round((g.shadowBlur || 0) * 10) / 10,
        glow = blur ? g.shadowColor : "",
        spriteKey = key + "|" + rasterScale + "|" + D + "|" + blur + glow,
        sprite = pieceSprites.get(spriteKey),
        side = Math.ceil(rasterScale * D),
        pad = Math.ceil(blur * 1.5);
      if (!sprite) {
        sprite = document.createElement("canvas");
        sprite.width = sprite.height = side + pad * 2;
        let spriteG = sprite.getContext("2d");
        spriteG.imageSmoothingEnabled = true;
        spriteG.imageSmoothingQuality = "high";
        spriteG.shadowBlur = blur;
        if (glow) spriteG.shadowColor = glow;
        spriteG.drawImage(image, pad, pad, side, side);
        // Every cell size and colour adds one, so resizing a window for long enough must not keep them all.
        if (pieceSprites.size > 300) pieceSprites.clear();
        pieceSprites.set(spriteKey, sprite);
      }
      let full = scale * (1 + pad * 2 / side);
      g.shadowBlur = 0;
      g.drawImage(sprite, x - full / 2, y - full / 2, full, full);
      g.shadowBlur = blur;
    } else {
      g.font = "700 " + scale * 0.72 + "px Georgia, serif";
      g.fillText(glyph[type] || glyph.pawn, x, y);
    }
  }
  // The grid and its light only change when the camera or the piece moves. Once they rest they are
  // painted into a canvas of their own and copied, instead of painting every cell on every frame.
  function drawBackdrop(s) {
    const key = [W, H, D, s, S.camera.x, S.camera.y, S.player?.x, S.player?.y].join("|"), resting = key === backdrop.last;
    backdrop.last = key;
    if (!resting) {
      drawBoardGrid(g, s);
      drawBoardLight(g);
      return;
    }
    if (backdrop.key !== key) {
      backdrop.canvas ||= document.createElement("canvas");
      backdrop.canvas.width = c.width;
      backdrop.canvas.height = c.height;
      const ctx = backdrop.canvas.getContext("2d");
      ctx.setTransform(D, 0, 0, D, 0, 0);
      drawBoardGrid(ctx, s);
      drawBoardLight(ctx);
      backdrop.key = key;
    }
    g.drawImage(backdrop.canvas, 0, 0, backdrop.canvas.width / D, backdrop.canvas.height / D);
  }
  function drawBoardGrid(ctx, s) {
    const cols = Math.ceil(W / s / 2) + 2, rows = Math.ceil(H / s / 2) + 2, cx = Math.floor(S.camera.x), cy = Math.floor(S.camera.y),
      from = pos(cx - cols, cy - rows), to = pos(cx + cols, cy + rows), left = from.x - s / 2, top = from.y - s / 2, right = to.x + s / 2, bottom = to.y + s / 2;
    ctx.fillStyle = CELL_DARK;
    ctx.fillRect(left, top, right - left, bottom - top);
    ctx.fillStyle = CELL_LIGHT;
    ctx.beginPath();
    for (let y = cy - rows; y <= cy + rows; y++)
      for (let x = cx - cols; x <= cx + cols; x++) if ((x + y) & 1) ctx.rect(left + (x - cx + cols) * s, top + (y - cy + rows) * s, s, s);
    ctx.fill();
    ctx.strokeStyle = "#8f9bff1b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = left; x < right + 1; x += s) { ctx.moveTo(x, top); ctx.lineTo(x, bottom); }
    for (let y = top; y < bottom + 1; y += s) { ctx.moveTo(left, y); ctx.lineTo(right, y); }
    ctx.stroke();
  }
  // The board is lit from the piece in play and falls into the dark at the edges, like the key art.
  function drawBoardLight(ctx) {
    const q = S.player ? pos(S.player.x, S.player.y) : { x: W / 2, y: H / 2 }, far = Math.hypot(W, H) * 0.62;
    let light = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, Math.min(420, far * 0.62));
    ctx.save();
    light.addColorStop(0, "rgba(104,142,255,.26)");
    light.addColorStop(0.45, "rgba(92,92,232,.11)");
    light.addColorStop(1, "rgba(92,92,232,0)");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, W, H);
    light = ctx.createRadialGradient(W / 2, H / 2, far * 0.45, W / 2, H / 2, far);
    light.addColorStop(0, "rgba(5,6,18,0)");
    light.addColorStop(1, "rgba(5,6,18,.72)");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  function boxPath(x, y, w, h, radius) {
    g.beginPath();
    g.moveTo(x + radius, y);
    g.arcTo(x + w, y, x + w, y + h, radius);
    g.arcTo(x + w, y + h, x, y + h, radius);
    g.arcTo(x, y + h, x, y, radius);
    g.arcTo(x, y, x + w, y, radius);
    g.closePath();
  }
  function piece(x, y, t, enemy = false, hp = 1, bossPiece = false, bossPhase = "") {
    let q = pos(x, y),
      s = size(),
      // In co-op your own piece glows white; the ally is drawn by drawCoopAlly with a green rim.
      col = bossPiece ? (bossPhase === "vulnerable" ? "#53f0e4" : "#ff5577") : enemy ? hpColor(hp) : coopSession ? "#f1ffff" : "#53f0e4";
    g.save();
    // The glow scales with the cell; a wide one blurs a small piece's outline.
    g.shadowBlur = s * (bossPiece ? 0.4 : enemy ? 0.16 : 0.4);
    g.shadowColor = col;
    g.fillStyle = enemy ? col : "#f1ffff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    // Apple Symbols uses a 2048-unit em while the fixed SVG viewport is
    // 1760 units wide. These multipliers preserve the old canvas font sizes.
    if (!S.pre) drawPrePiece(t, q.x, q.y, s * (bossPiece ? 0.96 : PIECE_SCALE), enemy ? col : PLAYER_COLOR);
    else {
      g.font = "700 " + s * (bossPiece ? 0.94 : 0.62) + "px Georgia, 'Times New Roman', serif";
      g.fillText(enemy ? enemyGlyph[t] : glyph[t], q.x, q.y);
    }
    if (bossPiece) {
      g.strokeStyle = col;
      g.lineWidth = 2;
      g.strokeRect(q.x - s * 0.46, q.y - s * 0.46, s * 0.92, s * 0.92);
    }
    g.restore();
  }
  // A boss's state, health and name. Drawn after every piece, at a size that stays readable when
  // the board shrinks, and kept inside the screen.
  function drawBossPlate(e) {
    const q = pos(e.x, e.y), s = size();
    if (q.x < -s || q.x > W + s || q.y < -s || q.y > H + s) return;
    const open = e.bossPhase === "vulnerable",
      col = open ? "#53f0e4" : "#ff5577",
      unit = uiScale(),
      px = Math.max(13 * unit, s * 0.2),
      status = open ? T("공격 가능", "Attack now")
        : e.bossPhase === "sealed" ? T("봉인 " + e.seals + " · 적을 처치하세요", units(e.seals, "seal") + " · Kill enemies")
        : e.bossPhase === "sanctuary" ? T("SAFE 칸으로 이동하세요", "Move to a SAFE tile")
        : e.bossPhase === "recover" ? T("회복 중", "Recovering")
        : T("붉은 줄을 피하세요", "Avoid the red lines"),
      area = openArea();
    g.save();
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "700 " + px + "px " + TEXT_FONT;
    const w = g.measureText(status).width + px * 1.4,
      h = px * 1.7,
      x = Math.max(area.left + w / 2 + 6, Math.min(area.right - w / 2 - 6, q.x)),
      above = q.y - s * 0.56 - h / 2,
      y = Math.min(area.bottom - h / 2 - 4, above - h / 2 > area.top + 4 ? above : q.y + s * 0.98 + h / 2 + px);
    g.fillStyle = open ? "#53f0e4" : "#22091a";
    g.strokeStyle = col;
    g.lineWidth = 1.5;
    boxPath(x - w / 2, y - h / 2, w, h, 6);
    g.fill();
    g.stroke();
    g.fillStyle = open ? "#04201f" : "#ffe3e9";
    g.fillText(status, x, y);
    // One bar per point of health, then the name.
    const total = Math.max(1, e.maxHp || 1), gap = 3, full = Math.max(s * 0.94, 58 * unit), bar = (full - gap * (total - 1)) / total, top = q.y + s * 0.56;
    for (let i = 0; i < total; i++) {
      g.fillStyle = i < e.hp ? col : "#3a2338";
      g.fillRect(q.x - full / 2 + i * (bar + gap), top, bar, Math.max(4, s * 0.08));
    }
    g.font = "400 " + Math.max(13 * unit, s * 0.17) + "px " + DISPLAY_FONT;
    g.lineJoin = "round";
    g.lineWidth = 4;
    g.strokeStyle = "#08091a";
    const name = (e.bossName || "BOSS") + (e.enraged ? " · RAGE" : ""), nameY = top + Math.max(4, s * 0.08) + Math.max(13 * unit, s * 0.17) * 0.85,
      nameX = Math.max(area.left + g.measureText(name).width / 2 + 6, Math.min(area.right - g.measureText(name).width / 2 - 6, q.x));
    g.strokeText(name, nameX, nameY);
    g.fillStyle = e.enraged ? "#ffb35c" : "#fff0f4";
    g.fillText(name, nameX, nameY);
    g.restore();
  }
  function fieldItem(item, ctx = g, q = pos(item.x, item.y), s = size(), pulse = 0.78 + Math.sin(performance.now() / 180) * 0.18) {
    let data = FIELD_ITEMS[item.type];
    ctx.save();
    ctx.globalAlpha = Math.min(1, item.life / 1.3) * pulse;
    ctx.fillStyle = "#11172c";
    ctx.strokeStyle = data.color;
    ctx.shadowColor = data.color;
    ctx.shadowBlur = 18;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(q.x, q.y, s * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = data.color;
    ctx.font = "700 " + s * 0.31 + "px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(data.icon, q.x, q.y + s * 0.01);
    ctx.restore();
  }
  function enemyBadge(enemy, protectedSet) {
    const q = pos(enemy.x, enemy.y), s = size();
    if (q.x < -s || q.x > W + s || q.y < -s || q.y > H + s) return;
    if (protectedSet.has(enemy)) EnemyTraitIcons.drawProtection(g, q.x, q.y, s * 0.7);
    EnemyTraitIcons.layout(q.x, q.y, s, EnemyTraits.traitsOf(enemy)).forEach((badge) =>
      EnemyTraitIcons.draw(g, badge.x, badge.y, badge.size, badge.id, enemy.splitsLeft));
  }
  function inspectEnemy(enemy) {
    const traits = EnemyTraits.traitsOf(enemy);
    if (!traits.length) return;
    closeHeldTrait();
    ui.heldName.textContent = traits.map((id) => EnemyTraits.definitions[id].name).join(" · ") + T(" · 적 특성", " · Enemy trait");
    ui.heldCopy.textContent = traits.map((id) => {
      const data = EnemyTraits.definitions[id];
      return (traits.length > 1 ? data.name + "\n" : "") + data.desc;
    }).join("\n\n") + (traits.includes("split") ? "\n\n" + T("남은 분열: " + enemy.splitsLeft + "회", "Splits left: " + enemy.splitsLeft) : "");
    ui.heldDetails.dataset.level = "1";
    ui.heldDetails.classList.remove("hidden");
  }
  // Cells a void dash has closed. They look like holes and fade on their last turn.
  function drawScars(enemies, wave) {
    let s = size();
    enemies.find((e) => e.boss)?.scars?.forEach((cell) => {
      let q = pos(cell.x, cell.y), left = cell.until - wave;
      g.save();
      g.globalAlpha = left <= 1 ? 0.5 : 1;
      g.fillStyle = "#05030d";
      g.fillRect(q.x - s * 0.46, q.y - s * 0.46, s * 0.92, s * 0.92);
      g.strokeStyle = "#c084fc";
      g.lineWidth = 2;
      g.strokeRect(q.x - s * 0.4, q.y - s * 0.4, s * 0.8, s * 0.8);
      g.beginPath();
      g.moveTo(q.x - s * 0.22, q.y - s * 0.22);
      g.lineTo(q.x + s * 0.22, q.y + s * 0.22);
      g.moveTo(q.x + s * 0.22, q.y - s * 0.22);
      g.lineTo(q.x - s * 0.22, q.y + s * 0.22);
      g.stroke();
      g.restore();
    });
  }
  // Where a dash ends: an arrowhead, or a gold cross where a charge will crash.
  function drawBossDash(e) {
    let { cells, crash } = bossDash(e), [dx, dy] = bossDashStep(e), end = crash || cells.at(-1), s = size(), q = pos(end.x, end.y), r = s * 0.3;
    g.globalAlpha = 0.95;
    g.lineWidth = Math.max(3, s * 0.09);
    g.strokeStyle = crash ? "#ffd166" : "#ff5577";
    g.shadowColor = g.strokeStyle;
    g.shadowBlur = 14;
    g.translate(q.x, q.y);
    g.beginPath();
    if (crash) {
      g.moveTo(-r, -r);
      g.lineTo(r, r);
      g.moveTo(r, -r);
      g.lineTo(-r, r);
    } else {
      g.rotate(Math.atan2(dy, dx));
      g.moveTo(-r, -r);
      g.lineTo(r * 0.6, 0);
      g.lineTo(-r, r);
    }
    g.stroke();
  }
  function drawEmbers(hazards) {
    const s = size();
    hazards.forEach((hazard) => {
      const q = pos(hazard.x, hazard.y);
      if (q.x < -s || q.x > W + s || q.y < -s || q.y > H + s) return;
      g.save();
      g.fillStyle = "#ff732c35";
      g.strokeStyle = "#ff9f43";
      g.lineWidth = 2;
      g.fillRect(q.x - s * 0.44, q.y - s * 0.44, s * 0.88, s * 0.88);
      g.strokeRect(q.x - s * 0.44, q.y - s * 0.44, s * 0.88, s * 0.88);
      g.beginPath();
      g.moveTo(q.x - s * 0.28, q.y - s * 0.28);g.lineTo(q.x + s * 0.28, q.y + s * 0.28);
      g.moveTo(q.x + s * 0.28, q.y - s * 0.28);g.lineTo(q.x - s * 0.28, q.y + s * 0.28);
      g.stroke();
      g.restore();
      EnemyTraitIcons.draw(g, q.x, q.y, Math.max(16, Math.min(24, s * 0.3)), "ember");
    });
  }
  // The board area nothing covers, in canvas pixels.
  function openArea() {
    return { left: boardInset.side, right: W - boardInset.side, top: boardInset.top, bottom: H - boardInset.bottom };
  }
  function edgeMoveTargets() {
    if (S.phase !== "player") return [];
    const area = openArea(), reach = Math.min(18, size() * 0.3);
    return shownMoves()
      .map((m) => {
        let q = pos(m.x, m.y);
        if (q.x >= area.left + reach && q.x <= area.right - reach && q.y >= area.top + reach && q.y <= area.bottom - reach) return null;
        let dx = q.x - W / 2,
          dy = q.y - H / 2,
          fit = (d, low, high) => (d < 0 ? low : high) / Math.max(1, Math.abs(d)),
          scale = Math.min(fit(dx, W / 2 - area.left - 20, area.right - W / 2 - 20), fit(dy, H / 2 - area.top - 20, area.bottom - H / 2 - 20));
        return { m, x: W / 2 + dx * scale, y: H / 2 + dy * scale, angle: Math.atan2(dy, dx) };
      })
      .filter(Boolean);
  }
  // Slides the view until the farthest move behind an edge arrow is on screen. Several moves can
  // share one arrow, and a landing cell has to be seen before it is chosen.
  function peekToward(target) {
    const s = size(),
      area = openArea(),
      from = (coopSession && coopSession.roster[coopSession.focus]) || S.player,
      far = edgeMoveTargets()
        .filter((other) => Math.hypot(other.x - target.x, other.y - target.y) < 30)
        .map((other) => other.m)
        .sort((a, b) => dist(b, from) - dist(a, from))[0],
      shift = (d, low, high) => (d > high ? Math.ceil(d - high) : d < low ? Math.floor(d - low) : 0);
    // Cells slide under the finger until the view settles; a second tap must not land on one.
    peekSettles = performance.now() + 500;
    peekedFrom = from.x + "," + from.y;
    peek = {
      x: shift(far.x - from.x, (area.left - W / 2) / s + 0.6, (area.right - W / 2) / s - 0.6),
      y: shift(far.y - from.y, (area.top - H / 2) / s + 0.6, (area.bottom - H / 2) / s - 0.6),
    };
  }
  function edgeEnemyTargets() {
    if (!S.showOffscreenIndicators) return [];
    let unit = uiScale(),
      margin = 42 * unit,
      candidates = S.enemies
        .map((e) => {
          let q = pos(e.x, e.y),
            offscreen = q.x < 0 || q.x > W || q.y < 0 || q.y > H;
          if (!offscreen) return null;
          let step = e.boss ? null : toward(e),
            danger = e.boss ? e.bossPhase !== "sanctuary" && bossHits(e) : step.x === S.player.x && step.y === S.player.y;
          return { e, q, danger, distance: dist(e, S.player) };
        })
        .filter(Boolean)
        .sort((a, b) => Number(b.e.boss) - Number(a.e.boss) || a.distance - b.distance)
        .slice(0, 3);
    return candidates.map((target, index) => {
      let dx = target.q.x - W / 2,
        dy = target.q.y - H / 2,
        scale = Math.min((W / 2 - margin) / Math.max(1, Math.abs(dx)), (H / 2 - margin) / Math.max(1, Math.abs(dy))),
        angle = Math.atan2(dy, dx),
        offset = (index - (candidates.length - 1) / 2) * 42 * unit,
        x = W / 2 + dx * scale - Math.sin(angle) * offset,
        y = H / 2 + dy * scale + Math.cos(angle) * offset;
      return { ...target, x: Math.max(margin, Math.min(W - margin, x)), y: Math.max(margin, Math.min(H - margin, y)), angle };
    });
  }
  // Header for the replay: which beat, how the run ended, and a legend whose
  // line samples match the trails drawn on the board.
  function drawRewindHeader(replay, snapshot) {
    let unit = uiScale();
    g.save();
    g.scale(unit, unit);
    drawRewindHeaderAt(replay, snapshot, W / unit);
    g.restore();
  }
  // W here is the header's own width, already divided by the UI scale.
  function drawRewindHeaderAt(replay, snapshot, W) {
    let top = 14,
      height = 92,
      cardW = Math.min(W - 32, 460),
      left = (W - cardW) / 2,
      inner = Math.max(120, cardW - 40),
      fit = (text, font, px) => {
        g.font = font.replace("{px}", px);
        let width = g.measureText(text).width;
        if (width > inner) g.font = font.replace("{px}", Math.max(12, Math.floor((px * inner) / width)));
      };
    g.save();
    boxPath(left, top, cardW, height, 10);
    g.fillStyle = "#0d1026f2";
    g.fill();
    g.strokeStyle = "#ff8da566";
    g.lineWidth = 1;
    g.stroke();
    g.textAlign = "center";
    g.textBaseline = "middle";
    // "◆ REWIND" tag, the diamond drawn so it matches the dock's beat markers.
    g.font = "400 13px " + DISPLAY_FONT;
    let tag = "REWIND",
      tagW = g.measureText(tag).width,
      tagX = W / 2 + 7;
    g.fillStyle = "#ff8da5";
    g.fillText(tag, tagX, top + 19);
    g.save();
    g.translate(tagX - tagW / 2 - 10, top + 19);
    g.rotate(Math.PI / 4);
    g.fillStyle = "#ff5577";
    g.fillRect(-3.5, -3.5, 7, 7);
    g.restore();
    fit(sceneLabel(snapshot), "700 {px}px 'Gowun Batang', serif", 18);
    g.fillStyle = "#eff4ff";
    g.fillText(sceneLabel(snapshot), W / 2, top + 45);
    // Legend: "━ 내 이동   ┄ 적 이동", each with its own line sample.
    g.font = "700 12px 'Gowun Batang', serif";
    let sample = 22,
      gapIn = 6,
      gapOut = 22,
      mine = T("내 이동", "My moves"),
      theirs = T("적 이동", "Enemy moves"),
      total = sample * 2 + gapIn * 2 + gapOut + g.measureText(mine).width + g.measureText(theirs).width,
      x = W / 2 - total / 2,
      y = top + 72;
    g.textAlign = "left";
    g.lineCap = "round";
    g.strokeStyle = "#53f0e4";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + sample, y);
    g.stroke();
    x += sample + gapIn;
    g.fillStyle = "#9beee9";
    g.fillText(mine, x, y);
    x += g.measureText(mine).width + gapOut;
    g.strokeStyle = "#ff5577";
    g.lineWidth = 2.5;
    g.setLineDash([5, 4]);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + sample, y);
    g.stroke();
    g.setLineDash([]);
    x += sample + gapIn;
    g.fillStyle = "#ffb4c5";
    g.fillText(theirs, x, y);
    g.restore();
  }
  // On the checkmate beat the killer stands on the player's square, so the player's piece lies
  // tipped over beside it, as a beaten king does.
  function drawToppled(player) {
    const q = pos(player.x, player.y), s = size();
    g.save();
    g.translate(q.x + s * 0.72, q.y + s * 0.26);
    g.rotate(Math.PI * 0.44);
    g.shadowColor = "#08091a";
    g.shadowBlur = 10;
    g.textAlign = "center";
    g.textBaseline = "middle";
    drawPrePiece(player.piece, 0, 0, s * PIECE_SCALE, PLAYER_COLOR);
    g.restore();
  }
  // Every enemy's last move in one stroke, so the glow is blurred once and not once per enemy.
  function strokeEnemyTrail(trail) {
    g.beginPath();
    trail.forEach((move) => {
      const from = pos(move.x1, move.y1), to = pos(move.x2, move.y2), via = move.via && pos(move.via.x, move.via.y);
      g.moveTo(from.x, from.y);
      if (via) g.lineTo(via.x, via.y);
      g.lineTo(to.x, to.y);
    });
    g.stroke();
  }
  function drawRewind() {
    let replay = S.rewind,
      snapshot = replay && S.rewindHistory[replay.index];
    if (!snapshot) return;
    let savedCamera = S.camera;
    S.camera = { x: snapshot.player.x, y: snapshot.player.y };
    g.clearRect(0, 0, W, H);
    let s = size();
    drawBackdrop(s);
    snapshot.terrain.forEach((tile) => terrainTile(tile));
    drawScars(snapshot.enemies, snapshot.wave);
    // Each snapshot preserves the movement that led into this board state.
    // Player paths stay solid cyan; every enemy move in the beat stays red and dashed.
    if (snapshot.trail?.length) {
      g.save();
      g.strokeStyle = "#53f0e4";
      g.shadowColor = "#53f0e4";
      g.shadowBlur = 18;
      g.lineWidth = 5;
      g.lineJoin = "round";
      g.lineCap = "round";
      g.beginPath();
      let first = pos(snapshot.trail[0].x1, snapshot.trail[0].y1);
      g.moveTo(first.x, first.y);
      snapshot.trail.forEach((trail) => {
        if (trail.via) {
          let via = pos(trail.via.x, trail.via.y);
          g.lineTo(via.x, via.y);
        }
        let end = pos(trail.x2, trail.y2);
        g.lineTo(end.x, end.y);
      });
      g.stroke();
      g.restore();
    }
    if (snapshot.enemyTrail?.length) {
      g.save();
      g.strokeStyle = "#ff5577";
      g.shadowColor = "#ff315d";
      g.shadowBlur = 12;
      g.globalAlpha = 0.82;
      g.lineWidth = 2.5;
      g.lineCap = "round";
      g.setLineDash([7, 7]);
      strokeEnemyTrail(snapshot.enemyTrail);
      g.restore();
    }
    snapshot.items.forEach((item) => fieldItem(item));
    drawEmbers(snapshot.emberHazards || []);
    const captured = snapshot.enemies.some((enemy) => enemy.x === snapshot.player.x && enemy.y === snapshot.player.y);
    snapshot.enemies.forEach((enemy) => piece(enemy.x, enemy.y, enemy.type, true, enemy.hp || 1, enemy.boss, enemy.bossPhase));
    const protectedReplay = EnemyTraits.protectedEnemies(snapshot.enemies);
    snapshot.enemies.forEach((enemy) => enemyBadge(enemy, protectedReplay));
    const bossThen = snapshot.enemies.find((enemy) => enemy.boss);
    if (bossThen) drawBossPlate(bossThen);
    if (captured) drawToppled(snapshot.player);
    else piece(snapshot.player.x, snapshot.player.y, snapshot.player.piece);
    drawRewindHeader(replay, snapshot);
    S.camera = savedCamera;
  }
  function draw() {
    if (S.phase === "rewind") {
      drawRewind();
      return;
    }
    g.clearRect(0, 0, W, H);
    let s = size();
    drawBackdrop(s);
    S.terrain.forEach((tile) => terrainTile(tile));
    drawScars(S.enemies, S.wave);
    drawEmbers(S.emberHazards);
    let activeBoss = boss();
    if (activeBoss?.bossAxis && ["telegraph", "sealed"].includes(activeBoss.bossPhase)) {
      let q = pos(activeBoss.x, activeBoss.y),
        span = Math.max(W, H) * 1.5;
      g.save();
      g.strokeStyle = "#ff5577";
      g.shadowColor = "#ff315d";
      g.setLineDash([]);
      [activeBoss.bossAxis, activeBoss.rageAxis].filter(Boolean).forEach((axis, index) => {
        let pulse = (0.66 + Math.sin(performance.now() / 130) * 0.16) * (index ? 0.8 : 1);
        g.beginPath();
        if (!index && activeBoss.gimmick === "charge") {
          let { cells, crash } = bossDash(activeBoss), end = crash || cells.at(-1), to = pos(end.x, end.y);
          g.moveTo(q.x, q.y);
          g.lineTo(to.x, to.y);
        } else if (axis === "row") {
          g.moveTo(0, q.y);
          g.lineTo(W, q.y);
        } else if (axis === "column") {
          g.moveTo(q.x, 0);
          g.lineTo(q.x, H);
        } else if (axis === "diagDown") {
          g.moveTo(q.x - span, q.y - span);
          g.lineTo(q.x + span, q.y + span);
        } else {
          g.moveTo(q.x - span, q.y + span);
          g.lineTo(q.x + span, q.y - span);
        }
        // Boss telegraphs are solid red danger lanes, deliberately distinct
        // from the red dashed lines that represent enemy movement history.
        g.globalAlpha = pulse * 0.18;
        g.strokeStyle = "#ff5577";
        g.shadowBlur = 0;
        g.lineWidth = Math.max(16, s * 0.48);
        g.stroke();
        g.globalAlpha = pulse;
        g.shadowColor = "#ff315d";
        g.shadowBlur = 18;
        g.lineWidth = Math.max(3, s * 0.09);
        g.stroke();
      });
      if (activeBoss.bossPhase === "telegraph") drawBossDash(activeBoss);
      g.restore();
    }
    if (S.showEnemyTrail && S.enemyTrail.length) {
      g.save();
      g.globalAlpha = 0.52;
      g.strokeStyle = "#ff5577";
      g.shadowColor = "#ff315d";
      g.shadowBlur = 10;
      g.lineWidth = 2;
      g.lineCap = "round";
      g.setLineDash([5, 6]);
      strokeEnemyTrail(S.enemyTrail);
      g.restore();
    }
    if (S.trail.length) {
      let col = S.chain ? COMBO_COLORS[(S.chain - 1) % COMBO_COLORS.length] : "#53f0e4";
      g.save();
      g.strokeStyle = col;
      g.shadowColor = col;
      g.shadowBlur = 18;
      g.lineWidth = 5;
      g.lineJoin = "round";
      g.lineCap = "round";
      g.beginPath();
      let a = pos(S.trail[0].x1, S.trail[0].y1);
      g.moveTo(a.x, a.y);
      let previousTrail=null;
      S.trail.forEach((t) => {
        if(coopSession&&previousTrail&&(previousTrail.x2!==t.x1||previousTrail.y2!==t.y1)){
          const start=pos(t.x1,t.y1);g.moveTo(start.x,start.y);
        }
        let b = pos(t.x2, t.y2);
        if (t.via) {
          let v = pos(t.via.x, t.via.y);
          g.lineTo(v.x, v.y);
        }
        g.lineTo(b.x, b.y);
        previousTrail=t;
      });
      g.stroke();
      g.restore();
    }
    S.effects.forEach((f) => {
      let q = pos(f.x, f.y),
        t = 1 - f.life / f.max;
      g.save();
      g.globalAlpha = Math.max(0, f.life / f.max);
      g.lineCap = "round";
      if (f.type === "enemyHeal") {
        const target = pos(f.x2, f.y2);
        g.strokeStyle = "#6ee7b7";
        g.lineWidth = 2;
        g.beginPath();g.moveTo(q.x, q.y);g.lineTo(target.x, target.y);g.stroke();
        EnemyTraitIcons.draw(g, target.x, target.y - s * 0.25, Math.min(24, s * 0.34), "healer");
      } else if (f.type === "hiddenGrowth") {
        const mastered = f.kind === "mastery" || f.kind === "masterStrike";
        g.globalAlpha *= 0.65;
        g.translate(q.x, q.y);
        g.strokeStyle = f.color;
        g.shadowColor = f.color;
        g.shadowBlur = 12;
        g.lineWidth = mastered ? 2.5 : 1.8;
        g.setLineDash([]);
        const radius = s * (0.3 + t * (mastered ? 1.8 : 1.2));
        g.beginPath();
        const points = mastered ? 8 : 6;
        for (let i = 0; i <= points; i++) {
          const angle = i * Math.PI * 2 / points + t * (mastered ? 0.45 : -0.4);
          const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
          if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.stroke();
        if (mastered) {
          g.beginPath();
          g.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
          g.stroke();
        }
      } else if (f.type === "shockwave") {
        g.strokeStyle = "#c274ff";
        g.shadowColor = "#c274ff";
        g.shadowBlur = 18;
        g.lineWidth = 4 * (1 - t) + 1;
        g.beginPath();
        g.arc(q.x, q.y, s * (0.18 + t * 1.35), 0, Math.PI * 2);
        g.stroke();
      } else if (f.type === "magnet") {
        g.strokeStyle = "#62d8ff";
        g.shadowColor = "#62d8ff";
        g.shadowBlur = 16;
        g.lineWidth = 2;
        g.setLineDash([7, 5]);
        g.beginPath();
        g.arc(q.x, q.y, s * (0.45 + t * 1.65), -t * 7, Math.PI * 2 - t * 7);
        g.stroke();
      } else if (f.type === "royal") {
        g.strokeStyle = "#ffd166";
        g.shadowColor = "#ffd166";
        g.shadowBlur = 14;
        g.lineWidth = 2.5;
        g.translate(q.x, q.y);
        g.rotate(t * Math.PI / 2);
        g.strokeRect(-s * (0.22 + t * 0.34), -s * (0.22 + t * 0.34), s * (0.44 + t * 0.68), s * (0.44 + t * 0.68));
      } else if (f.type === "stride") {
        g.strokeStyle = "#53f0e4";
        g.shadowColor = "#53f0e4";
        g.shadowBlur = 14;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(q.x - f.dx * s * (0.15 + t * 1.4), q.y - f.dy * s * (0.15 + t * 1.4));
        g.lineTo(q.x + f.dx * s * 0.18, q.y + f.dy * s * 0.18);
        g.stroke();
      } else if (f.type === "spark") {
        g.strokeStyle = "#fff3a3";
        g.shadowColor = "#ffd166";
        g.shadowBlur = 18;
        g.lineWidth = 2;
        // One stroke for all eight rays: every stroke blurs its own glow, which is the slow part.
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          let a = (i * Math.PI) / 4 + t * 0.5;
          g.moveTo(q.x, q.y);
          g.lineTo(q.x + Math.cos(a) * s * (0.25 + t * 0.7), q.y + Math.sin(a) * s * (0.25 + t * 0.7));
        }
        g.stroke();
      } else if (["echo", "fork", "cross"].includes(f.type)) {
        let end = pos(f.x2, f.y2);
        let colors = f.type === "fork" ? ["#6ee7ff", "#4b8dff"] : f.type === "cross" ? ["#ffd166", "#ff9f43"] : ["#ff8df5", "#ff4dff"];
        g.strokeStyle = colors[0];
        g.shadowColor = colors[1];
        g.shadowBlur = 20;
        g.lineWidth = 5 * (1 - t) + 1;
        g.beginPath();
        g.moveTo(q.x, q.y);
        if (f.via) {
          let via = pos(f.via.x, f.via.y);
          g.lineTo(via.x, via.y);
        }
        g.lineTo(end.x, end.y);
        g.stroke();
      } else if (f.type === "slip") {
        g.strokeStyle = "#53f0e4";
        g.shadowColor = "#53f0e4";
        g.shadowBlur = 16;
        g.lineWidth = 2.5;
        g.setLineDash([4, 5]);
        g.beginPath();
        g.arc(q.x, q.y, s * (0.34 + t * 1.2), 0, Math.PI * 2);
        g.stroke();
      }
      g.restore();
    });
    // While the partner plans, show their moves (to suggest) instead of this player's own.
    (coopSession?.hintMoves?.length ? [] : S.moves).forEach((m) => {
      let q = pos(m.x, m.y),
        bossTarget = S.enemies.some(
          (e) => e.boss && e.bossPhase === "vulnerable" && e.x === m.x && e.y === m.y,
        ),
        safeTarget = activeBoss?.bossPhase === "sanctuary" && activeBoss.safeCells?.some((cell) => cell.x === m.x && cell.y === m.y),
        sanctuaryUnsafe = activeBoss?.bossPhase === "sanctuary" && !safeTarget,
        active = coopSession ? coopSession.interactive : S.phase === "player",
        a = active
          ? 0.2 + 0.19 * Math.sin(performance.now() / 100) + S.flash * 0.35
          : 0.07;
      g.fillStyle = safeTarget ? "rgba(83,240,228," + Math.min(0.76, a + 0.24) + ")" : sanctuaryUnsafe ? "rgba(255,49,93," + Math.min(0.65, a + 0.18) + ")" : bossTarget ? "rgba(255,209,102," + Math.min(0.9, a + 0.25) + ")" : "rgba(83,240,228," + a + ")";
      g.fillRect(q.x - s * 0.42, q.y - s * 0.42, s * 0.84, s * 0.84);
      g.strokeStyle = safeTarget ? "#7ff8ef" : sanctuaryUnsafe ? "#ff5577" : bossTarget ? "#ffd166" : active ? "#53f0e4" : "#53f0e466";
      g.lineWidth = safeTarget ? 3 : active ? 2 : 1;
      g.strokeRect(q.x - s * 0.42, q.y - s * 0.42, s * 0.84, s * 0.84);
      if (safeTarget) {
        g.save();
        g.strokeStyle = "#efffff";
        g.shadowColor = "#53f0e4";
        g.shadowBlur = 12;
        g.lineWidth = 1.5;
        let gold = activeBoss.anchors?.some((cell) => cell.slot === playerSlot() && cell.x === m.x && cell.y === m.y);
        if (gold) {
          g.fillStyle = "#ffd166";
          g.shadowColor = "#ffd166";
          g.fillRect(q.x - s * 0.19, q.y - s * 0.19, s * 0.38, s * 0.38);
        }
        g.strokeRect(q.x - s * 0.19, q.y - s * 0.19, s * 0.38, s * 0.38);
        g.restore();
      }
    });
    // Off-screen moves stay selectable through a directional edge control,
    // keeping the board at a stable, readable scale.
    edgeMoveTargets().forEach((target) => {
      g.save();
      g.translate(target.x, target.y);
      g.rotate(target.angle);
      g.fillStyle = "#53f0e4";
      g.shadowColor = "#53f0e4";
      g.shadowBlur = 14;
      g.beginPath();
      g.moveTo(10, 0);
      g.lineTo(-6, -7);
      g.lineTo(-6, 7);
      g.closePath();
      g.fill();
      g.restore();
    });
    edgeEnemyTargets().forEach((target) => {
      // Marker art is drawn at 1x around its point, then grown with the UI scale.
      let unit = uiScale();
      g.save();
      g.translate(target.x, target.y);
      g.scale(unit, unit);
      g.translate(-target.x, -target.y);
      let e = target.e,
        pulse = target.danger ? 0.62 + Math.sin(performance.now() / 95) * 0.38 : 1,
        color = target.danger ? "#ff315d" : e.boss ? "#ffd166" : hpColor(e.hp || 1),
        icon = enemyGlyph[e.type];
      g.save();
      g.globalAlpha = pulse;
      g.translate(target.x, target.y);
      g.rotate(target.angle);
      g.fillStyle = color;
      g.shadowColor = color;
      g.shadowBlur = target.danger ? 24 : 14;
      g.beginPath();
      g.moveTo(20, 0);
      g.lineTo(10, -5);
      g.lineTo(10, 5);
      g.closePath();
      g.fill();
      g.restore();
      g.save();
      g.globalAlpha = pulse;
      g.fillStyle = "#0d1330";
      g.strokeStyle = color;
      g.shadowColor = color;
      g.shadowBlur = target.danger ? 22 : 12;
      g.lineWidth = e.boss ? 3 : 2;
      g.beginPath();
      g.arc(target.x, target.y, e.boss ? 12 : 9, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = color;
      g.textAlign = "center";
      g.textBaseline = "middle";
      if (!S.pre) drawPrePiece(e.type, target.x, target.y + 1, e.boss ? 21 : 15, color);
      else {
        g.font = "700 " + (e.boss ? 17 : 13) + "px Georgia, serif";
        g.fillText(icon, target.x, target.y + 1);
      }
      if (e.boss || target.danger) {
        g.font = "400 10px " + DISPLAY_FONT;
        g.fillText(target.danger ? "CHECK!" : "BOSS", target.x, target.y - (e.boss ? 21 : 18));
      }
      g.restore();
      g.restore();
      // Badges follow the board's cell size, so they stay outside the UI scale.
      EnemyTraitIcons.layout(target.x, target.y, size(), EnemyTraits.traitsOf(e), {edge: true}).forEach((badge) =>
        EnemyTraitIcons.draw(g, badge.x, badge.y, badge.size, badge.id, e.splitsLeft));
    });
    if (S.phase === "captured") piece(S.player.x, S.player.y, S.player.piece);
    S.items.forEach((item) => fieldItem(item));
    S.enemies.forEach((e) => piece(e.x, e.y, e.type, true, e.hp || 1, e.boss, e.bossPhase));
    const protectedLive = EnemyTraits.protectedEnemies(S.enemies);
    S.enemies.forEach((enemy) => enemyBadge(enemy, protectedLive));
    if (activeBoss) drawBossPlate(activeBoss);
    if (!["dead", "captured"].includes(S.phase) && (!coopSession || S.player.alive)) piece(S.player.x, S.player.y, S.player.piece);
    if (coopSession) {
      drawCoopHint();
      drawCoopAlly();
      if(coopSession.replaying)for(const [i,p] of coopSession.roster.entries())if(!p.alive){
        const q=pos(p.x,p.y),r=size()*.2;g.save();g.strokeStyle="#ff5577";g.lineWidth=3;
        g.beginPath();g.moveTo(q.x-r,q.y-r);g.lineTo(q.x+r,q.y+r);g.moveTo(q.x+r,q.y-r);g.lineTo(q.x-r,q.y+r);g.stroke();
        g.fillStyle="#ffb6c8";g.font="12px 'Gowun Batang'";g.textAlign="center";g.fillText("P"+(i+1),q.x,q.y-r-6);g.restore();
      }
    }
    if (S.phase === "dead") {
      let q = pos(S.player.x, S.player.y),
        t = 1 - S.death / 1.1;
      g.save();
      g.globalAlpha = 1 - t;
      g.fillStyle = "#f5efff";
      g.textAlign = "center";
      g.textBaseline = "middle";
      if (!S.pre) drawPrePiece(S.player.piece, q.x, q.y, s * 0.52, PLAYER_COLOR);
      else {
        g.font = "700 " + s * 0.45 + "px 'Gowun Batang', serif";
        g.fillText(glyph[S.player.piece], q.x, q.y);
      }
      g.globalAlpha = 1;
      g.strokeStyle = "#ff315d";
      g.lineWidth = 5 * (1 - t) + 1;
      g.shadowBlur = 28;
      g.shadowColor = "#ff315d";
      g.beginPath();
      g.arc(q.x, q.y, s * (0.25 + t * 1.9), 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
    S.particles.forEach((p) => {
      let q = pos(p.x, p.y),
        z = p.size || 4;
      g.save();
      g.globalAlpha = Math.max(0, p.life * 2);
      g.fillStyle = p.color;
      if (p.shard) {
        g.translate(q.x, q.y);
        g.rotate(p.angle || 0);
        g.fillRect(-z / 2, -z / 4, z, z / 2);
      } else if (p.metal) {
        g.translate(q.x, q.y);
        g.rotate(p.angle || 0);
        g.fillRect(-z / 2, -Math.max(1, z * 0.11), z, Math.max(2, z * 0.22));
      } else g.fillRect(q.x - z / 2, q.y - z / 2, z, z);
      g.restore();
    });
    g.globalAlpha = 1;
  }
  function advanceDifficultyClock(now = performance.now()) {
    const active = S.running && !document.hidden && !coopSession?.paused && ["player", "enemy"].includes(S.phase);
    if (active && S.difficultyClockActive && Number.isFinite(now) && now >= S.difficultyClockAt)
      S.elapsedPlaySeconds += (now - S.difficultyClockAt) / 1000;
    S.difficultyClockAt = now;
    S.difficultyClockActive = active;
    const minute = Math.floor(S.elapsedPlaySeconds / 60);
    if (minute !== S.difficultyMinute) {
      S.difficultyMinute = minute;
      $("#devTime").textContent = T("+5분 (" + minute + "분)", "+5 min (" + minute + " min)");
    }
  }
  const COOP_ALLY_COLOR = "#5dff9a";
  // The partner's moves while they plan, and the cell one player suggested to the other.
  function drawCoopHint() {
    const s = size(), hint = coopSession.hint;
    g.save();
    coopSession.hintMoves.forEach((m) => {
      const q = pos(m.x, m.y);
      g.strokeStyle = COOP_ALLY_COLOR;
      g.globalAlpha = 0.45;
      g.lineWidth = 1.5;
      g.setLineDash([5, 4]);
      g.strokeRect(q.x - s * 0.4, q.y - s * 0.4, s * 0.8, s * 0.8);
    });
    g.setLineDash([]);
    if (hint) {
      const q = pos(hint.x, hint.y), mine = hint.slot === coopSession.view, pulse = 0.5 + 0.5 * Math.sin(performance.now() / 160);
      g.globalAlpha = 1;
      g.fillStyle = "rgba(255,209,102," + (0.16 + 0.14 * pulse) + ")";
      g.fillRect(q.x - s * 0.42, q.y - s * 0.42, s * 0.84, s * 0.84);
      g.strokeStyle = "#ffd166";
      g.shadowColor = "#ffd166";
      g.shadowBlur = 10 + 8 * pulse;
      g.lineWidth = 3;
      g.strokeRect(q.x - s * 0.42, q.y - s * 0.42, s * 0.84, s * 0.84);
      g.shadowBlur = 0;
      g.fillStyle = "#ffd166";
      g.font = "700 " + Math.max(11, s * 0.17) + "px 'Gowun Batang', serif";
      g.textAlign = "center";
      g.textBaseline = "bottom";
      g.fillText(mine ? T("내 추천", "My pick") : "P" + (hint.slot + 1) + T(" 추천", "’s pick"), q.x, q.y - s * 0.44);
    }
    g.restore();
  }
  function drawCoopAlly() {
    const allyIndex=1-coopSession.view,ally = coopSession.roster[allyIndex];
    if (!ally) return;
    const q=pos(ally.x,ally.y), s=size(), onScreen=q.x>30&&q.x<W-30&&q.y>75&&q.y<H-30;
    g.save();
    const color=COOP_ALLY_COLOR,label="P"+(allyIndex+1);
    // Pin: a dashed line marks the cells whose enemies cannot move this turn.
    const me=coopSession.roster[coopSession.view],pin=me?.alive&&TraitSystem.coopRule(me.traits,me.traitLevels,"pin",me.mastered);
    const dx=ally.x-(me?.x||0),dy=ally.y-(me?.y||0),span=Math.max(Math.abs(dx),Math.abs(dy));
    if(pin&&span>=2&&span<=pin.reach&&(dx===0||dy===0||Math.abs(dx)===Math.abs(dy))){
      const a=pos(me.x,me.y);
      g.save();g.strokeStyle="#ffd166";g.globalAlpha=.75;g.lineWidth=3;g.setLineDash([8,6]);
      g.beginPath();g.moveTo(a.x,a.y);g.lineTo(q.x,q.y);g.stroke();g.restore();
    }
    // A fallen ally leaves a marker that positional team traits still use.
    if (!ally.alive) {
      if (me?.alive && onScreen && me.traits.some((id) => TraitSystem.byId[id]?.base.coop)) {
        g.strokeStyle=color;g.globalAlpha=.55;g.lineWidth=2;g.setLineDash([4,4]);
        g.beginPath();g.arc(q.x,q.y,s*.32,0,Math.PI*2);g.stroke();g.setLineDash([]);
        g.font="bold 11px 'Gowun Batang'";g.textAlign="center";g.textBaseline="middle";g.fillStyle=color;g.fillText(label,q.x,q.y);
      }
      g.restore();
      return;
    }
    g.shadowColor=color;g.shadowBlur=30;
    if (onScreen) {
      // A white piece over a slightly larger green one reads as a green rim.
      drawPrePiece(ally.piece,q.x,q.y,s*(PIECE_SCALE+.08),color);
      g.shadowBlur=0;drawPrePiece(ally.piece,q.x,q.y,s*PIECE_SCALE,"#f1ffff");g.shadowBlur=30;
      g.font="bold 11px 'Gowun Batang'";g.textAlign="center";g.textBaseline="bottom";g.fillStyle=color;
      g.fillText(label,q.x,q.y-s*.38);
    }
    else {
      const dx=q.x-W/2,dy=q.y-H/2,scale=Math.min(Math.max(16,W/2-32)/Math.max(1,Math.abs(dx)),Math.max(16,H/2-80)/Math.max(1,Math.abs(dy)));
      const x=W/2+dx*scale,y=H/2+dy*scale,angle=Math.atan2(dy,dx);
      g.shadowBlur=14;g.fillStyle="#0d1330";g.strokeStyle=color;g.lineWidth=2;
      g.beginPath();g.arc(x,y,13,0,Math.PI*2);g.fill();g.stroke();
      g.font="bold 11px 'Gowun Batang'";g.textAlign="center";g.textBaseline="middle";g.fillStyle=color;g.fillText(label,x,y);
      g.translate(x,y);g.rotate(angle);g.beginPath();g.moveTo(25,0);g.lineTo(17,-5);g.lineTo(17,5);g.closePath();g.fill();
    }
    g.restore();
  }
  // How long the last drawing may stay, in ms. While nothing moves only slow pulses change,
  // so the board does not need the screen's full rate. 4 ms less than the frame keeps the rhythm even.
  function frameGap() {
    if (!S.running) return ui.start.classList.contains("hidden") ? 0 : 500; // the key art covers the board
    if (!cameraResting || S.autoPlay || S.particles.length || S.effects.length || S.flash > 0) return 0;
    if (["player", "rewind"].includes(S.phase)) return 1000 / 30 - 4;
    return ["upgrade", "risk"].includes(S.phase) ? 1000 / 15 - 4 : 0; // behind a window
  }
  function tick(now) {
    if (coopSession?.suspended) {last=now;requestAnimationFrame(tick);return;}
    if (coopSession?.replaying) {last=now;draw();requestAnimationFrame(tick);return;}
    advanceDifficultyClock(now);
    let dt = Math.min(0.05, (now - last) / 1000 || 0) * S.devSpeed;
    last = now;
    renderStatusChips();
    if (S.running) {
      advanceGrowthNotice(dt);
      const cameraTarget=coopSession ? coopSession.roster[coopSession.focus] || S.player : S.player;
      const watched = cameraTarget.x + "," + cameraTarget.y;
      if (watched !== peekedFrom) { peekedFrom = watched; peek = { x: 0, y: 0 }; }
      // The last fraction of a pixel is skipped, so the camera comes to rest and the board can be reused.
      const glide = (from, to) => (Math.abs(to - from) < 0.002 ? to : from + (to - from) * Math.min(1, dt * 8)), { x: cameraX, y: cameraY } = S.camera;
      S.camera.x = glide(cameraX, cameraTarget.x + peek.x);
      S.camera.y = glide(cameraY, cameraTarget.y + peek.y);
      cameraResting = S.camera.x === cameraX && S.camera.y === cameraY;
      S.flash = Math.max(0, S.flash - dt * 1.8);
      let particleCount = 0;
      for (let i = 0; i < S.particles.length; i++) {
        let p = S.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= p.drag || 0.93;
        p.vy *= p.drag || 0.93;
        p.angle = (p.angle || 0) + (p.spin || 0) * dt;
        p.life -= dt;
        if (p.life > 0) S.particles[particleCount++] = p;
      }
      S.particles.length = particleCount;
      let effectCount = 0;
      for (let i = 0; i < S.effects.length; i++) {
        let effect = S.effects[i];
        effect.life -= dt;
        if (effect.life > 0) S.effects[effectCount++] = effect;
      }
      S.effects.length = effectCount;
      if (S.phase === "enemy") {
        S.elapsed += dt;
        let r = Math.min(1, S.elapsed / S.beat);
        ui.meter.style.width = r * 100 + "%";
        ui.meter.style.background = "#f45cf4";
        ui.meter.style.boxShadow = "0 0 15px #f45cf4";
        ui.beat.textContent = Math.max(0, S.beat - S.elapsed).toFixed(1) + "s";
        if (S.elapsed >= S.beat && !coopSession) enemyBeat();
      } else if (S.phase === "player") {
        let comboColor = S.displayChain
          ? COMBO_COLORS[(S.displayChain - 1) % COMBO_COLORS.length]
          : "#53f0e4";
        ui.meter.style.width = Math.min(100, S.displayChain * (100 / 7)) + "%";
        ui.meter.style.background = comboColor;
        ui.meter.style.boxShadow = "0 0 15px " + comboColor;
        if (S.autoPlay) {
          S.autoElapsed += dt;
          if (S.autoElapsed >= 0.28) {
            S.autoElapsed = 0;
            autoMove();
          }
        }
      } else if (S.phase === "captured") {
        S.captureTimer -= dt;
        ui.meter.style.width = Math.max(0, S.captureTimer / 0.34) * 100 + "%";
        ui.meter.style.background = "#ff315d";
        if (S.captureTimer <= 0) die();
      } else if (S.phase === "dead") {
        S.death -= dt;
        ui.meter.style.width = Math.max(0, S.death / 0.55) * 100 + "%";
        ui.meter.style.background = "#ff315d";
        if (S.death <= 0) beginDeathRewind();
      } else if (S.phase === "rewind") {
        ui.meter.style.width = "100%";
        ui.meter.style.background = "#ff5577";
        ui.meter.style.boxShadow = "0 0 15px #ff5577";
      } else if (S.phase === "upgrade" && S.autoPlay) {
        S.autoElapsed += dt;
        if (S.autoElapsed >= 0.55 && performance.now() >= (S.upgradeLock || 0) && S.upgradeDescriptionIndex == null) {
          S.autoElapsed = 0;
          chooseUpgrade(Math.floor(Math.random() * S.upgradeOptions.length));
        }
      } else if (S.phase === "risk" && S.autoPlay) {
        S.autoElapsed += dt;
        if (S.autoElapsed >= 0.55) {
          S.autoElapsed = 0;
          resolveRisk(Math.random() < 0.5);
        }
      } else ui.meter.style.width = "100%";
    }
    if (now - S.lastDraw >= frameGap()) {
      draw();
      S.lastDraw = now;
    }
    updateEnemyTraitTip();
    requestAnimationFrame(tick);
  }
  let hoverPoint = null,
    // The tip was opened by holding a finger down.
    touchTip = false,
    // Held trait slot under the mouse, if any.
    hoverSlot = null,
    // Tooltips wait for the mouse to rest on the same target.
    hoverKey = "",
    hoverSince = 0;
  const HOVER_TIP_MS = 2000,
    // A held trait slot is hovered to read it, so its tip comes sooner.
    HELD_TIP_MS = 600;
  // The enemy trait badge under a canvas point, on the board or on an edge marker.
  function traitBadgeAt(tx, ty) {
    for (const enemy of S.enemies) {
      const q = pos(enemy.x, enemy.y),
        badge = EnemyTraitIcons.layout(q.x, q.y, size(), EnemyTraits.traitsOf(enemy)).find((badge) =>
          Math.hypot(tx - badge.x, ty - badge.y) <= Math.max(12, badge.size * 0.55));
      if (badge) return { enemy, id: badge.id };
    }
    for (const { e: enemy, x, y } of edgeEnemyTargets()) {
      const badge = EnemyTraitIcons.layout(x, y, size(), EnemyTraits.traitsOf(enemy), {edge: true}).find((badge) =>
        Math.hypot(tx - badge.x, ty - badge.y) <= badge.size * 0.6);
      if (badge) return { enemy, id: badge.id };
    }
    return null;
  }
  const ENEMY_MOVES = { pawn: T("8방향으로 1칸", "1 tile in any direction"), king: T("8방향으로 1칸", "1 tile in any direction"), knight: T("L자로 뛰어 이동", "in an L"), bishop: T("대각선으로 최대 3칸", "up to 3 tiles diagonally"), rook: T("상하좌우 직선으로 최대 3칸", "up to 3 tiles up, down, left or right"), queen: T("8방향 직선으로 최대 3칸", "up to 3 tiles in any direction") },
    // Each boss's pattern in plain words, for the hover tooltip.
    BOSS_FIGHTS = {
      charge: T("화살표 방향으로 최대 5칸을 돌진합니다. 돌진 길에 서 있으면 잡힙니다. 벽이나 다른 적에 부딪히면 스스로 내구도 1을 잃습니다.", "Charges up to 5 tiles along the arrow and captures you if you’re in its path. It loses 1 durability if it hits a wall or another enemy."),
      void: T("대각선 한 줄을 붉은 선으로 예고하고 돌진합니다. 그 줄 위에 서 있으면 잡힙니다. 지나간 칸은 6턴 동안 막힙니다.", "Marks a diagonal with a red line, then charges and captures you if you’re on it. The tiles it crosses stay blocked for 6 turns."),
      blood: T("봉인된 동안에는 공격할 수 없습니다. 일반 적을 처치해 봉인을 풀면 3턴 동안 열리고, 매 턴 한 번씩 공격할 수 있습니다. 그 뒤 다시 봉인되며, 그때부터는 봉인 중에도 붉은 선으로 공격합니다.", "Kill regular enemies to break its seals. It then opens for 3 turns, and you can attack it once per turn. After it seals again, it also attacks along red lines while sealed."),
      sanctuary: T("심판을 예고합니다. SAFE 칸에 서 있지 않으면 잡힙니다. SAFE 칸은 심판마다 줄어듭니다. 금색 SAFE 칸에 서면 바로 공격할 수 있는 자리에 보스가 나타납니다.", "Gives warning of a judgement that captures you unless you’re on a SAFE tile. There are fewer SAFE tiles each time. Stand on a gold one and the boss appears where you can attack it right away."),
    },
    BOSS_PHASES = { sealed: T("지금: 봉인 중", "Now: sealed"), telegraph: T("지금: 예고 중", "Now: about to attack"), sanctuary: T("지금: 심판 예고 중", "Now: judgement is coming"), vulnerable: T("지금: 공격 가능", "Now: can be attacked"), recover: T("지금: 회복 중", "Now: recovering") };
  // What one enemy is: piece, HP, how it moves, its traits, and whether a guardian shields it.
  function enemyInfo(enemy, offscreen) {
    const traits = EnemyTraits.traitsOf(enemy),
      piece = PIECE_NAMES[enemy.type] || enemy.type,
      lines = [];
    if (offscreen) lines.push(T("화면 밖에 있는 적입니다. 거리 " + dist(enemy, S.player) + "칸", "This enemy is off-screen, " + units(dist(enemy, S.player), "tile") + " away."));
    if (enemy.boss) {
      lines.push(T("보스 · " + piece + " · 내구도 ", "Boss · " + piece + " · Durability ") + enemy.hp + "/" + enemy.maxHp);
      if (enemy.bossType === "queen") lines.push(T("다른 네 보스의 공격을 차례로 씁니다.", "Uses the other four bosses’ attacks in turn."));
      lines.push(BOSS_FIGHTS[enemy.gimmick] || "");
      lines.push(T("내구도가 절반 이하가 되거나 " + BOSS_RAGE_TURNS + "턴이 지나면 RAGE 상태로 더 위험해집니다.", "At half durability or after " + BOSS_RAGE_TURNS + " turns, it goes into RAGE and gets more dangerous.") + (enemy.enraged ? T(" (지금 RAGE)", " (In RAGE now)") : ""));
      lines.push(T("청록색으로 빛날 때만 공격할 수 있습니다. 내구도는 1 줄고, " + BOSS_CHAIN + "연속 처치 뒤에 때리면 2 줄어듭니다. " + BOSS_EVERY + "턴 안에 처치하지 못하면 다음 보스로 바뀌고 보상은 없습니다.",
        "Attack it while it glows cyan: 1 damage, or 2 after a " + BOSS_CHAIN + "-kill streak. If it lasts " + BOSS_EVERY + " turns, the next boss replaces it and you get no reward."));
      if (BOSS_PHASES[enemy.bossPhase]) lines.push(BOSS_PHASES[enemy.bossPhase] + (enemy.seals ? T(" · 남은 봉인 ", " · Seals left ") + enemy.seals + "/" + (enemy.sealMax || 4) : ""));
    } else {
      lines.push(T("내구도 ", "Durability ") + (enemy.hp || 1) + "/" + (enemy.maxHp || enemy.hp || 1) + T(" · 이동: ", " · Moves: ") + (ENEMY_MOVES[enemy.type] || T("1칸", "1 tile")));
      if (traits.length) lines.push(T("특성: ", traits.length === 1 ? "Trait: " : "Traits: ") + traits.map((id) => EnemyTraits.definitions[id].name).join(", "));
      if (traits.includes("split")) lines.push(T("남은 분열: " + enemy.splitsLeft + "회", "Splits left: " + enemy.splitsLeft));
      if (EnemyTraits.isProtected(enemy, S.enemies)) lines.push(T("수호받는 중 — 옆의 수호 적이 특성 공격을 막습니다. 직접 공격은 가능합니다.", "Guarded — a Guardian next to it blocks trait attacks. Direct attacks still work."));
    }
    return { name: (offscreen ? T("화면 밖 · ", "Off-screen · ") : "") + (enemy.boss ? enemy.bossName : T("적 ", "Enemy ") + piece), copy: lines.join("\n"), color: enemy.boss ? "#ffd166" : "#ff8fa3" };
  }
  // Everything the mouse can point at on the board, most specific first:
  // a trait badge, an off-screen enemy marker, then the enemy, item, ember or terrain in that cell.
  function hoverInfoAt(tx, ty) {
    const badge = traitBadgeAt(tx, ty);
    if (badge) {
      const data = EnemyTraits.definitions[badge.id];
      let copy = data.desc + (badge.id === "split" ? "\n" + T("남은 분열: " + badge.enemy.splitsLeft + "회", "Splits left: " + badge.enemy.splitsLeft) : "");
      if (EnemyTraits.isProtected(badge.enemy, S.enemies)) copy += T("\n이 적은 지금 수호받는 중입니다.", "\nA Guardian is protecting this enemy.");
      return { name: data.name + T(" · 적 특성", " · Enemy trait"), copy, color: data.color };
    }
    const edge = edgeEnemyTargets().find((target) => Math.hypot(target.x - tx, target.y - ty) <= 22 * uiScale());
    if (edge) return enemyInfo(edge.e, true);
    const s = size(),
      x = Math.round((tx - W / 2) / s + S.camera.x),
      y = Math.round((ty - H / 2) / s + S.camera.y),
      enemy = S.enemies.find((e) => e.x === x && e.y === y);
    if (enemy) return enemyInfo(enemy, false);
    const item = S.items.find((i) => i.x === x && i.y === y);
    if (item) {
      const data = FIELD_ITEMS[item.type], desc = TUTORIAL_ITEMS.find(([type]) => type === item.type)?.[1] || "";
      return { name: data.icon + " " + data.name + T(" · 아이템", " · Item"), copy: desc + "\n" + T("밟으면 적용됩니다. " + item.life + "턴 뒤 사라집니다.", "Step on it to use it. Disappears in " + units(item.life, "turn") + "."), color: data.color };
    }
    const ember = S.emberHazards.find((h) => h.x === x && h.y === y);
    if (ember) return { name: T("잔불", "Ember"), copy: T("이 칸에서 턴을 끝내면 다음 적 턴에 폭발합니다.", "Explodes on the next enemy turn. Don’t end your turn here."), color: EnemyTraits.definitions.ember?.color || "#ff9f43" };
    const tile = terrainAt(x, y), terrain = tile && TUTORIAL_TERRAIN.find(([, label]) => label.toLowerCase() === tile.type);
    if (terrain) return { name: terrain[0] + T(" · 지형", " · Terrain"), copy: terrain[3], color: terrain[2] };
    return null;
  }
  // Mouse hover shows what is under the cursor. It is re-checked every frame
  // because enemies and the camera move under the cursor.
  function updateEnemyTraitTip() {
    // The open tap panel already shows a held trait, so its slot needs no tip.
    const slotHit = hoverSlot !== null && S.running && ui.heldDetails.classList.contains("hidden") ? heldTraitInfo(hoverSlot) : null,
      hit = slotHit || (hoverPoint && S.running ? hoverInfoAt(hoverPoint.x, hoverPoint.y) : null);
    c.style.cursor = hit && !slotHit ? "help" : "";
    const key = hit ? hit.name + "\n" + hit.copy : "";
    if (key !== hoverKey) { hoverKey = key; hoverSince = performance.now(); }
    if (!hit || !touchTip && performance.now() - hoverSince < (slotHit ? HELD_TIP_MS : HOVER_TIP_MS)) { ui.enemyTraitTip.classList.add("hidden"); return; }
    const tip = ui.enemyTraitTip;
    ui.enemyTraitTipName.textContent = hit.name;
    ui.enemyTraitTipCopy.textContent = hit.copy;
    tip.style.setProperty("--trait-color", hit.color);
    tip.classList.remove("hidden");
    // The tip is zoomed by the UI scale, so screen pixels are divided back into its own units.
    // The tip is placed in #app, the cursor is in board pixels, and the board starts below the HUD.
    const scale = uiScale(),
      box = tip.getBoundingClientRect(),
      app = ui.app.getBoundingClientRect(),
      board = c.getBoundingClientRect();
    // A slot tip hangs below its slot; a board tip sits beside the cursor.
    let anchor = hoverPoint && { x: hoverPoint.x + board.left - app.left, y: hoverPoint.y + board.top - app.top };
    if (slotHit) {
      const slot = ui.heldSlots[hoverSlot].getBoundingClientRect();
      anchor = { x: slot.left - app.left - 16, y: slot.top + slot.height - app.top - 8 };
    }
    // Above the finger that opened it, not under it.
    if (touchTip) anchor = { x: anchor.x - box.width / 2 - 16, y: anchor.y - box.height - size() * 0.6 - 24 };
    tip.style.left = Math.max(8, Math.min(app.width - box.width - 8, anchor.x + 16)) / scale + "px";
    tip.style.top = Math.max(8, Math.min(app.height - box.height - 8, anchor.y + 16)) / scale + "px";
  }
  function tap(e) {
    if (!boardOpen() || performance.now() < peekSettles) return;
    const r = c.getBoundingClientRect(),
      s = size(),
      tx = e.clientX - r.left,
      ty = e.clientY - r.top,
      x = Math.round((tx - W / 2) / s + S.camera.x),
      y = Math.round((ty - H / 2) / s + S.camera.y),
      m = shownMoves().find((m) => m.x === x && m.y === y),
      // An arrow can lie over the last visible cell. There the arrow wins: looking costs nothing, a
      // wrong move can end the run. Around it, the arrow only takes taps no move wants.
      edge = edgeMoveTargets()
        .map((target) => ({ target, away: Math.hypot(target.x - tx, target.y - ty) }))
        .sort((a, b) => a.away - b.away)[0];
    if (edge?.away < (m ? 16 : 30)) { peekToward(edge.target); return; }
    if (m) {
      // Watching the partner plan: a tap on one of their moves suggests it.
      if (coopSession && !coopSession.interactive) coopSession.request({ type: "hint", move: { x: m.x, y: m.y } });
      else playerMove(m);
      return;
    }
    const inspected = traitBadgeAt(tx, ty)?.enemy;
    if (inspected) inspectEnemy(inspected);
    // A tap on nothing brings the view back to the piece.
    else peek = { x: 0, y: 0 };
  }
  // Whose turn the board takes taps for; empty while it takes none.
  function boardOpen() {
    if (!S.running) return "";
    if (coopSession) return coopSession.interactive ? "own" : coopSession.hintMoves?.length ? "hint" : "";
    return S.phase === "player" ? "own" : "";
  }
  // A finger acts when it lifts: held still for a moment it reads the board instead, showing what a
  // mouse shows on hover. A cell with nothing to read still takes the move.
  const HOLD_MS = 450;
  let press = null;
  function endPress() {
    clearTimeout(press?.timer);
    const ended = press;
    press = null;
    return ended;
  }
  function clearTouchTip() {
    if (touchTip) hoverPoint = null;
    touchTip = false;
  }
  function pointerDown(e) {
    clearTouchTip();
    hoverPoint = null;
    if (e.pointerType !== "touch" && e.pointerType !== "pen") { tap(e); return; }
    endPress();
    const bounds = c.getBoundingClientRect(),
      point = { x: e.clientX - bounds.left, y: e.clientY - bounds.top },
      started = (press = { id: e.pointerId, clientX: e.clientX, clientY: e.clientY, turn: boardOpen() });
    started.timer = setTimeout(() => {
      if (press !== started || !S.running || !hoverInfoAt(point.x, point.y)) return;
      started.read = true;
      hoverPoint = point;
      touchTip = true;
    }, HOLD_MS);
  }
  function pointerUp(e) {
    if (press?.id !== e.pointerId) return;
    const ended = endPress();
    // A press that began in another turn was aimed at a board that has changed since.
    if (!ended.read && ended.turn === boardOpen() && Math.hypot(e.clientX - ended.clientX, e.clientY - ended.clientY) < 16) tap(e);
  }
  function devXp() {
    if (!S.running || ["upgrade", "devpick"].includes(S.phase)) return;
    S.player.xp = xpNeed();
    hud();
    openUpgrade();
  }
  function devPawn() {
    if (!S.running || S.phase === "devpick") return;
    let p = S.player,
      q = S.moves[0] || { x: p.x + 1, y: p.y };
    S.enemies.push({ x: q.x, y: q.y, type: "pawn", face: { x: 0, y: 1 }, hp: 1, maxHp: 1 });
    ui.hint.textContent = T("DEV: 인접한 폰을 생성했습니다.", "DEV: Spawned a pawn next to you.");
  }
  function devBeat() {
    // No beats once the player is down: during the rewind a beat would kill them again.
    if (!S.running || ["upgrade", "dead", "rewind", "devpick"].includes(S.phase)) return;
    S.phase = "enemy";
    enemyBeat();
  }
  const DEV_SPEEDS = [1, 2, 4, 8, 16];
  function devSpeed() {
    if (S.phase === "devpick") return;
    // DEV speeds cycle ×1 → ×2 → ×4 → ×8 → ×16 → ×1.
    S.devSpeed = DEV_SPEEDS[(DEV_SPEEDS.indexOf(S.devSpeed) + 1) % DEV_SPEEDS.length] || 1;
    ui.devSpeed.textContent = "[4] SPEED ×" + S.devSpeed;
    ui.hint.textContent = T("DEV: 게임 속도 ×", "DEV: Game speed ×") + S.devSpeed;
  }
  function devBoss(kind = "rook") {
    if (!S.running || ["upgrade", "dead"].includes(S.phase)) return;
    if (boss()) {
      ui.hint.textContent = T("DEV: 이미 보스 몬스터가 보드에 있습니다.", "DEV: There is already a boss on the board.");
      return;
    }
    spawnBoss(kind);
    moves();
    let summonedBoss = boss();
    if (summonedBoss?.bossPhase === "sanctuary") chooseSafeCells(summonedBoss);
    hud();
    ui.hint.textContent = "DEV: " + BOSS_TYPES[kind].name + (summonedBoss?.bossPhase === "sanctuary" ? T(" — SAFE 칸으로 이동하세요.", " — move to a SAFE tile.") : T("를 소환했습니다.", " spawned."));
  }
  // Enemies a pin from this cell would hold through the next enemy turn, for the
  // danger check. Only certain once the ally will not move again before it.
  function coopHeld(landing) {
    const anchor = coopSession?.anchor(), p = S.player;
    if (!anchor || !coopSession.balance.teamTraits || !coopSession.allySettled()) return new Set();
    return new Set(TraitSystem.pinned(p.traits, p.traitLevels, landing, anchor, S.enemies, p.mastered));
  }
  // Co-op AUTO: value what the team traits would do from this landing cell.
  // Kills are worth the strikes they set off; quiet moves are worth the enemies they pin.
  function coopAutoScore(landing, targets, remaining) {
    const anchor = coopSession?.anchor(), p = S.player;
    if (!anchor || !coopSession.balance.teamTraits || !p.traits.some((id) => TraitSystem.byId[id]?.base.coop)) return 0;
    const enemies = remaining.filter((e) => !EnemyTraits.isProtected(e, S.enemies));
    let score = 0;
    if (targets.length) {
      for (const effect of TraitSystem.coopStrikes(p.traits, p.traitLevels, { me: landing, ally: anchor, enemies, mastered: p.mastered }))
        score += effect.targets.reduce((sum, e) => sum + ((e.hp || 1) <= effect.damage ? 220 : 90), 0);
      return score;
    }
    // Staying near the ally or lining up the tether measured worse (balance report v0.19.1).
    return TraitSystem.pinned(p.traits, p.traitLevels, landing, anchor, enemies, p.mastered).length * 70;
  }
  function autoMove() {
    if (!S.autoPlay || S.phase !== "player" || !S.moves.length) return;
    let candidates = S.moves.map((m) => {
      let exit = wormholeExit(m.x, m.y),
        landing = exit || m,
        targets = S.enemies.filter(
          (e) =>
            (!e.boss || e.bossPhase === "vulnerable") &&
            ((e.x === m.x && e.y === m.y) || (exit && e.x === landing.x && e.y === landing.y)),
        ),
        remaining = S.enemies.filter((e) => !targets.includes(e) || (e.hp || 1) > 1),
        nearest = Math.min(...remaining.map((e) => Math.abs(e.x - landing.x) + Math.abs(e.y - landing.y)), 99),
        keepsTurn = targets.length > 0,
        held = coopHeld(landing),
        enemyStrike = keepsTurn ? false : projectedEnemyCapture(landing, held),
        activeBoss = boss(),
        bossStrike = Boolean(activeBoss) && activeBoss.bossPhase !== "sanctuary" && bossHits(activeBoss, landing),
        sanctuarySafe = activeBoss?.bossPhase === "sanctuary" && activeBoss.safeCells?.some((cell) => landing.x === cell.x && landing.y === cell.y),
        sanctuaryFail = activeBoss?.bossPhase === "sanctuary" && !sanctuarySafe,
        durableMajor = targets.some(
          (e) => !e.boss && (e.hp || 1) > 1 && ["queen", "rook", "bishop"].includes(e.type),
        ),
        score = targets.length
          ? durableMajor
            ? -2400
            : 1800 + targets.length * 250 - Math.max(...targets.map((e) => e.hp || 1)) * 35
          : 420 - nearest * 24 - (enemyStrike ? 5000 : 0) - (bossStrike ? 9000 : 0) - (sanctuaryFail ? 12000 : 0) + (sanctuarySafe ? 9000 : 0),
        lethal = (enemyStrike || bossStrike || sanctuaryFail) && !keepsTurn;
      if (targets.some((e) => e.boss && e.bossPhase === "vulnerable")) score += 5000;
      if (exit && !targets.length) score -= 80;
      score += coopAutoScore(landing, targets, remaining);
      // A little noise prevents identical boards from producing a rigid loop.
      return { m, score: score + Math.random() * 12, lethal };
    });
    // AUTO cannot judge where a castle/join leaves the ally, so it uses them only to escape.
    let safeCandidates = candidates.filter((candidate) => !candidate.lethal),
      plain = safeCandidates.filter((candidate) => !candidate.m.castle && !candidate.m.join),
      choices = plain.length ? plain : safeCandidates.length ? safeCandidates : candidates;
    choices.sort((a, b) => b.score - a.score);
    playerMove(choices[0].m);
  }
  function devAuto() {
    if (!S.running || ["upgrade", "dead", "devpick"].includes(S.phase)) return;
    S.autoPlay = !S.autoPlay;
    S.autoElapsed = 0;
    ui.devAuto.textContent = "[8] AUTO " + (S.autoPlay ? "ON" : "OFF");
    ui.hint.textContent = S.autoPlay ? T("DEV: 자동 플레이를 시작합니다.", "DEV: Auto-play on.") : T("DEV: 자동 플레이를 멈췄습니다.", "DEV: Auto-play off.");
  }
  function toggleDevTools() {
    if (!S.dev) return;
    ui.devBar.classList.toggle("hidden");
  }
  // In a DEV run, tapping ⚙ five times within a second shows or hides the DEV tools
  // and closes the settings panel those taps opened and closed.
  let settingsTaps = [];
  function settingsTapped() {
    ui.soundPanel.classList.toggle("hidden");
    ui.langSelect.disabled = S.running; // the page reloads, which would end the run
    askQuit(false);
    if (!S.dev || !S.running) return;
    const now = performance.now();
    settingsTaps = settingsTaps.filter((t) => now - t < 1000);
    settingsTaps.push(now);
    if (settingsTaps.length < 5) return;
    settingsTaps = [];
    ui.soundPanel.classList.add("hidden");
    toggleDevTools();
  }
  function closeDevPick() {
    ui.devPick.classList.add("hidden");
    S.phase = S.devReturnPhase || "player";
    S.devReturnPhase = null;
  }
  function openDevPick(kind) {
    if (!S.running || ["upgrade", "dead", "devpick"].includes(S.phase)) return;
    S.devReturnPhase = S.phase;
    S.phase = "devpick";
    let pieceInfo = {
        pawn: T("8방향 1칸", "1 tile in any direction"),
        knight: T("L자 이동", "Moves in an L"),
        bishop: T("대각선 3칸 · 위로 1칸", "3 tiles diagonally · 1 up"),
        rook: T("직선 3칸 이동", "3 tiles straight"),
        queen: T("8방향 3칸", "3 tiles in any direction"),
        king: T("8방향 1칸 · XP ×1.5", "1 tile in any direction · XP ×1.5"),
      },
      options =
        kind === "piece"
          ? Object.keys(glyph).map((id) => ({ id, icon: glyph[id], name: id.toUpperCase(), desc: pieceInfo[id] }))
          : kind === "enemy"
            ? [...EnemyTraits.ids.map((id) => [id]), ...EnemyTraits.ids.flatMap((id, i) => EnemyTraits.ids.slice(i + 1).map((other) => [id, other])), [...EnemyTraits.ids]]
              .map((ids) => ({id: ids.join("+"), enemyTraits: ids, name: ids.map((id) => EnemyTraits.definitions[id].name).join(" + "), desc: ids.map((id) => EnemyTraits.definitions[id].desc).join(" / "), icon: "♟"}))
          : kind === "boss"
            ? Object.entries(BOSS_TYPES).map(([id, data]) => ({
                id,
                icon: glyph[data.piece || id],
                name: data.name,
                desc: id === "rook" ? T("화살표 길로 돌진", "Charges along an arrow") : id === "bishop" ? T("대각선 돌진, 지나간 칸 막힘", "Charges diagonally and blocks the tiles it crosses") : id === "queen" ? T("네 보스의 공격을 차례로 사용", "Uses all four bosses’ attacks in turn") : id === "bloodQueen" ? T("일반 적 처치로 봉인 해제", "Kill regular enemies to break its seals") : T("SAFE 칸에 서야 생존", "Stand on a SAFE tile to survive"),
              }))
            : TRAITS;
    ui.devPickTitle.textContent = kind === "enemy" ? T("특성 적 소환", "Spawn a trait enemy") : kind === "piece" ? T("기물을 즉시 변경", "Change piece now") : kind === "boss" ? T("소환할 보스를 선택하세요", "Choose a boss to spawn") : kind === "master" ? T("달인 진화 테스트", "Test Mastery") : T("특성 획득 / 강화", "Gain / upgrade a trait");
    ui.devPickOptions.innerHTML = "";
    options.forEach((o) => {
      let b = document.createElement("button"),
        level = S.player.traitLevels[o.id] || 1,
        owned = S.player.traits.includes(o.id),
        unavailable = kind === "master" ? !owned || Boolean(S.player.mastered[o.id])
          : kind === "trait" && (owned ? level >= TraitSystem.MAX_LEVEL : S.player.traits.length >= TraitSystem.SLOT_LIMIT);
      b.disabled = unavailable;
      let icon = kind === "trait" || kind === "master" ? traitIcon(o.id) : o.icon;
      const description = kind === "master" ? !owned ? T("먼저 특성을 획득하세요", "Gain this trait first") : S.player.mastered[o.id] ? T("달인 진화 완료", "Mastered") : T("Lv.5와 숙련 조건을 채워 진화합니다", "Raises it to Lv. 5 and masters it")
        : kind === "trait" ? unavailable ? owned ? T("최대 Lv. 5", "Max Lv. 5") : T("슬롯이 가득 찼습니다", "All slots are full")
        : (owned ? "Lv. " + level + " → " + (level + 1) + " · " : "Lv. 1 · ") + TraitSystem.atLevel(o.id, owned ? level + 1 : 1).desc : o.desc;
      b.innerHTML = "<b>" + icon + "</b><strong>" + (o.name || o.id.toUpperCase()) + "</strong><span>" + description + "</span>";
      b.addEventListener("click", () => {
        if (b.disabled) return;
        let p = S.player;
        if (kind === "piece") {
          p.piece = o.id;
          ui.hint.textContent = T("DEV: " + o.id.toUpperCase() + "로 변경했습니다.", "DEV: Changed to " + o.id.toUpperCase() + ".");
        } else if (kind === "enemy") {
          const cell = S.moves.find((cell) => !S.enemies.some((enemy) => enemy.x === cell.x && enemy.y === cell.y) && !terrainAt(cell.x, cell.y));
          if (!cell) return;
          S.enemies.push({x: cell.x, y: cell.y, type: "pawn", hp: 1, maxHp: 1, face: {x: 0, y: 1}, trait: o.enemyTraits[0], enemyTraits: [...o.enemyTraits], splitsLeft: o.enemyTraits.includes("split") ? 2 : 0});
          ui.hint.textContent = T("DEV: " + o.name + " 적을 소환했습니다.", "DEV: Spawned an enemy with " + o.name + ".");
        } else if (kind === "boss") {
          devBoss(o.id);
        } else if (kind === "master") {
          p.traitLevels[o.id] = TraitSystem.MAX_LEVEL;
          p.traitXp[o.id] = Math.max(p.traitXp[o.id] || 0, TraitSystem.MASTERIES[o.id].requiredXp);
        } else {
          if (!owned) p.traits.push(o.id);
          p.traitLevels[o.id] = owned ? level + 1 : 1;
          ui.hint.textContent = "DEV: " + o.name + " Lv. " + p.traitLevels[o.id];
        }
        updateHiddenGrowth();
        moves();
        hud();
        burst(p.x, p.y, "#ffd166", 24);
        closeDevPick();
      });
      ui.devPickOptions.appendChild(b);
    });
    ui.devPick.classList.remove("hidden");
  }
  function openDevPassword(target = "dev") {
    passwordTarget = target;
    ui.devPasswordInput.value = "";
    ui.devPasswordStatus.textContent = "";
    ui.devPassword.classList.remove("hidden");
    requestAnimationFrame(() => ui.devPasswordInput.focus());
  }
  function closeDevPassword() {
    ui.devPassword.classList.add("hidden");
    ui.devPasswordInput.value = "";
  }
  async function unlockDevPassword() {
    let password = ui.devPasswordInput.value;
    if (!password) {
      ui.devPasswordStatus.textContent = T("비밀번호를 입력하세요.", "Enter the password.");
      return;
    }
    try {
      let bytes = new TextEncoder().encode(password),
        digest = await crypto.subtle.digest("SHA-256", bytes),
        hash = [...new Uint8Array(digest)].map((n) => n.toString(16).padStart(2, "0")).join("");
      if (hash !== DEV_PASSWORD_HASH) {
        ui.devPasswordStatus.textContent = T("비밀번호가 맞지 않습니다.", "Wrong password.");
        ui.devPasswordInput.select();
        return;
      }
      devUnlocked = true;
      sessionStorage.setItem("its-my-turn-dev-unlocked", "1");
      if (passwordTarget === "pre") openPreModePicker();
      else ui.devToggle.checked = true;
      closeDevPassword();
    } catch (_) {
      ui.devPasswordStatus.textContent = T("인증을 처리할 수 없습니다. 다시 시도하세요.", "Couldn’t check the password. Please try again.");
    }
  }
  c.addEventListener("pointerdown", pointerDown);
  c.addEventListener("pointerup", pointerUp);
  c.addEventListener("pointercancel", endPress);
  c.addEventListener("contextmenu", (e) => { if (touchTip || press) e.preventDefault(); });
  c.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    touchTip = false;
    const bounds = c.getBoundingClientRect();
    hoverPoint = { x: e.clientX - bounds.left, y: e.clientY - bounds.top };
  });
  // Lifting a finger also "leaves" the canvas; its tip stays until the next touch.
  c.addEventListener("pointerleave", () => { if (!touchTip) hoverPoint = null; });
  document.addEventListener("visibilitychange", () => advanceDifficultyClock());
  document.addEventListener(
    "wheel",
    (e) => {
      if (e.ctrlKey || e.metaKey) e.preventDefault();
    },
    { passive: false },
  );
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && ["+", "=", "-", "0"].includes(e.key)) e.preventDefault();
    // The death replay steps with ← / →.
    if (S.running && S.phase === "rewind" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      e.preventDefault();
      moveRewind(e.key === "ArrowLeft" ? -1 : 1);
    }
  });
  ["gesturestart", "gesturechange", "gestureend"].forEach((type) =>
    document.addEventListener(type, (e) => e.preventDefault(), { passive: false }),
  );
  $("#startButton").addEventListener("click", () => {
    if (localStorage.getItem("its-my-turn-tutorial-seen")) openPieceSelect();
    else openTutorial(true);
  });
  $("#coopButton").addEventListener("click", () => {
    window.location.href = "coop.html";
  });
  ui.tutorialButton.addEventListener("click", () => openTutorial(false));
  ui.traitCodexButton.addEventListener("click", openTraitCodex);
  ui.traitCodexClose.addEventListener("click", closeTraitCodex);
  // Level tabs behave as one radio group: click picks, arrow keys move and pick.
  const traitLevelTabs = [...document.querySelectorAll("#traitLevelFilter [data-level]")];
  function pickTraitLevel(tab) {
    traitLevelTabs.forEach((other) => {
      other.setAttribute("aria-checked", String(other === tab));
      other.tabIndex = other === tab ? 0 : -1;
    });
    renderTraitCodex();
  }
  traitLevelTabs.forEach((tab, index) => {
    tab.tabIndex = index ? -1 : 0;
    tab.addEventListener("click", () => pickTraitLevel(tab));
    tab.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = traitLevelTabs[(index + step + traitLevelTabs.length) % traitLevelTabs.length];
      pickTraitLevel(next);
      next.focus();
    });
  });
  ui.reroll.addEventListener("click", rerollTraits);
  ui.tutorialPrev.addEventListener("click", () => {
    if (tutorialPage === 0) return;
    tutorialPage--;
    renderTutorial();
  });
  ui.tutorialNext.addEventListener("click", () => {
    if (tutorialPage < TUTORIAL_PAGES.length - 1) {
      tutorialPage++;
      renderTutorial();
    } else closeTutorial(tutorialStartsRun);
  });
  ui.tutorialSkip.addEventListener("click", () => closeTutorial(tutorialStartsRun));
  $("#restartButton").addEventListener("click", () => {
    reset();
    applyStartPiece();
    startVerifiedRun();
    ui.devSpeed.textContent = "[4] SPEED ×1";
    // DEV tools start hidden even in DEV mode; ⚙ ×5 (or D) shows them.
    ui.devBar.classList.add("hidden");
    S.running = true;
    startBgm();
    ui.over.classList.add("hidden");
  });
  renderRankingTabs();
  // Crossing a compact height changes the page size, so reload the open board from its first page.
  for (const query of [LEADERBOARD_COMPACT_QUERY, LEADERBOARD_TIGHT_QUERY])
    matchMedia(query).addEventListener?.("change", () => {
      if (!ui.ranking.classList.contains("hidden")) loadLeaderboard(0).catch(() => {});
    });
  ui.rankingButton.addEventListener("click", openRanking);
  ui.gameOverRanking.addEventListener("click", openRanking);
  ui.mainMenuButton.addEventListener("click", returnToMenu);
  ui.rankingClose.addEventListener("click", closeRanking);
  ui.rankingPrev.addEventListener("click", () => loadLeaderboard(leaderboardPage - 1).catch(() => {}));
  ui.rankingNext.addEventListener("click", () => loadLeaderboard(leaderboardPage + 1).catch(() => {}));
  ui.riskAccept.addEventListener("click", () => resolveRisk(true));
  ui.riskDecline.addEventListener("click", () => resolveRisk(false));
  ui.rewindPrev.addEventListener("click", () => moveRewind(-1));
  ui.rewindNext.addEventListener("click", () => moveRewind(1));
  ui.rewindDone.addEventListener("click", over);
  ui.scoreButton.addEventListener("click", () => {
    localStorage.setItem("its-my-turn-ranking-name", ui.scoreName.value.trim());
    submitScore();
  });
  // The button hides while it loads, which drops keyboard focus; give it back if the retry fails too.
  ui.rankRetry.addEventListener("click", async () => {
    await offerScoreSubmission(S.finalScore);
    if (!ui.rankRetry.classList.contains("hidden")) ui.rankRetry.focus();
  });
  // DEV and PRE are developer switches: hidden until the build label is tapped five
  // times within three seconds, or shown at once when this session already unlocked them.
  let buildTaps = [];
  ui.modeToggles.hidden = !devUnlocked;
  ui.buildVersion.addEventListener("click", () => {
    let now = performance.now();
    buildTaps = buildTaps.filter((time) => now - time < 3000).concat(now);
    if (buildTaps.length >= 5) ui.modeToggles.hidden = false;
  });
  ui.devToggle.addEventListener("change", () => {
    if (ui.devToggle.checked && !devUnlocked) {
      ui.devToggle.checked = false;
      openDevPassword("dev");
    }
  });
  ui.preModeButton.addEventListener("click", openPreModePicker);
  ui.preLegacyButton.addEventListener("click", () => choosePreMode("legacy"));
  ui.preModeClose.addEventListener("click", () => ui.preModeScreen.classList.add("hidden"));
  $("#pieceSelectClose").addEventListener("click", () => ui.pieceSelect.classList.add("hidden"));
  ui.devPasswordSubmit.addEventListener("click", unlockDevPassword);
  ui.devPasswordCancel.addEventListener("click", closeDevPassword);
  ui.devPasswordInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") unlockDevPassword();
  });
  $("#devXp").addEventListener("click", devXp);
  $("#devPawn").addEventListener("click", devPawn);
  $("#devBeat").addEventListener("click", devBeat);
  $("#devSpeed").addEventListener("click", devSpeed);
  $("#devPiece").addEventListener("click", () => openDevPick("piece"));
  $("#devTrait").addEventListener("click", () => openDevPick("trait"));
  $("#devBoss").addEventListener("click", () => openDevPick("boss"));
  $("#devAuto").addEventListener("click", devAuto);
  $("#devMaster").addEventListener("click", () => openDevPick("master"));
  $("#devEnemy").addEventListener("click", () => openDevPick("enemy"));
  $("#devTime").addEventListener("click", () => {
    if (!S.running || !["player", "enemy"].includes(S.phase)) return;
    S.elapsedPlaySeconds += 300;
    const minute = Math.floor(S.elapsedPlaySeconds / 60);
    $("#devTime").textContent = T("+5분 (" + minute + "분)", "+5 min (" + minute + " min)");
  });
  $("#devPickClose").addEventListener("click", closeDevPick);
  document.addEventListener("keydown", (e) => {
    if (!S.dev) return;
    let k = e.key.toLowerCase();
    if (k === "1") devXp();
    if (k === "2") devPawn();
    if (k === "3") devBeat();
    if (k === "4") devSpeed();
    if (k === "5") openDevPick("piece");
    if (k === "6") openDevPick("trait");
    if (k === "7") openDevPick("boss");
    if (k === "8") devAuto();
    if (k === "9") openDevPick("master");
    if (k === "d") toggleDevTools();
  });
  document.addEventListener(
    "click",
    (e) => {
      if (
        e.target.closest(".upgrade-choice") &&
        performance.now() < (S.upgradeLock || 0)
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  ui.choices.forEach((b) =>
    b.addEventListener("click", () => chooseUpgrade(Number(b.dataset.choice))),
  );
  ui.choiceInfo.forEach((b) =>
    b.addEventListener("click", () => toggleUpgradeDescription(Number(b.dataset.choice))),
  );
  ui.heldSlots.forEach((button) => {
    button.addEventListener("click", () => toggleHeldTrait(Number(button.dataset.slot)));
    button.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hoverSlot = Number(button.dataset.slot); });
    button.addEventListener("pointerleave", () => { hoverSlot = null; });
  });
  ui.heldClose.addEventListener("click", closeHeldTrait);
  setSong(localStorage.getItem("its-my-turn-bgm-v1"));
  setBusVolume("bgm", Math.round(audio.bgmVolume / 0.05));
  setBusVolume("sfx", Math.round(audio.sfxVolume / 0.05));
  setOffscreenIndicators(localStorage.getItem("its-my-turn-offscreen-indicators-v1") !== "0");
  setEnemyTrail(localStorage.getItem("its-my-turn-enemy-trail-v1") !== "0");
  ui.soundToggle.addEventListener("click", settingsTapped);
  ui.quitButton.addEventListener("click", () => { askQuit(true); $("#quitCancel").focus(); });
  $("#quitCancel").addEventListener("click", () => { askQuit(false); ui.quitButton.focus(); });
  $("#quitConfirm").addEventListener("click", quitRun);
  ui.bgmSelect.addEventListener("change", (e) => pickSong(e.target.value));
  ui.bgmVolumeRange.addEventListener("input", (e) => setBusVolume("bgm", Number(e.target.value)));
  ui.sfxVolumeRange.addEventListener("input", (e) => setBusVolume("sfx", Number(e.target.value)));
  ui.offscreenIndicatorToggle.addEventListener("change", (e) => setOffscreenIndicators(e.target.checked));
  ui.enemyTrailToggle.addEventListener("change", (e) => setEnemyTrail(e.target.checked));
  ui.langSelect.value = I18n.lang;
  ui.langSelect.addEventListener("change", (e) => I18n.set(e.target.value));
  if (ui.uiScaleSelect) {
    syncUiScaleSelect();
    ui.uiScaleSelect.addEventListener("change", (e) => window.UiScale?.set(e.target.value));
    addEventListener("resize", syncUiScaleSelect);
  }
  if (window.CoopRuntime && window.location?.search.includes("coop=1")) {
    document.documentElement.classList.add("coop-embedded");
    coopSession = window.CoopRuntime.create({S,ui,executing:value=>{coopExecuting=value;},fn:{
      reset,hud,moves,playerMove,chooseUpgrade,renderChoices,resolveRisk,rerollTraits,autoMove,
      spawn,spawnBoss,spawnTerrainByWave,spawnFieldItem,offerRisk,deathBurst,toward,boss,advanceBoss,bossHits,chooseSafeCells,knightCorner,terrainAt,isWall,
      devXp,openDevPick,updateHiddenGrowth,captureReason,audio:startBgm,replayUi:()=>document.documentElement.classList.add("coop-replay"),now:()=>performance.now(),random:()=>Math.random(),catalog:TraitSystem.traits.map(t=>({id:t.id,name:t.name})),coopCatalog:TraitSystem.coopTraits.map(t=>({id:t.id,name:t.name})),traits:TraitSystem,
      heal:()=>EnemyTraits.heal(S.enemies).forEach(({healer,target})=>{target.hp=Math.min(target.maxHp,target.hp+1);S.effects.push({type:"enemyHeal",x:healer.x,y:healer.y,x2:target.x,y2:target.y,life:.45,max:.45});}),
    }});
    window.CoopGame=coopSession;
  }
  reset();
  requestAnimationFrame(tick);
})();
