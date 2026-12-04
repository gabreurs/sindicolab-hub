<?php
// Página da matéria. $a vem do roteador. Topo em duas colunas (título e foto lado a lado, tudo na primeira tela),
// texto com ouvir e tamanho da letra, compartilhar ao lado e coluna com banner e "Agora no portal".
$temas = $a['cat_slug'] ? [$a['cat_slug']] : []; // campanhas por assunto
$corpo = limpar_html($a['html']) ?: '<p>' . e($a['resumo']) . '</p>';
// banner no meio do texto: depois do 3º parágrafo (ou no fim, se o texto for curto)
$partes = preg_split('#(?<=</p>)#', $corpo, -1, PREG_SPLIT_NO_EMPTY);
$np = 0; $com_ad = ''; $pos = false;
foreach ($partes as $p) { $com_ad .= $p; if (str_ends_with(trim($p), '</p>') && ++$np === 3 && !$pos) { $com_ad .= slot('materia-meio', 'ad--texto', $temas); $pos = true; } }
if (!$pos) $com_ad .= slot('materia-meio', 'ad--texto', $temas);

$rel = relacionadas($a, 4);
$recentes = array_values(array_filter(recentes(7), fn($x) => $x['id'] !== $a['id']));
$url = SITE . url_materia($a);
$titulo_seo = ($a['seo_titulo'] ?: $a['titulo']);
$desc = $a['seo_desc'] ?: mb_substr(trim($a['resumo'] ?: strip_tags($corpo)), 0, 158);
$img = $a['imagem_social'] ?: $a['capa'];
$img_abs = $img ? (str_starts_with($img, 'http') ? $img : SITE . $img) : SITE . '/portal/portal-cover-1.jpg';
$autor = $a['aut_nome'] ?: 'Redação SíndicoLab';
$ini = mb_strtoupper(implode('', array_map(fn($p) => mb_substr($p, 0, 1), array_slice(preg_split('/\s+/', preg_replace('/[^\p{L}\s]/u', '', $autor)), 0, 2))));
$min = minutos_leitura($corpo);
$pessoa = $a['aut_slug'] && !str_contains(mb_strtolower($autor), 'redação') && !str_contains(mb_strtolower($autor), 'equipe');

