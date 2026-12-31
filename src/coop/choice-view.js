import { state } from "../core/state.js";
import { T } from "../core/text.js";
import { ui } from "../ui/dom.js";
import { renderChoices } from "../ui/reward-screen.js";

const PICKED_MS = 900;

// The reward and risk windows of a team: who chooses, who watches, and what each of them said.
// `borrow(slot, draw)` draws with that player's progress; `refresh` redraws this board.
export function createChoiceView(session, { borrow, refresh }) {
  let seenChoice = 0;
  let holdUntil = 0;

  function voteText({ voters, votes }, slot) {
    const answer = (voter) => {
      if (!(voter in votes)) return T("고르는 중", "choosing");
      return votes[voter] ? T("수락", "Accept") : T("넘기기", "Skip");
    };
    const lines = voters.map(
      (voter) => `${voter === slot ? T("나", "You") : `P${voter + 1}`}${T(" ", ": ")}${answer(voter)}`,
    );
    return lines.join(" · ") + T("\n둘 다 수락해야 계약이 걸립니다.", "\nBoth of you must accept.");
  }

  // Every survivor votes on the risk contract; each sees the other's answer.
  function renderRisk(slot) {
    const { vote } = session;
    const voting = state.phase === "risk" && (vote ? vote.voters.includes(slot) : session.pendingOwner === slot);
    const isTeam = Boolean(vote && vote.voters.length > 1);
    ui.risk.classList.toggle("hidden", !voting);
    ui.riskVotes.hidden = !isTeam;
    ui.riskVotes.textContent = isTeam ? voteText({ voters: vote.voters, votes: vote.votes || {} }, slot) : "";
    ui.riskAccept.setAttribute("aria-pressed", String(vote?.votes?.[slot] === true));
    ui.riskDecline.setAttribute("aria-pressed", String(vote?.votes?.[slot] === false));
  }

  // After the choice the watcher keeps the panel a moment with the picked card lit.
  function showPick(slot) {
    const choice = session.lastChoice;
    if (!choice || choice.id === seenChoice) return false;
    seenChoice = choice.id;
    const card = ui.choices[choice.index];
    if (choice.slot === slot || !ui.upgradePanel.dataset.watching || !card) return false;
    // The rules already closed the panel; keep it up while the pick shows.
    ui.upgrade.classList.remove("hidden");
    card.classList.add("coop-picked");
    holdUntil = performance.now() + PICKED_MS;
    setTimeout(() => {
      if (!session.suspended) refresh();
    }, PICKED_MS + 20);
    return true;
  }

  function recommendText(recommendation, slot) {
    if (recommendation.slot === slot) return T("내 추천", "My pick");
    return T(`P${recommendation.slot + 1} 추천`, `P${recommendation.slot + 1}’s pick`);
  }

  // The teammate watches the reward choice read-only and may tap a card to
  // recommend it; the chooser sees that card marked.
  function renderReward(slot) {
    if (showPick(slot) || performance.now() < holdUntil) return;
    const { pendingOwner: owner, recommendation } = session;
    const choosing = state.phase === "upgrade" && owner != null;
    const watching = choosing && owner !== slot && Boolean(session.roster[owner]);
    ui.upgrade.classList.toggle("hidden", !choosing || (owner !== slot && !watching));
    ui.choices.forEach((button) => button.classList.remove("coop-picked"));
    ui.coopRewardNote.hidden = !watching;
    if (watching) ui.upgradePanel.dataset.watching = "true";
    else delete ui.upgradePanel.dataset.watching;
    if (!choosing) return;
    if (watching) {
      // The chooser's cards: reroll count and trait levels are theirs.
      borrow(owner, renderChoices);
      ui.reroll.disabled = true;
    } else renderChoices();
    ui.coopRewardNote.textContent = watching
      ? T(
          `P${owner + 1}${owner ? "가" : "이"} 고르는 중 · 카드를 누르면 추천합니다`,
          `P${owner + 1} is choosing · Tap a card to suggest it`,
        )
      : "";
    ui.choices.forEach((button, index) => {
      if (recommendation?.index === index) button.dataset.recommend = recommendText(recommendation, slot);
      else delete button.dataset.recommend;
    });
  }

  return {
    render(slot) {
      renderRisk(slot);
      renderReward(slot);
    },
  };
}
