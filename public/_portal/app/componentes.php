<?php
// Peças de página do portal: barra do topo, cabeçalho, rodapé e os formatos de matéria.
// Formatos: cartao (foto em cima), linha (miniatura ao lado), topico (só título). Dentro de uma lista, um formato só.
declare(strict_types=1);

function cor_cat(array $a): string { return e($a['cat_cor'] ?: '#2f5bea'); }

function kicker(array $a, bool $link = true): string {
    if (empty($a['cat_slug'])) return '';
    $s = 'style="--c:' . cor_cat($a) . '"';
    return $link ? '<a class="kick" href="' . url_categoria($a['cat_slug']) . '" ' . $s . '>' . e($a['cat_nome']) . '</a>' : '<span class="kick" ' . $s . '>' . e($a['cat_nome']) . '</span>';
}

function capa(array $a, string $tam = 'm', bool $prioridade = false): string {
    $src = $a['capa'] ?? null;
    if (!$src) return '<span class="ph" aria-hidden="true"><img src="/_portal/marcas/simbolo-sindicolab-branco.svg" alt="" width="40" height="42"></span>';
    if (str_contains($src, 'images.unsplash.com')) {
        $w = ['g' => 1400, 'm' => 800, 'p' => 320][$tam] ?? 800;
        $src = preg_replace('/([?&])w=\d+/', '$1w=' . $w, $src);
    }
    $alt = $a['capa_alt'] ?: $a['titulo'];
    return '<img src="' . e($src) . '" alt="' . e($alt) . '" ' . ($prioridade ? 'fetchpriority="high"' : 'loading="lazy"') . ' decoding="async">';
}

function meta(array $a, bool $autor = false): string {
    $p = [];
    if ($q = quando($a['publicado_em'])) $p[] = '<time datetime="' . e($a['publicado_em']) . '">' . e($q) . '</time>';
    if ($autor && !empty($a['aut_nome'])) $p[] = '<span>' . e($a['aut_nome']) . '</span>';
    return $p ? '<div class="meta">' . implode('<i aria-hidden="true"></i>', $p) . '</div>' : '';
}

/** Classe do título pelo tamanho: título longo ganha letra menor em vez de virar um paredão. */
function tam_titulo(string $t): string { $n = mb_strlen($t); return $n > 100 ? ' t-xl' : ($n > 70 ? ' t-l' : ''); }

/** Cartão: foto em cima, editoria, título e (opcional) linha fina. */
function cartao(array $a, string $h = 'h3', bool $resumo = false, bool $autor = false): string {
    return '<article class="card"><a class="card__img" href="' . url_materia($a) . '" tabindex="-1" aria-hidden="true">' . capa($a) . '</a>'
        . '<div class="card__txt">' . kicker($a) . '<' . $h . ' class="card__t"><a href="' . url_materia($a) . '">' . e($a['titulo']) . '</a></' . $h . '>'
        . ($resumo && $a['resumo'] ? '<p class="card__r">' . e($a['resumo']) . '</p>' : '') . meta($a, $autor) . '</div></article>';
}

/** Linha: miniatura à esquerda, editoria e título. */
function linha(array $a, string $h = 'h3', bool $data = false): string {
    return '<article class="row"><a class="row__img" href="' . url_materia($a) . '" tabindex="-1" aria-hidden="true">' . capa($a, 'p') . '</a>'
        . '<div class="row__txt">' . kicker($a) . '<' . $h . ' class="row__t"><a href="' . url_materia($a) . '">' . e($a['titulo']) . '</a></' . $h . '>' . ($data ? meta($a) : '') . '</div></article>';
}

/** Resposta permanente: pergunta + o começo da resposta curta, sem foto (a pergunta é a chamada). */
function resposta_card(array $a, string $h = 'h3'): string {
    return '<article class="resp" style="--c:' . cor_cat($a) . '"><span class="resp__cat">' . e($a['cat_nome'] ?? 'Resposta') . '</span>'
        . '<' . $h . ' class="resp__t"><a href="' . url_materia($a) . '">' . e($a['titulo']) . '</a></' . $h . '>'
        . ($a['resumo'] ? '<p class="resp__r">' . e($a['resumo']) . '</p>' : '') . '<span class="resp__ir" aria-hidden="true">Ler a resposta' . ic('seta') . '</span></article>';
}

/** Tópico: só o título (bloco à parte das listas com foto). */
function topico(array $a): string {
    return '<li class="top" style="--c:' . cor_cat($a) . '"><a href="' . url_materia($a) . '">' . e($a['titulo']) . '</a></li>';
}

