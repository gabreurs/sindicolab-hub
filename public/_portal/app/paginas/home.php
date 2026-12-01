<?php
// Página inicial do portal: faixa escura com banner e abertura (carrossel, fila e "Agora"), últimas, editorias,
// temas, cursos da Academy e patrocinadores. Ritmo de portal: muita notícia por tela, uma foto grande e o resto miniatura.
require_once __DIR__ . '/../cursos.php';
$todas = recentes(60);
if (!$todas) {
    cabecalho(['titulo' => NOME . ': notícias do mercado condominial', 'nav' => 'home']);
    echo '<div class="wrap vazio"><h1>As notícias estão a caminho</h1><p>Assine a newsletter para receber o resumo da semana.</p><a class="btn btn--amb" href="' . SUBSTACK . '" target="_blank" rel="noopener">Assinar a newsletter</a></div>';
    rodape();
    return;
}
$usados = [];
$pega = function (int $n, ?callable $f = null) use (&$todas, &$usados): array {
    $r = [];
    foreach ($todas as $a) {
        if (count($r) >= $n) break;
        if (isset($usados[$a['id']]) || ($f && !$f($a))) continue;
        $usados[$a['id']] = 1; $r[] = $a;
    }
    return $r;
};
$palco = array_merge($pega(1, fn($a) => (int)$a['destaque'] === 1), []);
$palco = array_merge($palco, $pega(5 - count($palco)));
$fila = $pega(5);
$agora = array_slice($todas, 0, 6);
$ult_lead = $pega(1);
$ult_linhas = $pega(5);
$ult_topicos = $pega(6);

$eds = array_values(array_filter(editorias(), fn($c) => $c['n'] >= 2));
usort($eds, fn($x, $y) => $y['n'] <=> $x['n'] ?: strcmp($y['ultima'], $x['ultima']));
$blocos = array_map(fn($c) => [$c, da_categoria($c['slug'], 6)], array_slice($eds, 0, 3));
$temas = editorias();
$ultima_de = [];
foreach ($temas as $c) $ultima_de[$c['slug']] = da_categoria($c['slug'], 1)[0] ?? null;

cabecalho([
    'titulo' => NOME . ': notícias do mercado condominial',
    'desc' => 'Notícias, análises e bastidores do mercado condominial para síndicos, administradoras e moradores. Gestão, segurança, legislação e o que muda no seu condomínio.',
    'canon' => '/portal/', 'nav' => 'home', 'corpo' => 'p-home', 'tema' => 'escuro', 'imagem' => $palco[0]['capa'] ?: null,
    'ld' => [ld_org(), ['@context' => 'https://schema.org', '@type' => 'WebSite', '@id' => SITE . '/#website', 'url' => SITE . '/', 'name' => 'SíndicoLab', 'inLanguage' => 'pt-BR',
        'potentialAction' => ['@type' => 'SearchAction', 'target' => SITE . '/portal/busca?q={q}', 'query-input' => 'required name=q']]],
]);
?>
<h1 class="sr">Portal SíndicoLab: notícias do mercado condominial</h1>

<section class="faixa" aria-label="Manchetes"><div class="wrap abre">
  <div class="palco" data-palco>
    <?php foreach ($palco as $i => $a): ?>
    <article class="palco__item<?= $i ? '' : ' on' ?>"<?= $i ? ' aria-hidden="true"' : '' ?> style="--c:<?= cor_cat($a) ?>">
      <a class="palco__img" href="<?= url_materia($a) ?>" tabindex="-1"><?= capa($a, 'g', $i === 0) ?></a>
      <div class="palco__txt">
        <div class="palco__top"><?php if ($a['cat_slug']): ?><a class="pill" href="<?= url_categoria($a['cat_slug']) ?>"<?= $i ? ' tabindex="-1"' : '' ?>><?= e($a['cat_nome']) ?></a><?php endif ?><span><?= e(quando($a['publicado_em'])) ?></span></div>
        <h2 class="palco__t"><a href="<?= url_materia($a) ?>"<?= $i ? ' tabindex="-1"' : '' ?>><?= e($a['titulo']) ?></a></h2>
        <?php if ($a['resumo']): ?><p class="palco__r"><?= e($a['resumo']) ?></p><?php endif ?>
      </div>
    </article>
    <?php endforeach ?>
    <?php if (count($palco) > 1): ?>
    <div class="palco__nav"><button type="button" data-ant aria-label="Manchete anterior"><?= ic('volta') ?></button><span><b data-n>01</b> / <?= sprintf('%02d', count($palco)) ?></span><button type="button" data-prox aria-label="Próxima manchete"><?= ic('seta') ?></button></div>
    <div class="palco__barra" aria-hidden="true"><i></i></div>
    <?php endif ?>
  </div>

  <div class="fila"><?php foreach ($fila as $a) echo linha($a, 'h2'); ?></div>

  <aside class="agora" aria-labelledby="agora-t">
    <h2 class="agora__h" id="agora-t"><span class="pulso" aria-hidden="true"></span>Agora no portal</h2>
    <ol class="agora__l"><?php foreach ($agora as $a): ?>
      <li style="--c:<?= cor_cat($a) ?>"><span class="agora__q"><?= e(quando($a['publicado_em'])) ?><?= $a['cat_nome'] ? ' · ' . e($a['cat_nome']) : '' ?></span><a href="<?= url_materia($a) ?>"><?= e($a['titulo']) ?></a></li>
    <?php endforeach ?></ol>
    <a class="mais mais--claro" href="/portal/ultimas">Todas as notícias<?= ic('seta') ?></a>
  </aside>
