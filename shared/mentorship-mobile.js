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

  /* ---------- 01 how we work: the first stage is open; each opens and closes by itself, so nothing jumps.
     The chart lights the stage opened last ---------- */
  const rows = Array.from(document.querySelectorAll(".st"));
  const chart = document.querySelector(".hw-ch");
  if (!chart) return;
  const marks = [".bd", ".gd", ".cp", ".cn"].map(selector => Array.from(chart.querySelectorAll(selector)));
  const opened = rows.map((row, i) => i).filter(i => rows[i].querySelector(".st-b").getAttribute("aria-expanded") === "true");

  rows.forEach((row, i) => {
    const button = row.querySelector(".st-b");
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(open));
      row.querySelector(".acc-b").dataset.open = String(open);
      const at = opened.indexOf(i);
      if (at >= 0) opened.splice(at, 1);
      if (open) opened.push(i);
      const lit = opened.length ? opened[opened.length - 1] : -1;
      marks.forEach(list => list.forEach((mark, k) => { mark.dataset.on = String(k === lit); }));
    });
  });
})();
