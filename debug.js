/* Phone check: open the site with ?debug at the end of the link
   (https://tib-el-ward.github.io/?debug) and a box shows what works.
   Normal visitors never see it. Plain old JavaScript so it runs everywhere. */
(function () {
  var on = /debug/.test(location.search);
  var lines = [];
  function add(s) { lines.push(String(s)); if (on) paint(); }
  window.__diag = add;

  var oldWarn = console.warn, oldErr = console.error;
  console.warn = function () { add('WARN ' + [].slice.call(arguments).map(String).join(' ')); oldWarn.apply(console, arguments); };
  console.error = function () { add('ERROR ' + [].slice.call(arguments).map(String).join(' ')); oldErr.apply(console, arguments); };
  window.addEventListener('error', function (e) { add('JS ERROR ' + e.message + ' @' + (e.filename || '') + ':' + (e.lineno || '')); });
  window.addEventListener('unhandledrejection', function (e) { add('PROMISE ' + (e.reason && (e.reason.stack || e.reason))); });
  if (!on) return;

  var box;
  function paint() {
    if (!document.body) return;
    if (!box) {
      box = document.createElement('pre');
      box.style.cssText = 'position:fixed;left:6px;right:6px;bottom:6px;max-height:55vh;overflow:auto;z-index:99999;' +
        'background:#fff;color:#000;font:11px/1.35 monospace;padding:8px;border:2px solid #a8325e;white-space:pre-wrap;word-break:break-all';
      document.body.appendChild(box);
    }
    box.textContent = lines.join('\n');
  }

  add('site version: v4');
  add('browser: ' + navigator.userAgent);
  add('screen: ' + innerWidth + 'x' + innerHeight + ' @' + (window.devicePixelRatio || 1) + 'x');
  try {
    var c = document.createElement('canvas');
    var g2 = c.getContext('webgl2'), g1 = g2 ? null : c.getContext('webgl');
    add('WebGL2: ' + (g2 ? 'yes' : 'NO') + (g2 ? '' : ' | WebGL1: ' + (g1 ? 'yes' : 'NO')));
  } catch (e) { add('WebGL test failed: ' + e); }
  add('reduced motion: ' + matchMedia('(prefers-reduced-motion: reduce)').matches);

  document.addEventListener('DOMContentLoaded', paint);
  setTimeout(function () {
    var els = document.querySelectorAll('.three'), ok = 0;
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (/is-3d/.test(e.className) && e.querySelector('canvas')) ok++;
      else add('not 3D: ' + e.className + ' (' + e.clientWidth + 'x' + e.clientHeight + ')');
    }
    add('3D bottles working: ' + ok + ' of ' + els.length);
  }, 8000);
})();
