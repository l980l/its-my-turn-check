// Renders a film and levels its sound: npm run render -- Features|Trailer [--concurrency 2] [--from 30 --to 40] [--chapter boss] [--out file.mp4]
// --sound: only the music or volumes changed, so the finished film keeps its picture and gets new sound.
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import { level, mux } from "./level.mjs";
import { build, DIR, EDIT, filmed, LANG, options, plans, time } from "./lib.mjs";

const {
  named,
  rest: [id],
} = options();
const { films, clips, missing } = await plans();
const film = films[id];
if (!film) throw new Error("Features 또는 Trailer를 적어 주세요");
const chapter = film.scenes.filter((s) => s.chapter === named.chapter);
if (named.chapter && !chapter.length)
  throw new Error(`no such chapter: ${[...new Set(film.scenes.map((s) => s.chapter))].join(", ")}`);
const from = chapter.length ? chapter[0].from : Math.round(Number(named.from || 0) * 60);
const to = Math.min(
  film.total,
  chapter.length ? chapter.at(-1).from + chapter.at(-1).dur : Math.round(Number(named.to || film.total / 60) * 60),
);
const whole = from === 0 && to === film.total;
const lost = missing.filter((m) => film.ids.includes(m.shot.id));
if (lost.length)
  console.log(`빠진 클립 ${lost.length}개는 자리 표시로 나와요: ${lost.map((m) => m.shot.id).join(", ")}`);
const name = id.toLowerCase() + (LANG === "en" ? "-en" : "");
const output = path.resolve(
  named.out ||
    (whole ? path.join(DIR, `its-my-turn-check-${name}.mp4`) : path.join(EDIT, `out/${name}-${from}-${to}.mp4`)),
);
mkdirSync(path.dirname(output), { recursive: true });
const video = output.replace(/\.mp4$/, ".video.mp4");
const sound = output.replace(/\.mp4$/, ".sound.wav");
const serveUrl = await build();
const composition = await selectComposition({ serveUrl, id, inputProps: filmed(clips), logLevel: "error" });
const began = Date.now();
let shown = 0;
if (composition.durationInFrames !== film.total) throw new Error("clips changed while starting: run it again");
if (named.sound) {
  const frames = Number(
    execFileSync(
      "ffprobe",
      ["-v", "error", "-select_streams", "v", "-show_entries", "stream=nb_frames", "-of", "csv=p=0", output],
      { encoding: "utf8" },
    ),
  );
  if (frames !== to - from)
    throw new Error(`the finished film has ${frames} frames, not ${to - from}: render it whole`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", output, "-map", "0:v", "-c", "copy", video]);
}
const kind = named.sound
  ? { codec: "wav", audioCodec: "pcm-16", outputLocation: sound }
  : {
      codec: "h264",
      audioCodec: "pcm-16",
      separateAudioTo: sound,
      outputLocation: video,
      crf: 16,
      x264Preset: "medium",
      imageFormat: "jpeg",
      jpegQuality: 94,
      colorSpace: "bt709",
    };
await renderMedia({
  ...kind,
  composition,
  serveUrl,
  inputProps: composition.props,
  frameRange: [from, to - 1],
  concurrency: Number(named.concurrency || 2),
  timeoutInMilliseconds: 180000,
  enforceAudioTrack: true,
  logLevel: "error",
  onProgress: ({ renderedFrames }) => {
    if (Date.now() - shown > 15000) {
      shown = Date.now();
      const s = (shown - began) / 1000;
      console.log(`${renderedFrames}/${to - from} 프레임 · ${(renderedFrames / s).toFixed(1)}fps`);
    }
  },
});

const audio = output.replace(/\.mp4$/, ".sound.m4a");
const result = level(sound, audio);
mux(video, audio, output);
rmSync(sound);
console.log(
  `${output}\n길이 ${time(to - from)} · 음량 ${result.lufs} LUFS · 최대 ${result.peak} dBTP · 렌더 ${((Date.now() - began) / 60000).toFixed(1)}분`,
);
