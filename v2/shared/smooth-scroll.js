/* THE SKILL: smooth wheel scrolling with inertia.
 *
 * The page keeps its native scrollbar, keyboard, touch and anchor behaviour.
 * Only mouse wheel / trackpad vertical scrolling is intercepted and eased,
 * so a small wheel turn glides and then settles instead of jumping.
 * Off for prefers-reduced-motion. */
(function () {
  "use strict";
  if (window.__skillSmoothScroll) return;
  window.__skillSmoothScroll = true;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduce.matches) return;

  var root = document.scrollingElement || document.documentElement;
  var TAU = 190;          // ms; larger = longer glide
  var STEP = 1.1;           // wheel distance multiplier
  var target = root.scrollTop;
  var current = target;
  var raf = 0;
  var lastTime = 0;

  function maxScroll() {
    return Math.max(0, root.scrollHeight - window.innerHeight);
  }

  function clamp(v) {
    return Math.min(maxScroll(), Math.max(0, v));
  }

  function jump(y) {
    window.scrollTo({ top: y, left: 0, behavior: "instant" });
  }

  // can an inner scroller under the cursor take this wheel turn itself?
  function innerScroller(el, dy) {
    while (el && el !== document.body && el !== document.documentElement) {
      if (el.nodeType === 1) {
        var oy = getComputedStyle(el).overflowY;
        if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 1) {
          if (dy < 0 && el.scrollTop > 0) return true;
          if (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
        }
      }
      el = el.parentNode;
    }
    return false;
  }

  function frame(now) {
    var dt = Math.min(64, now - lastTime || 16);
    lastTime = now;
    var limit = maxScroll();
    if (target > limit) target = limit;
    var diff = target - current;
    if (Math.abs(diff) < 0.4) {
      current = target;
      jump(current);
      raf = 0;
      return;
    }
    current += diff * (1 - Math.exp(-dt / TAU));
    jump(current);
    raf = requestAnimationFrame(frame);
  }

  function start() {
    if (raf) return;
    lastTime = 0;
    raf = requestAnimationFrame(function (t) { lastTime = t; frame(t); });
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    target = current = root.scrollTop;
  }

  window.addEventListener("wheel", function (e) {
    if (reduce.matches || e.defaultPrevented || e.ctrlKey || e.metaKey) return;          // zoom / handled elsewhere
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;                // horizontal gesture
    if (!e.deltaY) return;
    if (document.body.classList.contains("menu-open")) return;          // menu locks the page
    if (getComputedStyle(document.documentElement).overflowY === "hidden") return;

    var dy = e.deltaY;
    if (e.deltaMode === 1) dy *= 34;                                    // lines -> px
    else if (e.deltaMode === 2) dy *= window.innerHeight;               // pages -> px

    if (innerScroller(e.target, dy)) return;

    if (!raf) { current = root.scrollTop; target = current; }
    var next = clamp(target + dy * STEP);
    if (next === target && !raf) return;                                // already at the edge: let it pass
    e.preventDefault();
    target = next;
    start();
  }, { passive: false });

  // anything else that moves the page takes over: keep our state in sync
  window.addEventListener("scroll", function () {
    if (!raf) { target = current = root.scrollTop; }
  }, { passive: true });
  ["pointerdown", "touchstart", "keydown"].forEach(function (name) {
    window.addEventListener(name, function () { if (raf) stop(); }, { passive: true });
  });
  window.addEventListener("resize", function () { if (!raf) target = current = root.scrollTop; });
  reduce.addEventListener && reduce.addEventListener("change", function () { if (reduce.matches) stop(); });
})();
