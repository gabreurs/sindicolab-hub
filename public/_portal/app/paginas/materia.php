<?php
// Página da matéria. $a vem do roteador.
$corpo = limpar_html($a['html']) ?: '<p>' . e($a['resumo']) . '</p>';
// banner no meio do texto: depois do 3º parágrafo (ou no fim, se o texto for curto)
$partes = preg_split('#(?<=</p>)#', $corpo, -1, PREG_SPLIT_NO_EMPTY);
$np = 0; $com_ad = ''; $pos = false;
foreach ($partes as $p) { $com_ad .= $p; if (str_ends_with(trim($p), '</p>') && ++$np === 3 && !$pos) { $com_ad .= slot('materia-meio', 'ad--texto'); $pos = true; } }
if (!$pos) $com_ad .= slot('materia-meio', 'ad--texto');

$rel = relacionadas($a, 4);
$recentes = array_values(array_filter(recentes(6), fn($x) => $x['id'] !== $a['id']));
$url = SITE . url_materia($a);
$titulo_seo = ($a['seo_titulo'] ?: $a['titulo']);
$desc = $a['seo_desc'] ?: mb_substr(trim($a['resumo'] ?: strip_tags($corpo)), 0, 158);
$img = $a['imagem_social'] ?: $a['capa'];
$img_abs = $img ? (str_starts_with($img, 'http') ? $img : SITE . $img) : SITE . '/portal/portal-cover-1.jpg';
$autor = $a['aut_nome'] ?: 'Redação SíndicoLab';

cabecalho([
    'titulo' => $titulo_seo . ' | Portal SíndicoLab', 'og_titulo' => $titulo_seo, 'desc' => $desc, 'canon' => url_materia($a), 'imagem' => $img_abs,
    'nav' => $a['cat_slug'] ?? '', 'corpo' => 'p-materia', 'artigo' => $a,
    'ld' => [ld_org(), [
        '@context' => 'https://schema.org', '@type' => 'NewsArticle', 'mainEntityOfPage' => $url, 'headline' => mb_substr($a['titulo'], 0, 110),
        'description' => $desc, 'image' => [$img_abs], 'datePublished' => $a['publicado_em'], 'dateModified' => $a['atualizado_em'] ?: $a['publicado_em'],
        'author' => [['@type' => $a['aut_slug'] && !str_contains(mb_strtolower($autor), 'redação') && !str_contains(mb_strtolower($autor), 'equipe') ? 'Person' : 'Organization', 'name' => $autor, 'url' => $a['aut_slug'] ? SITE . url_autor($a['aut_slug']) : SITE . '/portal']],
        'publisher' => ['@id' => SITE . '/#organization'], 'articleSection' => $a['cat_nome'] ?: 'Notícias', 'inLanguage' => 'pt-BR',
    ], [
        '@context' => 'https://schema.org', '@type' => 'BreadcrumbList', 'itemListElement' => array_values(array_filter([
            ['@type' => 'ListItem', 'position' => 1, 'name' => 'Portal', 'item' => SITE . '/portal/'],
            $a['cat_slug'] ? ['@type' => 'ListItem', 'position' => 2, 'name' => $a['cat_nome'], 'item' => SITE . url_categoria($a['cat_slug'])] : null,
            ['@type' => 'ListItem', 'position' => $a['cat_slug'] ? 3 : 2, 'name' => $a['titulo']],
        ])),
    ]],
]);
?>
<article class="mat wrap" data-artigo="<?= (int)$a['id'] ?>" style="--c:<?= e($a['cat_cor'] ?: '#2f5bea') ?>">
  <header class="mat__h">
    <nav class="trilha" aria-label="Você está em"><a href="/portal/">Portal</a><?php if ($a['cat_slug']): ?><span aria-hidden="true">/</span><a href="<?= url_categoria($a['cat_slug']) ?>"><?= e($a['cat_nome']) ?></a><?php endif ?></nav>
    <h1 class="mat__t"><?= e($a['titulo']) ?></h1>
    <?php if ($a['resumo']): ?><p class="mat__r"><?= e($a['resumo']) ?></p><?php endif ?>
    <div class="mat__by">
      <div class="mat__quem"><span>Por <?= $a['aut_slug'] ? '<a href="' . url_autor($a['aut_slug']) . '">' . e($autor) . '</a>' : e($autor) ?></span>
        <span class="mat__data"><time datetime="<?= e($a['publicado_em']) ?>"><?= e(data_longa($a['publicado_em'])) ?></time> · <?= minutos_leitura($corpo) ?> min de leitura</span></div>
      <div class="mat__acoes">
        <button type="button" class="acao" data-ouvir aria-pressed="false"><?= ic('som') ?><span>Ouvir</span></button>
        <div class="fonte" role="group" aria-label="Tamanho do texto"><button type="button" data-fonte="-1" aria-label="Diminuir texto">A−</button><button type="button" data-fonte="1" aria-label="Aumentar texto">A+</button></div>
        <a class="acao acao--ic" href="https://wa.me/?text=<?= rawurlencode($a['titulo'] . ' ' . $url) ?>" target="_blank" rel="noopener" aria-label="Compartilhar no WhatsApp"><?= ic('whats') ?></a>
        <a class="acao acao--ic" href="https://www.linkedin.com/sharing/share-offsite/?url=<?= rawurlencode($url) ?>" target="_blank" rel="noopener" aria-label="Compartilhar no LinkedIn"><?= ic('in') ?></a>
        <button type="button" class="acao acao--ic" data-copiar="<?= e($url) ?>" aria-label="Copiar link"><?= ic('link') ?></button>
      </div>
    </div>
  </header>
  <?php if ($a['capa']): ?><figure class="mat__capa"><?= capa($a, 'g', true) ?><?php if ($a['capa_alt']): ?><figcaption><?= e($a['capa_alt']) ?></figcaption><?php endif ?></figure><?php endif ?>
  <div class="mat__corpo">
    <div class="texto" id="texto"><?= $com_ad ?></div>
    <aside class="mat__lado">
      <?= slot('materia-lateral') ?>
      <?php if ($recentes): ?><section class="lado-lista" aria-labelledby="rec-t"><h2 id="rec-t">Agora no portal</h2><?php foreach (array_slice($recentes, 0, 4) as $x) echo linha($x); ?></section><?php endif ?>
    </aside>
  </div>
  <footer class="mat__pe">
    <?php if ($a['cat_slug']): ?><a class="tag" href="<?= url_categoria($a['cat_slug']) ?>">Mais de <?= e($a['cat_nome']) ?><?= ic('seta') ?></a><?php endif ?>
    <a class="news-linha" href="<?= SUBSTACK ?>" target="_blank" rel="noopener"><?= ic('mail') ?><span><b>Gostou?</b> Receba as próximas na newsletter do SíndicoLab.</span></a>
  </footer>
</article>
<?php if ($rel): ?>
<section class="sec wrap" aria-labelledby="rel-t"><div class="sec__h"><h2 id="rel-t">Leia também</h2></div><div class="grade4"><?php foreach ($rel as $x) echo cartao($x); ?></div></section>
<?php endif ?>
<?php rodape();
