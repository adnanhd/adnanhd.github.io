/* Interactive figures of the project pages. A widget is an SVG drawing with
   controls under it. assets/js/widgets/<name>.js registers one with
   Widget.register(name, spec):
     spec.size     [width, height] of the drawing, in SVG units
     spec.label    what the drawing shows, for a screen reader
     spec.state    the values the drawing starts from
     spec.draw     (pen, state): draws one state with the pen below
     spec.steps    [{label, note, state}]: the steps of a process the drawing
                   walks through, in order. The one control is a Next button;
                   a step sets the values in `state` and shows its note.
     spec.choices  [{key, label, tip, main, options: [{label, tip, value, when(state)}]}],
                   one button row each; when() says whether an option can be
                   chosen, tip what it is, on hover. A row with `die`, a
                   (state) => values, has a die that draws one of its options.
                   An option with `values`
                   sets several values at once. Where one row is `main`, the
                   rest sits under Settings, or under the label of `more`;
                   where none is, all are in sight.
     spec.more     {label, tip, panel} of the fold that holds the rows beside the
                   main ones; panel as in folds, under those rows
     spec.sliders  [{key, label, tip, main, min, max, step, value(x), position(v), show(v),
                    ends: [left, right], when(state)}]: ends name the slider's
                   two ends, when() says whether the slider applies. While it
                   moves, pen.quick asks draw() for a fast drawing
     spec.numbers  (parent, set, get) => update(state): what the widget computes,
                   in sight right under the drawing
     spec.panel    the same, under the rows
     spec.folds    [{label, panel: (parent, set, get) => update(state)}]:
                   controls of the widget's own, folded under their label and
                   built when they are first opened
     spec.acts     {name: (state) => values}: what a click on the die or the
                   button drawn with pen.die(x, y, name) or
                   pen.button(x, y, kind, name) sets
     spec.parts    [{label, at: [x, y, w, h]}], or a function of the state:
                   the panels of the drawing. A click on one enlarges it
                   alone, without controls and with pen.part set; the button
                   in the corner enlarges the whole with its controls
     spec.drag     (name, x, y, state) => values: the handle `name`, drawn
                   with pen.handle or marked data-drag, is dragged to (x, y).
                   What is marked data-pan is dragged from any place on it,
                   and data-wheel with the wheel button.
                   A fifth argument has the place `at` and the `state` that the
                   drag began with
     spec.settle   (state) => values that repair a state the controls allow
                   but the drawing does not
     spec.frames   () => [state, ...], the states of the widget's animation
     spec.shares   [key, ...]: values the widgets of a page hold in common;
                   one widget's change of such a value reaches the others
   A control is an input or a setting of the method the drawing explains.
   What a reader sets stays over a reload, in the browser's own storage; the
   reset beside the figure goes back to the start.
   The page holds <div class="widget" data-widget="name"> around a static
   image of the drawing, which stays where no script runs. */
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var specs = {};
  var clips = 0;
  var shared = {};  // the common values of spec.shares, by key
  var redraws = [];  // draws each mounted widget again, for MathJax or a theme
  var written = [];  // the texts of controls that hold a formula
  var tips = new WeakMap();  // what an element says on hover
  var live = [];    // what each mounted widget does on hearing a change

  function node(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function html(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  /* The drawing helpers a spec's draw() gets. Classes carry the colours, so
     a drawing follows the page's theme. */
  function Pen(svg, layer) {
    this.svg = svg;
    this.layer = layer;
  }

  Pen.prototype.line = function (x1, y1, x2, y2, cls) {
    return node("line", { x1: x1, y1: y1, x2: x2, y2: y2, class: cls }, this.svg);
  };

  Pen.prototype.arrow = function (x1, y1, x2, y2, cls) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    if (len < 1e-6) return [];
    var ux = dx / len, uy = dy / len, head = Math.min(9, len * 0.6), half = head * 0.42;
    var bx = x2 - ux * head, by = y2 - uy * head;
    return [this.line(x1, y1, bx + ux * 1.5, by + uy * 1.5, cls), node("polygon", {
      points: [x2, y2, bx - uy * half, by + ux * half, bx + uy * half, by - ux * half].join(" "),
      class: cls + " w-head",
    }, this.svg)];
  };

  Pen.prototype.circle = function (x, y, r, cls) {
    return node("circle", { cx: x, cy: y, r: r, class: cls }, this.svg);
  };

  Pen.prototype.ellipse = function (x, y, rx, ry, cls, degrees) {
    var e = node("ellipse", { cx: x, cy: y, rx: rx, ry: ry, class: cls }, this.svg);
    if (degrees) e.setAttribute("transform", "rotate(" + degrees + " " + x + " " + y + ")");
    return e;
  };

  Pen.prototype.rect = function (x, y, w, h, cls) {
    return node("rect", { x: x, y: y, width: w, height: h, class: cls }, this.svg);
  };

  Pen.prototype.path = function (d, cls) {
    return node("path", { d: d, class: cls }, this.svg);
  };

  /* A filled shape through the points [[x, y], ...]. */
  Pen.prototype.polygon = function (points, cls) {
    return node("polygon", { points: points.map(function (p) { return p.join(","); }).join(" "), class: cls }, this.svg);
  };

  /* A pen that draws only inside the rectangle. */
  Pen.prototype.window = function (x, y, w, h) {
    var id = "widget-clip-" + ++clips;
    node("rect", { x: x, y: y, width: w, height: h }, node("clipPath", { id: id }, this.svg));
    var out = new Pen(node("g", { "clip-path": "url(#" + id + ")" }, this.svg), this.layer);
    out.bounds = [x, y, w, h];
    return out;
  };

  /* The same for a polygon. */
  Pen.prototype.cutout = function (points) {
    var id = "widget-clip-" + ++clips;
    node("polygon", { points: points.map(function (p) { return p.join(","); }).join(" ") }, node("clipPath", { id: id }, this.svg));
    return new Pen(node("g", { "clip-path": "url(#" + id + ")" }, this.svg), this.layer);
  };

  /* A spot the reader drags; spec.drag gets its name. */
  Pen.prototype.handle = function (x, y, name) {
    return node("circle", { cx: x, cy: y, r: 15, class: "w-drag", "data-drag": name }, this.svg);
  };

  var TEX = {
    "\u0394": "\\Delta ", "\u03a6": "\\Phi ", "\u03b8": "\\theta ", "\u03c1": "\\rho ", "\u03c6": "\\phi ",
    "\u2212": "-", "*": "\\star ", "\u22a4": "\\top ", "\u2264": "\\le ", "\u2265": "\\ge ",
  };
  var typeset = {};  // formulas already typeset, by their TeX

  /* "x_t" or "s^*" in TeX: marks of one kind in a row share one script. */
  function tex(said) {
    return said.replace(/(?:_[^_^])+|(?:\^[^_^])+/g, function (run) {
      return run[0] + "{" + run.split(run[0]).join("") + "}";
    }).replace(/[^\x00-\x7f]|\*/g, function (c) { return TEX[c] || c; });
  }

  /* One formula as MathJax's HTML. */
  function formula(source) {
    if (!typeset[source]) {
      typeset[source] = MathJax.tex2chtml(source, { display: false });
      var sheet = MathJax.chtmlStylesheet();
      if (!sheet.isConnected) document.head.appendChild(sheet);
    }
    return typeset[source].cloneNode(true);
  }

  /* Adds a text to an element, its \\(...\\) as formulas. */
  function say(e, said) {
    String(said).split(/(\\\(.*?\\\))/).forEach(function (part) {
      var math = /^\\\(/.test(part);
      if (math && window.MathJax && MathJax.tex2chtml) e.appendChild(formula(part.slice(2, -2)));
      else if (part) e.appendChild(document.createTextNode(math ? part.slice(2, -2) : part));
    });
    return e;
  }

  /* A control with a text, and what it says on hover. */
  function write(tag, cls, parent, said, hint) {
    var e = say(html(tag, cls, parent), said);
    if (/\\\(/.test(said)) written.push([e, said]);
    return hint ? tell(e, hint) : e;
  }

  /* Gives an element its text on hover: the text, or a function of the place
     pointed at, in the units of the drawing. */
  function tell(e, hint) {
    tips.set(e, hint);
    e.setAttribute("data-tip", "");
    return e;
  }
  Pen.prototype.tip = function (e, hint) { return tell(e, hint); };

  /* A die: a click draws anew what it stands beside. */
  Pen.prototype.die = function (x, y, name, hint) {
    if (this.still) return;
    var g = node("g", { class: "w-die", "data-act": name, role: "button", tabindex: 0, "aria-label": hint, transform: "translate(" + x + " " + y + ")" }, this.svg);
    pips(g);
    return tell(g, hint);
  };
  /* A small button beside a panel: "in" and "out" change its scale, "full"
     enlarges it, and any other kind is the text on it. Its name is one of
     spec.acts, or "panel:n" for spec.parts[n]; `on` marks the choice that holds. */
  Pen.prototype.button = function (x, y, kind, name, hint, on) {
    if (this.still) return;
    var sign = { in: "M5 8.5h7M8.5 5v7", out: "M5 8.5h7", full: "M5 7.5v-2.5h2.5M9.5 5h2.5v2.5M12 9.5v2.5h-2.5M7.5 12h-2.5v-2.5" }[kind], g = node("g", { class: "w-die w-button", "data-act": name, role: "button", tabindex: 0, "aria-label": hint, transform: "translate(" + x + " " + y + ")" }, this.svg);
    node("rect", { width: sign ? 17 : 24, height: 17, rx: 4 }, g);
    if (sign) node("path", { d: sign }, g);
    else node("text", { x: 12, y: 12.3, "text-anchor": "middle" }, g).textContent = kind;
    if (on !== undefined) g.setAttribute("aria-pressed", on);
    return tell(g, hint);
  };
  function pips(g) {
    node("rect", { width: 17, height: 17, rx: 4 }, g);
    [[5, 5], [12, 5], [8.5, 8.5], [5, 12], [12, 12]].forEach(function (p) { node("circle", { cx: p[0], cy: p[1], r: 1.6 }, g); });
  }
  /* The same die as a control beside a label. */
  function die(parent, hint, act) {
    var b = html("button", "widget-die", parent);
    b.type = "button";
    b.setAttribute("aria-label", hint);
    pips(node("g", { class: "w-die" }, node("svg", { viewBox: "-1 -1 19 19", width: 19, height: 19 }, b)));
    b.addEventListener("click", act);
    return tell(b, hint);
  }

  /* A colour or number of the page's theme. */
  Pen.prototype.value = function (name) { return getComputedStyle(this.svg).getPropertyValue(name).trim(); };

  /* The text of the element under the pointer, beside it. */
  var bubble = null, under = null, spoken = "";
  function hush() {
    under = null;
    if (bubble) bubble.hidden = true;
  }
  function hint(ev) {
    var e = ev.target.closest && ev.target.closest("[data-tip]");
    if (!e || !e.isConnected || ev.buttons) return hush();
    var said = tips.get(e), box = e.getBoundingClientRect(), x = ev.clientX, y = ev.clientY;
    if (x === undefined) {
      x = box.left;
      y = box.bottom - 10;
    }
    if (typeof said === "function") {
      var svg = e.ownerSVGElement, all = svg.getBoundingClientRect(), view = svg.viewBox.baseVal;
      said = said(view.x + ((x - all.left) * view.width) / all.width, view.y + ((y - all.top) * view.height) / all.height);
    }
    if (!said) return hush();
    if (!bubble) {
      bubble = html("div", "widget-tip");
      bubble.setAttribute("role", "tooltip");
    }
    var home = e.closest("dialog") || document.body;
    if (bubble.parentNode !== home) home.appendChild(bubble);
    if (e !== under || said !== spoken) {
      bubble.replaceChildren();
      say(bubble, said);
      under = e;
      spoken = said;
    }
    bubble.hidden = false;
    var w = bubble.offsetWidth, h = bubble.offsetHeight;
    bubble.style.left = Math.max(8, Math.min(x + 14, innerWidth - w - 8)) + "px";
    bubble.style.top = (y + 18 + h > innerHeight ? Math.max(8, y - h - 12) : y + 18) + "px";
  }
  ["pointermove", "pointerdown", "focusin"].forEach(function (name) { document.addEventListener(name, hint); });
  ["scroll", "focusout", "pointerleave"].forEach(function (name) { document.addEventListener(name, hush, { passive: true }); });

  /* Text with formulas, in HTML over the drawing; sizes follow its width. */
  Pen.prototype.rich = function (x, y, said, cls, anchor, upright) {
    var view = this.layer.parentNode.firstChild.viewBox.baseVal, stage = this.layer;
    var size = /w-math/.test(cls) ? 14.5 : /w-long/.test(cls) ? 9.5 : /w-note/.test(cls) ? 12 : /w-title|w-number/.test(cls) ? 14 : 13;
    var span = html("span", "widget-tex " + (cls || ""), stage);
    span.style.left = (100 * (x - view.x)) / view.width + "%";
    span.style.top = (100 * (y - view.y)) / view.height + "%";
    span.style.fontSize = (100 * size) / view.width + "cqw";
    var mark = html("i", "", span);
    say(span, said);
    var px = parseFloat(getComputedStyle(span).fontSize) || size;
    var base = (mark.getBoundingClientRect().bottom - span.getBoundingClientRect().top) / px;
    if (upright) span.style.transformOrigin = "0 0";
    span.style.transform = (upright ? "rotate(-90deg) " : "") + "translate(" + { start: "0", middle: "-50%", end: "-100%" }[anchor || "start"] + "," + -base + "em)";
    span.getComputedTextLength = function () { return (span.offsetWidth * view.width) / (stage.offsetWidth || view.width); };
    return span;
  };

  /* Text. "_x" sets x as a subscript and "^x" as a superscript, as in
     "p_1" or "j_1^*", and \\(...\\) holds TeX; MathJax sets both, and where
     it has not loaded they are drawn plainly. anchor is start, middle or
     end; `upright` turns the text to read from below. */
  Pen.prototype.text = function (x, y, said, cls, anchor, upright) {
    said = String(said);
    var explicit = said.indexOf("\\(") >= 0, math = explicit || /w-math/.test(cls) || /[_^]./.test(said);
    if (math && window.MathJax && MathJax.tex2chtml) {
      // a formula lies over the drawing, where nothing cuts it off
      var b = this.bounds;
      if (b && (x < b[0] || x > b[0] + b[2] || y < b[1] + 8 || y > b[1] + b[3])) return null;
      return this.rich(x, y, explicit ? said : /w-math/.test(cls) ? "\\(" + tex(said) + "\\)"
        : said.replace(/[^ ]*[_^][^ ,;]+/g, function (word) { return "\\(" + tex(word) + "\\)"; }), cls, anchor, upright);
    }
    var t = node("text", { x: x, y: y, class: cls || "w-text", "text-anchor": anchor || "start" }, this.svg);
    if (upright) t.setAttribute("transform", "rotate(-90 " + x + " " + y + ")");
    // without MathJax a formula reads as plain text with its indices
    var parts = said.replace(/\\text\{([^{}]*)\}/g, "$1").replace(/\\[()]/g, "").split(/([_^](?:\{[^{}]*\}|.))/);
    var shift = 0;
    parts.forEach(function (part) {
      if (!part) return;
      var script = /^[_^]./.test(part);
      var want = script ? (part[0] === "_" ? 3 : -5) : 0;
      var span = node("tspan", { dy: want - shift }, t);
      if (script) span.setAttribute("class", "w-script");
      span.textContent = script ? part.slice(1).replace(/[{}]/g, "") : part;
      shift = want;
    });
    return t;
  };

  function draw(spec, svg, state, still, quick, part) {
    svg.replaceChildren();
    svg.nextSibling.replaceChildren();
    var pen = new Pen(svg, svg.nextSibling);
    pen.still = still;
    pen.quick = quick;
    pen.part = part;
    spec.draw(pen, state);
  }

  function canvas(spec, root) {
    var stage = html("div", "widget-stage", root);
    var svg = node("svg", {
      viewBox: "0 0 " + spec.size[0] + " " + spec.size[1],
      class: "widget-svg",
      role: "img",
      "aria-label": spec.label,
    }, stage);
    html("div", "widget-layer", stage);
    return svg;
  }

  /* What the reader has set in a widget, kept over a reload as long as the
     widget still starts from the same state. */
  function memory(name, start) {
    var key = "widget " + location.pathname.replace(/index\.html$/, "") + " " + name, from = JSON.stringify(start);
    return {
      read: function () {
        try {
          var kept = JSON.parse(localStorage.getItem(key));
          return kept && kept.from === from ? kept : null;
        } catch (e) { return null; }
      },
      write: function (kept) {
        kept.from = from;
        try { localStorage.setItem(key, JSON.stringify(kept)); } catch (e) { /* no storage: nothing is kept */ }
      },
      clear: function () { try { localStorage.removeItem(key); } catch (e) { /* as above */ } },
    };
  }

  var TITLES = 13;  // the middle of the titles' line, in a drawing's own units

  function mount(root) {
    var spec = specs[root.dataset.widget];
    if (!spec || root.dataset.live) return;
    root.dataset.live = "1";

    var steps = spec.steps || [];
    var start = Object.assign({}, spec.state, steps.length ? steps[0].state : {});
    var past = memory(root.dataset.widget, start), kept = past.read(), state = Object.assign({}, start, kept && kept.state);
    var keys = spec.shares || [], open = (kept && kept.open) || [];
    keys.forEach(function (key) {
      if (key in shared) state[key] = shared[key];
      else if (kept) shared[key] = state[key];
    });
    var svg = canvas(spec, root);
    var controls = html("div", "widget-controls", root);
    var reset = html("button", "widget-reset", root);
    reset.type = "button";
    reset.setAttribute("aria-label", "reset the figure");
    tell(reset, "Back to how the figure started");
    node("path", { d: "M3 8a5 5 0 1 0 1.6-3.7M3.2 2.2v2.9h2.9" }, node("svg", { viewBox: "0 0 16 16", width: 14, height: 14 }, reset));
    reset.addEventListener("click", function () {
      at = 0;
      set(start);
    });
    var updates = [];
    var at = (kept && kept.at) || 0;
    var part = null;  // the panel shown enlarged
    var due = 0;

    function refresh(quick) {
      clearTimeout(due);
      svg.setAttribute("viewBox", (part ? part.at : [0, 0].concat(spec.size)).join(" "));
      draw(spec, svg, state, false, quick === true, part);
      // the corner marks stand in the line of the drawing's titles
      if (!quick) root.style.setProperty("--row", svg.parentNode.offsetTop + (TITLES * svg.clientWidth) / (part ? part.at[2] : spec.size[0]) + "px");
      updates.forEach(function (update) { update(state); });
      if (under && !under.isConnected) hush();
      var same = !at && JSON.stringify(state) === JSON.stringify(Object.assign({}, state, start));
      reset.hidden = same;
      if (same && !open.length) past.clear();
      else past.write({ state: state, at: at, open: open });
    }

    // another widget's change is drawn once it rests, so a drag stays smooth
    function hear(told) {
      var mine = keys.filter(function (key) { return key in told; });
      if (!mine.length) return;
      mine.forEach(function (key) { state[key] = told[key]; });
      if (spec.settle) Object.assign(state, spec.settle(state));
      clearTimeout(due);
      due = setTimeout(refresh, 90);
    }

    function set(values, quick) {
      Object.assign(state, values);
      if (spec.settle) Object.assign(state, spec.settle(state));
      refresh(quick === true);
      var told = {};
      keys.forEach(function (key) { if (shared[key] !== state[key]) told[key] = shared[key] = state[key]; });
      if (Object.keys(told).length) live.forEach(function (other) { if (other !== hear) other(told); });
    }
    live.push(hear);

    function go(i) {
      at = i;
      set(steps[i].state);
    }

    if (steps.length) {
      var bar = html("div", "widget-steps", controls);
      var next = html("button", "widget-button widget-next", bar);
      var where = html("span", "widget-where", bar);
      var note = html("p", "widget-note", controls);
      next.type = "button";
      next.addEventListener("click", function () { go((at + 1) % steps.length); });
      updates.push(function () {
        next.textContent = at + 1 < steps.length ? "Next \u203a" : "Start again";
        where.textContent = "Step " + (at + 1) + " of " + steps.length + ": " + steps[at].label;
        note.textContent = steps[at].note || "";
      });
    }

    // a fold that was open before a reload opens again
    function keep(box, label) {
      box.open = open.indexOf(label) >= 0;
      box.addEventListener("toggle", function () {
        if (box.open === open.indexOf(label) >= 0) return;
        open = open.filter(function (l) { return l !== label; }).concat(box.open ? label : []);
        past.write({ state: state, at: at, open: open });
      });
    }

    // beside steps or a main row, every other control waits under Settings
    if (spec.numbers) updates.push(spec.numbers(html("div", "widget-own widget-numbers", controls), set, function () { return state; }));
    var choices = spec.choices || [], sliders = spec.sliders || [], rows = choices.concat(sliders);
    var main = rows.some(function (c) { return c.main; });
    var front = main && html("div", "widget-main", controls);
    var settings = controls, fold = null;
    if (rows.length && (steps.length || main || spec.more) && rows.some(function (c) { return !c.main; })) {
      fold = html("details", "widget-more", controls);
      write("summary", "", fold, spec.more ? spec.more.label : "Settings", spec.more && spec.more.tip);
      settings = html("div", "widget-more-body", fold);
      if (!spec.more || !spec.more.panel) keep(fold, "Settings");
    }
    settings = rows.length ? html("div", "widget-settings", settings) : settings;

    choices.forEach(function (choice) {
      var row = html("div", "widget-row", choice.main ? front : settings);
      if (choice.label) write("span", "widget-label", row, choice.label, choice.tip);
      if (choice.die) die(row, "Draw another " + choice.label, function () { set(choice.die(state)); });
      var buttons = html("div", "widget-options", row);
      choice.options.forEach(function (option) {
        var values = option.values || {};
        if (!option.values) values[choice.key] = option.value;
        var b = write("button", "widget-button", buttons, option.label, option.tip);
        b.type = "button";
        b.addEventListener("click", function () { set(typeof values === "function" ? values(state) : values); });
        updates.push(function (state) {
          b.classList.toggle("on", Object.keys(values).every(function (key) { return JSON.stringify(state[key]) === JSON.stringify(values[key]); }));
          b.disabled = !!option.when && !option.when(state);
        });
      });
    });

    sliders.forEach(function (s) {
      var row = html("label", "widget-row widget-slider", s.main ? front : settings);
      write("span", "widget-label", row, s.label, s.tip);
      var input = html("input", "", row);
      input.type = "range";
      input.min = s.min;
      input.max = s.max;
      input.step = s.step;
      var out = html("output", "widget-value", row);
      if (s.ends) {
        var ends = html("span", "widget-ends", row);
        html("span", "", ends, s.ends[0]);
        html("span", "", ends, s.ends[1]);
      }
      var toState = s.value || function (x) { return x; };
      var toSlider = s.position || function (v) { return v; };
      // the drawing follows the slider, one draw a frame and quick ones, and is drawn in full when it rests
      var frame = 0;
      function take(quick) {
        var values = {};
        clearTimeout(frame);
        frame = 0;
        values[s.key] = toState(parseFloat(input.value));
        set(values, quick);
      }
      input.addEventListener("input", function () { if (!frame) frame = setTimeout(function () { take(true); }, 16); });
      input.addEventListener("change", function () { take(false); });
      updates.push(function (state) {
        var v = state[s.key];
        row.hidden = !!s.when && !s.when(state);
        if (document.activeElement !== input) input.value = toSlider(v);
        out.textContent = s.show ? s.show(v) : v.toFixed(2);
      });
    });

    if (spec.panel) updates.push(spec.panel(html("div", "widget-own", controls), set, function () { return state; }));

    // a panel of the widget's own in a fold, built when that is first opened
    function folded(box, body, label, panel) {
      var update;
      function renew() {
        if (!box.open) return;
        update = update || panel(body, set, function () { return state; });
        update(state);
      }
      keep(box, label);
      box.addEventListener("toggle", renew);
      updates.push(renew);
    }
    if (spec.more && spec.more.panel) folded(fold, html("div", "widget-more-body widget-panel", fold), spec.more.label, spec.more.panel);
    (spec.folds || []).forEach(function (f) {
      var box = html("details", "widget-more", controls);
      write("summary", "", box, f.label, f.tip);
      folded(box, html("div", "widget-more-body widget-panel", box), f.label, f.panel);
    });

    // a place on the drawing, in its own units
    var stage = svg.parentNode, held = null, from = null, dragged = false, loose = false;
    function place(ev) {
      var box = svg.getBoundingClientRect(), view = svg.viewBox.baseVal;
      return [view.x + ((ev.clientX - box.left) * view.width) / box.width, view.y + ((ev.clientY - box.top) * view.height) / box.height];
    }
    function move(ev) {
      if (!held) return;
      var p = place(ev);
      // a press that hardly moves is a click
      if (!dragged && Math.hypot(ev.clientX - from.x, ev.clientY - from.y) < 4) return;
      dragged = true;
      var values = spec.drag(held, p[0], p[1], state, from);
      // a map follows the hand in quick drawings, and is drawn in full when it rests
      if (values) set(values, loose);
      ev.preventDefault();
    }
    if (spec.drag) {
      /* The left button drags the handle under it, or else the [data-pan] at
         that place, whatever lies over it. The wheel button, or Shift with the
         left one, drags the [data-wheel] there; a finger does so beside the
         handles. */
      svg.addEventListener("mousedown", function (ev) { if (ev.button === 1) ev.preventDefault(); });
      svg.addEventListener("pointerdown", function (ev) {
        var handle = ev.target.closest("[data-drag]"), turn = ev.button === 1 || ev.shiftKey || ev.pointerType === "touch", kind = turn ? "wheel" : "pan";
        dragged = loose = false;
        // a press on a button is the button's
        if (ev.button > 1 || ev.target.closest("[data-act]")) return;
        if (handle && ev.button !== 1 && !ev.shiftKey) held = handle.dataset.drag;
        else {
          var p = place(ev), under = Array.from(svg.querySelectorAll("[data-" + kind + "]")).find(function (e) {
            var b = e.getBBox();
            return p[0] >= b.x && p[0] <= b.x + b.width && p[1] >= b.y && p[1] <= b.y + b.height;
          });
          if (!under) return;
          held = under.dataset[kind];
          loose = kind === "pan";
        }
        from = { at: place(ev), x: ev.clientX, y: ev.clientY, state: Object.assign({}, state) };
        svg.setPointerCapture(ev.pointerId);
      });
      svg.addEventListener("pointermove", move);
      ["pointerup", "pointercancel"].forEach(function (name) {
        svg.addEventListener(name, function () {
          if (held && dragged && loose) set({});
          held = null;
        });
      });
    }

    function panels() { return typeof spec.parts === "function" ? spec.parts(state) : spec.parts || []; }
    function act(e) {
      var name = e.closest("[data-act]").dataset.act;
      if (name.indexOf("panel:") === 0) enlarge(panels()[+name.slice(6)]);
      else set(spec.acts[name](state));
    }
    stage.addEventListener("keydown", function (ev) {
      if ((ev.key !== "Enter" && ev.key !== " ") || !ev.target.closest("[data-act]")) return;
      ev.preventDefault();
      act(ev.target);
    });
    stage.addEventListener("click", function (ev) {
      var moved = dragged;
      dragged = false;
      if (ev.target.closest("[data-act]")) return act(ev.target);
      if (moved || part) return;
      var p = place(ev);
      enlarge(panels().find(function (q) { return p[0] >= q.at[0] && p[0] <= q.at[0] + q.at[2] && p[1] >= q.at[1] && p[1] <= q.at[1] + q.at[3]; }) || null);
    });
    var corner = html("button", "widget-expand", root);
    corner.type = "button";
    corner.setAttribute("aria-label", "Enlarge the figure");
    tell(corner, "Enlarge the figure. A click on one of its panels enlarges that panel.");
    corner.addEventListener("click", function () { enlarge(null); });

    /* On a paper page a widget opens as a still figure: its drawing and its
       panels of numbers, with the controls put away until the reader asks
       for them. */
    if (root.closest(".paper-page")) {
      root.classList.add("quiet");
      var explore = html("button", "widget-try", root, "Try it");
      explore.type = "button";
      tell(explore, "Show the controls of this figure and change what it shows.");
      explore.addEventListener("click", function () {
        var quiet = root.classList.toggle("quiet");
        explore.textContent = quiet ? "Try it" : "Done";
        refresh();
      });
    }

    /* Shows the widget with its controls, or the one panel `to` of it alone,
       in an overlay; on closing it goes back to its place on the page. */
    function enlarge(to) {
      part = to;
      root.classList.toggle("part", !!to);
      var size = to ? [to.at[2], to.at[3]] : spec.size, dialog = root.closest("dialog");
      if (!dialog) {
        var gap = html("div", "");
        gap.style.height = root.offsetHeight + "px";
        dialog = html("dialog", "widget-zoom", document.body);
        var close = html("button", "lightbox-close", dialog, "\u00d7");
        close.type = "button";
        close.setAttribute("aria-label", "Close");
        close.addEventListener("click", function () { dialog.close(); });
        dialog.addEventListener("click", function (ev) { if (ev.target === dialog) dialog.close(); });
        dialog.addEventListener("close", function () {
          gap.replaceWith(root);
          dialog.remove();
          root.style.width = "";
          part = null;
          root.classList.remove("part");
          hush();
          refresh();
        });
        root.replaceWith(gap);
        dialog.appendChild(root);
        dialog.showModal();
      }
      root.style.width = "min(94vw, " + Math.round((72 * size[0]) / size[1]) + "vh)";
      refresh();
    }

    try {
      refresh();
    } catch (e) {
      // what was kept does not fit this widget any more
      if (!kept) throw e;
      past.clear();
      at = 0;
      Object.assign(state, start);
      refresh();
    }
    redraws.push(refresh);
  }

  window.Widget = {
    register: function (name, spec) { specs[name] = spec; },
    die: die,
    say: say,
    tip: tell,
    /* One state drawn without controls: what the animation and the static
       image of a widget are made of. */
    still: function (root, name, state) {
      var spec = specs[name];
      draw(spec, canvas(spec, root), Object.assign({}, spec.state, state), true);
    },
    names: function () { return Object.keys(specs); },
    frames: function (name) { return specs[name].frames ? specs[name].frames() : []; },
    size: function (name) { return specs[name].size; },
  };

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".widget[data-widget]").forEach(mount);
  });
  function redraw() { redraws.forEach(function (again) { again(); }); }
  new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  // paper is white whatever the theme on screen
  var theme = null;
  window.addEventListener("beforeprint", function () {
    theme = document.documentElement.getAttribute("data-theme");
    document.documentElement.setAttribute("data-theme", "light");
    redraw();
  });
  window.addEventListener("afterprint", function () {
    if (theme) document.documentElement.setAttribute("data-theme", theme);
  });
  window.addEventListener("load", function () {
    if (!window.MathJax || !MathJax.startup) return;
    MathJax.startup.promise.then(function () {
      written.forEach(function (w) {
        w[0].replaceChildren();
        say(w[0], w[1]);
      });
      redraw();
    });
  });
})();
