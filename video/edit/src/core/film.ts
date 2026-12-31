import { at, BAR, BEAT, clamp, FPS, NOTE, secondsToBeats } from "./time.ts";
import { endOf, endTake, heroTake, type Clips, type Cue, type Take } from "./clips.ts";

export type Layout =
  | "title"
  | "chapter"
  | "cinema"
  | "board"
  | "accordion"
  | "split"
  | "grid"
  | "deck"
  | "formula"
  | "boss"
  | "duo"
  | "tilt"
  | "phones"
  | "words"
  | "wall"
  | "strips"
  | "tabs"
  | "band"
  | "bleed"
  | "end";
export type Enter = "cut" | "flash" | "slash" | "tiles" | "drop";
export type Bgm = "full" | "low" | "off";
export type Label = {
  name: string;
  line?: string;
  color?: string;
  cues?: Cue[];
  badge?: [string, string];
  piece?: string;
  note?: string;
};
export type Scene = {
  key: string;
  chapter: string;
  layout: Layout;
  enter: Enter;
  bgm: Bgm;
  from: number;
  dur: number;
  color: string;
  takes: Take[];
  labels: Label[];
  cues: Cue[];
  title?: string;
  sub?: string;
  piece?: string;
  flip?: boolean;
  step?: number;
  steps?: number;
  crop?: "full" | "board";
  /** Tilt only: a tall window for a centred dialog, or a closer look at one corner (0 to 1 across the picture). */
  tall?: boolean;
  look?: { x: number; y: number; zoom: number };
  /** Tilt only: things the camera visits one after another, by mark. x and y are the middle of each, 0 to 1 across the picture. */
  visit?: { zoom: number; spots: { mark: string; x: number; y: number }[] };
  /** Cinema camera: pushes in at the first mark that matches, so small menu text can be read, and back out at `out`. */
  push?: { zoom: number; in?: string; out?: string };
  /** Full-picture layouts: how far the camera closes in on every hit. Leaves the score and trait slots out while it does. */
  near?: number;
  /** Band and deck: what the trait does, in a box like the game's own notice. */
  note?: string;
  /** The small line above that note. */
  kind?: string;
};
/** A song from scripts/songs.mjs, in frames of the film. `skip` is how far into its two-bar build-up it starts. */
export type Song = { name: string; from: number; dur: number; skip: number };
export type Film = { scenes: Scene[]; songs: Song[]; total: number; ids: string[] };

export const C = { bg: "#08091a", cyan: "#53f0e4", pink: "#f45cf4", gold: "#ffd166", red: "#ff4d6d", white: "#f4f7ff" };

