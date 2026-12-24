// THE SKILL, Swing Trading Program on phones: accordions, format tabs, countdown.
// Works only inside #medu (the phone version of /education, hidden on larger screens).
(function () {
  const root = document.getElementById("medu");
  if (!root) return;
  const phone = window.matchMedia("(max-width: 767px)");

  /* ---------- accordions: one open at a time in each list, the tapped row stays where it is ---------- */
  function pin(el) {
    const y0 = el.getBoundingClientRect().top, t0 = performance.now();
    const step = () => {
      const d = el.getBoundingClientRect().top - y0;
      if (Math.abs(d) > 0.5) window.scrollBy({ top: d, behavior: "instant" });
      if (performance.now() - t0 < 450) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  function set(button, open) {
    const panel = document.getElementById(button.getAttribute("aria-controls"));
    button.setAttribute("aria-expanded", String(open));
    panel.dataset.open = String(open);
  }
  [".md-ls-b", ".md-fq-b", ".md-inc-b"].forEach(selector => {
    const buttons = Array.from(root.querySelectorAll(selector));
    buttons.forEach(button => button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      pin(button);
      buttons.forEach(other => set(other, other === button && open));
      if (selector === ".md-inc-b") button.closest(".md-inc").dataset.open = String(open);
    }));
  });

  /* ---------- the three formats: tap, arrows, swipe ---------- */
  const tabs = Array.from(root.querySelectorAll(".md-fm-t"));
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute("aria-controls")));
  let current = 0;
  function show(n) {
    current = Math.max(0, Math.min(tabs.length - 1, n));
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === current));
      tab.tabIndex = i === current ? 0 : -1;
      panels[i].dataset.on = String(i === current);
      panels[i].setAttribute("aria-hidden", String(i !== current));
    });
  }
  tabs.forEach((tab, i) => tab.addEventListener("click", () => show(i)));
  const list = root.querySelector(".md-fm-tabs");
  if (list) list.addEventListener("keydown", event => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    show((current + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length);
    tabs[current].focus();
  });
  const stage = root.querySelector(".md-fm-stage");
  if (stage) {
    let x0 = null, y0 = null;
    stage.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener("touchend", e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  /* ---------- countdown: calendar days only, the dates come from /education/stream.js ---------- */
  const box = root.querySelector(".md-sp-cd");
  const MONTHS = {
    ru: ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"],
    ua: ["січня", "лютого", "березня", "квітня", "травня", "червня", "липня", "серпня", "вересня", "жовтня", "листопада", "грудня"]
  };
  const WORDS = { ru: ["день", "дня", "дней"], ua: ["день", "дні", "днів"] };
  const TEXT = {
    ru: { pre: (n, w, d) => "До старта следующего потока " + n + " " + w + ", старт " + d, today: d => "Поток стартует сегодня, " + d, post: d => "Поток стартовал " + d },
    ua: { pre: (n, w, d) => "До старту наступного потоку " + n + " " + w + ", старт " + d, today: d => "Потік стартує сьогодні, " + d, post: d => "Потік стартував " + d }
  };
  const DAY = 86400000;
  const dayNumber = (y, m, d) => Date.UTC(y, m - 1, d) / DAY;
  let timer = 0;

  // the first stream that has not started yet (the start day itself still counts); after the last one, the last one stays
  function stream(todayN) {
    const list = (window.EDU_STREAMS || []).map(iso => {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso).trim());
      return m ? { y: +m[1], m: +m[2], d: +m[3], n: dayNumber(+m[1], +m[2], +m[3]) } : null;
    }).filter(Boolean).sort((a, b) => a.n - b.n);
    return list.find(s => s.n >= todayN) || list[list.length - 1] || null;
  }

  function render() {
    if (!box) return;
    const now = new Date(), today = dayNumber(now.getFullYear(), now.getMonth() + 1, now.getDate());
    const s = stream(today);
    if (!s) return;
    const lang = window.SiteLang && window.SiteLang.get() === "ua" ? "ua" : "ru";
    const left = s.n - today, n = Math.max(0, left), a = n % 10, b = n % 100;
    const word = WORDS[lang][a === 1 && b !== 11 ? 0 : a >= 2 && a <= 4 && (b < 10 || b >= 20) ? 1 : 2];
    const date = s.d + " " + MONTHS[lang][s.m - 1] + " " + s.y;
    const state = left > 0 ? "pre" : left === 0 ? "today" : "post";
    box.dataset.state = state;
    box.querySelector(".md-nw").textContent = date;
    box.querySelector(".md-pre .md-n").textContent = String(n);
    box.querySelector(".md-pre .md-u").textContent = word;
    box.closest("section").setAttribute("aria-label", state === "pre" ? TEXT[lang].pre(n, word, date) : TEXT[lang][state](date));
    const cells = box.querySelectorAll(".md-strip .md-c");
    cells.forEach((cell, i) => {
      const d = left - (cells.length - 1 - i);
      cell.className = "md-c md-" + (i === cells.length - 1 ? "start" : d < 0 ? "past" : d === 0 ? "today" : "left");
    });
  }
  function schedule() {
    clearTimeout(timer);
    render();
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2);   // the new day starts without a reload
    timer = setTimeout(schedule, Math.max(1000, next - now));
  }
  window.addEventListener("pagelang", render);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) schedule(); });
  window.addEventListener("pageshow", schedule);
  schedule();

  /* ---------- /education#program and friends point at the desktop sections: take the phone ones ---------- */
  function toAnchor() {
    if (!phone.matches || !/^#(program|enroll|faq)$/.test(location.hash)) return;
    const target = document.getElementById("m-" + location.hash.slice(1)) || root.querySelector(".md-sp-" + location.hash.slice(1));
    if (target) target.scrollIntoView({ behavior: "instant", block: "start" });
  }
  window.addEventListener("hashchange", toAnchor);
  window.addEventListener("load", toAnchor);
})();
