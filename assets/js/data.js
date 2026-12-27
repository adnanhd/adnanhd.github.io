// Theme management and page navigation
// Content is pre-rendered by build.py — this file only handles interactive behavior.

// Apply the visual state for a page (toggle sections, nav, scroll). Does NOT
// touch history -- callers decide whether to push/replace the URL.
function initTheme() {
  const themeToggle = document.getElementById("theme-toggle");
  const htmlElement = document.documentElement;

  themeToggle.addEventListener("click", () => {
    const currentTheme = htmlElement.getAttribute("data-theme");
    const newTheme = currentTheme === "dark" ? "light" : "dark";
    htmlElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("theme", newTheme);
  });

  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", (e) => {
      if (!localStorage.getItem("theme")) {
        htmlElement.setAttribute("data-theme", e.matches ? "dark" : "light");
      }
    });
}

// The Copy button of a paper page's BibTeX block.
function initBibtexCopy() {
  document.querySelectorAll(".bibtex-copy").forEach((button) => {
    button.addEventListener("click", () => {
      const record = button.closest(".bibtex-block").querySelector("code").textContent;
      navigator.clipboard.writeText(record).then(() => {
        button.classList.add("copied");
        setTimeout(() => { button.classList.remove("copied"); }, 1500);
      });
    });
  });
}

