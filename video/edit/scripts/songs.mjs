// The films' music: five songs written for them. Same tempo as the game's BGM (a note is 190 ms, eight notes a bar), so every cut stays on the beat.
// A song is a two-bar build-up and then 64 bars; its drop is the first note after the build-up.
export const INTRO = 16;
export const BODY = 512;
export const STEP = 0.19;
// One token per note: "." rests, "-" holds the note before it. Eight bars each.
export const SONGS = {
  // The game's own tune, dressed up.
  board: {
    chords: "Am C F G Am C F E",
    drums: "house",
    bass: "octave",
    lead: "saw",
    cut: 5200,
    riff: "A4 . E5 G5 A5 G5 E5 . C5 . G5 B5 C6 B5 G5 . F4 . C5 E5 F5 E5 C5 . G4 . D5 F5 G5 F5 D5 . A4 . E5 G5 A5 G5 E5 . C5 . G5 B5 C6 B5 G5 . F4 . C5 E5 F5 E5 C5 . E4 . B4 D5 E5 D5 B4 G#4",
    tune: "E5 - - D5 E5 - G5 - E5 - - C5 D5 - E5 - C5 - - A4 C5 - F5 - D5 - E5 D5 B4 - G4 - E5 - - D5 E5 - A5 - G5 - - E5 G5 - C6 - A5 - - G5 F5 - E5 - G#5 - B5 - E5 - - -",
  },
  rush: {
    chords: "Em C G D Em C G D",
    drums: "breaks",
    bass: "reese",
    lead: "saw",
    cut: 6500,
    tune: "E5 . E5 . G5 . F#5 E5 . E5 . D5 E5 - - . D5 . D5 . G5 . B5 A5 . G5 . F#5 D5 - - . E5 . E5 . G5 . A5 B5 . C6 . B5 G5 - - . B5 - A5 - G5 - F#5 - A5 - - F#5 D5 - - -",
  },
  boss: {
    chords: "Am Am Bb Am Am Am F E",
    drums: "heavy",
    bass: "gallop",
    lead: "brass",
    cut: 3000,
    tune: "A4 - . A4 C5 - Bb4 - A4 - - - . . E4 G4 Bb4 - . Bb4 D5 - C5 - A4 - - - - - . . A4 - . A4 E5 - D5 - C5 - - Bb4 A4 - - - F5 - E5 - C5 - A4 - G#4 - B4 - E5 - - -",
  },
  duo: {
    chords: "C G Am F C G F G",
    drums: "house",
    bass: "offbeat",
    lead: "chip",
    cut: 7000,
    tune: "G4 - C5 . E5 - D5 C5 D5 - . B4 D5 - G5 - E5 - C5 . A4 - C5 E5 F5 - E5 D5 C5 - A4 - G4 - C5 . E5 - G5 E5 D5 - . G5 B5 - A5 G5 A5 - F5 - C5 - F5 A5 G5 - - D5 B4 - - -",
  },
  climb: {
    chords: "F G Am C F G Am Em",
    drums: "house",
    bass: "offbeat",
    lead: "saw",
    cut: 8000,
    tune: "A5 - - C6 - - B5 A5 G5 - - B5 - - A5 G5 E5 - - A5 - - G5 E5 G5 - - E5 - - D5 C5 A5 - - C6 - - D6 C6 B5 - - D6 - - C6 B5 C6 - - B5 A5 - E5 - B5 - G5 - E5 - - -",
  },
};

