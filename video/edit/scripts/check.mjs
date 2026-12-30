// Checks the text of both films: every Korean line needs its English in src/core/en.ts, and the layouts hold no text of their own.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fromJson } from "../src/core/clips.ts";
import { EN, english } from "../src/core/en.ts";
import { features } from "../src/core/features.ts";
import { trailer } from "../src/core/trailer.ts";

const HANGUL = /[ㄱ-ㅎㅏ-ㅣ가-힣]/;
const EDIT = path.resolve(import.meta.dirname, "..");
const wrong = [];
// The text does not depend on what is filmed, so stand-in clips will do.
const clips = Object.fromEntries(
  JSON.parse(readFileSync(path.join(EDIT, "../shots.json"), "utf8")).map((s) => [s.id, fromJson(s, null)]),
);
for (const [name, film] of Object.entries({ Features: features(clips), Trailer: trailer(clips) })) {
  const lost = new Set();
  const done = english(film, (text) => lost.add(text));
  for (const text of lost) wrong.push(`${name}: no English for "${text}"`);
  // Anything english() does not know about, such as a new field.
  if (!lost.size)
    for (const scene of done.scenes)
      for (const [key, value] of Object.entries(scene))
        if (HANGUL.test(JSON.stringify(value) ?? "")) wrong.push(`${name} ${scene.key}: Korean left in ${key}`);
}
for (const [ko, en] of Object.entries(EN)) if (HANGUL.test(en)) wrong.push(`en.ts: Korean in the English of "${ko}"`);
for (const file of readdirSync(path.join(EDIT, "src/ui")))
  readFileSync(path.join(EDIT, "src/ui", file), "utf8")
    .split("\n")
    .forEach((line, i) => {
      if (HANGUL.test(line.replace(/\ben \? "[^"]*" : "[^"]*"/g, "")))
        wrong.push(`src/ui/${file}:${i + 1}: Korean text outside the film`);
    });
if (wrong.length) {
  console.error(wrong.join("\n"));
  process.exit(1);
}
console.log("한국어·영어 자막 확인 완료");
