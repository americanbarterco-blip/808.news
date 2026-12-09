/* HI808.news global tropical identity. Safe to load on every public HTML page. */
(function(){
  'use strict';
  var mark = '<svg class="hi808-tropical-mark" viewBox="0 0 160 112" role="img" aria-label="HI808.news tropical island logo" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="hi808-sky" x2="0" y2="1"><stop stop-color="#ffd879"/><stop offset="1" stop-color="#f28c75"/></linearGradient><linearGradient id="hi808-sea" x2="0" y2="1"><stop stop-color="#57c9c1"/><stop offset="1" stop-color="#167b83"/></linearGradient></defs><path fill="url(#hi808-sky)" d="M8 62a72 52 0 0 1 144 0z"/><circle cx="80" cy="48" r="23" fill="#fff1b8"/><path d="M8 67q22-12 44 0t44 0 56 0v37H8z" fill="url(#hi808-sea)"/><path d="M10 79q22-10 44 0t44 0 52 0M10 91q22-9 44 0t44 0 52 0" fill="none" stroke="#e8ffff" stroke-width="3" opacity=".8"/><path d="M37 76Q51 50 43 25" fill="none" stroke="#315c3f" stroke-width="5" stroke-linecap="round"/><path d="M43 27Q23 14 15 25q16 0 28 7Q27 5 39 5q8 10 7 25Q51 8 63 11q-3 13-17 22Q66 21 72 31q-14 8-28 5" fill="#477c4b"/><path d="M124 75q-9-16-4-29" fill="none" stroke="#315c3f" stroke-width="4" stroke-linecap="round"/><path d="M120 47q-14-10-20-2 12 0 20 5-10-17-1-18 7 7 6 19 6-17 15-13-3 11-14 17 16-8 21 1-10 6-23 2" fill="#477c4b"/><path d="M103 34c-8-9-18-1-14 8 3 6 11 8 14 14 3-6 11-8 14-14 4-9-6-17-14-8z" fill="#ed7891" stroke="#fff1d6" stroke-width="2"/><circle cx="103" cy="46" r="4" fill="#ffd36a"/><rect x="24" y="65" width="112" height="34" rx="10" fill="#123e4b" stroke="#fff1d6" stroke-width="2"/><text x="80" y="88" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="21" fill="#fff">HI808<tspan fill="#f5c65b">.news</tspan></text></svg>';
  function decorate(){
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
      if(main.querySelector(':scope > .hi808-tropical-page-header')) return;
      var banner=document.createElement('div');banner.className='hi808-tropical-page-header';banner.setAttribute('aria-hidden','true');
      banner.innerHTML='<div class="hi808-header-art">'+mark+'</div><div class="hi808-header-copy"><span>ALOHA • HAWAIʻI</span><b>HI808.news</b><small>Your island connection</small></div>';
      main.insertBefore(banner,main.firstChild);
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',decorate);else decorate();
})();