/** How much faster than the game a clip normally plays. */
const PACE = 1.2;
type Options = Partial<Omit<Scene, "from" | "dur" | "takes" | "chapter" | "layout">>;
/** Lays scenes end to end on the note grid. */
export class Cutter {
  note = 0;
  chapter = "open";
  scenes: Scene[] = [];
  clips: Clips;
  private cues: { name: string; note: number; lead: number }[] = [];
  constructor(clips: Clips) {
    this.clips = clips;
  }
  /** Changes the song here. It drops `lead` notes from now (16 at most), so the beat comes in with the picture. */
  song(name: string, lead: number) {
    this.cues.push({ name, note: this.note, lead });
  }
  clip(id: string) {
    const c = this.clips[id];
    if (!c) throw new Error("not in shots.json: " + id);
    return c;
  }
  /** Beats that show a clip up to its result, within limits. */
  beats(id: string, min: number, max: number, tail?: number) {
    return clamp(Math.round(secondsToBeats(endOf(this.clip(id), tail) / PACE)), min, max);
  }
  add(
    layout: Layout,
    notes: number,
    takes: (span: (a: number, b: number) => [number, number]) => Take[],
    options: Options = {},
  ) {
    const start = at(this.note),
      dur = at(this.note + notes) - start,
      begin = this.note;
    // Takes are written in notes from the start of the scene and turned into scene frames.
    const span = (a: number, b: number): [number, number] => [at(begin + a) - start, at(begin + b) - at(begin + a)];
    this.scenes.push({
      key: `${this.scenes.length}-${layout}`,
      enter: "cut",
      bgm: "full",
      color: C.cyan,
      labels: [],
      cues: [],
      ...options,
      chapter: this.chapter,
      layout,
      from: start,
      dur,
      takes: takes(span),
    });
    this.note += notes;
  }
  /** One clip, shown until `tail` seconds after its last hit. */
  one(
    layout: Layout,
    id: string,
    options: Options & { min?: number; max?: number; rate?: number; tail?: number } = {},
  ) {
    const { min = 4, max = 11, rate, tail, ...rest } = options,
      notes = this.beats(id, min, max, tail) * BEAT;
    this.add(layout, notes, (s) => [endTake(this.clip(id), ...s(0, notes), rate, tail)], rest);
  }
  /** A long clip cut down to its key moments, one caption each. A clip that already fits plays whole. */
  parts(
    layout: Layout,
    id: string,
    parts: { text: string; mark: RegExp; last?: boolean; beats: number; lead?: number; cueLead?: number }[],
    options: Options & { rate?: number } = {},
  ) {
    const { rate = 1.3, ...rest } = options,
      clip = this.clip(id),
      notes = parts.reduce((a, p) => a + p.beats, 0) * BEAT,
      seconds = notes * NOTE;
    const found = parts.map((p) => {
      const all = clip.marks.filter((m) => p.mark.test(m.name));
      return p.last ? all.at(-1) : all[0];
    });
    if (!clip.ready || clip.seconds <= seconds * rate * 1.1 || found.some((m) => !m)) {
      const cues = parts.map((p) => ({ text: p.text, mark: p.mark.source, lead: p.cueLead }));
      return this.one(layout, id, {
        ...rest,
        cues,
        min: Math.round(notes / BEAT),
        max: Math.round(notes / BEAT),
        rate: rate + 0.1,
      });
    }
    this.add(
      layout,
      notes,
      (s) => {
        let n = 0,
          end = 0;
        return parts.map((p, i) => {
          const [a, d] = s(n, n + p.beats * BEAT),
            span = (d / FPS) * rate;
          n += p.beats * BEAT;
          const from = clamp(found[i]!.at - (p.lead ?? span * 0.4), end, Math.max(end, clip.seconds - span));
          end = from + span;
          return { id, at: a, dur: d, from: Math.min(from, Math.max(0, clip.seconds - span)), rate };
        });
      },
      { ...rest, cues: parts.map((p) => ({ text: p.text })) },
    );
  }
  /** One short moment of a clip. */
  hit(
    layout: Layout,
    id: string,
    notes: number,
    options: Options & { pick?: RegExp | number; rate?: number; align?: number } = {},
  ) {
    const { pick, rate, align, ...rest } = options;
    this.add(layout, notes, (s) => [heroTake(this.clip(id), ...s(0, notes), pick, rate, align)], rest);
  }
  /** Clips that take turns, each in the spotlight for its own length. */
  turns(layout: Layout, ids: string[], options: Options & { min?: number; max?: number; rate?: number }) {
    const { min = 4, max = 8, rate, ...rest } = options,
      lengths = ids.map((id) => this.beats(id, min, max) * BEAT),
      total = lengths.reduce((a, b) => a + b, 0);
    this.add(
      layout,
      total,
      (s) => {
        let n = 0;
        return ids.map((id, i) => {
          const t = endTake(this.clip(id), ...s(n, n + lengths[i]), rate);
          n += lengths[i];
          return t;
        });
      },
      rest,
    );
  }
  /** Clips that play side by side. */
  together(layout: Layout, ids: string[], options: Options & { min?: number; max?: number; rate?: number }) {
    const { min = 5, max = 11, rate, ...rest } = options,
      notes = Math.max(...ids.map((id) => this.beats(id, min, max))) * BEAT;
    this.add(layout, notes, (s) => ids.map((id) => endTake(this.clip(id), ...s(0, notes), rate)), rest);
  }
  film(): Film {
    const songs = this.cues.map(({ name, note, lead }, i) => ({
      name,
      from: at(note),
      dur: at(this.cues[i + 1]?.note ?? this.note) - at(note),
      skip: at(BAR - lead),
    }));
    return {
      scenes: this.scenes,
      songs,
      total: at(this.note),
      ids: [...new Set(this.scenes.flatMap((s) => s.takes.map((t) => t.id)))],
    };
  }
}
