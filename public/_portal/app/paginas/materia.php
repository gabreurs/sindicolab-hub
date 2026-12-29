<?php
// Página da matéria. $a vem do roteador. Topo em duas colunas (título e foto lado a lado, tudo na primeira tela),
// texto com ouvir e tamanho da letra, compartilhar ao lado e coluna com banner e "Agora no portal".
$temas = $a['cat_slug'] ? [$a['cat_slug']] : []; // campanhas por assunto
$sug = sugestao((string)($a['cat_slug'] ?? '')); // uma sugestão do ecossistema, pela editoria
$corpo = sem_links_futuros(limpar_html($a['html'])) ?: '<p>' . e($a['resumo']) . '</p>';
// banner no meio do texto: depois do 3º parágrafo (ou no fim, se o texto for curto)
$partes = preg_split('#(?<=</p>)#', $corpo, -1, PREG_SPLIT_NO_EMPTY);
$np = 0; $com_ad = ''; $pos = false;
foreach ($partes as $p) { $com_ad .= $p; if (str_ends_with(trim($p), '</p>') && ++$np === 3 && !$pos) { $com_ad .= slot('materia-meio', 'ad--texto', $temas); $pos = true; } }
if (!$pos) $com_ad .= slot('materia-meio', 'ad--texto', $temas);

