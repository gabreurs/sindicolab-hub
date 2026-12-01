<?php
// Página inicial do portal.
$todas = recentes(40);
if (!$todas) {
    cabecalho(['titulo' => NOME . ': notícias do mercado condominial', 'nav' => 'home']);
    echo '<div class="wrap vazio"><h1>As notícias estão a caminho</h1><p>Assine a newsletter para receber o resumo da semana.</p><a class="btn btn--amb" href="' . SUBSTACK . '" target="_blank" rel="noopener">Assinar a newsletter</a></div>';
    rodape();
    return;
}
$lead = null;
foreach ($todas as $a) if ((int)$a['destaque']) { $lead = $a; break; }
$lead ??= $todas[0];
$resto = array_values(array_filter($todas, fn($a) => $a['id'] !== $lead['id']));
$apoio = array_slice($resto, 0, 2);
$agora = array_slice($todas, 0, 7);
$ultimas = array_slice($resto, 2, 8);
$usados = array_merge([$lead['id']], array_column($apoio, 'id'), array_column($ultimas, 'id'));
$lidas = mais_lidas(5);

// editorias com pelo menos 2 matérias, das mais recentes para as mais antigas
$blocos = [];
$eds = editorias();
usort($eds, fn($x, $y) => strcmp($y['ultima'], $x['ultima']));
foreach ($eds as $c) {
    if ($c['n'] < 2) continue;
    $blocos[] = [$c, da_categoria($c['slug'], 4)];
    if (count($blocos) === 6) break;
}

cabecalho([
    'titulo' => NOME . ': notícias do mercado condominial',
    'desc' => 'Notícias, análises e bastidores do mercado condominial para síndicos, administradoras e moradores. Gestão, segurança, legislação e o que muda no seu condomínio.',
    'canon' => '/portal/', 'nav' => 'home', 'corpo' => 'p-home', 'imagem' => $lead['capa'] ?: null,
    'ld' => [ld_org(), ['@context' => 'https://schema.org', '@type' => 'WebSite', '@id' => SITE . '/#website', 'url' => SITE . '/', 'name' => 'SíndicoLab', 'inLanguage' => 'pt-BR',
        'potentialAction' => ['@type' => 'SearchAction', 'target' => SITE . '/portal/busca?q={q}', 'query-input' => 'required name=q']]],
]);
?>
<h1 class="sr">Portal SíndicoLab: notícias do mercado condominial</h1>

<section class="abre wrap" aria-label="Manchetes">
  <article class="lead">
    <a class="lead__img" href="<?= url_materia($lead) ?>" tabindex="-1" aria-hidden="true"><?= capa($lead, 'g', true) ?></a>
    <div class="lead__txt"><?= kicker($lead) ?><h2 class="lead__t"><a href="<?= url_materia($lead) ?>"><?= e($lead['titulo']) ?></a></h2>
      <?php if ($lead['resumo']): ?><p class="lead__r"><?= e($lead['resumo']) ?></p><?php endif ?><?= meta($lead, true) ?></div>
  </article>
  <div class="abre__apoio"><?php foreach ($apoio as $a) echo cartao($a); ?></div>
  <aside class="abre__lado">
    <section class="agora" aria-labelledby="agora-t">
      <h2 class="agora__h" id="agora-t"><span class="pulso" aria-hidden="true"></span>Agora no portal</h2>
      <ol class="agora__l"><?php foreach ($agora as $a): ?>
        <li style="--c:<?= e($a['cat_cor'] ?: '#2f5bea') ?>"><span class="agora__q"><?= e(quando($a['publicado_em'])) ?><?= $a['cat_nome'] ? ' · ' . e($a['cat_nome']) : '' ?></span><a href="<?= url_materia($a) ?>"><?= e($a['titulo']) ?></a></li>
      <?php endforeach ?></ol>
      <a class="mais" href="/portal/ultimas">Todas as notícias<?= ic('seta') ?></a>
    </section>
    <?= slot('home-lateral') ?>
  </aside>
</section>

