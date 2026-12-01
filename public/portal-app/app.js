/* Portal SíndicoLab — versão Studio Marqo
   Lê as mesmas tabelas do Supabase que o portal antigo (portal_posts, portal_categories,
   portal_authors, site_articles) e mantém as mesmas URLs (/portal, /portal/noticia/:slug,
   /portal/categoria/:slug, /portal/colunista/:slug, /portal/colunistas, /portal?q=). */
{
/* ---------- configuração ---------- */
const CONFIG = {
  supabaseUrl: 'https://amvevyexbxqekhaycwvi.supabase.co',
  supabaseKey: 'sb_publishable_0augLN1_7Dc6U5sHugNcSw_B7brNQWU', // chave pública (a mesma que já vai no site)
  substack: 'https://substack.com/@sindicolab',
  youtube: 'https://www.youtube.com/@SindicoLab/videos',
  instagram: 'https://instagram.com/sindicolab',
  linkedin: 'https://linkedin.com/company/sindicolab',
  whatsapp: '5511960841033',
  base: '/portal-app/',
};
const wa = msg => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`;
const ANUNCIE = wa('Olá, Rafael! Quero anunciar no Portal SíndicoLab.');
const CONTATO = wa('Olá, Rafael! Vim pelo site do SíndicoLab e gostaria de mais informações.');

/* Links dos patrocinadores: preencha a URL de cada um. Sem URL, o banner aparece sem clique. */
const SPONSOR_URL = { condohuby: '', 'atlas-schindler': '', 'damas-reis': '', 'focus-media': '', bbz: '', mlg: '' };

/* ---------- utilitários ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (id, cls = 'ic') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const A = CONFIG.base;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const norm = t => String(t ?? '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const time = p => { const t = Date.parse(p.published_at || ''); return Number.isFinite(t) ? t : -Infinity; };
const minsAgo = p => Math.max(1, Math.round((Date.now() - time(p)) / 60000));
const ago = p => { if (!Number.isFinite(time(p))) return ''; const m = minsAgo(p); if (m < 60) return `há ${m} min`; if (m < 1440) return `há ${Math.round(m / 60)} h`; const d = Math.round(m / 1440); if (d < 7) return `há ${d} dia${d > 1 ? 's' : ''}`; return new Date(time(p)).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace('.', ''); };
const hhmm = p => Number.isFinite(time(p)) ? new Date(time(p)).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
const dateLong = p => Number.isFinite(time(p)) ? new Date(time(p)).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }) : '';
const readMin = p => Math.max(1, Math.round(String(p.content || p.excerpt || '').replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length / 200));
const views = p => p.view_count ? Number(p.view_count).toLocaleString('pt-BR') : null;
const initialsOff = true;

/* ---------- dados (mesma lógica do portal antigo) ---------- */
const FB = window.PORTAL_FALLBACK || { categories: [], authors: [], extraAuthors: [], posts: [], offline: [] };
const daysAgo = n => new Date(Date.now() - n * 864e5 - 36e5).toISOString();
const COVER_MAP = { 'nova-lei-das-assembleias-virtuais': '/assets/portal-cover-2-kjDqxce4.jpg', 'inadimplencia-recua-terceiro-mes': '/assets/portal-cover-5-C8dZbtox.jpg', 'manutencao-preventiva-elevadores': '/assets/portal-cover-1-BLGXP9Id.jpg', 'convivencia-entre-moradores': '/assets/portal-cover-4-Bc6wdvKS.jpg', 'checklist-mensal-do-sindico': '/assets/portal-cover-1-BLGXP9Id.jpg', 'reduzir-contas-luz-areas-comuns': '/assets/portal-cover-3-CagOerW_.jpg' };
const fixPath = t => { if (!t || !String(t).startsWith('/dev-server/src/assets/')) return t; const e = String(t).slice(23); return e.startsWith('cursos/') ? `/cursos/${e.slice(7)}` : e.startsWith('portal/') ? `/portal/${e.slice(7)}` : `/${e}`; };
const blocksToHtml = c => typeof c === 'string' ? c : Array.isArray(c) ? c.map(b => { if (b?.type === 'ul') return `<ul>${(b.items ?? []).map(i => `<li>${esc(i)}</li>`).join('')}</ul>`; const t = String(b?.text ?? '').trim(); return t ? `<p>${esc(t)}</p>` : ''; }).filter(Boolean).join('') : '';

let STATE = { posts: [], cats: [], authors: [], online: true, ready: false };

async function rest(path) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 7000);
  try {
    const r = await fetch(`${CONFIG.supabaseUrl}/rest/v1/${path}`, { headers: { apikey: CONFIG.supabaseKey, Accept: 'application/json' }, signal: ctl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json(); return Array.isArray(j) ? j : [];
  } catch (e) { STATE.online = false; console.warn('[portal] Supabase indisponível:', path, e.message); return null; }
  finally { clearTimeout(t); }
}

async function loadData() {
  const [dbPosts, dbCats, dbAuthors, dbArticles] = await Promise.all([
    rest('portal_posts?select=*&order=published_at.desc'),
    rest('portal_categories?select=*&order=sort_order'),
    rest('portal_authors?select=*&order=sort_order'),
    rest('site_articles?select=*&status=eq.published&order=published_at.desc'),
  ]);
  const dbOk = !!(dbPosts && dbPosts.length);
  const cats = (dbCats && dbCats.length ? [...dbCats, ...FB.categories.filter(c => !dbCats.some(d => d.slug === c.slug || norm(d.name) === norm(c.name)))] : FB.categories);
  const authorsAll = [...(dbAuthors && dbAuthors.length ? dbAuthors : FB.authors)];
  FB.extraAuthors.forEach(a => { if (!authorsAll.some(x => x.id === a.id || x.slug === a.slug)) authorsAll.push(a); });
  const posts = dbPosts || [];
  const slugs = new Set(posts.map(p => String(p.slug ?? '')));
  const extra = [
    ...FB.posts.filter(f => !posts.some(p => p.id === f.id || p.slug === f.slug)),
    ...(dbOk ? [] : (FB.offline || []).map(p => ({ ...p, published_at: p.published_at || daysAgo(p.days_ago || 0) }))),
    ...(dbArticles || []).map(r => ({ id: `sa-${r.id}`, title: r.title, slug: r.slug, excerpt: r.excerpt ?? '', content: blocksToHtml(r.content), cover_image: r.cover_url ?? null, cover_alt: r.cover_alt ?? '', category_id: cats.find(c => norm(c.name) === norm(r.category))?.id ?? null, author_id: authorsAll.find(a => norm(a.name) === norm(r.author))?.id ?? null, featured: false, published: true, published_at: r.published_at ?? null, view_count: 0 })).filter(p => !slugs.has(String(p.slug ?? ''))),
  ];
  const fbCatSlug = id => FB.categories.find(c => c.id === id)?.slug;
  const fbCatName = id => FB.categories.find(c => c.id === id)?.name;
  const now = Date.now();
  STATE.cats = cats.filter(c => c.active !== false);
  STATE.authors = authorsAll.filter(a => a.active !== false);
  STATE.posts = [...posts, ...extra]
    .map(p => {
      const cat = cats.find(c => c.id === p.category_id) || cats.find(c => c.slug === fbCatSlug(p.category_id)) || cats.find(c => norm(c.name) === norm(fbCatName(p.category_id))) || null;
      return { ...p, cover_image: fixPath(p.cover_image) || COVER_MAP[p.slug] || null, cat, author: authorsAll.find(a => a.id === p.author_id) || null };
    })
    .filter(p => p.published !== false && (!p.published_at || time(p) <= now))
    .sort((a, b) => time(b) - time(a));
  STATE.ready = true;
}

/* manchete: mesma regra do portal antigo (prioriza Focus Media) */
const pickLead = list => list.find(p => /\bfocus[\s-]+media\b/i.test(`${p.title ?? ''} ${p.slug ?? ''}`)) || list[0];

/* ---------- conteúdo das notícias (limpeza de segurança) ---------- */
function cleanHtml(html) {
  const doc = new DOMParser().parseFromString(`<div>${html || ''}</div>`, 'text/html');
  doc.querySelectorAll('script,style,object,embed,form,input,button,link,meta').forEach(n => n.remove());
  doc.querySelectorAll('iframe').forEach(f => { if (!/^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com|player\.vimeo\.com)\//.test(f.getAttribute('src') || '')) f.remove(); else { f.setAttribute('loading', 'lazy'); f.setAttribute('allowfullscreen', ''); } });
  doc.querySelectorAll('*').forEach(el => [...el.attributes].forEach(a => { const n = a.name.toLowerCase(); if (n.startsWith('on') || ((n === 'href' || n === 'src') && /^\s*javascript:/i.test(a.value))) el.removeAttribute(a.name); }));
  doc.querySelectorAll('a[href^="http"]').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });
  return doc.body.firstElementChild.innerHTML;
}

/* ---------- blocos de UI ---------- */
const catOf = p => p.cat || { slug: '', name: 'Notícias', color: '#3B82F6' };
const catStyle = c => `style="--c:${esc(c?.color || '#3B82F6')}"`;
const postUrl = p => `/portal/noticia/${encodeURIComponent(p.slug)}`;
const catUrl = c => `/portal/categoria/${encodeURIComponent(c.slug)}`;
const kicker = p => { const c = catOf(p); return c.slug ? `<a class="kicker" href="${catUrl(c)}" ${catStyle(c)}><span class="dot"></span>${esc(c.name)}</a>` : `<span class="kicker" ${catStyle(c)}><span class="dot"></span>${esc(c.name)}</span>`; };
const meta = (p, full = true) => `<div class="meta">${ago(p) ? `<span>${ic('clock')}${ago(p)}</span>` : ''}${full ? `<span>${readMin(p)} min de leitura</span>` : ''}${full && views(p) ? `<span>${ic('eye')}${views(p)}</span>` : ''}</div>`;
const cover = (p, eager = false) => p.cover_image ? `<img src="${esc(p.cover_image)}" alt="${esc(p.cover_alt || p.title)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} onerror="this.remove()"><span class="thumb-fb" aria-hidden="true"></span>` : `<span class="thumb-fb" aria-hidden="true"></span>`;
const H = (p, tag = 'h3') => `<${tag} class="h hover-t"><a class="lnk" href="${postUrl(p)}">${esc(p.title)}</a></${tag}>`;
const mini = (p, eager) => `<article class="mini"><div class="thumb">${cover(p, eager)}</div>${kicker(p)}${H(p)}${ago(p) ? `<div class="meta"><span>${ago(p)}</span></div>` : ''}</article>`;
const row = p => `<li><article class="row"><div class="row-text"><div class="row-top">${kicker(p)}<span class="row-time">${hhmm(p)}</span></div>${H(p)}${p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ''}${meta(p)}</div><div class="thumb">${cover(p)}</div></article></li>`;
const sponsorTag = (url, cls, inner, label) => url ? `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener sponsored" aria-label="${esc(label)}">${inner}</a>` : `<div class="${cls}" aria-label="${esc(label)}">${inner}</div>`;

/* ---------- publicidade (artes provisórias; troque textos/links aqui) ---------- */
const LB = [
  { id: 'condohuby', cls: 'lb-condohuby', photo: A + 'img/ad-condohuby.webp', logo: A + 'logos/condohuby.webp', name: 'Condohuby', t: 'Patrocinador oficial do Portal SíndicoLab', s: 'Comunidade e conexões para quem vive o mercado condominial.', cta: 'Conheça' },
  { id: 'academy', cls: 'lb-academy', logo: A + 'logos/logo-sindicolab-white.svg', name: 'SíndicoLab Academy', t: 'Cursos para síndicos e equipes do condomínio', s: 'Trilhas de formação da SíndicoLab Academy, no seu ritmo.', cta: 'Ver cursos', url: '/academy', internal: true },
  { id: 'damas-reis', cls: 'lb-damas', plate: true, logo: A + 'logos/damas-reis.webp', name: 'Damas e Reis da Limpeza', t: 'Limpeza profissional para as áreas comuns', s: 'Damas e Reis da Limpeza, patrocinadora do Portal SíndicoLab.', cta: 'Conheça' },
  { id: 'mlg', cls: 'lb-mlg', logo: A + 'logos/mlg-white.webp', name: 'MLG', t: 'MLG apoia o jornalismo do mercado condominial', s: 'Patrocinadora do Portal SíndicoLab.', cta: 'Conheça' },
];
const MPU = [
  { id: 'atlas-schindler', cls: 'mpu-atlas', logo: A + 'logos/atlas-schindler-white.webp', name: 'Atlas Schindler', t: 'Elevadores e escadas rolantes para o seu condomínio', cta: 'Conheça a Atlas Schindler' },
  { id: 'bbz', cls: 'mpu-bbz', logo: A + 'logos/bbz.webp', name: 'BBZ', t: 'BBZ, patrocinadora do Portal SíndicoLab', cta: 'Conheça a BBZ' },
  { id: 'focus-media', cls: 'mpu-focus', logo: A + 'logos/focus-media-dark.webp', name: 'Focus Media', t: 'Sua mensagem nas telas dos elevadores', cta: 'Conheça a Focus Media' },
];
const NATIVES = [
  { id: 'focus-media', cls: 'nat-focus', logo: A + 'logos/focus-media-dark.webp', name: 'Focus Media', t: 'Mídia em elevadores: como o seu condomínio vira canal de comunicação' },
  { id: 'mlg', cls: 'nat-mlg', logo: A + 'logos/mlg-navy.webp', name: 'MLG', t: 'Conteúdo de marca MLG para síndicos e administradoras' },
];
const SPONSORS = [
  { id: 'atlas-schindler', name: 'Atlas Schindler', logo: A + 'logos/atlas-schindler-c.webp' },
  { id: 'condohuby', name: 'Condohuby', logo: A + 'logos/condohuby-dark.webp' },
  { id: 'damas-reis', name: 'Damas e Reis da Limpeza', logo: A + 'logos/damas-reis.webp' },
  { id: 'focus-media', name: 'Focus Media', logo: A + 'logos/focus-media.webp' },
  { id: 'bbz', name: 'BBZ', logo: A + 'logos/bbz.webp' },
  { id: 'mlg', name: 'MLG', logo: A + 'logos/mlg.webp' },
];
const PODS = [['#87', 'Inadimplência: causas, impactos e soluções', '32:12'], ['#86', 'Segurança condominial além da portaria', '27:45'], ['#85', 'ESG em condomínios: por onde começar?', '29:18']];
const EVENTS = [['28', 'mai', 'Encontro de Síndicos', 'São Paulo, SP · 08:30 às 17:30'], ['12', 'jun', 'Webinar: IA na gestão condominial', 'Online · 19:00'], ['26', 'jun', 'Fórum de Direito Condominial', 'Curitiba, PR · 09:00']];

const bars = (n, names) => n > 1 ? `<div class="rot-bars" role="tablist" aria-label="Escolher anúncio">${names.map((nm, i) => `<button type="button" class="rot-bar" role="tab" aria-label="${esc(nm)}" aria-selected="${i === 0}"><span class="rot-fill"></span></button>`).join('')}</div><button type="button" class="rot-arrow prev" aria-label="Anúncio anterior">${ic('back')}</button><button type="button" class="rot-arrow next" aria-label="Próximo anúncio">${ic('arrow')}</button>` : '';
const adAttrs = (c, i) => `${i === 0 ? '' : 'aria-hidden="true" tabindex="-1"'}`;
const adOpen = (c, i, cls) => { const url = c.url || SPONSOR_URL[c.id]; const on = i === 0 ? ' on' : ''; return url ? `<a class="ad ${cls} ${c.cls}${on}" href="${esc(url)}" ${c.internal ? '' : 'target="_blank" rel="noopener sponsored"'} aria-label="${esc(c.name)}" ${adAttrs(c, i)}>` : `<div class="ad ${cls} ${c.cls}${on}" aria-label="${esc(c.name)}" ${adAttrs(c, i)}>`; };
const adClose = c => (c.url || SPONSOR_URL[c.id]) ? '</a>' : '</div>';
const lbItem = (c, i) => `${adOpen(c, i, 'ad-lb')}<span class="ad-tag">Patrocinado</span>${c.photo ? `<span class="ad-photo"><img src="${c.photo}" alt="" loading="lazy"></span>` : ''}<span class="ad-body">${c.plate ? `<span class="lb-plate"><img class="ad-logo" src="${c.logo}" alt="${esc(c.name)}"></span>` : `<img class="ad-logo" src="${c.logo}" alt="${esc(c.name)}">`}<span class="ad-copy"><b>${esc(c.t)}</b><span>${esc(c.s)}</span></span><span class="ad-btn">${esc(c.cta)}${ic('arrow')}</span></span>${adClose(c)}`;
const mpuItem = (c, i) => `${adOpen(c, i, 'ad-mpu')}<span class="ad-tag">Patrocinado</span><img class="ad-logo" src="${c.logo}" alt="${esc(c.name)}"><span class="ad-body"><b>${esc(c.t)}</b><span class="ad-cta">${esc(c.cta)}${ic('arrow')}</span></span>${adClose(c)}`;
const adLeader = () => `<div class="ad-zone"><div class="wrap"><span class="ad-label">Publicidade</span><div class="rot rot-lb" data-rot>${LB.map(lbItem).join('')}${bars(LB.length, LB.map(c => c.name))}</div></div></div>`;
const adMPU = () => `<div><span class="ad-label">Publicidade</span><div class="rot rot-mpu" data-rot>${MPU.map(mpuItem).join('')}${bars(MPU.length, MPU.map(c => c.name))}</div></div>`;
const nativeRow = n => { const url = SPONSOR_URL[n.id]; const inner = `<div class="native-text"><span class="native-tag">Conteúdo patrocinado · ${esc(n.name)}</span><h3 class="h">${esc(n.t)}</h3>${url ? `<span class="native-cta">Ler conteúdo${ic('arrow')}</span>` : ''}</div><img class="native-logo" src="${n.logo}" alt="${esc(n.name)}">`; return `<li class="native-li">${url ? `<a class="native ${n.cls}" href="${esc(url)}" target="_blank" rel="noopener sponsored">${inner}</a>` : `<article class="native ${n.cls}">${inner}</article>`}</li>`; };
const mkt = () => `<section class="mkt" id="anuncie"><div class="wrap mkt-in">
  <div class="mkt-copy"><span class="eyebrow">Mídia SíndicoLab · Anuncie</span><h2 class="h">Sua marca na frente de quem decide o condomínio</h2><p>Síndicos, administradoras e gestores acompanham o portal, a newsletter e o podcast toda semana. Escolha o formato que conversa com o seu público.</p>
    <div class="mkt-formats">
      <a class="fmt f-blue" href="${ANUNCIE}" target="_blank" rel="noopener"><span class="fmt-ic">${ic('link')}</span><span><b>Banners no portal</b><small>Topo, lateral e entre notícias</small></span></a>
      <a class="fmt f-orange" href="${ANUNCIE}" target="_blank" rel="noopener"><span class="fmt-ic">${ic('trend')}</span><span><b>Conteúdo patrocinado</b><small>Matérias de marca no feed</small></span></a>
      <a class="fmt f-green" href="${ANUNCIE}" target="_blank" rel="noopener"><span class="fmt-ic">${ic('mail')}</span><span><b>Newsletter</b><small>Destaque na edição semanal</small></span></a>
      <a class="fmt f-red" href="${ANUNCIE}" target="_blank" rel="noopener"><span class="fmt-ic">${ic('mic')}</span><span><b>Podcast Radar</b><small>Patrocínio de episódios</small></span></a>
    </div>
    <div class="mkt-cta"><a class="btn btn-amber" href="${ANUNCIE}" target="_blank" rel="noopener">Falar com o comercial${ic('arrow')}</a><span class="mkt-note">Atendimento pelo WhatsApp</span></div></div>
  <div class="mkt-art" aria-hidden="true"><img src="/assets/hero-condominio-D6u4UdO_.webp" alt="" loading="lazy"></div></div></section>`;

const mostRead = () => { const list = [...STATE.posts].sort((a, b) => (b.view_count || 0) - (a.view_count || 0)).slice(0, 5); return list.length ? `<section aria-labelledby="mr"><h2 class="side-title" id="mr">${ic('trend')}Mais lidas</h2><ol class="rank">${list.map(p => `<li><div>${kicker(p)}<h3 class="hover-t"><a class="lnk" href="${postUrl(p)}">${esc(p.title)}</a></h3></div></li>`).join('')}</ol></section>` : ''; };
const newsBox = () => `<section class="news-box"><h2 class="side-title">${ic('mail')}Newsletter SíndicoLab</h2><p>As notícias que importam para o condomínio, toda semana no seu e-mail.</p><a class="btn btn-amber btn-block" href="${CONFIG.substack}" target="_blank" rel="noopener">Assinar grátis</a></section>`;
const aside = () => `<aside class="aside">${mostRead()}${adMPU()}${newsBox()}</aside>`;

let feedFilter = 'all', feedCount = 8;
function feedHTML(list) {
  const shown = list.filter(p => feedFilter === 'all' || catOf(p).slug === feedFilter);
  if (!shown.length) return `<p class="empty">Nenhuma notícia nesta editoria ainda.</p>`;
  const out = [];
  shown.slice(0, feedCount).forEach((p, i) => { out.push(row(p)); if (feedFilter === 'all' && i === 3) out.push(nativeRow(NATIVES[0])); if (feedFilter === 'all' && i === 9) out.push(nativeRow(NATIVES[1])); });
  return `<ul class="feed">${out.join('')}</ul>${shown.length > feedCount ? `<button class="btn btn-ghost load" type="button" id="loadMore">Carregar mais notícias</button>` : ''}`;
}
const usedCats = () => STATE.cats.filter(c => STATE.posts.some(p => catOf(p).slug === c.slug));
const chips = () => { const cs = usedCats(); return cs.length > 1 ? `<div class="chips" role="group" aria-label="Filtrar por editoria"><button class="chip" type="button" data-f="all" aria-pressed="${feedFilter === 'all'}">Todas</button>${cs.map(c => `<button class="chip" type="button" data-f="${esc(c.slug)}" aria-pressed="${feedFilter === c.slug}" ${catStyle(c)}><span class="dot"></span>${esc(c.name)}</button>`).join('')}</div>` : ''; };

/* ---------- views ---------- */
function viewHome() {
  const all = STATE.posts;
  if (!all.length) return `<div class="wrap sec"><div class="empty-state"><h1 class="h">As notícias estão sendo atualizadas</h1><p>Volte em instantes. Enquanto isso, assine a newsletter para receber o resumo da semana.</p><a class="btn btn-amber" href="${CONFIG.substack}" target="_blank" rel="noopener">Assinar a newsletter</a></div></div>${adLeader()}${mkt()}`;
  const lead = pickLead(all);
  const rest = all.filter(p => p !== lead);
  const side = rest.slice(0, 2);
  const now6 = all.slice(0, 6);
  const dense = rest.slice(2);
  const eds = usedCats().map(c => {
    const list = all.filter(p => catOf(p).slug === c.slug); const [top, ...more] = list;
    return `<section class="ed" ${catStyle(c)} data-reveal><div class="ed-head"><h3>${esc(c.name)}</h3><a class="more" href="${catUrl(c)}">Ver tudo${ic('arrow')}</a></div>${mini(top)}${more.length ? `<ul class="ed-list">${more.slice(0, 3).map(p => `<li><h4 class="hover-t"><a class="lnk" href="${postUrl(p)}">${esc(p.title)}</a></h4></li>`).join('')}</ul>` : ''}</section>`;
  }).join('');
  const cols = STATE.authors.filter(a => a.is_columnist);
  const colHTML = cols.map(a => { const last = all.find(p => p.author && p.author.id === a.id); return `<article class="col" data-reveal><div class="col-top"><span class="col-role">${esc(a.role || 'Colunista')}</span><b>${esc(a.name)}</b></div>${a.bio ? `<p class="col-bio">${esc(a.bio)}</p>` : ''}${last ? `<div class="col-last"><span>Última coluna</span><h3 class="hover-t"><a href="${postUrl(last)}">${esc(last.title)}</a></h3></div>` : ''}<a class="col-go lnk" href="/portal/colunista/${encodeURIComponent(a.slug)}">Ver colunas${ic('arrow')}</a></article>`; }).join('');
  return `
  <div class="wrap">
    <h1 class="sr">Portal SíndicoLab: notícias do mercado condominial</h1>
    <section class="hero${side.length ? '' : ' hero-solo'}" aria-label="Destaques">
      <article class="lead${lead.title.length > 90 ? ' long' : ''}" id="lead"><div class="thumb">${cover(lead, true)}</div>${kicker(lead)}${H(lead, 'h2')}${lead.excerpt ? `<p>${esc(lead.excerpt)}</p>` : ''}${meta(lead)}</article>
      ${side.length ? `<div class="stack">${side.map(p => mini(p)).join('')}</div>` : ''}
      <section class="now" aria-labelledby="agora"><div class="now-head"><span id="agora"><span class="pulse" aria-hidden="true"></span>Agora</span><a class="more" href="#todas" data-scroll>Todas${ic('arrow')}</a></div>
        <ol class="timeline">${now6.map(p => `<li ${catStyle(catOf(p))}><time>${hhmm(p) ? hhmm(p) + ' · ' : ''}${esc(catOf(p).name)}</time><h3 class="hover-t"><a class="lnk" href="${postUrl(p)}">${esc(p.title)}</a></h3></li>`).join('')}</ol></section>
    </section>
  </div>
  ${adLeader()}
  <div class="wrap sec" id="ultimas"><div class="split">
    <section aria-labelledby="ult">
      ${dense.length >= 3 ? `<div class="sec-head"><h2 id="ult">Últimas</h2><a class="more" href="#todas" data-scroll>Todas as notícias${ic('arrow')}</a></div>
      <div class="dense">
        <div class="dense-a">${mini(dense[0])}${dense[0].excerpt ? `<p class="dense-ex">${esc(dense[0].excerpt)}</p>` : ''}<a class="dense-more" href="#todas" data-scroll>Mais notícias${ic('arrow')}</a></div>
        <ul class="dense-b">${dense.slice(1, 5).map(p => `<li><article class="tiny"><div class="thumb">${cover(p)}</div><div>${kicker(p)}${H(p)}</div></article></li>`).join('')}</ul>
        ${dense.length > 5 ? `<ul class="dense-c">${dense.slice(5, 10).map(p => `<li ${catStyle(catOf(p))}>${H(p)}<span class="meta"><span>${esc(catOf(p).name)}${ago(p) ? ' · ' + ago(p) : ''}</span></span></li>`).join('')}</ul>` : ''}
      </div>` : ''}
      <div class="sec-head" id="todas" ${dense.length >= 3 ? 'style="margin-top:44px"' : ''}><h2 ${dense.length >= 3 ? '' : 'id="ult"'}>Todas as notícias</h2></div>${chips()}<div id="feed">${feedHTML(all)}</div>
    </section>
    ${aside()}
  </div></div>
  <section class="sponsors" aria-label="Patrocinadores do Portal"><div class="wrap sp-in">
    <div class="sp-head"><b>Patrocinadores do Portal</b><span>Empresas que apoiam o jornalismo do mercado condominial</span></div>
    <div class="sp-viewport"><div class="sp-track">${spItems()}<span aria-hidden="true" style="display:contents">${spItems(true)}</span></div></div>
    <a class="more sp-cta" href="${ANUNCIE}" target="_blank" rel="noopener">Seja patrocinador${ic('arrow')}</a></div></section>
  ${eds ? `<section class="band-soft"><div class="wrap sec"><div class="sec-head"><h2>Editorias</h2><span class="sec-sub">Tudo o que movimenta o condomínio, organizado por tema</span></div><div class="eds">${eds}</div></div></section>` : ''}
  ${mkt()}
  ${colHTML ? `<section class="band-navy" id="colunistas"><div class="wrap sec"><div class="sec-head"><h2>Colunistas</h2><span class="sec-sub">Análise e opinião de quem vive o condomínio</span><a class="more" href="/portal/colunistas">Todos${ic('arrow')}</a></div><div class="cols">${colHTML}</div></div></section>` : ''}
  ${mediaBlock()}
  ${agendaBlock()}`;
}
const spItems = (dup = false) => SPONSORS.map(s => { const url = SPONSOR_URL[s.id]; const img = `<img src="${s.logo}" alt="${dup ? '' : esc(s.name)}" loading="lazy">`; return url ? `<a class="sp sp-${s.id}" href="${esc(url)}" target="_blank" rel="noopener sponsored" ${dup ? 'tabindex="-1"' : ''} title="${esc(s.name)}">${img}</a>` : `<span class="sp sp-${s.id}" title="${esc(s.name)}">${img}</span>`; }).join('');
const mediaBlock = () => `<section class="media media-light" id="midia"><div class="wrap"><div class="sec-head"><h2>Vídeos e podcasts</h2><a class="more" href="${CONFIG.youtube}" target="_blank" rel="noopener">Canal no YouTube${ic('arrow')}</a></div>
  <div class="media-grid">
    <article class="video" data-reveal><img src="${A}img/video-cover-1200.webp" alt="Palestra do SíndicoLab em evento do mercado condominial" loading="lazy"><span class="play" aria-hidden="true">${ic('play')}</span>
      <div class="video-body"><span class="kicker" style="color:#c9d2ea"><span class="dot" style="background:var(--live)"></span>YouTube SíndicoLab</span><h3 class="h"><a class="lnk" href="${CONFIG.youtube}" target="_blank" rel="noopener">Vídeos, entrevistas e conteúdos do SíndicoLab</a></h3><p>Palestras, lives e bastidores dos eventos do mercado condominial.</p></div></article>
    <section class="pods" data-reveal aria-label="Podcast Radar SíndicoLab"><div class="pods-head"><span class="ic-box">${ic('mic')}</span><div><b>Radar SíndicoLab</b><small>O podcast do mercado condominial</small></div></div>
      ${PODS.map(([n, t, d]) => `<article class="ep"><span class="ep-btn" aria-hidden="true">${ic('play')}</span><div><small>Episódio ${n}</small><br><b><a class="lnk" href="${CONFIG.youtube}" target="_blank" rel="noopener">${esc(t)}</a></b></div><small>${d}</small></article>`).join('')}</section>
  </div></div></section>`;
const agendaBlock = () => `<section class="band-soft" id="agenda"><div class="wrap sec"><div class="duo">
  <section class="agenda" aria-labelledby="ag"><div class="sec-head"><h2 id="ag">Agenda de eventos</h2><a class="more" href="/eventos">Ver agenda${ic('arrow')}</a></div><ol class="events">${EVENTS.map(([d, m, t, w]) => `<li class="ev"><div class="date"><b>${d}</b><small>${m}</small></div><div><h3 class="h hover-t"><a class="lnk" href="/eventos">${esc(t)}</a></h3><div class="meta"><span>${ic('pin')}${esc(w)}</span></div></div><span class="ic-go" aria-hidden="true">${ic('arrow')}</span></li>`).join('')}</ol></section>
  <section class="nl" data-reveal><h2 class="h">Receba as principais notícias do mercado condominial</h2><p>Resumo semanal, análises dos colunistas e a agenda de eventos e cursos.</p><a class="btn btn-amber" href="${CONFIG.substack}" target="_blank" rel="noopener">${ic('mail')}Assinar a newsletter</a></section>
</div></div></section>`;

function viewList({ title, sub, list, color, crumb }) {
  return `<header class="list-hero" style="--c:${esc(color || '#1d4ed8')}"><div class="wrap"><a class="back" href="/portal">${ic('back')}Portal</a>${crumb || ''}<h1><span class="dot"></span>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div></header>
  <div class="wrap sec"><div class="split"><section>${list.length ? `<div class="grid3">${list.map(p => mini(p)).join('')}</div>` : `<p class="empty">Nenhuma notícia por aqui ainda.</p>`}</section>${aside()}</div></div>`;
}
function viewColumnists() {
  const cols = STATE.authors.filter(a => a.is_columnist);
  return `<header class="list-hero" style="--c:#ffb020"><div class="wrap"><a class="back" href="/portal">${ic('back')}Portal</a><h1><span class="dot"></span>Colunistas</h1><p>Opinião e análise de especialistas em gestão condominial.</p></div></header>
  <section class="band-navy"><div class="wrap sec">${cols.length ? `<div class="cols">${cols.map(a => { const n = STATE.posts.filter(p => p.author && p.author.id === a.id).length; return `<article class="col"><div class="col-top"><span class="col-role">${esc(a.role || 'Colunista')}</span><b>${esc(a.name)}</b></div>${a.bio ? `<p class="col-bio">${esc(a.bio)}</p>` : ''}<div class="col-last"><span>${n} ${n === 1 ? 'coluna publicada' : 'colunas publicadas'}</span></div><a class="col-go lnk" href="/portal/colunista/${encodeURIComponent(a.slug)}">Ver colunas${ic('arrow')}</a></article>`; }).join('')}</div>` : `<p class="empty" style="color:#a9b3cc">Nenhum colunista cadastrado ainda.</p>`}</div></section>`;
}
function viewPost(p) {
  const c = catOf(p), a = p.author;
  const related = STATE.posts.filter(x => x !== p && catOf(x).slug === c.slug).concat(STATE.posts.filter(x => x !== p && catOf(x).slug !== c.slug)).slice(0, 3);
  const share = encodeURIComponent(location.href);
  return `<article class="wrap art" ${catStyle(c)}>
    <header class="art-head"><nav class="crumbs" aria-label="Você está em"><a href="/portal">Portal</a>${c.slug ? `<span aria-hidden="true">/</span><a href="${catUrl(c)}">${esc(c.name)}</a>` : ''}</nav>
      ${kicker(p)}<h1>${esc(p.title)}</h1>${p.excerpt ? `<p class="dek">${esc(p.excerpt)}</p>` : ''}
      <div class="byline"><div class="who"><div><b>${a ? `Por ${a.is_columnist ? `<a href="/portal/colunista/${encodeURIComponent(a.slug)}">${esc(a.name)}</a>` : esc(a.name)}` : 'Redação SíndicoLab'}</b><div class="meta">${dateLong(p) ? `<span>${dateLong(p)}</span>` : ''}<span>${readMin(p)} min de leitura</span>${views(p) ? `<span>${ic('eye')}${views(p)}</span>` : ''}</div></div></div>
        <div class="share"><a href="https://wa.me/?text=${encodeURIComponent(p.title + ' ')}${share}" target="_blank" rel="noopener" aria-label="Compartilhar no WhatsApp">${ic('whats')}</a><a href="https://www.linkedin.com/sharing/share-offsite/?url=${share}" target="_blank" rel="noopener" aria-label="Compartilhar no LinkedIn">${ic('in')}</a><button type="button" id="copyLink" aria-label="Copiar link">${ic('link')}</button></div></div></header>
    ${p.cover_image ? `<figure class="art-fig"><img src="${esc(p.cover_image)}" alt="${esc(p.cover_alt || p.title)}" fetchpriority="high" onerror="this.parentNode.remove()">${p.cover_alt ? `<figcaption>${esc(p.cover_alt)}</figcaption>` : ''}</figure>` : ''}
    <div class="art-split"><div><div class="prose">${cleanHtml(p.content) || `<p>${esc(p.excerpt)}</p>`}</div>${c.slug ? `<div class="tags"><a class="chip" href="${catUrl(c)}" ${catStyle(c)}><span class="dot"></span>${esc(c.name)}</a></div>` : ''}</div>${aside()}</div>
    ${related.length ? `<section class="related sec"><div class="sec-head"><h2>Leia também</h2></div><div class="grid3">${related.map(x => mini(x)).join('')}</div></section>` : ''}
  </article>`;
}
const view404 = () => `<div class="wrap sec"><div class="empty-state"><span class="eyebrow-404">Erro 404</span><h1 class="h">Não encontramos esta página</h1><p>A notícia pode ter mudado de endereço ou saído do ar.</p><a class="btn btn-amber" href="/portal">Voltar para o portal</a></div></div>`;

/* ---------- SEO ---------- */
function setMeta(title, desc, path, image) {
  document.title = title;
  const set = (sel, attr, val) => { let el = document.head.querySelector(sel); if (!el) { el = document.createElement(sel.startsWith('link') ? 'link' : 'meta'); const m = sel.match(/\[(\w+(?::\w+)?)="([^"]+)"\]/); el.setAttribute(m[1], m[2]); document.head.appendChild(el); } el.setAttribute(attr, val); };
  set('meta[name="description"]', 'content', desc);
  set('meta[property="og:title"]', 'content', title);
  set('meta[property="og:description"]', 'content', desc);
  set('meta[property="og:url"]', 'content', 'https://sindicolab.com.br' + path);
  set('link[rel="canonical"]', 'href', 'https://sindicolab.com.br' + path);
  if (image) set('meta[property="og:image"]', 'content', image.startsWith('http') ? image : 'https://sindicolab.com.br' + image);
}

/* ---------- roteador ---------- */
const VIEW = $('#view');
function render() {
  const path = decodeURIComponent(location.pathname.replace(/\/+$/, '')) || '/portal';
  const q = new URLSearchParams(location.search).get('q');
  let html, nav = 'home', m;
  if (q && path === '/portal') {
    const k = norm(q); const list = STATE.posts.filter(p => norm(`${p.title} ${p.excerpt} ${catOf(p).name} ${p.author?.name || ''}`).includes(k));
    html = viewList({ title: `Resultados para “${q}”`, sub: `${list.length} notícia${list.length === 1 ? '' : 's'} encontrada${list.length === 1 ? '' : 's'}.`, list });
    setMeta(`Busca: ${q} — Portal SíndicoLab`, 'Resultados da busca no Portal SíndicoLab.', '/portal');
    $('#q').value = q;
  } else if (path === '/portal') {
    html = viewHome(); setMeta('Portal SíndicoLab — Notícias do mercado condominial', 'Notícias, colunistas, eventos e análises para transformar a gestão condominial.', '/portal');
  } else if ((m = path.match(/^\/portal\/noticia\/(.+)$/))) {
    const p = STATE.posts.find(x => x.slug === m[1]);
    if (p) { html = viewPost(p); nav = catOf(p).slug; setMeta(`${p.seo_title || p.title} — Portal SíndicoLab`, p.meta_description || (p.excerpt || '').slice(0, 155), path, p.social_image_url || p.cover_image); countView(p); }
    else { html = view404(); setMeta('Página não encontrada — Portal SíndicoLab', 'Esta página não existe.', path); }
  } else if ((m = path.match(/^\/portal\/categoria\/(.+)$/))) {
    const c = STATE.cats.find(x => x.slug === m[1]);
    if (c) { nav = c.slug; html = viewList({ title: c.name, sub: `Notícias e análises de ${c.name.toLowerCase()} para síndicos, administradoras e moradores.`, list: STATE.posts.filter(p => catOf(p).slug === c.slug), color: c.color }); setMeta(`${c.name} — Portal SíndicoLab`, `Notícias de ${c.name} no Portal SíndicoLab.`, path); }
    else { html = view404(); setMeta('Página não encontrada — Portal SíndicoLab', 'Esta página não existe.', path); }
  } else if (path === '/portal/colunistas') {
    nav = 'colunistas'; html = viewColumnists(); setMeta('Colunistas — Portal SíndicoLab', 'Opinião e análise de especialistas em gestão condominial.', path);
  } else if ((m = path.match(/^\/portal\/colunista\/(.+)$/))) {
    const a = STATE.authors.find(x => x.slug === m[1] && x.is_columnist);
    if (a) { nav = 'colunistas'; html = viewList({ title: a.name, sub: a.bio || a.role || '', list: STATE.posts.filter(p => p.author && p.author.id === a.id), color: '#ffb020', crumb: '' }); setMeta(`${a.name} — Colunistas do Portal SíndicoLab`, a.bio || `Colunas de ${a.name}.`, path); }
    else { html = view404(); setMeta('Página não encontrada — Portal SíndicoLab', 'Esta página não existe.', path); }
  } else if ((m = path.match(/^\/portal\/([^/]+)$/))) {
    history.replaceState(null, '', `/portal/noticia/${m[1]}`); return render(); // endereço antigo /portal/:slug
  } else { html = view404(); }
  VIEW.innerHTML = html;
  setNav(nav); afterRender();
}
function setNav(key) { document.querySelectorAll('.cat-link').forEach(a => a.toggleAttribute('aria-current', a.dataset.nav === key)); document.querySelectorAll('.cat-link[aria-current]').forEach(a => a.setAttribute('aria-current', 'page')); }

const viewed = new Set();
function countView(p) {
  if (!STATE.online || viewed.has(p.id) || String(p.id).startsWith('sa-') || String(p.id).startsWith('ppost-')) return; viewed.add(p.id);
  fetch(`${CONFIG.supabaseUrl}/rest/v1/portal_posts?id=eq.${encodeURIComponent(p.id)}`, { method: 'PATCH', headers: { apikey: CONFIG.supabaseKey, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ view_count: (p.view_count || 0) + 1 }) }).catch(() => {});
}

/* ---------- transições ---------- */
const bar = $('#pbar');
function barStart() { if (!bar) return; bar.classList.remove('done'); bar.classList.add('run'); }
function barDone() { if (!bar) return; bar.classList.add('done'); setTimeout(() => bar.classList.remove('run', 'done'), 450); }
async function go(url, push = true) {
  barStart();
  const swap = () => { if (push) history.pushState(null, '', url); render(); window.scrollTo(0, 0); $('#main').focus({ preventScroll: true }); };
  if (reduce) { swap(); barDone(); return; }
  VIEW.classList.add('leaving');
  await new Promise(r => setTimeout(r, 140));
  swap(); VIEW.classList.remove('leaving'); VIEW.classList.add('entering');
  requestAnimationFrame(() => requestAnimationFrame(() => VIEW.classList.remove('entering')));
  barDone();
}
addEventListener('popstate', () => go(location.pathname + location.search, false));
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (location.pathname.replace(/\/+$/, '') === '/portal' && STATE.cats.some(c => c.slug === h)) go('/portal/categoria/' + h); });

