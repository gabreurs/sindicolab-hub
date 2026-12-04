<?php
// Página inicial do portal. Ritmo de portal (dicas do Bruno): banner de topo, manchete inteira na primeira tela, muita notícia
// por tela com uma foto grande e o resto em miniatura, e um formato só dentro de cada lista.
// Ordem: abertura (carrossel + fila + mais lidas), últimas, banner, editorias, temas, Academy, patrocinadores, banner final.
require_once __DIR__ . '/../cursos.php';
$todas = recentes(60);
if (!$todas) {
    cabecalho(['titulo' => NOME . ': notícias do mercado condominial', 'nav' => 'home']);
    echo '<div class="wrap vazio"><h1>As notícias estão a caminho</h1><p>Assine a newsletter para receber o resumo da semana.</p><a class="btn btn--azul" href="' . SUBSTACK . '" target="_blank" rel="noopener">Assinar a newsletter</a></div>';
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
$palco = $pega(1, fn($a) => (int)$a['destaque'] === 1);
$palco = array_merge($palco, $pega(5 - count($palco)));
$fila = $pega(4);
// coluna da direita: as mais lidas de verdade; sem leitura suficiente ainda, as seguintes da fila
$lidas = mais_lidas(5);
$titulo_lidas = $lidas ? 'Mais lidas' : 'Em destaque';
if (!$lidas) $lidas = $pega(5);
$ult_lead = $pega(1);
$ult_linhas = $pega(5);
$ult_topicos = $pega(6);

$eds = array_values(array_filter(editorias(), fn($c) => $c['n'] >= 2));
usort($eds, fn($x, $y) => $y['n'] <=> $x['n'] ?: strcmp($y['ultima'], $x['ultima']));
// três editorias, cada uma só com matéria que ainda não apareceu na página (a manchete não se repete na coluna)
// (com pouca matéria no portal, cai para "só não repetir a manchete em destaque")
$monta = function (array $fora, int $min) use ($eds): array {
    $b = [];
    foreach ($eds as $c) {
        if (count($b) === 3) break;
        $l = array_values(array_filter(da_categoria($c['slug'], 12), fn($a) => !isset($fora[$a['id']])));
        if (count($l) < $min) continue;
        $l = array_slice($l, 0, 6);
        foreach ($l as $a) $fora[$a['id']] = 1;
        $b[] = [$c, $l];
    }
    return $b;
};
$blocos = $monta($usados, 3);
if (count($blocos) < 3) $blocos = $monta([$palco[0]['id'] => 1], 2);
// temas: as editorias com mais matéria, em número que fecha a grade (4 por linha)
$temas = editorias();
usort($temas, fn($x, $y) => $y['n'] <=> $x['n'] ?: strcmp($y['ultima'], $x['ultima']));
$nt = count($temas) >= 8 ? min(16, count($temas) - count($temas) % 4) : count($temas);
$temas = array_slice($temas, 0, $nt);
$ultima_de = [];
foreach ($temas as $c) $ultima_de[$c['slug']] = da_categoria($c['slug'], 1)[0] ?? null;

cabecalho([
    'titulo' => NOME . ': notícias do mercado condominial',
    'desc' => 'Notícias, análises e bastidores do mercado condominial para síndicos, administradoras e moradores. Gestão, segurança, legislação e o que muda no seu condomínio.',
    'canon' => '/portal/', 'nav' => 'home', 'corpo' => 'p-home', 'imagem' => $palco[0]['capa'] ?: null,
    'ld' => [ld_org(), ['@context' => 'https://schema.org', '@type' => 'WebSite', '@id' => SITE . '/#website', 'url' => SITE . '/', 'name' => 'SíndicoLab', 'inLanguage' => 'pt-BR',
        'potentialAction' => ['@type' => 'SearchAction', 'target' => SITE . '/portal/busca?q={q}', 'query-input' => 'required name=q']]],
]);
?>
<h1 class="sr">Portal SíndicoLab: notícias do mercado condominial</h1>

<section class="abre-sec" aria-label="Manchetes"><div class="wrap abre">
  <div class="palco" data-palco>
    <?php foreach ($palco as $i => $a): ?>
    <article class="palco__item<?= $i ? '' : ' on' ?>"<?= $i ? ' aria-hidden="true"' : '' ?>>
      <a class="palco__img" href="<?= url_materia($a) ?>" tabindex="-1"><?= capa($a, 'g', $i === 0) ?></a>
      <div class="palco__txt">
        <div class="palco__top"><?= kicker($a) ?><span><?= e(quando($a['publicado_em'])) ?></span></div>
        <h2 class="palco__t<?= tam_titulo($a['titulo']) ?>"><a href="<?= url_materia($a) ?>"<?= $i ? ' tabindex="-1"' : '' ?>><?= e($a['titulo']) ?></a></h2>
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

  <aside class="lidas" aria-labelledby="lidas-t">
    <h2 class="lidas__h" id="lidas-t"><?= $titulo_lidas === 'Mais lidas' ? '<span class="pulso" aria-hidden="true"></span>' : '' ?><?= $titulo_lidas ?></h2>
    <ol class="lidas__l"><?php foreach ($lidas as $i => $a): ?>
      <li><a href="<?= url_materia($a) ?>"><span class="lidas__n"><?= $i + 1 ?></span><span class="lidas__txt"><?php if ($a['cat_nome']): ?><small><?= e($a['cat_nome']) ?></small><?php endif ?><b><?= e($a['titulo']) ?></b></span></a></li>
    <?php endforeach ?></ol>
  </aside>
</div></section>

<?php if ($ult_lead): ?>
<section class="sec sec--cinza" aria-labelledby="ult-t"><div class="wrap">
  <div class="sec__h"><h2 id="ult-t">Últimas</h2><p>O que aconteceu no mercado condominial nos últimos dias.</p><a class="mais" href="/portal/ultimas">Todas as notícias<?= ic('seta') ?></a></div>
  <div class="ult">
    <div class="ult__lead"><?= cartao($ult_lead[0], 'h3', true, true) ?></div>
    <div class="ult__linhas"><?php foreach ($ult_linhas as $a) echo linha($a); ?></div>
    <?php if ($ult_topicos): ?><ul class="topicos ult__topicos"><?php foreach ($ult_topicos as $a) echo topico($a); ?></ul><?php endif ?>
    <aside class="ult__lado"><?= slot('home-lateral') ?><?= caixa_news() ?></aside>
  </div>
</div></section>
<?php endif ?>

<div class="wrap faixa-ad"><?= slot('home-meio') ?></div>

<?php if ($blocos): ?>
<section class="sec wrap" aria-label="Editorias">
  <div class="eds-col">
  <?php foreach ($blocos as [$c, $l]): $lead = array_shift($l); $rows = array_slice($l, 0, 2); $tops = array_slice($l, 2, 3); ?>
    <section class="edc">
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
  <div class="sec__h sec__h--claro"><h2 id="temas-t">Explore por tema</h2><p><?= count(editorias()) ?> editorias e <?= total_publicados() ?> matérias sobre o dia a dia do condomínio.</p></div>
  <div class="temas__g"><?php foreach ($temas as $c): $u = $ultima_de[$c['slug']]; ?>
    <a class="tema" href="<?= url_categoria($c['slug']) ?>"><span class="tema__n"><b><?= e($c['nome']) ?></b><small><?= (int)$c['n'] ?> <?= (int)$c['n'] === 1 ? 'matéria' : 'matérias' ?></small></span><?php if ($u): ?><span class="tema__u"><?= e($u['titulo']) ?></span><?php endif ?><?= ic('seta') ?></a>
  <?php endforeach ?></div>
</div></section>

<section class="academy" aria-labelledby="ac-t"><div class="wrap academy__in">
  <div class="academy__txt"><span class="olho">SíndicoLab Academy</span><h2 id="ac-t">Cursos para quem faz o condomínio funcionar</h2><p>Síndicos, conselheiros, zeladores e equipes: trilhas práticas, no seu ritmo.</p><a class="btn btn--azul" href="/academy/catalogo">Ver o catálogo<?= ic('seta') ?></a></div>
  <div class="academy__g"><?php foreach (array_slice(CURSOS, 0, 4) as [$slug, $nome, $img]): ?>
    <a class="curso" href="/academy/curso/<?= e($slug) ?>"><span class="curso__img"><img src="/cursos/play/<?= e($img) ?>" alt="" loading="lazy" width="640" height="360"></span><b><?= e($nome) ?></b></a>
  <?php endforeach ?></div>
</div></section>

<?php $ap = apoiadores(); ?>
<section class="apoio" aria-label="Patrocinadores do portal"><div class="wrap apoio__in">
  <?php if ($ap): ?><span class="apoio__h">Patrocinadores do portal</span>
  <div class="apoio__l"><?php foreach ($ap as $p): ?><<?= $p['link'] ? 'a href="' . e($p['link']) . '" target="_blank" rel="noopener sponsored"' : 'span' ?> class="apoio__i" data-apoio="<?= (int)$p['id'] ?>" title="<?= e($p['nome']) ?>"><img src="<?= e($p['logo']) ?>" alt="<?= e($p['nome']) ?>" loading="lazy"></<?= $p['link'] ? 'a' : 'span' ?>><?php endforeach ?></div><?php endif ?>
  <a class="btn-sec apoio__cta" href="<?= e(wa('Olá, Rafael! Quero anunciar no Portal SíndicoLab.')) ?>" target="_blank" rel="noopener">Anuncie no portal<?= ic('seta') ?></a>
</div></section>

<div class="wrap faixa-ad faixa-ad--fim"><?= slot('home-fim') ?></div>
<?php rodape();
