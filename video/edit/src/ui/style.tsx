import React, { createContext, useContext } from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import bungee from "../../../../assets/fonts/Bungee-Regular.ttf";
import gowun from "../../../../assets/fonts/GowunBatang-Regular.ttf";
import type { Lang } from "../core/en.ts";
import { C } from "../core/film.ts";
import { OFFSETS, PIECES } from "./pieces.ts";

export const DISPLAY = "'Film Bungee', 'Film Gowun', sans-serif",
  BODY = "'Film Gowun', serif";
export const fontsReady =
  typeof document === "undefined"
    ? Promise.resolve()
    : Promise.all(
        [
          ["Film Bungee", bungee],
          ["Film Gowun", gowun],
        ].map(async ([name, url]) => {
          const face = new FontFace(name, `url(${url})`);
          await face.load();
          document.fonts.add(face);
        }),
      ).then(() => undefined);

export const Language = createContext<Lang>("ko"),
  useLang = () => useContext(Language);
export const latin = (t: string) => /^[\n\x20-\x7e’…−×]+$/.test(t);
/** Gowun Batang has one thin weight, so large text gets a stroke to hold up over video.
 * Bungee has capitals only, so English sentences ask for the Korean face with `plain`. */
export const Text: React.FC<{
  size: number;
  color?: string;
  glow?: string;
  stroke?: number;
  plain?: boolean;
  style?: React.CSSProperties;
  children: string;
}> = ({ size, color = C.white, glow, stroke, plain, style, children }) => {
  const display = latin(children) && !plain;
  return (
    <div
      style={{
        fontFamily: display ? DISPLAY : BODY,
        fontSize: size,
        lineHeight: display ? 1.02 : 1.22,
        color,
        letterSpacing: display ? 0 : "-0.02em",
        WebkitTextStroke: display ? undefined : `${stroke ?? size * 0.026}px ${color}`,
        paintOrder: "stroke fill",
        wordBreak: "keep-all",
        textShadow: glow ? `0 0 ${size * 0.35}px ${glow}` : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
};
export const useIn = (delay = 0, frames = 14) => {
  const f = useCurrentFrame();
  return interpolate(f - delay, [0, frames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
};
export const usePop = (delay = 0, damping = 13) => {
  const f = useCurrentFrame(),
    { fps } = useVideoConfig();
  return spring({ frame: f - delay, fps, config: { damping, stiffness: 190, mass: 0.7 } });
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export const Piece: React.FC<{
  kind: string;
  size: number;
  color: string;
  glow?: boolean;
  style?: React.CSSProperties;
}> = ({ kind, size, color, glow = true, style }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 1710 1710"
    style={{ overflow: "visible", filter: glow ? `drop-shadow(0 0 ${size * 0.05}px ${color})` : undefined, ...style }}
  >
    <g transform={`translate(${OFFSETS[kind] ?? 0} 1350) scale(1 -1)`}>
      <path d={PIECES[kind]} fill={color} />
    </g>
  </svg>
);
/** A neon chess floor running to the horizon, after the game's title art. */
export const Floor: React.FC<{
  color?: string;
  accent?: string;
  speed?: number;
  opacity?: number;
  horizon?: number;
}> = ({ color = C.cyan, accent = "#1d1942", speed = 0.6, opacity = 0.34, horizon = 430 }) => {
  const f = useCurrentFrame(),
    rows = [],
    shift = ((f * speed) % 60) / 60;
  for (let i = 0; i < 15; i++) {
    const z = (i + 1 - shift) / 15,
      y = horizon + (1080 - horizon) * 1.25 * z ** 2.4;
    if (z > 0)
      rows.push(
        <line key={i} x1={0} x2={1920} y1={y} y2={y} stroke={color} strokeWidth={1 + z * 2.5} opacity={z * 0.9} />,
      );
  }
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 1300px 720px at 50% 42%, ${accent}, ${C.bg} 72%)` }}>
      <svg width={1920} height={1080} style={{ opacity }}>
        {rows}
        {Array.from({ length: 25 }, (_, i) => (
          <line
            key={"c" + i}
            x1={960 + (i - 12) * 42}
            y1={horizon}
            x2={960 + (i - 12) * 330}
            y2={1080}
            stroke={color}
            strokeWidth={1.6}
            opacity={0.55}
          />
        ))}
      </svg>
      <AbsoluteFill
        style={{
          background: `linear-gradient(${C.bg}00 ${horizon - 90}px, ${C.bg} ${horizon + 6}px, ${C.bg}00 ${horizon + 210}px)`,
        }}
      />
    </AbsoluteFill>
  );
};
/** A flat board pattern drifting slowly, quiet enough to sit behind text. */
export const Checker: React.FC<{ color: string; angle?: number }> = ({ color, angle = -12 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: -500,
          transform: `rotate(${angle}deg) translate(${(f * 0.5) % 240}px, 0)`,
          backgroundImage: `conic-gradient(${color}12 25%, transparent 0 50%, ${color}12 0 75%, transparent 0)`,
          backgroundSize: "240px 240px",
        }}
      />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 50%, transparent 20%, ${C.bg} 90%)` }} />
    </AbsoluteFill>
  );
};
const rand = (n: number) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};
/** Sparks thrown out from a point, like a piece breaking. */
export const Burst: React.FC<{
  x: number;
  y: number;
  color: string;
  start?: number;
  count?: number;
  power?: number;
}> = ({ x, y, color, start = 0, count = 34, power = 1 }) => {
  const f = useCurrentFrame() - start;
  if (f < 0 || f > 60) return null;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      {Array.from({ length: count }, (_, i) => {
        const a = rand(i + 1) * Math.PI * 2,
          v = (0.35 + rand(i + 50)) * 900 * power,
          t = 1 - Math.exp(-f / 14),
          d = v * t,
          len = 60 * (1 - t) + 6,
          g = f * f * 0.06;
        return (
          <line
            key={i}
            x1={x + Math.cos(a) * d}
            y1={y + Math.sin(a) * d + g}
            x2={x + Math.cos(a) * (d + len)}
            y2={y + Math.sin(a) * (d + len) + g}
            stroke={i % 3 ? color : C.gold}
            strokeWidth={2 + rand(i + 9) * 5}
            strokeLinecap="round"
            opacity={Math.max(0, 1 - f / (30 + rand(i) * 30))}
          />
        );
      })}
    </svg>
  );
};
