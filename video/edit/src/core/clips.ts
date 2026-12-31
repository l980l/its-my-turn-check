import { clamp, FPS } from "./time.ts";

export type Shot = { bundle: string; id: string; title: string; show: string };
export type Mark = { name: string; at: number };
/** What <id>.json says about a clip. `ready: false` means it has not been filmed yet. */
export type Clip = {
  id: string;
  bundle: string;
  title: string;
  ready: boolean;
  view: string;
  files: string[];
  width: number;
  height: number;
  seconds: number;
  marks: Mark[];
};
export type Clips = Record<string, Clip>;

const ONLINE = /^online\./;
/** A stand-in with a likely size and length, so the edit previews before filming. */
export function placeholder(shot: Shot): Clip {
  const id = shot.id,
    online = ONLINE.test(shot.show);
  const seconds = /^play-/.test(id)
    ? 32
    : /^boss-/.test(id)
      ? 12
      : /^phone-/.test(id)
        ? 15
        : /^trait-/.test(id)
          ? 8
          : online
            ? 10
            : 6;
  const [view, width, height] =
    id === "phone-portrait"
      ? ["portrait", 780, 1688]
      : id === "phone-landscape"
        ? ["landscape", 1688, 780]
        : online
          ? ["half", 960, 1080]
          : ["close", 1920, 1080];
  return {
    id,
    bundle: shot.bundle,
    title: shot.title,
    ready: false,
    view: view as string,
    files: online ? [`${id}.p1.mp4`, `${id}.p2.mp4`] : [`${id}.mp4`],
    width: width as number,
    height: height as number,
    seconds,
    marks: [],
  };
}
/** Merges a parsed <id>.json over the stand-in. Anything unreadable counts as not filmed. */
export function fromJson(shot: Shot, json: any): Clip {
  const base = placeholder(shot);
  if (!json || json.id !== shot.id || !(json.seconds > 0) || !Array.isArray(json.files) || !json.files.length)
    return base;
  return {
    ...base,
    ready: true,
    view: json.view || base.view,
    files: json.files,
    width: json.width,
    height: json.height,
    seconds: json.seconds,
    marks: (json.marks || []).filter((m: Mark) => typeof m.at === "number").sort((a: Mark, b: Mark) => a.at - b.at),
  };
}

/** A stretch of a clip on the film's timeline. `from` is seconds in the clip; `at` and `dur` are film frames. */
export type Take = { id: string; at: number; dur: number; from: number; rate: number };

// Marks that set a scene up rather than pay it off.
const SETUP = /^(lv|telegraph|rage|open|offer|page|scroll|reach|enemy|my turn|cards|contract|ready|end)/i;
/** Where a clip has made its point: `tail` seconds after its last hit. The rest is only the board settling down. */
export const endOf = (clip: Clip, tail = 0.8) =>
  Math.min(clip.seconds, (clip.marks.filter((m) => !SETUP.test(m.name)).at(-1)?.at ?? clip.seconds) + tail);
/** Shows the clip up to its result: speeds up a little first, then drops the opening if it is still too long. */
export function endTake(clip: Clip, start: number, dur: number, maxRate = 1.4, tail?: number): Take {
  const time = dur / FPS,
    end = endOf(clip, tail),
    rate = clamp(end / time, 1, maxRate);
  return { id: clip.id, at: start, dur, from: Math.max(0, end - time * rate), rate };
}
/** Seconds into the clip where the best moment happens. */
export function moment(clip: Clip, pick?: RegExp | number): number {
  if (typeof pick === "number") return Math.min(pick, clip.seconds);
  const named = pick && clip.marks.filter((m) => pick.test(m.name)).at(-1);
  if (named) return named.at;
  // AUTO runs mark every kill with its chain: take the longest one.
  const chains = clip.marks.flatMap((m) => {
    const n = /^kill x(\d+)/.exec(m.name);
    return n ? [{ at: m.at, n: Number(n[1]) }] : [];
  });
  if (chains.length > 2) return chains.reduce((a, b) => (b.n >= a.n ? b : a)).at;
  const hit = clip.marks.filter((m) => !SETUP.test(m.name)).at(-1),
    high = clip.marks.filter((m) => /^lv/i.test(m.name)).at(-1);
  // A before/after clip without a mark on its strike: the Lv. 5 half is the one worth showing.
  if (high && (!hit || hit.at < high.at)) return high.at + (clip.seconds - high.at) * 0.5;
  return hit?.at ?? clip.seconds * 0.6;
}
/** The most striking moment of a clip, for quick cuts. `pick` prefers a mark by name, or names a time in seconds; `align` is where in the cut it lands. */
export function heroTake(clip: Clip, start: number, dur: number, pick?: RegExp | number, rate = 1, align = 0.35): Take {
  const span = (dur / FPS) * rate;
  return {
    id: clip.id,
    at: start,
    dur,
    from: clamp(moment(clip, pick) - span * align, 0, Math.max(0, clip.seconds - span)),
    rate,
  };
}
/** Clip marks as frames counted from the start of the take. */
export const takeMarks = (clip: Clip, take: Take) =>
  clip.marks
    .map((m) => ({ name: m.name, frame: Math.round(((m.at - take.from) / take.rate) * FPS) }))
    .filter((m) => m.frame >= 0 && m.frame < take.dur);

/** `lead` is how many seconds before its mark the line appears. `read` is the length to time it by, when not its own. */
export type Cue = { text: string; mark?: string; lead?: number; read?: number };
/** When each caption line appears. A line tied to a mark follows it; the rest share the time between. */
export function cueFrames(cues: Cue[], clip: Clip, takes: Take[], minimum = 75): number[] {
  if (takes.length > 1 && takes.length === cues.length) return takes.map((t) => t.at);
  const take = takes[0];
  const marks = takeMarks(clip, take),
    n = cues.length,
    shift = (frame?: number, lead = 0) => (frame == null ? undefined : Math.max(0, frame - lead * FPS));
  const fixed = cues.map((c, i) =>
    i === 0 ? 0 : c.mark ? shift(marks.find((m) => new RegExp(c.mark!, "i").test(m.name))?.frame, c.lead) : undefined,
  );
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    let value = fixed[i];
    if (value == null) {
      let next = i;
      while (next < n && fixed[next] == null) next++;
      const end = next < n ? fixed[next]! : take.dur,
        prev = out[i - 1] ?? 0;
      value = prev + (end - prev) / (next - i + 1);
    }
    // Every line stays long enough to read (longer lines longer), whatever the marks say.
    out.push(
      Math.round(
        clamp(
          value,
          i ? out[i - 1] + Math.max(minimum, (cues[i - 1].read ?? cues[i - 1].text.length) * 6) : 0,
          Math.max(0, take.dur - (n - i) * minimum),
        ),
      ),
    );
  }
  return out;
}
