/* HI808.news island-by-island source wire. Displays only attributed external source links. */
(function () {
  'use strict';
  var names = {
    'oahu.html': 'Oʻahu', 'maui.html': 'Maui County', 'hawaii-island.html': 'Hawaiʻi Island',
    'kauai.html': 'Kauaʻi', 'molokai.html': 'Molokaʻi', 'lanai.html': 'Lānaʻi',
    'niihau.html': 'Niʻihau', 'kahoolawe.html': 'Kahoʻolawe'
  };
  var key = location.pathname.split('/').pop().toLowerCase();
  var island = document.body.getAttribute('data-island') || names[key];
  if (!island) return;
  var style = document.createElement('style');
  style.textContent = '#island-wire{margin:26px 0;padding:20px;border:1px solid var(--line,#29464d);border-radius:16px;background:var(--panel,#10252c)}#island-wire h2{margin:0 0 6px}#island-wire .iw-note{color:var(--muted,#b2c7c6);font-size:13px;margin:0 0 14px}#island-wire .iw-grid{display:grid;gap:10px}#island-wire article{padding:12px;border:1px solid var(--line,#29464d);border-radius:12px;background:rgba(0,0,0,.12)}#island-wire article h3{font-size:17px;line-height:1.35;margin:5px 0}#island-wire article p{color:var(--muted,#b2c7c6);margin:4px 0;font-size:14px}#island-wire a{color:var(--accent,#66d2b4)}#island-wire .iw-meta{font-size:12px;color:var(--muted,#b2c7c6)}';
  document.head.appendChild(style);
  var section = document.createElement('section');
  section.id = 'island-wire';
  section.innerHTML = '<h2>Latest source-linked updates · ' + island + '</h2><p class="iw-note">Headlines are attributed to their original publishers. Open the source for the full report; HI808.news does not republish full articles.</p><div class="iw-grid"><p>Loading local source headlines…</p></div>';
  var main = document.querySelector('main');
  var nav = main && main.querySelector('nav.links');
  if (nav) main.insertBefore(section, nav); else if (main) main.appendChild(section);
  var cfg = window.EDITION_CONFIG || {
    supabaseUrl: 'https://kdiwehqtezlhecxsoysj.supabase.co',
    supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtkaXdlaHF0ZXpsaGVjeHNveXNqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA2NDQzOTEsImV4cCI6MjEwNjIyMDM5MX0.upw9MEq05Gs3czsmnknR1d37I2n3a681XzTJU-MGWwE'
  };
  if (!window.supabase || !cfg.supabaseUrl || !cfg.supabaseAnonKey) {
    section.querySelector('.iw-grid').textContent = 'The island news wire is temporarily unavailable.';
    return;
  }
  var db = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  var areas = island === 'Maui County' ? ['Maui County','Statewide'] : [island,'Statewide'];
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  db.from('808_news_feed_items')
    .select('title,summary,article_url,source_name,source_domain,category,island_area,published_at,image_url')
    .eq('status','published').in('island_area',areas)
    .order('published_at',{ascending:false}).limit(16)
    .then(function(r) {
      var grid = section.querySelector('.iw-grid');
      if (r.error) throw r.error;
      var rows = r.data || [];
      grid.innerHTML = rows.length ? rows.map(function(x) {
        var href = /^https:\/\//i.test(x.article_url || '') ? x.article_url : '#';
        var date = new Date(x.published_at);
        var when = isNaN(date.getTime()) ? '' : date.toLocaleString([], {month:'short',day:'numeric',year:'numeric'});
        var photo = /^https:\/\//i.test(x.image_url || '') ? '<figure style="margin:0 0 8px"><img src="'+esc(x.image_url)+'" alt="" loading="lazy" referrerpolicy="no-referrer" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px" onerror="this.parentNode.remove()"><figcaption style="font-size:11px;opacity:.7;padding-top:4px">Photo via '+esc(x.source_name || x.source_domain)+'</figcaption></figure>' : '';
        return '<article>' + photo + '<div class="iw-meta">' + esc(x.island_area) + ' · ' + esc(x.category) + ' · ' + esc(x.source_name || x.source_domain) + ' · ' + esc(when) + '</div><h3><a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + esc(x.title) + '</a></h3><p>' + esc(x.summary || '') + '</p></article>';
      }).join('') : '<p>No recent source-linked updates are tagged for this island yet. Local coverage will appear here as reliable sources publish relevant information.</p>';
    }).catch(function() {
      section.querySelector('.iw-grid').textContent = 'Island headlines could not be loaded. Please refresh to try again.';
    });
})();