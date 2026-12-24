/* THE SKILL manuals («методички»).
 *
 * Parts, for transfer:
 *   A. article behaviour - step analyses, switches, markup toggle, links, quiz.
 *      Delegated from document, so articles inserted later just work.
 *   B. chart viewer       - zoom, pan, reset.
 *   C. popup              - opens over the current page from any link to
 *                           /system/technical/1#manual or /2#manual.
 * Set window.SKILL_MANUAL_ROOT before this script to serve the articles, images and
 * PDFs from another place (default: the site root).
 */
(function () {
  "use strict";
  if (window.SkillManual) return;

  var ROOT = window.SKILL_MANUAL_ROOT || "";
  var MANUALS = {
    "1": { dir: "/system/technical/block1/", ru: "Тренд и коррекция", ua: "Тренд і корекція" },
    "2": { dir: "/system/technical/block2/", ru: "Боковой диапазон", ua: "Боковий діапазон" }
  };
  var UI = {
    ru: { close: "Закрыть", toc: "Содержание", loading: "Загружаем методичку…", error: "Не получилось загрузить методичку.", page: "Открыть на странице урока", zoom: "Увеличенный график", plus: "Крупнее", minus: "Мельче", reset: "Сброс" },
    ua: { close: "Закрити", toc: "Зміст", loading: "Завантажуємо методичку…", error: "Не вдалося завантажити методичку.", page: "Відкрити на сторінці уроку", zoom: "Збільшений графік", plus: "Більше", minus: "Менше", reset: "Скинути" }
  };
  var CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  function lang() { return document.documentElement.lang === "uk" ? "ua" : "ru"; }
  function all(node, selector) { return Array.prototype.slice.call(node.querySelectorAll(selector)); }
  function behavior() { return reduce.matches ? "auto" : "smooth"; }

  /* ---------------- A. article behaviour ---------------- */

  function scrollToEl(el, instant) {
    var scroller = el.closest(".mn-scroll");
    var how = instant ? "auto" : behavior();
    if (scroller) {
      var top = el.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 12;
      scroller.scrollTo({ top: top, behavior: how });
    } else {
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 96, behavior: how });
    }
  }

  function setStep(study, step) {
    all(study, "[data-step]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.step === step)); });
    all(study, "[data-k]").forEach(function (m) { m.classList.toggle("is-on", m.dataset.k === step); });
    all(study, "[data-for]").forEach(function (s) { s.classList.toggle("is-off", s.dataset.for !== step); });
  }

  function setCase(sw, key) {
    var tabs = sw.querySelector(":scope > .mm-tabs");
    var panes = sw.querySelector(":scope > .mm-panes");
    Array.prototype.forEach.call(tabs.children, function (t) {
      var on = t.dataset.case === key;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
    Array.prototype.forEach.call(panes.children, function (p) {
      var on = p.dataset.pane === key;
      p.classList.toggle("is-off", !on);
      p.inert = !on;
    });
  }

  function refreshQuiz(quiz) {
    var items = all(quiz, ".m-q");
    var total = items.length;
    var done = items.filter(function (q) { return q.hasAttribute("data-done"); });
    var right = done.filter(function (q) { return q.dataset.right === "1"; }).length;
    quiz.querySelector("[data-quiz-answered]").textContent = done.length;
    quiz.querySelector("[data-quiz-right]").textContent = right;
    quiz.querySelector("[data-quiz-fill]").style.width = (done.length / total * 100) + "%";
    var result = quiz.querySelector(".m-quiz__result");
    if (done.length < total) { result.hidden = true; return false; }
    var tier = right >= total - 1 ? "high" : right >= Math.ceil(total * 0.6) ? "mid" : "low";
    quiz.querySelector("[data-quiz-score]").textContent = right;
    all(result, "[data-tier]").forEach(function (n) { n.hidden = n.dataset.tier !== tier; });
    var missed = items.map(function (q, i) { return q.dataset.right === "1" ? 0 : i + 1; }).filter(Boolean);
    quiz.querySelector("[data-quiz-missed]").textContent = missed.length ? quiz.dataset.missed + " " + missed.join(" / ") : quiz.dataset.clean;
    result.hidden = false;
    return true;
  }

  function answer(button) {
    var item = button.closest(".m-q");
    var quiz = button.closest("[data-quiz]");
    if (!item || !quiz || item.hasAttribute("data-done")) return;
    var options = all(item, ".m-opt");
    var picked = options.indexOf(button);
    var correct = Number(item.dataset.correct);
    var right = picked === correct;
    item.setAttribute("data-done", "");
    item.dataset.right = right ? "1" : "0";
    options.forEach(function (option, i) {
      if (i === correct) { option.classList.add("is-correct"); option.querySelector(".m-opt__mark").innerHTML = CHECK; }
      else if (i === picked) { option.classList.add("is-wrong"); option.querySelector(".m-opt__mark").innerHTML = CROSS; }
      option.setAttribute("aria-disabled", "true");
    });
    var why = item.querySelector(".m-q__why");
    why.textContent = "";
    var strong = document.createElement("strong");
    strong.textContent = right ? quiz.dataset.ok : quiz.dataset.bad;
    why.append(strong, " " + why.dataset.why);
    why.hidden = false;
    var link = item.querySelector(".mm-go--q");
    if (link) link.hidden = false;
    if (refreshQuiz(quiz)) scrollToEl(quiz.querySelector(".m-quiz__result"));
  }

  function restart(quiz) {
    all(quiz, ".m-q").forEach(function (item) {
      item.removeAttribute("data-done");
      delete item.dataset.right;
      item.querySelector(".m-q__why").hidden = true;
      var link = item.querySelector(".mm-go--q");
      if (link) link.hidden = true;
      all(item, ".m-opt").forEach(function (option, i) {
        option.classList.remove("is-correct", "is-wrong");
        option.removeAttribute("aria-disabled");
        option.querySelector(".m-opt__mark").textContent = "ABCD"[i];
      });
    });
    refreshQuiz(quiz);
    scrollToEl(quiz, true);
  }

  // bring a freshly inserted article into its starting state
  function enhance(container) {
    var articles = container.matches && container.matches(".technical-manual") ? [container] : all(container, ".technical-manual");
    articles.forEach(function (article) {
      if (ROOT) all(article, 'img[src^="/"], a[download][href^="/"]').forEach(function (n) {
        var attr = n.tagName === "IMG" ? "src" : "href";
        n.setAttribute(attr, ROOT + n.getAttribute(attr));
      });
      all(article, "[data-study]").forEach(function (s) { setStep(s, "1"); });
      all(article, ".mm-panes > .is-off").forEach(function (p) { p.inert = true; });
    });
  }

  document.addEventListener("click", function (event) {
    var target = event.target;
    var article = target.closest && target.closest(".technical-manual");
    if (!article) return;
    var el;
    if ((el = target.closest("[data-step]"))) return setStep(el.closest("[data-study]"), el.dataset.step);
    if ((el = target.closest("[data-case]"))) return setCase(el.closest("[data-switch]"), el.dataset.case);
    if ((el = target.closest(".mm-marktoggle"))) {
      var off = el.closest("figure").classList.toggle("is-nomark");
      return el.setAttribute("aria-pressed", String(!off));
    }
    if ((el = target.closest("[data-go]"))) {
      var chapter = article.querySelector("#" + el.dataset.go);
      if (!chapter) return;
      var main = chapter.querySelector(".mm-main");
      if (main && el.dataset.goCase) setCase(main, el.dataset.goCase);
      return scrollToEl(chapter);
    }
    if ((el = target.closest(".m-opt"))) return answer(el);
    if ((el = target.closest("[data-quiz-restart]"))) return restart(el.closest("[data-quiz]"));
    if ((el = target.closest("[data-zoom]"))) return openZoom(el);
    if ((el = target.closest(".mm-zoom"))) return openZoom(el.closest("figure").querySelector("[data-zoom]"), el);
  });

  document.addEventListener("keydown", function (event) {
    var tab = event.target.closest && event.target.closest('.technical-manual [role="tab"]');
    if (!tab) return;
    var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    var tabs = Array.prototype.slice.call(tab.parentNode.children);
    var next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length];
    setCase(tab.closest("[data-switch]"), next.dataset.case);
    next.focus();
  });

  /* ---------------- B. chart viewer ---------------- */

  var viewer, stage, pic, view = { s: 1, x: 0, y: 0, w: 0, h: 0, max: 4 }, viewerFrom;
  var pointers = new Map(), gesture = null;

  function buildViewer() {
    var t = UI[lang()];
    if (!viewer) {
      viewer = document.createElement("dialog");
      viewer.className = "mn-zoom";
      viewer.innerHTML = '<div class="mn-zoom__bar"><button type="button" data-z="out">−</button><button type="button" data-z="in">+</button><button type="button" data-z="reset"></button><button type="button" data-z="close"></button></div><div class="mn-zoom__stage"><div class="mn-zoom__pic"></div></div>';
      document.body.appendChild(viewer);
      stage = viewer.querySelector(".mn-zoom__stage");
      pic = viewer.querySelector(".mn-zoom__pic");
      viewer.querySelector(".mn-zoom__bar").addEventListener("click", function (e) {
        var b = e.target.closest("[data-z]");
        if (!b) return;
        if (b.dataset.z === "close") viewer.close();
        else if (b.dataset.z === "reset") fit();
        else zoomAt(view.s * (b.dataset.z === "in" ? 1.5 : 1 / 1.5), 0, 0);
      });
      viewer.addEventListener("close", function () {
        pointers.clear(); gesture = null;
        if (!document.querySelector("dialog.mn[open]")) document.documentElement.classList.remove("mn-lock");
        if (viewerFrom && viewerFrom.isConnected) viewerFrom.focus({ preventScroll: true });
      });
      viewer.addEventListener("keydown", function (e) {
        var pan = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
        if (e.key === "+" || e.key === "=") zoomAt(view.s * 1.4, 0, 0);
        else if (e.key === "-") zoomAt(view.s / 1.4, 0, 0);
        else if (e.key === "0") fit();
        else if (pan) { view.x += pan[0]; view.y += pan[1]; apply(); }
        else return;
        e.preventDefault();
      });
      stage.addEventListener("wheel", function (e) {
        e.preventDefault();
        var p = local(e);
        zoomAt(view.s * Math.exp(-e.deltaY * 0.0016), p.x, p.y);
      }, { passive: false });
      stage.addEventListener("dblclick", function (e) {
        var p = local(e);
        if (view.s > 1.05) fit(); else zoomAt(2.5, p.x, p.y);
      });
      stage.addEventListener("pointerdown", function (e) {
        stage.setPointerCapture(e.pointerId);
        pointers.set(e.pointerId, local(e));
        gesture = null;
      });
      stage.addEventListener("pointermove", function (e) {
        if (!pointers.has(e.pointerId)) return;
        var before = pointers.get(e.pointerId), now = local(e);
        pointers.set(e.pointerId, now);
        var list = Array.from(pointers.values());
        if (list.length === 1) { view.x += now.x - before.x; view.y += now.y - before.y; apply(); return; }
        var mid = { x: (list[0].x + list[1].x) / 2, y: (list[0].y + list[1].y) / 2 };
        var dist = Math.hypot(list[0].x - list[1].x, list[0].y - list[1].y);
        if (gesture) {
          view.x += mid.x - gesture.x; view.y += mid.y - gesture.y;
          zoomAt(view.s * dist / gesture.d, mid.x, mid.y);
        }
        gesture = { x: mid.x, y: mid.y, d: dist };
      });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (name) {
        stage.addEventListener(name, function (e) { pointers.delete(e.pointerId); gesture = null; });
      });
      window.addEventListener("resize", function () { if (viewer.open) fit(); });
    }
    viewer.setAttribute("aria-label", t.zoom);
    viewer.querySelector('[data-z="in"]').setAttribute("aria-label", t.plus);
    viewer.querySelector('[data-z="out"]').setAttribute("aria-label", t.minus);
    viewer.querySelector('[data-z="reset"]').textContent = t.reset;
    viewer.querySelector('[data-z="close"]').textContent = t.close;
  }

  function local(e) {
    var r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
  }

  function apply() {
    var mx = Math.max(0, (view.w * view.s - stage.clientWidth) / 2);
    var my = Math.max(0, (view.h * view.s - stage.clientHeight) / 2);
    view.x = Math.min(mx, Math.max(-mx, view.x));
    view.y = Math.min(my, Math.max(-my, view.y));
    pic.style.transform = "translate(-50%,-50%) translate(" + view.x + "px," + view.y + "px) scale(" + view.s + ")";
    pic.style.setProperty("--inv", 1 / view.s);
  }

  function zoomAt(scale, cx, cy) {
    var next = Math.min(view.max, Math.max(1, scale));
    view.x = cx - (cx - view.x) * (next / view.s);
    view.y = cy - (cy - view.y) * (next / view.s);
    view.s = next;
    apply();
  }

  function fit() {
    var img = pic.querySelector("img");
    var iw = Number(img.getAttribute("width")), ih = Number(img.getAttribute("height"));
    var k = Math.min(stage.clientWidth / iw, stage.clientHeight / ih);
    view.w = iw * k; view.h = ih * k;
    view.max = Math.max(5, 1.5 / k);
    view.s = 1; view.x = 0; view.y = 0;
    pic.style.width = view.w + "px";
    pic.style.height = view.h + "px";
    apply();
  }

  function openZoom(frame, from) {
    if (typeof HTMLDialogElement === "undefined") return;
    buildViewer();
    var source = frame.querySelector("img");
    var img = source.cloneNode();
    img.removeAttribute("loading");
    pic.textContent = "";
    pic.appendChild(img);
    var figure = frame.closest("figure");
    if (!figure.classList.contains("is-nomark")) {
      all(frame.querySelector(".mm-canvas") || frame, ":scope > .mm-mark, :scope > .mm-pin").forEach(function (n) { pic.appendChild(n.cloneNode(true)); });
    }
    pic.classList.toggle("is-study", !!frame.closest("[data-study]"));
    viewerFrom = from || frame.closest("figure").querySelector(".mm-zoom");
    document.documentElement.classList.add("mn-lock");
    viewer.showModal();
    fit();
  }

  /* ---------------- C. popup ---------------- */

  var dlg, scroller, toc, bar, current = null, opener = null, pageY = 0;
  var docs = new Map();

  function build() {
    dlg = document.createElement("dialog");
    dlg.className = "mn";
    dlg.setAttribute("aria-labelledby", "mn-title");
    dlg.innerHTML = '<div class="mn-win"><header class="mn-bar"><p class="mn-bar__id"><span></span><b id="mn-title"></b></p>' +
      '<button type="button" class="mn-tocbtn" aria-expanded="false" aria-controls="mn-toc"></button>' +
      '<button type="button" class="mn-close"><em style="font-style:normal"></em><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<i class="mn-progress" aria-hidden="true"></i></header>' +
      '<div class="mn-body"><nav class="mn-toc" id="mn-toc"></nav><div class="mn-scroll" tabindex="0"></div></div></div>';
    document.body.appendChild(dlg);
    scroller = dlg.querySelector(".mn-scroll");
    toc = dlg.querySelector(".mn-toc");
    bar = dlg.querySelector(".mn-progress");
    var tocButton = dlg.querySelector(".mn-tocbtn");

    function showToc(on) {
      dlg.classList.toggle("is-toc", on);
      tocButton.setAttribute("aria-expanded", String(on));
    }
    tocButton.addEventListener("click", function () { showToc(!dlg.classList.contains("is-toc")); });
    toc.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var chapter = scroller.querySelector("#" + b.dataset.id);
      showToc(false);
      if (chapter) scrollToEl(chapter);
    });
    scroller.addEventListener("click", function () { if (dlg.classList.contains("is-toc")) showToc(false); });
    dlg.querySelector(".mn-close").addEventListener("click", function () { dlg.close(); });
    var downOnShade = false;
    dlg.addEventListener("pointerdown", function (e) { downOnShade = e.target === dlg; });
    dlg.addEventListener("click", function (e) { if (downOnShade && e.target === dlg) dlg.close(); });
    dlg.addEventListener("cancel", function (e) {
      if (dlg.classList.contains("is-toc")) { e.preventDefault(); showToc(false); tocButton.focus(); }
    });
    dlg.addEventListener("close", function () {
      showToc(false);
      current = null;
      document.documentElement.classList.remove("mn-lock");
      if (Math.abs(window.scrollY - pageY) > 1) window.scrollTo({ top: pageY, behavior: "instant" });
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    });
    var waiting = false;
    scroller.addEventListener("scroll", function () {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(function () { waiting = false; track(); });
    }, { passive: true });
    // content changes height when a chart loads, a case switches or the quiz opens
    if (window.ResizeObserver) dlg.observer = new ResizeObserver(function () { track(); });
  }

  function track() {
    if (!dlg.open) return;
    var doc = current && docs.get(current);
    if (doc && doc.el.isConnected) doc.top = scroller.scrollTop;
    var max = scroller.scrollHeight - scroller.clientHeight;
    bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, scroller.scrollTop / max) : 0) + ")";
    var line = scroller.getBoundingClientRect().top + scroller.clientHeight * 0.3;
    var chapters = all(scroller, ".mm-ch");
    var active = 0;
    chapters.forEach(function (c, i) { if (c.getBoundingClientRect().top <= line) active = i; });
    if (max > 0 && scroller.scrollTop >= max - 2) active = chapters.length - 1;
    all(toc, "button").forEach(function (b, i) { b.setAttribute("aria-current", String(i === active)); });
  }

  function fillToc(article) {
    toc.textContent = "";
    all(article, ".mm-ch").forEach(function (c, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.dataset.id = c.id;
      var no = document.createElement("span");
      no.textContent = (i < 9 ? "0" : "") + (i + 1);
      b.append(no, c.dataset.toc, document.createElement("i"));
      toc.appendChild(b);
    });
  }

  function fetchDoc(n, language) {
    var key = n + language;
    if (docs.has(key)) return Promise.resolve(docs.get(key));
    var url = ROOT + MANUALS[n].dir + (language === "ua" ? "method.ua.html" : "method.html");
    return fetch(url, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (html) {
      if (docs.has(key)) return docs.get(key);
      var el = document.createElement("div");
      el.className = "mn-doc";
      el.innerHTML = html;
      if (!el.querySelector(".technical-manual")) throw new Error("not a manual");
      enhance(el);
      var doc = { el: el, top: 0 };
      docs.set(key, doc);
      return doc;
    });
  }

  function state(text, href, linkText) {
    var box = document.createElement("div");
    box.className = "mn-doc";
    var p = document.createElement("p");
    p.className = "mn-state";
    p.setAttribute("role", "status");
    p.textContent = text + " ";
    if (href) { var a = document.createElement("a"); a.href = href; a.textContent = linkText; p.appendChild(a); }
    box.appendChild(p);
    scroller.replaceChildren(box);
  }

  function open(n, from) {
    n = String(n);
    if (!MANUALS[n]) return;
    if (!dlg) build();
    var language = lang(), t = UI[language], key = n + language;
    opener = from || document.activeElement;
    pageY = window.scrollY;
    current = key;
    dlg.querySelector(".mn-bar__id span").textContent = "THE SKILL / 0" + n;
    dlg.querySelector("#mn-title").textContent = MANUALS[n][language];
    dlg.querySelector(".mn-tocbtn").textContent = t.toc;
    dlg.querySelector(".mn-close em").textContent = t.close;
    dlg.querySelector(".mn-close").setAttribute("aria-label", t.close);
    toc.setAttribute("aria-label", t.toc);
    toc.textContent = "";
    bar.style.transform = "scaleX(0)";
    if (!docs.has(key)) state(t.loading);
    document.documentElement.classList.add("mn-lock");
    dlg.showModal();
    scroller.focus({ preventScroll: true });
    fetchDoc(n, language).then(function (doc) {
      if (current !== key) return;
      scroller.replaceChildren(doc.el);
      fillToc(doc.el);
      scroller.scrollTop = doc.top;
      if (dlg.observer) { dlg.observer.disconnect(); dlg.observer.observe(doc.el); }
      track();
    }).catch(function () {
      if (current === key) state(t.error, "/system/technical/" + n + "#manual", t.page);
    });
  }

  var LINK = /^\/system\/technical\/([12])#manual$/;
  document.addEventListener("click", function (event) {
    var a = event.target.closest && event.target.closest("a[href]");
    if (!a) return;
    var found = LINK.exec(a.getAttribute("href"));
    if (!found) return;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (typeof HTMLDialogElement === "undefined") return;    // old browser: follow the link
    event.preventDefault();
    open(found[1], a);
  });
  all(document, "a[href]").forEach(function (a) {
    if (LINK.test(a.getAttribute("href"))) a.setAttribute("aria-haspopup", "dialog");
  });

  window.SkillManual = { open: open, enhance: enhance };
})();
