/* HI 808! adaptive palette follows Hawaii Standard Time, not the visitor's device timezone. */
(function () {
  'use strict';
  function applyIslandDaypart() {
    try {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Pacific/Honolulu', hour: '2-digit', hourCycle: 'h23'
      }).formatToParts(new Date());
      var hourPart = parts.find(function (part) { return part.type === 'hour'; });
      var hour = Number(hourPart && hourPart.value);
      var daypart = hour >= 5 && hour < 11 ? 'morning'
        : hour >= 11 && hour < 16 ? 'afternoon'
        : hour >= 16 && hour < 20 ? 'evening' : 'night';
      document.documentElement.setAttribute('data-hi808-daypart', daypart);
      document.documentElement.setAttribute('data-hi808-timezone', 'Pacific/Honolulu');
    } catch (_) {
      document.documentElement.setAttribute('data-hi808-daypart', 'morning');
    }
  }
  applyIslandDaypart();
  window.setInterval(applyIslandDaypart, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) applyIslandDaypart();
  });
})();
