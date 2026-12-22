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
  const stage = viewer.querySelector(".np-cz-stage"), bar = viewer.querySelector(".np-cz-bar");
  const make = (tag, cls) => { const el = document.createElement(tag); el.className = cls; return el; };
  const count = make("span", "np-cz-n"); bar.prepend(count);
  const dots = make("div", "np-cz-dots"); dots.setAttribute("aria-hidden", "true");
  const arrow = (cls, label, path, step) => {
    const b = make("button", "np-cz-a " + cls); b.type = "button"; b.setAttribute("aria-label", label);
    b.innerHTML = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="1.6"><path d="' + path + '"/></svg>';
    b.addEventListener("click", () => go(current + step));
    return b;
  };
  const prev = arrow("prev", "Предыдущая выплата", "M15 5l-7 7 7 7", -1), next = arrow("next", "Следующая выплата", "M9 5l7 7-7 7", 1);
  viewer.append(dots, prev, next);
  let opener = null, current = 0, total = 0;

  function mark(i) {
    current = i;
    count.textContent = total > 1 ? (i + 1) + " / " + total : "";
    Array.from(dots.children).forEach((d, n) => d.classList.toggle("is-on", n === i));
    prev.hidden = total < 2 || i === 0; next.hidden = total < 2 || i === total - 1;
  }
  function go(i, instant) {
    const to = Math.max(0, Math.min(total - 1, i));
    stage.scrollTo({ left: to * stage.clientWidth, behavior: instant ? "instant" : "smooth" });
    mark(to);
  }
  // the payouts lie side by side and are flipped with a finger, like photos in a post
  window.TheSkillViewer = function (list, index, from) {
    opener = from || null; total = list.length;
    const ua = window.SiteLang && window.SiteLang.get() === "ua";
    prev.setAttribute("aria-label", ua ? "Попередня виплата" : "Предыдущая выплата");
    next.setAttribute("aria-label", ua ? "Наступна виплата" : "Следующая выплата");
    stage.replaceChildren(...list.map(item => {
      const slide = make("div", "np-cz-slide"), img = document.createElement("img");
      img.src = item.src; img.alt = item.alt || ""; img.draggable = false;
      slide.append(img); return slide;
    }));
    dots.replaceChildren(...(total > 1 && total <= 12 ? list.map(() => document.createElement("i")) : []));
    document.documentElement.classList.add("np-zlock");
    viewer.showModal();
    go(index, true);
  };
  stage.addEventListener("scroll", () => {
    const i = Math.round(stage.scrollLeft / Math.max(1, stage.clientWidth));
    if (i !== current) mark(i);
  }, { passive: true });
  viewer.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); go(current + (e.key === "ArrowLeft" ? -1 : 1)); }
  });

  document.querySelectorAll(".np-zoom").forEach(button => button.addEventListener("click", () => {
    const shown = Array.from(document.querySelectorAll(".np-zoom")).filter(b => b.offsetParent);
    window.TheSkillViewer(shown.map(b => { const img = b.parentNode.querySelector("img"); return { src: img.currentSrc || img.src, alt: img.alt }; }), Math.max(0, shown.indexOf(button)), button);
  }));

  // the cross, a tap on the dark around the document, or Escape (the dialog's own)
  viewer.addEventListener("click", event => {
    if (event.target.closest("img, .np-cz-a, .np-cz-dots")) return;
    viewer.close();
  });
  viewer.addEventListener("close", () => {
    document.documentElement.classList.remove("np-zlock");
    if (opener) opener.focus({ preventScroll: true });   // back to the same document, the page unmoved
  });
})();
