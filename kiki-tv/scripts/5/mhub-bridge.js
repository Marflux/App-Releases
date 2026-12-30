/*
 * Kiki TV: stellt Webseiten `window.mhub` bereit. Eigene Umsetzung der öffentlichen Seiten-Schnittstelle.
 * Läuft vor der Seite, nur im Hauptfenster. Die App prüft Herkunft und Erlaubnis bei jeder Nachricht selbst,
 * nichts in dieser Datei ist eine Sicherheitsgrenze. ES5, damit es auch mit alten TV-WebViews klappt.
 * MIN_APP = 6 (kleinster versionCode, mit dem diese Datei funktioniert)
 */
(function () {
  "use strict";
  var port = window.__marfluxHost;
  if (!port || window.top !== window.self) return;
  if (window.mhub && window.mhub.__marflux) return;
  var post = port.postMessage.bind(port);
  var info = __MARFLUX_INFO__;
  var pending = {}, seq = 0, search = null;

  // Schwache Geräte: Weichzeichner sind dort der größte Bremser, vor allem über laufendem Video.
  if (info.lite) (function () {
    var css = "*,*::before,*::after{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}";
    try { var s = new CSSStyleSheet(); s.replaceSync(css); document.adoptedStyleSheets = [s]; }
    catch (e) { document.addEventListener("DOMContentLoaded", function () { var t = document.createElement("style"); t.textContent = css; document.head.appendChild(t); }); }
  })();
  var doc = Math.random().toString(36).slice(2) + Date.now().toString(36);

  function send(op, data) { post(JSON.stringify({ doc: doc, op: op, data: data || {} })); return true; }
  function call(op, data) {
    return new Promise(function (resolve, reject) {
      var id = "c" + (++seq);
      pending[id] = { ok: resolve, no: reject };
      post(JSON.stringify({ doc: doc, op: op, id: id, data: data || {} }));
    });
  }
  function abs(u) { try { return new URL(u, location.href).toString(); } catch (e) { return String(u); } }

  port.onmessage = function (e) {
    var m;
    try { m = JSON.parse(e.data); } catch (x) { return; }
    if (m.event === "back") { window.dispatchEvent(new Event("mhubback")); return; }
    if (m.event === "update") { window.dispatchEvent(new CustomEvent("mhubupdate", { detail: m.detail })); return; }
    if (m.event === "suggest") { suggest(String(m.query)); return; }
    if (m.event === "search") { if (search) { try { search.onQuery(String(m.query)); } catch (x) {} } return; }
    var p = pending[m.id];
    if (!p) return;
    delete pending[m.id];
    if (m.ok) { p.ok(m.data === undefined ? null : m.data); return; }
    var err = new Error(m.error || "mhub: Aufruf fehlgeschlagen");
    if (m.code) err.code = m.code;
    if (m.network) again.failed();
    p.no(err);
  };

  // Vorschläge während des Tippens. Wer nicht in anderthalb Sekunden antwortet oder scheitert, liefert keine.
  function suggest(q) {
    var done = false;
    function answer(list) {
      if (done) return;
      done = true;
      send("suggestions", { query: q, list: (Array.isArray(list) ? list : []).slice(0, 8).filter(function (s) { return s && s.text; })
        .map(function (s) { return { text: String(s.text), url: typeof s.url === "string" && s.url ? abs(s.url) : null }; }) });
    }
    if (!search || typeof search.onSuggest !== "function") return answer([]);
    setTimeout(function () { answer([]); }, 1500);
    try { Promise.resolve(search.onSuggest(q)).then(answer, function () { answer([]); }); } catch (e) { answer([]); }
  }

  // Ist die Senderliste trotz mehrerer Versuche der App nicht gekommen, zeigt die Seite "Erneut versuchen". Das drückt die App
  // nach einer Pause selbst, höchstens sechsmal hintereinander, und sofort, wenn das Netz zurück ist.
  var again = (function () {
    var waits = [4, 8, 15, 30, 60, 60], round = 0, timer = 0, open = false, last = 0;
    function press() {
      timer = 0; last = Date.now();
      if (!open || document.hidden) return;
      var all = document.querySelectorAll(".row-error:not(.row-error-blocked) button"), hit = false;
      for (var i = 0; i < all.length; i++) if (all[i].getAttribute("aria-disabled") !== "true" && all[i].getClientRects().length) { hit = true; all[i].click(); }
      round++;
      if (hit) open = false; else plan(); // Vielleicht ist die Seite mit der Meldung gerade nur verdeckt.
    }
    function plan() { if (!timer && open && round < waits.length) timer = setTimeout(press, waits[round] * 1000); }
    function now() { if (open && !document.hidden) { clearTimeout(timer); timer = setTimeout(press, 1000); } }
    window.addEventListener("online", function () { round = 0; now(); });
    document.addEventListener("visibilitychange", now);
    return {
      failed: function () { if (Date.now() - last > 300000) round = 0; open = true; plan(); }
    };
  })();

  send("hello");

  function headerList(h) {
    var out = {};
    if (!h) return out;
    if (typeof h.forEach === "function" && !Array.isArray(h)) h.forEach(function (v, k) { out[k] = String(v); });
    else if (Array.isArray(h)) h.forEach(function (p) { out[p[0]] = String(p[1]); });
    else Object.keys(h).forEach(function (k) { if (h[k] != null) out[k] = String(h[k]); });
    return out;
  }
  function bytesOf(r) {
    if (r.base64 != null) {
      var bin = atob(r.base64), a = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
      return a.buffer;
    }
    return new TextEncoder().encode(r.text || "").buffer;
  }
  function response(r) {
    var h = r.headers || {};
    var res = {
      ok: r.status >= 200 && r.status < 300, status: r.status, statusText: "", url: r.url, type: "basic", bodyUsed: false,
      redirected: false,
      headers: {
        get: function (k) { k = String(k).toLowerCase(); return Object.prototype.hasOwnProperty.call(h, k) ? h[k] : null; },
        has: function (k) { return Object.prototype.hasOwnProperty.call(h, String(k).toLowerCase()); },
        forEach: function (f) { Object.keys(h).forEach(function (k) { f(h[k], k); }); }
      },
      text: function () {
        return Promise.resolve(r.text != null ? r.text : new TextDecoder().decode(bytesOf(r)));
      },
      json: function () { return res.text().then(JSON.parse); },
      arrayBuffer: function () { return Promise.resolve(bytesOf(r)); },
      blob: function () { return Promise.resolve(new Blob([bytesOf(r)], { type: h["content-type"] || "" })); },
      clone: function () { return response(r); }
    };
    return res;
  }

  function doFetch(input, init) {
    init = init || {};
    var url = typeof input === "string" ? input : (input && input.url) || String(input);
    var body = init.body;
    if (body != null && typeof body !== "string") {
      if (typeof URLSearchParams === "function" && body instanceof URLSearchParams) body = body.toString();
      else return Promise.reject(new TypeError("mhub.fetch: body muss Text sein"));
    }
    var data = { url: abs(url), method: init.method || "GET", headers: headerList(init.headers), redirect: init.redirect || "follow" };
    if (body != null) data.body = body;
    if (init.identity === "required" || typeof init.identity === "boolean") data.identity = init.identity;
    return call("fetch", data).then(response);
  }

  var api = {
    fetch: doFetch,
    openStream: function (o) {
      if (!o || typeof o.url !== "string") return Promise.reject(new Error("openStream: url fehlt"));
      return call("openStream", { url: abs(o.url), headers: headerList(o.headers), cors: o.cors === true });
    },
    closeStream: function (base) { return typeof base === "string" ? send("closeStream", { base: base }) : false; },
    openPlayer: function (o) {
      if (!o || typeof o.url !== "string" || !/^https?:/i.test(o.url)) return false;
      return send("openPlayer", { url: o.url, headers: headerList(o.headers), name: o.name || null, logo: o.logo || null });
    },
    // Nativer Player hinter der Seite. Meldungen kommen als Ereignis "mhubupdate" mit kind "video" zurück.
    video: {
      open: function (o) {
        if (!o || typeof o.url !== "string" || !/^https?:/i.test(o.url) || !o.sid) return false;
        var d = {};
        Object.keys(o).forEach(function (k) { d[k] = o[k]; });
        d.headers = headerList(o.headers);
        return send("video", { op: "open", sid: String(o.sid), data: d });
      },
      send: function (sid, op, data) { return send("video", { op: String(op), sid: String(sid || ""), data: data || {} }); },
      close: function (sid) { return send("video", { op: "close", sid: String(sid || "") }); }
    },
    storage: {
      get: function (k) { return call("storage", { op: "get", key: k }); },
      set: function (k, v) { return call("storage", { op: "set", key: k, value: v }); },
      remove: function (k) { return call("storage", { op: "remove", key: k }); },
      keys: function () { return call("storage", { op: "keys" }); },
      entries: function (p) { return call("storage", { op: "entries", prefix: p || "" }); },
      quota: function () { return call("storage", { op: "quota" }); }
    },
    setLinks: function (l) { return Array.isArray(l) ? send("setLinks", { list: l.map(linkUrl) }) : false; },
    setRecent: function (l) { return Array.isArray(l) ? send("setRecent", { list: l.map(linkUrl) }) : false; },
    setSearch: function (c) {
      if (c === null) { search = null; return send("setSearch", { active: false }); }
      if (!c || typeof c.onQuery !== "function") return false;
      search = c;
      return send("setSearch", { active: true, suggest: typeof c.onSuggest === "function", placeholder: typeof c.placeholder === "string" ? c.placeholder : null, query: typeof c.query === "string" ? c.query : "" });
    },
    setBackHandler: function (n) {
      n = Math.floor(Number(n));
      return isFinite(n) && n >= 0 ? send("setBackHandler", { depth: n }) : false;
    },
    setImmersive: function (on) { return send("setImmersive", { on: on === true }); },
    requestPlayback: function () { return send("requestPlayback"); },
    cast: function (op) { return send("cast", { op: op === "stop" ? "stop" : "open" }); },
    openSearch: function () { return send("openSearch"); },
    exit: function () { return send("exit"); }
  };
  if ((info.capabilities || []).indexOf("cast") < 0) delete api.cast;
  function linkUrl(e) {
    if (!e || typeof e !== "object") return e;
    var o = {};
    Object.keys(e).forEach(function (k) { o[k] = e[k]; });
    ["url", "image", "icon"].forEach(function (k) { if (typeof o[k] === "string") o[k] = abs(o[k]); });
    if (Array.isArray(o.endpoints)) o.endpoints = o.endpoints.filter(function (u) { return typeof u === "string"; }).map(abs);
    return o;
  }

  // Seiten dürfen einen Platzhalter mitbringen, der frühe Aufrufe sammelt. Das Objekt bleibt dasselbe.
  function adopt(target) {
    var queue = (target.__stub && target.__queue) || [];
    Object.keys(api).forEach(function (k) { target[k] = api[k]; });
    target.device = info.device;
    target.capabilities = info.capabilities;
    target.__marflux = true;
    target.__queue = null;
    delete target.__stub;
    queue.forEach(function (q) {
      var f = api[q[0]];
      if (!f) return;
      if (q[0] === "fetch") f.apply(null, q[1]).then(q[2], q[3]);
      else f.apply(null, q[1]);
    });
    return target;
  }
  window.mhub = adopt(window.mhub || {});
  if (window.mhub.ready === undefined) { window.mhub.ready = Promise.resolve(true); window.mhub.hosted = true; }

  // Lange Listen zeichnen nur die sichtbaren Zeilen. Fällt die ausgewählte weg, ist die Auswahl verloren und der nächste
  // Tastendruck begänne wieder bei Zeile 1. Deshalb die Zeile merken und vor dem Tastendruck wieder auswählen.
  // Seiten ohne nummerierte Zeilen (data-idx) merken davon nichts.
  if (info.device && info.device.isTV) (function () {
    var last = null, busy = false, key = "";
    function lost() { var a = document.activeElement; return !a || a === document.body || a === document.documentElement; }
    function scroller(el) {
      for (el = el.parentElement; el && el !== document.body; el = el.parentElement)
        if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return el;
      return document.scrollingElement || document.documentElement;
    }
    // Dieselbe Liste, auch wenn die Seite sie neu aufgebaut hat. Bei anderem Filter ist die alte Zeile nicht mehr gemeint.
    function same() {
      if (last.list.isConnected) return last.list.getAttribute("data-rev") === last.rev && last.list.getClientRects().length > 0;
      if (last.rev === null) return false;
      var all = document.querySelectorAll("[data-count]");
      for (var i = 0; i < all.length; i++) if (all[i].getAttribute("data-rev") === last.rev && all[i].getClientRects().length) {
        var row = all[i].querySelector("[data-idx]");
        if (row) { last.list = all[i]; last.box = scroller(row); return true; }
      }
      return false;
    }
    // Scrollt zur gemerkten Zeile und wählt sie aus, sobald sie gezeichnet ist.
    function back(from) {
      busy = true;
      var top = Math.max(0, last.top - last.box.clientHeight / 2);
      try { last.box.scrollTo({ top: top, behavior: "instant" }); } catch (e) { last.box.scrollTop = top; }
      var left = 40;
      (function again() {
        var a = document.activeElement;
        if (!last || (!lost() && a !== from && !(from && !from.isConnected)) || pick() || --left <= 0) { busy = false; if (left <= 0) last = null; return; }
        requestAnimationFrame(again);
      })();
    }
    function pick() {
      var row = last.list.querySelector('[data-idx="' + last.idx + '"]');
      if (!row) return false;
      var el = row.matches("[tabindex],a,button") ? row : row.querySelector("[tabindex],a,button");
      if (!el) return false;
      el.focus({ preventScroll: true });
      var r = row.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight) row.scrollIntoView({ block: "center" });
      return !lost();
    }
    document.addEventListener("focusin", function (e) {
      var row = e.target.closest && e.target.closest("[data-idx]");
      if (!row) { last = null; return; }
      var idx = row.getAttribute("data-idx");
      // Von weiter unten auf Zeile 1, und die alte Zeile gibt es nicht mehr: Das war die Seite, nicht der Nutzer.
      if (idx === "0" && last && !busy && +last.idx > 2 && !last.row.isConnected && /^Arrow|^$/.test(key) && same()) { back(e.target); return; }
      if (!/^\d+$/.test(idx)) { last = null; return; }
      var list = row.closest("[data-count]") || row.parentElement, box = scroller(row);
      last = { row: row, list: list, idx: idx, rev: list.getAttribute("data-rev"), box: box, top: row.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop };
    }, true);
    window.addEventListener("keydown", function (e) {
      key = e.key;
      if (!/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return;
      if (busy) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (!last || !lost()) return;
      if (!same()) { last = null; return; }
      if (pick()) return;
      e.preventDefault(); e.stopImmediatePropagation();
      back(null);
    }, true);
  })();

  // Am Fernseher: "hoch" am oberen Rand der Seite holt die Leiste der App. Bewegt sich etwas, war es nicht der Rand.
  if (info.device && info.device.isTV) {
    var moved = 0;
    window.addEventListener("scroll", function () { moved++; }, true);
    window.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowUp" || e.repeat) return;
      var el = document.activeElement, before = moved;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      setTimeout(function () { if (document.activeElement === el && moved === before) send("edge"); }, 180);
    }, true);
  }

  // Farbe der Seite für Leiste und Statusleiste. Viele Seiten ändern sie laufend, deshalb beobachten.
  (function () {
    var pen, last, timer = 0;
    function read() {
      timer = 0;
      var m = document.querySelector('meta[name="theme-color"]:not([media])') || document.querySelector('meta[name="theme-color"]');
      var c = m && m.getAttribute("content");
      if (!c) return;
      try { pen = pen || document.createElement("canvas").getContext("2d"); pen.fillStyle = "#000001"; pen.fillStyle = c; c = pen.fillStyle; } catch (e) { return; }
      if (!/^#[0-9a-f]{6}$/i.test(c) || c === "#000001" || c === last) return;
      last = c; send("tint", { color: c });
    }
    function later() { if (!timer) timer = setTimeout(read, 120); }
    function start() { read(); if (window.MutationObserver && document.head) new MutationObserver(later).observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ["content"] }); }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  })();

  // Die Seite muss sich mit <meta name="mhub" content="app"> selbst anmelden.
  var told = false;
  function readMeta() {
    if (told) return;
    var el = document.querySelector('meta[name="mhub"]');
    if (!el) return;
    told = true;
    var t = (el.getAttribute("content") || "").toLowerCase().split(/[\s,]+/);
    send("declare", { app: t.indexOf("app") >= 0, dpad: t.indexOf("dpad") >= 0, title: document.title || "" });
    window.dispatchEvent(new CustomEvent("mhubupdate", { detail: { kind: "device", device: info.device } }));
  }
  function settle() { readMeta(); if (!told) { told = true; send("declare", { app: false, dpad: false, title: document.title || "" }); } }
  if (document.readyState === "complete") settle();
  else {
    document.addEventListener("DOMContentLoaded", readMeta);
    window.addEventListener("load", settle);
  }
})();
