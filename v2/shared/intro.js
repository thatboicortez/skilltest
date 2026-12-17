// Opening animation: the mark pops up, draws back, flies at the viewer and the page shows behind it.
// It plays when the site is entered or a page is reloaded, not on every click between its own pages.
// Loaded at the top of <head>, so the page never flashes before it. The page builds itself under the
// dark cover first; the mark starts moving only once that work is over, or it would stutter.
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const entry = window.performance && performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  const type = entry ? entry.type : "navigate";
  const fromInside = document.referrer.indexOf(location.origin + "/") === 0;
  if (type === "back_forward" || (type === "navigate" && fromInside)) return;

  const style = document.createElement("style");
  style.textContent = `
    .boot { position: fixed; inset: 0; z-index: 2147483000; display: grid; place-items: center; overflow: hidden; background: #0e0e0e; animation: boot-back 1.5s linear both; }
    .boot-mark { width: 112px; height: 112px; animation: boot-mark 1.5s both; }
    .boot-mark svg { display: block; width: 100%; height: 100%; fill: #fff; }
    .boot:not(.is-on), .boot:not(.is-on) .boot-mark { animation-play-state: paused; }
    @keyframes boot-mark {
      0%   { transform: scale(0.2) rotate(-60deg); opacity: 0; animation-timing-function: cubic-bezier(0.2, 0.9, 0.3, 1.35); }
      32%  { transform: scale(1) rotate(0deg); opacity: 1; animation-timing-function: ease-in-out; }
      52%  { transform: scale(0.82); opacity: 1; animation-timing-function: cubic-bezier(0.6, 0, 0.9, 0.45); }
      78%  { opacity: 0.85; }
      100% { transform: scale(22); opacity: 0; }
    }
    @keyframes boot-back { 0%, 66% { opacity: 1; } 100% { opacity: 0; visibility: hidden; pointer-events: none; } }
  `;

  const cover = document.createElement("div");
  cover.className = "boot";
  cover.setAttribute("aria-hidden", "true");
  cover.innerHTML = '<div class="boot-mark"><svg viewBox="0 0 100 100"><g transform="rotate(-32 50 50)">' +
    '<path d="M91.42 22H37A17 17 0 0 0 37 56H63A5 5 0 0 1 63 66H2.63A50 50 0 0 1 91.42 22Z"/>' +
    '<path d="M8.58 78H63A17 17 0 0 0 63 44H37A5 5 0 0 1 37 34H97.37A50 50 0 0 1 8.58 78Z"/></g></svg></div>';

  document.documentElement.append(style, cover);
  const done = () => { cover.remove(); style.remove(); };
  cover.addEventListener("animationend", e => { if (e.animationName === "boot-back") done(); });

  // go when the page is parsed, its fonts are in and it has drawn eight smooth frames in a row,
  // but never keep a slow one waiting over 1.5 s
  let began = 0, before = 0, calm = 0;
  function watch(now) {
    began = began || now;
    calm = before && now - before < 34 ? calm + 1 : 0;
    before = now;
    const ready = document.readyState !== "loading" && (!document.fonts || document.fonts.status === "loaded");
    if ((ready && calm >= 8) || now - began > 1500) {
      cover.classList.add("is-on");
      if (window.performance && performance.mark) performance.mark("intro-start");
    } else requestAnimationFrame(watch);
  }
  requestAnimationFrame(watch);
  setTimeout(done, 6000);                                    // in case the animation never reports its end
})();
