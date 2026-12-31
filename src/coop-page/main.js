// The two-player page (coop.html): builds every part once and runs the frame loop.
import { runAutopilot } from "./autopilot.js";
import { initChat } from "./chat.js";
import { connect, initConnection, keepInTouch, openRoom, renderConnection } from "./connection.js";
import { initDeathReview } from "./death-review.js";
import { initDevTools } from "./dev-tools.js";
import { initEngines } from "./engines.js";
import { initGameView, renderTimer } from "./game-view.js";
import { initPicks } from "./picks.js";
import { room } from "./room.js";
import { gameScreen, initScreens } from "./screens.js";
import { initTeamRanking } from "./team-ranking.js";
import { isDevUnlocked } from "./tools-view.js";

function tick() {
  requestAnimationFrame(tick);
  renderConnection();
  if (gameScreen.classList.contains("hidden")) return;
  runAutopilot();
  room.session?.update();
  keepInTouch();
  renderTimer();
}

initEngines();
initScreens({ onHost: openRoom, onJoin: (code) => connect(code, false), isDevUnlocked });
initPicks();
initChat();
initGameView();
initDeathReview();
initTeamRanking();
initDevTools();
initConnection();
tick();
