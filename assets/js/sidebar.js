// The sidebar of home.layout: sidebar (data/bio.yaml); no other layout loads this file.

function initCategoryToggles() {
  document.querySelectorAll(".links-category-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const expanded = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", !expanded);
    });
  });
}

// Refresh the GitHub sidebar metrics live on top of the baked values: total
// stars across all public repos + merged PRs. Cached in sessionStorage to stay
// under GitHub's 60 req/hr unauthenticated limit. Scholar (citations / h-index
// / i10) has no live API, so those badges keep their baked values from
// bio.yaml. Any fetch failure just leaves the baked number in place.
function initStats() {
  const links = document.querySelector(".links[data-github]");
  if (!links) return;
  const user = links.getAttribute("data-github");
  if (!user) return;

  function fmt(n) {
    n = Number(n);
    return n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : n.toLocaleString();
  }

  function setMetric(name, value) {
    const span = links.querySelector('.lm-value[data-stat="' + name + '"]');
    if (!span || value === null || value === undefined || isNaN(value)) return;
    span.textContent = fmt(value);
  }

  function cached(key, ttlMs, producer) {
    try {
      const raw = sessionStorage.getItem(key);
      if (raw) {
        const obj = JSON.parse(raw);
        if (obj && Date.now() - obj.t < ttlMs) return Promise.resolve(obj.v);
      }
    } catch (e) {}
    return producer().then((v) => {
      try {
        sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), v: v }));
      } catch (e) {}
      return v;
    });
  }

  function jget(url) {
    return fetch(url).then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }

  // Total stars across all public repos (paginate up to 300 repos).
  cached("stats:stars:" + user, 6 * 3600e3, () => {
    const pages = [1, 2, 3];
    return Promise.all(
      pages.map((p) =>
        jget(
          "https://api.github.com/users/" +
            user +
            "/repos?per_page=100&type=owner&page=" +
            p,
        ).catch(() => []),
      ),
    ).then((lists) =>
      lists.flat().reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0),
    );
  })
    .then((n) => setMetric("stars", n))
    .catch(() => {});

  // Merged pull requests authored by the user.
  cached("stats:prs:" + user, 6 * 3600e3, () =>
    jget(
      "https://api.github.com/search/issues?q=" +
        encodeURIComponent("type:pr author:" + user + " is:merged") +
        "&per_page=1",
    ).then((d) => d.total_count),
  )
    .then((n) => setMetric("prs", n))
    .catch(() => {});
}

// GitHub-style local clock: show the site owner's current time in their
// timezone (data-tz), refreshed every 30s. Hides itself if the timezone is
// invalid / unsupported.
function initLocalTime() {
  const els = document.querySelectorAll(".local-time[data-tz]");
  if (!els.length) return;

  function offset(tz, now) {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        timeZoneName: "shortOffset",
      }).formatToParts(now);
      const p = parts.find((x) => x.type === "timeZoneName");
      return p ? "(" + p.value.replace("GMT", "UTC") + ")" : "";
    } catch (e) {
      return "";
    }
  }

  function tick() {
    const now = new Date();
    els.forEach((el) => {
      const tz = el.getAttribute("data-tz");
      try {
        const t = new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: tz,
        }).format(now);
        const off = offset(tz, now);
        el.textContent = off ? t + " " + off : t;
      } catch (e) {
        const wrap = el.closest(".sidebar-localtime");
        if (wrap) wrap.style.display = "none";
      }
    });
  }

  tick();
  setInterval(tick, 30000);
}

// "Schedule a meeting" opens the booking calendar in an in-page overlay
// (dimmed backdrop + centered white dialog, same window) -- the same behavior
// as Google's own scheduling button, but triggered by our plain link. The
// dialog is forced white so it never clashes with the page theme.
function initAppointment() {
  const links = document.querySelectorAll(".sidebar-schedule[data-booking]");
  if (!links.length) return;

  let overlay, frame, loaded;
  function ensure() {
    if (overlay) return;
    overlay = document.createElement("div");
    overlay.className = "booking-overlay";
    overlay.innerHTML =
      '<div class="booking-dialog" role="dialog" aria-modal="true" aria-label="Book a meeting">' +
      '<button class="booking-close" aria-label="Close">&times;</button>' +
      '<iframe class="booking-frame" title="Book a meeting"></iframe>' +
      "</div>";
    document.body.appendChild(overlay);
    frame = overlay.querySelector(".booking-frame");
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay || e.target.closest(".booking-close")) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
  }
  function open(src) {
    ensure();
    if (loaded !== src) {
      frame.src = src;
      loaded = src;
    }
    overlay.classList.add("active");
    document.body.style.overflow = "hidden";
  }
  function close() {
    if (!overlay) return;
    overlay.classList.remove("active");
    document.body.style.overflow = "";
  }

  links.forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      open(a.getAttribute("data-booking"));
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initCategoryToggles();
  initStats();
  initLocalTime();
  initAppointment();
});
