import { runOptions } from "../core/run-options.js";
import { T } from "../core/text.js";
import { ui } from "../ui/dom.js";

const DEV_PASSWORD_HASH = "c4876de490dcf38b74d6c0d4f120cf01126c3d6a3a49b93ec81caae38ea1497e";
let passwordTarget = "dev";

function openPreModePicker() {
  if (!runOptions.devUnlocked) {
    openDevPassword("pre");
    return;
  }
  ui.preModeScreen.classList.remove("hidden");
}

function chooseLegacyPieces() {
  const label = "PRE MODE · LEGACY PIECES";
  runOptions.legacyPieces = true;
  ui.preModeButton.lastChild.textContent = "PRE";
  ui.preModeButton.title = label;
  ui.preModeButton.setAttribute("aria-label", label);
  ui.preModeButton.classList.add("active");
  ui.preModeScreen.classList.add("hidden");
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
  const password = ui.devPasswordInput.value;
  if (!password) {
    ui.devPasswordStatus.textContent = T("비밀번호를 입력하세요.", "Enter the password.");
    return;
  }
  try {
    const bytes = new TextEncoder().encode(password);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const hash = [...new Uint8Array(digest)].map((n) => n.toString(16).padStart(2, "0")).join("");
    if (hash !== DEV_PASSWORD_HASH) {
      ui.devPasswordStatus.textContent = T("비밀번호가 맞지 않습니다.", "Wrong password.");
      ui.devPasswordInput.select();
      return;
    }
    runOptions.devUnlocked = true;
    sessionStorage.setItem("its-my-turn-dev-unlocked", "1");
    if (passwordTarget === "pre") openPreModePicker();
    else ui.devToggle.checked = true;
    closeDevPassword();
  } catch (_) {
    ui.devPasswordStatus.textContent = T(
      "인증을 처리할 수 없습니다. 다시 시도하세요.",
      "Couldn’t check the password. Please try again.",
    );
  }
}

// DEV and PRE are developer switches: hidden until the build label is tapped five
// times within three seconds, or shown at once when this session already unlocked them.
let buildTaps = [];

export function initDevAccess() {
  ui.modeToggles.hidden = !runOptions.devUnlocked;
  ui.buildVersion.addEventListener("click", () => {
    const now = performance.now();
    buildTaps = buildTaps.filter((time) => now - time < 3000).concat(now);
    if (buildTaps.length >= 5) ui.modeToggles.hidden = false;
  });
  ui.devToggle.addEventListener("change", () => {
    if (ui.devToggle.checked && !runOptions.devUnlocked) {
      ui.devToggle.checked = false;
      openDevPassword("dev");
    }
  });
  ui.preModeButton.addEventListener("click", openPreModePicker);
  ui.preLegacyButton.addEventListener("click", chooseLegacyPieces);
  ui.preModeClose.addEventListener("click", () => ui.preModeScreen.classList.add("hidden"));
  ui.devPasswordSubmit.addEventListener("click", unlockDevPassword);
  ui.devPasswordCancel.addEventListener("click", closeDevPassword);
  ui.devPasswordInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") unlockDevPassword();
  });
}
