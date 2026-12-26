import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const EDIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), ROOT = path.resolve(EDIT, "../..");
/** Clips, music and finished films live outside the repository. */
export const DIR = path.resolve(process.env.IMTC_DIR || path.join(homedir(), "Movies/its-my-turn-check"));
export const SHOTS = JSON.parse(readFileSync(path.join(EDIT, "../shots.json"), "utf8"));
mkdirSync(path.join(DIR, "edit"), { recursive: true }); mkdirSync(path.join(DIR, "clips"), { recursive: true });

export function options(argv = process.argv.slice(2)) {
  const named = {}, rest = [];
  for (let i = 0; i < argv.length; i++) if (argv[i].startsWith("--")) named[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true; else rest.push(argv[i]);
  return { named, rest };
}
/** Every shot with its clip, read from disk the way the film reads it, and what is wrong with it. */
export async function readClips() {
  const { fromJson } = await import("../src/core/clips.ts"), clips = {}, missing = [];
  for (const shot of SHOTS) {
    const dir = path.join(DIR, "clips", shot.bundle); let json = null;
    try { json = JSON.parse(readFileSync(path.join(dir, shot.id + ".json"), "utf8")); } catch {}
    const clip = (clips[shot.id] = fromJson(shot, json));
    const lost = clip.ready ? [...clip.files, shot.id + ".sfx.wav"].filter((f) => !existsSync(path.join(dir, f))) : [];
    if (!clip.ready) missing.push({ shot, why: "미촬영" }); else if (lost.length) missing.push({ shot, why: "파일 없음: " + lost.join(", ") });
  }
  return { clips, missing };
}
export async function plans() {
  const { clips, missing } = await readClips(), [{ features }, { trailer }] = await Promise.all([import("../src/core/features.ts"), import("../src/core/trailer.ts")]);
  return { clips, missing, films: { Features: features(clips), Trailer: trailer(clips) } };
}
/** Bundles the project, or reuses the last bundle when no source changed. The clip folder is linked, not copied. */
export async function build() {
  const files = ["src", "package-lock.json"].flatMap((p) => { const full = path.join(EDIT, p); return statSync(full).isDirectory() ? readdirSync(full, { recursive: true }).map((f) => path.join(full, f)) : [full]; }), shots = path.join(EDIT, "../shots.json");
  const hash = createHash("sha256").update(DIR); for (const f of [...files, shots].sort()) if (statSync(f).isFile()) hash.update(f).update(readFileSync(f));
  const outDir = path.join(EDIT, "out/bundle-" + hash.digest("hex").slice(0, 12)); if (existsSync(path.join(outDir, "done"))) return outDir;
  mkdirSync(path.join(EDIT, "out"), { recursive: true });
  for (const old of readdirSync(path.join(EDIT, "out"))) if (old.startsWith("bundle-") && Date.now() - statSync(path.join(EDIT, "out", old)).mtimeMs > 864e5) rmSync(path.join(EDIT, "out", old), { recursive: true, force: true }); // a newer one may still be feeding a render
  const { bundle } = await import("@remotion/bundler");
  await bundle({ entryPoint: path.join(EDIT, "src/index.ts"), outDir, publicDir: DIR, symlinkPublicDir: true, rspack: true, onProgress: () => {} }); writeFileSync(path.join(outDir, "done"), ""); return outDir;
}
/** Tells the film which clips exist, so it does not ask for the others. */
export const filmed = (clips) => ({ filmed: Object.values(clips).filter((c) => c.ready).map((c) => c.id) });
export const time = (frames) => { const s = frames / 60; return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`; };
