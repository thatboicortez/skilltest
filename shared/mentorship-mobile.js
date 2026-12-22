// /mentorship on phones (Mentorship Mobile V1): the four stages. One chosen stage drives both
// the rows and the chart above them.
(function () {
  const phone = window.matchMedia("(max-width: 767px)");


  // a one or two letter word never ends a line (the design sets its paragraphs so).
  // Done here, not in the text, so the desktop wraps stay as they were approved.
  const written = new Map();   // text node -> the text as written, to put back above phone width
  function bind() {
    written.forEach((text, node) => { node.nodeValue = text; });
    written.clear();
    if (!phone.matches) return;
    document.querySelectorAll(".mt-lead, .mt-head p, .st-in p, .st-b .t, .mt-props-copy p, .mt-q2 p, .mt-q2 figcaption, .mt-cta-t, .mt-cta-d, .mt-start li span:last-child").forEach(element => {
      const nodes = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
        written.set(node, node.nodeValue);
        node.nodeValue = node.nodeValue.replace(/(^|[\s\u00a0(])([а-яёіїєґ]{1,2}) /gi, "$1$2\u00a0").replace(/ –/g, "\u00a0–");
      }
    });
  }
  window.addEventListener("pagelang", bind);
  phone.addEventListener("change", bind);
  bind();

  /* ---------- 01 how we work: the first stage is open, one at a time, a second tap closes it ---------- */
  const rows = Array.from(document.querySelectorAll(".st"));
  const chart = document.querySelector(".hw-ch");
  if (!chart) return;
  const marks = [".bd", ".gd", ".cp", ".cn"].map(selector => Array.from(chart.querySelectorAll(selector)));
  let current = 0;

  function show(stage) {
    current = stage;
    rows.forEach((row, i) => {
      row.querySelector(".st-b").setAttribute("aria-expanded", i === stage ? "true" : "false");
      row.querySelector(".acc-b").dataset.open = i === stage ? "true" : "false";
    });
    marks.forEach(list => list.forEach((mark, i) => { mark.dataset.on = i === stage ? "true" : "false"; }));
  }

  rows.forEach((row, i) => {
    const button = row.querySelector(".st-b");
    button.addEventListener("click", () => {
      const before = button.getBoundingClientRect().top;
      show(i === current ? -1 : i);
      // the panels switch at once, so the tapped title is put back before anything is painted: no shaking
      const moved = button.getBoundingClientRect().top - before;
      if (phone.matches && Math.abs(moved) > 0.5) window.scrollBy({ top: moved, behavior: "instant" });
    });
  });
})();
