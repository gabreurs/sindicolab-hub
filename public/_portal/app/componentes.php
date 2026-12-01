<?php
// Peças de página do portal: cabeçalho, rodapé, cartões de matéria.
declare(strict_types=1);

function kicker(array $a, bool $link = true): string {
    if (empty($a['cat_slug'])) return '';
    $s = 'style="--c:' . e($a['cat_cor'] ?: '#2f5bea') . '"';
    return $link ? '<a class="kick" href="' . url_categoria($a['cat_slug']) . '" ' . $s . '>' . e($a['cat_nome']) . '</a>' : '<span class="kick" ' . $s . '>' . e($a['cat_nome']) . '</span>';
}

function capa(array $a, string $tam = 'm', bool $prioridade = false): string {
    $src = $a['capa'] ?? null;
    if (!$src) return '<span class="ph" aria-hidden="true"><img src="/_portal/marcas/logo-sindicolab-white.svg" alt="" width="120" height="20"></span>';
    if (str_contains($src, 'images.unsplash.com')) {
        $w = ['g' => 1400, 'm' => 800, 'p' => 400][$tam] ?? 800;
        $src = preg_replace('/([?&])w=\d+/', '$1w=' . $w, $src);
    }
    $alt = $a['capa_alt'] ?: $a['titulo'];
    return '<img src="' . e($src) . '" alt="' . e($alt) . '" ' . ($prioridade ? 'fetchpriority="high"' : 'loading="lazy"') . ' decoding="async">';
}

function meta(array $a, bool $autor = false): string {
    $p = [];
    if ($autor && !empty($a['aut_nome'])) $p[] = '<span>' . e($a['aut_nome']) . '</span>';
    if ($q = quando($a['publicado_em'])) $p[] = '<time datetime="' . e($a['publicado_em']) . '">' . e($q) . '</time>';
    return $p ? '<div class="meta">' . implode('', $p) . '</div>' : '';
}

/** Cartão padrão: foto 16:10, editoria, título. Toda lista usa um formato só. */
function cartao(array $a, string $h = 'h3', bool $resumo = false): string {
    return '<article class="card"><a class="card__img" href="' . url_materia($a) . '" tabindex="-1" aria-hidden="true">' . capa($a) . '</a>'
        . kicker($a) . '<' . $h . ' class="card__t"><a href="' . url_materia($a) . '">' . e($a['titulo']) . '</a></' . $h . '>'
        . ($resumo && $a['resumo'] ? '<p class="card__r">' . e($a['resumo']) . '</p>' : '') . meta($a) . '</article>';
}

/** Linha: miniatura e título (listas densas, lateral). */
function linha(array $a, string $h = 'h3'): string {
    return '<article class="row"><div class="row__txt">' . kicker($a) . '<' . $h . ' class="row__t"><a href="' . url_materia($a) . '">' . e($a['titulo']) . '</a></' . $h . '>' . meta($a) . '</div>'
        . '<a class="row__img" href="' . url_materia($a) . '" tabindex="-1" aria-hidden="true">' . capa($a, 'p') . '</a></article>';
}

