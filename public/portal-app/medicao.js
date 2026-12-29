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

  /* ---------- contexto da página ---------- */
  var CHAVES = ['local', 'destino', 'arquivo', 'anunciante', 'posicao', 'peca', 'materia', 'method', 'content_type', 'item_id', 'rede', 'curso', 'evento_nome',
    'sugestao', 'escolha', 'termo', 'tipo_erro', 'pagina_url', 'pagina_titulo'];
  var TIPOS = [[/^\/$/, 'home_antiga'], [/^\/academy$/, 'academy'], [/^\/academy\/catalogo$/, 'academy_catalogo'], [/^\/academy\/curso\//, 'academy_curso'],
    [/^\/materiais$/, 'materiais'], [/^\/materiais\//, 'material'], [/^\/eventos$/, 'eventos'], [/^\/eventos\//, 'evento'],
    [/^\/(quem-somos|sobre|contato)$/, 'institucional'], [/^\/(politica-[^/]*|termos)$/, 'legal']];
  function caminho() { return location.pathname.replace(/\/+$/, '') || '/'; }
  function corta(v, n) { return typeof v === 'string' ? v.slice(0, n || 100) : v; }
  function contexto() {
    function meta(nome) { var el = document.querySelector('meta[name="sl-' + nome + '"]'); return (el && el.getAttribute('content')) || undefined; }
    var tipo = meta('tipo');
    if (!tipo) {
      var p = caminho();
      tipo = 'outro';
      for (var i = 0; i < TIPOS.length; i++) if (TIPOS[i][0].test(p)) { tipo = TIPOS[i][1]; break; }
    }
    return { tipo_pagina: tipo, editoria: corta(meta('editoria')), autor: corta(meta('autor')) };
  }
  /* quem entra pela raiz é levado ao portal: a origem verdadeira (Google, Instagram) vem guardada pelo index.html */
  function referencia() {
    var r = document.referrer;
    try {
      var g = sessionStorage.getItem('sl-ref');
      sessionStorage.removeItem('sl-ref');
      if (g && r.replace(/[?#].*$/, '') === location.origin + '/') r = g;
    } catch (e) {}
    return corta(r, 1000) || undefined;
  }
  function ultimoTrecho(p) { return p.replace(/\/+$/, '').split('/').pop() || undefined; }
  function slug(re) { var m = re.exec(location.pathname); return m ? m[1] : undefined; }
  function rotulo(el) { return (el && el.textContent.replace(/\s+/g, ' ').trim()) || undefined; }
  /* em que parte da página o link está */
  function onde(a) {
    function em(s) { return a.closest(s); }
    if (em('.explorar__dica, .sug-linha')) return 'sugestao';
    if (em('.explorar')) return 'explorar';
    if (em('.gaveta')) return 'menu';
    var h = em('header');
    // cabeçalho de matéria, lista ou seção não é o topo do site
    if (em('.hd') || (h && !h.matches('.mat-h, .lh, .sec__h') && !h.closest('article, section, aside, [role="dialog"]'))) return 'cabecalho';
    var f = em('footer');
    if (em('.ft') || (f && !f.matches('.mat-pe') && !f.closest('article'))) return 'rodape';
    if (em('.comp')) return 'compartilhar';
    if (em('.apoio')) return 'patrocinadores';
    if (em('.mat-lado, .lista__lado')) return 'lateral';
    // cartões também são <article>: matéria é só o texto aberto
    if (em('article[data-artigo], article.portal-article')) return 'materia';
    return 'conteudo';
  }

  /** Evento para o Tag Manager. Nunca mandar e-mail, telefone ou nome de visitante. */
  window.slEvento = function (nome, params) {
    if (!ligado || privado()) return;
    var p = params || {};
    var d = contexto();
    // todas as chaves vão sempre: assim um evento não herda o valor do anterior
    CHAVES.forEach(function (k) { d[k] = corta(p[k], k === 'pagina_url' ? 1000 : 100); });
    if (nome === 'share') {
      d.content_type = d.content_type || d.tipo_pagina;
      d.item_id = d.item_id || corta(ultimoTrecho(location.pathname));
    }
    d.event = nome;
    window.dataLayer.push(d);
  };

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
      var c = contexto();
      c.pagina_referencia = referencia();
      window.dataLayer.push(c);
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
    window.slEvento('cookies_escolha', { escolha: sim ? 'aceito' : 'recusado' });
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
  var ultimoCaminho = caminho();
  var espera = 0;
  /* troca de página sem recarregar: a primeira visualização é da tag do Google, as seguintes saem daqui */
  function paginaVirtual(jaLigado) {
    if (caminho() === ultimoCaminho) return;
    ultimoCaminho = caminho();
    clearTimeout(espera);
    // se o Tag Manager só ligou agora (a primeira página era privada), a tag do Google já conta esta
    if (!jaLigado || privado()) return;
    espera = setTimeout(function () { // o título demora um instante para mudar
      window.slEvento('pagina_virtual', { pagina_url: location.href.split('#')[0], pagina_titulo: document.title });
    }, 350);
  }
  function conferir() {
    var agora = privado();
    if (ligado && agora !== eraPrivado) {
      // as tags já carregadas não saem da página: nas áreas privadas ficam sem permissão para gravar
      gtag('consent', 'update', consentimento(!agora && escolha() === 'aceito'));
    }
    eraPrivado = agora;
    var jaLigado = ligado;
    if (agora) { paginaVirtual(jaLigado); fechar(); return; }
    ligar();
    paginaVirtual(jaLigado);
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

  /* ---------- eventos (lista completa em docs/medicao/LEIA-ME.md) ---------- */
  /* um clique num link = um evento; banners e patrocinadores são contados pelo portal.js */
  function clicou(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || !ligado || privado() || a.closest('.ad, [data-apoio]')) return;
    var u;
    try { u = new URL(a.href, location.href); } catch (err) { return; }
    var h = u.hostname.replace(/^www\./, '');
    var local = onde(a);
    function de(re) { return re.test(h); }
    function manda(nome, p) { p = p || {}; if (nome !== 'share') p.local = local; window.slEvento(nome, p); }
    function compartilhou(rede) { manda('share', { method: rede }); }

    if (a.hasAttribute('data-inscricao')) return manda('evento_inscricao_clique', { evento_nome: slug(/^\/eventos\/([^/]+)/) || rotulo(a) });
    if (h === 'wa.me' || h === 'api.whatsapp.com') {
      var numero = (u.searchParams.get('phone') || u.pathname).replace(/\D/g, '');
      var msg = u.searchParams.get('text') || '';
      if (!numero && msg && /^\/(send\/?)?$/.test(u.pathname)) return compartilhou('whatsapp');
      return manda(numero && /anunciar|patrocin/i.test(msg) ? 'anunciar_clique' : 'whatsapp_clique');
    }
    if (de(/(^|\.)linkedin\.com$/) && /^\/(sharing|shareArticle)/.test(u.pathname)) return compartilhou('linkedin');
    if (de(/(^|\.)facebook\.com$/) && /^\/sharer/.test(u.pathname)) return compartilhou('facebook');
    if (de(/^(twitter|x)\.com$/) && /^\/(intent|share)/.test(u.pathname)) return compartilhou('x');
    if (h === 'chat.whatsapp.com') return manda('grupo_clique');
    if (de(/(^|\.)substack\.com$/)) return manda('newsletter_clique');
    if (h === 'quero1sindico.com') return manda(/^\/cadastro(\/|$)/.test(u.pathname) ? 'cadastrar_sindico_clique' : 'quero_sindico_clique');
    if (de(/(^|\.)kiwify\.com(\.br)?$/)) {
      return manda('curso_compra_clique', { curso: a.getAttribute('data-curso') || slug(/^\/academy\/curso\/([^/]+)/) || rotulo(document.querySelector('h1')) });
    }
    if (de(/(^|\.)sympla\.com(\.br)?$/)) return manda('evento_inscricao_clique', { evento_nome: slug(/^\/eventos\/([^/]+)/) || rotulo(a) });
    var rede = /(^|\.)(instagram|youtube|linkedin|facebook)\.com$/.exec(h);
    if (rede || h === 'youtu.be') return manda('rede_social_clique', { rede: rede ? rede[2] : 'youtube' });
    if (u.protocol === 'mailto:' || u.protocol === 'tel:') return manda('contato_clique', { destino: u.protocol === 'tel:' ? 'telefone' : 'email' });
    if (/\.(pdf|docx|xlsx|zip)$/i.test(u.pathname) || a.hasAttribute('download')) {
      manda('material_baixado', { arquivo: a.getAttribute('download') || u.pathname.split('/').pop() });
    } else if (local === 'sugestao') window.slEvento('sugestao_clique', { sugestao: rotulo(a) });
  }
  document.addEventListener('click', clicou, true);
  document.addEventListener('auxclick', clicou, true);

  ligar();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', conferir);
  else conferir();
})();
