// /stats on phones (Statistics Mobile V1): the curve with its full-screen view, the period bars,
// the latest trades and the "about the data" note. No figures of its own: everything comes from
// window.SKILL_STATS, the list and sums the page works out for the desktop.
(function () {
  const S = window.SKILL_STATS;
  if (!S) return;
  const phone = window.matchMedia("(max-width: 767px)");
  const $ = id => document.getElementById(id);
  const MINUS = "\u2212";
  const pct = (r) => r * S.RISK;
  const near0 = v => Math.abs(v) < 0.0004;
  const signed = (v, d) => (near0(v) ? "" : v > 0 ? "+" : MINUS) + Math.abs(v).toFixed(d);
  const ua = () => S.lang() === "ua";
  const TXT = {
    ru: {
      start: "СТАРТ", trade: "СДЕЛКА", lastTrade: "ПОСЛ. СДЕЛКА", updated: "ОБНОВЛЕНО", be: "Б/У", close: "Закрыть", metric: "Показатель",
      months: ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"],
      noTrades: "сделок не было", quarter: "квартал", bars: "Доходность по периодам, %", arrows: "Стрелки влево и вправо: переход по сделкам.",
      fsHint: "График: два пальца меняют масштаб и двигают, касание показывает точку."
    },
    ua: {
      start: "СТАРТ", trade: "УГОДА", lastTrade: "ОСТ. УГОДА", updated: "ОНОВЛЕНО", be: "Б/З", close: "Закрити", metric: "Показник",
      months: ["січень", "лютий", "березень", "квітень", "травень", "червень", "липень", "серпень", "вересень", "жовтень", "листопад", "грудень"],
      noTrades: "угод не було", quarter: "квартал", bars: "Дохідність по періодах, %", arrows: "Стрілки вліво і вправо: перехід по угодах.",
      fsHint: "Графік: два пальці змінюють масштаб і рухають, дотик показує точку."
    }
  };
  const T = () => TXT[ua() ? "ua" : "ru"];

  /* ================= the series behind the curve ================= */
  // the equity curve is always shown; "Просадка" adds its own chart under it, as on the computer
  function model(under) {
    const s = S.summary(S.trades);
    const byDate = S.state.axis === "date";
    const pts = [{ time: s.curve[0].t.time, t: s.curve[0].t, i: 0, v: 0, total: 0 }].concat(
      s.curve.map((c, i) => ({ time: c.t.time, t: c.t, i: i + 1, v: pct(under ? c.under : c.total), total: pct(c.total) })));
    const vals = pts.map(p => p.v);

    // value scale
    const step = span => {
      const raw = span / 5, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
      return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
    };
    let lo = Math.min(0, ...vals), hi = Math.max(0, ...vals), bottom = 100;
    if (hi - lo < 1) { if (under) lo = hi - 1; else hi = lo + 1; }
    const st = step(hi - lo);
    if (under) { lo = Math.floor(lo / st + 1e-9) * st; hi = 0; }
    else {
      hi = Math.ceil(hi / st - 1e-9) * st;
      // a small dip under zero fits into the margin below the zero line
      if (-lo * (96.29 - 3.5) / hi <= 3.5) { lo = 0; bottom = 96.29; } else lo = Math.floor(lo / st + 1e-9) * st;
    }
    const y = v => 3.5 + (hi - v) / (hi - lo) * (bottom - 3.5);
    const ylines = [];
    for (let v = lo; v <= hi + st / 2; v += st) ylines.push({ v, y: y(v), zero: Math.abs(v) < st / 2 });

    // across: months on a date scale, or trade numbers
    const ticks = [];
    let x;
    if (byDate) {
      const a = new Date(pts[0].time), b = new Date(pts[pts.length - 1].time);
      const t0 = Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), 1), t1 = Date.UTC(b.getUTCFullYear(), b.getUTCMonth() + 1, 1);
      x = p => (p.time - t0) / (t1 - t0) * 100;
      const span = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth() + 1;
      const every = [1, 2, 3, 6, 12, 24, 36, 60].find(k => span / k <= 3.5) || 120;
      for (let m = 0; m < span; m += every) {
        const at = Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + m, 1);
        const pos = (at - t0) / (t1 - t0) * 100;
        if (pos < 76) ticks.push({ x: pos, text: S.monthYear(at) });
      }
      ticks.push({ x: 100, text: S.monthYear(pts[pts.length - 1].time), end: true });
    } else {
      const n = pts.length - 1;
      x = p => p.i / n * 100;
      const every = [1, 2, 5, 10, 20, 25, 40, 50, 100, 200, 250, 500, 1000].find(k => n / k <= 4.5) || 2000;
      for (let v = 0; v < n - every * 0.6; v += every) ticks.push({ x: v / n * 100, text: "#" + (v || 1) });
      ticks.push({ x: 100, text: "#" + n, end: true });
    }
    pts.forEach(p => { p.x = x(p); p.y = y(p.v); });
    const dd = s.dd > 0.0004 ? { from: pts[s.ddFrom], to: pts[s.ddTo], value: pct(s.dd), top: y(pts[s.ddFrom].total), end: y(pts[s.ddTo].total) } : null;
    return { pts, ylines, ticks, under, byDate, zero: y(0), bottom, dd };
  }

  function svg(m, viewX, viewW) {
    const colour = m.under ? "#C9806E" : "#D3BFA8";
    const nss = 'vector-effect="non-scaling-stroke"';
    const line = m.pts.map(p => `${p.x.toFixed(3)},${p.y.toFixed(3)}`).join(" ");
    const last = m.pts[m.pts.length - 1];
    let g = m.ylines.map(l => `<line x1="0" x2="100" y1="${l.y.toFixed(2)}" y2="${l.y.toFixed(2)}" stroke="#fff" stroke-opacity="${l.zero ? 0.28 : 0.07}" ${nss}/>`).join("");
    g += m.ticks.filter(t => !t.end).map(t => `<line x1="${t.x.toFixed(2)}" x2="${t.x.toFixed(2)}" y1="3.5" y2="${m.bottom}" stroke="#fff" stroke-opacity="0.07" ${nss}/>`).join("");
    g += `<polygon points="${m.pts[0].x.toFixed(3)},${m.zero.toFixed(3)} ${line} ${last.x.toFixed(3)},${m.zero.toFixed(3)}" fill="${colour}" fill-opacity="${m.under ? 0.1 : 0.07}"/>`;
    if (!m.under) g += `<line x1="0" x2="100" y1="${last.y.toFixed(2)}" y2="${last.y.toFixed(2)}" stroke="#D3BFA8" stroke-opacity="0.45" stroke-dasharray="4 4" ${nss}/>`;
    g += `<polyline points="${line}" fill="none" stroke="${colour}" stroke-width="1.6" stroke-linejoin="miter" stroke-miterlimit="3" ${nss}/>`;
    return `<svg class="plot" viewBox="${viewX} 0 ${viewW} 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">${g}</svg>`;
  }

  // the plates and markers over the drawing; "at" turns a position in the series into one in the window
  function marks(host, m, at) {
    host.querySelectorAll(".st-mark").forEach(el => el.remove());
    const add = (cls, style, html) => {
      const el = document.createElement("span");
      el.className = "st-mark " + cls;
      Object.assign(el.style, style);
      el.innerHTML = html || "";
      host.appendChild(el);
      return el;
    };
    const W = host.clientWidth, H = host.clientHeight, last = m.pts[m.pts.length - 1];
    const inside = v => v >= -0.5 && v <= 100.5;
    const plate = (x, y) => {
      const el = add("st-cpdd", {}, S.esc(`${S.words().maxdd} ${MINUS}${m.dd.value.toFixed(2)}%`));
      el.style.left = Math.max(0, Math.min(W - el.offsetWidth, x / 100 * W)) + "px";
      el.style.top = Math.min(H - 24, y) + "px";
    };
    if (m.dd) {
      const left = at(m.dd.from.x), right = at(m.dd.to.x);
      if (m.under) {
        if (inside(right)) {
          add("st-mk dd", { left: right + "%", top: m.dd.to.y + "%" }, "<i></i>");
          plate(right - 60 / W * 100, m.dd.to.y / 100 * H + 12 > H - 24 ? m.dd.to.y / 100 * H - 36 : m.dd.to.y / 100 * H + 12);
        }
      } else if (right > 0 && left < 100) {
        add("st-ddbox", { left: left + "%", width: (right - left) + "%", top: m.dd.top + "%", height: (m.dd.end - m.dd.top) + "%" });
        plate(left, m.dd.end / 100 * H + 6);
      }
    }
    if (!m.under && inside(at(last.x))) {
      add("st-mk", { left: at(last.x) + "%", top: last.y + "%" }, "<i></i>");
      const tag = add("st-cpend", {}, S.esc(`${signed(last.v, 1)}%`));
      tag.style.left = Math.max(0, at(last.x) / 100 * W - 17 - tag.offsetWidth) + "px";
      const y = last.y / 100 * H;
      tag.style.top = (y - 28 < 0 ? y + 4 : y - 28) + "px";
    }
  }

  // the line above the chart: which trade, when, how much
  function readout(box, p, m) {
    box.querySelector(".ro-n").textContent = p.i === 0 ? T().start : `${T().trade} #${p.t.no}`;
    box.querySelector(".ro-d").textContent = "· " + S.dmy(p.t.day);
    const value = box.querySelector(".ro-v");
    value.textContent = signed(p.v, 1) + "%";
    value.classList.toggle("ng", p.v < -0.0004);
  }
  const RO = '<div class="ro"><span class="ro-l"><span class="ro-n"></span><span class="ro-d"></span></span><span class="ro-v"></span></div>';
  const CUR = '<div class="st-cur" hidden><div class="cl"></div><div class="cd"></div></div>';

  function nearest(pts, x) {
    let lo = 0, hi = pts.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (pts[mid].x < x) lo = mid; else hi = mid; }
    return x - pts[lo].x <= pts[hi].x - x ? lo : hi;
  }
  function cursor(host, p, m, x) {
    const cur = host.querySelector(".st-cur");
    cur.hidden = false;
    cur.querySelector(".cl").style.left = x + "%";
    const dot = cur.querySelector(".cd");
    dot.style.left = x + "%"; dot.style.top = p.y + "%"; dot.style.background = m.under ? "#C9806E" : "#ffffff";
  }
  const yLabels = m => m.ylines.map(l => `<span style="top:${l.y.toFixed(2)}%">${l.v < -0.0004 ? MINUS : ""}${+Math.abs(l.v).toFixed(2)}</span>`).join("");

  /* ================= the curve in its card ================= */
  let chartAt = 0;
  function drawCurve() {
    const root = $("stPcv");
    const m = model(false), d = S.state.view === "drawdown" ? model(true) : null;
    const last = m.pts[m.pts.length - 1];
    const label = `${S.words().equity}: ${signed(last.v, 1)}%. ${T().arrows}`;
    const axis = `<div class="xa" aria-hidden="true">${m.ticks.map(t => `<span class="${t.end ? "r" : t.x < 1 ? "l" : ""}" style="left:${t.x.toFixed(2)}%">${t.text}</span>`).join("")}</div>`;
    root.innerHTML = RO +
      `<div class="cv-g"><div class="ya">${yLabels(m)}</div><div class="cv-p" tabindex="0" role="group" aria-label="${S.esc(label)}">${svg(m, 0, 100)}${CUR}</div>${d ? "" : axis}</div>` +
      (d ? `<div class="dd-h"><span>${S.esc(S.words().drawdown)}</span><b></b></div><div class="cv-g cv-dd"><div class="ya">${yLabels(d)}</div><div class="cv-p">${svg(d, 0, 100)}${CUR}</div>${axis}</div>` : "");
    const [plot, under] = root.querySelectorAll(".cv-p");
    marks(plot, m, v => v);
    plot.appendChild(plot.querySelector(".st-cur"));
    if (under) { marks(under, d, v => v); under.appendChild(under.querySelector(".st-cur")); }
    chartAt = m.pts.length - 1;
    const paint = (i, show) => {
      chartAt = i;
      readout(root, m.pts[i], m);
      if (show) cursor(plot, m.pts[i], m, m.pts[i].x); else plot.querySelector(".st-cur").hidden = true;
      if (!under) return;
      root.querySelector(".dd-h b").textContent = signed(d.pts[i].v, 1) + "%";
      if (show) cursor(under, d.pts[i], d, d.pts[i].x); else under.querySelector(".st-cur").hidden = true;
    };
    paint(chartAt, false);
    let down = false;
    [plot, under].filter(Boolean).forEach(area => {
      const pick = e => {
        const r = area.getBoundingClientRect();
        paint(nearest(m.pts, (e.clientX - r.left) / r.width * 100), true);
      };
      area.addEventListener("pointerdown", e => { down = true; pick(e); });
      area.addEventListener("pointermove", e => { if (down || e.pointerType === "mouse") pick(e); });
      area.addEventListener("pointerup", () => { down = false; });
      // the finger turned into a page scroll: back to the latest value
      area.addEventListener("pointercancel", () => { down = false; paint(m.pts.length - 1, false); });
      area.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") { down = false; paint(m.pts.length - 1, false); } });
    });
    plot.addEventListener("keydown", e => {
      const n = m.pts.length - 1;
      const next = { ArrowLeft: chartAt - 1, ArrowRight: chartAt + 1, Home: 0, End: n }[e.key];
      if (e.key === "Escape") return paint(n, false);
      if (next === undefined) return;
      e.preventDefault();
      paint(Math.max(0, Math.min(n, next)), true);
    });
  }

  /* ================= full screen ================= */
  const dialog = $("stFs");
  let fsDraw = null, saved = 0, savedWidth = 0;

  function openFull() {
    saved = window.scrollY; savedWidth = window.innerWidth;
    let v0 = 0, vw = 100, chosen = -1;
    dialog.innerHTML =
      `<div class="bar"><h2 id="stFsT">${S.esc(S.words().equity)}</h2><button type="button" class="x" aria-label="${T().close}"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="square"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>` +
      `<div class="tg" role="group" aria-label="${T().metric}">${["equity", "drawdown"].map(v => `<button type="button" data-view="${v}">${S.esc(v === "equity" ? (ua() ? "Дохідність" : "Доходность") : S.words().drawdown)}</button>`).join("")}</div>` +
      RO + `<div class="fs-g"><div class="ya"></div><div class="fs-p" tabindex="0" role="group" aria-label="${S.esc(T().fsHint)}"></div><div class="ya fs-dy"></div><div class="fs-d"></div><div class="xa" aria-hidden="true"></div></div>`;
    const plot = dialog.querySelector(".fs-p"), ya = dialog.querySelector(".ya"), xa = dialog.querySelector(".xa");
    const low = dialog.querySelector(".fs-d"), lowY = dialog.querySelector(".fs-dy");
    let m, d = null;
    const at = x => (x - v0) / vw * 100;
    const paint = () => {
      const i = chosen < 0 ? m.pts.length - 1 : chosen;
      readout(dialog, m.pts[i], m);
      const cur = plot.querySelector(".st-cur");
      const on = chosen >= 0 && at(m.pts[i].x) >= 0 && at(m.pts[i].x) <= 100;
      if (on) cursor(plot, m.pts[i], m, at(m.pts[i].x)); else cur.hidden = true;
      if (!d) return;
      if (on) cursor(low, d.pts[i], d, at(d.pts[i].x)); else low.querySelector(".st-cur").hidden = true;
    };
    const apply = () => {
      plot.querySelector("svg.plot").setAttribute("viewBox", `${v0.toFixed(3)} 0 ${vw.toFixed(3)} 100`);
      marks(plot, m, at);
      plot.appendChild(plot.querySelector(".st-cur"));
      if (d) {
        low.querySelector("svg.plot").setAttribute("viewBox", `${v0.toFixed(3)} 0 ${vw.toFixed(3)} 100`);
        marks(low, d, at);
        low.appendChild(low.querySelector(".st-cur"));
      }
      // four dates (or trade numbers) across the part on screen
      const label = p => m.byDate ? S.dmy(p.t.day).slice(0, 6) + p.t.day.slice(2, 4) : "#" + p.i;
      xa.innerHTML = [0, 0.34, 0.66, 1].map((f, k) => `<span class="${k === 0 ? "l" : k === 3 ? "r" : ""}" style="left:${f * 100}%">${label(m.pts[nearest(m.pts, v0 + f * vw)])}</span>`).join("");
      paint();
    };
    const build = () => {
      m = model(false);
      d = S.state.view === "drawdown" ? model(true) : null;
      plot.innerHTML = svg(m, v0, vw) + CUR;
      ya.innerHTML = yLabels(m);
      dialog.querySelector(".fs-g").classList.toggle("has-dd", !!d);
      low.innerHTML = d ? svg(d, v0, vw) + CUR : "";
      lowY.innerHTML = d ? yLabels(d) : "";
      dialog.querySelectorAll("[data-view]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.view === S.state.view)));
      apply();
    };
    fsDraw = build;

    const clamp = () => { vw = Math.min(100, Math.max(4, vw)); v0 = Math.min(100 - vw, Math.max(0, v0)); };
    const rel = cx => { const r = plot.getBoundingClientRect(); return (cx - r.left) / r.width; };
    const scrub = cx => { chosen = nearest(m.pts, v0 + rel(cx) * vw); paint(); };
    const fingers = new Map();
    let mode = null, sx = 0, sv0 = 0, lastX = 0, holding = 0, pinch = null;
    plot.onpointerdown = e => {
      try { plot.setPointerCapture(e.pointerId); } catch (_) {}
      fingers.set(e.pointerId, e.clientX);
      clearTimeout(holding);
      if (fingers.size === 1) {
        mode = null; sx = lastX = e.clientX; sv0 = v0;
        holding = setTimeout(() => { if (mode === null) { mode = "scrub"; scrub(lastX); } }, 260);
      } else if (fingers.size === 2) {
        const [a, b] = [...fingers.values()];
        mode = "pinch"; pinch = { d: Math.abs(a - b) || 1, mid: (a + b) / 2, v0, vw };
      }
    };
    plot.onpointermove = e => {
      if (!fingers.has(e.pointerId)) { if (e.pointerType === "mouse") scrub(e.clientX); return; }
      fingers.set(e.pointerId, e.clientX); lastX = e.clientX;
      if (mode === "pinch" && fingers.size >= 2) {
        const [a, b] = [...fingers.values()], d = Math.abs(a - b) || 1;
        const anchor = pinch.v0 + rel(pinch.mid) * pinch.vw;
        vw = pinch.vw * pinch.d / d; clamp(); v0 = anchor - rel((a + b) / 2) * vw; clamp(); apply();
        return;
      }
      if (mode === null && Math.abs(e.clientX - sx) > 6) { clearTimeout(holding); mode = vw < 99.9 ? "pan" : "scrub"; }
      if (mode === "pan") { v0 = sv0 - (e.clientX - sx) / plot.getBoundingClientRect().width * vw; clamp(); apply(); }
      else if (mode === "scrub") scrub(e.clientX);
    };
    plot.onpointerup = plot.onpointercancel = e => {
      clearTimeout(holding);
      if (e.type === "pointerup" && fingers.size === 1 && mode === null) scrub(e.clientX);
      fingers.delete(e.pointerId);
      if (!fingers.size) mode = null; else if (mode === "pinch") mode = "done";
    };
    plot.onwheel = e => {
      e.preventDefault();
      const f = rel(e.clientX), anchor = v0 + f * vw;
      vw *= e.deltaY > 0 ? 1.18 : 1 / 1.18; clamp(); v0 = anchor - f * vw; clamp(); apply();
    };
    plot.onkeydown = e => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        const i = chosen < 0 ? m.pts.length - 1 : chosen;
        chosen = Math.max(0, Math.min(m.pts.length - 1, i + (e.key === "ArrowLeft" ? -1 : 1)));
        if (m.pts[chosen].x < v0) v0 = m.pts[chosen].x;
        if (m.pts[chosen].x > v0 + vw) v0 = m.pts[chosen].x - vw;
        clamp(); apply();
      } else if (["+", "=", "-"].includes(e.key)) {
        e.preventDefault();
        const mid = v0 + vw / 2;
        vw *= e.key === "-" ? 1.25 : 0.8; clamp(); v0 = mid - vw / 2; clamp(); apply();
      }
    };
    dialog.querySelector(".x").onclick = () => dialog.close();
    // the same switch as on the page, so the card shows what the full screen showed
    dialog.querySelectorAll("[data-view]").forEach(b => b.onclick = () => {
      document.querySelector(`[data-switch="view"] [data-value="${b.dataset.view}"]`).click();
    });

    document.documentElement.classList.add("st-zlock");
    dialog.showModal();
    build();
    dialog.querySelector(".x").focus({ preventScroll: true });
  }

  dialog.addEventListener("close", () => {
    fsDraw = null;
    document.documentElement.classList.remove("st-zlock");
    const button = document.querySelector(".st-xp");
    if (window.innerWidth === savedWidth) window.scrollTo({ top: saved, behavior: "instant" });
    else document.querySelector(".st-curve").scrollIntoView({ block: "start", behavior: "instant" });
    button.focus({ preventScroll: true });
  });
  document.querySelector(".st-xp").addEventListener("click", openFull);

  /* ================= results by month (variant A) or quarter ================= */
  let selected = null;
  function drawBars() {
    const root = $("stPbars");
    const byMonth = S.state.by === "month";
    const groups = S.groups(S.trades);
    const values = groups.map(g => pct(g.r));
    // one scale for the whole history, so nothing changes height while swiping
    const up = Math.max(0, ...values), down = Math.max(0, ...values.map(v => -v));
    let scale = 150 / Math.max(up, 5), zero = 172;
    if (down * scale > 32) { scale = 168 / Math.max(up + down, 5); zero = 22 + up * scale; }

    const first = S.trades[0].day, firstSlot = +first.slice(0, 4) * 12 + (first.slice(5, 7) - 1);
    const cols = groups.map((g, i) => {
      const v = values[i];
      let bar, text, cls = "", top;
      if (near0(v)) { bar = `<span class="bar zr" style="top:${(zero - 1).toFixed(1)}px;height:2px"></span>`; text = "0.0"; cls = "zv"; top = zero - 19; }
      else if (v > 0) { const h = Math.max(1, v * scale); bar = `<span class="bar pos" style="top:${(zero - h).toFixed(1)}px;height:${h.toFixed(1)}px"></span>`; text = signed(v, 1); top = zero - h - 18; }
      else { const h = Math.max(2, -v * scale); bar = `<span class="bar neg" style="top:${zero.toFixed(1)}px;height:${h.toFixed(1)}px"></span>`; text = signed(v, 1); cls = "ng"; top = zero + h + 3; }
      // the label: month and year on two lines, or quarter and year
      let name, year, full;
      if (byMonth) {
        const slot = firstSlot + i;
        name = S.words().months[slot % 12];
        year = Math.floor(slot / 12);
        full = `${T().months[slot % 12]} ${year}`;
      } else {
        const [q, y] = g.full.split(" ");
        name = q; year = +y; full = `${y}, ${q.slice(1)} ${T().quarter}`;
      }
      const said = `${full}: ${near0(v) ? "0.0" : signed(v, 1)}%${g.n ? "" : ", " + T().noTrades}`;
      const inner = `${bar}<span class="bv ${cls}" style="top:${top.toFixed(1)}px">${text}</span><span class="ml"><b>${name}</b>'${String(year).slice(2)}</span>`;
      return byMonth
        ? `<button type="button" class="bc" data-i="${i}" aria-pressed="${selected === i}" aria-label="${said}">${inner}</button>`
        : `<div class="bc" role="listitem" aria-label="${said}">${inner}</div>`;
    }).join("");

    root.innerHTML = `<div class="bs" tabindex="0" role="group" aria-label="${T().bars}"><div class="bt ${byMonth ? "bm" : "bq"}"${byMonth ? "" : ' role="list"'}><span class="bz" aria-hidden="true" style="top:${zero.toFixed(1)}px"></span>${cols}</div></div>`;
    const scroller = root.querySelector(".bs"), track = root.querySelector(".bt");
    // as many whole months as fit at 34px or more each: nine at a 390px screen
    const width = scroller.clientWidth;
    if (width && byMonth) {
      // (a phone on its side has room for more of them)
      const count = width > 400 ? Math.floor(width / 38) : Math.max(5, Math.min(9, Math.floor(width / 34)));
      const step = width / count;
      track.style.setProperty("--step", step + "px");
      track.style.setProperty("--bar", Math.round(Math.min(19, step * 0.52)) + "px");
    }
    // the latest months are the ones people look for
    scroller.scrollLeft = scroller.scrollWidth;
    track.addEventListener("click", e => {
      const col = e.target.closest("button.bc");
      if (!col) return;
      selected = selected === +col.dataset.i ? null : +col.dataset.i;
      track.querySelectorAll("button.bc").forEach(c => c.setAttribute("aria-pressed", String(+c.dataset.i === selected)));
    });
  }

  /* ================= latest trades ================= */
  let shown = 7;
  const openRows = new Set();
  function drawTrades() {
    const list = S.trades.slice().reverse();
    $("stTl").innerHTML = list.slice(0, shown).map(t => {
      const v = pct(t.rr), k = near0(v) ? "b" : v > 0 ? "w" : "l";
      // one decimal, two only when the figure has them
      const digits = Math.abs(v * 10 - Math.round(v * 10)) > 1e-6 ? 2 : 1;
      const open = openRows.has(t.no);
      return `<li><button type="button" class="tr" data-no="${t.no}" aria-expanded="${open}" aria-controls="stT${t.no}">` +
        `<span class="as">${t.asset ? S.esc(t.asset) : "–"}</span>` +
        `<span class="dr">${t.dir ? (t.dir === "L" ? "LONG" : "SHORT") : "–"}</span>` +
        `<span class="ex ${k}">${k === "w" ? "TAKE" : k === "l" ? "STOP" : T().be}</span>` +
        `<span class="rr ${k}">${signed(v, digits)}%</span></button>` +
        `<div class="dt" id="stT${t.no}"${open ? "" : " hidden"}>#${t.no} · ${S.dmy(t.day)} · ${t.at.slice(11)}</div></li>`;
    }).join("");
  }
  $("stTl").addEventListener("click", e => {
    const row = e.target.closest("button.tr");
    if (!row) return;
    const open = row.getAttribute("aria-expanded") !== "true";
    row.setAttribute("aria-expanded", String(open));
    row.nextElementSibling.hidden = !open;
    openRows[open ? "add" : "delete"](+row.dataset.no);
  });

  /* ================= about the data ================= */
  const info = document.querySelector(".st-inf"), note = $("stInfo");
  function drawInfo() {
    note.innerHTML = `${T().lastTrade} <b>${S.dmy(S.last.day)}</b>` +
      (S.updated ? `<br>${T().updated} <b>${S.dmy(S.updated)}</b>` : "");
  }
  const setInfo = open => { note.hidden = !open; info.setAttribute("aria-expanded", String(open)); };
  info.addEventListener("click", () => setInfo(note.hidden));
  document.addEventListener("pointerdown", e => { if (!note.hidden && !e.target.closest(".st-inf, .st-infp")) setInfo(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !note.hidden) { setInfo(false); info.focus(); } });

  /* ================= the quote and the plate: short words never end a line ================= */
  const written = new Map();
  function bind() {
    written.forEach((text, node) => { node.nodeValue = text; });
    written.clear();
    if (!phone.matches) return;
    document.querySelectorAll(".st-lead, .st-remark, .st-op .t, .st-op .d").forEach(element => {
      const nodes = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
        written.set(node, node.nodeValue);
        node.nodeValue = node.nodeValue.replace(/(^|[\s\u00a0(])([а-яёіїєґ]{1,2}) /gi, "$1$2\u00a0");
      }
    });
  }
  window.addEventListener("pagelang", bind);
  phone.addEventListener("change", bind);
  bind();

  /* ================= drawing ================= */
  function draw() {
    if (!phone.matches) { if (fsDraw) fsDraw(); return; }
    drawCurve(); drawBars(); drawTrades(); drawInfo();
    if (fsDraw) fsDraw();
  }
  let by = S.state.by;
  window.addEventListener("stats:render", () => { if (by !== S.state.by) { by = S.state.by; selected = null; } draw(); });
  let width = window.innerWidth;
  window.addEventListener("resize", () => {
    if (window.innerWidth === width) return;
    width = window.innerWidth;
    draw();
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  draw();
})();
