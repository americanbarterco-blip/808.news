/* HI808.news — official surf alerts on the home page.
   Heights, shores and times are the National Weather Service's own words, read live,
   so nothing here is typed by hand or left up after an alert ends. */
(function () {
  'use strict';
  var URL = 'https://api.weather.gov/alerts/active?area=HI';
  var list = null, failed = false;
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
  function mount() {
    var app = document.getElementById('app'), box = document.getElementById('surfAlerts');
    if (!app || !home()) { if (box) box.remove(); return; }
    if (!failed && (!list || !list.length)) { if (box) box.remove(); return; }
    var html = '<img src="/hi808-high-surf.jpg" alt="Illustration of high surf"><div class="surf-body"><h2>🌊 Surf alerts</h2>' +
      (failed ? '<p>Surf alerts could not load. This does not mean there are none.</p>' : list.map(card).join('')) +
      '<p class="surf-src">Official National Weather Service text · <a href="https://www.weather.gov/hfo/SRF" target="_blank" rel="noopener">Full surf forecast →</a> · Picture is an illustration</p></div>';
    if (!box) { box = document.createElement('section'); box.id = 'surfAlerts'; }
    if (box.__html !== html) { box.innerHTML = html; box.__html = html; }
    if (app.firstElementChild !== box) app.insertBefore(box, app.firstChild);
  }
  function load() {
    fetch(URL, { cache: 'no-store', headers: { Accept: 'application/geo+json' } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        var seen = {};
        list = (j.features || []).map(function (f) { return f.properties || {}; }).filter(function (p) {
          var end = Date.parse(p.ends || p.expires);
          if (!/surf/i.test(p.event || '') || end < Date.now()) return false;
          var key = p.event + '|' + p.description; if (seen[key]) return false; seen[key] = 1; return true;
        });
        failed = false; mount();
      })
      .catch(function () { failed = true; mount(); });
  }
  var app = document.getElementById('app');
  if (app) new MutationObserver(mount).observe(app, { childList: true });
  window.addEventListener('hashchange', mount);
  load(); setInterval(load, 5 * 60 * 1000);
  var css = document.createElement('style');
  css.textContent = '#surfAlerts{margin:16px 0 22px;border:2px solid #ff8a50;border-radius:16px;overflow:hidden;background:rgba(8,22,24,.94);color:#fff4ec}' +
    '#surfAlerts img{display:block;width:100%;max-height:220px;object-fit:cover}#surfAlerts .surf-body{padding:14px 16px}' +
    '#surfAlerts h2{margin:0 0 8px;color:#ffd0b2}#surfAlerts h3{margin:12px 0 4px;color:#ff8a50;font-size:17px}#surfAlerts p{margin:4px 0;line-height:1.45}' +
    '#surfAlerts .surf-what{font-size:17px;font-weight:700}#surfAlerts .surf-src{font-size:12px;opacity:.8;margin-top:12px}#surfAlerts a{text-decoration:underline}';
  document.head.appendChild(css);
})();
