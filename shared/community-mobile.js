// /community on phones (Community Mobile V1): the "inside" accordion, the two result rows,
// the choice of a period and the image viewer. Runs before the page's own scripts, so it hears
// their first "substatus".
(function () {
  const phone = window.matchMedia("(max-width: 767px)");

  // a tapped title stays where the finger is while rows above it close. Following the rows'
  // own size (before each paint) holds it on a slow phone too, where frames are far apart.
  function hold(element, rows) {
    if (!("ResizeObserver" in window)) return;
    const before = element.getBoundingClientRect().top;
    const watch = new ResizeObserver(() => {
      const moved = element.getBoundingClientRect().top - before;
      if (Math.abs(moved) > 0.5) window.scrollBy({ top: moved, behavior: "instant" });
    });
    rows.forEach(row => watch.observe(row));
    const stop = () => {
      watch.disconnect();
      ["touchstart", "wheel"].forEach(type => window.removeEventListener(type, stop));
    };
    // the reader's own scrolling always wins
    ["touchstart", "wheel"].forEach(type => window.addEventListener(type, stop, { passive: true }));
    setTimeout(stop, 900);
  }

  // a one or two letter word never ends a line (the design sets its paragraphs so).
  // Done here, not in the text, so the desktop wraps stay as they were approved.
  const written = new Map();   // text node -> the text as written, to put back above phone width
  function bind() {
    written.forEach((text, node) => { node.nodeValue = text; });
    written.clear();
    if (!phone.matches) return;
    document.querySelectorAll(".cm-lead, .cm-head p, .cm-inin p, .cm-a p, .cm-cta-t, .cm-cta-d").forEach(element => {
      const nodes = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
        written.set(node, node.nodeValue);
        const free = element.matches(".cm-hero .cm-lead") ? "ты" : "";   // the design lets this one wrap
        node.nodeValue = node.nodeValue.replace(/(^|[\s\u00a0(])([а-яёіїєґ]{1,2}) /gi, (all, before, word) => word === free ? all : before + word + "\u00a0").replace(/ –/g, "\u00a0–");
      }
    });
  }
  window.addEventListener("pagelang", bind);
  phone.addEventListener("change", bind);
  bind();

  /* ---------- 01 inside: the first is open, one at a time ---------- */
  const rows = Array.from(document.querySelectorAll(".cm-in"));
  rows.forEach(row => {
    const button = row.querySelector(".cm-inb");
    button.addEventListener("click", () => {
      const willOpen = !row.classList.contains("is-open");
      const before = button.getBoundingClientRect().top;
      rows.forEach(other => {
        const open = other === row && willOpen;
        other.classList.toggle("is-open", open);
        other.querySelector(".cm-inb").setAttribute("aria-expanded", open ? "true" : "false");
      });
      // the panels switch at once, so the tapped title is put back before anything is painted: no shaking
      const moved = button.getBoundingClientRect().top - before;
      if (phone.matches && Math.abs(moved) > 0.5) window.scrollBy({ top: moved, behavior: "instant" });
    });
  });
  document.querySelectorAll(".cm-q").forEach(button => button.addEventListener("click", () => {
    if (phone.matches) hold(button, Array.from(document.querySelectorAll(".cm-qa")));
  }));

  /* ---------- 02 results: a second set of each row makes the loop seamless ---------- */
  const gallery = document.querySelector(".cm-mq");
  const toggle = document.querySelector(".cm-toggle");
  let paused = false;          // what the visitor chose
  let viewing = false;         // the viewer holds the rows still on top of that

  function still() { if (gallery) gallery.classList.toggle("is-paused", paused || viewing); }

  document.querySelectorAll(".cm-mqt").forEach(track => {
    Array.from(track.children).forEach((card, index) => {
      // the copy is for the eyes and the finger: no second stop for the keyboard or a screen reader
      const copy = document.createElement("span");
      copy.className = card.className;
      copy.setAttribute("aria-hidden", "true");
      const image = card.querySelector("img").cloneNode();
      image.alt = "";
      image.removeAttribute("data-i18n-attr");
      copy.appendChild(image);
      copy.addEventListener("click", () => show(card.querySelector("img"), card));
      track.appendChild(copy);
    });
  });
  // the pictures of a moving row are asked for all at once when the section comes near
  if (gallery && "IntersectionObserver" in window) {
    const near = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      gallery.querySelectorAll("img").forEach(image => { image.loading = "eager"; });
      near.disconnect();
    }, { rootMargin: "600px 0px" });
    near.observe(gallery);
  }
  if (toggle) toggle.addEventListener("click", () => {
    paused = !paused;
    toggle.setAttribute("aria-pressed", paused ? "true" : "false");
    still();
  });
  let tabbing = false;
  document.addEventListener("keydown", event => { if (event.key === "Tab") tabbing = true; }, true);
  document.addEventListener("pointerdown", () => { tabbing = false; }, true);
  document.querySelectorAll(".cm-mqrow").forEach(row => {
    row.addEventListener("focusin", event => {
      if (viewing || !tabbing) return;
      row.classList.add("is-kb");
      event.target.scrollIntoView({ block: "nearest", inline: "center", behavior: "instant" });
    });
    row.addEventListener("focusout", event => {
      if (row.contains(event.relatedTarget) || viewing) return;
      row.classList.remove("is-kb");
      row.scrollLeft = 0;
    });
  });

  /* ---------- the viewer: one picture, whole ---------- */
  const viewer = document.getElementById("cmViewer");
  const picture = viewer && viewer.querySelector("img");
  let opener = null;

  function show(image, from) {
    if (!viewer || !viewer.showModal) return;
    opener = from;
    viewing = true;
    still();
    picture.src = image.getAttribute("src");
    picture.alt = image.alt;
    document.documentElement.classList.add("cm-zlock");
    viewer.showModal();
  }

  document.querySelectorAll(".cm-shot, button.cm-rcb").forEach(button =>
    button.addEventListener("click", () => show(button.querySelector("img"), button)));

  if (viewer) {
    // the cross, a tap on the dark around the picture, or Escape (the dialog's own)
    viewer.addEventListener("click", event => { if (event.target !== picture) viewer.close(); });
    viewer.addEventListener("close", () => {
      document.documentElement.classList.remove("cm-zlock");
      if (opener) opener.focus({ preventScroll: true });   // back to the same place, the page unmoved
      viewing = false;
      still();                                             // a pause the visitor set stays
    });
  }

  /* ---------- 03 access: a period, then the one button ---------- */
  const periods = Array.from(document.querySelectorAll(".cm-tf"));
  const label = document.querySelector("[data-buy-label]");
  let status = null;

  function write() {
    if (!label) return;
    const lang = window.SiteLang ? window.SiteLang.get() : "ru";
    const all = window.PAGE_I18N || {};
    const key = status === "active" ? "m.renew" : "m.buy";
    const words = (all[lang] && all[lang][key]) || (all.ru && all.ru[key]);
    const chosen = periods.find(period => period.getAttribute("aria-checked") === "true");
    if (words && chosen) label.textContent = words + " · " + chosen.dataset.price + " USDT";
  }

  function choose(period) {
    periods.forEach(other => {
      other.setAttribute("aria-checked", other === period ? "true" : "false");
      other.tabIndex = other === period ? 0 : -1;
    });
    write();
  }

  periods.forEach((period, index) => {
    period.addEventListener("click", () => choose(period));
    period.addEventListener("keydown", event => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const next = periods[(index + step + periods.length) % periods.length];
      choose(next);
      next.focus();
    });
  });

  window.addEventListener("substatus", event => { status = event.detail; write(); });
})();
