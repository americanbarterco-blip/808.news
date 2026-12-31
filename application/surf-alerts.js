/* HI808.news — official surf alerts on the home page.
   Heights, shores and times are the National Weather Service's own words, read live,
   so nothing here is typed by hand or left up after an alert ends. */
(function () {
  'use strict';
  var URL = 'https://api.weather.gov/alerts/active?area=HI';
  var list = null, failed = false, fc = null, fcFailed = false, open = false;
  var SRF = 'https://api.weather.gov/products/types/SRF/locations/HFO';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function home() { return /^(|#|#\/|#\/?home)$/.test(location.hash); }
  function hst(iso) {
    var d = new Date(iso); if (!iso || isNaN(d)) return '';
    return d.toLocaleString('en-US', { timeZone: 'Pacific/Honolulu', weekday: 'short', hour: 'numeric', minute: '2-digit' }) + ' HST';
  }
  /* NWS text is a set of "* WHAT..." paragraphs. Keep each one whole. */
  function part(desc, name) {
    var m = String(desc || '').match(new RegExp('\\*\\s*' + name + '\\.\\.\\.([\\s\\S]*?)(?=\\n\\s*\\n|\\n\\s*\\*|$)'));
    return m ? m[1].replace(/\s+/g, ' ').trim() : '';
  }
  function card(p) {
    var what = part(p.description, 'WHAT') || String(p.description || p.headline || '').replace(/\s+/g, ' ').trim();
    var where = part(p.description, 'WHERE') || p.areaDesc || '';
    var when = part(p.description, 'WHEN');
    var ends = hst(p.ends || p.expires);
    return '<article class="surf-item"><h3>' + esc(p.event) + '</h3>' +
      '<p class="surf-what">' + esc(what) + '</p>' +
      '<p><b>Where:</b> ' + esc(where) + '</p>' +
      (when ? '<p><b>When:</b> ' + esc(when) + '</p>' : ends ? '<p><b>Until:</b> ' + esc(ends) + '</p>' : '') +
      '</article>';
  }
  /* The NWS surf zone forecast, shown exactly as issued so no height is re-typed or re-worked. */
  function forecast() {
    if (fcFailed) return '<p>The surf forecast could not load right now.</p>';
    if (!fc) return '';
    var old = Date.now() - Date.parse(fc.issued) > 24 * 3600e3;
    return '<h3>Surf forecast</h3><p>Issued ' + esc(hst(fc.issued)) + (old ? ' — <b>more than a day old</b>' : '') + '</p>' +
      '<details' + (open ? ' open' : '') + '><summary>Show wave heights by island and shore</summary><pre>' + esc(fc.text) + '</pre></details>';
  }
  function live(p) {
    return /^high surf (advisory|warning)$/i.test(p.event || '') && !(Date.parse(p.ends || p.expires) < Date.now());
  }
  function mount() {
    var app = document.getElementById('app'), box = document.getElementById('surfAlerts');
    if (!app || !home()) { if (box) box.remove(); return; }
    /* The box shows only while a High Surf Advisory or Warning is in effect. */
    var active = (list || []).filter(live);
    if (!active.length) { if (box) box.remove(); return; }
    var html = '<img src="/hi808-high-surf.jpg" alt="Illustration of high surf"><div class="surf-body"><h2>🌊 Surf report</h2>' +
      (failed ? '<p>Surf alerts could not be refreshed. Showing the last alerts received.</p>' : '') + active.map(card).join('') +
      forecast() +
      '<p class="surf-src">Official National Weather Service text · <a href="https://www.weather.gov/hfo/SRF" target="_blank" rel="noopener">Full surf forecast →</a> · Picture is an illustration</p></div>';
    if (!box) { box = document.createElement('section'); box.id = 'surfAlerts'; }
    if (box.__html !== html) { box.innerHTML = html; box.__html = html; }
    var d = box.querySelector('details'); if (d) d.ontoggle = function () { open = d.open; };
    if (app.firstElementChild !== box) app.insertBefore(box, app.firstChild);
  }
  function load() {
    fetch(URL, { cache: 'no-store', headers: { Accept: 'application/geo+json' } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        var seen = {};
        list = (j.features || []).map(function (f) { return f.properties || {}; }).filter(function (p) {
          if (!live(p)) return false;
          var key = p.event + '|' + p.description; if (seen[key]) return false; seen[key] = 1; return true;
        });
        failed = false; mount();
      })
      .catch(function () { failed = true; mount(); });
  }
  function get(u) { return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function loadForecast() {
    get(SRF).then(function (j) { var p = j['@graph'][0]; return get(SRF.split('/products/')[0] + '/products/' + p.id); })
      .then(function (p) { fc = { text: String(p.productText || '').trim(), issued: p.issuanceTime }; fcFailed = !fc.text; if (fcFailed) fc = null; mount(); })
      .catch(function () { if (!fc) fcFailed = true; mount(); });
  }
  loadForecast(); setInterval(loadForecast, 30 * 60 * 1000);
  var app = document.getElementById('app');
  if (app) new MutationObserver(mount).observe(app, { childList: true });
  window.addEventListener('hashchange', mount);
  load(); setInterval(load, 5 * 60 * 1000);
  var css = document.createElement('style');
  css.textContent = '#surfAlerts{margin:16px 0 22px;border:2px solid #ff8a50;border-radius:16px;overflow:hidden;background:rgba(8,22,24,.94);color:#fff4ec}' +
    '#surfAlerts img{display:block;width:100%;max-height:220px;object-fit:cover}#surfAlerts .surf-body{padding:14px 16px}' +
    '#surfAlerts h2{margin:0 0 8px;color:#ffd0b2}#surfAlerts h3{margin:12px 0 4px;color:#ff8a50;font-size:17px}#surfAlerts p{margin:4px 0;line-height:1.45}' +
    '#surfAlerts summary{cursor:pointer;padding:10px 0;font-weight:700;color:#ff8a50}#surfAlerts pre{white-space:pre;overflow:auto;max-height:420px;font-size:12px;line-height:1.4;background:#06151a;padding:10px;border-radius:8px}' +
    '#surfAlerts .surf-what{font-size:17px;font-weight:700}#surfAlerts .surf-src{font-size:12px;opacity:.8;margin-top:12px}#surfAlerts a{text-decoration:underline}';
  document.head.appendChild(css);
})();