/** Runs inside the browser page. Returns 16-bit stereo PCM as base64. */
export async function play(song, INTRO, BODY, STEP) {
  const RATE = 48000;
  const BAR = 8;
  const end = (INTRO + BODY) * STEP;
  const ctx = new OfflineAudioContext(2, Math.ceil(end * RATE), RATE);
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const NAMES = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, Bb: 10, B: 11 };
  const midi = (t) => {
    const [, n, o] = /^([A-G][#b]?)(\d)$/.exec(t);
    return NAMES[n] + 12 * (Number(o) + 1);
  };
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const chords = song.chords.split(" ").map((c) => {
    const minor = c.endsWith("m");
    const root = NAMES[minor ? c.slice(0, -1) : c];
    return { root, notes: [root, root + (minor ? 3 : 4), root + 7] };
  });
  const line = (text) => {
    const out = [];
    text.split(" ").forEach((t, i) => {
      if (t === "-") out.at(-1).len++;
      else if (t !== ".") out.push({ at: i, len: 1, midi: midi(t) });
    });
    return out;
  };
  const tune = line(song.tune);
  const riff = song.riff && line(song.riff);

  // Mixer: everything but the drums dips on each kick.
  const gain = (v, to) => {
    const g = ctx.createGain();
    g.gain.value = v;
    if (to) g.connect(to);
    return g;
  };
  const filter = (type, freq, to, q = 0.7) => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    f.connect(to);
    return f;
  };
  const curve = (drive) => {
    const w = ctx.createWaveShaper();
    const c = new Float32Array(2049);
    for (let i = 0; i < c.length; i++) c[i] = Math.tanh((i / 1024 - 1) * drive) / Math.tanh(drive);
    w.curve = c;
    w.oversample = "2x";
    return w;
  };
  const clip = curve(1.5);
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -14;
  glue.ratio.value = 3;
  glue.attack.value = 0.008;
  glue.release.value = 0.12;
  glue.connect(clip);
  clip.connect(ctx.destination);
  const main = gain(0.45, glue);
  const drums = gain(0.9, main);
  const pump = gain(0.8, main);
  const low = gain(0.42, pump);
  const band = filter("highpass", 170, gain(2.7, pump)); // tunes well over the bass, so they carry on a phone speaker
  const sweep = filter("lowpass", 20000, band);
  const space = ctx.createConvolver();
  const room = ctx.createBuffer(2, RATE * 1.8, RATE);
  for (let c = 0; c < 2; c++) {
    const d = room.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (rand() * 2 - 1) * Math.exp(-i / RATE / 0.38);
  }
  space.buffer = room;
  space.connect(gain(0.5, band));
  const wet = filter("highpass", 400, space);
  const echo = ctx.createDelay(1);
  const back = gain(0.32, echo);
  echo.delayTime.value = STEP * 1.5;
  echo.connect(back);
  echo.connect(gain(0.3, band));
  echo.connect(gain(0.15, wet));
  const hiss = ctx.createBuffer(1, RATE * 4, RATE);
  {
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = rand() * 2 - 1;
  }

  const env = (t, peak, attack, hold, fall, to) => {
    const g = gain(0, to);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak, t + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0005, t + attack + hold + fall);
    return g;
  };
  const osc = (type, freq, t, stop, to, cents = 0) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = cents;
    o.connect(to);
    o.start(t);
    o.stop(Math.min(end, stop));
    o.onended = () => o.disconnect();
    return o;
  };
  const burst = (t, peak, fall, type, freq, to = drums, q = 0.7) => {
    const s = ctx.createBufferSource();
    s.buffer = hiss;
    const e = env(t, peak, 0.001, 0, fall, to);
    s.connect(filter(type, freq, e, q));
    s.start(t, rand() * 2, fall + 0.05);
  };
  const pan = (v, to) => {
    const p = ctx.createStereoPanner();
    p.pan.value = v;
    p.connect(to);
    return p;
  };
  const left = pan(-0.75, sweep);
  const right = pan(0.75, sweep);

  const kick = (t, v = 1) => {
    const e = env(t, v * 0.72, 0.001, 0.05, 0.2, drums);
    const o = osc("sine", 190, t, t + 0.32, e);
    o.frequency.setValueAtTime(190, t);
    o.frequency.exponentialRampToValueAtTime(49, t + 0.075);
    burst(t, 0.25 * v, 0.012, "highpass", 2500);
    pump.gain.setValueAtTime(1, Math.max(0, t - 0.004));
    pump.gain.linearRampToValueAtTime(0.38, t + 0.012);
    pump.gain.linearRampToValueAtTime(1, t + STEP * 0.92);
  };
  const snare = (t, v = 1) => {
    burst(t, 0.85 * v, 0.17, "bandpass", 2300, drums, 0.5);
    burst(t, 0.28 * v, 0.1, "highpass", 5200);
    const e = env(t, 0.5 * v, 0.001, 0.01, 0.1, drums);
    const o = osc("triangle", 260, t, t + 0.15, e);
    o.frequency.exponentialRampToValueAtTime(175, t + 0.05);
    burst(t, 0.12 * v, 0.14, "bandpass", 1900, wet);
  };
  const clap = (t, v = 1) => {
    for (const d of [0, 0.011, 0.022]) burst(t + d, 0.42 * v, d < 0.02 ? 0.02 : 0.17, "bandpass", 1500, drums, 0.9);
    burst(t, 0.14 * v, 0.16, "bandpass", 1700, wet);
  };
  const hat = (t, v = 1, open) => burst(t, (open ? 0.3 : 0.25) * v, open ? 0.14 : 0.035, "highpass", 8200);
  const crash = (t) => {
    burst(t, 0.3, 1.5, "highpass", 5200);
    burst(t, 0.12, 1.2, "highpass", 3000, wet);
  };

  const voice = (t, len, m, o) => {
    const { shapes, cuts, attack = 0.004, fall = 0.12, level, sends = 0.2, spread = false, q = 1 } = o;
    const stop = t + len + fall;
    const e = env(t, level, attack, Math.max(0, len - attack), fall, spread ? gain(0) : (o.to ?? sweep));
    const f = filter("lowpass", cuts[0], e, q);
    f.frequency.setValueAtTime(cuts[0], t);
    f.frequency.exponentialRampToValueAtTime(cuts[1], t + (o.close ?? Math.max(0.05, len)));
    shapes.forEach(([type, up, cents, v = 1]) => osc(type, hz(m + up), t, stop + 0.02, gain(v, f), cents));
    if (sends) {
      e.connect(gain(sends, wet));
      e.connect(gain(sends * 0.9, echo));
    }
    return e;
  };
  // Seven detuned saws, the outer ones to the sides.
  const wide = (t, len, m, level, cut, sends) => {
    for (const [side, cents] of [
      [left, [-19, -7, 11]],
      [right, [-12, 8, 20]],
    ])
      voice(t + (side === right ? 0.011 : 0), len, m, {
        shapes: cents.map((c) => ["sawtooth", 0, c]),
        cuts: [cut, cut * 0.6],
        level,
        sends,
        to: side,
        fall: 0.14,
      });
    voice(t, len, m, { shapes: [["sawtooth", 0, 0]], cuts: [cut, cut * 0.6], level: level * 1.1, sends: 0 });
  };
  const LEAD = {
    saw: (t, len, m, v) => {
      wide(t, len, m, 0.055 * v, song.cut, 0.35);
      voice(t, len, m - 12, { shapes: [["square", 0, 4]], cuts: [2600, 1200], level: 0.04 * v, sends: 0 });
    },
    chip: (t, len, m, v) => {
      voice(t, len, m, {
        shapes: [
          ["square", 0, -5],
          ["square", 0, 6],
          ["triangle", 12, 0, 0.6],
        ],
        cuts: [song.cut, 3200],
        level: 0.075 * v,
        fall: 0.08,
        sends: 0.35,
      });
    },
    brass: (t, len, m, v) => {
      const drive = curve(3);
      const out = gain(0.15 * v, sweep);
      drive.connect(out);
      out.connect(gain(0.4, wet));
      voice(t, len, m, {
        shapes: [
          ["sawtooth", 0, -9],
          ["sawtooth", 0, 9],
          ["sawtooth", -12, 0],
          ["sawtooth", 7, 3, 0.35],
        ],
        cuts: [song.cut * 1.6, song.cut * 0.5],
        level: 0.35,
        sends: 0,
        to: drive,
        q: 2,
      });
    },
  };
  const rough = curve(4);
  rough.connect(filter("lowpass", 1900, gain(0.34, low)));
  const root = (chord, base = 28) => {
    let m = 24 + chord.root;
    while (m < base) m += 12;
    return m;
  };
  const bass = (t, len, m, kind) => {
    if (kind === "reese" || kind === "gallop")
      voice(t, len, m, {
        shapes: [
          ["sawtooth", 0, -14],
          ["sawtooth", 0, 14],
          ["sawtooth", 12, 0, 0.5],
        ],
        cuts: kind === "reese" ? [500, 1300] : [1500, 350],
        level: 0.4,
        fall: 0.03,
        sends: 0,
        to: rough,
        q: 3,
      });
    else
      voice(t, len, m, {
        shapes: [
          ["sawtooth", 0, -5],
          ["square", 0, 5, 0.7],
        ],
        cuts: [1700, 260],
        level: 0.3,
        fall: 0.05,
        sends: 0,
        to: low,
        q: 3,
      });
    voice(t, len, m, {
      shapes: [["sine", m < 33 ? 12 : 0, 0]],
      cuts: [400, 300],
      level: 0.34,
      fall: 0.04,
      sends: 0,
      to: low,
    });
  };
  const pluck = (t, m, v, side) =>
    voice(t, 0.05, m, {
      shapes: [
        ["sawtooth", 0, -6],
        ["square", 0, 6, 0.6],
      ],
      cuts: [4600, 700],
      close: 0.1,
      level: 0.075 * v,
      fall: 0.12,
      sends: 0.35,
      to: side,
      q: 2,
    });

  // Bars: hook, bigger hook, verse, build, hook, bigger hook, break, build, last hook.
  const PLAN = [
    ["build", 2],
    ["hook", 8],
    ["big", 8],
    ["verse", 8],
    ["build", 4],
    ["hook", 8],
    ["big", 8],
    ["break", 4],
    ["build", 4],
    ["big", 8],
    ["hook", 4],
  ];
  const write = ({ part, bars, b, bar }) => {
    const start = bar * BAR;
    const body = bar - INTRO / BAR;
    const chord = chords[((body % 8) + 8) % 8];
    const T = (n) => (start + n) * STEP;
    const last = b === bars - 1;
    const drop = part === "hook" || part === "big";
    const from = (((body % 8) + 8) % 8) * BAR;
    const k = (b + 1) / bars;
    if (b === 0 && bar > 0) {
      sweep.frequency.cancelScheduledValues(T(0));
      sweep.frequency.setValueAtTime(20000, T(0));
    }
    if (b === 0 && part === "build") {
      sweep.frequency.setValueAtTime(700, T(0));
      sweep.frequency.exponentialRampToValueAtTime(11000, T(bars * BAR) - 0.01);
      const s = ctx.createBufferSource();
      s.buffer = hiss;
      s.loop = true;
      const g = gain(0, drums);
      const f = filter("bandpass", 500, g, 1.2);
      const len = bars * BAR * STEP;
      g.gain.setValueAtTime(0.01, T(0));
      g.gain.exponentialRampToValueAtTime(0.3, T(0) + len - 0.02);
      g.gain.linearRampToValueAtTime(0, T(0) + len);
      f.frequency.setValueAtTime(500, T(0));
      f.frequency.exponentialRampToValueAtTime(9000, T(0) + len);
      s.connect(f);
      s.start(T(0));
      s.stop(T(0) + len);
    }
    if (b === 0 && drop) {
      crash(T(0));
      const e = env(T(0), 0.5, 0.002, 0.05, 0.9, drums);
      const o = osc("sine", 90, T(0), T(0) + 1, e);
      o.frequency.exponentialRampToValueAtTime(32, T(0) + 0.6);
    }

    // Drums, in half notes (16 to the bar).
    const H = (i) => T(i / 2);
    const fill = last && (part === "hook" || part === "big" || part === "verse");
    if (drop || part === "verse") {
      if (song.drums === "breaks") {
        for (const i of b % 2 ? [0, 7, 10] : [0, 10]) kick(H(i));
        for (const i of [4, 12]) snare(H(i));
        for (const i of b % 2 ? [9, 15] : [7, 9]) snare(H(i), 0.22);
        for (let i = 0; i < 16; i++) hat(H(i), i % 2 ? 0.5 : 1, i === 14);
      } else if (song.drums === "heavy") {
        for (const i of [0, 4, 8, 12, ...(b % 2 ? [14, 15] : [6])]) kick(H(i), i % 4 ? 0.8 : 1);
        for (const i of [4, 12]) {
          snare(H(i), 1.05);
          clap(H(i), 0.6);
        }
        for (let i = 0; i < 16; i++) hat(H(i), i % 4 === 2 ? 1.1 : 0.55, i % 4 === 2 && part === "big");
      } else {
        for (const i of [0, 4, 8, 12]) kick(H(i));
        for (const i of [4, 12]) {
          clap(H(i));
          if (part === "big") snare(H(i), 0.5);
        }
        for (let i = 0; i < 16; i++) hat(H(i), i % 4 === 2 ? 1.15 : 0.45, i % 4 === 2);
        if (b % 2) snare(H(15), 0.25);
      }
      if (fill) for (const i of [12.5, 13, 14, 14.5, 15, 15.5]) snare(H(i), 0.35 + (i - 12) * 0.12);
    } else if (part === "build") {
      const calm = k > 0.5 ? 2 : 4;
      const every = k > 0.75 ? 1 : calm;
      for (let i = 0; i < 16; i += every) if (!(last && i >= 14)) snare(H(i), 0.18 + 0.4 * ((b + i / 16) / bars));
      for (let i = 0; i < 16; i += 4) if (!(last && i >= 12)) kick(H(i), 0.7);
    } else {
      for (const i of [0, 8]) kick(H(i), 0.8);
      for (let i = 2; i < 16; i += 4) hat(H(i), 0.7);
      clap(H(12), 0.5);
    }

    // Bass.
    const m = root(chord);
    if (part !== "break" && part !== "build") {
      if (song.bass === "octave") for (let i = 0; i < 8; i++) bass(T(i), STEP * 0.7, m + (i % 2 ? 12 : 0));
      else if (song.bass === "offbeat")
        for (const i of [1, 3, 5, 7]) {
          bass(T(i), STEP * 0.8, m);
          if (part === "big") bass(T(i + 0.5), STEP * 0.35, m + 12);
        }
      else if (song.bass === "gallop")
        for (let i = 0; i < 8; i++) {
          bass(T(i), STEP * 0.42, m, "gallop");
          if (i % 2) bass(T(i + 0.5), STEP * 0.4, m + (i === 7 ? 1 : 0), "gallop");
        }
      else
        for (const [i, len, up] of b % 2
          ? [
              [0, 1.4, 0],
              [1.5, 1.4, 0],
              [3, 0.9, 12],
              [5, 1.4, 0],
              [6.5, 1.4, 7],
            ]
          : [
              [0, 2.8, 0],
              [3, 0.9, 12],
              [5, 2.8, 0],
            ])
          bass(T(i), STEP * len, m + up, "reese");
    } else if (part === "break") bass(T(0), STEP * 7.5, m, song.bass);

    // Chords: stabs in the hooks, long ones in breaks and build-ups.
    const tones = chord.notes.map((n) => {
      let v = 48 + n;
      while (v < 55) v += 12;
      while (v > 67) v -= 12;
      return v;
    });
    if (drop)
      for (const i of { breaks: [0, 3, 6], heavy: [0, 6] }[song.drums] || [0, 1.5, 3, 5, 6.5])
        for (const n of tones) wide(T(i), STEP * 0.85, n, 0.026, song.cut * 0.7, 0.2);
    else if (part !== "verse") for (const n of tones) wide(T(0), STEP * 7.6, n, 0.03, 3200, 0.3);

    // A running figure in sixteenths under everything but the first hook.
    if (part !== "hook" || riff) {
      if (riff)
        for (const n of riff.filter((n) => n.at >= from && n.at < from + 8)) {
          pluck(T(n.at - from), n.midi, 1.25, sweep);
          if (part !== "hook") pluck(T(n.at - from + 0.5), n.midi + 12, 0.6, left);
        }
      else
        for (let i = 0; i < 16; i++)
          pluck(H(i), tones[[0, 1, 2, 1][i % 4]] + (i % 8 > 4 ? 24 : 12), i % 4 ? 0.7 : 1, i % 2 ? left : right);
    }
    // Tune: hooks, and quietly in breaks.
    if (drop || part === "break")
      for (const n of tune.filter((n) => n.at >= from && n.at < from + 8)) {
        const len = n.len * STEP * 0.94;
        const v = part === "break" ? 0.6 : 1;
        LEAD[song.lead](T(n.at - from), len, n.midi, v);
        if (part === "big")
          voice(T(n.at - from), len, n.midi + 12, {
            shapes: [
              ["sawtooth", 0, -8],
              ["sawtooth", 0, 8],
            ],
            cuts: [7000, 3000],
            level: 0.026,
            sends: 0.4,
          });
      }
    // An answer in the verse, so it is not just a backing track.
    if (part === "verse")
      for (const n of tune.filter((n) => n.at >= from && n.at < from + 8 && b % 2))
        pluck(T(n.at - from), n.midi, 1.3, sweep);
  };
  // Each bar's notes are made just before it plays: with all of them waiting from the start, rendering takes minutes.
  PLAN.flatMap(([part, bars]) => Array.from({ length: bars }, (_, b) => ({ part, bars, b })))
    .slice(0, (INTRO + BODY) / BAR)
    .forEach((it, bar) => {
      const go = () => write({ ...it, bar });
      if (bar)
        ctx.suspend(bar * BAR * STEP - 0.03).then(() => {
          go();
          return ctx.resume();
        });
      else go();
    });
  const buffer = await ctx.startRendering();
  const l = buffer.getChannelData(0);
  const r = buffer.getChannelData(1);
  const pcm = new Int16Array(l.length * 2);
  for (let i = 0; i < l.length; i++) {
    pcm[i * 2] = Math.max(-1, Math.min(1, l[i] * 0.85)) * 32767;
    pcm[i * 2 + 1] = Math.max(-1, Math.min(1, r[i] * 0.85)) * 32767;
  }
  const bytes = new Uint8Array(pcm.buffer);
  let text = "";
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(text);
}