document.addEventListener('click', e => {
  const chip = e.target.closest('[data-f]');
  if (chip) { feedFilter = chip.dataset.f; feedCount = 8; $('#feed').innerHTML = feedHTML(STATE.posts); document.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === feedFilter)); return; }
  if (e.target.closest('#loadMore')) { feedCount += 8; $('#feed').innerHTML = feedHTML(STATE.posts); return; }
  if (e.target.closest('#copyLink')) { navigator.clipboard?.writeText(location.href).then(() => toast('Link copiado'), () => toast('Não foi possível copiar')); return; }
  const scr = e.target.closest('[data-scroll]'); if (scr) { e.preventDefault(); document.querySelector(scr.getAttribute('href'))?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); return; }
  const a = e.target.closest('a[href]');
  if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return;
  if (url.pathname === location.pathname && url.search === location.search && url.hash) return;
  e.preventDefault();
  if (url.pathname.startsWith('/portal')) go(url.pathname + url.search);
  else leave(url.href);
});
function leave(href) { document.documentElement.classList.add('is-leaving'); barStart(); setTimeout(() => { location.href = href; }, reduce ? 0 : 160); }
addEventListener('pageshow', e => { if (e.persisted) { document.documentElement.classList.remove('is-leaving'); barDone(); } });

