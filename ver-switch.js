/* Test-site only: one button to jump between V2 (before the 17 Dec redesign) and V3 (current). */
(function () {
  var p = location.pathname;
  var onV2 = p === "/v2" || p.indexOf("/v2/") === 0;
  var rest = onV2 ? (p.replace(/^\/v2/, "") || "/") : p;
  var href = (onV2 ? "" : "/v2") + rest + location.search + location.hash;
  var a = document.createElement("a");
  a.href = href;
  a.setAttribute("aria-label", onV2 ? "Открыть актуальную версию V3" : "Открыть прошлую версию V2");
  a.innerHTML = '<span style="opacity:.55">' + (onV2 ? "V2" : "V3") + '</span><span style="margin:0 8px;opacity:.35">/</span>' + (onV2 ? "Открыть V3" : "Открыть V2") + " →";
  a.style.cssText = "position:fixed;left:16px;bottom:16px;z-index:2147483000;display:inline-flex;align-items:center;height:36px;padding:0 14px;background:#fff;color:#000;border:1px solid #fff;border-radius:0;font:600 12px/1 'JetBrains Mono',ui-monospace,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase;text-decoration:none;box-shadow:0 8px 30px rgba(0,0,0,.5)";
  a.id = "ver-switch";
  var st = document.createElement("style");
  st.textContent = "body.menu-open #ver-switch{display:none!important}";   // never over the open phone menu
  function add() { document.head.appendChild(st); document.body.appendChild(a); }
  if (document.body) add(); else document.addEventListener("DOMContentLoaded", add);
})();
