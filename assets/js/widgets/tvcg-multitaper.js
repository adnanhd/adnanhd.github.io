/* The multitaper spectrum of a 3-second window and the temporal-relative
   spectrum of the paper page, on a synthetic session: 30 windows of 300
   samples at 100 Hz, Gaussian noise whose spectrum is a 1/f background (flat
   below 1 Hz) plus a 10 Hz peak that shrinks from window to window. With the
   Slepian sequences g_k of NW = 4, S_t(f) = (1/K) sum_k dt |sum_n g_k(n) x_t(n)
   e^(-j 2 pi f n dt)|^2, rho_t = log10 S_t, and the relative spectrum of
   window t is (rho_(t-1) + rho_t + rho_(t+1)) / 3 - (rho_0 + rho_1 + rho_2) / 3. */
(function () {
  "use strict";

  var N = 300, DT = 0.01, WINDOWS = 30, TAPERS = 7;
  // the plot of the spectrum, the strip of the session and the traces over the 3 seconds
  var X0 = 214, X1 = 506, TOP = 52, BOTTOM = 270, STRIP = 66, T0 = 38, T1 = 150;

  /* The first half of each Slepian sequence, scipy.signal.windows.dpss(300, 4, 7),
     in units of 1e-4. Sequence k is symmetric for even k, antisymmetric for odd k. */
  var HALF = [
    [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 7, 8, 8, 9, 10, 12,
     13, 14, 15, 17, 19, 20, 22, 24, 26, 29, 31, 33, 36, 39, 42, 45, 49, 52, 56, 60, 65, 69, 74,
     79, 84, 89, 95, 101, 107, 113, 120, 127, 134, 141, 149, 157, 165, 174, 183, 192, 202, 212,
     222, 232, 243, 254, 265, 277, 288, 300, 313, 326, 339, 352, 365, 379, 393, 407, 422, 436, 451,
     466, 481, 497, 512, 528, 544, 560, 576, 592, 608, 625, 641, 657, 674, 690, 707, 723, 739, 756,
     772, 788, 804, 819, 835, 850, 866, 881, 895, 910, 924, 938, 951, 965, 978, 990, 1002, 1014,
     1025, 1036, 1047, 1057, 1066, 1075, 1084, 1092, 1099, 1106, 1113, 1119, 1124, 1129, 1133,
     1136, 1139, 1142, 1143, 1145, 1145],
    [1, 1, 1, 1, 2, 2, 3, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 21, 23, 26, 29, 32, 35, 39,
     43, 47, 51, 56, 61, 66, 72, 78, 84, 90, 97, 105, 112, 120, 129, 138, 147, 157, 167, 177, 188,
     199, 211, 223, 235, 248, 261, 275, 289, 303, 318, 333, 348, 364, 380, 396, 413, 430, 447, 464,
     482, 500, 518, 536, 554, 572, 590, 609, 627, 645, 663, 681, 699, 717, 734, 752, 768, 785, 801,
     817, 833, 847, 862, 876, 889, 902, 913, 925, 935, 945, 954, 962, 969, 975, 981, 985, 989, 991,
     992, 992, 992, 990, 987, 983, 977, 971, 963, 954, 944, 933, 921, 907, 892, 876, 859, 841, 822,
     801, 780, 757, 733, 708, 683, 656, 628, 600, 570, 540, 509, 477, 445, 412, 378, 344, 309, 274,
     238, 202, 166, 129, 92, 56, 19],
    [4, 5, 6, 8, 9, 11, 13, 16, 19, 22, 25, 29, 33, 37, 42, 47, 52, 58, 64, 71, 78, 86, 94, 103,
     112, 121, 132, 142, 153, 165, 177, 190, 204, 217, 232, 247, 262, 278, 294, 311, 328, 346, 364,
     383, 401, 421, 440, 460, 480, 500, 520, 541, 561, 582, 602, 623, 643, 663, 683, 703, 722, 741,
     760, 778, 796, 813, 829, 845, 860, 874, 887, 900, 911, 921, 931, 939, 946, 952, 956, 959, 961,
     962, 961, 959, 955, 950, 943, 935, 925, 914, 901, 887, 871, 854, 835, 815, 793, 770, 745, 719,
     692, 663, 633, 602, 570, 536, 502, 467, 430, 393, 356, 317, 278, 239, 199, 158, 118, 77, 36,
     -4, -45, -85, -125, -165, -204, -243, -281, -318, -354, -389, -423, -456, -488, -519, -548,
     -576, -602, -627, -650, -671, -690, -708, -724, -738, -750, -760, -768, -774, -778, -780],
    [17, 22, 26, 32, 38, 44, 51, 59, 67, 76, 86, 96, 107, 119, 131, 144, 158, 173, 188, 204, 220,
     237, 255, 274, 293, 312, 332, 353, 374, 396, 418, 440, 463, 486, 509, 533, 556, 579, 603, 626,
     649, 672, 694, 716, 738, 759, 779, 799, 818, 836, 853, 869, 884, 898, 911, 922, 932, 941, 948,
     954, 958, 960, 960, 959, 957, 952, 945, 937, 927, 915, 901, 885, 867, 848, 827, 803, 779, 752,
     724, 694, 662, 629, 595, 559, 522, 484, 445, 405, 364, 322, 279, 236, 193, 149, 105, 61, 17,
     -27, -71, -114, -156, -198, -239, -279, -318, -356, -392, -427, -461, -492, -522, -551, -577,
     -601, -623, -643, -661, -677, -690, -700, -709, -715, -718, -719, -717, -713, -706, -697,
     -686, -672, -656, -638, -617, -594, -569, -542, -514, -483, -451, -417, -382, -345, -308,
     -269, -229, -189, -147, -106, -64, -21],
    [68, 81, 95, 109, 125, 141, 159, 177, 197, 217, 238, 260, 283, 306, 330, 355, 381, 406, 433,
     459, 486, 513, 541, 568, 595, 622, 649, 676, 702, 727, 752, 776, 799, 821, 842, 862, 881, 898,
     914, 928, 941, 952, 960, 968, 973, 976, 977, 976, 973, 967, 959, 949, 937, 923, 906, 887, 866,
     843, 817, 790, 760, 728, 695, 660, 623, 584, 544, 503, 460, 416, 371, 326, 279, 232, 185, 137,
     90, 42, -5, -52, -99, -144, -189, -233, -275, -316, -356, -394, -430, -464, -496, -526, -554,
     -579, -602, -622, -639, -654, -666, -675, -682, -685, -686, -683, -678, -670, -660, -646,
     -630, -611, -590, -566, -540, -512, -481, -449, -414, -378, -341, -302, -262, -221, -179,
     -136, -93, -49, -6, 38, 81, 124, 166, 207, 248, 287, 325, 361, 396, 429, 460, 489, 516, 540,
     562, 581, 598, 612, 624, 632, 638, 641],
    [224, 252, 281, 311, 342, 373, 405, 437, 470, 503, 536, 569, 601, 634, 666, 697, 728, 758, 787,
     814, 841, 866, 889, 911, 931, 949, 964, 978, 990, 999, 1005, 1009, 1011, 1010, 1006, 999, 990,
     978, 963, 946, 926, 903, 877, 849, 819, 786, 751, 713, 674, 632, 589, 544, 498, 450, 401, 352,
     301, 250, 198, 147, 95, 44, -7, -58, -107, -156, -203, -249, -293, -336, -376, -415, -451,
     -484, -515, -544, -569, -592, -611, -628, -641, -651, -658, -662, -662, -659, -653, -644,
     -632, -616, -598, -577, -553, -526, -497, -466, -432, -397, -359, -320, -280, -238, -195,
     -152, -108, -63, -19, 26, 70, 113, 156, 198, 239, 278, 316, 352, 386, 418, 448, 475, 499, 521,
     541, 557, 570, 580, 588, 592, 593, 591, 585, 577, 566, 551, 534, 514, 492, 466, 438, 408, 376,
     342, 306, 269, 230, 190, 149, 107, 64, 21],
    [593, 634, 674, 714, 752, 789, 825, 859, 891, 921, 949, 974, 997, 1018, 1035, 1050, 1062, 1070,
     1076, 1078, 1077, 1072, 1064, 1053, 1038, 1020, 999, 975, 947, 916, 882, 846, 807, 765, 720,
     674, 626, 575, 524, 470, 416, 361, 305, 248, 192, 135, 79, 23, -32, -85, -138, -189, -238,
     -285, -330, -372, -412, -449, -483, -515, -543, -567, -588, -606, -620, -631, -638, -641,
     -641, -637, -629, -618, -604, -586, -565, -542, -515, -485, -453, -419, -382, -344, -304,
     -262, -220, -176, -131, -87, -41, 4, 48, 93, 136, 178, 219, 259, 297, 332, 366, 397, 426, 452,
     476, 496, 513, 528, 539, 547, 551, 552, 550, 545, 536, 524, 509, 492, 471, 447, 421, 393, 362,
     329, 294, 258, 220, 180, 140, 99, 58, 16, -26, -67, -108, -149, -188, -226, -263, -298, -331,
     -363, -392, -418, -442, -464, -482, -498, -511, -520, -527, -530],
  ];
  var DPSS = HALF.map(function (half, k) {
    var mirror = half.slice().reverse().map(function (v) { return k % 2 ? -v : v; });
    return half.concat(mirror).map(function (v) { return v / 1e4; });
  });

  // the frequencies of the plot, 1 to 40 Hz
  var F = [];
  for (var i = 0; i <= 195; i++) F.push(1 + i / 5);

  /* The spectrum that window t of the session is drawn from. */
  function truth(t, f) {
    var peak = 30 * Math.pow(10, -t / (WINDOWS - 1));
    return 30 / Math.max(f, 1) + peak * Math.exp(-(f - 10) * (f - 10) / 4.5);
  }

  /* A seeded generator of uniform numbers in [0, 1) (mulberry32). */
  function random(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var z = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
      return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* The samples of window t: sinusoids 0.1 Hz apart, each with a Rayleigh
     amplitude and a uniform phase, which sum to Gaussian noise of spectrum truth. */
  function signal(t) {
    var uniform = random(40 + t + 1000 * session), x = [], n;
    for (n = 0; n < N; n++) x.push(0);
    for (var j = 1; j < 490; j++) {
      var f = j / 10;
      var a = Math.sqrt(-0.4 * truth(t, f) * Math.log(1 - uniform()));
      var phase = 2 * Math.PI * uniform();
      for (n = 0; n < N; n++) x[n] += a * Math.cos(2 * Math.PI * f * n * DT + phase);
    }
    return x;
  }

  /* The samples of window t and their periodogram under each Slepian sequence, computed once. */
  var cache = {}, session = 0;
  function segment(t) {
    if (cache[t]) return cache[t];
    var x = signal(t), s = DPSS.map(function () { return []; }), k;
    F.forEach(function (f) {
      var re = DPSS.map(function () { return 0; }), im = re.slice();
      for (var n = 0; n < N; n++) {
        var angle = 2 * Math.PI * f * n * DT, c = x[n] * Math.cos(angle), q = x[n] * Math.sin(angle);
        for (k = 0; k < TAPERS; k++) {
          re[k] += DPSS[k][n] * c;
          im[k] -= DPSS[k][n] * q;
        }
      }
      for (k = 0; k < TAPERS; k++) s[k].push(DT * (re[k] * re[k] + im[k] * im[k]));
    });
    return (cache[t] = { x: x, s: s });
  }

  /* log10 of the multitaper estimate of window t: the mean of the first k periodograms. */
  function estimate(t, k) {
    var s = segment(t).s;
    return F.map(function (_, i) {
      var sum = 0;
      for (var j = 0; j < k; j++) sum += s[j][i];
      return Math.log10(sum / k);
    });
  }

  /* The temporal-relative spectrum of window t, from the log spectrum of a window. */
  function relative(log, t) {
    var w = [t - 1, t, t + 1, 0, 1, 2].map(function (index) { return log(index); });
    return F.map(function (_, i) {
      return (w[0][i] + w[1][i] + w[2][i] - w[3][i] - w[4][i] - w[5][i]) / 3;
    });
  }

  function px(f) {
    return X0 + ((f - 1) / 39) * (X1 - X0);
  }

  function at(x, y) {
    return x.toFixed(1) + " " + y.toFixed(1);
  }

  /* The samples of a 3-second sequence as a path around the height y. */
  function trace(samples, y, scale) {
    return samples.map(function (v, n) {
      return (n ? "L" : "M") + at(T0 + (n / (N - 1)) * (T1 - T0), y - scale * v);
    }).join("");
  }

  /* The end p of the segment p-q, moved onto the frame of the plot if it lies outside. */
  function inside(p, q) {
    var y = Math.min(BOTTOM, Math.max(TOP, p[1]));
    return y === p[1] ? p : [p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]), y];
  }

  /* A curve over the frequencies as a path, cut where it leaves the plot. */
  function curve(values, py) {
    var d = "", open = false;
    var points = values.map(function (v, i) { return [px(F[i]), py(v)]; });
    for (var i = 1; i < points.length; i++) {
      var a = points[i - 1], b = points[i];
      if (Math.max(a[1], b[1]) < TOP || Math.min(a[1], b[1]) > BOTTOM) { open = false; continue; }
      var from = inside(a, b), to = inside(b, a);
      d += (open ? "" : "M" + at(from[0], from[1])) + "L" + at(to[0], to[1]);
      open = to === b;
    }
    return d;
  }

  Widget.register("tvcg-multitaper", {
    size: [520, 322],
    label:
      "The multitaper spectrum of one window of a synthetic session and its change since the first three windows",
    state: { t: 14, k: TAPERS, view: "absolute", session: 0 },
    acts: { session: function () { return { session: 1 + Math.floor(1e5 * Math.random()) }; } },
    choices: [
      {
        key: "k", label: "Slepian sequences", main: true, tip: "How many tapers the estimate averages over. Each gives one periodogram of the same 3 seconds.",
        options: [
          { label: "1", value: 1, tip: "One periodogram: noisy" },
          { label: "3", value: 3, tip: "The mean of three" },
          { label: String(TAPERS), value: TAPERS, tip: "The mean of all seven: the smoothest" },
        ],
      },
      {
        key: "view", label: "spectrum", tip: "The power at each frequency, or its change over the session.",
        options: [
          { label: "of the window", value: "absolute", tip: "\\(S_t(f)\\), the power of these 3 seconds" },
          { label: "relative to the first windows", value: "relative", tip: "\\(\\bar{\\rho}_t(f)\\), the mean log power of three windows less that of the first three" },
        ],
      },
    ],
    sliders: [
      {
        key: "t", label: "window t", tip: "Which 3 seconds of the session", min: 1, max: WINDOWS - 2, step: 1,
        show: function (v) { return "t = " + v; },
        ends: ["start of the session", "end"],
      },
    ],

    // the session window by window: first the spectrum, then the relative spectrum
    frames: function () {
      var out = [];
      ["absolute", "relative"].forEach(function (view) {
        for (var t = 1; t <= WINDOWS - 2; t++) out.push({ t: t, k: TAPERS, view: view });
        out.push(out[out.length - 1], out[out.length - 1]);
      });
      return out;
    },

    draw: function (pen, state) {
      if (state.session !== session) {
        session = state.session;
        cache = {};
      }
      var t = state.t, k = state.k, rel = state.view === "relative";
      var low = rel ? -2 : -1.5, high = rel ? 1.5 : 2.4;
      function py(v) { return BOTTOM - ((v - low) / (high - low)) * (BOTTOM - TOP); }
      function known(w) { return F.map(function (f) { return Math.log10(truth(w, f)); }); }
      function estimated(w) { return estimate(w, k); }

      // the session: one cell per window, the windows of the estimate filled
      for (var w = 0; w < WINDOWS; w++) {
        var used = rel ? Math.abs(w - t) <= 1 : w === t;
        pen.tip(pen.rect(STRIP + 10 * w, 20, 8.5, 9, used ? "w-fill-vsj" : "w-fill-aux w-soft"), "Window " + w + ", 3 seconds");
      }
      pen.text(12, 28, "session", "w-note");
      pen.die(12, 34, "session", "Draw another session");
      pen.text(STRIP + 10 * t + 4.25, 15, "t = " + t, "w-text", "middle");
      if (rel) {
        pen.path("M " + STRIP + " 32 v 4 h 28.5 v -4", "w-bracket");
        pen.text(STRIP + 34, 43, "first three windows", "w-note");
      }

      // the samples of window t and the Slepian sequences, those of the estimate in colour
      pen.text(12, 75, "x_t", "w-math");
      pen.path(trace(segment(t).x, 71, 0.18), "w-ball");
      pen.text(12, 103, "Slepian sequences", "w-note");
      DPSS.forEach(function (g, j) {
        var y = 121 + 22 * j;
        pen.line(T0, y, T1, y, "w-grid");
        pen.text(12, y + 4, "g_" + j, "w-math");
        pen.path(trace(g, y, 75), j < k ? "w-ker" : "w-ball w-faint");
      });
      pen.line(T0, BOTTOM, T1, BOTTOM, "w-axis");
      pen.text(T0, BOTTOM + 16, "0", "w-note", "middle");
      pen.text(T1, BOTTOM + 16, "3 s", "w-note", "middle");

      pen.line(386, 17, 404, 17, "w-prior");
      pen.text(409, 21, rel ? "true change" : "true spectrum");
      pen.line(386, 35, 404, 35, "w-vsj");
      pen.text(409, 39, "estimate, K = " + k);

      // the axes: frequency, and a decade of power or one unit of log10 power per line
      for (var v = -1; v < high; v++) {
        var minus = v < 0 ? "\u2212" : "", digit = Math.abs(v);
        pen.line(X0, py(v), X1, py(v), rel && v === 0 ? "w-axis" : "w-grid");
        pen.text(X0 - 6, py(v) + 4, rel ? minus + digit : "10^" + (minus && minus + "^") + digit, "w-note", "end");
      }
      pen.line(X0, TOP, X0, BOTTOM, "w-axis");
      pen.line(X0, BOTTOM, X1, BOTTOM, "w-axis");
      [1, 10, 20, 30, 40].forEach(function (f) {
        pen.line(px(f), BOTTOM, px(f), BOTTOM + 4, "w-axis");
        pen.text(px(f), BOTTOM + 16, f, "w-note", "middle");
      });
      pen.text((X0 + X1) / 2, BOTTOM + 30, "frequency (Hz)", "w-text", "middle");

      // the name of the vertical axis, over it
      pen.text(X0, 62, rel ? "\\(\\bar{\\rho}_t(f)\\)" : "\\(S_t(f)\\)", "w-math", "middle");

      pen.path(curve(rel ? relative(estimated, t) : estimated(t), py), "w-vsj");
      pen.path(curve(rel ? relative(known, t) : known(t), py), "w-prior");
      var note = "Synthetic session of " + WINDOWS + " windows: a 1/f background and a shrinking 10 Hz peak.";
      pen.text(12, 316, note, "w-note");
    },
  });
})();