</div></section>

<?php if ($ult_lead): ?>
<section class="sec wrap" aria-labelledby="ult-t">
  <div class="sec__h"><h2 id="ult-t">Últimas</h2><a class="btn-sec" href="/portal/ultimas">Todas as notícias<?= ic('seta') ?></a></div>
  <div class="ult">
    <div class="ult__lead"><?= cartao($ult_lead[0], 'h3', true, true) ?></div>
    <div class="ult__linhas"><?php foreach ($ult_linhas as $a) echo linha($a); ?></div>
    <?php if ($ult_topicos): ?><ul class="topicos ult__topicos"><?php foreach ($ult_topicos as $a) echo topico($a); ?></ul><?php endif ?>
    <aside class="ult__lado"><?= slot('home-lateral') ?><?= caixa_news() ?></aside>
  </div>
</section>
<?php endif ?>

<div class="wrap faixa-ad"><?= slot('home-meio') ?></div>

<?php if ($blocos): ?>
<section class="sec wrap" aria-label="Editorias">
  <div class="eds-col">
  <?php foreach ($blocos as [$c, $l]): $lead = array_shift($l); $rows = array_slice($l, 0, 2); $tops = array_slice($l, 2, 3); ?>
    <section class="edc" style="--c:<?= e($c['cor']) ?>">
      <div class="edc__h"><h2><a href="<?= url_categoria($c['slug']) ?>"><?= e($c['nome']) ?></a></h2><a class="mais" href="<?= url_categoria($c['slug']) ?>">Ver tudo<?= ic('seta') ?></a></div>
      <?= cartao($lead) ?>
      <?php if ($rows): ?><div class="edc__rows"><?php foreach ($rows as $a) echo linha($a); ?></div><?php endif ?>
      <?php if ($tops): ?><ul class="topicos"><?php foreach ($tops as $a) echo topico($a); ?></ul><?php endif ?>
    </section>
  <?php endforeach ?>
  </div>
</section>
<?php endif ?>

<section class="temas" aria-labelledby="temas-t"><div class="wrap">
  <div class="temas__h"><h2 id="temas-t">Explore por tema</h2><span><?= count($temas) ?> editorias, <?= total_publicados() ?> matérias</span></div>
  <div class="temas__g"><?php foreach ($temas as $c): $u = $ultima_de[$c['slug']]; ?>
    <a class="tema" href="<?= url_categoria($c['slug']) ?>" style="--c:<?= e($c['cor']) ?>"><span class="tema__n"><b><?= e($c['nome']) ?></b><small><?= (int)$c['n'] ?></small></span><?php if ($u): ?><span class="tema__u"><?= e($u['titulo']) ?></span><?php endif ?></a>
  <?php endforeach ?></div>
</div></section>

<section class="academy" aria-labelledby="ac-t"><div class="wrap academy__in">
  <div class="academy__txt"><span class="olho">SíndicoLab Academy</span><h2 id="ac-t">Cursos para quem faz o condomínio funcionar</h2><p>Síndicos, conselheiros, zeladores e equipes: trilhas práticas, no seu ritmo.</p><a class="btn btn--amb" href="/academy/catalogo">Ver o catálogo<?= ic('seta') ?></a></div>
  <div class="academy__trilho" data-trilho><?php foreach (CURSOS as [$slug, $nome, $img]): ?>
    <a class="curso" href="/academy/curso/<?= e($slug) ?>"><span class="curso__img"><img src="/cursos/play/<?= e($img) ?>" alt="" loading="lazy" width="640" height="360"></span><b><?= e($nome) ?></b></a>
  <?php endforeach ?></div>
</div></section>

<section class="sec wrap duo">
  <section class="anuncie" aria-labelledby="anu-t"><span class="olho">Mídia SíndicoLab</span><h2 id="anu-t">Sua marca na frente de quem decide o condomínio</h2>
    <p>Banner no topo de todas as páginas, nas matérias e na página inicial, com relatório de exibições e cliques.</p>
    <a class="btn btn--claro" href="<?= e(wa('Olá, Rafael! Quero anunciar no Portal SíndicoLab.')) ?>" target="_blank" rel="noopener">Falar com o comercial<?= ic('seta') ?></a></section>
  <section class="news" aria-labelledby="news-t"><span class="olho">Newsletter SíndicoLab</span><h2 id="news-t">O que importa para o condomínio, toda semana no seu e-mail</h2>
    <p>O resumo das notícias e o que vem por aí no mercado condominial.</p>
    <a class="btn btn--amb" href="<?= SUBSTACK ?>" target="_blank" rel="noopener"><?= ic('mail') ?>Assinar grátis</a></section>
</section>

<?php if ($ap = apoiadores()): ?>
<section class="apoio" aria-label="Patrocinadores do portal"><div class="wrap apoio__in">
  <span class="apoio__h">Patrocinadores do portal</span>
  <div class="apoio__l"><?php foreach ($ap as $p): ?><<?= $p['link'] ? 'a href="' . e($p['link']) . '" target="_blank" rel="noopener sponsored"' : 'span' ?> class="apoio__i" data-apoio="<?= (int)$p['id'] ?>" title="<?= e($p['nome']) ?>"><img src="<?= e($p['logo']) ?>" alt="<?= e($p['nome']) ?>" loading="lazy"></<?= $p['link'] ? 'a' : 'span' ?>><?php endforeach ?></div>
</div></section>
<?php endif ?>

<div class="wrap faixa-ad faixa-ad--fim"><?= slot('home-fim') ?></div>
<?php rodape();
