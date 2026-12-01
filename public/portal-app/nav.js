/* SíndicoLab — transições entre páginas e ponte para o Portal novo.
   Carregado no index.html do site (antes do app). Não altera nada do app além de:
   1) mostrar uma barra de progresso nas trocas de página;
   2) abrir /portal (e /noticias) como página completa, para servir o Portal novo. */
(function () {
  if (window.__slNav) return; window.__slNav = 1;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var css = '#sl-pbar{position:fixed;left:0;top:0;height:3px;width:100%;z-index:2147483646;pointer-events:none;background:linear-gradient(90deg,#ffb020,#ff7a1a);transform:scaleX(0);transform-origin:left;opacity:0;box-shadow:0 0 10px rgba(255,160,32,.6)}' +
    '#sl-pbar.run{opacity:1;animation:slRun 2.4s cubic-bezier(.1,.7,.2,1) forwards}' +
    '#sl-pbar.done{animation:none;transform:scaleX(1);opacity:0;transition:transform .2s ease-out,opacity .3s .15s}' +
    '@keyframes slRun{from{transform:scaleX(0)}to{transform:scaleX(.85)}}' +
    'html.sl-leaving body{opacity:.4;transition:opacity .16s}' +
    '@media (prefers-reduced-motion:reduce){#sl-pbar.run{animation:none;transform:scaleX(.85)}html.sl-leaving body{opacity:1}}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);
  var bar;
  function ensure() { if (!bar) { bar = document.createElement('div'); bar.id = 'sl-pbar'; bar.setAttribute('aria-hidden', 'true'); (document.body || document.documentElement).appendChild(bar); } return bar; }
  var doneT;
  function start() { var b = ensure(); clearTimeout(doneT); b.classList.remove('done'); void b.offsetWidth; b.classList.add('run'); }
  function done(delay) { clearTimeout(doneT); doneT = setTimeout(function () { var b = ensure(); b.classList.add('done'); setTimeout(function () { b.classList.remove('run', 'done'); }, 450); }, delay || 0); }

  function isPortal(path) { return /^\/(portal|noticias)(\/|$)/.test(path); }
  function full(href) { start(); document.documentElement.classList.add('sl-leaving'); setTimeout(function () { location.assign(href); }, reduce ? 0 : 140); }

  /* links clicados para o portal: página completa */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    var u; try { u = new URL(a.href, location.href); } catch (_) { return; }
    if (u.origin !== location.origin) return;
    if (isPortal(u.pathname)) { e.preventDefault(); e.stopPropagation(); full(u.pathname + u.search + u.hash); }
  }, true);

  /* navegação feita pelo app (pushState): barra de progresso, e portal como página completa */
  ['pushState', 'replaceState'].forEach(function (fn) {
    var orig = history[fn];
    history[fn] = function (state, title, url) {
      if (url != null) {
        var u; try { u = new URL(url, location.href); } catch (_) { u = null; }
        if (u && u.origin === location.origin && u.pathname !== location.pathname) {
          if (isPortal(u.pathname)) { full(u.pathname + u.search + u.hash); return; }
          if (fn === 'pushState') { start(); done(380); }
        }
      }
      return orig.apply(this, arguments);
    };
  });
  window.addEventListener('popstate', function () { if (isPortal(location.pathname)) { location.reload(); return; } start(); done(380); });
  /* canonical: o app deixa todas as páginas apontando para a home ("/"), o que faz o Google
     tratar /materiais, /eventos, /academy etc. como cópias da home. Aqui cada página aponta para si mesma. */
  function syncCanon() {
    var p = location.pathname.replace(/\/+$/, '') || '/';
    if (isPortal(p)) return;
    var href = 'https://sindicolab.com.br' + p;
    var l = document.querySelector('link[rel="canonical"]'); if (l) l.setAttribute('href', href);
    var o = document.querySelector('meta[property="og:url"]'); if (o) o.setAttribute('content', href);
  }
  function syncSoon() { setTimeout(syncCanon, 0); setTimeout(syncCanon, 600); }
  ['pushState', 'replaceState'].forEach(function (fn) { var o = history[fn]; history[fn] = function () { var r = o.apply(this, arguments); syncSoon(); return r; }; });
  window.addEventListener('popstate', syncSoon);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncSoon); else syncSoon();

  window.addEventListener('pageshow', function (e) { if (e.persisted) { document.documentElement.classList.remove('sl-leaving'); if (bar) bar.classList.remove('run'); } });
})();
