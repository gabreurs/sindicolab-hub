/* Portal SíndicoLab: menu, banners (sorteio, rodízio e contagem), leitura e ferramentas da matéria. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const disp = () => (innerWidth >= 1100 ? 'c' : innerWidth >= 700 ? 't' : 'p');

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

  /* ---------- banners ---------- */
  const pesoDe = (p) => p.p || 1;
  const sorteia = (lista) => {
    // ordem sorteada por peso: o primeiro aparece primeiro, os outros entram no rodízio
    const r = lista.map((p) => ({ p, k: Math.random() ** (1 / pesoDe(p)) }));
    return r.sort((a, b) => b.k - a.k).map((x) => x.p);
  };
  const html = (p, pos) => {
    const tag = p.l ? 'a' : 'div';
    const at = p.l ? ` href="${esc(p.l)}"${/^https?:/.test(p.l) ? ' target="_blank" rel="noopener sponsored"' : ''}` : '';
    let dentro;
    if (p.t === 'composta') {
      const s = p.s || {};
      dentro = `${s.foto ? `<span class="pc__foto"><img src="${esc(s.foto)}" alt="" loading="lazy"></span>` : ''}<span class="pc__corpo"><img class="pc__logo" src="${esc(s.logo)}" alt="${esc(p.a)}" loading="lazy"><span class="pc__txt"><b>${esc(s.titulo)}</b>${s.texto ? `<span>${esc(s.texto)}</span>` : ''}</span>${s.cta ? `<span class="pc__cta">${esc(s.cta)}</span>` : ''}</span>`;
      return `<${tag} class="peca peca--comp pc--${esc(s.tema || 'base')}"${at} data-i="${p.i}" aria-label="${esc(p.a)}">${dentro}</${tag}>`;
    }
    dentro = p.m ? `<picture><source media="(max-width: 699px)" srcset="${esc(p.m)}"><img src="${esc(p.s)}" alt="${esc(p.a)}" loading="lazy"></picture>` : `<img src="${esc(p.s)}" alt="${esc(p.a)}" loading="lazy">`;
    return `<${tag} class="peca"${at} data-i="${p.i}" aria-label="${esc(p.a)}">${dentro}</${tag}>`;
  };

  const vistos = new WeakSet();
  const abertos = new Set();
  const olho = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((en) => {
    const el = en.target;
    if (en.isIntersecting && en.intersectionRatio >= 0.5) {
      el._t = setTimeout(() => { if (!vistos.has(el)) { vistos.add(el); conta(['x', +el.dataset.i, el.closest('[data-pos]').dataset.pos]); } }, 1000);
    } else clearTimeout(el._t);
  }), { threshold: [0, 0.5] }) : null;

  const montar = (slot, lista) => {
    const pos = slot.dataset.pos;
    const caixa = $('.ad__box', slot);
    if (!lista || !lista.length) { slot.hidden = true; return; }
    const excl = lista.filter((p) => p.x);
    // a mesma marca não abre em dois espaços da mesma página
    const sorteada = sorteia(excl.length ? excl : lista);
    const ordem = [...sorteada.filter((p) => !abertos.has(p.a)), ...sorteada.filter((p) => abertos.has(p.a))];
    abertos.add(ordem[0].a);
    caixa.innerHTML = ordem.map((p, k) => html(p, pos).replace('class="peca', `class="peca${k === 0 ? ' on' : ''}`)).join('');
    slot.classList.add('cheio');
    const pecas = $$('.peca', caixa);
    pecas.forEach((el, k) => { if (k) el.setAttribute('aria-hidden', 'true'); });
    const ver = (el) => { if (olho) olho.observe(el); };
    ver(pecas[0]);
    caixa.addEventListener('click', (e) => { const el = e.target.closest('.peca'); if (el) { conta(['c', +el.dataset.i, pos]); enviar(); } });
    if (pecas.length < 2) return;
    // rodízio: troca a cada 8 s, para quando sai da tela ou a aba fica escondida
    let i = 0;
    const pontos = document.createElement('span');
    pontos.className = 'ad__pontos';
    pontos.innerHTML = pecas.map((_, k) => `<button type="button" aria-label="Anúncio ${k + 1} de ${pecas.length}"${k ? '' : ' aria-current="true"'}></button>`).join('');
    slot.appendChild(pontos);
    const mostra = (n) => {
      const ant = pecas[i]; i = (n + pecas.length) % pecas.length; const nova = pecas[i];
      if (ant === nova) return;
      ant.classList.remove('on'); ant.setAttribute('aria-hidden', 'true');
      if (olho) olho.unobserve(ant);
      nova.classList.add('on'); nova.removeAttribute('aria-hidden');
      vistos.delete(nova); ver(nova);
      $$('button', pontos).forEach((b, k) => b.toggleAttribute('aria-current', k === i));
    };
    $$('button', pontos).forEach((b, k) => b.addEventListener('click', () => { mostra(k); reinicia(); }));
    let visivel = true; let t = 0;
    const reinicia = () => { clearInterval(t); if (!reduz) t = setInterval(() => { if (visivel && document.visibilityState === 'visible') mostra(i + 1); }, 8000); };
    if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => { visivel = en.isIntersecting; }).observe(slot);
    let x0 = null;
    caixa.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') x0 = e.clientX; });
    caixa.addEventListener('pointerup', (e) => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) { mostra(dx < 0 ? i + 1 : i - 1); reinicia(); } });
    reinicia();
  };

  const slots = $$('[data-pos]');
  if (slots.length) {
    fetch('/portal/api/pecas', { credentials: 'same-origin' }).then((r) => r.json()).then((inv) => {
      slots.forEach((s) => montar(s, (inv.pos || {})[s.dataset.pos]));
    }).catch(() => slots.forEach((s) => (s.hidden = true)));
  }

  /* ---------- leitura da matéria: conta depois de 15 s com a página aberta ou ao passar da metade do texto ---------- */
  const art = $('[data-artigo]');
  if (art) {
    let contou = false;
    const lido = () => { if (contou) return; contou = true; conta(['l', +art.dataset.artigo, '']); enviar(); };
    setTimeout(lido, 15000);
    const texto = $('#texto');
    const prog = $('#progress');
    addEventListener('scroll', () => {
      const h = document.documentElement;
      if (prog) prog.style.transform = `scaleX(${Math.min(1, h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight))})`;
      if (texto && texto.getBoundingClientRect().top + texto.offsetHeight / 2 < innerHeight) lido();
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
      });
    } else if (ouvir) ouvir.closest('.ouvir').querySelector('.ouvir__play').hidden = true;
  }

  /* ---------- copiar link ---------- */
  const toast = (m) => { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2000); };
  $$('[data-copiar]').forEach((b) => b.addEventListener('click', () => navigator.clipboard?.writeText(b.dataset.copiar).then(() => toast('Link copiado'), () => toast('Não foi possível copiar'))));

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
