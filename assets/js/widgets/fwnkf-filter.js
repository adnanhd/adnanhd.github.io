/* FW-NKF on a synthetic scalar example, from its input to its output: a
   state x_t, its measurement y_t = x_t + white noise + interference in one
   band, the innovation of a Kalman filter with a random-walk model, and the
   estimate without and with the innovation filter. The filter is a
   second-order case of the paper's Phi(z) = B(z^-1) / A(z^-1): zeros on the
   unit circle at angle theta, poles at radius rho and the same angle, so
   b = g (1, -2 cos theta, 1) and a = (-2 rho cos theta, rho^2), with g
   scaling the largest gain to 1. */
(function () {
  "use strict";

  var PI = Math.PI;
  // samples, samples of a spectrum segment, frequencies of a spectrum, seed
  var T = 256, L = 64, F = 124, SEED = 5;
  // the interference: its frequency, the pole radius of its resonance, its standard deviation
  var BAND = 0.22 * PI, POLE = 0.99, LEVEL = 2.5;
  // the Kalman filter's model: variance of a step of the state, of the white measurement noise
  var Q = 0.25, R = 1;
  // the time axis, and per row: centre, half height, the value at the edge
  var PX = 44, PW = 464;
  var INPUT = { mid: 60, half: 34, amp: 16 };
  var INNOVATION = { mid: 160, half: 30, amp: 10, width: 212 };
  var OUTPUT = { mid: 272, half: 44, amp: 11 };
  // the spectrum of the innovation
  var SX = 312, SW = 196, ST = 130, SB = 190, TOP = 12;

  /* A seeded source of uniform numbers in [0, 1): mulberry32. */
  function source(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* The state, its measurement, and the band in which the interference
     exceeds the white noise. */
  function signal(seed) {
    var uniform = source(seed), r2 = POLE * POLE;
    var drive = LEVEL * Math.sqrt(((1 - r2) * (1 + r2 * r2 - 2 * r2 * Math.cos(2 * BAND))) / (1 + r2));
    var x = new Float64Array(T), y = new Float64Array(T), v1 = 0, v2 = 0, v, t, lo, hi;
    function normal() {
      return Math.sqrt(-2 * Math.log(1 - uniform())) * Math.cos(2 * PI * uniform());
    }
    // the amplitude of the interference at frequency w, in units of the white noise
    function interference(w) {
      return drive / Math.sqrt((1 + r2 - 2 * POLE * Math.cos(w - BAND)) * (1 + r2 - 2 * POLE * Math.cos(w + BAND)));
    }
    // a resonance that white noise drives, settled before the first sample
    for (t = -1000; t < T; t++) {
      v = 2 * POLE * Math.cos(BAND) * v1 - r2 * v2 + drive * normal();
      v2 = v1;
      v1 = v;
      if (t >= 0) {
        x[t] = 5 * Math.sin((2 * PI * t) / 170) + 2.5 * Math.sin((2 * PI * t) / 67 + 1.3);
        y[t] = x[t] + v + normal();
      }
    }
    for (lo = BAND; lo > 0 && interference(lo) > 1; lo -= 1e-3);
    for (hi = BAND; hi < PI && interference(hi) > 1; hi += 1e-3);
    return { x: x, y: y, band: [lo, hi] };
  }
  var SIGNAL = signal(SEED), DRAWN = SEED;

  /* The steady gain of the Kalman filter for the model x_t = x_t-1 + w_t,
     y_t = x_t + v_t with variances Q and R. */
  var GAIN = (function () {
    var p = 1, k = 0, i;
    for (i = 0; i < 500; i++) {
      k = (p + Q) / (p + Q + R);
      p = (1 - k) * (p + Q);
    }
    return k;
  })();

  /* The Hann window, times the wave of each of the F frequencies of a spectrum. */
  var ENERGY = 0;
  var WAVES = (function () {
    var out = [], f, n, hann;
    for (f = 0; f < F; f++) out.push({ re: new Float64Array(L), im: new Float64Array(L) });
    for (n = 0; n < L; n++) {
      hann = 0.5 - 0.5 * Math.cos((2 * PI * (n + 0.5)) / L);
      ENERGY += hann * hann;
      for (f = 0; f < F; f++) {
        out[f].re[n] = hann * Math.cos((PI * f * n) / (F - 1));
        out[f].im[n] = hann * Math.sin((PI * f * n) / (F - 1));
      }
    }
    return out;
  })();

  /* The amplitude spectrum of the first t samples of x by Welch's method: Hann
     segments of L samples, half overlapping. White noise of variance 1 gives 1. */
  function spectrum(x, t) {
    var count = Math.floor((2 * (t - L)) / L) + 1, out = [], f, s, n, re, im, power;
    for (f = 0; count > 0 && f < F; f++) {
      power = 0;
      for (s = 0; s < count; s++) {
        re = 0;
        im = 0;
        for (n = 0; n < L; n++) {
          re += x[(s * L) / 2 + n] * WAVES[f].re[n];
          im += x[(s * L) / 2 + n] * WAVES[f].im[n];
        }
        power += re * re + im * im;
      }
      out.push(Math.sqrt(power / (count * ENERGY)));
    }
    return out;
  }

  /* The coefficients a_1, a_2 and b_0, b_1, b_2; the largest gain is at 0 or at pi. */
  function coefficients(theta, rho) {
    var c = Math.cos(theta), a = [-2 * rho * c, rho * rho];
    var g = 1 / Math.max((2 - 2 * c) / (1 + a[0] + a[1]), (2 + 2 * c) / (1 - a[0] + a[1]));
    return { a: a, b: [g, -2 * g * c, g] };
  }

  /* The Kalman filter over the measurement. With coefficients k the
     innovation passes through the filter before the update, in the paper's
     two stages from zero lags: s_t = dy_t - a_1 s_t-1 - a_2 s_t-2, then
     b_0 s_t + b_1 s_t-1 + b_2 s_t-2. Returns the innovation, what entered
     the update, the estimate and its mean absolute error. */
  function run(k) {
    var dy = new Float64Array(T), used = new Float64Array(T), est = new Float64Array(T);
    var prior = SIGNAL.x[0], s1 = 0, s2 = 0, s, error = 0, t;
    for (t = 0; t < T; t++) {
      dy[t] = SIGNAL.y[t] - prior;
      used[t] = dy[t];
      if (k) {
        s = dy[t] - k.a[0] * s1 - k.a[1] * s2;
        used[t] = k.b[0] * s + k.b[1] * s1 + k.b[2] * s2;
        s2 = s1;
        s1 = s;
      }
      prior = est[t] = prior + GAIN * used[t];
      error += Math.abs(est[t] - SIGNAL.x[t]) / T;
    }
    return { dy: dy, used: used, est: est, error: error };
  }

  /* |Phi| at frequency w. */
  function gain(k, w) {
    var c1 = Math.cos(w), s1 = Math.sin(w), c2 = Math.cos(2 * w), s2 = Math.sin(2 * w);
    return Math.hypot(k.b[0] + k.b[1] * c1 + k.b[2] * c2, k.b[1] * s1 + k.b[2] * s2) /
      Math.hypot(1 + k.a[0] * c1 + k.a[1] * c2, k.a[0] * s1 + k.a[1] * s2);
  }

  /* The path through a list of points. */
  function trace(points) {
    return points.map(function (p, i) {
      return (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1);
    }).join("");
  }

  /* Where frequency w lies across the spectrum panel, and the point at height v of top. */
  function fx(w) {
    return SX + (SW * w) / PI;
  }

  function sp(w, v, top) {
    return [fx(w), SB - ((SB - ST) * Math.min(v, top)) / top];
  }

  /* The first t samples of a series in a row, over `width` pixels from PX. */
  function series(pen, values, t, row, width, cls) {
    var points = [], n, v;
    for (n = 0; n < t; n++) {
      v = Math.max(-1, Math.min(1, values[n] / row.amp));
      points.push([PX + (width * n) / (T - 1), row.mid - row.half * v]);
    }
    if (points.length > 1) pen.path(trace(points), cls);
  }

  /* The axis of a row, and a list of [line class, text] entries above it. */
  function frame(pen, row, width, entries) {
    var x = PX;
    pen.line(PX, row.mid - row.half, PX, row.mid + row.half, "w-axis");
    pen.line(PX, row.mid, PX + width, row.mid, "w-grid");
    entries.forEach(function (entry) {
      pen.line(x, row.mid - row.half - 12, x + 14, row.mid - row.half - 12, entry[0]);
      x += 18 + pen.text(x + 18, row.mid - row.half - 8, entry[1], "w-text").getComputedTextLength() + 14;
    });
  }

  Widget.register("fwnkf-filter", {
    size: [520, 350],
    label: "A state, its measurement with interference in one frequency band, the innovation of a Kalman filter and its spectrum, and the estimate without and with the innovation filter",
    state: { on: true, theta: 0.22, rho: 0.8, t: T, seed: SEED },
    acts: { input: function () { return { seed: 1 + Math.floor(1e6 * Math.random()) }; } },
    choices: [
      {
        key: "on", label: "innovation filter \u03a6", main: true, tip: "A learned filter on the innovation, before it enters the Kalman update.",
        options: [
          { label: "off: Kalman filter", value: false, tip: "The innovation enters the update as it is." },
          { label: "on: FW-NKF", value: true, tip: "The innovation is filtered first, which removes the band of the interference." },
        ],
      },
    ],
    sliders: [
      {
        key: "theta", label: "notch frequency \u03b8", tip: "The frequency that the filter removes: the angle of its zeros.", min: 0, max: 1, step: 0.01,
        show: function (v) { return v.toFixed(2) + "\u03c0"; },
        ends: ["0: slow drift", "\u03c0: step-to-step jitter"],
      },
      {
        key: "rho", label: "pole radius \u03c1", tip: "How close the poles lie to the zeros: the nearer to 1, the narrower the removed band.", min: 0, max: 0.99, step: 0.01,
        ends: ["0: widest notch", "0.99: narrowest notch"],
      },
    ],

    // time runs: the filters have seen the first t samples
    frames: function () {
      var out = [], i;
      for (i = 1; i <= 48; i++) out.push({ t: Math.round((T * i) / 48) });
      for (i = 0; i < 8; i++) out.push({ t: T });
      return out;
    },

    draw: function (pen, state) {
      if (state.seed !== DRAWN) SIGNAL = signal(DRAWN = state.seed);
      var k = coefficients(state.theta * PI, state.rho), t = state.t, band = SIGNAL.band;
      var plain = run(null), ours = state.on ? run(k) : null, shown = ours || plain;

      // the input
      frame(pen, INPUT, PW, [["w-ink", "state x_t"], ["w-edge w-faint", "its measurement y_t, the input"]]);
      pen.die(PX + PW - 17, 1, "input", "Draw other noise and interference");
      series(pen, SIGNAL.y, t, INPUT, PW, "w-edge w-faint");
      series(pen, SIGNAL.x, t, INPUT, PW, "w-ink");

      // the innovation over time, and its spectrum with the filter's gain on its own scale
      frame(pen, INNOVATION, INNOVATION.width, [["w-prior", "innovation \u0394y_t"]].concat(
        ours ? [["w-vsj", "filtered"]] : []));
      series(pen, shown.dy, t, INNOVATION, INNOVATION.width, ours ? "w-prior w-faint" : "w-prior");
      if (ours) series(pen, ours.used, t, INNOVATION, INNOVATION.width, "w-vsj");
      pen.tip(pen.rect(fx(band[0]), ST, fx(band[1]) - fx(band[0]), SB - ST, "w-fill-aux w-soft"), "The frequencies where the interference is stronger than the white noise");
      pen.text(fx(band[1]) + 5, ST + 34, "interference", "w-note");
      pen.line(SX, ST, SX, SB, "w-axis");
      pen.line(SX, SB, SX + SW, SB, "w-axis");
      pen.text(SX, ST - 8, "its spectrum", "w-text");
      [["0", 0], ["frequency \u03c9", 0.5], ["\u03c0", 1]].forEach(function (tick) {
        pen.text(fx(tick[1] * PI), SB + 13, tick[0], "w-note", "middle");
      });
      var before = spectrum(shown.dy, t).map(function (v, f) { return sp((PI * f) / (F - 1), v, TOP); });
      if (before.length) {
        pen.path(trace([[SX, SB]].concat(before, [[SX + SW, SB]])) + "Z", "w-fill-prior w-soft");
        pen.path(trace(before), ours ? "w-prior w-faint" : "w-prior");
      }
      if (ours) {
        var after = spectrum(ours.used, t).map(function (v, f) { return sp((PI * f) / (F - 1), v, TOP); });
        var response = [state.theta * PI], i;
        for (i = 0; i <= SW; i++) response.push((PI * i) / SW);
        response.sort(function (p, q) { return p - q; });
        pen.path(trace(response.map(function (w) { return sp(w, gain(k, w), 1); })), "w-ker");
        if (after.length) pen.path(trace(after), "w-vsj");
        pen.text(SX + SW, ST - 8, "gain |\u03a6|", "w-text w-ker-text", "end");
      }

      // the output
      frame(pen, OUTPUT, PW, [["w-ink", "state x_t"],
        ["w-prior" + (ours ? " w-faint" : ""), "Kalman filter, mean error " + plain.error.toFixed(2)]].concat(
        ours ? [["w-vsj", "FW-NKF, mean error " + ours.error.toFixed(2)]] : []));
      series(pen, SIGNAL.x, t, OUTPUT, PW, "w-ink");
      series(pen, plain.est, t, OUTPUT, PW, ours ? "w-prior w-faint" : "w-prior");
      if (ours) series(pen, ours.est, t, OUTPUT, PW, "w-vsj");
      [["0", 0, "start"], ["time step t", 0.5, "middle"], [String(T), 1, "end"]].forEach(function (tick) {
        pen.text(PX + PW * tick[1], OUTPUT.mid + OUTPUT.half + 14, tick[0], "w-note", tick[2]);
      });
      pen.text(PX, 344, "synthetic example: the Kalman filter models white measurement noise only", "w-note");
    },
  });
})();
