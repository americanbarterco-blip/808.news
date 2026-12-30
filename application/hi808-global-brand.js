/* HI808.news global tropical identity. Safe to load on every public HTML page. */
(function(){
  'use strict';
  var mark = '<img class="hi808-tropical-mark" src="/hi808-approved-logo.webp" alt="HI808.news approved tropical logo" loading="eager" decoding="async">';
  function pinHeader(){
    var header=document.querySelector('header');
    if(!header) return;
    var sync=function(){document.documentElement.style.setProperty('--hi808-header-height',header.getBoundingClientRect().height+'px');};
    sync();
    if(window.ResizeObserver){var observer=new ResizeObserver(sync);observer.observe(header);}
    window.addEventListener('resize',sync,{passive:true});
  }
  function decorate(){
    document.querySelectorAll('header').forEach(function(header){
      var brand=header.querySelector('a.logo, a.brand, .logo, .brand');
      if(brand && !brand.dataset.hi808Branded){
        brand.dataset.hi808Branded='1';
        brand.classList.add('hi808-global-brand');
        brand.innerHTML=mark;
        if(brand.tagName!=='A') brand.setAttribute('role','img');
      } else if(!brand && !header.querySelector('.hi808-global-brand')){
        var a=document.createElement('a');a.href='/';a.className='hi808-global-brand';a.innerHTML=mark;header.insertBefore(a,header.firstChild);
      }
    });
    document.querySelectorAll('main').forEach(function(main){
      if(location.pathname==='/' || location.pathname==='/index.html') return;
      if(main.querySelector(':scope > .hi808-tropical-page-header')) return;
      var banner=document.createElement('div');banner.className='hi808-tropical-page-header';banner.setAttribute('aria-hidden','true');
      banner.innerHTML='<div class="hi808-header-art">'+mark+'</div>';
      main.insertBefore(banner,main.firstChild);
    });
  }
  function init(){decorate();pinHeader();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();