function initImageLightbox() {
  var overlay = document.createElement("div");
  overlay.className = "lightbox-overlay";
  overlay.innerHTML = '<button type="button" class="lightbox-close" aria-label="Close">&times;</button>' +
    '<figure class="lightbox-figure"><img class="lightbox-img" alt="" />' +
    '<figcaption class="lightbox-caption"></figcaption></figure>';
  document.body.appendChild(overlay);

  var lbImg = overlay.querySelector(".lightbox-img");
  var lbCap = overlay.querySelector(".lightbox-caption");
  var lbClose = overlay.querySelector(".lightbox-close");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var source = null, running = [], opened = 0;

  // A caption holds TeX between \( and \); MathJax is fetched on first need
  // and typesets the caption when it arrives.
  function setCaption(text) {
    var ready = window.MathJax && MathJax.typesetPromise;
    if (ready) MathJax.typesetClear([lbCap]);
    lbCap.textContent = text;
    if (text.indexOf("\\(") < 0) return;
    if (ready) {
      MathJax.typesetPromise([lbCap]);
    } else if (!document.querySelector('script[src*="mathjax"]')) {
      var tag = document.createElement("script");
      tag.async = true;
      tag.src = "https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-chtml.js";
      document.head.appendChild(tag);
    }
  }

  // The transform that lays the enlarged image over its thumbnail.
  function overThumb() {
    var a = source.getBoundingClientRect(), b = lbImg.getBoundingClientRect();
    if (!a.width || !b.width) return "scale(0.9)";
    return "translate(" + (a.left + a.width / 2 - b.left - b.width / 2) + "px, " +
      (a.top + a.height / 2 - b.top - b.height / 2) + "px) scale(" + (a.width / b.width) + ")";
  }

  // The image grows from its thumbnail while the backdrop, caption and close
  // button fade in; `back` plays the same in reverse.
  function play(back) {
    if (!lbImg.animate) return [];
    var timing = { duration: reduce.matches ? 0 : 280, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)",
                   direction: back ? "reverse" : "normal", fill: "forwards" };
    var fade = [{ opacity: 0 }, { opacity: 1 }];
    return [
      lbImg.animate([{ transform: overThumb() }, { transform: "none" }], timing),
      overlay.animate([{ backgroundColor: "rgba(0, 0, 0, 0)" }, { backgroundColor: "rgba(0, 0, 0, 0.9)" }], timing),
      lbCap.animate(fade, timing),
      lbClose.animate(fade, timing)
    ];
  }

  function stop() {
    running.forEach(function (a) { a.cancel(); });
    running = [];
  }

  function hide() {
    overlay.classList.remove("active", "table-mode");
    stop();
  }

  function open(img) {
    var ticket = ++opened;
    stop();
    overlay.classList.remove("table-mode");
    source = img;
    lbImg.src = img.dataset.full || img.currentSrc || img.src;
    lbImg.alt = img.alt;
    setCaption(img.dataset.caption || img.alt);
    function show() {
      if (ticket !== opened) return;
      overlay.classList.add("active");
      running = play(false);
    }
    if (lbImg.complete && lbImg.naturalWidth) show();
    else lbImg.addEventListener("load", show, { once: true });
  }

  function close() {
    opened++;
    if (!overlay.classList.contains("active")) return;
    if (overlay.classList.contains("table-mode")) { hide(); return; }
    stop();
    running = play(true);
    if (running.length) running[0].onfinish = hide;
    else hide();
  }

  // Publication figures (card layout, plain home list, project pages);
  // the caption is the paper's own figure caption, else its title.
  document.querySelectorAll(".publication-image img, .plain-pub-thumb img, .project-image").forEach(function (img) {
    img.style.cursor = "zoom-in";
    img.addEventListener("click", function () { open(img); });
    // a thumbnail is too small for a mark in its corner
    if (!img.matches(".project-image")) return;
    var frame = document.createElement("span");
    frame.className = "callout-frame";
    img.replaceWith(frame);
    frame.appendChild(img);
    frame.appendChild(corner("Enlarge the figure", function () { open(img); }));
  });

  // The mark in the corner of whatever enlarges, as on the interactive figures.
  function corner(label, enlarge) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "widget-expand";
    button.title = label;
    button.setAttribute("aria-label", label);
    button.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      enlarge();
    });
    return button;
  }

  // A captioned table opens in the same overlay as a copy of itself: real
  // text, so it can be selected and copied. A click inside it does not close.
  var lbTable = document.createElement("div");
  lbTable.className = "lightbox-table";
  lbImg.insertAdjacentElement("afterend", lbTable);
  lbTable.addEventListener("click", function (e) { e.stopPropagation(); });

  function openTable(box) {
    opened++;
    stop();
    var copy = box.querySelector("table").cloneNode(true);
    var cap = copy.querySelector("caption");
    if (window.MathJax && MathJax.typesetClear) MathJax.typesetClear([lbCap]);
    lbCap.textContent = "";
    if (cap) {
      while (cap.firstChild) lbCap.appendChild(cap.firstChild);
      cap.remove();
    }
    lbTable.replaceChildren(copy);
    overlay.classList.add("active", "table-mode");
  }

  // A drag that selects text in the table is not a click to open it.
  document.querySelectorAll(".blog-table[id]").forEach(function (box) {
    box.style.cursor = "zoom-in";
    box.addEventListener("click", function () {
      if (!String(window.getSelection())) openTable(box);
    });
    box.appendChild(corner("Enlarge the table", function () { openTable(box); }));
  });

  overlay.addEventListener("click", close);

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") close();
  });
}

// Hovering any element tied to a position (a publication card, a news
// line, a rail dot, the position bar itself) lights up every element
// of that position: card, dot and bar glow together.
function initTimelinePosHover() {
  // Dot <-> card pairing: hovering a rail dot highlights only its own
  // card (and vice versa via the CSS sibling rule), never the group.
  document.querySelectorAll(".rail-marker .rail-dot-hit").forEach(function (hit) {
    var marker = hit.parentElement;
    var card = marker.previousElementSibling;
    if (!card || !card.classList.contains("timeline-item")) card = null;
    hit.addEventListener("mouseenter", function () {
      marker.classList.add("pair-hot");
      if (card) card.classList.add("pair-hot");
    });
    hit.addEventListener("mouseleave", function () {
      marker.classList.remove("pair-hot");
      if (card) card.classList.remove("pair-hot");
    });
  });
  var nodes = document.querySelectorAll("[data-pos]:not(.rail-marker)");
  nodes.forEach(function (el) {
    var pid = el.getAttribute("data-pos");
    el.addEventListener("mouseenter", function () {
      document.querySelectorAll('[data-pos="' + pid + '"]').forEach(function (m) {
        m.classList.add("pos-hot");
      });
    });
    el.addEventListener("mouseleave", function () {
      document.querySelectorAll('[data-pos="' + pid + '"]').forEach(function (m) {
        m.classList.remove("pos-hot");
      });
    });
  });
}

