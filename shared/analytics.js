(function () {
  var consentKey = "theSkillAnalyticsConsent";
  var googleMeasurementId = "G-4G9VVJXDQ5";
  var clarityProjectId = "wxcaiczjpv";
  var analyticsLoaded = false;

  function getStoredConsent() {
    try {
      return window.localStorage.getItem(consentKey);
    } catch (error) {
      return null;
    }
  }

  function setStoredConsent(value) {
    try {
      window.localStorage.setItem(consentKey, value);
    } catch (error) {
      // If storage is unavailable, keep the choice for this page view only.
    }
  }

  function loadAnalytics() {
    if (analyticsLoaded) return;
    analyticsLoaded = true;

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () {
      window.dataLayer.push(arguments);
    };

    var googleScript = document.createElement("script");
    googleScript.async = true;
    googleScript.src = "https://www.googletagmanager.com/gtag/js?id=" + googleMeasurementId;
    document.head.appendChild(googleScript);

    window.gtag("js", new Date());
    window.gtag("config", googleMeasurementId);

    window.clarity = window.clarity || function () {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };

    var clarityScript = document.createElement("script");
    clarityScript.async = true;
    clarityScript.src = "https://www.clarity.ms/tag/" + clarityProjectId;
    document.head.appendChild(clarityScript);
  }

  function getCopy() {
    var lang = document.documentElement.lang || "ru";

    try {
      lang = window.localStorage.getItem("theSkillLanguage") || lang;
    } catch (error) {
      // Keep the document language when storage is unavailable.
    }

    if (String(lang).toLowerCase().startsWith("ua")) {
      return {
        label: "Cookie notice",
        text: "На сайті використовуються cookie-файли, щоб коректно збирати аналітику та покращувати сторінки.",
        accept: "Прийняти",
        decline: "Відхилити",
      };
    }

    return {
      label: "Cookie notice",
      text: "На сайте используются cookie-файлы, чтобы корректно собирать аналитику и улучшать страницы.",
      accept: "Принять",
      decline: "Отклонить",
    };
  }

  function injectStyles() {
    if (document.getElementById("the-skill-consent-style")) return;

    var style = document.createElement("style");
    style.id = "the-skill-consent-style";
    style.textContent = [
      ".consent-notice{position:fixed;left:50%;bottom:18px;z-index:3000;width:min(720px,calc(100vw - 32px));transform:translateX(-50%);border:1px solid rgba(255,255,255,.14);border-radius:0;background:rgba(15,15,15,.88);box-shadow:0 24px 80px rgba(0,0,0,.48),inset 0 1px 0 rgba(255,255,255,.04);backdrop-filter:blur(16px);padding:18px;display:grid;grid-template-columns:1fr auto;gap:16px;align-items:center;color:#fff;font-family:Geist,system-ui,-apple-system,BlinkMacSystemFont,sans-serif}",
      ".consent-notice::before{content:\"\";position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(circle,rgba(255,255,255,.18) 1px,transparent 1.45px);background-size:16px 16px;opacity:.1;-webkit-mask-image:radial-gradient(ellipse at 50% 10%,#000 0%,rgba(0,0,0,.68) 32%,transparent 72%);mask-image:radial-gradient(ellipse at 50% 10%,#000 0%,rgba(0,0,0,.68) 32%,transparent 72%)}",
      ".consent-notice__content,.consent-notice__actions{position:relative;z-index:1}",
      ".consent-notice__content{display:block}",
      ".consent-notice__text{color:#b0b0b0;font-size:14px;font-weight:500;letter-spacing:-.14px;line-height:145%;margin:0}",
      ".consent-notice__actions{display:flex;gap:8px;align-items:center}",
      ".consent-notice__button{height:40px;padding:0 16px;border:1px solid rgba(255,255,255,.14);border-radius:0;font:700 13px/1 Geist,system-ui,-apple-system,BlinkMacSystemFont,sans-serif;cursor:pointer;white-space:nowrap}",
      ".consent-notice__button--decline{background:rgba(255,255,255,.04);color:#fff}",
      ".consent-notice__button--accept{background:#fff;color:#0e0e0e;border-color:#fff}",
      "@media (max-width:767px){.consent-notice{bottom:8px;width:calc(100vw - 16px);grid-template-columns:1fr;gap:10px;padding:12px}.consent-notice__text{font-size:12px;line-height:1.4}.consent-notice__actions{display:grid;grid-template-columns:1fr 1fr}.consent-notice__button{width:100%;height:36px}}",
    ].join("");
    document.head.appendChild(style);
  }

  function renderNotice() {
    if (document.getElementById("the-skill-consent")) return;

    injectStyles();

    var copy = getCopy();
    var notice = document.createElement("div");
    notice.id = "the-skill-consent";
    notice.className = "consent-notice";
    notice.setAttribute("role", "dialog");
    notice.setAttribute("aria-label", copy.label);
    notice.innerHTML =
      '<div class="consent-notice__content">' +
        '<p class="consent-notice__text">' + copy.text + "</p>" +
      "</div>" +
      '<div class="consent-notice__actions">' +
        '<button class="consent-notice__button consent-notice__button--accept" type="button" data-consent-accept>' + copy.accept + "</button>" +
        '<button class="consent-notice__button consent-notice__button--decline" type="button" data-consent-decline>' + copy.decline + "</button>" +
      "</div>";

    notice.querySelector("[data-consent-accept]").addEventListener("click", function () {
      setStoredConsent("accepted");
      loadAnalytics();
      notice.remove();
    });

    notice.querySelector("[data-consent-decline]").addEventListener("click", function () {
      setStoredConsent("declined");
      notice.remove();
    });

    document.body.appendChild(notice);
  }

  function updateNoticeCopy() {
    var notice = document.getElementById("the-skill-consent");
    if (!notice) return;

    var copy = getCopy();
    var text = notice.querySelector(".consent-notice__text");
    var accept = notice.querySelector("[data-consent-accept]");
    var decline = notice.querySelector("[data-consent-decline]");

    notice.setAttribute("aria-label", copy.label);
    if (text) text.textContent = copy.text;
    if (accept) accept.textContent = copy.accept;
    if (decline) decline.textContent = copy.decline;
  }

  document.addEventListener("click", function (event) {
    var target = event.target;
    if (!target || !target.closest || !target.closest("[data-lang]")) return;

    window.setTimeout(updateNoticeCopy, 0);
  });

  window.addEventListener("storage", function (event) {
    if (event.key === "theSkillLanguage") updateNoticeCopy();
  });

  window.theSkillAnalytics = {
    grant: function () {
      setStoredConsent("accepted");
      loadAnalytics();
      var notice = document.getElementById("the-skill-consent");
      if (notice) notice.remove();
    },
    reset: function () {
      try {
        window.localStorage.removeItem(consentKey);
      } catch (error) {
        // Ignore storage failures.
      }
      renderNotice();
    },
  };

  if (getStoredConsent() === "accepted") {
    loadAnalytics();
    return;
  }

  if (getStoredConsent() === "declined") return;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderNotice);
  } else {
    renderNotice();
  }
})();
