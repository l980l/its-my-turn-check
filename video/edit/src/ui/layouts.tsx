import React from "react";
import { AbsoluteFill, Img, interpolate, interpolateColors, useCurrentFrame } from "remotion";
import endArt from "../../../../assets/its-my-turn-check-desktop-art.png";
import { cueFrames, takeMarks, type Clip, type Clips, type Cue, type Take } from "../core/clips.ts";
import { C, type Label, type Scene } from "../core/film.ts";
import { BEAT, clamp, FPS, NOTE } from "../core/time.ts";
import { ClipView } from "./clip.tsx";
import { Burst, Checker, DISPLAY, Floor, latin, mix, Piece, Text, useIn, usePop } from "./style.tsx";

type P = { scene: Scene; clips: Clips };
const NOTE_F = NOTE * FPS;
/** Largest size at which the longest word still fits the width. Hangul is about 1 em wide, Bungee 0.76. */
export const fit = (text: string, width: number, max: number) => {
  const longest = Math.max(...text.split(" ").map((w) => [...w].reduce((a, c) => a + (c > "\u2fff" ? 0.99 : 0.76), 0)));
  return Math.min(max, Math.floor(width / longest));
};
/** English names run longer than Korean ones: the largest size at which one fits on a single line. Korean keeps `max`. */
const oneLine = (text: string, width: number, max: number) =>
  latin(text) ? Math.min(max, Math.floor(width / [...text].reduce((a, c) => a + (c === " " ? 0.24 : 0.72), 0))) : max;
const active = (takes: Take[], f: number) => {
  let i = 0;
  takes.forEach((t, k) => {
    if (f >= t.at) i = k;
  });
  return i;
};
/** A little push on every kill, taken from the clip's own marks. */
const usePunch = (clip: Clip | undefined, take: Take | undefined, amount = 0.018) => {
  const f = useCurrentFrame();
  if (!clip || !take) return 0;
  const m = takeMarks(clip, take)
    .filter((k) => !/^(lv|page|size|open|scroll)/i.test(k.name) && f - take.at >= k.frame)
    .at(-1);
  return m ? amount * Math.exp(-(f - take.at - m.frame) / 7) : 0;
};

// Marks that are not a hit or an effect going off.
const CALM =
  /^(lv|telegraph|rage|open|dodge|seal|offer|accept|contract|page|scroll|reach|enemy|my turn|move|cards|levelup|detail|reroll|pick|ready|room|joined|start|end|size)/i;