// Smooth scrolling only with bio.yaml `animations` on (data-motion="on")
// and no reduced-motion preference.
function scrollBehavior() {
  const on = document.documentElement.getAttribute("data-motion") === "on";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return on && !reduce ? "smooth" : "auto";
}

function initLinkableHeaders() {
  document.querySelectorAll(".content-section h2").forEach(function (h2) {
    var section = h2.closest(".content-section");
    var container = section.id ? section : section.querySelector("[id]");
    if (!container) return;

    h2.style.cursor = "pointer";
    h2.title = "Copy link to section";
    h2.addEventListener("click", function () {
      history.replaceState(null, "", window.location.search + "#" + container.id);
      container.scrollIntoView({ behavior: scrollBehavior() });
    });
  });
}

function initTimelineAnchors() {
  // Year pills are deep-linkable: clicking one puts #<year> in the address
  // bar and goes to the top of that year, as opening the link does.
  document.querySelectorAll(".timeline-year-label").forEach(function (el) {
    el.style.cursor = "pointer";
    el.title = "Copy link to this point";
    el.addEventListener("click", function () {
      const start = document.getElementById(el.dataset.year);
      history.replaceState(null, "", window.location.search + "#" + start.id);
      start.scrollIntoView({ behavior: scrollBehavior() });
    });
  });
}