/** Aviso de cookies e tags do Google (o mesmo arquivo do site em React). */
function v_medicao(): string {
    $f = dirname(__DIR__, 2) . '/portal-app/medicao.js';
    return '/portal-app/medicao.js?v=' . (is_file($f) ? substr(md5_file($f), 0, 8) : '0');
}

function cabecalho(array $o): void {
    $titulo = $o['titulo'] ?? NOME;
    $desc = $o['desc'] ?? 'Notícias, análises e bastidores do mercado condominial para síndicos, administradoras e moradores.';
    $canon = SITE . ($o['canon'] ?? '/portal/');
    $img = $o['imagem'] ?? '/portal/portal-cover-1.jpg';
    if (!str_starts_with($img, 'http')) $img = SITE . $img;
    $nav = $o['nav'] ?? '';
    $tema = $o['tema'] ?? 'claro'; // escuro: o topo (banner) entra na faixa azul-marinho junto com a abertura
    $eds = editorias();
    $tem_resp = (bool)respostas(1);
    ?><!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= e($titulo) ?></title>
<meta name="description" content="<?= e($desc) ?>">
<link rel="canonical" href="<?= e($canon) ?>">
<?php if (!empty($o['noindex'])): ?><meta name="robots" content="noindex, follow"><?php else: ?><meta name="robots" content="index, follow, max-image-preview:large"><?php endif ?>
<?php if ($c = config('adsense_client')): ?><meta name="google-adsense-account" content="<?= e($c) ?>">
<?php endif ?>
<?php if ($c = config('gsc_token')): ?><meta name="google-site-verification" content="<?= e($c) ?>">
<?php endif ?>
<meta name="theme-color" content="#ffffff">
<meta property="og:site_name" content="SíndicoLab">
<meta property="og:locale" content="pt_BR">
<meta property="og:type" content="<?= isset($o['artigo']) ? 'article' : 'website' ?>">
<meta property="og:title" content="<?= e($o['og_titulo'] ?? $titulo) ?>">
<meta property="og:description" content="<?= e($desc) ?>">
<meta property="og:url" content="<?= e($canon) ?>">
<meta property="og:image" content="<?= e($img) ?>">
<meta name="twitter:card" content="summary_large_image">
<?php if (isset($o['artigo'])): ?><meta property="article:published_time" content="<?= e($o['artigo']['publicado_em']) ?>"><meta property="article:modified_time" content="<?= e($o['artigo']['atualizado_em'] ?: $o['artigo']['publicado_em']) ?>"><?php endif ?>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="alternate" type="application/rss+xml" title="Portal SíndicoLab" href="/portal/feed.xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Mona+Sans:wght@400..700&display=swap">
<link rel="stylesheet" href="<?= v('portal.css') ?>">
<?php foreach ($o['ld'] ?? [] as $ld): ?><script type="application/ld+json"><?= json_encode($ld, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
<?php endforeach ?>
<script>document.documentElement.classList.add('js')</script>
<?php // contexto para a medição (lido pelo medicao.js) ?>
<meta name="sl-tipo" content="<?= e($o['tipo'] ?? 'outro') ?>">
<?php if (!empty($o['editoria'])): ?><meta name="sl-editoria" content="<?= e($o['editoria']) ?>">
<?php endif ?>
<?php if (!empty($o['autor'])): ?><meta name="sl-autor" content="<?= e($o['autor']) ?>">
<?php endif ?>
<script src="<?= v_medicao() ?>"></script>
<script src="<?= v('portal.js') ?>" defer></script>
</head>
<body class="<?= e($o['corpo'] ?? '') ?>">
<?= sprite() ?>
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<div class="progress" id="progress" aria-hidden="true"></div>

<header class="hd"><div class="wrap hd__in">
  <button class="hd__btn hd__menu" type="button" aria-label="Abrir menu" aria-controls="gaveta" aria-expanded="false" data-abrir><?= ic('menu') ?></button>
  <a class="hd__logo" href="/portal/" aria-label="Portal SíndicoLab, página inicial"><img src="/_portal/marcas/logo-sindicolab-cor.svg" alt="SíndicoLab" width="150" height="25"></a>
  <nav class="hd__nav" aria-label="Portal">
    <a href="/portal/ultimas" <?= $nav === 'ultimas' ? 'aria-current="page"' : '' ?>>Últimas</a>
    <?php if ($tem_resp): ?><a href="/portal/respostas" <?= $nav === 'respostas' ? 'aria-current="page"' : '' ?>>Respostas</a><?php endif ?>
    <div class="hd__drop"><button type="button" aria-expanded="false" aria-controls="drop-eds" data-drop>Editorias<?= ic('baixo') ?></button>
      <div class="hd__menu-eds" id="drop-eds" hidden><?php foreach ($eds as $c): ?><a href="<?= url_categoria($c['slug']) ?>"><span><?= e($c['nome']) ?></span><small><?= (int)$c['n'] ?></small></a><?php endforeach ?></div></div>
    <a href="/portal/autores" <?= $nav === 'autores' ? 'aria-current="page"' : '' ?>>Autores</a>
    <a href="/academy">Academy</a>
    <a href="/eventos">Eventos</a>
    <a href="/materiais">Materiais</a>
  </nav>
  <form class="hd__busca" action="/portal/busca" role="search"><?= ic('busca') ?><label class="sr" for="q">Buscar no portal</label><input id="q" name="q" type="search" placeholder="Buscar" value="<?= e($o['busca'] ?? '') ?>" autocomplete="off"></form>
  <a class="hd__lupa hd__btn" href="/portal/busca" aria-label="Buscar"><?= ic('busca') ?></a>
  <a class="btn btn--tinta hd__news" href="<?= SUBSTACK ?>" target="_blank" rel="noopener"><?= ic('mail') ?>Newsletter</a>
</div></header>
<nav class="eds" aria-label="Editorias"><div class="eds__in">
  <a href="/portal/" <?= $nav === 'home' ? 'aria-current="page"' : '' ?>>Início</a>
  <a href="/portal/ultimas" <?= $nav === 'ultimas' ? 'aria-current="page"' : '' ?>>Últimas</a>
  <?php if ($tem_resp): ?><a href="/portal/respostas" <?= $nav === 'respostas' ? 'aria-current="page"' : '' ?>>Respostas</a><?php endif ?>
  <?php foreach ($eds as $c): ?><a href="<?= url_categoria($c['slug']) ?>" <?= $nav === $c['slug'] ? 'aria-current="page"' : '' ?>><?= e($c['nome']) ?></a><?php endforeach ?>
  <a href="/portal/autores" <?= $nav === 'autores' ? 'aria-current="page"' : '' ?>>Autores</a>
</div></nav>
<div class="topo"><div class="wrap"><?= slot('topo', '', $o['temas'] ?? []) ?></div></div>

<div class="gaveta" id="gaveta" hidden>
  <div class="gaveta__fundo" data-fechar></div>
  <aside class="gaveta__painel" aria-label="Menu">
    <div class="gaveta__top"><img src="/_portal/marcas/logo-sindicolab-cor.svg" alt="SíndicoLab" width="130" height="21"><button type="button" class="gaveta__x" aria-label="Fechar menu" data-fechar><?= ic('x') ?></button></div>
    <form action="/portal/busca" role="search" class="gaveta__busca"><input name="q" type="search" placeholder="Buscar notícias" aria-label="Buscar notícias"><button type="submit" aria-label="Buscar"><?= ic('busca') ?></button></form>
    <p class="gaveta__h">Portal</p>
    <nav class="gaveta__l"><a href="/portal/">Início do portal</a><a href="/portal/ultimas">Últimas notícias</a><?php if ($tem_resp): ?><a href="/portal/respostas">Respostas do síndico</a><?php endif ?><a href="/portal/autores">Autores</a></nav>
    <p class="gaveta__h">Editorias</p>
    <nav class="gaveta__l gaveta__eds"><?php foreach ($eds as $c): ?><a href="<?= url_categoria($c['slug']) ?>" style="--c:<?= e($c['cor']) ?>"><?= e($c['nome']) ?><small><?= (int)$c['n'] ?></small></a><?php endforeach ?></nav>
    <p class="gaveta__h">SíndicoLab</p>
    <nav class="gaveta__l"><a href="<?= QUERO1SINDICO ?>" target="_blank" rel="noopener">Quero um síndico</a><a href="/academy">Academy</a><a href="/materiais">Materiais</a><a href="/eventos">Eventos</a><a href="<?= GRUPO_SINDICOS ?>" target="_blank" rel="noopener">Grupo de síndicos</a><a href="/quem-somos">Quem somos</a><a href="<?= e(wa('Olá, Rafael! Vim pelo Portal SíndicoLab.')) ?>" target="_blank" rel="noopener">Fale conosco</a><a href="<?= e(wa('Olá, Rafael! Quero anunciar no Portal SíndicoLab.')) ?>" target="_blank" rel="noopener">Anuncie no portal</a></nav>
    <a class="btn btn--azul gaveta__news" href="<?= SUBSTACK ?>" target="_blank" rel="noopener"><?= ic('mail') ?>Assinar a newsletter</a>
  </aside>
</div>
<main id="conteudo" tabindex="-1">
<?php
}

/**
 * Sugestão ligada à editoria da matéria (só uma). 'url' de fora do site abre em outra aba.
 * Padrão: newsletter.
 */
function sugestao(string $cat): array {
    $mapa = [
        'materiais' => [['assembleias', 'juridico', 'direito', 'custo', 'custo-condoiminial', 'gestao', 'manutencao'], 'Modelos e checklists para usar no seu condomínio', 'Ver materiais', '/materiais'],
        'sindico' => [['sindicos', 'casos-reais', 'reportagem', 'reportagem-especial'], 'Procurando síndico profissional?', 'Quero um síndico', QUERO1SINDICO],
        'academy' => [['equipe', 'seguranca', 'tecnologia', 'esg'], 'Cursos para síndicos e equipes', 'Conhecer a Academy', '/academy'],
        'grupo' => [['comportamento', 'comportamento-condominial', 'moradores'], 'Troque experiências com outros síndicos', 'Entrar no grupo', GRUPO_SINDICOS],
    ];
    foreach ($mapa as $id => [$slugs, $frase, $rotulo, $url]) if (in_array($cat, $slugs, true)) return compact('id', 'frase', 'rotulo', 'url');
    return ['id' => 'newsletter', 'frase' => 'Receba as próximas notícias no seu e-mail', 'rotulo' => 'Assinar a newsletter', 'url' => SUBSTACK];
}

/** Atributos de um link: os de fora abrem em outra aba. */
function href(string $url): string {
    return 'href="' . e($url) . '"' . (str_starts_with($url, 'http') ? ' target="_blank" rel="noopener"' : '');
}

/** Botão de canto "Explorar": o que havia na antiga home, sem ocupar o portal. Sem JS fica escondido (o rodapé tem os links). */
function explorar(?array $sug = null): void {
    $item = fn(string $url, string $icone, string $nome, string $desc, string $classe = '') =>
        '<a class="explorar__item' . $classe . '" ' . href($url) . '>' . ic($icone) . '<span><b>' . e($nome) . '</b><small>' . e($desc) . '</small></span></a>';
    ?>
<div class="explorar" data-explorar>
  <button class="explorar__btn" type="button" aria-expanded="false" aria-controls="explorar-painel" aria-label="Explorar o SíndicoLab"><img src="/_portal/marcas/simbolo-sindicolab-branco.svg" alt="" width="20" height="21"><span>Explorar</span></button>
  <div class="explorar__painel" id="explorar-painel" role="dialog" aria-label="Tudo do SíndicoLab" hidden>
    <div class="explorar__topo"><h2>Tudo do SíndicoLab</h2><button type="button" class="explorar__x" data-explorar-fechar aria-label="Fechar"><?= ic('x') ?></button></div>
    <div class="explorar__rolo">
      <div class="explorar__destaques">
        <?= $item(QUERO1SINDICO, 'pessoa', 'Quero um síndico', 'Para o seu condomínio', ' explorar__item--alto') ?>
        <?= $item('/materiais', 'baixar', 'Materiais', 'Modelos e checklists prontos', ' explorar__item--alto') ?>
      </div>
      <?= $item('/academy', 'curso', 'SíndicoLab Academy', 'Cursos no seu ritmo') ?>
      <?= $item('/eventos', 'agenda', 'Agenda de eventos', 'Encontros do setor') ?>
      <?= $item(SUBSTACK, 'mail', 'Newsletter', 'O resumo da semana no seu e-mail') ?>
      <?= $item(GRUPO_SINDICOS, 'grupo', 'Grupo de síndicos', 'Conversa no WhatsApp') ?>
    </div>
    <a class="btn btn--azul explorar__fale" <?= href(wa('Olá, Rafael! Vim pelo Portal SíndicoLab.')) ?>><?= ic('whats') ?>Fale conosco</a>
    <div class="explorar__pe">
      <a <?= href(QUERO1SINDICO_CADASTRO) ?>>Cadastrar síndico</a><a href="/quem-somos">Quem somos</a>
      <a class="explorar__rede" <?= href(YOUTUBE) ?> aria-label="YouTube do SíndicoLab"><?= ic('yt') ?></a><a class="explorar__rede" <?= href(INSTAGRAM) ?> aria-label="Instagram do SíndicoLab"><?= ic('insta') ?></a>
    </div>
  </div>
  <?php if ($sug): ?>
  <div aria-live="polite">
    <div class="explorar__dica" data-dica hidden><p><?= e($sug['frase']) ?></p><a <?= href($sug['url']) ?>><?= e($sug['rotulo']) ?><?= ic('seta') ?></a><button type="button" data-dica-fechar aria-label="Fechar sugestão"><?= ic('x') ?></button></div>
  </div>
  <?php endif ?>
</div>
<?php
}

function rodape(?array $sug = null): void {
    $eds = editorias();
    $tem_resp = (bool)respostas(1);
    ?>
</main>
<?php explorar($sug); // antes do rodapé: na ordem do teclado vem logo depois do conteúdo ?>
<footer class="ft">
  <div class="wrap ft__in">
    <div class="ft__marca"><img src="/_portal/marcas/logo-sindicolab-cor-branco.svg" alt="SíndicoLab" width="160" height="26" loading="lazy">
      <p>Notícias, análises e bastidores do mercado condominial, para quem faz o condomínio funcionar.</p>
      <div class="ft__redes"><a href="<?= INSTAGRAM ?>" target="_blank" rel="noopener" aria-label="Instagram"><?= ic('insta') ?></a><a href="<?= YOUTUBE ?>" target="_blank" rel="noopener" aria-label="YouTube"><?= ic('yt') ?></a><a href="<?= LINKEDIN ?>" target="_blank" rel="noopener" aria-label="LinkedIn"><?= ic('in') ?></a><a href="<?= SUBSTACK ?>" target="_blank" rel="noopener" aria-label="Newsletter no Substack"><?= ic('mail') ?></a></div>
      <a class="btn btn--azul" href="<?= SUBSTACK ?>" target="_blank" rel="noopener"><?= ic('mail') ?>Assinar a newsletter</a></div>
    <nav class="ft__col ft__col--eds" aria-label="Editorias"><b>Editorias</b><div><?php foreach ($eds as $c): ?><a href="<?= url_categoria($c['slug']) ?>"><?= e($c['nome']) ?></a><?php endforeach ?></div></nav>
    <nav class="ft__col" aria-label="Portal"><b>Portal</b><a href="/portal/ultimas">Últimas notícias</a><?php if ($tem_resp): ?><a href="/portal/respostas">Respostas do síndico</a><?php endif ?><a href="/portal/autores">Autores</a><a href="/portal/feed.xml">Feed RSS</a><a href="<?= e(wa('Olá, Rafael! Quero anunciar no Portal SíndicoLab.')) ?>" target="_blank" rel="noopener">Anuncie</a><a href="<?= e(wa('Olá, Rafael! Vim pelo Portal SíndicoLab.')) ?>" target="_blank" rel="noopener">Fale com a redação</a></nav>
    <nav class="ft__col" aria-label="SíndicoLab"><b>SíndicoLab</b><a href="<?= QUERO1SINDICO ?>" target="_blank" rel="noopener">Quero um síndico</a><a href="<?= QUERO1SINDICO_CADASTRO ?>" target="_blank" rel="noopener">Cadastrar síndico</a><a href="/academy">Academy</a><a href="/materiais">Materiais</a><a href="/eventos">Eventos</a><a href="<?= GRUPO_SINDICOS ?>" target="_blank" rel="noopener">Grupo de síndicos</a><a href="/quem-somos">Quem somos</a></nav>
  </div>
  <nav class="wrap ft__legal" aria-label="Institucional"><a href="/politica-de-privacidade">Política de privacidade</a><a href="/termos">Termos de uso</a><a href="/politica-editorial">Política editorial</a><a href="/contato">Contato</a><button type="button" onclick="window.slCookies &amp;&amp; window.slCookies()">Preferências de cookies</button></nav>
  <div class="wrap ft__base"><span>© <?= date('Y') ?> SíndicoLab. Todos os direitos reservados.</span><span>Feito com <span role="img" aria-label="amor">❤️</span> por <a href="https://studiomarqo.com.br" target="_blank" rel="noopener">Studio Marqo</a></span></div>
</footer>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
</body>
</html>
<?php
}

function sprite(): string {
    return '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'
        . '<symbol id="i-busca" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></symbol>'
        . '<symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/></symbol>'
        . '<symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>'
        . '<symbol id="i-seta" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>'
        . '<symbol id="i-volta" viewBox="0 0 24 24"><path d="M19 12H5M11 18l-6-6 6-6"/></symbol>'
        . '<symbol id="i-baixo" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol>'
        . '<symbol id="i-mail" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></symbol>'
        . '<symbol id="i-link" viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></symbol>'
        . '<symbol id="i-whats" viewBox="0 0 24 24"><path d="M4 20l1.2-4A8 8 0 1 1 8 18.8L4 20Z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2L9 9.5Z" fill="currentColor" stroke="none"/></symbol>'
        . '<symbol id="i-in" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/></symbol>'
        . '<symbol id="i-insta" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5v.01"/></symbol>'
        . '<symbol id="i-yt" viewBox="0 0 24 24"><rect x="2.5" y="5.5" width="19" height="13" rx="3.5"/><path d="m10 9.5 4.5 2.5-4.5 2.5z" fill="currentColor" stroke="none"/></symbol>'
        . '<symbol id="i-play" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/></symbol>'
        . '<symbol id="i-pessoa" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></symbol>'
        . '<symbol id="i-pessoa-mais" viewBox="0 0 24 24"><circle cx="10" cy="8" r="4"/><path d="M3 20a7 7 0 0 1 12-4.9M18 14v6M15 17h6"/></symbol>'
        . '<symbol id="i-baixar" viewBox="0 0 24 24"><path d="M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14"/></symbol>'
        . '<symbol id="i-curso" viewBox="0 0 24 24"><path d="m2.5 9 9.500-4.500L21.500 9 12 13.500 2.500 9ZM6.500 11v4.500c3 2.500 8 2.500 11 0V11"/></symbol>'
        . '<symbol id="i-agenda" viewBox="0 0 24 24"><rect x="3.500" y="5" width="17" height="15.500" rx="3"/><path d="M8 3v4M16 3v4M3.500 10h17"/></symbol>'
        . '<symbol id="i-grupo" viewBox="0 0 24 24"><circle cx="9" cy="9" r="3.500"/><path d="M2.500 19.500a6.500 6.500 0 0 1 13 0M16 5.800a3.500 3.500 0 0 1 0 6.400M18 14.500a6.500 6.500 0 0 1 3.500 5"/></symbol>'
        . '<symbol id="i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.500v.01"/></symbol>'
        . '<symbol id="i-relogio" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></symbol>'
        . '</defs></svg>';
}

function paginacao(string $base, int $pag, int $total): string {
    $n = (int)ceil($total / POR_PAGINA);
    if ($n <= 1) return '';
    $u = fn($p) => $p === 1 ? $base : $base . '/pagina/' . $p;
    $h = '<nav class="pag" aria-label="Páginas">';
    if ($pag > 1) $h .= '<a href="' . $u($pag - 1) . '" rel="prev">' . ic('volta') . 'Anteriores</a>';
    $h .= '<span>Página ' . $pag . ' de ' . $n . '</span>';
    if ($pag < $n) $h .= '<a href="' . $u($pag + 1) . '" rel="next">Mais notícias' . ic('seta') . '</a>';
    return $h . '</nav>';
}

/** Editorias em pílulas (topo das listas). */
function pilulas(string $atual = ''): string {
    $h = '<nav class="pilulas" aria-label="Editorias"><div class="pilulas__in">';
    foreach (editorias() as $c) $h .= '<a href="' . url_categoria($c['slug']) . '" style="--c:' . e($c['cor']) . '"' . ($atual === $c['slug'] ? ' aria-current="page"' : '') . '>' . e($c['nome']) . '</a>';
    return $h . '</div></nav>';
}

/** Caixa da newsletter (lateral). */
function caixa_news(): string {
    return '<section class="cx-news"><span class="olho">Newsletter</span><h2>O que importa para o condomínio, toda semana</h2><p>O resumo das notícias no seu e-mail, sem spam.</p><a class="btn btn--azul" href="' . SUBSTACK . '" target="_blank" rel="noopener">' . ic('mail') . 'Assinar grátis</a></section>';
}

function ld_org(): array {
    return ['@context' => 'https://schema.org', '@type' => 'NewsMediaOrganization', '@id' => SITE . '/#organization', 'name' => 'SíndicoLab', 'url' => SITE . '/',
        'logo' => ['@type' => 'ImageObject', 'url' => SITE . '/_portal/marcas/logo-sindicolab-cor.svg'], 'sameAs' => [INSTAGRAM, YOUTUBE, LINKEDIN, SUBSTACK]];
}
