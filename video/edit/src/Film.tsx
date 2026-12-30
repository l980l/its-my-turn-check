import React, { useMemo } from "react";
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import type { Clips } from "./core/clips.ts";
import { C, type Film, type Scene } from "./core/film.ts";
import { english, type Lang } from "./core/en.ts";
import { features } from "./core/features.ts";
import { trailer } from "./core/trailer.ts";
import { clamp } from "./core/time.ts";
import { ClipSound } from "./ui/clip.tsx";
import { LAYOUTS } from "./ui/layouts.tsx";
import { Language } from "./ui/style.tsx";

export type FilmProps = { clips: Clips; music: boolean; filmed?: string[]; lang?: Lang };
const CUTS = { features, trailer };
export const planOf = (plan: keyof typeof CUTS, clips: Clips, lang?: Lang): Film =>
  lang === "en" ? english(CUTS[plan](clips)) : CUTS[plan](clips);
const LEAD = 10,
  SPAN = 26;

/** Covers the cut itself; both neighbours keep their full length. */
const Cover: React.FC<{ scene: Scene }> = ({ scene }) => {
  const f = useCurrentFrame();
  if (scene.enter === "flash")
    return (
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle, #fff, ${scene.color})`,
          opacity:
            f < LEAD
              ? interpolate(f, [LEAD - 3, LEAD], [0, 0.55], { extrapolateLeft: "clamp" })
              : interpolate(f, [LEAD, LEAD + 10], [0.8, 0], { extrapolateRight: "clamp" }),
        }}
      />
    );
  if (scene.enter === "slash") {
    const x = interpolate(f, [0, SPAN], [-3300, 3300]);
    return (
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            left: 960 - 1500 + x,
            top: -100,
            width: 3000,
            height: 1280,
            transform: "skewX(-20deg)",
            background: `linear-gradient(90deg, ${C.pink} 0 40px, ${scene.color} 0 130px, ${C.bg} 0 2870px, ${scene.color} 0 2960px, #fff 0)`,
          }}
        />
      </AbsoluteFill>
    );
  }
  // Chess squares close over the old shot and open on the new one.
  return (
    <AbsoluteFill>
      {Array.from({ length: 40 }, (_, i) => {
        const x = i % 8,
          y = Math.floor(i / 8),
          wait = (x + (4 - y)) * 0.55,
          k = f < LEAD ? clamp((f - wait * 0.7) / 3.5, 0, 1) : 1 - clamp((f - LEAD - 1 - wait) / 6, 0, 1);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x * 240 - 1,
              top: y * 216 - 1,
              width: 242,
              height: 218,
              transform: `scale(${k})`,
              background: (x + y) % 2 ? C.bg : mixDark(scene.color),
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
const mixDark = (hex: string) => `color-mix(in srgb, ${hex} 38%, ${C.bg})`;

/** Room left in the mix so that sounds that land together do not clip; render.mjs brings the level back up. */
const HEAD = 0.5;
/** How loud each clip's own sounds are. Clips that play together share the room. */
const LEVEL: Partial<Record<Scene["layout"], number>> = {
  split: 0.5,
  grid: 0.35,
  strips: 0.4,
  phones: 0.5,
  tilt: 0.7,
  bleed: 0.65,
  band: 0.65,
  deck: 0.7,
  formula: 0.75,
};
const SLAM: Partial<Record<Scene["layout"], [string, number, number]>> = {
  chapter: ["slam", 22, 0.7],
  title: ["boom", 0, 0.8],
  boss: ["boom", 0, 0.9],
  words: ["slam", 0, 0.5],
  end: ["rise", 4, 0.8],
  formula: ["rise", 28, 0.45],
};
/** Songs change with the chapters; inside one, only the level moves between scenes. */
const bgmAt = (film: Film, f: number) => {
  let i = 0;
  while (i + 1 < film.scenes.length && film.scenes[i + 1].from <= f) i++;
  const level = (s?: Scene) => (s?.bgm === "off" ? [0, 0] : s?.bgm === "low" ? [0, 1] : [1, 0]),
    a = level(film.scenes[i - 1] ?? film.scenes[0]),
    b = level(film.scenes[i]),
    t = clamp((f - film.scenes[i].from) / 8, 0, 1),
    out = clamp((film.total - f) / 90, 0, 1);
  return [0, 1].map((k) => (a[k] + (b[k] - a[k]) * t) * out);
};

export const FilmView: React.FC<FilmProps & { plan: keyof typeof CUTS }> = ({ plan, clips, music, lang = "ko" }) => {
  const film = useMemo(() => planOf(plan, clips, lang), [plan, clips, lang]);
  return (
    <Language.Provider value={lang}>
      <AbsoluteFill style={{ background: C.bg }}>
        {film.scenes.map((scene) => {
          const View = LAYOUTS[scene.layout];
          return (
            <Sequence
              key={scene.key}
              name={`${scene.chapter} · ${scene.title || scene.takes[0]?.id || scene.layout}`}
              from={scene.from}
              durationInFrames={scene.dur}
            >
              <View scene={scene} clips={clips} />
              {scene.layout !== "wall" &&
                scene.takes.map((take, i) => (
                  <ClipSound key={i} clip={clips[take.id]} take={take} volume={(LEVEL[scene.layout] ?? 0.9) * HEAD} />
                ))}
              {music && SLAM[scene.layout] && (
                <Sequence layout="none" from={SLAM[scene.layout]![1]}>
                  <Audio
                    src={staticFile(`edit/${SLAM[scene.layout]![0]}.wav`)}
                    volume={SLAM[scene.layout]![2] * HEAD}
                  />
                </Sequence>
              )}
            </Sequence>
          );
        })}
        {film.scenes.map(
          (scene) =>
            scene.enter !== "cut" &&
            scene.from > 0 && (
              <Sequence key={"t" + scene.key} name="전환" from={scene.from - LEAD} durationInFrames={SPAN}>
                <Cover scene={scene} />
              </Sequence>
            ),
        )}
        {music &&
          film.songs.map((song) => (
            <Sequence
              key={song.from}
              name={`BGM · ${song.name}`}
              from={song.from}
              durationInFrames={song.dur}
              layout="none"
            >
              {["", "-low"].map((kind, k) => (
                <Audio
                  key={kind}
                  src={staticFile(`edit/${song.name}${kind}.wav`)}
                  trimBefore={song.skip}
                  volume={(f) =>
                    bgmAt(film, song.from + f)[k] * clamp((song.dur - f) / 6, 0, 1) * [0.5, 0.65][k] * HEAD
                  }
                />
              ))}
            </Sequence>
          ))}
      </AbsoluteFill>
    </Language.Provider>
  );
};