function initBlogFilter() {
  // One plain box filters the rows of every view: a post stays when each
  // word is in its title, summary or tags, or pagefind finds it in the text.
  // A #tag puts the tag in the box.
  const search = document.getElementById("blog-search");
  const items = [...document.querySelectorAll(".blog-item")];
  if (!search || !items.length) return;
  const count = document.getElementById("blog-count");
  document.querySelectorAll("ul.blog-list").forEach((ul) =>
    [...ul.children].forEach((li, k) => { li._order = k; }));
  const norm = (u) => new URL(u, window.location.href).pathname
    .replace(/index\.html$/, "").replace(/\/$/, "").split("/").slice(-2).join("/");
  let lib = null, tried = false;
  async function index() {
    if (lib || tried) return lib;
    tried = true;
    try {
      const root = document.documentElement.getAttribute("data-root") || "";
      lib = await import(new URL(root + "pagefind/pagefind.js", document.baseURI).href);
    } catch (e) { lib = null; }
    return lib;
  }
  async function apply() {
    const q = search.value.trim().toLowerCase();
    let found = new Set();
    if (q && !q.startsWith("#")) {
      const pf = await index();
      if (pf) {
        const res = await pf.search(q);
        (await Promise.all(res.results.map((r) => r.data()))).forEach((d) => found.add(norm(d.url)));
      }
    }
    const terms = q.split(/\s+/).filter(Boolean);
    items.forEach((i) => {
      const head = (i.getAttribute("data-head") || "") + " " +
        (i.getAttribute("data-tags") || "").split(" ").map((t) => "#" + t).join(" ");
      const hit = !q || terms.every((t) => head.indexOf(t) !== -1) ||
        found.has(norm(i.querySelector(".blog-link").getAttribute("href")));
      i.hidden = !hit;
      i._rank = !q ? 0 : terms.every((t) => head.indexOf(t) !== -1) ? 1 : 2;
    });
    // within each list, rows that match by title or tag come first, rows
    // found only in the text after them; with no query, date order again
    document.querySelectorAll("ul.blog-list").forEach((ul) => {
      [...ul.children].sort((a, b) => (a._rank - b._rank) || (a._order - b._order))
        .forEach((li) => ul.appendChild(li));
    });
    const shown = new Set([...document.querySelectorAll("#blog-posts .blog-item:not([hidden])")]
      .map((i) => i.querySelector(".blog-link").getAttribute("href"))).size;
    count.textContent = !q ? "" : shown ? shown + (shown === 1 ? " post" : " posts") : "No posts match";
    // a title whose rows are all hidden goes too
    document.querySelectorAll(".blog-group").forEach((h) => {
      let n = h.nextElementSibling, any = false;
      while (n && !n.matches(".blog-group")) {
        if (n.querySelector(".blog-item:not([hidden])")) any = true;
        n = n.nextElementSibling;
      }
      if (h.tagName === "H3") {
        n = h.nextElementSibling;
        while (n && !(n.matches(".blog-group") && n.tagName === "H3")) {
          if (n.querySelector && n.querySelector(".blog-item:not([hidden])")) any = true;
          n = n.nextElementSibling;
        }
      }
      h.hidden = !any;
    });
  }
  let timer = null;
  // The query lives in the address (?q=), so it survives a jump and a reload.
  function keep() {
    const u = new URL(window.location.href);
    if (search.value.trim()) u.searchParams.set("q", search.value.trim());
    else u.searchParams.delete("q");
    history.replaceState(null, "", u.pathname + u.search + u.hash);
  }
  search.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => { keep(); apply(); }, 120); });
  const q0 = new URLSearchParams(window.location.search).get("q");
  if (q0) { search.value = q0; apply(); }
  document.querySelectorAll(".blog-tag-inline").forEach((a) =>
    a.addEventListener("click", (ev) => {
      ev.preventDefault();
      search.value = "#" + a.getAttribute("data-tag");
      keep();
      apply();
    }));
}

function initLinkableBoxes() {
  // Generic click-anywhere-on-the-box handler. Used for:
  //   * news rows (data-href is "?tab=timeline#tl-...", in-page tab nav)
  //   * open-source work cards (data-href is "projects/.../index.html",
  //     full navigation; the card's own title <a> goes to GitHub).
  // Inner anchors are honoured first so the title link still takes the
  // user to its own destination instead of being intercepted.
  const boxes = document.querySelectorAll(
    ".news-row[data-href], .work-item[data-href]",
  );
  boxes.forEach((box) => {
    function go() {
      const href = box.getAttribute("data-href");
      if (href) window.location.href = href;
    }
    box.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      go();
    });
    box.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        go();
      }
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initImageLightbox();
  initBibtexCopy();
  initLinkableHeaders();
  initTimelinePosHover();
  initTimelineAnchors();
  initBlogFilter();
  initLinkableBoxes();
});

// Blog list views: List, Topics, Cards; the choice is kept in ?view=.
(function () {
  var nav = document.querySelector(".blog-views");
  if (!nav) return;
  var list = document.getElementById("blog-posts"), topics = document.getElementById("blog-topics"),
      years = document.getElementById("blog-years");
  function show(v) {
    list.hidden = v === "topics" || v === "years";
    topics.hidden = v !== "topics";
    years.hidden = v !== "years";
    nav.querySelectorAll("a").forEach(function (a) { a.classList.toggle("active", a.dataset.view === v); });
  }
  nav.addEventListener("click", function (ev) {
    var a = ev.target.closest("a[data-view]");
    if (!a) return;
    ev.preventDefault();
    const u = new URL(location.href);
    u.searchParams.set("view", a.dataset.view);
    history.replaceState(null, "", u.pathname + u.search + location.hash);
    show(a.dataset.view);
  });
  show(new URLSearchParams(location.search).get("view") || "list");
})();
