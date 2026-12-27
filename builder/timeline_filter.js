// The Conference and Affiliation menus. A card stays when its conference is
// ticked (or none is) and its position is ticked (or none is); a position's
// bar stays while a card of it does. Runs inline before the first paint and
// keeps the ticks in ?conf= and ?lab=.
(function () {
  const rail = document.querySelector(".timeline-view");
  if (!rail) return;
  const cards = [...rail.querySelectorAll(".timeline-item")];
  const bars = [...rail.querySelectorAll(".tl-posbar")];
  const menus = { conf: rail.querySelector(".timeline-conf"), lab: rail.querySelector(".timeline-lab") };
  const params = new URLSearchParams(window.location.search);
  const ticked = (m) => (m ? [...m.querySelectorAll("input:checked")].map((i) => i.value) : []);
  const keeps = (c, conf, lab) =>
    (!conf.length || conf.includes(c.dataset.conf)) &&
    (!lab.length || lab.includes("lab-" + c.dataset.pos));

  function apply() {
    const conf = ticked(menus.conf), lab = ticked(menus.lab);
    const pos = new Set();
    cards.forEach((c) => {
      c.hidden = !keeps(c, conf, lab);
      const dot = c.nextElementSibling;              // the card's dot and arm
      if (dot && dot.classList.contains("rail-marker")) dot.hidden = c.hidden;
      if (!c.hidden && c.dataset.pos) pos.add(c.dataset.pos);
    });
    bars.forEach((b) => { b.hidden = (conf.length || lab.length) && !pos.has(b.dataset.pos); });
    // a box that, ticked with the rest, would leave nothing is greyed
    for (const [name, m] of Object.entries(menus)) {
      if (!m) continue;
      m.querySelectorAll("input").forEach((i) => {
        const c = name === "conf" ? [i.value] : conf, l = name === "lab" ? [i.value] : lab;
        i.disabled = !i.checked && !cards.some((x) => keeps(x, c, l));
      });
      m.classList.toggle("active", ticked(m).length > 0);
    }
    const url = new URL(window.location.href);
    conf.length ? url.searchParams.set("conf", conf.join(",")) : url.searchParams.delete("conf");
    lab.length ? url.searchParams.set("lab", lab.join(",")) : url.searchParams.delete("lab");
    history.replaceState(null, "", url.pathname + url.search + url.hash);
  }

  for (const [name, m] of Object.entries(menus)) {
    if (!m) continue;
    const want = (params.get(name) || "").split(",");
    m.querySelectorAll("input").forEach((i) => {
      i.checked = want.includes(i.value);
      i.addEventListener("change", apply);
    });
  }
  apply();
})();
