// Korean and English text. The Korean stays in the code as the source: T("한국어", "English") picks one when the
// page loads, so changing the language reloads the page. Pages carry their English in data-en attributes.
(function (root) {
  const KEY = "its-my-turn-lang-v1";
  const LANGS = ["ko", "en"];
  const page = root.document?.documentElement ? root : null;
  // src/core/text.js imports this file again as a module; the page keeps the one it started with.
  if (page && root.I18n) return;
  function pick() {
    // Node scripts and tests: Korean unless GAME_LANG says otherwise.
    if (!page?.location) return typeof process !== "undefined" && process.env?.GAME_LANG === "en" ? "en" : "ko";
    const asked = new URLSearchParams(page.location.search || "").get("lang");
    if (LANGS.includes(asked)) {
      save(asked);
      return asked;
    }
    try {
      const saved = page.localStorage.getItem(KEY);
      if (LANGS.includes(saved)) return saved;
    } catch (_) {}
    return /^ko\b/i.test(page.navigator?.language || "ko") ? "ko" : "en";
  }
  function save(lang) {
    try {
      page.localStorage.setItem(KEY, lang);
    } catch (_) {}
  }
  const lang = pick();
  const en = lang === "en";
  const T = (ko, english) => (en && english !== undefined ? english : ko);

  // Records that travel between two players, or are kept for later, stay Korean and are translated when shown:
  // each player then reads them in their own language.
  const PIECES = {
    폰: "a pawn",
    나이트: "a knight",
    비숍: "a bishop",
    룩: "a rook",
    퀸: "a queen",
    킹: "a king",
    적: "an enemy",
    "적 기물": "an enemy",
  };
  const RECORDS = [
    [/^(폰|나이트|비숍|룩|퀸|킹|적 기물|적)에게 잡(?:힘|혔습니다)\.?$/, (_, piece) => `Captured by ${PIECES[piece]}`],
    [/^잔불 폭발$/, () => "Ember blast"],
    [/^(.+)의 심판$/, (_, boss) => `${boss}’s judgement`],
    [/^(.+)의 예고 공격$/, (_, boss) => `${boss}’s charge`],
    [/^P(\d) 이동$/, (_, n) => `P${n} move`],
    [/^적 이동$/, () => "Enemy move"],
    [/^시작$/, () => "Start"],
    [/^이어받음$/, () => "Took over"],
    [/^P(\d)의 이름을 기다리는 중…$/, (_, n) => `Waiting for P${n}’s name…`],
    [/^랭킹 서버에 연결하지 못해 등록할 수 없습니다\.$/, () => "Can’t submit: no connection to the ranking server."],
    [/^등록하는 중…$/, () => "Submitting…"],
    [
      /^2인 랭킹에 등록했습니다\. 메인 화면 랭킹의 2인 탭에서 볼 수 있습니다\.$/,
      () => "Submitted! See the 2P tab of the ranking on the main menu.",
    ],
    [/^등록하지 못했습니다\. ?(.*)$/, () => "Couldn’t submit. Please try again."],
  ];
  function record(text) {
    if (!en || !text) return text;
    for (const [pattern, english] of RECORDS) {
      const m = pattern.exec(text);
      if (m) return english(...m);
    }
    return text;
  }
  // data-en is the content; data-en-label, -title, -placeholder and -alt are attributes.
  const ATTRIBUTES = {
    "data-en-label": "aria-label",
    "data-en-title": "title",
    "data-en-placeholder": "placeholder",
    "data-en-alt": "alt",
  };
  function apply(scope = root.document) {
    if (!en) return;
    root.document.documentElement.lang = "en";
    scope.querySelectorAll("[data-en]").forEach((node) => {
      node.innerHTML = node.getAttribute("data-en");
    });
    for (const [from, to] of Object.entries(ATTRIBUTES))
      scope.querySelectorAll(`[${from}]`).forEach((node) => node.setAttribute(to, node.getAttribute(from)));
  }
  function set(next) {
    if (LANGS.includes(next) && next !== lang) {
      save(next);
      const url = new URL(root.location.href);
      url.searchParams.delete("lang");
      root.location.replace(url.href);
    }
  }
  const api = Object.freeze({ lang, en, T, record, apply, set });
  root.I18n = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
