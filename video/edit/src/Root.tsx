import React from "react";
import {
  cancelRender,
  Composition,
  continueRender,
  delayRender,
  staticFile,
  type CalculateMetadataFunction,
} from "remotion";
import shots from "../../shots.json";
import { fromJson, placeholder, type Clips, type Shot } from "./core/clips.ts";
import { FPS, H, W } from "./core/time.ts";
import { FilmView, planOf, type FilmProps } from "./Film.tsx";
import { fontsReady } from "./ui/style.tsx";

const waiting = delayRender("fonts");
fontsReady.then(() => continueRender(waiting), cancelRender);

// Reads every clip's json again on each load, so a re-filmed clip only needs a new render.
const json = (path: string) =>
  fetch(staticFile(path), { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
const metadata =
  (plan: "features" | "trailer"): CalculateMetadataFunction<FilmProps> =>
  async ({ props: { filmed, lang } }) => {
    const [music, ...list] = await Promise.all([
      json("edit/audio.json"),
      ...(shots as Shot[]).map(async (s) =>
        fromJson(s, filmed && !filmed.includes(s.id) ? null : await json(`clips/${s.bundle}/${s.id}.json`)),
      ),
    ]);
    const clips: Clips = Object.fromEntries(list.map((c) => [c.id, c])),
      film = planOf(plan, clips, lang);
    for (const song of film.songs)
      if (music && music.seconds * FPS < song.skip + song.dur)
        throw new Error(
          `${song.name} is shorter than its part of the film: add bars in scripts/songs.mjs or change song sooner`,
        );
    return { durationInFrames: film.total, props: { clips, music: Boolean(music), lang } };
  };
const Features: React.FC<FilmProps> = (p) => <FilmView plan="features" {...p} />;
const Trailer: React.FC<FilmProps> = (p) => <FilmView plan="trailer" {...p} />;
const shared = {
  fps: FPS,
  width: W,
  height: H,
  durationInFrames: 60,
  defaultProps: { clips: Object.fromEntries((shots as Shot[]).map((s) => [s.id, placeholder(s)])), music: false },
};
export const Root: React.FC = () => (
  <>
    <Composition id="Features" component={Features} {...shared} calculateMetadata={metadata("features")} />
    <Composition id="Trailer" component={Trailer} {...shared} calculateMetadata={metadata("trailer")} />
  </>
);
