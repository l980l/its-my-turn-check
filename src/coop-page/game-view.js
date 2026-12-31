import { I18n, T, units } from "../core/text.js";
import { updateDeaths } from "./death-review.js";
import { $ } from "./dom.js";
import { engines, suspendEngines } from "./engines.js";
import { cameraViews, cameras, room, viewer } from "./room.js";
import { endScreen, showScreen } from "./screens.js";
import { finalScore, teamMultiplier } from "./start-pieces.js";
import { updateTools } from "./tools-view.js";

// The status line of each phase. The partner is named P1 or P2, the local player "내" ("your").
const PHASE_TEXTS = {
  planning({ current, eligible }, me) {
    const name = `P${current + 1}`;
    if (eligible.includes(me))
      return {
        title: "YOUR TURN",
        hint: T("내 차례 · 이동할 칸을 고르세요", "Your turn · Choose a tile"),
        turn: "mine",
      };
    const hint = T(`${name} 차례 · 칸을 누르면 이동을 추천해요`, `${name}’s turn · Tap a tile to suggest a move`);
    return { title: `${name} TURN`, hint, turn: "ally" };
  },
  acting({ actor }, me) {
    const name = `P${actor + 1}`;
    return actor === me
      ? { title: "YOUR MOVE", hint: T("내 기물이 움직이는 중입니다.", "Your piece is moving.") }
      : { title: `${name} MOVE`, hint: T(`${name}의 행동을 보고 있습니다.`, `Watching ${name}’s move.`) };
  },
  upgrade({ actor }, me) {
    const name = `P${actor + 1}`;
    return actor === me
      ? { title: "YOUR LEVEL UP", hint: T("내 보상 선택 중", "Choose your reward") }
      : { title: `${name} LEVEL UP`, hint: T(`${name} 보상 선택 중`, `${name} is choosing a reward`) };
  },
  risk: () => ({
    title: "RISK",
    hint: T("위험 계약 투표 · 둘 다 수락해야 계약이 걸립니다", "Risky Contract vote · Both must accept"),
  }),
  enemy: () => ({ title: "ENEMY TURN", hint: T("몬스터 이동", "Enemies are moving") }),
};

function renderStatusLine(flow) {
  const { title, hint, turn = "" } = (PHASE_TEXTS[flow.phase] || PHASE_TEXTS.enemy)(flow, viewer());
  const alone = room.host && room.peerAway && !room.localDev && flow.phase !== "over";
  $("#phaseText").textContent = room.paused ? "PAUSED" : title;
  $("#actionHint").dataset.turn = turn;
  $("#actionHint").textContent =
    (alone ? T("동료 연결이 끊겨 AUTO가 대신 움직입니다 · ", "Partner disconnected, AUTO is playing · ") : "") + hint;
}

function renderResult({ game, rankText, ranked, names }) {
  const { score, wave, kills } = game.world;
  const multiplier = teamMultiplier(game);
  const times = multiplier === 1 ? "" : ` × ${multiplier.toFixed(2).replace(/0$/, "")}`;
  $("#rankForm").hidden = room.localDev;
  $("#rankStatus").textContent = I18n.record(rankText || "");
  $("#rankSubmit").disabled = Boolean(ranked || names?.[room.slot]);
  suspendEngines();
  $("#endScore").textContent = finalScore(game).toLocaleString() + T("점", " pts");
  $("#endText").textContent = T(
    `팀 점수${times && ` ${score.toLocaleString()}점${times}`} · ${wave}턴 · ${kills}개 처치`,
    `Team score${times && ` ${score.toLocaleString()}${times}`} · ${units(wave, "turn")} · ${units(kills, "kill")}`,
  );
  showScreen(endScreen);
}

function present(engine, view, flow) {
  const players = engine.players();
  const planning = flow.phase === "planning";
  cameraViews[view] = cameras[view].update(flow, players);
  engine.present({
    view,
    focus: cameraViews[view].focus,
    paused: room.paused,
    interactive: planning && flow.eligible.includes(view) && players[view]?.alive,
    // While the partner plans, this player may suggest one of the partner's moves.
    planner: planning && flow.current !== view ? flow.current : null,
    hint: planning ? flow.hint || null : null,
    vote: flow.phase === "risk" ? { voters: flow.voters || [], votes: flow.votes || {} } : null,
  });
}

export function renderGame() {
  const { remote, localDev } = room;
  if (!remote) return;
  const { flow, game } = remote;
  if (remote.replays) room.replays = remote.replays;
  if (!room.session) engines[0].apply(game);
  present(engines[0], localDev ? 0 : room.slot, flow);
  if (localDev) {
    engines[1].apply(game);
    present(engines[1], 1, flow);
  }
  renderStatusLine(flow);
  if (flow.phase === "over") renderResult(remote);
  updateDeaths();
  updateTools();
}

// Untimed turns (the default) keep the bar full while someone is choosing.
export function renderTimer() {
  const { session, remote } = room;
  if (!remote) return;
  const { phase, duration, deadline } = remote.flow;
  const planning = phase === "planning";
  const left = session ? session.timeLeft() : Math.max(0, deadline - Date.now());
  const share = duration ? Math.max(0, Math.min(1, left / duration)) : 1;
  const percent = planning ? share * 100 : 0;
  $("#timerText").value = percent;
  $("#timerText").setAttribute(
    "aria-valuetext",
    planning && !duration
      ? T("시간 제한 없음", "No time limit")
      : `${T("남은 선택 시간 ", "Time left ") + Math.round(percent)}%`,
  );
}

export function initGameView() {
  $("#cameraButton").addEventListener("click", () => {
    if (room.remote && cameras[viewer()].toggle(engines[0].players())) renderGame();
  });
}