/** The camera closes in on a hit and stays there until the cut. It backs off, quickly, only when the next hit is far away. The player stands in the middle of the board, and the CHAIN line just above it stays in frame. */
const useCloser = (clip: Clip, take: Take, zoom = 1.3) => {
  const f = useCurrentFrame() - take.at;
  if (zoom <= 1) return 1;
  const ease = (v: number) => {
    const t = clamp(v, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const hits = takeMarks(clip, take).filter((m) => !CALM.test(m.name));
  return (
    1 +
    (zoom - 1) *
      Math.max(
        0,
        ...hits.map(
          (m, i) =>
            ease((f - m.frame + 18) / 16) *
            (hits[i + 1]?.frame - m.frame > 110 ? 1 - ease((f - m.frame - 32) / 10) : 1),
        ),
      )
  );
};
const ON_BOARD = { x: 0.5, y: 0.2 },
  IN_FULL = { x: 0.5, y: 0.8 };
/** A view of the board alone that closes in on hits. */
const Close: React.FC<{ clip: Clip; take: Take; w: number; h: number; zoom?: number; base?: number }> = ({
  clip,
  take,
  w,
  h,
  zoom,
  base = 1,
}) => (
  <ClipView
    clip={clip}
    take={take}
    w={w}
    h={h}
    crop="board"
    zoom={base * useCloser(clip, take, zoom)}
    look={ON_BOARD}
  />
);

/** One caption line at a time, with a pawn that hops a square whenever the line changes. */
const Caption: React.FC<{
  cues: Cue[];
  frames: number[];
  color: string;
  size?: number;
  align?: "center" | "left";
  width?: number;
}> = ({ cues, frames, color, size = 64, align = "center", width = 1760 }) => {
  const f = useCurrentFrame();
  let i = 0;
  frames.forEach((k, n) => {
    if (f >= k) i = n;
  });
  if (!cues.length) return null;
  const t = clamp((f - frames[i] - (i ? 0 : 5)) / 10, 0, 1),
    e = 1 - (1 - t) ** 3,
    hop = Math.sin(Math.PI * t) * 22;
  return (
    <div
      style={{
        width,
        display: "flex",
        alignItems: "center",
        justifyContent: align === "center" ? "center" : "flex-start",
        gap: 22,
      }}
    >
      {align === "center" && (
        <Piece
          kind="pawn"
          size={size * 0.98}
          color={color}
          style={{ flex: "none", transform: `translateY(${-hop}px)` }}
        />
      )}
      <div
        style={{
          opacity: e,
          transform: `translateY(${(1 - e) * 26}px)`,
          clipPath: `inset(-20px ${(1 - e) * 60}% -20px -20px)`,
        }}
      >
        <Text
          plain
          size={size}
          stroke={1.7}
          style={{
            whiteSpace: align === "center" ? "nowrap" : "normal",
            textWrap: align === "center" ? undefined : "balance",
          }}
        >
          {cues[i].text}
        </Text>
      </div>
    </div>
  );
};
const Frame: React.FC<{
  color: string;
  w: number;
  h: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ color, w, h, style, children }) => (
  <div
    style={{
      position: "absolute",
      width: w,
      height: h,
      boxShadow: `0 0 0 3px ${color}, 0 0 46px ${color}55, 0 30px 80px #000a`,
      background: C.bg,
      ...style,
    }}
  >
    {children}
  </div>
);
const Pips: React.FC<{ step?: number; steps?: number; color: string }> = ({ step, steps, color }) => {
  const e = useIn(0, 12);
  if (step == null || !steps) return null;
  return (
    <div style={{ display: "flex", gap: 12 }}>
      {Array.from({ length: steps }, (_, i) => (
        <div
          key={i}
          style={{
            width: i === step ? 30 + 34 * e : 30,
            height: 16,
            background: i <= step ? color : "#ffffff22",
            boxShadow: i === step ? `0 0 22px ${color}` : undefined,
          }}
        />
      ))}
    </div>
  );
};
/** Shows which half of a before/after clip is on screen. Hidden when the clip does not say. */
const Level: React.FC<{ badge?: [string, string]; clip: Clip; take: Take; size?: number }> = ({
  badge,
  clip,
  take,
  size = 64,
}) => {
  const f = useCurrentFrame() - take.at;
  if (!badge) return null;
  const up = clip.ready
    ? (takeMarks(clip, take).find((m) => /^lv\s*\.?5/i.test(m.name))?.frame ??
      (clip.marks.some((m) => /^lv\s*\.?5/i.test(m.name)) ? 0 : null))
    : take.dur / 2;
  if (up == null) return null;
  const high = f >= up,
    t = high ? clamp((f - up) / 12, 0, 1) : 1,
    color = high ? C.gold : "#c6cce6";
  return (
    <div
      style={{
        display: "inline-block",
        padding: "4px 18px 6px",
        background: "#08091af0",
        boxShadow: `inset 0 0 0 3px ${color}`,
        transform: `scale(${1 + (1 - t) * 0.5})`,
        transformOrigin: "left center",
      }}
    >
      <Text size={size} color={color}>
        {badge[high ? 1 : 0]}
      </Text>
    </div>
  );
};

// Nearly full screen, with the caption on its own strip so it never covers the board.
const Cinema: React.FC<P> = ({ scene, clips }) => {
  const f = useCurrentFrame(),
    i = active(scene.takes, f),
    take = scene.takes[i],
    clip = clips[take.id],
    e = useIn(0, 18),
    punch = usePunch(clip, take),
    closer = useCloser(clip, take, scene.near ?? 1),
    w = 1632,
    h = 918;
  const jump = i ? Math.max(0, 1 - (f - take.at) / 8) : 0,
    caught =
      clip.id === "checkmate" ? takeMarks(clip, take).find((m) => /capt|shatter|dead/i.test(m.name))?.frame : undefined,
    shake = caught != null && f > caught ? Math.exp(-(f - caught) / 14) * 16 : 0;
  const marks = takeMarks(clip, take),
    find = (r?: string, or = 0) => (r ? (marks.find((m) => new RegExp(r, "i").test(m.name))?.frame ?? or) : or),
    ease = (v: number) => {
      const t = clamp(v, 0, 1);
      return t * t * (3 - 2 * t);
    };
  const near = scene.push
    ? ease((f - take.at - find(scene.push.in) - 8) / 16) *
      (scene.push.out ? 1 - ease((f - take.at - find(scene.push.out, 1e6) - 4) / 10) : 1)
    : 0;
  return (
    <AbsoluteFill>
      <Checker color={scene.color} />
      <Frame
        color={scene.color}
        w={w}
        h={h}
        style={{
          left: 144 + Math.sin(f * 2.1) * shake,
          top: 22 + Math.cos(f * 2.7) * shake,
          transform: `scale(${mix(0.94, 1, e) + punch})`,
        }}
      >
        <ClipView
          clip={clip}
          take={take}
          w={w}
          h={h}
          zoom={scene.near ? closer : 1 + near * ((scene.push?.zoom ?? 1) - 1)}
          look={scene.near ? IN_FULL : undefined}
        />
        <AbsoluteFill style={{ background: scene.color, opacity: jump * 0.5 }} />
        {caught != null && (
          <AbsoluteFill
            style={{ boxShadow: `inset 0 0 260px ${C.red}`, opacity: f > caught ? Math.exp(-(f - caught) / 40) : 0 }}
          />
        )}
      </Frame>
      <div style={{ position: "absolute", left: 80, top: 952, height: 116, display: "flex", alignItems: "center" }}>
        <Caption cues={scene.cues} frames={cueFrames(scene.cues, clip, scene.takes)} color={scene.color} />
      </div>
    </AbsoluteFill>
  );
};
// The board alone, large and square, facing large type.
const Board: React.FC<P> = ({ scene, clips }) => {
  const take = scene.takes[0],
    clip = clips[take.id],
    e = useIn(0, 20),
    t = useIn(4, 18),
    punch = usePunch(clip, take),
    side = scene.flip ? 1 : -1,
    title = scene.title || "",
    size = fit(title, 690, 150);
  return (
    <AbsoluteFill>
      <Checker color={scene.color} angle={scene.flip ? 12 : -12} />
      <Frame
        color={scene.color}
        w={1120}
        h={1000}
        style={{
          top: 40,
          left: scene.flip ? 760 : 40,
          transform: `translateX(${side * (1 - e) * 260}px) scale(${1 + punch})`,
        }}
      >
        <Close clip={clip} take={take} w={1120} h={1000} />
      </Frame>
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: scene.flip ? 40 : 1200,
          width: 690,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 34,
          opacity: t,
          transform: `translateX(${-side * (1 - t) * 120}px)`,
        }}
      >
        <Pips step={scene.step} steps={scene.steps} color={scene.color} />
        {scene.sub && (
          <Text plain size={52} color="#c6cce6">
            {scene.sub}
          </Text>
        )}
        <Text size={size} color={scene.color} glow={scene.color + "88"}>
          {title}
        </Text>
        <div style={{ minHeight: 170 }}>
          <Caption
            cues={scene.cues}
            frames={cueFrames(scene.cues, clip, scene.takes)}
            color={scene.color}
            size={62}
            align="left"
            width={690}
          />
        </div>
        <div style={{ alignSelf: "flex-start" }}>
          <Level badge={scene.labels[0]?.badge} clip={clip} take={take} size={104} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
// Side by side columns; the one in play opens up.
const Accordion: React.FC<P> = ({ scene, clips }) => {
  const f = useCurrentFrame(),
    n = scene.takes.length,
    gap = 20,
    wide = 780,
    thin = (1800 - gap * (n - 1) - wide) / (n - 1),
    now = active(scene.takes, f),
    h = 780,
    t = clamp((f - scene.takes[now].at) / 16, 0, 1),
    e = 1 - (1 - t) ** 4;
  const share = (i: number) => (i === now ? (now === 0 ? 1 : e) : i === now - 1 ? 1 - e : 0);
  let x = 60;
  return (
    <AbsoluteFill>
      <Floor color={scene.color} opacity={0.2} />
      {scene.takes.map((take, i) => {
        const clip = clips[take.id],
          label = scene.labels[i],
          k = share(i),
          w = mix(thin, wide, k),
          left = x,
          color = label.color || scene.color;
        x += w + gap;
        return (
          <React.Fragment key={take.id}>
            <Frame color={k > 0.5 ? color : "#ffffff30"} w={w} h={h} style={{ left, top: 30, overflow: "hidden" }}>
              <div
                style={{
                  position: "absolute",
                  left: (w - wide) / 2,
                  filter: k < 0.5 ? "saturate(.35) brightness(.5)" : undefined,
                }}
              >
                <Close clip={clip} take={take} w={wide} h={h} />
              </div>
              {label.piece && k < 0.99 && (
                <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", opacity: 1 - k }}>
                  <Piece kind={label.piece} size={150} color={color} />
                </div>
              )}
            </Frame>
            <div
              style={{
                position: "absolute",
                left: left - 30,
                width: w + 60,
                top: 826,
                height: 96,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 26,
              }}
            >
              <Text
                size={
                  latin(label.name)
                    ? mix(oneLine(label.name, w + 40, 50), oneLine(label.name, w + (label.badge ? -190 : 40), 78), k)
                    : Math.min(mix(50, 78, k), fit(label.name.replaceAll(" ", ""), w + 50, 78))
                }
                color={k > 0.5 ? color : "#aab1cf"}
                glow={k > 0.5 ? color + "77" : undefined}
                style={{ whiteSpace: "nowrap" }}
              >
                {label.name}
              </Text>
              {i === now && k > 0.8 && <Level badge={label.badge} clip={clip} take={take} />}
            </div>
          </React.Fragment>
        );
      })}
      <div style={{ position: "absolute", left: 80, top: 942, height: 110, display: "flex", alignItems: "center" }}>
        <Caption
          cues={scene.labels.map((l) => ({ text: l.line || "" }))}
          frames={scene.takes.map((t) => t.at)}
          color={scene.labels[now].color || scene.color}
          size={60}
        />
      </div>
    </AbsoluteFill>
  );
};
// Two-player boards need their full width to keep the ally in view, so clips take turns on one wide stage.
const Tabs: React.FC<P> = ({ scene, clips }) => {
  const f = useCurrentFrame(),
    now = active(scene.takes, f),
    take = scene.takes[now],
    clip = clips[take.id],
    t = clamp((f - take.at) / 13, 0, 1),
    e = 1 - (1 - t) ** 4,
    w = 1800,
    h = 762,
    color = scene.labels[now].color || scene.color,
    punch = usePunch(clip, take);
  return (
    <AbsoluteFill>
      <Floor color={color} opacity={0.2} />
      <Frame
        color={color}
        w={w}
        h={h}
        style={{ left: 60, top: 24, overflow: "hidden", transform: `scale(${1 + punch})` }}
      >
        {now > 0 && t < 1 && (
          <div style={{ position: "absolute", transform: `translateX(${-e * w}px)` }}>
            <ClipView clip={clips[scene.takes[now - 1].id]} take={scene.takes[now - 1]} w={w} h={h} crop="board" />
          </div>
        )}
        <div style={{ position: "absolute", transform: `translateX(${now ? (1 - e) * w : 0}px)` }}>
          <ClipView clip={clip} take={take} w={w} h={h} crop="board" />
        </div>
      </Frame>
      <div
        style={{
          position: "absolute",
          left: 60,
          width: w,
          top: 808,
          height: 110,
          display: "grid",
          gridTemplateColumns: `repeat(${scene.labels.length}, 1fr)`,
          alignItems: "center",
          justifyItems: "center",
        }}
      >
        {scene.labels.map((l, i) => (
          <Text
            key={l.name}
            size={i === now ? mix(56, oneLine(l.name, 560, 88), e) : 56}
            color={i === now ? color : "#8f97bb"}
            glow={i === now ? color + "88" : undefined}
            style={{ whiteSpace: "nowrap" }}
          >
            {l.name}
          </Text>
        ))}
        <div
          style={{
            position: "absolute",
            bottom: -12,
            height: 8,
            width: w / scene.labels.length - 80,
            left: 40 + (w / scene.labels.length) * (now ? now - 1 + e : 0),
            background: color,
            boxShadow: `0 0 24px ${color}`,
          }}
        />
      </div>
      <div style={{ position: "absolute", left: 80, top: 954, height: 110, display: "flex", alignItems: "center" }}>
        <Caption
          cues={scene.labels.map((l) => ({ text: l.line || "" }))}
          frames={scene.takes.map((k) => k.at)}
          color={color}
          size={60}
        />
      </div>
    </AbsoluteFill>
  );
};
/** What a mastered trait does, drawn like the box the game shows when a synergy is found. */
const Note: React.FC<{ kind: string; name: string; text: string; color: string; side?: "left" | "right" }> = ({
  kind,
  name,
  text,
  color,
  side,
}) => {
  const t = useIn(6, 10);
  return (
    <div
      style={{
        position: "absolute",
        bottom: 36,
        ...(side ? { [side]: 60 } : { left: 100 }),
        width: side ? 660 : 760,
        padding: "18px 30px 22px",
        boxSizing: "border-box",
        borderRadius: 14,
        background: "#0c1024f0",
        boxShadow: `inset 0 0 0 2px ${color}8c, 0 16px 50px #000a`,
        opacity: t,
        transform: `translateY(${(1 - t) * 40}px)`,
      }}
    >
      <Text plain size={32} color={color}>
        {kind}
      </Text>
      <Text size={oneLine(name, side ? 600 : 700, 50)} color="#fff8df">
        {name}
      </Text>
      <Text plain size={44} color="#dfe5fb" style={{ whiteSpace: "nowrap" }}>
        {text}
      </Text>
    </div>
  );
};
// A quick card that keeps a wide board whole, with the name on its own strip.
const Band: React.FC<P> = ({ scene, clips }) => {
  const f = useCurrentFrame(),
    take = scene.takes[0],
    clip = clips[take.id],
    quick = scene.dur < 100,
    t = useIn(0, quick ? 8 : 12),
    s = scene.flip ? -1 : 1,
    h = 806,
    title = scene.title!,
    punch = usePunch(clip, take, 0.025);
  return (
    <AbsoluteFill>
      <Checker color={scene.color} />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: scene.flip ? 1080 - h : 0,
          transform: `translateX(${s * (1 - t) * 500}px) scale(${1 + punch})`,
          boxShadow: `0 0 0 4px ${scene.color}, 0 0 60px ${scene.color}66`,
        }}
      >
        <ClipView clip={clip} take={take} w={1920} h={h} crop="board" />
        {scene.note && (
          <Note
            kind={scene.kind!}
            name={title}
            text={scene.note}
            color={scene.color}
            side={scene.flip ? "right" : "left"}
          />
        )}
      </div>
      <div
        style={{
          position: "absolute",
          left: 80,
          width: 1760,
          top: scene.flip ? 0 : h,
          height: 1080 - h,
          display: "flex",
          alignItems: "center",
          gap: 50,
          justifyContent: scene.flip ? "flex-end" : "flex-start",
        }}
      >
        <Text
          size={oneLine(title, scene.sub ? 1200 : 1400, 150)}
          color={scene.color}
          glow={scene.color + "99"}
          style={{
            whiteSpace: "nowrap",
            opacity: clamp(f / 3, 0, 1),
            transform: `translateX(${-s * (1 - t) * 160}px)`,
          }}
        >
          {title}
        </Text>
        <div style={{ opacity: t }}>
          {scene.sub && (
            <Text plain size={56} color="#dfe5fb" style={{ marginBottom: 18, whiteSpace: "nowrap" }}>
              {scene.sub}
            </Text>
          )}
          <Pips step={scene.step} steps={scene.steps} color={scene.color} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
const Named: React.FC<{ label: Label; color: string; name?: number; line?: number; center?: boolean }> = ({
  label,
  color,
  name = 80,
  line = 54,
  center,
}) => (
  <div style={{ textAlign: center ? "center" : undefined }}>
    <Text size={oneLine(label.name, 640, name)} color={color} glow={color + "77"}>
      {label.name}
    </Text>
    {label.line && (
      <Text plain size={line} style={{ marginTop: 6 }}>
        {label.line}
      </Text>
    )}
  </div>
);
// Two at once. The flipped version steps the right one down, so pairs do not look alike.
const Split: React.FC<P> = ({ scene, clips }) => {
  const a = useIn(0, 20),
    b = useIn(5, 20);
  return (
    <AbsoluteFill>
      <Checker color={scene.color} />
      {scene.takes.map((take, i) => {
        const label = scene.labels[i],
          color = label.color || scene.color,
          e = i ? b : a,
          down = scene.flip && i === 1,
          clip = clips[take.id];
        return (
          <div
            key={take.id}
            style={{
              position: "absolute",
              left: i ? 980 : 40,
              top: 0,
              width: 900,
              height: 1080,
              opacity: e,
              transform: `translateY(${(1 - e) * (i ? 160 : -160)}px)`,
            }}
          >
            <Frame color={color} w={900} h={760} style={{ top: down ? 284 : 36 }}>
              <Close clip={clip} take={take} w={900} h={760} />
            </Frame>
            <div style={{ position: "absolute", left: 6, top: down ? 62 : 832, width: 890 }}>
              <Named label={label} color={color} name={88} line={58} />
              <div style={{ position: "absolute", right: 0, top: 22 }}>
                <Level badge={label.badge} clip={clip} take={take} />
              </div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
const Grid: React.FC<P> = ({ scene, clips }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Floor color={scene.color} opacity={0.18} />
      {scene.takes.map((take, i) => {
        const label = scene.labels[i],
          color = label.color || scene.color,
          s = clamp((f - i * NOTE_F * 2) / 14, 0, 1),
          e = 1 - (1 - s) ** 3,
          stacked = Boolean(label.note) && latin(label.name),
          h = stacked ? 370 : 404; // an English name and its note need a line each
        return (
          <div
            key={take.id}
            style={{
              position: "absolute",
              left: i % 2 ? 980 : 40,
              top: i < 2 ? 26 : 552,
              width: 900,
              height: 510,
              opacity: e,
              transform: `perspective(1400px) rotateX(${(1 - e) * -70}deg)`,
              transformOrigin: "50% 0",
            }}
          >
            <Frame color={color} w={900} h={h} style={{ top: 0, left: 0 }}>
              <Close clip={clips[take.id]} take={take} w={900} h={h} base={1.12} />
            </Frame>
            <div
              style={{
                position: "absolute",
                top: h + 10,
                left: 4,
                display: "flex",
                ...(stacked
                  ? { flexDirection: "column", alignItems: "flex-start", gap: 4 }
                  : { alignItems: "baseline", gap: 28 }),
              }}
            >
              <Text size={stacked ? 54 : 66} color={color} glow={color + "77"} style={{ whiteSpace: "nowrap" }}>
                {label.name}
              </Text>
              {label.line && (
                <Text plain size={50}>
                  {label.line}
                </Text>
              )}
              {label.note && (
                <div
                  style={{
                    padding: "4px 20px 8px",
                    borderRadius: 12,
                    background: "#0c1024f0",
                    boxShadow: `inset 0 0 0 2px ${color}8c`,
                  }}
                >
                  <Text plain size={40} color="#dfe5fb" style={{ whiteSpace: "nowrap" }}>
                    {label.note}
                  </Text>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
// Quick cards: only the picture and the name change, so the eye stays in one place.
const Deck: React.FC<P> = ({ scene, clips }) => {
  const f = useCurrentFrame(),
    take = scene.takes[0],
    clip = clips[take.id],
    quick = scene.dur < 100,
    spring = usePop(0, 12),
    t = useIn(quick ? 0 : 3, quick ? 7 : 12),
    pop = quick ? t : spring,
    title = scene.title || "",
    s = scene.flip ? 1 : -1,
    punch = usePunch(clip, take, 0.03),
    tilt = s * (quick ? 1.6 : 3);
  return (
    <AbsoluteFill>
      <Checker color={scene.color} angle={scene.flip ? 14 : -14} />
      <div
        style={{
          position: "absolute",
          top: 60,
          left: scene.flip ? 900 : 60,
          width: 960,
          height: 960,
          perspective: 1800,
        }}
      >
        {[2, 1].map((k) => (
          <div
            key={k}
            style={{
              position: "absolute",
              inset: 0,
              transform: `translate(${-s * k * 26}px, ${k * 12}px) rotate(${tilt + s * k * 2.4}deg)`,
              background: "#12132e",
              boxShadow: `0 0 0 3px ${scene.color}${k === 1 ? "77" : "33"}`,
            }}
          />
        ))}
        <Frame
          color={scene.color}
          w={960}
          h={960}
          style={{
            transform: `translateX(${s * (1 - pop) * (quick ? 300 : 700)}px) rotateY(${s * (1 - pop) * (quick ? 25 : 50)}deg) rotate(${tilt}deg) scale(${1 + punch})`,
          }}
        >
          <Close clip={clip} take={take} w={960} h={960} base={1.08} zoom={scene.near} />
          {scene.note && <Note kind={scene.kind!} name={title} text={scene.note} color={scene.color} />}
        </Frame>
      </div>
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: scene.flip ? 60 : 1140,
          width: 730,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 30,
        }}
      >
        {scene.sub && (
          <Text plain size={56} color="#c6cce6" style={{ opacity: t }}>
            {scene.sub}
          </Text>
        )}
        <Text
          size={fit(title, 720, 190)}
          color={scene.color}
          glow={scene.color + "99"}
          style={{
            transform: `scale(${mix(1.25, 1, t)})`,
            transformOrigin: "left center",
            opacity: clamp(f / 3, 0, 1),
          }}
        >
          {title}
        </Text>
        <Pips step={scene.step} steps={scene.steps} color={scene.color} />
      </div>
    </AbsoluteFill>
  );
};
// Trait + trait = synergy, then the synergy at work.
const Formula: React.FC<P> = ({ scene, clips }) => {
  const f = useCurrentFrame(),
    take = scene.takes[0],
    clip = clips[take.id],
    [a, b] = scene.sub!.split("+"),
    join = clamp((f - 16) / 12, 0, 1),
    e = join ** 3,
    name = usePop(28),
    body = useIn(2, 18),
    punch = usePunch(clip, take),
    closer = useCloser(clip, take);
  // Three English names share one row, so all of them shrink together when they are long.
  const k = latin(scene.title!) ? Math.min(1, 1520 / ((a.length + b.length) * 28 + scene.title!.length * 72)) : 1;
  const chip = (text: string, dir: number) => (
    <div
      style={{
        transform: `translateX(${dir * (1 - e) * 90}px)`,
        opacity: clamp(f / 8, 0, 1),
        padding: "10px 26px 14px",
        boxShadow: `inset 0 0 0 3px ${scene.color}99`,
        background: "#101130",
      }}
    >
      <Text plain size={56 * k} style={{ whiteSpace: "nowrap" }}>
        {text}
      </Text>
    </div>
  );
  return (
    <AbsoluteFill>
      <Floor color={scene.color} opacity={0.22} />
      <Frame
        color={scene.color}
        w={1500}
        h={844}
        style={{
          left: 210,
          top: scene.flip ? 22 : 210,
          transform: `translateY(${(1 - body) * (scene.flip ? -140 : 140)}px) scale(${1 + punch})`,
        }}
      >
        <ClipView clip={clip} take={take} w={1500} h={844} zoom={closer} look={IN_FULL} />
      </Frame>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: scene.flip ? 888 : 22,
          height: 170,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 26,
        }}
      >
        {chip(a, -1)}
        <Text size={64} color={scene.color}>
          +
        </Text>
        {chip(b, 1)}
        <Text size={64} color={scene.color} style={{ opacity: name }}>
          =
        </Text>
        <Text
          size={104 * k}
          color={scene.color}
          glow={scene.color}
          style={{
            whiteSpace: "nowrap",
            opacity: clamp(name, 0, 1),
            transform: `scale(${mix(0.4, 1, name)})`,
            transformOrigin: "left center",
          }}
        >
          {scene.title!}
        </Text>
      </div>
    </AbsoluteFill>
  );
};
/** The boss at work: its own attack on a wide board, its name beside it. */
const BossShow: React.FC<P> = ({ scene, clips }) => {
  const f = useCurrentFrame(),
    take = scene.takes[active(scene.takes, f)],
    clip = clips[take.id],
    e = useIn(0, 12),
    t = useIn(4, 12),
    s = scene.flip ? -1 : 1,
    jump = take.at ? Math.max(0, 1 - (f - take.at) / 8) : 0,
    title = scene.title!;
  return (
    <AbsoluteFill>
      <Floor color={scene.color} accent="#3a0d25" speed={2.4} opacity={0.5} />
      <Frame
        color={scene.color}
        w={1230}
        h={960}
        style={{ top: 60, left: scene.flip ? 50 : 640, transform: `translateX(${s * (1 - e) * 400}px)` }}
      >
        <ClipView clip={clip} take={take} w={1230} h={960} crop="board" />
        <AbsoluteFill style={{ background: scene.color, opacity: jump * 0.5 }} />
      </Frame>
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: scene.flip ? 1325 : 50,
          width: 550,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 34,
          opacity: t,
          transform: `translateX(${-s * (1 - t) * 160}px)`,
        }}
      >
        <Piece kind={scene.piece!} size={250} color={scene.color} />
        <Text size={fit(title, 550, 130)} glow={scene.color}>
          {title}
        </Text>
        {scene.sub && (
          <Text plain size={56} style={{ textWrap: "balance" }}>
            {scene.sub}
          </Text>
        )}
        <Pips step={scene.step} steps={scene.steps} color={scene.color} />
      </div>
    </AbsoluteFill>
  );
};
const Boss: React.FC<P> = (props) => (props.scene.takes.length ? <BossShow {...props} /> : <BossCard {...props} />);
const BossCard: React.FC<P> = ({ scene }) => {
  const f = useCurrentFrame(),
    e = usePop(0, 11),
    t = useIn(4, 14),
    s = scene.flip ? -1 : 1,
    line = clamp(f / 14, 0, 1),
    title = scene.title!;
  return (
    <AbsoluteFill>
      <Floor color={scene.color} accent="#3a0d25" speed={2.4} opacity={0.5} />
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        {[
          [960 + s * 420, 0, 960 + s * 420, 1080],
          [0, 560, 1920, 560],
          [960 + s * 960, 20, 960 - s * 120, 1100],
          [960 - s * 120, 20, 960 + s * 960, 1100],
        ].map(([x1, y1, x2, y2], i) => (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={mix(x1, x2, line)}
            y2={mix(y1, y2, line)}
            stroke={scene.color}
            strokeWidth={70}
            opacity={0.12 + 0.07 * Math.sin(f / 4 + i)}
          />
        ))}
      </svg>
      <Piece
        kind={scene.piece!}
        size={860}
        color={scene.color}
        style={{
          position: "absolute",
          left: 960 + s * 420 - 430,
          top: 110,
          transform: `scale(${mix(1.7, 1, e)})`,
          opacity: clamp(f / 5, 0, 1),
        }}
      />
      <Burst x={960 + s * 420} y={820} color={scene.color} start={6} />
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: scene.flip ? 960 : 90,
          width: 900,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 40,
          opacity: t,
          transform: `translateX(${-s * (1 - t) * 200}px)`,
        }}
      >
        <Text size={fit(title, 880, 190)} glow={scene.color}>
          {title}
        </Text>
        <Pips step={scene.step} steps={scene.steps} color={scene.color} />
      </div>
    </AbsoluteFill>
  );
};
// Both players' real screens at once.
const Duo: React.FC<P> = ({ scene, clips }) => {
  const f = useCurrentFrame(),
    take = scene.takes[0],
    clip = clips[take.id],
    a = useIn(0, 20),
    b = useIn(4, 20),
    h = 912,
    w = Math.round((h * 960) / 1080),
    two = clip.files.length > 1;
  return (
    <AbsoluteFill>
      <Checker color={scene.color} />
      {(two ? [0, 1] : [0]).map((i) => {
        const e = i ? b : a,
          color = i ? "#5dff9b" : C.white,
          s = i ? 1 : -1;
        return (
          <React.Fragment key={i}>
            <Frame
              color={i ? "#5dff9b" : "#d8e2ff"}
              w={two ? w : 1621}
              h={h}
              style={{
                top: 22,
                left: two ? 960 + (i ? 14 : -14 - w) : 150,
                transform: `translateX(${s * (1 - e) * 500}px)`,
              }}
            >
              <ClipView clip={clip} take={take} w={two ? w : 1621} h={h} file={i} />
            </Frame>
            {two && (
              <div
                style={{
                  position: "absolute",
                  top: 60,
                  left: i ? 1794 : 12,
                  width: 122,
                  textAlign: "center",
                  opacity: e,
                }}
              >
                <div style={{ fontFamily: DISPLAY, fontSize: 64, color }}>P{i + 1}</div>
              </div>
            )}
          </React.Fragment>
        );
      })}
      <div style={{ position: "absolute", left: 80, top: 952, height: 116, display: "flex", alignItems: "center" }}>
        <Caption cues={scene.cues} frames={cueFrames(scene.cues, clip, scene.takes)} color={scene.color} />
      </div>
    </AbsoluteFill>
  );
};
/** Goes from one spot to the next, arriving just after each mark. Starts on the whole picture. */
const useVisit = (scene: Scene, clip: Clip, take: Take, aspect: number) => {
  const f = useCurrentFrame() - take.at,
    visit = scene.visit;
  if (!visit) return scene.look;
  const marks = takeMarks(clip, take),
    ease = (v: number) => {
      const t = clamp(v, 0, 1);
      return t * t * (3 - 2 * t);
    };
  let x = 0.5,
    y = 0.5,
    zoom = 1;
  visit.spots.forEach((s) => {
    const m = marks.find((k) => k.name === s.mark);
    if (!m) return;
    const t = ease((f - m.frame + 24) / 30);
    x = mix(x, s.x, t);
    y = mix(y, s.y, t);
    zoom = mix(zoom, visit.zoom, t);
  });
  // From the middle of the window to its place between the two edges.
  const w = Math.min(clip.width, clip.height * aspect) / zoom,
    h = w / aspect,
    place = (c: number, size: number, full: number) =>
      full - size < 1 ? 0.5 : clamp((c * full - size / 2) / (full - size), 0, 1);
  return { zoom, x: place(x, w, clip.width), y: place(y, h, clip.height) };
};
// Menus float at an angle, so still screens keep some movement.
const Tilt: React.FC<P> = ({ scene, clips }) => {
  const f = useCurrentFrame(),
    take = scene.takes[0],
    clip = clips[take.id],
    e = useIn(0, 24),
    t = useIn(6, 18),
    s = scene.flip ? -1 : 1,
    turn = s * (mix(34, 9, e) - (f / scene.dur) * 6),
    title = scene.title!,
    w = scene.tall ? 1080 : 1240,
    h = scene.tall ? 960 : 698,
    space = 1920 - w - 40 - 50 - 50,
    look = useVisit(scene, clip, take, w / h);
  return (
    <AbsoluteFill>
      <Floor color={scene.color} opacity={0.26} speed={1} />
      <div
        style={{
          position: "absolute",
          left: scene.flip ? 1920 - 40 - w : 40,
          top: (1080 - h) / 2,
          width: w,
          height: h,
          perspective: 2000,
        }}
      >
        <Frame
          color={scene.color}
          w={w}
          h={h}
          style={{ transform: `rotateY(${turn}deg) rotateX(2deg) translateX(${-s * (1 - e) * 300}px)`, opacity: e }}
        >
          <ClipView clip={clip} take={take} w={w} h={h} zoom={look?.zoom} look={look} />
        </Frame>
      </div>
      <div
        style={{
          position: "absolute",
          left: scene.flip ? 50 : w + 90,
          top: 0,
          bottom: 0,
          width: space,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 30,
          opacity: t,
          transform: `translateY(${(1 - t) * 70}px)`,
        }}
      >
        <Text size={fit(title, space, 150)} color={scene.color} glow={scene.color + "88"}>
          {title}
        </Text>
        <Caption
          cues={scene.cues}
          frames={cueFrames(scene.cues, clip, scene.takes)}
          color={scene.color}
          size={scene.tall ? 64 : 58}
          align="left"
          width={space}
        />
      </div>
    </AbsoluteFill>
  );
};
const Phones: React.FC<P> = ({ scene, clips }) => {
  const f = useCurrentFrame(),
    [up, wide] = scene.takes,
    second = Math.round(scene.dur * 0.45),
    k = clamp((f - second) / 20, 0, 1),
    a = usePop(0),
    b = usePop(8),
    shell = (on: number): React.CSSProperties => ({
      position: "absolute",
      padding: 16,
      background: "#05060f",
      borderRadius: 54,
      boxShadow: `0 0 0 4px ${interpolateColors(on, [0, 1], ["#58608a", scene.color])}, 0 0 ${70 * on}px ${scene.color}66, 0 40px 90px #000`,
      filter: `brightness(${mix(0.62, 1, on)})`,
    });
  return (
    <AbsoluteFill>
      <Floor color={scene.color} opacity={0.3} />
      <div
        style={{
          ...shell(1 - k * 0.55),
          left: 90,
          top: 34,
          transform: `translateY(${(1 - a) * 900}px) rotate(${mix(0, -2, k)}deg) scale(${mix(1, 0.95, k)})`,
        }}
      >
        <div style={{ borderRadius: 40, overflow: "hidden" }}>
          <ClipView clip={clips[up.id]} take={up} w={453} h={980} />
        </div>
      </div>
      <div
        style={{
          ...shell(0.35 + k * 0.65),
          left: 640,
          top: mix(170, 110, k),
          transform: `translateX(${(1 - b) * 1400}px) scale(${mix(0.93, 1, k)})`,
        }}
      >
        <div style={{ borderRadius: 40, overflow: "hidden" }}>
          <ClipView clip={clips[wide.id]} take={wide} w={1180} h={545} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 640, top: 800, width: 1212 }}>
        <Caption cues={scene.cues} frames={[0, second]} color={scene.color} size={68} width={1212} />
      </div>
    </AbsoluteFill>
  );
};
// Tall slices that slam in from the top and bottom in turn.
const Strips: React.FC<P> = ({ scene, clips }) => {
  const f = useCurrentFrame(),
    n = scene.takes.length,
    gap = 20,
    w = (1840 - gap * (n - 1)) / n,
    base = scene.labels.some((l) => l.line),
    h = base ? 800 : 880;
  return (
    <AbsoluteFill>
      <Checker color={scene.color} />
      {scene.takes.map((take, i) => {
        const label = scene.labels[i],
          color = label.color || scene.color,
          from = take.at + (scene.step ? 0 : i * 6),
          s = clamp((f - from) / 11, 0, 1),
          e = 1 - (1 - s) ** 4,
          top = scene.flip ? 1080 - h - 24 : 24;
        if (f < from) return null;
        return (
          <div
            key={take.id}
            style={{
              position: "absolute",
              left: 40 + i * (w + gap),
              top: 0,
              width: w,
              height: 1080,
              transform: `translateY(${(i % 2 ? 1 : -1) * (1 - e) * 1100}px)`,
            }}
          >
            <Frame color={color} w={w} h={h} style={{ top }}>
              <ClipView clip={clips[take.id]} take={take} w={w} h={h} crop="board" />
              <AbsoluteFill style={{ background: C.white, opacity: (1 - s) * 0.7 }} />
            </Frame>
            <div style={{ position: "absolute", width: w, top: scene.flip ? 36 : h + 48, textAlign: "center" }}>
              <Text
                size={Math.min(
                  ...scene.labels
                    .filter((l) => l === label || latin(l.name))
                    .map((l) => fit(l.name.replaceAll(" ", ""), w - 30, base ? 88 : 96)),
                )}
                color={color}
                glow={color + "88"}
                style={{ whiteSpace: "nowrap" }}
              >
                {label.name}
              </Text>
              {base && (
                <Text size={52} color="#dfe5fb">
                  {label.line!}
                </Text>
              )}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
// Full screen. A title, if any, opens the shot and leaves before play gets going.
const Bleed: React.FC<P> = ({ scene, clips }) => {
  const f = useCurrentFrame(),
    take = scene.takes[0],
    clip = clips[take.id],
    punch = usePunch(clip, take, 0.03),
    closer = useCloser(clip, take, scene.near ?? 1),
    out = scene.title ? clamp((f - 52) / 12, 0, 1) : 1,
    t = useIn(2, 14),
    caught =
      clip.id === "checkmate" ? takeMarks(clip, take).find((m) => /capt|shatter|dead/i.test(m.name))?.frame : undefined;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <AbsoluteFill style={{ transform: `scale(${1 + punch + (scene.title ? 0 : 0.05 * Math.exp(-f / 9))})` }}>
        <ClipView clip={clip} take={take} w={1920} h={1080} zoom={closer} look={IN_FULL} />
      </AbsoluteFill>
      {caught != null && f > caught && (
        <AbsoluteFill style={{ boxShadow: `inset 0 0 320px ${C.red}`, opacity: Math.exp(-(f - caught) / 40) }} />
      )}
      {out < 1 && <AbsoluteFill style={{ background: C.bg, opacity: 0.8 * (1 - out) }} />}
      {out < 1 && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: 1 - out }}>
          <div style={{ width: 1500 * t, height: 8, background: scene.color, boxShadow: `0 0 30px ${scene.color}` }} />
          <Text
            size={fit(scene.title!.replaceAll(" ", ""), 1500, 150)}
            glow={scene.color}
            style={{
              padding: "34px 0 44px",
              opacity: t,
              whiteSpace: "nowrap",
              transform: `translateX(${(1 - t) * 120}px)`,
            }}
          >
            {scene.title!}
          </Text>
          <div style={{ width: 1500 * t, height: 8, background: scene.color, boxShadow: `0 0 30px ${scene.color}` }} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
/** The knight's L, drawn as neon, as on the title art. */
const Path: React.FC<{ color: string; t: number; flip?: boolean }> = ({ color, t, flip }) => {
  const d = "M -80 980 L 1240 980 L 1240 260 L 1640 260",
    len = 2440;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", transform: flip ? "scaleX(-1)" : undefined }}>
      {[
        [80, 0.16],
        [40, 0.35],
        [10, 1],
      ].map(([w, o]) => (
        <path
          key={w}
          d={d}
          fill="none"
          stroke={w === 10 ? "#fff" : color}
          strokeWidth={w}
          opacity={o}
          strokeLinejoin="miter"
          strokeDasharray={len}
          strokeDashoffset={len * (1 - t)}
        />
      ))}
    </svg>
  );
};
const Chapter: React.FC<P> = ({ scene }) => {
  const f = useCurrentFrame(),
    t = useIn(0, 26),
    land = usePop(20, 11),
    n = useIn(6, 16),
    flip = scene.enter === "tiles",
    x = flip ? 280 : 1640;
  return (
    <AbsoluteFill>
      <Floor color={scene.color} speed={2} opacity={0.42} />
      <Path color={scene.color} t={t} flip={flip} />
      <Piece
        kind={scene.piece!}
        size={430}
        color={C.white}
        style={{
          position: "absolute",
          left: x - 215,
          top: 40,
          opacity: clamp((f - 18) / 4, 0, 1),
          transform: `translateY(${(1 - land) * -260}px)`,
        }}
      />
      <Burst x={x} y={420} color={scene.color} start={26} count={24} power={0.7} />
      <div
        style={{
          position: "absolute",
          left: flip ? 760 : 110,
          width: 1050,
          top: 330,
          textAlign: flip ? "right" : "left",
          opacity: n,
          transform: `translateX(${(flip ? 1 : -1) * (1 - n) * 160}px)`,
        }}
      >
        {scene.title ? (
          <>
            <Text
              size={fit(scene.sub!.replaceAll(" ", ""), 1040, 170)}
              glow={scene.color}
              style={{ whiteSpace: "nowrap" }}
            >
              {scene.sub!}
            </Text>
            <Text size={fit(scene.title, 1040, 100)} color={scene.color} style={{ marginTop: 26 }}>
              {scene.title}
            </Text>
          </>
        ) : (
          <Text size={fit(scene.sub!, 1040, 150)} glow={scene.color} style={{ textWrap: "balance" }}>
            {scene.sub!}
          </Text>
        )}
      </div>
    </AbsoluteFill>
  );
};
const Title: React.FC<P> = () => {
  const f = useCurrentFrame(),
    e = usePop(0, 16),
    a = useIn(2, 12),
    b = usePop(7, 14);
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <Img
        src={endArt}
        style={{
          position: "absolute",
          width: 1920,
          height: 1081,
          transform: `scale(${mix(1.5, 1.1, e) - f * 0.0003})`,
          transformOrigin: "18% 34%",
        }}
      />
      <AbsoluteFill style={{ background: `linear-gradient(90deg, transparent 30%, ${C.bg}b0 66%)` }} />
      <div style={{ position: "absolute", left: 760, top: 330, width: 1120 }}>
        <Text
          size={108}
          glow={C.cyan}
          style={{ whiteSpace: "nowrap", opacity: a, transform: `translateX(${(1 - a) * 200}px)` }}
        >
          IT’S MY TURN…
        </Text>
        <Text
          size={252}
          glow={C.pink}
          style={{
            marginTop: 10,
            whiteSpace: "nowrap",
            opacity: clamp((f - 7) / 3, 0, 1),
            transform: `scale(${mix(1.5, 1, b)})`,
            transformOrigin: "left center",
          }}
        >
          CHECK!
        </Text>
      </div>
      <Burst x={1300} y={640} color={C.pink} start={9} count={44} />
    </AbsoluteFill>
  );
};
const Words: React.FC<P> = ({ scene }) => {
  const f = useCurrentFrame(),
    quick = scene.dur < 60,
    t = useIn(0, quick ? 7 : 13),
    title = scene.title!,
    s = scene.flip ? -1 : 1,
    size = fit(title.replaceAll(" ", "").replaceAll("\n", " "), 1560, 270);
  return (
    <AbsoluteFill>
      <Checker color={scene.color} angle={s * -14} />
      {scene.piece && (
        <Piece
          kind={scene.piece}
          size={1150}
          color={scene.color + "38"}
          glow={false}
          style={{
            position: "absolute",
            top: -20,
            left: scene.flip ? 0 : 780,
            transform: `translateX(${s * (60 - f * 0.9)}px)`,
          }}
        />
      )}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <Text
          size={size}
          glow={scene.color}
          style={{
            whiteSpace: "pre",
            textAlign: "center",
            opacity: clamp(f / 3, 0, 1),
            transform: `translateX(${-s * (1 - t) * 340}px) skewX(${-s * (1 - t) * 18}deg) scale(${1 + f * 0.0007})`,
          }}
        >
          {title}
        </Text>
        <div
          style={{
            height: 14,
            width: 1400 * t,
            marginTop: 26,
            background: scene.color,
            boxShadow: `0 0 40px ${scene.color}`,
            transform: "skewX(-30deg)",
          }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
const Wall: React.FC<P> = ({ scene, clips }) => {
  const f = useCurrentFrame(),
    beat = Math.floor(f / (NOTE_F * 2)),
    zoom = interpolate(f, [0, scene.dur], [1.5, 1.04]);
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${zoom}) rotate(${interpolate(f, [0, scene.dur], [-5, 0])}deg)` }}>
        {scene.takes.map((take, i) => {
          const lit = (beat * 7) % 15 === i || (beat * 4 + 2) % 15 === i,
            on = clamp((f - (i % 5) * 3 - Math.floor(i / 5) * 5) / 8, 0, 1);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: (i % 5) * 384 + 5,
                top: Math.floor(i / 5) * 360 + 5,
                opacity: on,
                filter: `brightness(${lit ? 1.35 : 0.62})`,
                boxShadow: lit ? `0 0 0 5px ${[C.cyan, C.pink, C.gold][i % 3]}` : undefined,
              }}
            >
              <ClipView clip={clips[take.id]} take={take} w={374} h={350} crop="board" zoom={1.15} />
            </div>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
const End: React.FC<P> = ({ scene }) => {
  const f = useCurrentFrame(),
    a = useIn(4, 22),
    b = useIn(BEAT * NOTE_F, 18),
    c = useIn(BEAT * 2 * NOTE_F, 18),
    out = interpolate(f, [scene.dur - 40, scene.dur - 4], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <Img
        src={endArt}
        style={{
          position: "absolute",
          width: 1920,
          height: 1081,
          transform: `scale(${1.12 - f * 0.00016})`,
          transformOrigin: "20% 60%",
        }}
      />
      <AbsoluteFill style={{ background: `linear-gradient(90deg, transparent 25%, ${C.bg}d0 62%)` }} />
      <div style={{ position: "absolute", left: 800, top: 170, width: 1060 }}>
        <div style={{ opacity: a, transform: `translateX(${(1 - a) * 140}px)` }}>
          <Text size={84} glow={C.cyan}>
            IT’S MY TURN…
          </Text>
          <Text size={196} glow={C.pink} style={{ marginTop: 6 }}>
            CHECK!
          </Text>
        </div>
        <div style={{ opacity: b, marginTop: 76, transform: `translateY(${(1 - b) * 50}px)` }}>
          <Text size={oneLine(scene.title!, 1060, 92)} color={C.gold} style={{ whiteSpace: "nowrap" }}>
            {scene.title!}
          </Text>
        </div>
        <div
          style={{
            opacity: c,
            marginTop: 44,
            padding: "20px 0 26px",
            width: 1060,
            background: C.cyan,
            boxShadow: `0 0 60px ${C.cyan}66`,
            textAlign: "center",
            clipPath: `inset(-80px ${(1 - c) * 100}% -80px 0)`,
          }}
        >
          <div
            style={{ fontFamily: "Menlo, monospace", fontSize: 50, fontWeight: 700, color: C.bg, whiteSpace: "nowrap" }}
          >
            {scene.sub}
          </div>
        </div>
      </div>
      <AbsoluteFill style={{ background: "#000", opacity: out }} />
    </AbsoluteFill>
  );
};
export const LAYOUTS: Record<Scene["layout"], React.FC<P>> = {
  title: Title,
  chapter: Chapter,
  cinema: Cinema,
  board: Board,
  accordion: Accordion,
  split: Split,
  grid: Grid,
  deck: Deck,
  formula: Formula,
  boss: Boss,
  duo: Duo,
  tilt: Tilt,
  phones: Phones,
  words: Words,
  wall: Wall,
  strips: Strips,
  tabs: Tabs,
  band: Band,
  bleed: Bleed,
  end: End,
};
