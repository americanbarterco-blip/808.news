/* HI808.news global tropical identity. Safe to load on every public HTML page. */
(function(){
  'use strict';
  var mark = '<img class="hi808-tropical-mark" src="/hi808-logo-clear.png" alt="HI808.news approved tropical logo" loading="eager" decoding="async">';
  function theme(){
    if(document.querySelector('link[href*="hi808-brand.css"]')) return;
    var l=document.createElement('link');l.rel='stylesheet';l.href='/hi808-brand.css?v=20261230.1';document.head.appendChild(l);
  }
  function decorate(){
    theme();
    if(!/^\/(es\/)?(index\.html)?$/.test(location.pathname)) document.documentElement.classList.add('hi808-inner');
    document.querySelectorAll('header').forEach(function(header){
      var brand=header.querySelector('a.logo, a.brand, .logo, .brand');
      if(brand && !brand.dataset.hi808Branded){
        brand.dataset.hi808Branded='1';
        brand.classList.add('hi808-global-brand');
        brand.innerHTML=mark+'<span><strong>HI808.news</strong><small>Aloha, Hawaiʻi!</small></span>';
        if(brand.tagName!=='A') brand.setAttribute('role','img');
      } else if(!brand && !header.querySelector('.hi808-global-brand')){
        var a=document.createElement('a');a.href='/';a.className='hi808-global-brand';a.innerHTML=mark+'<span><strong>HI808.news</strong><small>Aloha, Hawaiʻi!</small></span>';header.insertBefore(a,header.firstChild);
      }
    });
    document.querySelectorAll('main').forEach(function(main){
      if(location.pathname==='/' || location.pathname==='/index.html') return;
      if(main.querySelector(':scope > .hi808-tropical-page-header')) return;
      var banner=document.createElement('div');banner.className='hi808-tropical-page-header';banner.setAttribute('aria-hidden','true');
      banner.innerHTML='<div class="hi808-header-art">'+mark+'</div><div class="hi808-header-copy"><span>ALOHA • HAWAIʻI</span><b>HI808.news</b><small>Your island connection</small></div>';
      main.insertBefore(banner,main.firstChild);
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',decorate);else decorate();
})();