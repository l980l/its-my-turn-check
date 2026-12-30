// Loudness: gain towards -14 LUFS into a limiter below -1 dBTP, then measure the encoded sound and correct.
import { execFileSync, spawnSync } from "node:child_process";
import { rmSync } from "node:fs";

export function measure(file) {
  const log = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-nostats",
      "-i",
      file,
      "-map",
      "0:a",
      "-af",
      "ebur128=peak=true:framelog=quiet",
      "-f",
      "null",
      "-",
    ],
    { encoding: "utf8" },
  ).stderr;
  const end = log.slice(log.lastIndexOf("Summary:"));
  const lufs = end.match(/I:\s+(-?[\d.]+)/);
  const peak = end.match(/Peak:\s+(-?[\d.]+|-inf)/);
  // The per-frame log of a long film overflows spawnSync's buffer, so it is off; a failed reading must never pass for silence.
  if (!lufs || !peak) throw new Error(`could not measure the loudness of ${file}`);
  return { lufs: Number(lufs[1]), peak: peak[1] === "-inf" ? -Infinity : Number(peak[1]) };
}
// ffmpeg's own AAC encoder pushed peaks 1 to 3 dB over the limiter; the one in macOS keeps them.
const encoder = spawnSync("ffmpeg", ["-hide_banner", "-encoders"], { encoding: "utf8" }).stdout?.includes(" aac_at ")
  ? "aac_at"
  : "aac";
/** Writes a levelled .m4a of `sound` to `output` and returns its measured loudness and peak. */
export function level(sound, output, target = -14, top = -1) {
  const source = measure(sound);
  const silent = source.peak === -Infinity;
  // Silence has no loudness to correct.
  let gain = silent ? 0 : target - source.lufs;
  let ceiling = top - 0.9;
  let result;
  for (let pass = 0; pass < 7; pass++) {
    execFileSync("ffmpeg", [
      "-y",
      "-loglevel",
      "error",
      "-i",
      sound,
      "-af",
      `volume=${gain.toFixed(2)}dB,aresample=192000,alimiter=limit=${10 ** (ceiling / 20)}:attack=2:release=60:level=false,aresample=48000`,
      "-c:a",
      encoder,
      "-b:a",
      "320k",
      output,
    ]);
    result = measure(output);
    if (silent || (Math.abs(result.lufs - target) <= 0.2 && result.peak <= top)) break;
    // The limiter takes back part of any extra gain, so correct by more than the difference.
    gain += (target - result.lufs) * 1.6;
    if (result.peak > top) ceiling -= result.peak - top + 0.1;
  }
  return result;
}
export function mux(video, audio, output) {
  execFileSync("ffmpeg", [
    "-y",
    "-loglevel",
    "error",
    "-i",
    video,
    "-i",
    audio,
    "-map",
    "0:v",
    "-map",
    "1:a",
    "-c",
    "copy",
    "-movflags",
    "+faststart",
    output,
  ]);
  rmSync(video);
  rmSync(audio);
}
