/* SíndicoLab: aviso de cookies, Google Consent Mode v2 e Google Tag Manager.
   Um arquivo só, sem dependências, usado pelo portal (PHP) e pelo site (React). Carregar no <head>, sem defer.
   Nunca mandar e-mail, nome ou telefone para a dataLayer. */
(function () {
  'use strict';
  var GTM_ID = 'GTM-NTVMM7D5';

  if (window.__slMedicao) return;
  window.__slMedicao = 1;

  var CHAVE = 'sl-cookies';
  var PRAZO = 365 * 24 * 60 * 60 * 1000; // pergunta de novo em 12 meses
  var HOSTS = ['sindicolab.com', 'www.sindicolab.com', 'sindicolab.com.br', 'www.sindicolab.com.br'];
  var host = location.hostname;
  var teste = false;
  if (host === 'localhost' || host === '127.0.0.1') {
    teste = /[?&]medicao=teste(&|$)/.test(location.search);
    try { if (teste) sessionStorage.setItem('sl-medicao-teste', '1'); else teste = sessionStorage.getItem('sl-medicao-teste') === '1'; } catch (e) {}
  }
  var hostOk = HOSTS.indexOf(host) >= 0 || teste;
  /* painéis e páginas logadas da Academy ficam fora */
  function privado() {
    var p = location.pathname.replace(/\/+$/, '') || '/';
    return /^\/(portal\/painel|admin|empresa|academy\/(login|definir-senha|inicio))(\/|$)/.test(p) || /^\/academy\/.*\/aprender$/.test(p);
  }
  /* há o que consentir: Tag Manager configurado ou AdSense na página (o portal põe a meta quando há ID de editor) */
  function ativo() { return hostOk && !!(GTM_ID || document.querySelector('meta[name="google-adsense-account"]')); }

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }

  function escolha() {
    try {
      var g = JSON.parse(localStorage.getItem(CHAVE) || 'null');
      if (g && (g.v === 'aceito' || g.v === 'recusado') && Date.now() - g.d < PRAZO) return g.v;
    } catch (e) {}
    return memoria;
  }
  var memoria = null; // navegador sem localStorage: vale só nesta página
  function consentimento(sim) {
    var v = sim ? 'granted' : 'denied';
    return { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v };
  }
  function anunciosSemPerfil(sim) {
    (window.adsbygoogle = window.adsbygoogle || []).requestNonPersonalizedAds = sim ? 0 : 1;
  }

  var ligado = false;
  function ligar() {
    if (ligado || privado() || !ativo()) return;
    ligado = true;
    var padrao = consentimento(false);
    padrao.functionality_storage = 'granted';
    padrao.security_storage = 'granted';
    padrao.wait_for_update = 500;
    gtag('consent', 'default', padrao);
    var e = escolha();
    if (e) gtag('consent', 'update', consentimento(e === 'aceito'));
    anunciosSemPerfil(e === 'aceito');
    if (GTM_ID) {
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(GTM_ID);
      document.head.appendChild(s);
    }
  }

  function apagarCookies() {
    var dominios = ['', '; domain=' + host, '; domain=.' + host.replace(/^www\./, '')];
    document.cookie.split(';').forEach(function (c) {
      var nome = c.split('=')[0].trim();
      if (!/^(_ga|_gid|_gat|_gcl|__gads|__gpi|__eoi)/.test(nome)) return;
      dominios.forEach(function (d) { document.cookie = nome + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d; });
    });
  }

  /* ---------- aviso ---------- */
  var caixa = null;
  var voltarFoco = null;
  var CSS =
    '#sl-aviso{position:fixed;left:12px;right:12px;bottom:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;box-sizing:border-box;max-width:760px;max-height:70vh;overflow:auto;margin:0 auto;' +
    'display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px;padding:16px 18px;background:#fff;color:#1d2438;border:1px solid rgba(47,91,234,.16);border-radius:18px;' +
    'box-shadow:0 18px 50px -18px rgba(12,19,38,.35);font:14px/1.5 "Mona Sans",Inter,system-ui,sans-serif;text-align:left}' +
    '#sl-aviso *{box-sizing:border-box}' +
    '#sl-aviso p{flex:1 1 320px;margin:0;color:#1d2438;font:inherit}' +
    '#sl-aviso a{color:#2a4fd0;text-decoration:underline}' +
    '#sl-aviso .sl-b{display:flex;gap:10px;flex:1 0 auto;justify-content:flex-end}' +
    '#sl-aviso button{flex:1 1 0;min-width:116px;min-height:44px;margin:0;padding:10px 18px;border:0;border-radius:999px;cursor:pointer;color:#fff;background:linear-gradient(135deg,#2950d8,#6a3fd8);font:600 14px/1.2 inherit;font-family:inherit}' +
    '#sl-aviso button:hover{filter:brightness(1.1)}' +
    '#sl-aviso a:focus-visible,#sl-aviso button:focus-visible{outline:3px solid #0c1326;outline-offset:2px}' +
    /* enquanto o aviso está aberto, o rodapé continua alcançável e o botão de conversa sobe */
    'html.sl-com-aviso body{padding-bottom:var(--sl-aviso,0px)}' +
    'html.sl-com-aviso .wa-dock{bottom:var(--sl-aviso,0px)!important}';

  function medir() {
    if (caixa) document.documentElement.style.setProperty('--sl-aviso', (caixa.offsetHeight + 24) + 'px');
  }
  function fechar() {
    if (!caixa) return;
    caixa.parentNode.removeChild(caixa);
    caixa = null;
    document.documentElement.classList.remove('sl-com-aviso');
    window.removeEventListener('resize', medir);
    if (voltarFoco && document.contains(voltarFoco)) voltarFoco.focus();
    voltarFoco = null;
  }
  function decidir(sim) {
    memoria = sim ? 'aceito' : 'recusado';
    try { localStorage.setItem(CHAVE, JSON.stringify({ v: memoria, d: Date.now() })); } catch (e) {}
    if (ligado) gtag('consent', 'update', consentimento(sim));
    anunciosSemPerfil(sim);
    if (!sim) apagarCookies();
    fechar();
  }
  function botao(texto, fazer) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = texto;
    b.addEventListener('click', fazer);
    return b;
  }
  function abrir(pedido) {
    if (!document.body) return;
    if (caixa) { if (pedido) caixa.querySelector('button').focus(); return; }
    if (!document.getElementById('sl-aviso-css')) {
      var st = document.createElement('style');
      st.id = 'sl-aviso-css';
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    caixa = document.createElement('div');
    caixa.id = 'sl-aviso';
    caixa.setAttribute('role', 'region');
    caixa.setAttribute('aria-label', 'Aviso de cookies');
    var p = document.createElement('p');
    var b = document.createElement('div');
    b.className = 'sl-b';
    if (ativo()) {
      p.innerHTML = 'Cookies de medição de audiência e de publicidade só são usados se você aceitar. Recusar não muda o que você pode ler. <a href="/politica-de-privacidade">Política de privacidade</a>';
      b.appendChild(botao('Aceitar', function () { decidir(true); }));
      b.appendChild(botao('Recusar', function () { decidir(false); }));
    } else {
      p.innerHTML = 'No momento, não há cookies de medição nem de publicidade ativos nesta página. <a href="/politica-de-privacidade">Política de privacidade</a>';
      b.appendChild(botao('Fechar', fechar));
    }
    caixa.appendChild(p);
    caixa.appendChild(b);
    // no começo do body para ser um dos primeiros no teclado (a posição na tela é fixa)
    document.body.insertBefore(caixa, document.body.firstChild);
    document.documentElement.classList.add('sl-com-aviso');
    medir();
    window.addEventListener('resize', medir);
    if (pedido) { voltarFoco = document.activeElement; caixa.querySelector('button').focus(); }
  }

  /** Reabre o aviso ("Preferências de cookies"). */
  window.slCookies = function () { abrir(true); };

  /* no React as páginas trocam sem recarregar: o que vale é o endereço atual */
  var eraPrivado = privado();
  function conferir() {
    var agora = privado();
    if (ligado && agora !== eraPrivado) {
      // as tags já carregadas não saem da página: nas áreas privadas ficam sem permissão para gravar
      gtag('consent', 'update', consentimento(!agora && escolha() === 'aceito'));
    }
    eraPrivado = agora;
    if (agora) { fechar(); return; }
    ligar();
    if (ativo() && !escolha()) abrir(false);
  }

  ['pushState', 'replaceState'].forEach(function (fn) {
    var antes = history[fn];
    history[fn] = function () {
      var r = antes.apply(this, arguments);
      setTimeout(conferir, 0);
      return r;
    };
  });
  window.addEventListener('popstate', function () { setTimeout(conferir, 0); });

  /* ---------- eventos (só estes três) ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || !ligado || privado()) return;
    var u;
    try { u = new URL(a.href, location.href); } catch (err) { return; }
    if (u.hostname === 'wa.me' || u.hostname === 'api.whatsapp.com') window.dataLayer.push({ event: 'whatsapp_clique' });
    else if (/(^|\.)substack\.com$/.test(u.hostname)) window.dataLayer.push({ event: 'newsletter_clique' });
    else if (/\.pdf$/i.test(u.pathname) || a.hasAttribute('download')) {
      window.dataLayer.push({ event: 'material_baixado', arquivo: a.getAttribute('download') || u.pathname.split('/').pop() });
    }
  }, true);

  ligar();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', conferir);
  else conferir();
})();
