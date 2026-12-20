// One header for the whole site: the nav list lives here and nowhere else.
// Injected synchronously where the script tag stands, so page scripts that look
// for #menuButton / #mobileMenu / [data-lang] right after still find them.
(function () {
  const languageKey = "theSkillLanguage";

  const nav = [
    { href: "/philosophy", match: ["/philosophy"], ru: "Философия", ua: "Філософія" },
    { href: "/methodology", match: ["/methodology", "/system"], ru: "Торговый подход", ua: "Торговий підхід" },
    { href: "/products", match: ["/products", "/education", "/mentorship", "/community"], ru: "Продукты", ua: "Продукти" },
    { href: "/stats", match: ["/stats"], ru: "Статистика", ua: "Статистика" }
  ];
  // the account sits apart: far right of the desktop header (after the language switch),
  // and last in the mobile menu
  const account = { href: "/account", match: ["/account"], ru: "Личный кабинет", ua: "Особистий кабінет" };
  const ariaDesktop = { ru: "Основная навигация", ua: "Основна навігація" };
  const ariaMenu = { ru: "Открыть меню", ua: "Відкрити меню" };

  function currentLang() {
    const stored = localStorage.getItem(languageKey);
    return stored === "ua" ? "ua" : "ru";
  }

  function isActive(item) {
    const path = window.location.pathname.replace(/\/+$/, "") || "/";
    return item.match.some(prefix => path === prefix || path.startsWith(prefix + "/"));
  }

  function links(lang, cls, items) {
    return (items || nav)
      .map(item => `<a${isActive(item) ? ` class="${cls}"` : ""} href="${item.href}" data-nav="${item.href}">${item[lang]}</a>`)
      .join("");
  }

  function template(lang) {
    return `
  <header class="header">
    <div class="header-container">
      <a href="/" class="brand" aria-label="THE SKILL">
        <img class="brand-logo" src="/shared/media/brand/logo-white.svg?v=3" alt="THE SKILL" width="464" height="100">
      </a>
      <nav class="desktop-nav" aria-label="${ariaDesktop[lang]}">${links(lang, "active")}</nav>
      <div class="desktop-actions">
        <div class="language" aria-label="Language switcher">
          <button type="button" data-lang="ru"${lang === "ru" ? ' class="active"' : ""}>RU</button>
          <button type="button" data-lang="ua"${lang === "ua" ? ' class="active"' : ""}>UA</button>
        </div>
        <a class="account-link${isActive(account) ? " active" : ""}" href="${account.href}" data-nav="${account.href}">${account[lang]}</a>
      </div>
      <button class="menu-button" id="menuButton" type="button" aria-label="${ariaMenu[lang]}" aria-expanded="false">
        <span></span><span></span><span></span>
      </button>
    </div>
  </header>
  <div class="mobile-menu" id="mobileMenu">
    <div class="mobile-menu-inner">
      <div class="mobile-menu-top">
        <a href="/" class="mobile-brand"><img src="/shared/media/brand/logo-white.svg?v=3" alt="THE SKILL" width="464" height="100"></a>
      </div>
      <div class="mobile-menu-content">
        <nav class="mobile-links">${links(lang, "active", nav.concat(account))}</nav>
        <div class="mobile-bottom">
          <div class="mobile-language">
            <button type="button" data-lang="ru"${lang === "ru" ? ' class="active"' : ""}>RU</button>
            <button type="button" data-lang="ua"${lang === "ua" ? ' class="active"' : ""}>UA</button>
          </div>
        </div>
      </div>
    </div>
  </div>`;
  }

  // smooth wheel scrolling on every page that carries the shared header
  if (!window.__skillSmoothScroll) {
    const smooth = document.createElement("script");
    smooth.src = "/shared/smooth-scroll.js";
    smooth.defer = true;
    document.head.appendChild(smooth);
  }

  const lang = currentLang();
  const script = document.currentScript;
  if (script) script.insertAdjacentHTML("beforebegin", template(lang));
  else document.body.insertAdjacentHTML("afterbegin", template(lang));

  const menuButton = document.getElementById("menuButton");
  const mobileMenu = document.getElementById("mobileMenu");

  function setMenu(open) {
    menuButton.classList.toggle("active", open);
    mobileMenu.classList.toggle("open", open);
    document.body.classList.toggle("menu-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
  }

  // capture + stopImmediatePropagation: older pages still carry their own toggle
  // handler, and two toggles on one click would cancel each other out.
  menuButton.addEventListener("click", event => {
    event.stopImmediatePropagation();
    setMenu(!mobileMenu.classList.contains("open"));
  }, true);
  mobileMenu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", event => { if (event.key === "Escape") setMenu(false); });

  function applyLanguage(next) {
    document.documentElement.lang = next === "ua" ? "uk" : "ru";
    document.querySelectorAll("[data-nav]").forEach(a => {
      const item = nav.concat(account).find(n => n.href === a.dataset.nav);
      if (item) a.textContent = item[next];
    });
    document.querySelector(".desktop-nav").setAttribute("aria-label", ariaDesktop[next]);
    menuButton.setAttribute("aria-label", ariaMenu[next]);
    document.querySelectorAll("[data-lang]").forEach(b => b.classList.toggle("active", b.dataset.lang === next));
  }

  // shared language API: pages listen for "sitelang"
  window.SiteLang = {
    get: currentLang,
    set(next) {
      next = next === "ua" ? "ua" : "ru";
      try { localStorage.setItem(languageKey, next); } catch (e) { /* storage blocked: keep going */ }
      applyLanguage(next);
      window.dispatchEvent(new CustomEvent("sitelang", { detail: next }));
    }
  };

  document.querySelectorAll("[data-lang]").forEach(button => {
    button.addEventListener("click", () => {
      // older pages run their own setLanguage on the same click; we only mirror it
      window.SiteLang.set(button.dataset.lang);
    });
  });

  applyLanguage(lang);
})();
