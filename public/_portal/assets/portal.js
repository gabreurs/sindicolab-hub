/* Portal SíndicoLab: menu, banners (sorteio, rodízio e contagem), leitura e ferramentas da matéria. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const disp = () => (innerWidth >= 1100 ? 'c' : innerWidth >= 700 ? 't' : 'p');

  // eventos do Tag Manager (medicao.js); não interfere na contagem própria do painel
  const mede = (n, p) => { try { window.slEvento && window.slEvento(n, p); } catch (_) {} };
  const trecho = (u) => u.split(/[?#]/)[0].replace(/\/+$/, '').split('/').pop();

  /* ---------- contagem (exibições, cliques, leitura) ---------- */
  let fila = [];
  let timer = 0;
  const enviar = () => {
    clearTimeout(timer);
    if (!fila.length) return;
    const corpo = JSON.stringify({ d: disp(), e: fila.splice(0, 40) });
    const ok = navigator.sendBeacon && navigator.sendBeacon('/portal/api/registro', new Blob([corpo], { type: 'application/json' }));
    if (!ok) fetch('/portal/api/registro', { method: 'POST', body: corpo, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
    if (fila.length) enviar();
  };
  const conta = (ev) => { fila.push(ev); clearTimeout(timer); timer = setTimeout(enviar, 3000); };
  addEventListener('pagehide', enviar);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && enviar());

  /* ---------- banners (mesmo mecanismo do portal da UC) ----------
     Cada espaço recebe UMA peça por página aberta, sorteada de novo a cada visita: exclusiva > campanha do assunto da página >
     geral; o sorteio é por campanha (peso) e depois entre as artes dela; a mesma peça e a mesma marca não repetem na página.
     Exibição: metade da peça visível por 1 s, uma vez por espaço. Clique: no máximo um a cada 5 s. ?banner=ID mostra só aquela
     peça e não conta (para print de devolutiva). */
  const mostra = +((location.search.match(/[?&]banner=(\d+)/) || [])[1] || 0);
  const usadas = new Set();
  const marcas = new Set();
  const pool = (lista, temas) => {
    const doTema = (x) => x.t && x.t.some((k) => temas.includes(k));
    if (mostra) { const m = lista.filter((x) => x.i === mostra); if (m.length) return m; }
    const ex = lista.filter((x) => x.x && (!x.t || doTema(x)));
    if (ex.length) return ex.filter(doTema).length ? ex.filter(doTema) : ex;
    const r = lista.filter(doTema);
    return r.length ? r : lista.filter((x) => !x.t);
  };
  const sortear = (lista, temas) => {
    let l = pool(lista, temas);
    if (!l.length) return null;
    const novas = l.filter((x) => !usadas.has(x.i) && !marcas.has(x.a));
    if (novas.length) l = novas;
    const camp = new Map();
    let soma = 0;
    l.forEach((x) => { if (!camp.has(x.c)) { camp.set(x.c, { p: x.p || 1, l: [] }); soma += x.p || 1; } camp.get(x.c).l.push(x); });
    let n = Math.random() * soma;
    let esc = [...camp.values()].pop();
    for (const c of camp.values()) { n -= c.p; if (n < 0) { esc = c; break; } }
    return esc.l[Math.floor(Math.random() * esc.l.length)];
  };
  // AdSense: um script só por página, carregado na primeira peça do Google sorteada
  let gads = '';
  const carregaGads = () => {
    if (!gads || document.querySelector('script[data-gads]')) return;
    const sc = document.createElement('script');
    sc.async = true; sc.crossOrigin = 'anonymous'; sc.dataset.gads = '1';
    sc.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(gads);
    document.head.appendChild(sc);
  };
  const html = (p, pos) => {
    if (p.k === 'adsense') return `<div class="peca peca--gads" data-i="${p.i}"><ins class="adsbygoogle" style="display:block" data-ad-client="${esc(gads)}" data-ad-slot="${esc(p.s)}" data-ad-format="${pos === 'materia-meio' ? 'fluid' : 'auto'}"${pos === 'materia-meio' ? ' data-ad-layout="in-article"' : ''} data-full-width-responsive="true"></ins></div>`;
    const tag = p.l ? 'a' : 'div';
    const at = p.l ? ` href="${esc(p.l)}"${/^(https?:)?\/\//i.test(p.l) ? ' target="_blank" rel="sponsored noopener"' : ''}` : '';
    let dentro;
    if (p.k === 'composta') {
      const s = p.s || {};
      // a Academy, sem foto, leva o ícone de vidro do site no lugar da foto
      const foto = s.foto || (s.tema === 'academy' ? '/_portal/marcas/icone-academy.webp' : '');
      const icone = !s.foto && foto;
      dentro = `<span class="pc__lp"><img class="pc__logo" src="${esc(s.logo)}" alt="${esc(p.a)}" loading="lazy"></span><span class="pc__corpo"><span class="pc__txt"><b>${esc(s.titulo)}</b>${s.texto ? `<span>${esc(s.texto)}</span>` : ''}</span>${s.cta ? `<span class="pc__cta">${esc(s.cta)}</span>` : ''}</span>${foto ? `<span class="pc__foto${icone ? ' pc__foto--icone' : ''}"><img src="${esc(foto)}" alt="" loading="lazy"></span>` : ''}`;
      return `<${tag} class="peca peca--comp pc--${esc(s.tema || 'base')}"${at} data-i="${p.i}" aria-label="${esc(p.a)}">${dentro}</${tag}>`;
    }
    dentro = p.m ? `<picture><source media="(max-width: 699px)" srcset="${esc(p.m)}"><img src="${esc(p.s)}" alt="${esc(p.a)}" loading="lazy"></picture>` : `<img src="${esc(p.s)}" alt="${esc(p.a)}" loading="lazy">`;
    return `<${tag} class="peca"${at} data-i="${p.i}" aria-label="${esc(p.a)}">${dentro}</${tag}>`;
  };

  const anotar = (ev, ja) => { if (mostra || navigator.webdriver) return; if (ja) { fila.push(ev); enviar(); } else conta(ev); };
  const medeBanner = (n, x, pos) => { if (mostra || navigator.webdriver) return; mede(n, { anunciante: x.a, posicao: pos, peca: String(x.i) }); };
  const vivos = new Map(); // espaço -> estado da peça mostrada
  const testar = (slot) => {
    const v = vivos.get(slot);
    if (!v || v.ok) return;
    clearTimeout(v.t);
    if (!v.dentro || document.visibilityState !== 'visible' || (v.img && (!v.img.complete || !v.img.naturalWidth))) return;
    v.t = setTimeout(() => { if (v.ok) return; v.ok = 1; anotar(['x', v.x.i, v.pos]); medeBanner('banner_visto', v.x, v.pos); }, 1000);
  };
  const olho = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((en) => {
    const v = vivos.get(en.target);
    if (!v) return;
    v.dentro = en.intersectionRatio >= 0.5;
    testar(en.target);
  }), { threshold: [0, 0.5, 0.75] }) : null;

  const preencher = (slot, lista) => {
    const pos = slot.dataset.pos;
    const temas = (slot.dataset.temas || '').split(' ').filter(Boolean);
    // sem o ID do editor salvo no painel, as peças do AdSense ficam de fora do sorteio
    const x = lista && lista.length ? sortear(gads ? lista : lista.filter((y) => y.k !== 'adsense'), temas) : null;
    if (!x) { slot.hidden = true; return; }
    usadas.add(x.i); marcas.add(x.a);
    const caixa = $('.ad__box', slot);
    caixa.innerHTML = html(x, pos).replace('class="peca', 'class="peca on');
    slot.classList.add('cheio');
    if (x.k === 'adsense') {
      slot.classList.add('ad--gads');
      const r = caixa.getBoundingClientRect();
      const ar = (caixa.style.aspectRatio || '').split('/').map(Number);
      if (ar.length === 2 && ar[0]) slot.style.setProperty('--min', Math.round(r.width * ar[1] / ar[0]) + 'px');
      carregaGads();
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (_) {}
    }
    slot.setAttribute('aria-label', 'Publicidade: ' + x.a);
    const img = x.k === 'composta' || x.k === 'adsense' ? null : $('img', caixa);
    const v = { x, pos, img, dentro: false, t: 0, ok: 0, cl: 0 };
    vivos.set(slot, v);
    if (img) img.addEventListener('load', () => testar(slot));
    if (pos === 'topo' && img) img.loading = 'eager';
    if (olho) olho.observe(slot);
    const clique = (e) => {
      if (e.type === 'auxclick' && e.button !== 1) return;
      if (!x.l || Date.now() - v.cl < 5000) return;
      v.cl = Date.now();
      if (!v.ok) { v.ok = 1; clearTimeout(v.t); anotar(['x', x.i, pos]); medeBanner('banner_visto', x, pos); }
      anotar(['c', x.i, pos], true);
      medeBanner('banner_clique', x, pos);
    };
    caixa.addEventListener('click', clique);
    caixa.addEventListener('auxclick', clique);
  };
  document.addEventListener('visibilitychange', () => vivos.forEach((v, s) => (document.visibilityState === 'visible' ? testar(s) : clearTimeout(v.t))));

  const slots = $$('[data-pos]');
  if (slots.length) {
    fetch('/portal/api/pecas', { credentials: 'same-origin', cache: 'no-store' }).then((r) => r.json()).then((inv) => {
      gads = inv.g || '';
      slots.forEach((s) => preencher(s, (inv.pos || {})[s.dataset.pos]));
      // ?banner=ID: leva a tela até o banner, para print
      if (mostra) setTimeout(() => { for (const [s, v] of vivos) if (v.x.i === mostra && s.offsetParent) { s.scrollIntoView({ block: 'center' }); break; } }, 600);
    }).catch(() => slots.forEach((s) => (s.hidden = true)));
  }

  /* logos dos patrocinadores: visível por 1 s conta uma vez por página; clique conta */
  const medeApoio = (n, el) => { if (mostra || navigator.webdriver) return; mede(n, { anunciante: el.title }); };
  const apoio = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((en) => {
    const el = en.target; const id = +el.dataset.apoio;
    clearTimeout(el._t);
    if (en.intersectionRatio >= 0.5 && document.visibilityState === 'visible') el._t = setTimeout(() => { if (el._ok) return; el._ok = 1; anotar(['x', id, 'apoiadores']); medeApoio('patrocinador_visto', el); apoio.unobserve(el); }, 1000);
  }), { threshold: [0, 0.5] }) : null;
  $$('[data-apoio]').forEach((el) => { apoio?.observe(el); el.addEventListener('click', () => { anotar(['c', +el.dataset.apoio, 'apoiadores'], true); medeApoio('patrocinador_clique', el); }); });

  /* ---------- leitura da matéria: conta depois de 15 s com a página aberta ou ao passar da metade do texto ---------- */
  const art = $('[data-artigo]');
  if (art) {
    let contou = false;
    const materia = trecho(location.pathname);
    const lido = () => { if (contou) return; contou = true; conta(['l', +art.dataset.artigo, '']); enviar(); mede('materia_lida', { materia }); };
    setTimeout(lido, 15000);
    const texto = $('#texto');
    const prog = $('#progress');
    // leitura completa: o fim do texto na tela, depois de pelo menos 10 s na página
    let concluiu = false;
    const fim = () => {
      if (concluiu || !texto || performance.now() < 10000 || document.visibilityState !== 'visible') return;
      const b = texto.getBoundingClientRect().bottom;
      if (b <= 0 || b > innerHeight) return;
      concluiu = true;
      mede('materia_concluida', { materia });
    };
    setTimeout(fim, 10100);
    addEventListener('scroll', () => {
      const h = document.documentElement;
      if (prog) prog.style.transform = `scaleX(${Math.min(1, h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight))})`;
      if (texto && texto.getBoundingClientRect().top + texto.offsetHeight / 2 < innerHeight) lido();
      fim();
    }, { passive: true });

    // tamanho do texto (guardado no navegador)
    const passos = [0.9, 1, 1.12, 1.25, 1.4];
    let f = 1; try { f = Math.max(0, Math.min(4, +localStorage.getItem('sl-fonte') || 1)); } catch (_) {}
    const aplica = () => { texto?.style.setProperty('--fs', passos[f]); try { localStorage.setItem('sl-fonte', f); } catch (_) {} };
    aplica();
    $$('[data-fonte]').forEach((b) => b.addEventListener('click', () => { f = Math.max(0, Math.min(4, f + +b.dataset.fonte)); aplica(); }));

    // ouvir a matéria (voz do próprio aparelho)
    const ouvir = $('[data-ouvir]');
    const rotulo = $('[data-ouvir-rotulo]');
    const estado = (on) => { ouvir.setAttribute('aria-pressed', on ? 'true' : 'false'); ouvir.setAttribute('aria-label', on ? 'Parar a leitura' : 'Ouvir a matéria'); if (rotulo) rotulo.textContent = on ? 'Lendo a matéria…' : 'Ouvir a matéria'; };
    if (ouvir && 'speechSynthesis' in window) {
      ouvir.addEventListener('click', () => {
        const fala = speechSynthesis.speaking;
        speechSynthesis.cancel();
        if (fala) { estado(false); return; }
        const u = new SpeechSynthesisUtterance([$('h1')?.textContent, ...$$('p, h2, h3, li', texto).filter((n) => !n.closest('.ad')).map((n) => n.textContent)].join('. '));
        u.lang = 'pt-BR'; u.rate = 1.02;
        const v = speechSynthesis.getVoices().find((x) => x.lang?.startsWith('pt'));
        if (v) u.voice = v;
        u.onend = () => estado(false);
        speechSynthesis.speak(u);
        estado(true);
        mede('ouvir_materia', { materia });
      });
    } else if (ouvir) ouvir.closest('.ouvir').querySelector('.ouvir__play').hidden = true;
  }

  /* ---------- copiar link ---------- */
  const toast = (m) => { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2000); };
  $$('[data-copiar]').forEach((b) => b.addEventListener('click', () => navigator.clipboard?.writeText(b.dataset.copiar).then(() => { toast('Link copiado'); mede('share', { method: 'copiar_link', item_id: trecho(b.dataset.copiar) }); }, () => toast('Não foi possível copiar'))));

  /* ---------- página não encontrada e busca sem resultado ---------- */
  if (document.body.classList.contains('p-404')) mede('pagina_404', { tipo_erro: '404', materia: location.pathname });
  const termo = ($('.busca-g input[name=q]')?.defaultValue || '').trim();
  // o que parecer e-mail, telefone ou documento não sai do navegador
  if (termo && $('.vazio-txt') && !termo.includes('@') && termo.replace(/\D/g, '').length < 8) mede('busca_sem_resultado', { termo });

  /* ---------- menu (gaveta) ---------- */
  const gav = $('#gaveta');
  const abrir = $('[data-abrir]');
  const fecha = () => { if (gav.hidden) return; gav.classList.remove('aberta'); abrir.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; setTimeout(() => (gav.hidden = true), reduz ? 0 : 300); abrir.focus(); };
  abrir?.addEventListener('click', () => { gav.hidden = false; requestAnimationFrame(() => gav.classList.add('aberta')); abrir.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; $('.gaveta__x', gav).focus(); });
  gav?.addEventListener('click', (e) => { if (e.target.closest('[data-fechar]')) fecha(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && gav && !gav.hidden) fecha(); });

  /* ---------- carrossel da abertura: 7 s por manchete, sem pausar no mouse (pedido do Bruno); para fora da tela ---------- */
  const palco = $('[data-palco]');
  if (palco) {
    const itens = $$('.palco__item', palco);
    const num = $('[data-n]', palco);
    const barra = $('.palco__barra i', palco);
    let i = 0; let t = 0; let visivel = true;
    const corre = () => { if (!barra || reduz) return; barra.classList.remove('anda'); void barra.offsetWidth; barra.classList.add('anda'); };
    const mostra = (n) => {
      const ant = itens[i]; i = (n + itens.length) % itens.length; const nova = itens[i];
      if (ant !== nova) {
        ant.classList.remove('on'); ant.setAttribute('aria-hidden', 'true'); $$('a', ant).forEach((a) => a.setAttribute('tabindex', '-1'));
        nova.classList.add('on'); nova.removeAttribute('aria-hidden'); $$('a', nova).forEach((a) => { if (!a.classList.contains('palco__img')) a.removeAttribute('tabindex'); });
        const img = $('img[loading=lazy]', nova); if (img) img.loading = 'eager';
      }
      if (num) num.textContent = String(i + 1).padStart(2, '0');
      $$('.palco__pts i', palco).forEach((p, k) => p.classList.toggle('on', k === i));
      corre();
    };
    const roda = () => { clearInterval(t); if (itens.length > 1 && !reduz) t = setInterval(() => { if (visivel && document.visibilityState === 'visible') mostra(i + 1); }, 7000); corre(); };
    $('[data-prox]', palco)?.addEventListener('click', () => { mostra(i + 1); roda(); });
    $('[data-ant]', palco)?.addEventListener('click', () => { mostra(i - 1); roda(); });
    let x0 = null;
    palco.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') x0 = e.clientX; });
    palco.addEventListener('pointerup', (e) => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) { mostra(dx < 0 ? i + 1 : i - 1); roda(); } });
    if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => { visivel = en.isIntersecting; }).observe(palco);
    // carrega as outras fotos depois da primeira
    addEventListener('load', () => $$('.palco__item img[loading=lazy]', palco).forEach((im) => (im.loading = 'eager')));
    roda();
  }

  /* ---------- menu de editorias (computador) ---------- */
  const drop = $('[data-drop]');
  if (drop) {
    const painel = $('#' + drop.getAttribute('aria-controls'));
    const abre = (on) => { drop.setAttribute('aria-expanded', on ? 'true' : 'false'); painel.hidden = !on; };
    drop.addEventListener('click', (e) => { e.stopPropagation(); abre(painel.hidden); });
    document.addEventListener('click', (e) => { if (!painel.hidden && !e.target.closest('.hd__drop')) abre(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !painel.hidden) { abre(false); drop.focus(); } });
  }

  /* ---------- botão de canto "Explorar" e sugestão da matéria ---------- */
  const exp = $('[data-explorar]');
  if (exp) {
    const btn = $('.explorar__btn', exp);
    const painel = $('.explorar__painel', exp);
    const dica = $('[data-dica]', exp);
    const rodapeEl = $('.ft');
    const raiz = document.documentElement;
    let antes = scrollY;
    let desceu = false;
    let quadro = 0;

    // nunca por cima de anúncio ou patrocinador (nem encostado)
    const sobreAnuncio = (el) => {
      if (!el.offsetWidth) return false;
      // posição de repouso (offset*), sem o deslocamento da animação
      const base = exp.getBoundingClientRect();
      const x = base.left + el.offsetLeft;
      const y = base.top + el.offsetTop;
      return $$('.ad:not([hidden]), .apoio__in').some((a) => {
        const r = a.getBoundingClientRect();
        return r.width && r.height && r.left < x + el.offsetWidth + 8 && r.right > x - 8 && r.top < y + el.offsetHeight + 8 && r.bottom > y - 8;
      });
    };
    const dicaAberta = () => dica && !dica.hidden;
    const ajustar = () => {
      quadro = 0;
      if (!painel.hidden) return exp.classList.remove('recolhido');
      const noRodape = rodapeEl && rodapeEl.getBoundingClientRect().top < innerHeight;
      const tapa = sobreAnuncio(btn) || (dicaAberta() && sobreAnuncio(dica));
      exp.classList.toggle('recolhido', Boolean(noRodape || tapa || (desceu && !dicaAberta())));
    };
    const pedir = () => { if (!quadro) quadro = requestAnimationFrame(ajustar); };

    const fechar = (devolver = true) => {
      if (painel.hidden) return;
      const tinhaFoco = exp.contains(document.activeElement) || document.activeElement === document.body;
      painel.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      if (devolver && tinhaFoco) btn.focus({ preventScroll: true });
      pedir();
    };
    const tirarDica = () => { if (dica) dica.hidden = true; pedir(); };
    btn.addEventListener('click', () => {
      if (!painel.hidden) return fechar();
      tirarDica();
      painel.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      exp.classList.remove('recolhido');
      mede('explorar_aberto');
      $('.explorar__item', painel).focus({ preventScroll: true });
    });
    $('[data-explorar-fechar]', exp).addEventListener('click', () => fechar());
    painel.addEventListener('click', (e) => { if (e.target.closest('a')) fechar(false); });
    document.addEventListener('click', (e) => { if (!exp.contains(e.target)) fechar(); });
    exp.addEventListener('focusout', (e) => { if (e.relatedTarget && !exp.contains(e.relatedTarget)) fechar(false); });
    addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!painel.hidden) fechar();
      else if (dicaAberta() && dica.contains(document.activeElement)) { naoQuer(); btn.focus({ preventScroll: true }); }
    });

    // sugestão: só no computador, ao passar de 55% do texto, uma vez por sessão; fechada, some por 14 dias
    const podeSugerir = () => {
      try {
        if (sessionStorage.getItem('sl-dica-vista')) return false;
        if (Date.now() - (+localStorage.getItem('sl-dica-fechada') || 0) < 14 * 864e5) return false;
      } catch (_) {}
      return true;
    };
    function naoQuer() {
      try { localStorage.setItem('sl-dica-fechada', Date.now()); } catch (_) {}
      tirarDica();
    }
    const texto = $('#texto');
    let esperando = Boolean(dica && texto && podeSugerir());
    const sugerir = () => {
      if (!esperando || innerWidth <= 720 || !painel.hidden || raiz.classList.contains('sl-com-aviso')) return;
      const r = texto.getBoundingClientRect();
      if ((innerHeight - r.top) / Math.max(1, r.height) < 0.55 || (rodapeEl && rodapeEl.getBoundingClientRect().top < innerHeight)) return;
      dica.hidden = false;
      // se cairia em cima de um anúncio, tenta de novo mais adiante
      if (sobreAnuncio(dica) || sobreAnuncio(btn)) { dica.hidden = true; return; }
      esperando = false;
      try { sessionStorage.setItem('sl-dica-vista', '1'); } catch (_) {}
      mede('sugestao_vista', { sugestao: $('a', dica)?.textContent.trim() });
      pedir();
    };
    if (dica) {
      $('[data-dica-fechar]', dica).addEventListener('click', () => { naoQuer(); btn.focus({ preventScroll: true }); });
      $('a', dica).addEventListener('click', () => setTimeout(tirarDica, 0));
    }

    addEventListener('scroll', () => {
      const y = scrollY;
      if (y <= 120) desceu = false;
      else if (Math.abs(y - antes) > 6) desceu = y > antes;
      if (Math.abs(y - antes) > 6 || y <= 120) antes = y;
      sugerir();
      pedir();
    }, { passive: true });
    addEventListener('resize', pedir);
    addEventListener('load', () => { pedir(); setTimeout(pedir, 1500); });
    // aparece só depois que o aviso de cookies teve a chance de entrar (ele abre no DOMContentLoaded)
    const mostrarBotao = () => setTimeout(() => { exp.classList.add('pronto'); pedir(); }, 0);
    if (document.readyState === 'complete') mostrarBotao();
    else document.addEventListener('DOMContentLoaded', mostrarBotao);
  }

  /* "/" abre a busca */
  addEventListener('keydown', (e) => {
    if (e.key !== '/' || /input|textarea|select/i.test(document.activeElement?.tagName || '')) return;
    const q = $('#q');
    if (q && q.offsetParent) { e.preventDefault(); q.focus(); }
  });

  /* menu de editorias: deixa a editoria atual visível */
  const atual = $('.eds [aria-current]');
  const trilho = $('.eds__in');
  if (atual && trilho) trilho.scrollLeft = atual.offsetLeft - trilho.clientWidth / 2 + atual.offsetWidth / 2;
})();
