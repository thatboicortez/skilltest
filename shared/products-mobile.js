// /products on phones: a tap on a payout certificate opens that original, whole.
(function () {
  // phones: a one or two letter word never ends a line (the design sets its paragraphs so).
  // Done here, not in the text, so the desktop wraps stay as they were approved.
  const phone = window.matchMedia("(max-width: 767px)");
  const written = new Map();   // text node -> the text as written, to put back above phone width
  function bind() {
    written.forEach((text, node) => { node.nodeValue = text; });
    written.clear();
    if (!phone.matches) return;
    document.querySelectorAll(".np-card .np-text, .np-plus p, .np-ment .np-text, .np-perf .np-text, .np-disc, .np-ocd, .np-end > span").forEach(element => {
      const nodes = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
        written.set(node, node.nodeValue);
        node.nodeValue = node.nodeValue.replace(/(^|[\s\u00a0(])([а-яёіїєґ]{1,2}) /gi, "$1$2\u00a0").replace(/ –/g, "\u00a0–");
      }
    });
  }
  window.addEventListener("pagelang", bind);
  phone.addEventListener("change", bind);
})();

(function () {
  const viewer = document.getElementById("certViewer");
  if (!viewer || !viewer.showModal) return;
  const picture = viewer.querySelector("img");
  let opener = null;

  document.querySelectorAll(".np-zoom").forEach(button => button.addEventListener("click", () => {
    const original = button.parentNode.querySelector("img");
    opener = button;
    picture.src = original.currentSrc || original.src;
    picture.alt = original.alt;
    document.documentElement.classList.add("np-zlock");
    viewer.showModal();
  }));

  // the cross, a tap on the dark around the document, or Escape (the dialog's own)
  viewer.addEventListener("click", event => { if (event.target !== picture) viewer.close(); });
  viewer.addEventListener("close", () => {
    document.documentElement.classList.remove("np-zlock");
    if (opener) opener.focus({ preventScroll: true });   // back to the same document, the page unmoved
  });
})();
