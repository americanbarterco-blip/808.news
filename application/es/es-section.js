/* Spanish newsroom feeds for HI808.news. Original-source language is always disclosed. */
(function () {
  'use strict';
  var host = document.getElementById('es-feed');
  if (!host) return;
  var mode = document.body.getAttribute('data-es-feed') || 'news';
  var cfg = window.EDITION_CONFIG || {
    supabaseUrl: 'https://kdiwehqtezlhecxsoysj.supabase.co',
    supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtkaXdlaHF0ZXpsaGVjeHNveXNqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA2NDQzOTEsImV4cCI6MjEwNjIyMDM5MX0.upw9MEq05Gs3czsmnknR1d37I2n3a681XzTJU-MGWwE'
  };
  if (!window.supabase || !cfg.supabaseUrl || !cfg.supabaseAnonKey) {
    host.textContent = 'El servicio de noticias no está disponible temporalmente.';
    return;
  }
  var db = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function date(v) { var d=new Date(v); return isNaN(d.getTime())?'':d.toLocaleString('es-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'}); }
  function postCard(p) {
    var href='/story.html?slug='+encodeURIComponent(p.slug||'');
    return '<article class="es-item"><div class="es-meta">'+esc(p.section||'808 Noticias')+' · '+esc(p.author_name||'Equipo 808')+' · '+esc(date(p.created_at))+'</div><h2><a href="'+esc(href)+'" lang="en">'+esc(p.title)+'</a></h2><p lang="en">'+esc(String(p.body||'').replace(/\[\[gps:[^\]]+\]\]/g,' ').slice(0,300))+'</p><a class="es-read" href="'+esc(href)+'">Abrir reportaje original ↗</a><span class="es-meta"> · Contenido original; la traducción se publica cuando está revisada.</span></article>';
  }
  function wireCard(p) {
    var href=/^https:\/\//i.test(p.article_url||'')?p.article_url:'#';
    return '<article class="es-item"><div class="es-meta">Hilo de noticias · '+esc(p.island_area||'Hawái')+' · '+esc(p.source_name||p.source_domain||'Fuente')+' · '+esc(date(p.published_at))+'</div><h2><a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer" lang="en">'+esc(p.title)+'</a></h2><p lang="en">'+esc(p.summary||'')+'</p><a class="es-read" href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">Leer en la fuente original ↗</a><span class="es-meta"> · La fuente puede publicar en inglés.</span></article>';
  }
  function reportCard(p) {
    var label=/verified|confirmed/i.test(p.confidence||'')?'Informe publicado':'Informe en desarrollo';
    return '<article class="es-item"><div class="es-meta">'+esc(label)+' · '+esc(p.kind||'Actualización')+' · '+esc(p.dateline||'Hawái')+' · '+esc(date(p.ts))+'</div><h2>'+esc(p.headline)+'</h2><p>'+esc(p.summary||'')+'</p>'+(p.safety?'<p><strong>Nota de seguridad:</strong> '+esc(p.safety)+'</p>':'')+'</article>';
  }
  var requests=[];
  if (mode==='news' || mode==='wire') {
    requests.push(db.from('808_news_posts').select('id,slug,section,topic,title,body,author_name,created_at').eq('status','published').in('section',['news','sports','schools','outdoors','government']).order('created_at',{ascending:false}).limit(35));
    requests.push(db.from('808_news_feed_items').select('title,summary,article_url,source_name,source_domain,category,island_area,published_at').eq('status','published').order('published_at',{ascending:false}).limit(60));
    if (mode==='wire') requests.push(db.from('808_news_reports').select('id,ts,kind,dateline,confidence,headline,summary,safety').eq('published',true).order('ts',{ascending:false}).limit(40));
  } else if (mode==='sports') {
    requests.push(db.from('808_news_posts').select('id,slug,section,topic,title,body,author_name,created_at').eq('status','published').eq('section','sports').order('created_at',{ascending:false}).limit(40));
  } else if (mode==='community') {
    requests.push(db.from('808_news_posts').select('id,slug,section,topic,title,body,author_name,created_at').eq('status','published').eq('section','community').order('created_at',{ascending:false}).limit(40));
  } else if (mode==='events') {
    requests.push(db.from('808_news_posts').select('id,slug,section,topic,title,body,author_name,created_at').eq('status','published').eq('section','community').eq('topic','events').order('created_at',{ascending:false}).limit(40));
  }
  Promise.all(requests).then(function(results) {
    results.forEach(function(r){if(r.error)throw r.error;});
    var items=[];
    if(mode==='news'||mode==='wire') {
      items=(results[0].data||[]).map(function(x){return {type:'post',date:x.created_at,data:x};})
        .concat((results[1].data||[]).map(function(x){return {type:'wire',date:x.published_at,data:x};}));
      if(mode==='wire') items=items.concat((results[2].data||[]).map(function(x){return {type:'report',date:x.ts,data:x};}));
    } else items=(results[0].data||[]).map(function(x){return {type:'post',date:x.created_at,data:x};});
    items.sort(function(a,b){return new Date(b.date)-new Date(a.date);});
    host.innerHTML=items.length?items.map(function(x){return x.type==='post'?postCard(x.data):x.type==='wire'?wireCard(x.data):reportCard(x.data);}).join(''):'<div class="es-empty">Todavía no hay publicaciones en esta sección. Vuelve pronto para ver las actualizaciones verificadas de las islas.</div>';
  }).catch(function(e){host.innerHTML='<div class="es-empty">No pudimos cargar las publicaciones. <button type="button" id="es-retry">Intentar de nuevo</button><p>'+esc(e.message||'Error de conexión')+'</p></div>';var b=document.getElementById('es-retry');if(b)b.onclick=function(){location.reload();};});
})();