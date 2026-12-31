import { RUNS, playOn, startRun } from "./lib.mjs";
const play = (id, title, run, seed, view = "close") => ({
  id,
  title,
  view,
  seed,
  async run(t) {
    await startRun(t, run, seed);
    await t.roll();
    await playOn(t, run.seconds);
    await t.wait(400);
  },
});
export default [
  play("play-early", "실제 플레이 · 초반", RUNS.early, 14),
  play("play-mid", "실제 플레이 · 중반", RUNS.mid, 15),
  play("play-late", "실제 플레이 · 후반", RUNS.late, 11),
  {
    id: "phone-portrait",
    title: "세로 폰",
    view: "portrait",
    async run(t) {
      await startRun(t, RUNS.portrait, 7);
      await t.cursor(false);
      await t.roll();
      // The first reward is picked by touch, after opening its description; AUTO plays the rest.
      let picked = false;
      await playOn(t, RUNS.portrait.seconds, async (now) => {
        if (picked || now[3] !== "upgrade") return;
        picked = true;
        await t.ev("__S.autoPlay = false");
        await t.wait(700);
        await t.cursor();
        await t.click('.upgrade-info[data-choice="1"]', { time: 500 });
        await t.wait(1300);
        await t.click('.upgrade-choice[data-choice="1"]', { time: 420 });
        t.mark("pick");
        await t.wait(250);
        await t.cursor(false);
        await t.ev("__S.autoPlay = true; __S.autoElapsed = 0");
      });
    },
  },
  play("phone-landscape", "가로 폰", RUNS.landscape, 19, "landscape"),
];
