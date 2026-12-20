// /methodology on phones: the trend / range / impulse row and the two enlarged charts.
// The enlarged charts are copies of the drawings the page already has (the range drawing and
// the trade of the desktop layout), so their labels follow the chosen language.
(function () {
  const buttons = [...document.querySelectorAll(".t3b")];
  const panel = document.querySelector(".t3p");
  const notes = [...document.querySelectorAll(".t3p p")];
  buttons.forEach((button, i) => button.addEventListener("click", () => {
    const expand = button.getAttribute("aria-expanded") !== "true";
    buttons.forEach((b, j) => b.setAttribute("aria-expanded", String(expand && i === j)));
    if (expand) notes.forEach((note, j) => note.setAttribute("data-on", String(i === j)));
    panel.setAttribute("data-open", String(expand));
  }));

  const viewer = document.getElementById("chartViewer");
  if (!viewer || !viewer.showModal) return;
  const track = viewer.querySelector(".mp-zm-scroll");
  const rangeBox = viewer.querySelector(".mp-zm-tr.mp-zr");
  const tradeBox = viewer.querySelector(".mp-zt-box");
  let opener = null;

  // the range starts at its left edge; the trade starts on the H4 entry, W1 is a swipe back
  function position() {
    const trade = viewer.getAttribute("data-k") === "trade";
    const x = trade ? Math.round(tradeBox.offsetWidth * 0.607 + (parseFloat(getComputedStyle(track).paddingLeft) || 0)) : 0;
    track.scrollLeft = Math.min(x, Math.max(0, track.scrollWidth - track.clientWidth));
  }

  function show(kind) {
    if (viewer.open) return;
    opener = document.querySelector('.zx-ic[data-k="' + kind + '"]');
    if (kind === "range") {
      const drawing = document.querySelector("#logic .rng");
      rangeBox.replaceChildren(drawing.cloneNode(true));
    } else {
      tradeBox.replaceChildren(...[...document.querySelector("#edge .trade").children].map(el => el.cloneNode(true)));
    }
    viewer.setAttribute("data-k", kind);
    viewer.setAttribute("aria-labelledby", kind === "trade" ? "chartViewerTrade" : "chartViewerRange");
    document.documentElement.classList.add("mp-zlock");
    viewer.showModal();
    position();
  }

  document.querySelectorAll('.zx-ic[data-k="range"], .mp-ch').forEach(el => el.addEventListener("click", () => show("range")));
  document.querySelectorAll('.zx-ic[data-k="trade"], .mp-w1, .mp-h4').forEach(el => el.addEventListener("click", () => show("trade")));
  viewer.querySelector(".mp-zm-x").addEventListener("click", () => viewer.close());
  viewer.addEventListener("close", () => {
    document.documentElement.classList.remove("mp-zlock");
    if (opener) opener.focus({ preventScroll: true });
  });
  viewer.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    track.scrollLeft += event.key === "ArrowLeft" ? -120 : 120;
  });
  window.addEventListener("resize", () => { if (viewer.open) requestAnimationFrame(position); });
})();