/* busca */
const form = $('#searchForm'), qi = $('#q');
form.addEventListener('submit', e => { e.preventDefault(); const v = qi.value.trim(); if (!v) return; form.classList.remove('open'); go('/portal?q=' + encodeURIComponent(v)); });
addEventListener('keydown', e => { if (e.key === '/' && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); qi.focus(); } if (e.key === 'Escape') { closeDrawer(); form.classList.remove('open'); } });
$('#searchBtn').addEventListener('click', () => { form.classList.toggle('open'); if (form.classList.contains('open')) qi.focus(); });

/* menu mobile */
const drawer = $('#drawer'), menuBtn = $('#menuBtn');
function openDrawer() { drawer.hidden = false; requestAnimationFrame(() => drawer.classList.add('open')); menuBtn.setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; drawer.querySelector('[data-close].icon-btn').focus(); }
function closeDrawer() { if (drawer.hidden) return; drawer.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; setTimeout(() => { drawer.hidden = true; }, reduce ? 0 : 380); }
menuBtn.addEventListener('click', openDrawer);
drawer.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target.closest('a')) closeDrawer(); });

let toastT; function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2000); }

/* barra de leitura */
const prog = $('#progress');
addEventListener('scroll', () => { if (!$('.art')) { prog.style.transform = 'scaleX(0)'; return; } const h = document.documentElement; prog.style.transform = `scaleX(${h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)})`; }, { passive: true });

