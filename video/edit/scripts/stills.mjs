// Renders one picture per scene: npm run stills -- [Features|Trailer] [--chapter traits,boss] [--layout deck] [--clip trait-magnet] [--first] [--at 0.62] [--scale 0.5]
import { mkdirSync } from "node:fs";
import path from "node:path";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { build, EDIT, filmed, LANG, options, plans, time } from "./lib.mjs";

const { named, rest } = options();
const wanted = rest.length ? rest : ["Features", "Trailer"];
const serveUrl = await build();
const browser = await openBrowser("chrome");
const { films, clips } = await plans();
const inputProps = filmed(clips);
const has = (list, value) => !list || String(list).split(",").includes(value);
try {
  for (const id of wanted) {
    const composition = await selectComposition({
      serveUrl,
      id,
      inputProps,
      puppeteerInstance: browser,
      logLevel: "error",
    });
    const dir = path.resolve(
      named.out || path.join(EDIT, LANG === "en" ? "out/stills-en" : "out/stills"),
      id.toLowerCase(),
    );
    mkdirSync(dir, { recursive: true });
    const seen = new Set();
    const jobs = films[id].scenes
      .map((scene, i) => ({ scene, i }))
      .filter(
        ({ scene }) =>
          has(named.chapter, scene.chapter) &&
          has(named.layout, scene.layout) &&
          (!named.clip || scene.takes.some((t) => has(named.clip, t.id))) &&
          !(named.first && seen.has(scene.chapter + scene.layout)) &&
          seen.add(scene.chapter + scene.layout),
      );
    // Two at a time: clips are often being filmed on the same computer.
    await Promise.all(
      Array.from({ length: Number(named.concurrency || 2) }, (_, n) => n).map(async () => {
        for (let job; (job = jobs.shift());) {
          const { scene, i } = job;
          const frame = scene.from + Math.min(scene.dur - 1, Math.round(scene.dur * Number(named.at || 0.62)));
          const output = path.join(
            dir,
            `${String(i).padStart(3, "0")}-${scene.chapter}-${scene.takes[0]?.id || scene.layout}.png`,
          );
          await renderStill({
            composition,
            serveUrl,
            frame,
            output,
            puppeteerInstance: browser,
            scale: Number(named.scale || 1),
            timeoutInMilliseconds: 180000,
            inputProps: composition.props,
            logLevel: "error",
          });
          console.log(`${time(frame)}  ${output}`);
        }
      }),
    );
  }
} finally {
  await browser.close({ silent: true });
}