<?php if ($ultimas): ?>
<section class="sec wrap" aria-labelledby="ult-t">
  <div class="sec__h"><h2 id="ult-t">Últimas</h2><a class="mais" href="/portal/ultimas">Ver todas<?= ic('seta') ?></a></div>
  <div class="grade4"><?php foreach ($ultimas as $a) echo cartao($a); ?></div>
</section>
<?php endif ?>

<div class="wrap faixa-ad"><?= slot('home-meio') ?></div>

<?php if ($blocos): ?>
<section class="sec sec--suave" aria-labelledby="eds-t"><div class="wrap">
  <div class="sec__h"><h2 id="eds-t">Editorias</h2><span class="sec__sub">Tudo o que movimenta o condomínio, por tema</span></div>
  <div class="eds-grade"><?php foreach ($blocos as [$c, $l]): [$topo] = $l; $outras = array_slice($l, 1); ?>
    <section class="ed" style="--c:<?= e($c['cor']) ?>" aria-label="<?= e($c['nome']) ?>">
      <div class="ed__h"><h3><a href="<?= url_categoria($c['slug']) ?>"><?= e($c['nome']) ?></a></h3><a class="mais" href="<?= url_categoria($c['slug']) ?>">Ver tudo<?= ic('seta') ?></a></div>
      <?= cartao($topo, 'h4') ?>
      <?php if ($outras): ?><ul class="ed__l"><?php foreach ($outras as $a): ?><li><a href="<?= url_materia($a) ?>"><?= e($a['titulo']) ?></a></li><?php endforeach ?></ul><?php endif ?>
    </section>
  <?php endforeach ?></div>
</div></section>
<?php endif ?>

<section class="sec wrap duo">
  <?php if ($lidas): ?>
  <section class="lidas" aria-labelledby="lidas-t"><h2 id="lidas-t">Mais lidas da semana</h2><ol><?php foreach ($lidas as $a): ?><li><?= kicker($a) ?><a href="<?= url_materia($a) ?>"><?= e($a['titulo']) ?></a></li><?php endforeach ?></ol></section>
  <?php endif ?>
  <section class="news" aria-labelledby="news-t"><span class="news__olho">Newsletter SíndicoLab</span><h2 id="news-t">O que importa para o condomínio, toda semana no seu e-mail</h2>
    <p>O resumo das notícias e o que vem por aí no mercado condominial.</p>
    <a class="btn btn--amb" href="<?= SUBSTACK ?>" target="_blank" rel="noopener"><?= ic('mail') ?>Assinar grátis</a></section>
  <section class="anuncie" aria-labelledby="anu-t"><span class="news__olho">Mídia SíndicoLab</span><h2 id="anu-t">Sua marca na frente de quem decide o condomínio</h2>
    <p>Banner no topo de todas as páginas, nas matérias e na página inicial, com relatório de exibições e cliques.</p>
    <a class="btn btn--claro" href="<?= e(wa('Olá, Rafael! Quero anunciar no Portal SíndicoLab.')) ?>" target="_blank" rel="noopener">Falar com o comercial<?= ic('seta') ?></a></section>
</section>

<?php if ($ap = apoiadores()): ?>
<section class="apoio" aria-label="Patrocinadores do portal"><div class="wrap apoio__in">
  <span class="apoio__h">Patrocinadores do portal</span>
  <div class="apoio__l"><?php foreach ($ap as $p): ?><<?= $p['link'] ? 'a href="' . e($p['link']) . '" target="_blank" rel="noopener sponsored"' : 'span' ?> class="apoio__i" data-apoio="<?= (int)$p['id'] ?>" title="<?= e($p['nome']) ?>"><img src="<?= e($p['logo']) ?>" alt="<?= e($p['nome']) ?>" loading="lazy"></<?= $p['link'] ? 'a' : 'span' ?>><?php endforeach ?></div>
</div></section>
<?php endif ?>

<div class="wrap faixa-ad faixa-ad--fim"><?= slot('home-fim') ?></div>
<?php rodape();