/* revelar no scroll */
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' }) : null;

/* carrossel de anúncios */
function rotators() {
  document.querySelectorAll('[data-rot]:not([data-ready])').forEach(rot => {
    rot.dataset.ready = 1;
    const items = [...rot.querySelectorAll(':scope > .ad')], bs = [...rot.querySelectorAll('.rot-bar')];
    if (items.length < 2) return;
    let i = 0;
    const show = n => {
      const prev = i; i = (n + items.length) % items.length; if (prev === i) return;
      items[prev].classList.remove('on'); items[prev].setAttribute('aria-hidden', 'true'); items[prev].tabIndex = -1;
      items[i].classList.add('on'); items[i].removeAttribute('aria-hidden'); items[i].removeAttribute('tabindex');
      bs.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.classList.toggle('done', k < i); const f = b.firstElementChild; f.style.animation = 'none'; void f.offsetWidth; f.style.animation = ''; });
    };
    bs.forEach((b, k) => { b.addEventListener('click', e => { e.preventDefault(); show(k); }); b.firstElementChild.addEventListener('animationend', () => { if (k === i) show(i + 1); }); });
    rot.querySelector('.prev')?.addEventListener('click', e => { e.preventDefault(); show(i - 1); });
    rot.querySelector('.next')?.addEventListener('click', e => { e.preventDefault(); show(i + 1); });
    let x0 = null, moved = false;
    rot.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { x0 = e.clientX; moved = false; } });
    rot.addEventListener('pointerup', e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) { moved = true; show(dx < 0 ? i + 1 : i - 1); } });
    rot.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => rot.classList.toggle('offscreen', !en.isIntersecting)).observe(rot);
  });
}
function afterRender() {
  document.querySelectorAll('[data-reveal]:not(.in)').forEach((el, k) => { if (!io || reduce) el.classList.add('in'); else { el.style.transitionDelay = (k % 6) * 40 + 'ms'; io.observe(el); } });
  rotators();
  requestAnimationFrame(() => $('#lead')?.classList.add('in'));
}

