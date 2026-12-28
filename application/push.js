/* HI808.news web push is intentionally disabled until 808 VAPID credentials and a Hawaii-specific push worker are deployed. */
(function () {
  'use strict';
  function add() {
    var footer = document.querySelector('footer .wrap');
    if (!footer || document.getElementById('pushBtn')) return;
    var b = document.createElement('button');
    b.id = 'pushBtn';
    b.type = 'button';
    b.disabled = true;
    b.textContent = '🔔 Notifications coming soon';
    b.title = 'HI808.news notifications will be enabled after the independent Hawaii alert service is configured.';
    b.style.cssText = 'display:block;margin:10px 0 0;background:#24384a;color:#9eafc0;border:0;border-radius:99px;padding:10px 18px;font:700 14px system-ui,sans-serif;cursor:not-allowed;opacity:.85';
    footer.appendChild(b);
  }
  window.Push808 = { open: function () { return false; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