function cabecalho(array $o): void {
    $titulo = $o['titulo'] ?? NOME;
    $desc = $o['desc'] ?? 'Notícias, análises e bastidores do mercado condominial para síndicos, administradoras e moradores.';
    $canon = SITE . ($o['canon'] ?? '/portal/');
    $img = $o['imagem'] ?? '/portal/portal-cover-1.jpg';
    if (!str_starts_with($img, 'http')) $img = SITE . $img;
    $nav = $o['nav'] ?? '';
    ?><!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= e($titulo) ?></title>
<meta name="description" content="<?= e($desc) ?>">
<link rel="canonical" href="<?= e($canon) ?>">
<?php if (!empty($o['noindex'])): ?><meta name="robots" content="noindex, follow"><?php else: ?><meta name="robots" content="index, follow, max-image-preview:large"><?php endif ?>
<meta name="theme-color" content="#0b1020">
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
<link rel="preload" href="/fonts/Inter-Variable.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="<?= v('portal.css') ?>">
<?php foreach ($o['ld'] ?? [] as $ld): ?><script type="application/ld+json"><?= json_encode($ld, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
<?php endforeach ?>
<script>document.documentElement.classList.add('js')</script>
<script src="<?= v('portal.js') ?>" defer></script>
</head>
<body class="<?= e($o['corpo'] ?? '') ?>">
<?= sprite() ?>
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<div class="progress" id="progress" aria-hidden="true"></div>
<header class="hd">
  <div class="hd__bar"><div class="wrap hd__in">
    <button class="hd__menu" type="button" aria-label="Abrir menu" aria-controls="gaveta" aria-expanded="false" data-abrir><?= ic('menu') ?></button>
    <a class="hd__logo" href="/portal/" aria-label="Portal SíndicoLab, página inicial"><img src="/_portal/marcas/logo-sindicolab-white.svg" alt="SíndicoLab" width="150" height="25"><span>Portal</span></a>
    <span class="hd__data"><?= e(hoje_extenso()) ?></span>
    <form class="hd__busca" action="/portal/busca" role="search"><label class="sr" for="q">Buscar no portal</label><input id="q" name="q" type="search" placeholder="Buscar notícias" value="<?= e($o['busca'] ?? '') ?>" autocomplete="off"><button type="submit" aria-label="Buscar"><?= ic('busca') ?></button></form>
    <nav class="hd__links" aria-label="SíndicoLab"><a href="/academy">Academy</a><a href="/materiais">Materiais</a><a href="/eventos">Eventos</a></nav>
    <a class="btn btn--amb hd__news" href="<?= SUBSTACK ?>" target="_blank" rel="noopener">Newsletter</a>
    <a class="hd__lupa" href="/portal/busca" aria-label="Buscar"><?= ic('busca') ?></a>
  </div></div>
</header>
<nav class="eds" aria-label="Editorias"><div class="wrap eds__in">
    <a href="/portal/" <?= $nav === 'home' ? 'aria-current="page"' : '' ?>>Início</a>
    <?php foreach (editorias() as $c): ?><a href="<?= url_categoria($c['slug']) ?>" style="--c:<?= e($c['cor']) ?>" <?= $nav === $c['slug'] ? 'aria-current="page"' : '' ?>><?= e($c['nome']) ?></a><?php endforeach ?>
    <a href="/portal/autores" <?= $nav === 'autores' ? 'aria-current="page"' : '' ?>>Autores</a>
  </div></nav>
<div class="topo"><div class="wrap"><?= slot('topo') ?></div></div>
<div class="gaveta" id="gaveta" hidden>
  <div class="gaveta__fundo" data-fechar></div>
  <aside class="gaveta__painel" aria-label="Menu">
    <div class="gaveta__top"><img src="/brand/logo-sindicolab-ink.svg" alt="SíndicoLab" width="130" height="22"><button type="button" class="gaveta__x" aria-label="Fechar menu" data-fechar><?= ic('x') ?></button></div>
    <form action="/portal/busca" role="search" class="gaveta__busca"><input name="q" type="search" placeholder="Buscar notícias" aria-label="Buscar notícias"><button type="submit" aria-label="Buscar"><?= ic('busca') ?></button></form>
    <p class="gaveta__h">Editorias</p>
    <nav class="gaveta__eds"><a href="/portal/">Início</a><a href="/portal/ultimas">Últimas notícias</a><?php foreach (editorias() as $c): ?><a href="<?= url_categoria($c['slug']) ?>" style="--c:<?= e($c['cor']) ?>"><?= e($c['nome']) ?></a><?php endforeach ?><a href="/portal/autores">Autores</a></nav>
    <p class="gaveta__h">SíndicoLab</p>
    <nav class="gaveta__site"><a href="/">Início do site</a><a href="/academy">Academy</a><a href="/materiais">Materiais</a><a href="/eventos">Eventos</a><a href="/quem-somos">Quem somos</a><a href="<?= e(wa('Olá, Rafael! Quero anunciar no Portal SíndicoLab.')) ?>" target="_blank" rel="noopener">Anuncie</a></nav>
    <a class="btn btn--amb gaveta__news" href="<?= SUBSTACK ?>" target="_blank" rel="noopener"><?= ic('mail') ?>Assinar a newsletter</a>
  </aside>
</div>
<main id="conteudo" tabindex="-1">
<?php
}

function rodape(): void {
    $eds = editorias();
    ?>
</main>
<footer class="ft">
  <div class="wrap ft__in">
    <div class="ft__marca"><img src="/_portal/marcas/logo-sindicolab-white.svg" alt="SíndicoLab" width="150" height="25" loading="lazy"><p>Notícias, análises e bastidores do mercado condominial, para quem faz o condomínio funcionar.</p>
      <div class="ft__redes"><a href="<?= INSTAGRAM ?>" target="_blank" rel="noopener" aria-label="Instagram"><?= ic('insta') ?></a><a href="<?= YOUTUBE ?>" target="_blank" rel="noopener" aria-label="YouTube"><?= ic('yt') ?></a><a href="<?= LINKEDIN ?>" target="_blank" rel="noopener" aria-label="LinkedIn"><?= ic('in') ?></a><a href="<?= SUBSTACK ?>" target="_blank" rel="noopener" aria-label="Newsletter no Substack"><?= ic('mail') ?></a></div></div>
    <nav class="ft__col" aria-label="Editorias"><b>Editorias</b><?php foreach ($eds as $c): ?><a href="<?= url_categoria($c['slug']) ?>"><?= e($c['nome']) ?></a><?php endforeach ?></nav>
    <nav class="ft__col" aria-label="Portal"><b>Portal</b><a href="/portal/ultimas">Últimas notícias</a><a href="/portal/autores">Autores</a><a href="/portal/feed.xml">Feed RSS</a><a href="<?= e(wa('Olá, Rafael! Quero anunciar no Portal SíndicoLab.')) ?>" target="_blank" rel="noopener">Anuncie</a><a href="<?= e(wa('Olá, Rafael! Vim pelo Portal SíndicoLab.')) ?>" target="_blank" rel="noopener">Fale com a redação</a></nav>
    <nav class="ft__col" aria-label="SíndicoLab"><b>SíndicoLab</b><a href="/">Início do site</a><a href="/academy">Academy</a><a href="/materiais">Materiais</a><a href="/eventos">Eventos</a><a href="/quem-somos">Quem somos</a></nav>
  </div>
  <div class="wrap ft__base"><span>© <?= date('Y') ?> SíndicoLab. Todos os direitos reservados.</span><span>Feito por <a href="https://studiomarqo.com.br" target="_blank" rel="noopener">Studio Marqo</a></span></div>
</footer>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
</body>
</html>
<?php
}

function sprite(): string {
    return '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'
        . '<symbol id="i-busca" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></symbol>'
        . '<symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></symbol>'
        . '<symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>'
        . '<symbol id="i-seta" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>'
        . '<symbol id="i-volta" viewBox="0 0 24 24"><path d="M19 12H5M11 18l-6-6 6-6"/></symbol>'
        . '<symbol id="i-mail" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></symbol>'
        . '<symbol id="i-link" viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></symbol>'
        . '<symbol id="i-whats" viewBox="0 0 24 24"><path d="M4 20l1.2-4A8 8 0 1 1 8 18.8L4 20Z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2L9 9.5Z" fill="currentColor" stroke="none"/></symbol>'
        . '<symbol id="i-in" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/></symbol>'
        . '<symbol id="i-insta" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5v.01"/></symbol>'
        . '<symbol id="i-yt" viewBox="0 0 24 24"><rect x="2.5" y="5.5" width="19" height="13" rx="3.5"/><path d="m10 9.5 4.5 2.5-4.5 2.5z" fill="currentColor" stroke="none"/></symbol>'
        . '<symbol id="i-som" viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10H4Z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></symbol>'
        . '<symbol id="i-pausa" viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></symbol>'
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

/** JSON-LD da organização (vai em todas as páginas). */
function ld_org(): array {
    return ['@context' => 'https://schema.org', '@type' => 'NewsMediaOrganization', '@id' => SITE . '/#organization', 'name' => 'SíndicoLab', 'url' => SITE . '/',
        'logo' => ['@type' => 'ImageObject', 'url' => SITE . '/brand/logo-sindicolab-ink.svg'], 'sameAs' => [INSTAGRAM, YOUTUBE, LINKEDIN, SUBSTACK]];
}
