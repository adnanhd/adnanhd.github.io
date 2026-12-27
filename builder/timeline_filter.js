// Runs inline right after the rails, before the first paint, so the page
// never shows one rail and then another. ?filter= names one rail: a degree
// (edu-...) or a lab (lab-...); the menu that names it shows it selected.
(function () {
  const views = document.querySelectorAll(".timeline-view");
  if (!views.length) return;
  let want = new URLSearchParams(window.location.search).get("filter") || "";
  if (![...views].some((v) => (v.getAttribute("data-filter") || "") === want)) want = "";
  views.forEach((v) => {
    v.hidden = (v.getAttribute("data-filter") || "") !== want;
  });
  document.querySelectorAll(".timeline-filter").forEach((a) => a.classList.toggle("active", !want));
  document.querySelectorAll(".timeline-edu, .timeline-lab").forEach((s) => {
    s.value = [...s.options].some((o) => o.value === want) ? want : "";
    s.addEventListener("change", () => {
      const url = new URL("./", window.location.href);
      if (s.value) url.searchParams.set("filter", s.value);
      window.location.href = url.href;
    });
  });
})();