/* ---------- chrome fixo ---------- */
function chrome() {
  $('#today').textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase());
  const cats = usedCats().length ? usedCats() : STATE.cats;
  $('#cats').innerHTML = `<a class="cat-link" href="/portal" data-nav="home">Últimas</a><span class="cats-sep" aria-hidden="true"></span>` +
    cats.map(c => `<a class="cat-link" href="${catUrl(c)}" data-nav="${esc(c.slug)}" ${catStyle(c)}><span class="dot"></span>${esc(c.name)}</a>`).join('') +
    `<span class="cats-sep" aria-hidden="true"></span><a class="cat-link" href="/portal/colunistas" data-nav="colunistas">Colunistas</a><a class="cat-link" href="/portal#midia" data-nav="midia">Vídeos e podcasts</a><a class="cat-link" href="/eventos" data-nav="agenda">Eventos</a>`;
  $('#drawerCats').innerHTML = cats.map(c => `<a href="${catUrl(c)}" ${catStyle(c)}><span class="dot"></span>${esc(c.name)}</a>`).join('') + `<a href="/portal/colunistas">Colunistas</a>`;
  $('#footCats').innerHTML = cats.map(c => `<a href="${catUrl(c)}">${esc(c.name)}</a>`).join('');
  const today = STATE.posts.filter(p => Number.isFinite(time(p)) && new Date(time(p)).toDateString() === new Date().toDateString());
  const tick = (today.length >= 3 ? today : STATE.posts).slice(0, 8);
  $('#tkLabel').textContent = today.length >= 3 ? 'Hoje' : 'Últimas';
  const items = tick.map(p => `<span class="tk-item"><span class="dot" ${catStyle(catOf(p))}></span><time>${hhmm(p) || ago(p)}</time><a href="${postUrl(p)}">${esc(p.title)}</a></span>`).join('');
  const tk = $('#tk'); tk.innerHTML = items + `<span aria-hidden="true" style="display:contents">${items.replace(/<a /g, '<a tabindex="-1" ')}</span>`;
  requestAnimationFrame(() => tk.style.setProperty('--tk-dur', Math.max(40, tk.scrollWidth / 2 / 55) + 's'));
  if (!tick.length) $('.ticker').hidden = true;
  $('#tkBtn').onclick = e => { const t = $('.ticker'); const p = t.classList.toggle('paused'); e.currentTarget.setAttribute('aria-pressed', p); e.currentTarget.setAttribute('aria-label', p ? 'Retomar faixa de notícias' : 'Pausar faixa de notícias'); e.currentTarget.innerHTML = ic(p ? 'play' : 'pause'); };
  $('#anuncieLink').href = ANUNCIE; $('#contatoLink').href = CONTATO;
}

/* ---------- início ---------- */
(async () => {
  const t0 = performance.now();
  await loadData();
  { const h = location.hash.slice(1); if (location.pathname.replace(/\/+$/, '') === '/portal' && h && STATE.cats.some(c => c.slug === h)) history.replaceState(null, '', '/portal/categoria/' + h); }
  chrome();
  render();
  const wait = Math.max(0, 380 - (performance.now() - t0));
  setTimeout(() => { document.documentElement.classList.add('loaded'); if (location.hash) document.querySelector(location.hash)?.scrollIntoView(); }, reduce ? 0 : wait);
})();
}
