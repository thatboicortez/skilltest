// Phone header of the pages with <body class="phone-shell">: what the shared header does not have (cabinet icon, the menu's extra lines)
// and the menu behaviour (page locked behind it, focus and scroll position kept). Runs right after
// site-header.js; everything added here carries .mh-only, hidden outside shared/phone-header.css.
(function () {
  const button = document.getElementById("menuButton");
  const menu = document.getElementById("mobileMenu");
  if (!button || !menu) return;

  const phone = window.matchMedia("(max-width: 767px)");

  button.insertAdjacentHTML("beforebegin",
    '<a class="mh-only mh-ic" href="/account" aria-label="Личный кабинет" data-i18n-attr="aria-label:cab.aria">' +
    '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-linecap="square"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20.5c1.2-3.6 4.1-5.5 7.5-5.5s6.3 1.9 7.5 5.5"/></svg></a>');
  menu.querySelector(".mobile-menu-content").insertAdjacentHTML("afterbegin",
    '<div class="mh-only mm-tech"><i aria-hidden="true"></i><b>VLAD HADIUKOV</b><span>/</span><span>SWING TRADER</span><span>/</span><span>THE SKILL FOUNDER</span></div>');
  menu.querySelector(".mobile-bottom").insertAdjacentHTML("beforeend",
    '<span class="mh-only mm-since" data-i18n="top.since">SWING TRADING · С 2021</span>' +
    '<a class="mh-only mm-cab" href="/account" data-nav="/account">Личный кабинет</a>');
  menu.querySelector(".mm-cab").textContent = menu.querySelector('.mobile-links [data-nav="/account"]').textContent;

  const inner = menu.querySelector(".mobile-menu-inner");
  const labels = { ru: ["Открыть меню", "Закрыть меню"], ua: ["Відкрити меню", "Закрити меню"] };
  let open = false, place = 0;

  function label() {
    const words = labels[window.SiteLang && window.SiteLang.get() === "ua" ? "ua" : "ru"];
    button.setAttribute("aria-label", words[open ? 1 : 0]);
  }

  function sync() {
    const next = menu.classList.contains("open");
    if (next === open) return;
    open = next;
    if (open) { place = window.scrollY; inner.scrollTop = 0; }
    document.documentElement.classList.toggle("mh-lock", open && phone.matches);
    document.querySelectorAll("body > main, body > [data-site-footer]").forEach(el => { el.inert = open && phone.matches; });
    label();
    if (!open && phone.matches) {
      // closed by the cross or Escape: stay where the reader was, with the focus on the button
      window.scrollTo({ top: place, behavior: "instant" });
      button.focus({ preventScroll: true });
    }
  }

  new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("sitelang", label);
  // iOS ignores overflow:hidden for touch: hold the page still unless the menu itself can scroll
  document.addEventListener("touchmove", event => {
    if (open && phone.matches && (!inner.contains(event.target) || inner.scrollHeight <= inner.clientHeight)) event.preventDefault();
  }, { passive: false });
  phone.addEventListener("change", () => { if (!phone.matches && open) button.click(); });
})();