cabecalho([
    'titulo' => $titulo_seo . ' | Portal SíndicoLab', 'og_titulo' => $titulo_seo, 'desc' => $desc, 'canon' => url_materia($a), 'imagem' => $img_abs,
    'nav' => $a['cat_slug'] ?? '', 'corpo' => 'p-materia', 'artigo' => $a, 'temas' => $temas, 'noindex' => !empty($PREVIA),
    'ld' => [ld_org(), [
        '@context' => 'https://schema.org', '@type' => 'NewsArticle', 'mainEntityOfPage' => $url, 'headline' => mb_substr($a['titulo'], 0, 110),
        'description' => $desc, 'image' => [$img_abs], 'datePublished' => $a['publicado_em'], 'dateModified' => $a['atualizado_em'] ?: $a['publicado_em'],
        'author' => [['@type' => $pessoa ? 'Person' : 'Organization', 'name' => $autor, 'url' => $a['aut_slug'] ? SITE . url_autor($a['aut_slug']) : SITE . '/portal/']],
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
<?php if (!empty($PREVIA)): ?><div class="previa">Prévia do painel. <?= $a['estado'] === 'publicado' && strtotime($a['publicado_em']) <= time() ? 'Esta matéria está no ar.' : 'Esta matéria ainda não está no ar.' ?> <a href="/portal/painel/materias/<?= (int)$a['id'] ?>">Voltar ao editor</a></div><?php endif ?>
<article data-artigo="<?= (int)$a['id'] ?>">
  <header class="mat-h"><div class="wrap mat-h__in<?= $a['capa'] ? '' : ' mat-h__in--sem' ?>">
    <div class="mat-h__txt">
      <nav class="trilha" aria-label="Você está em"><a href="/portal/">Portal</a><?php if ($a['cat_slug']): ?><span aria-hidden="true">/</span><a href="<?= url_categoria($a['cat_slug']) ?>"><?= e($a['cat_nome']) ?></a><?php endif ?></nav>
      <h1 class="mat-h__t<?= tam_titulo($a['titulo']) ?>"><?= e($a['titulo']) ?></h1>
      <?php if ($a['resumo']): ?><p class="mat-h__r"><?= e($a['resumo']) ?></p><?php endif ?>
      <dl class="ficha">
        <div><dt>Por</dt><dd><?= $a['aut_slug'] ? '<a href="' . url_autor($a['aut_slug']) . '">' . e($autor) . '</a>' : e($autor) ?></dd></div>
        <div><dt>Publicado</dt><dd><time datetime="<?= e($a['publicado_em']) ?>"><?= e(data_curta($a['publicado_em'])) ?></time></dd></div>
        <div><dt>Leitura</dt><dd><?= $min ?> min</dd></div>
        <?php if ($a['cat_slug']): ?><div><dt>Editoria</dt><dd><a href="<?= url_categoria($a['cat_slug']) ?>"><?= e($a['cat_nome']) ?></a></dd></div><?php endif ?>
      </dl>
    </div>
    <?php if ($a['capa']): ?><figure class="mat-capa"><?= capa($a, 'g', true) ?><?php if ($a['capa_alt'] && $a['capa_alt'] !== $a['titulo']): ?><figcaption><?= e($a['capa_alt']) ?></figcaption><?php endif ?></figure><?php endif ?>
  </div></header>
  <div class="wrap mat-corpo">
    <aside class="comp" aria-label="Compartilhar">
      <span class="comp__h">Compartilhar</span>
      <a href="https://wa.me/?text=<?= rawurlencode($a['titulo'] . ' ' . $url) ?>" target="_blank" rel="noopener" aria-label="Compartilhar no WhatsApp"><?= ic('whats') ?></a>
      <a href="https://www.linkedin.com/sharing/share-offsite/?url=<?= rawurlencode($url) ?>" target="_blank" rel="noopener" aria-label="Compartilhar no LinkedIn"><?= ic('in') ?></a>
      <button type="button" data-copiar="<?= e($url) ?>" aria-label="Copiar link"><?= ic('link') ?></button>
    </aside>
    <div class="mat-texto">
      <div class="ouvir">
        <button type="button" class="ouvir__play" data-ouvir aria-pressed="false" aria-label="Ouvir a matéria"><?= ic('play') ?></button>
        <div class="ouvir__txt"><b data-ouvir-rotulo>Ouvir a matéria</b><span>cerca de <?= $min ?> min</span></div>
        <div class="fonte" role="group" aria-label="Tamanho do texto"><button type="button" data-fonte="-1" aria-label="Diminuir o texto">A<sup>−</sup></button><button type="button" data-fonte="1" aria-label="Aumentar o texto">A<sup>+</sup></button></div>
      </div>
      <div class="texto" id="texto"><?= $com_ad ?></div>
      <footer class="mat-pe">
        <?php if ($a['cat_slug']): ?><a class="pill" href="<?= url_categoria($a['cat_slug']) ?>"><?= e($a['cat_nome']) ?></a><?php endif ?>
        <a class="news-linha" href="<?= SUBSTACK ?>" target="_blank" rel="noopener"><?= ic('mail') ?><span><b>Gostou?</b> Receba as próximas na newsletter do SíndicoLab.</span></a>
      </footer>
    </div>
    <aside class="mat-lado">
      <?= slot('materia-lateral', '', $temas) ?>
      <?php if ($recentes): ?><section class="lado-lista" aria-labelledby="rec-t"><h2 id="rec-t">Últimas do portal</h2><?php foreach (array_slice($recentes, 0, 5) as $x) echo linha($x, 'h3', true); ?></section><?php endif ?>
    </aside>
  </div>
</article>
<?php if ($rel): ?>
<section class="sec wrap" aria-labelledby="rel-t"><div class="sec__h"><h2 id="rel-t">Leia também</h2><?php if ($a['cat_slug']): ?><a class="btn-sec" href="<?= url_categoria($a['cat_slug']) ?>">Mais de <?= e($a['cat_nome']) ?><?= ic('seta') ?></a><?php endif ?></div><div class="grade4"><?php foreach ($rel as $x) echo cartao($x); ?></div></section>
<?php endif ?>
<?php rodape();
