(function () {
  const languageKey = "theSkillLanguage";

  const translations = {
    ru: {
      text: "Простая система и жёсткие требования к себе. Свинг-трейдинг, которому можно научиться.",
      navigation: "Навигация",
      philosophy: "Философия",
      methodology: "Торговый подход",
      products: "Продукты",
      stats: "Статистика",
      account: "Личный кабинет",
      contacts: "Контакты",
      bot: "Telegram Bot",
      manager: "Менеджер",
      socials: "Социальные сети",
      rights: "All rights reserved.",
      motto: "Build the skill."
    },
    ua: {
      text: "Проста система та жорсткі вимоги до себе. Свінг-трейдинг, якого можна навчитися.",
      navigation: "Навігація",
      philosophy: "Філософія",
      methodology: "Торговий підхід",
      products: "Продукти",
      stats: "Статистика",
      account: "Особистий кабінет",
      contacts: "Контакти",
      bot: "Telegram Bot",
      manager: "Менеджер",
      socials: "Соціальні мережі",
      rights: "All rights reserved.",
      motto: "Build the skill."
    }
  };

  function getLanguage() {
    const lang = localStorage.getItem(languageKey);
    return translations[lang] ? lang : "ru";
  }

  function footerTemplate() {
    const t = translations[getLanguage()];

    return `
      <footer class="site-footer">
        <div class="site-footer__container">
          <div class="site-footer__inner">
            <div>
              <div class="site-footer__title"><img src="/v2/shared/media/brand/logo-white.svg?v=3" alt="THE SKILL" width="464" height="100"></div>
              <p class="site-footer__text">${t.text}</p>
            </div>

            <div class="site-footer__nav">
              <div class="site-footer__col">
                <span class="site-footer__col-title">${t.navigation}</span>
                <a class="site-footer__link" href="/v2/#philosophy">${t.philosophy}</a>
                <a class="site-footer__link" href="/v2/methodology">${t.methodology}</a>
                <a class="site-footer__link" href="/v2/products">${t.products}</a>
                <a class="site-footer__link" href="/v2/stats">${t.stats}</a>
                <a class="site-footer__link" href="/v2/account">${t.account}</a>
              </div>

              <div class="site-footer__col">
                <span class="site-footer__col-title">${t.contacts}</span>
                <a class="site-footer__link" href="https://t.me/SkillEntryBot" target="_blank" rel="noopener">${t.bot}</a>
                <a class="site-footer__link" href="https://t.me/cortezskill" target="_blank" rel="noopener">${t.manager}</a>
              </div>

              <div class="site-footer__col">
                <span class="site-footer__col-title">${t.socials}</span>
                <a class="site-footer__link" href="https://www.instagram.com/hadiukov?igsh=MTdtZmp4MmtxdzF2dw==" target="_blank" rel="noopener">Instagram</a>
                <a class="site-footer__link" href="https://t.me/hadiukov" target="_blank" rel="noopener">Telegram</a>
                <a class="site-footer__link" href="https://www.youtube.com/@hadiukov.trading" target="_blank" rel="noopener">YouTube · Trading</a>
                <a class="site-footer__link" href="https://www.youtube.com/@hadiukovv" target="_blank" rel="noopener">YouTube · Live</a>
              </div>
            </div>
          </div>

          <div class="site-footer__bottom">
            <span>© ${new Date().getFullYear()} THE SKILL. ${t.rights}</span>
            <span>${t.motto}</span>
          </div>
        </div>
      </footer>
    `;
  }

  function renderFooter() {
    const mount = document.querySelector("[data-site-footer]");
    if (!mount) return;

    mount.innerHTML = footerTemplate();
  }

  function bindLanguageRefresh() {
    document.querySelectorAll("[data-lang]").forEach(button => {
      button.addEventListener("click", () => {
        window.setTimeout(renderFooter, 0);
      });
    });
  }

  renderFooter();
  bindLanguageRefresh();
})();
