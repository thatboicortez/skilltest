// Page runtime for the new pages: text translation + scroll reveal.
// A page ships its copy as window.PAGE_I18N = { ru: {...}, ua: {...} } and marks
// elements with data-i18n (text), data-i18n-html (markup) or data-i18n-attr="attr:key".
(function () {
  function dict(lang) {
    const all = window.PAGE_I18N || {};
    return all[lang] || all.ru || {};
  }

  function apply(lang) {
    const d = dict(lang);
    const fallback = (window.PAGE_I18N || {}).ru || {};
    const get = key => (d[key] !== undefined ? d[key] : fallback[key]);

    document.querySelectorAll("[data-i18n]").forEach(el => {
      const value = get(el.dataset.i18n);
      if (value !== undefined) el.textContent = value;
    });
    document.querySelectorAll("[data-i18n-html]").forEach(el => {
      const value = get(el.dataset.i18nHtml);
      if (value !== undefined) el.innerHTML = value;
    });
    document.querySelectorAll("[data-i18n-attr]").forEach(el => {
      el.dataset.i18nAttr.split(";").forEach(pair => {
        const [attr, key] = pair.split(":").map(s => s.trim());
        const value = get(key);
        if (attr && value !== undefined) el.setAttribute(attr, value);
      });
    });
    const title = get("title");
    if (title) document.title = title;
    const description = get("description");
    const meta = document.querySelector('meta[name="description"]');
    if (description && meta) meta.setAttribute("content", description);
    document.documentElement.lang = lang === "ua" ? "uk" : "ru";
    window.dispatchEvent(new CustomEvent("pagelang", { detail: lang }));
  }

  // The Russian copy is whatever the HTML already says: collect it once so that
  // switching back from Ukrainian restores it without repeating every string.
  function collectBase() {
    const all = (window.PAGE_I18N = window.PAGE_I18N || {});
    const ru = (all.ru = all.ru || {});
    document.querySelectorAll("[data-i18n]").forEach(el => {
      if (ru[el.dataset.i18n] === undefined) ru[el.dataset.i18n] = el.textContent;
    });
    document.querySelectorAll("[data-i18n-html]").forEach(el => {
      if (ru[el.dataset.i18nHtml] === undefined) ru[el.dataset.i18nHtml] = el.innerHTML;
    });
    document.querySelectorAll("[data-i18n-attr]").forEach(el => {
      el.dataset.i18nAttr.split(";").forEach(pair => {
        const [attr, key] = pair.split(":").map(s => s.trim());
        if (attr && ru[key] === undefined && el.hasAttribute(attr)) ru[key] = el.getAttribute(attr);
      });
    });
    if (ru.title === undefined) ru.title = document.title;
    const meta = document.querySelector('meta[name="description"]');
    if (ru.description === undefined && meta) ru.description = meta.getAttribute("content");
  }

  function init() {
    collectBase();
    const lang = window.SiteLang ? window.SiteLang.get() : "ru";
    apply(lang);
    window.addEventListener("sitelang", event => apply(event.detail));

    const items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach(el => el.classList.add("is-in"));
      return;
    }
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    items.forEach(el => observer.observe(el));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
