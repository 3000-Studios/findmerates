/* FindMeRates — Live Crypto Monitor data engine.
   Source: CoinGecko public API (no key). One markets call per refresh powers
   every board. Honesty rules: figures are timestamped from the feed's own
   last_updated field; if the feed fails, cached figures are shown dimmed and
   labelled with their age — never presented as live. */
(function () {
  "use strict";
  var REFRESH_MS = 60000;
  var API = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd" +
    "&order=market_cap_desc&per_page=100&page=1&price_change_percentage=1h%2C24h";
  var API_SPARK = API + "&sparkline=true";
  var CACHE_KEY = "fmr_crypto_cache_v1";

  var state = {
    data: null,        // last good payload (array)
    sparks: {},        // id -> [prices] (7d, hourly) from first-load fetch
    fetchedAt: 0,      // ms epoch of last successful fetch
    feedTime: null,    // max last_updated in payload (ISO)
    prevPrices: {},    // id -> price at previous render (for flash)
    timer: null,
    nextAt: 0,
    fails: 0
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtPrice(p) {
    if (p == null || !isFinite(p)) return "—";
    if (p >= 1000) return "$" + p.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (p >= 1) return "$" + p.toFixed(2);
    if (p >= 0.01) return "$" + p.toFixed(4);
    if (p >= 0.0001) return "$" + p.toFixed(6);
    return "$" + p.toPrecision(3);
  }
  function fmtPct(x) {
    if (x == null || !isFinite(x)) return "—";
    return (x > 0 ? "+" : "") + x.toFixed(2) + "%";
  }
  function cls(x) { return x == null ? "" : (x >= 0 ? "up" : "down"); }
  function fmtBig(v) {
    if (v == null || !isFinite(v)) return "—";
    if (v >= 1e12) return "$" + (v / 1e12).toFixed(2) + "T";
    if (v >= 1e9) return "$" + (v / 1e9).toFixed(1) + "B";
    if (v >= 1e6) return "$" + (v / 1e6).toFixed(1) + "M";
    return "$" + Math.round(v).toLocaleString("en-US");
  }
  function timeStr(d) {
    return d.toLocaleTimeString("en-US", { hour12: false });
  }
  function ageStr(ms) {
    var s = Math.round(ms / 1000);
    if (s < 60) return s + "s";
    var m = Math.floor(s / 60);
    return m + "m " + (s % 60) + "s";
  }
  function rangePct(c) {
    if (!c.low_24h || c.low_24h <= 0 || c.high_24h == null) return null;
    return ((c.high_24h - c.low_24h) / c.low_24h) * 100;
  }
  function coinCell(c) {
    return '<span class="coin-cell"><img src="' + esc(c.image) + '" alt="" width="22" height="22" loading="lazy">' +
      '<span><span class="rank">#' + esc(c.market_cap_rank) + '</span> <span class="coin-name">' + esc(c.name) + '</span>' +
      '<span class="coin-sym">' + esc(c.symbol) + "</span></span></span>";
  }
  function sparkSVG(prices, up) {
    if (!prices || prices.length < 2) return "—";
    var w = 96, h = 28, min = Math.min.apply(null, prices), max = Math.max.apply(null, prices);
    var span = (max - min) || 1;
    var pts = prices.map(function (p, i) {
      var x = (i / (prices.length - 1)) * w;
      var y = h - 3 - ((p - min) / span) * (h - 6);
      return x.toFixed(1) + "," + y.toFixed(1);
    }).join(" ");
    var col = up ? "#4ade80" : "#f87171";
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '" aria-hidden="true">' +
      '<polyline points="' + pts + '" fill="none" stroke="' + col + '" stroke-width="1.5"/></svg>';
  }

  function render() {
    var d = state.data;
    if (!d || !d.length) return;
    var stale = (Date.now() - state.fetchedAt) > REFRESH_MS * 2;
    var feedDate = state.feedTime ? new Date(state.feedTime) : null;

    // ticker tape
    var tape = $("tape-track");
    if (tape) {
      var items = d.slice(0, 20).map(function (c) {
        return '<span class="tape-item"><b>' + esc(c.symbol.toUpperCase()) + "</b> " + fmtPrice(c.current_price) +
          ' <span class="' + cls(c.price_change_percentage_24h) + '">' + fmtPct(c.price_change_percentage_24h) + "</span></span>";
      }).join("");
      tape.innerHTML = items + items; // duplicated for a seamless loop
    }

    document.querySelectorAll("[data-upd]").forEach(function (el) {
      el.textContent = feedDate ? "Feed data as of " + timeStr(feedDate) : "";
    });

    // 1 — live price board (top 50)
    var board = $("board-prices");
    if (board) {
      var rows = d.slice(0, 50).map(function (c) {
        var prev = state.prevPrices[c.id];
        var fl = "";
        if (prev != null && c.current_price !== prev) fl = c.current_price > prev ? "flash-up" : "flash-down";
        return "<tr><td class='coin l'>" + coinCell(c) + "</td>" +
          '<td class="' + fl + '">' + fmtPrice(c.current_price) + "</td>" +
          '<td class="' + cls(c.price_change_percentage_1h_in_currency) + '">' + fmtPct(c.price_change_percentage_1h_in_currency) + "</td>" +
          '<td class="' + cls(c.price_change_percentage_24h) + '">' + fmtPct(c.price_change_percentage_24h) + "</td>" +
          "<td>" + fmtBig(c.total_volume) + "</td><td>" + fmtBig(c.market_cap) + "</td>" +
          "<td>" + sparkSVG(state.sparks[c.id], (c.price_change_percentage_24h || 0) >= 0) + "</td></tr>";
      }).join("");
      board.innerHTML = '<div class="table-scroll"><table class="mkt' + (stale ? " stale-data" : "") + '">' +
        '<thead><tr><th class="l">Coin</th><th>Price</th><th>1h</th><th>24h</th><th>24h volume</th><th>Market cap</th><th>Last 7 days</th></tr></thead><tbody>' +
        rows + "</tbody></table></div>";
    }

    // 2 — top picks: top 10 by market cap (data ranking, not a recommendation)
    var picks = $("board-picks");
    if (picks) {
      picks.innerHTML = d.slice(0, 10).map(function (c) {
        return '<div class="pick">' + coinCell(c) +
          '<p class="p-price">' + fmtPrice(c.current_price) + ' <span class="' + cls(c.price_change_percentage_24h) + '" style="font-size:.8rem">' + fmtPct(c.price_change_percentage_24h) + "</span></p>" +
          '<p class="p-meta">Vol 24h ' + fmtBig(c.total_volume) + "<br>Cap " + fmtBig(c.market_cap) + "</p></div>";
      }).join("");
    }

    function miniTable(elId, list, metricFn, metricHead) {
      var el = $(elId);
      if (!el) return;
      el.innerHTML = '<div class="table-scroll"><table class="mkt' + (stale ? " stale-data" : "") + '">' +
        '<thead><tr><th class="l">Coin</th><th>Price</th><th>' + metricHead + "</th></tr></thead><tbody>" +
        list.map(function (c) {
          var m = metricFn(c);
          return "<tr><td class='coin l'>" + coinCell(c) + "</td><td>" + fmtPrice(c.current_price) + "</td>" +
            '<td class="' + (m.signed ? cls(m.v) : "") + '">' + m.txt + "</td></tr>";
        }).join("") + "</tbody></table></div>";
    }
    var by = function (fn) { return d.slice().sort(function (a, b) { return fn(b) - fn(a); }); };
    var valid = function (fn) { return function (c) { var v = fn(c); return v == null ? -Infinity : v; }; };

    // 3 — biggest 24h gainers
    miniTable("board-gainers",
      by(valid(function (c) { return c.price_change_percentage_24h; })).slice(0, 10),
      function (c) { return { v: c.price_change_percentage_24h, txt: fmtPct(c.price_change_percentage_24h), signed: true }; }, "24h change");
    // 4 — fastest movers: biggest absolute 1h moves
    miniTable("board-movers",
      by(function (c) { return Math.abs(c.price_change_percentage_1h_in_currency || 0); }).slice(0, 10),
      function (c) { return { v: c.price_change_percentage_1h_in_currency, txt: fmtPct(c.price_change_percentage_1h_in_currency), signed: true }; }, "1h move");
    // 5 — biggest 24h losers
    miniTable("board-losers",
      d.slice().sort(function (a, b) { return (a.price_change_percentage_24h || 0) - (b.price_change_percentage_24h || 0); }).slice(0, 10),
      function (c) { return { v: c.price_change_percentage_24h, txt: fmtPct(c.price_change_percentage_24h), signed: true }; }, "24h change");
    // 6 — highest risk: 24h range % (volatility proxy)
    miniTable("board-risk",
      by(valid(rangePct)).slice(0, 10),
      function (c) { var r = rangePct(c); return { v: 0, txt: r == null ? "—" : r.toFixed(1) + "% range", signed: false }; }, "24h range");

    // remember prices for flash comparison next render
    var np = {};
    d.forEach(function (c) { np[c.id] = c.current_price; });
    state.prevPrices = np;
    updateStatus();
  }

  function updateStatus() {
    var dot = $("status-dot"), txt = $("status-text"), meta = $("status-meta");
    if (!dot || !txt) return;
    var now = Date.now();
    if (!state.fetchedAt) {
      dot.className = "dot down";
      txt.innerHTML = '<span class="st-down">FEED UNAVAILABLE</span>';
      if (meta) meta.textContent = "The live data feed has not answered yet. Boards fill in automatically when it does — nothing on this page is a stale figure presented as live.";
      return;
    }
    var age = now - state.fetchedAt;
    var remain = Math.max(0, Math.round((state.nextAt - now) / 1000));
    if (age <= REFRESH_MS * 2) {
      dot.className = "dot live";
      txt.innerHTML = '<span class="st-live">LIVE</span>';
      if (meta) meta.textContent = "Source: CoinGecko public API · Updated " + timeStr(new Date(state.fetchedAt)) + " · Next refresh in " + remain + "s";
    } else {
      dot.className = "dot stale";
      txt.innerHTML = '<span class="st-stale">DELAYED</span>';
      if (meta) meta.textContent = "Feed delayed — showing the last data received " + ageStr(age) + " ago (" + timeStr(new Date(state.fetchedAt)) + "). Figures are dimmed until the feed recovers. Retrying automatically.";
    }
  }

  function showFeedDown() {
    ["board-prices", "board-picks", "board-gainers", "board-movers", "board-losers", "board-risk"].forEach(function (id) {
      var el = $(id);
      if (el && !state.data) {
        el.innerHTML = '<div class="feed-down">Live feed unavailable right now. We never fill this board with invented or stale numbers — it populates automatically the moment the CoinGecko public API answers. Retrying…</div>';
      }
    });
    updateStatus();
  }

  function saveCache() {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ t: state.fetchedAt, feed: state.feedTime, d: state.data }));
    } catch (e) { /* storage full/blocked — non-fatal */ }
  }
  function loadCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return;
      var c = JSON.parse(raw);
      if (c && c.d && c.d.length) {
        state.data = c.d; state.fetchedAt = c.t || 0; state.feedTime = c.feed || null;
        render();
      }
    } catch (e) { /* ignore */ }
  }

  function fetchData(withSpark) {
    var url = withSpark ? API_SPARK : API;
    return fetch(url, { headers: { "Accept": "application/json" } }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (json) {
      if (!Array.isArray(json) || !json.length) throw new Error("empty payload");
      return json;
    });
  }

  function tick() {
    state.nextAt = Date.now() + REFRESH_MS;
    fetchData(false).then(function (json) {
      state.data = json;
      state.fetchedAt = Date.now();
      state.fails = 0;
      var mx = null;
      json.forEach(function (c) { if (c.last_updated && (!mx || c.last_updated > mx)) mx = c.last_updated; });
      state.feedTime = mx;
      saveCache();
      render();
    }).catch(function () {
      state.fails++;
      if (!state.data) showFeedDown(); else updateStatus();
    });
  }

  function start() {
    loadCache();
    // first load also pulls 7-day sparklines (one extra call, then hourly)
    fetchData(true).then(function (json) {
      json.forEach(function (c) {
        if (c.sparkline_in_7d && c.sparkline_in_7d.price) state.sparks[c.id] = c.sparkline_in_7d.price;
      });
      state.data = json;
      state.fetchedAt = Date.now();
      state.fails = 0;
      var mx = null;
      json.forEach(function (c) { if (c.last_updated && (!mx || c.last_updated > mx)) mx = c.last_updated; });
      state.feedTime = mx;
      saveCache();
      render();
    }).catch(function () {
      tick();
    });
    state.nextAt = Date.now() + REFRESH_MS;
    state.timer = setInterval(function () {
      if (document.hidden) { updateStatus(); return; }
      tick();
    }, REFRESH_MS);
    setInterval(updateStatus, 1000);
    setInterval(function () { // refresh sparklines hourly
      fetchData(true).then(function (json) {
        json.forEach(function (c) {
          if (c.sparkline_in_7d && c.sparkline_in_7d.price) state.sparks[c.id] = c.sparkline_in_7d.price;
        });
        render();
      }).catch(function () { /* keep old sparklines */ });
    }, 3600000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
