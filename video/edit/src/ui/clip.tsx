import React from "react";
import { Audio, Freeze, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import type { Clip, Take } from "../core/clips.ts";
import { clamp, FPS } from "../core/time.ts";
import { C } from "../core/film.ts";
import { BODY, Piece, useLang } from "./style.tsx";

const url = (clip: Clip, file: string) => staticFile(`clips/${clip.bundle}/${file}`);
type Rect = { x: number; y: number; w: number; h: number };
/** The part of the picture that holds the board, below the score, traits and XP bar. */
function boardOf(clip: Clip): Rect {
  const { width: w, height: h } = clip;
  // Co-op has two corner buttons and the turn line at the bottom: a tighter view would cut them in half.
  if (clip.view === "close" && clip.bundle === "coop") return { x: 0, y: 156, w, h: 824 };
  if (clip.view === "close") return { x: 0, y: 156, w, h: h - 156 };
  if (clip.view === "half") return { x: 0, y: 160, w, h: h - 160 };
  if (clip.view === "pc") return { x: 0, y: 150, w, h: h - 150 };
  return { x: 0, y: 0, w, h };
}
export function cropRect(
  clip: Clip,
  aspect: number,
  crop: "full" | "board",
  zoom = 1,
  look = { x: 0.5, y: 0.5 },
): Rect {
  const r = crop === "board" ? boardOf(clip) : { x: 0, y: 0, w: clip.width, h: clip.height };
  // A wide strip of the solo board can sit above the settings button instead of cutting it in half.
  if (crop === "board" && clip.view === "close" && zoom === 1 && r.w / aspect <= 824) r.h = 824;
  const w = Math.min(r.w, r.h * aspect) / zoom,
    h = w / aspect;
  return { x: r.x + (r.w - w) * look.x, y: r.y + (r.h - h) * look.y, w, h };
}
const Stand: React.FC<{ clip: Clip; w: number; h: number; file: number }> = ({ clip, w, h, file }) => {
  const f = useCurrentFrame(),
    en = useLang() === "en",
    s = Math.min(w, h),
    cell = s / 7,
    piece = ["queen", "rook", "bishop", "knight", "king", "pawn"][
      [...clip.id].reduce((a, c) => a + c.charCodeAt(0), file) % 6
    ];
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        background: `radial-gradient(circle, #1d1942, ${C.bg})`,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: "conic-gradient(#ffffff0d 25%, transparent 0 50%, #ffffff0d 0 75%, transparent 0)",
          backgroundSize: `${cell * 2}px ${cell * 2}px`,
          backgroundPosition: `${f * 0.4}px 0`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: s * 0.03,
        }}
      >
        <Piece kind={piece} size={s * 0.34} color="#ffffff55" glow={false} />
        <div style={{ fontFamily: BODY, fontSize: clamp(s * 0.05, 16, 40), color: "#ffffff88", textAlign: "center" }}>
          {en ? "Not filmed yet" : "촬영 대기"}
          <br />
          {clip.id}
        </div>
      </div>
    </div>
  );
};
/** Plays a take inside a w×h box. Before its start and past its end it holds still. */
export const ClipView: React.FC<{
  clip: Clip;
  take: Take;
  w: number;
  h: number;
  crop?: "full" | "board";
  zoom?: number;
  look?: { x: number; y: number };
  file?: number;
}> = ({ clip, take, w, h, crop = "full", zoom = 1, look, file = 0 }) => {
  const f = useCurrentFrame(),
    box: React.CSSProperties = { position: "relative", width: w, height: h, overflow: "hidden", background: C.bg };
  if (!clip.ready || !clip.files[file])
    return (
      <div style={box}>
        <Stand clip={clip} w={w} h={h} file={file} />
      </div>
    );
  const r = cropRect(clip, w / h, crop, zoom, look),
    k = w / r.w,
    first = Math.round(take.from * FPS),
    rate = take.rate || 1;
  const last =
      take.rate === 0 ? 0 : Math.max(0, Math.min(take.dur - 1, Math.floor((clip.seconds * FPS - 2 - first) / rate))),
    outside = f < take.at || f - take.at > last;
  return (
    <div style={box}>
      <Freeze frame={take.at + clamp(f - take.at, 0, last)} active={outside}>
        <Sequence layout="none" from={take.at} durationInFrames={last + 2}>
          <OffthreadVideo
            muted
            delayRenderTimeoutInMilliseconds={180000}
            delayRenderRetries={2}
            src={url(clip, clip.files[file])}
            trimBefore={Math.min(first, Math.floor(clip.seconds * FPS) - 2)}
            playbackRate={rate}
            style={{
              position: "absolute",
              left: -r.x * k,
              top: -r.y * k,
              width: clip.width * k,
              height: clip.height * k,
              maxWidth: "none",
            }}
          />
        </Sequence>
      </Freeze>
    </div>
  );
};
/** The clip's own game sounds; the music in <id>.bgm.wav is left out because the film has its own. */
export const ClipSound: React.FC<{ clip: Clip; take: Take; volume: number }> = ({ clip, take, volume }) => {
  if (!clip.ready || !take.rate) return null;
  const dur = Math.min(take.dur, Math.floor(((clip.seconds - take.from) * FPS) / take.rate));
  if (dur < 2) return null;
  return (
    <Sequence layout="none" from={take.at} durationInFrames={dur}>
      <Audio
        src={url(clip, `${clip.id}.sfx.wav`)}
        trimBefore={Math.round(take.from * FPS)}
        playbackRate={take.rate}
        volume={(f) => volume * clamp(Math.min(f / 2, (dur - f) / 5), 0, 1)}
      />
    </Sequence>
  );
};
