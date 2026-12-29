<?php
// Hub das respostas permanentes (método Portas de Entrada): todas as perguntas, agrupadas por editoria.
$todas = respostas(500);
if (!$todas) nao_encontrado();
$grupos = [];
foreach ($todas as $a) $grupos[$a['cat_slug'] ?? 'outras'][] = $a;
$total = count($todas);
cabecalho([
    'titulo' => 'Respostas do síndico: dúvidas de condomínio respondidas | Portal SíndicoLab',
    'desc' => 'Respostas diretas para as dúvidas mais pesquisadas sobre condomínio: assembleia, quórum, taxa em atraso, síndico, obras, barulho, animais e LGPD, com o artigo de lei de cada uma.',
    'canon' => '/portal/respostas', 'nav' => 'respostas', 'corpo' => 'p-lista', 'tipo' => 'respostas',
    'ld' => [ld_org(), [
        '@context' => 'https://schema.org', '@type' => 'CollectionPage', 'name' => 'Respostas do síndico', 'url' => SITE . '/portal/respostas', 'inLanguage' => 'pt-BR',
        'mainEntity' => ['@type' => 'ItemList', 'numberOfItems' => $total, 'itemListElement' => array_map(fn($a, $i) => ['@type' => 'ListItem', 'position' => $i + 1, 'url' => SITE . url_materia($a), 'name' => $a['titulo']], $todas, array_keys($todas))],
    ]],
]);
?>
<header class="lh lh--resp"><div class="wrap">
  <div class="lh__in"><h1>Respostas do síndico</h1><span class="lh__sub"><?= $total ?> respostas</span></div>
  <p class="lh__bio">A dúvida que chega na portaria, no grupo do prédio ou na assembleia, respondida logo na primeira frase e com o artigo de lei por trás. Comece pelo tema:</p>
  <nav class="pilulas" aria-label="Temas"><div class="pilulas__in"><?php foreach ($grupos as $slug => $l): ?><a href="#t-<?= e($slug) ?>" style="--c:<?= cor_cat($l[0]) ?>"><?= e($l[0]['cat_nome'] ?? 'Outras') ?></a><?php endforeach ?></div></nav>
</div></header>

<div class="wrap resp-hub">
  <?php foreach ($grupos as $slug => $l): ?>
  <section class="resp-hub__g" id="t-<?= e($slug) ?>" aria-labelledby="h-<?= e($slug) ?>">
    <div class="sec__h"><h2 id="h-<?= e($slug) ?>"><?= e($l[0]['cat_nome'] ?? 'Outras') ?></h2><?php if ($slug !== 'outras'): ?><a class="mais" href="<?= url_categoria($slug) ?>">Notícias de <?= e(mb_strtolower($l[0]['cat_nome'])) ?><?= ic('seta') ?></a><?php endif ?></div>
    <div class="resps"><?php foreach ($l as $a) echo resposta_card($a, 'h3'); ?></div>
  </section>
  <?php endforeach ?>
  <?= caixa_news() ?>
</div>
<?php rodape();