$resp = ($a['origem'] ?? '') === 'portas'; // resposta permanente (Portas de Entrada)
if ($resp) {
    $irmas = array_values(array_filter(respostas(200), fn($x) => $x['id'] !== $a['id']));
    $rel = array_slice(array_merge(array_filter($irmas, fn($x) => $x['cat_slug'] === $a['cat_slug']), array_filter($irmas, fn($x) => $x['cat_slug'] !== $a['cat_slug'])), 0, 6);
    // perguntas rápidas do fim do texto viram FAQPage (o que está na tela é o que vai no schema)
    $faq = [];
    if (preg_match('#<h2>\s*Perguntas rápidas\s*</h2>(.*)$#su', $corpo, $fm)) {
        preg_match_all('#<h3>(.*?)</h3>\s*<p>(.*?)</p>#su', $fm[1], $pares, PREG_SET_ORDER);
        foreach ($pares as $pr) $faq[] = ['@type' => 'Question', 'name' => trim(strip_tags($pr[1])), 'acceptedAnswer' => ['@type' => 'Answer', 'text' => trim(strip_tags($pr[2]))]];
    }
} else {
    $rel = relacionadas($a, 4);
}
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
    'tipo' => $resp ? 'resposta' : 'noticia', 'editoria' => $a['cat_nome'] ?? '', 'autor' => $autor,
    'ld' => array_filter([ld_org(), [
        '@context' => 'https://schema.org', '@type' => $resp ? 'Article' : 'NewsArticle', 'mainEntityOfPage' => $url, 'headline' => mb_substr($a['titulo'], 0, 110),
        'description' => $desc, 'image' => [$img_abs], 'datePublished' => $a['publicado_em'], 'dateModified' => $a['atualizado_em'] ?: $a['publicado_em'],
        'author' => [['@type' => $pessoa ? 'Person' : 'Organization', 'name' => $autor, 'url' => $a['aut_slug'] ? SITE . url_autor($a['aut_slug']) : SITE . '/portal/']],
        'publisher' => ['@id' => SITE . '/#organization'], 'articleSection' => $a['cat_nome'] ?: 'Notícias', 'inLanguage' => 'pt-BR',
    ], [
        '@context' => 'https://schema.org', '@type' => 'BreadcrumbList', 'itemListElement' => array_values(array_filter([
            ['@type' => 'ListItem', 'position' => 1, 'name' => 'Portal', 'item' => SITE . '/portal/'],
            $resp ? ['@type' => 'ListItem', 'position' => 2, 'name' => 'Respostas', 'item' => SITE . '/portal/respostas'] : null,
            !$resp && $a['cat_slug'] ? ['@type' => 'ListItem', 'position' => 2, 'name' => $a['cat_nome'], 'item' => SITE . url_categoria($a['cat_slug'])] : null,
            ['@type' => 'ListItem', 'position' => ($resp || $a['cat_slug']) ? 3 : 2, 'name' => $a['titulo']],
        ])),
    ], $resp && $faq ? ['@context' => 'https://schema.org', '@type' => 'FAQPage', 'mainEntity' => $faq] : null]),
]);
?>
<?php if (!empty($PREVIA)): ?><div class="previa">Prévia do painel. <?= $a['estado'] === 'publicado' && strtotime($a['publicado_em']) <= time() ? 'Esta matéria está no ar.' : 'Esta matéria ainda não está no ar.' ?> <a href="/portal/painel/materias/<?= (int)$a['id'] ?>">Voltar ao editor</a></div><?php endif ?>
<article data-artigo="<?= (int)$a['id'] ?>">
  <header class="mat-h<?= $resp ? ' mat-h--resp' : '' ?>"><div class="wrap mat-h__in<?= $a['capa'] ? '' : ' mat-h__in--sem' ?>">
    <div class="mat-h__txt">
      <nav class="trilha" aria-label="Você está em"><a href="/portal/">Portal</a><?php if ($resp): ?><span aria-hidden="true">/</span><a href="/portal/respostas">Respostas</a><?php endif ?><?php if ($a['cat_slug']): ?><span aria-hidden="true">/</span><a href="<?= url_categoria($a['cat_slug']) ?>"><?= e($a['cat_nome']) ?></a><?php endif ?></nav>
      <h1 class="mat-h__t<?= tam_titulo($a['titulo']) ?>"><?= e($a['titulo']) ?></h1>
      <?php if ($resp && $a['resumo']): ?><div class="curta"><span class="curta__r">Resposta curta</span><p><?= e($a['resumo']) ?></p></div>
      <?php elseif ($a['resumo']): ?><p class="mat-h__r"><?= e($a['resumo']) ?></p><?php endif ?>
      <div class="por">
        <span class="por__av" aria-hidden="true"><?= e($ini ?: 'SL') ?></span>
        <div><b><?= $a['aut_slug'] ? '<a href="' . url_autor($a['aut_slug']) . '">' . e($autor) . '</a>' : e($autor) ?></b>
          <span><?php if ($resp): ?>Atualizada em <time datetime="<?= e($a['atualizado_em'] ?: $a['publicado_em']) ?>"><?= e(data_longa($a['atualizado_em'] ?: $a['publicado_em'])) ?></time><?php else: ?><time datetime="<?= e($a['publicado_em']) ?>"><?= e(data_longa($a['publicado_em'])) ?></time><?php endif ?><i aria-hidden="true"></i><?= ic('relogio') ?><?= $min ?> min de leitura</span></div>
      </div>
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
      <?php if ($resp): ?>
      <p class="aviso-resp">Conteúdo informativo, escrito a partir do texto da lei citado acima. Cada condomínio tem a sua convenção: para um caso concreto, consulte a assessoria jurídica do condomínio.</p>
      <a class="cta-ac" href="/academy/catalogo"><img src="/_portal/marcas/icone-academy.webp" alt="" width="56" height="56" loading="lazy"><span><b>Quer dominar isso de vez?</b><small>Na SíndicoLab Academy, as trilhas para síndicos e conselheiros vão do básico da lei à rotina do prédio.</small></span><?= ic('seta') ?></a>
      <?php endif ?>
      <?php // no celular a sugestão é uma linha no fim do texto; não repete a newsletter do rodapé da matéria nem o convite da Academy das respostas
      if ($sug['id'] !== 'newsletter' && !($resp && $sug['id'] === 'academy')): ?>
      <p class="sug-linha"><?= e($sug['frase'] . (str_ends_with($sug['frase'], '?') ? '' : '.')) ?> <a <?= href($sug['url']) ?>><?= e($sug['rotulo']) ?></a></p>
      <?php endif ?>
      <footer class="mat-pe">
        <?php if ($a['cat_slug']): ?><a class="pill" href="<?= url_categoria($a['cat_slug']) ?>"><?= e($a['cat_nome']) ?></a><?php endif ?>
        <a class="news-linha" href="<?= SUBSTACK ?>" target="_blank" rel="noopener"><?= ic('mail') ?><span><b>Gostou?</b> Receba as próximas na newsletter do SíndicoLab.</span></a>
      </footer>
    </div>
    <aside class="mat-lado">
      <?= slot('materia-lateral', '', $temas) ?>
      <?php if ($recentes): ?><section class="lado-lista" aria-labelledby="rec-t"><h2 id="rec-t"><span class="pulso" aria-hidden="true"></span>Agora no portal</h2><?php foreach (array_slice($recentes, 0, 5) as $x) echo linha($x, 'h3', true); ?></section><?php endif ?>
    </aside>
  </div>
</article>
<?php if ($rel): ?>
<?php if ($resp): ?>
<section class="sec wrap" aria-labelledby="rel-t"><div class="sec__h"><h2 id="rel-t">Outras respostas para o síndico</h2><a class="mais" href="/portal/respostas">Todas as respostas<?= ic('seta') ?></a></div><div class="resps"><?php foreach ($rel as $x) echo resposta_card($x); ?></div></section>
<?php else: ?>
<section class="sec wrap" aria-labelledby="rel-t"><div class="sec__h"><h2 id="rel-t">Leia também</h2><?php if ($a['cat_slug']): ?><a class="btn-sec" href="<?= url_categoria($a['cat_slug']) ?>">Mais de <?= e($a['cat_nome']) ?><?= ic('seta') ?></a><?php endif ?></div><div class="grade4"><?php foreach ($rel as $x) echo cartao($x); ?></div></section>
<?php endif ?>
<?php endif ?>
<?php rodape($sug);
