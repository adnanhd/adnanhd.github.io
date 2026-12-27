/* How AP Loss and RS Loss are computed on synthetic scores, one step of the
   algorithm at a time, and what sorting and bucketing save. Each row is one
   positive and each column one negative; a filled cell is a negative that
   scores above the positive (a hard step, delta = 0). A positive's ranking
   error is its filled cells over its rank. AP Loss needs no order for that.
   The bucketed loss sorts all scores once; the negatives between two
   consecutive positives then have the same column, and one prototype, counted
   with their number, stands for them. RS Loss adds a sorting error: the mean
   of 1 - IoU over the positives that score at least as high, less the same
   mean over those of them with at least the positive's own IoU. */
(function () {
  "use strict";

  var NMAX = 60, PMAX = 5, SEED = 3739;
  // the bars and the rows under them, up to the right edge; the names and numbers of the rows at the left
  var LEFT = 6, X0 = 128, W = 386, BAR = 44, BASE = 70, TOP = 92, ROWS = 140;
  var STEPS = [
    ["the scores", "A detector gives every candidate box a score. The boxes on an object are the positives (black, with a letter), those on the background the negatives (grey). They come in the order of the image, not of their scores."],
    ["one positive", "AP Loss takes one positive and compares its score with the score of every negative. A cell is filled when the negative scores higher. The rank also counts the positives that score at least as high, and the ranking error is the number of filled cells over the rank."],
    ["every positive", "It repeats this for every positive: one comparison per pair of a positive and a negative. AP Loss is the mean of the ranking errors. Only comparisons are needed for this, the boxes are never put in order."],
    ["the sort", "The bucketed loss first sorts all boxes by their score, once. No comparison changes, each column only moves with its box. But now the negatives between two consecutive positives stand together, and their columns are equal in every row."],
    ["the buckets", "Each run of negatives between two positives is one bucket. Its prototype, the mean of its scores, counts with the size of the bucket, so every positive meets a few prototypes in place of all negatives. The ranking errors and the loss stay the same."],
    ["RS Loss", "RS Loss adds a sorting error: a positive whose box fits its object better (a higher IoU) should score higher. For each positive it averages 1 \u2212 IoU over the positives scored at least as high, and subtracts the same average over those whose IoU is at least its own. A red cell is a worse box above a better one. No negative takes part, so the buckets change nothing here."],
  ];

  /* A seeded source of uniform numbers in [0, 1): mulberry32. */
  function source(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* PMAX positives with a score and an IoU and NMAX negatives with a score,
     each with its place in the image; a state uses the first of each. */
  var drawn = {};
  function boxes(seed) {
    if (drawn[seed]) return drawn[seed];
    var uniform = source(seed), positive = [], negative = [], i;
    for (i = 0; i < PMAX; i++) positive.push({ positive: true, score: 0.15 + 0.82 * uniform(), iou: 0.5 + 0.45 * uniform(), place: uniform() });
    for (i = 0; i < NMAX; i++) negative.push({ score: 0.04 + 0.92 * uniform(), place: uniform() });
    return (drawn[seed] = { positive: positive, negative: negative });
  }

  /* The boxes of a state, each with its place in the image (from) and in the
     sorted list (to), and the bucket it is in: bucket k holds the negatives
     between positive k and positive k + 1 of the sorted list. */
  function listed(state) {
    var all = boxes(state.seed), list = all.positive.slice(0, state.p).concat(all.negative.slice(0, state.n)).map(function (b) { return Object.assign({}, b); }), bucket = 0, letter = 0;
    list.sort(function (a, b) { return a.place - b.place; });
    list.forEach(function (b, i) {
      b.from = i;
      if (b.positive) b.name = "ABCDE"[b.row = letter++];
    });
    list.sort(function (a, b) { return b.score - a.score; });
    list.forEach(function (b, i) {
      b.to = i;
      b.bucket = bucket;
      if (b.positive) b.index = bucket++;
    });
    return list;
  }

  Widget.register("eccv-buckets", {
    size: [520, 322],
    label: "The comparisons AP Loss and RS Loss make between the positives and the negatives of a detector's scores, step by step: unsorted, sorted, and with one prototype per bucket of negatives",
    state: { n: 24, p: 4, seed: SEED, step: 4, order: 1 },
    steps: STEPS.map(function (step, i) { return { label: step[0], note: step[1], state: { step: i, order: i > 2 ? 1 : 0 } }; }),
    acts: { scores: function () { return { seed: 1 + Math.floor(1e6 * Math.random()) }; } },
    sliders: [
      { key: "n", label: "negatives", tip: "Boxes on the background. In a real detector they are up to 99.9% of all boxes.", min: 4, max: NMAX, step: 1, show: String },
      { key: "p", label: "positives", tip: "Boxes on an object.", min: 1, max: PMAX, step: 1, show: String },
    ],

    // each step for a while, and between the third and the fourth the boxes on their way into order
    frames: function () {
      var out = [];
      STEPS.forEach(function (_, step) {
        if (step === 3) for (var k = 1; k < 10; k++) out.push({ step: 2, order: (1 - Math.cos((Math.PI * k) / 10)) / 2 });
        for (var i = 0; i < 9; i++) out.push({ step: step, order: step > 2 ? 1 : 0 });
      });
      return out;
    },

    draw: function (pen, state) {
      var list = listed(state), n = state.n, p = state.p, step = state.step, order = state.order;
      var grouped = step >= 3, bucketed = step >= 4, sorting = step === 5, focus = Math.min(1, p - 1);
      var slot = W / list.length, height = Math.min(35, ROWS / p), wide = Math.max(slot - 1.5, 1);
      var positives = list.filter(function (b) { return b.positive; }), groups = [], loss = 0, extra = 0, k;
      function x(b) { return X0 + (b.from + (b.to - b.from) * order + 0.5) * slot; }
      function row(b) { return b.row + (b.index - b.row) * order; }
      function two(v) { return v.toFixed(2); }
      // a negative's bar or cell: grey, or its bucket's colour once the boxes are in order
      function mark(shape, k) {
        shape.setAttribute("class", grouped ? "w-c" + k : "w-fill-aux");
        if (!grouped) shape.style.fillOpacity = 0.5;
        return shape;
      }
      for (k = 0; k <= p; k++) groups.push(list.filter(function (b) { return !b.positive && b.bucket === k; }));
      var kept = groups.filter(function (g) { return g.length; });

      // the scores as bars: every box, or the positives and one prototype per bucket
      var name = pen.text(LEFT, 14, step < 3 && order === 0 ? "scores of the boxes, in the order of the image" : order < 1 ? "sorting" : "scores of the boxes, sorted", "w-text");
      pen.die(LEFT + name.getComputedTextLength() + 9, 1, "scores", "Draw other scores");
      pen.circle(376, 10, 3.6, "w-dot");
      pen.text(384, 14, "positive", "w-note");
      pen.circle(436, 10, 3.4, "w-fill-aux").style.fillOpacity = 0.5;
      pen.text(444, 14, "negative", "w-note");
      pen.text(X0 - 8, BASE - BAR + 4, "1", "w-note", "end");
      pen.text(X0 - 8, BASE + 3, "score 0", "w-note", "end");
      pen.line(X0, BASE, X0 + W, BASE, "w-axis");
      groups.forEach(function (group, k) {
        if (!group.length) return;
        if (bucketed) {
          var left = x(group[0]) - slot / 2 + 0.75, span = group.length * slot - 1.5, mean = group.reduce(function (sum, b) { return sum + b.score / group.length; }, 0);
          pen.tip(mark(pen.rect(left, BASE - BAR * mean, span, BAR * mean), k), "The prototype of " + group.length + " negative" + (group.length > 1 ? "s" : "") + ": their mean score " + two(mean));
          if (sorting) return;
          if (span >= 9) pen.text(left + span / 2, BASE - BAR * mean - 3, String(group.length), "w-number", "middle");
        } else {
          group.forEach(function (b) { pen.tip(mark(pen.rect(x(b) - wide / 2, BASE - BAR * b.score, wide, BAR * b.score), k), "A negative with score " + two(b.score)); });
        }
      });
      positives.forEach(function (b) {
        pen.tip(pen.rect(x(b) - wide / 2, BASE - BAR * b.score, wide, BAR * b.score, "w-dot"), "Positive " + b.name + ": score " + two(b.score) + ", IoU " + two(b.iou));
        pen.text(x(b), BASE + 12, b.name, "w-note w-dark", "middle");
      });
      if (step === 1) {
        // the score that the others are compared with
        var level = BASE - BAR * positives.find(function (b) { return b.row === focus; }).score;
        pen.line(X0, level, X0 + W, level, "w-cut");
      }

      // one row per positive: its comparisons
      positives.forEach(function (b) {
        var top = TOP + row(b) * height, mid = top + height / 2, shown = step >= 2 || (step === 1 && b.row === focus), above = [], count = 0;
        groups.forEach(function (group, k) {
          if (!group.length || k > b.index) return;
          above.push(group.length);
          count += group.length;
        });
        var rank = count + b.index + 1;
        loss += count / rank / p;
        if (sorting) {
          // the positives that score at least as high, with 1 - IoU of each
          var higher = positives.filter(function (o) { return o.index <= b.index; }), fit = higher.filter(function (o) { return o.iou >= b.iou; });
          var now = higher.reduce(function (sum, o) { return sum + (1 - o.iou) / higher.length; }, 0), goal = fit.reduce(function (sum, o) { return sum + (1 - o.iou) / fit.length; }, 0), cell = W / p;
          extra += (now - goal) / p;
          pen.text(LEFT, mid - 2, b.name + ", IoU " + two(b.iou), "w-text");
          positives.forEach(function (o) {
            var box = pen.rect(X0 + o.index * cell + 1, top + 2, cell - 2, height - 4, "w-frame");
            if (o.index > b.index) return;
            var worse = o.iou < b.iou;
            box.setAttribute("class", worse ? "w-fill-vsj" : "w-fill-aux");
            box.style.fillOpacity = worse ? 0.35 : 0.3;
            pen.tip(box, o === b ? "Positive " + b.name + " itself" : "Positive " + o.name + " scores higher than " + b.name + (worse ? ", though its box fits worse: an error in the order" : ", and its box fits at least as well"));
            pen.text(X0 + (o.index + 0.5) * cell, mid + 4, two(1 - o.iou), "w-number", "middle");
          });
          pen.text(LEFT, mid + 12, two(now) + " \u2212 " + two(goal) + " = " + two(Math.abs(now - goal)), "w-number");
          return;
        }
        pen.text(LEFT, mid + (shown ? -2 : 4), "positive " + b.name, "w-text");
        groups.forEach(function (group, k) {
          if (!group.length) return;
          (bucketed ? [group] : group.map(function (g) { return [g]; })).forEach(function (cells) {
            var box = pen.rect(x(cells[0]) - slot / 2 + 0.5, top + 2, Math.max(cells.length * slot - 1, 1), height - 4, "w-frame");
            if (!shown) return;
            if (k <= b.index) mark(box, k);
            pen.tip(box, (bucketed ? "The prototype of " + cells.length + " negatives" : "A negative with score " + two(cells[0].score)) + (k <= b.index ? " scores above positive " : " scores below positive ") + b.name + " (" + two(b.score) + ")");
          });
        });
        pen.circle(x(b), mid, 2.6, "w-dot");
        if (shown && (order === 0 || order === 1)) {
          pen.text(LEFT, mid + 12, bucketed && above.length > 1 ? above.join("+") + " / " + rank : count + " / " + rank + " = " + two(count / rank), "w-number");
        }
      });
      // what is counted, and the loss
      var base = TOP + p * height + 20, pairs = "positives \u00d7 negatives = " + p + " \u00d7 " + n + " = " + p * n;
      if (step >= 1) {
        if (sorting) {
          var red = pen.rect(LEFT, base - 9, 10, 10, "w-fill-vsj");
          red.style.fillOpacity = 0.35;
        } else mark(pen.rect(LEFT, base - 9, 10, 10), 0);
        pen.text(LEFT + 16, base + 18, sorting ? "sorting error = the mean of the row now \u2212 the mean if the order were right" : "ranking error of a row = filled cells / rank of its positive", "w-note");
        pen.text(LEFT + 16, base, sorting ? "cells: 1 \u2212 IoU; red: a worse box scores above the row's positive" : "filled: the " + (bucketed ? "bucket" : "negative") + " scores above the row's positive", "w-note");
      }
      if (!step) pen.text(LEFT, base, "each row is a positive, each cell a negative that it will be compared with", "w-note");
      pen.text(LEFT, base + (step ? 41 : 22), step === 0 ? p + " positives among " + n + " negatives"
        : step === 1 ? "comparisons: one positive \u00d7 negatives = " + n
        : step === 2 ? "comparisons: " + pairs
        : step === 3 ? "one sort of " + (p + n) + " boxes; still " + pairs + " comparisons"
        : step === 4 ? "one sort, then positives \u00d7 buckets = " + p + " \u00d7 " + kept.length + " = " + p * kept.length + " comparisons"
        : "ranking errors as before, mean " + loss.toFixed(3) + "; sorting errors, mean " + Math.abs(extra).toFixed(3), "w-text");
      if (step >= 2) pen.text(LEFT, base + 61, sorting ? "RS Loss = " + loss.toFixed(3) + " + " + Math.abs(extra).toFixed(3) + " = " + (loss + extra).toFixed(3) : "AP Loss = mean of the ranking errors = " + loss.toFixed(3), "w-text");
    },
  });
})();
