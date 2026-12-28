/* ============================================================
   Technodrone — client-side search
   Dependency-free. Fetches the JSON index, scores matches
   (title > tags > summary > content), renders in postlist style.
   ============================================================ */
(function () {
  "use strict";

  var input = document.getElementById("search-term");
  var results = document.getElementById("search-results");
  var statusEl = document.getElementById("search-status");
  if (!input || !results) return;

  var indexURL = window.SEARCH_INDEX_URL || "/search/index.json";
  var data = [];
  var ready = false;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function tokenize(q) {
    return q.toLowerCase().split(/\s+/).filter(Boolean);
  }

  function scoreItem(item, tokens) {
    var title = (item.title || "").toLowerCase();
    var tags = (item.tags || []).join(" ").toLowerCase();
    var summary = (item.summary || "").toLowerCase();
    var content = (item.content || "").toLowerCase();
    var total = 0;

    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i];
      var hit = false;
      if (title.indexOf(t) !== -1) { total += 10; hit = true; }
      if (tags.indexOf(t) !== -1) { total += 6; hit = true; }
      if (summary.indexOf(t) !== -1) { total += 3; hit = true; }
      if (content.indexOf(t) !== -1) { total += 1; hit = true; }
      // Every token must appear somewhere (AND semantics).
      if (!hit) return 0;
    }
    return total;
  }

  function render(scored, q) {
    if (!scored.length) {
      results.innerHTML = "";
      statusEl.textContent = 'No results for "' + q + '".';
      return;
    }
    statusEl.textContent =
      scored.length + (scored.length === 1 ? " result" : " results") + ' for "' + q + '".';

    var html = "";
    for (var i = 0; i < scored.length; i++) {
      var it = scored[i].item;
      html += '<article class="postlist__item">';
      if (it.date) {
        html += '<div class="postlist__meta"><span>' + esc(it.date) + "</span></div>";
      }
      html += '<h2 class="postlist__title"><a href="' + esc(it.href) + '">' + esc(it.title) + "</a></h2>";
      if (it.summary) {
        html += '<p class="postlist__summary">' + esc(it.summary) + "</p>";
      }
      if (it.tags && it.tags.length) {
        html += '<ul class="tags">';
        for (var j = 0; j < Math.min(it.tags.length, 4); j++) {
          html += '<li class="tag">' + esc(it.tags[j]) + "</li>";
        }
        html += "</ul>";
      }
      html += "</article>";
    }
    results.innerHTML = html;
  }

  function doSearch(q) {
    q = (q || "").trim();
    if (!ready) return;
    if (!q) {
      results.innerHTML = "";
      statusEl.textContent = data.length + " posts indexed. Start typing to search.";
      return;
    }
    var tokens = tokenize(q);
    var scored = [];
    for (var i = 0; i < data.length; i++) {
      var s = scoreItem(data[i], tokens);
      if (s > 0) scored.push({ item: data[i], score: s });
    }
    scored.sort(function (a, b) { return b.score - a.score; });
    render(scored.slice(0, 40), q);
  }

  statusEl.textContent = "Loading search index...";
  fetch(indexURL)
    .then(function (r) { return r.json(); })
    .then(function (json) {
      data = json;
      ready = true;
      statusEl.textContent = data.length + " posts indexed. Start typing to search.";
      var q = new URLSearchParams(window.location.search).get("q");
      if (q) { input.value = q; doSearch(q); }
    })
    .catch(function () {
      statusEl.textContent = "Could not load the search index.";
    });

  var timer;
  input.addEventListener("input", function (e) {
    var v = e.target.value;
    clearTimeout(timer);
    timer = setTimeout(function () { doSearch(v); }, 120);
  });
})();
