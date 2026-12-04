<?php
// Página inicial do portal. Identidade "Lab" (cantos retos, grade de linhas finas, rótulos em mono, seções numeradas,
// o quadrado azul do logo como marcador). Toques do Bruno: banner de topo logo abaixo do menu; manchete inteira na primeira
// tela até em notebook de 14" (alturas pela tela, em svh); uma foto grande por bloco e o resto miniatura ou só título;
// no computador, imagem e texto menores e mais chamadas por tela.
// Ordem: 01 manchete (rodízio de 7 s com abas numeradas) + destaques, 02 últimas (linha do tempo), mais lidas em faixa,
// banner, 03 editorias, 04 índice de editorias, Academy, patrocinadores, banner final.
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
$destaques = $pega(4);
$ultimas = $pega(8);
$lidas = mais_lidas(5);
$titulo_lidas = $lidas ? 'Mais lidas' : 'Para ler agora';
if (!$lidas) $lidas = $pega(5);

$eds = array_values(array_filter(editorias(), fn($c) => $c['n'] >= 2));
usort($eds, fn($x, $y) => $y['n'] <=> $x['n'] ?: strcmp($y['ultima'], $x['ultima']));
// três editorias só com matéria que ainda não apareceu; com pouca matéria no portal, só não repete a manchete
$monta = function (array $fora, int $min) use ($eds): array {
    $b = [];
    foreach ($eds as $c) {
        if (count($b) === 3) break;
        $l = array_values(array_filter(da_categoria($c['slug'], 12), fn($a) => !isset($fora[$a['id']])));
        if (count($l) < $min) continue;
        $l = array_slice($l, 0, 5);
        foreach ($l as $a) $fora[$a['id']] = 1;
        $b[] = [$c, $l];
    }
    return $b;
};
$blocos = $monta($usados, 3);
if (count($blocos) < 3) $blocos = $monta([$palco[0]['id'] => 1], 2);
$indice = editorias();
usort($indice, fn($x, $y) => $y['n'] <=> $x['n'] ?: strcmp($y['ultima'], $x['ultima']));
$ultima_de = [];
foreach ($indice as $c) $ultima_de[$c['slug']] = da_categoria($c['slug'], 1)[0] ?? null;
$n = 0; $sec = function () use (&$n) { return sprintf('%02d', ++$n); }; // numeração das seções

cabecalho([
    'titulo' => NOME . ': notícias do mercado condominial',
    'desc' => 'Notícias, análises e bastidores do mercado condominial para síndicos, administradoras e moradores. Gestão, segurança, legislação e o que muda no seu condomínio.',
    'canon' => '/portal/', 'nav' => 'home', 'corpo' => 'p-home', 'imagem' => $palco[0]['capa'] ?: null,
    'ld' => [ld_org(), ['@context' => 'https://schema.org', '@type' => 'WebSite', '@id' => SITE . '/#website', 'url' => SITE . '/', 'name' => 'SíndicoLab', 'inLanguage' => 'pt-BR',
        'potentialAction' => ['@type' => 'SearchAction', 'target' => SITE . '/portal/busca?q={q}', 'query-input' => 'required name=q']]],
]);
?>
<h1 class="sr">Portal SíndicoLab: notícias do mercado condominial</h1>

<section class="abre" aria-label="Manchetes"><div class="wrap">
  <div class="palco" data-palco>
    <div class="palco__fotos">
      <?php foreach ($palco as $i => $a): ?><a class="palco__img<?= $i ? '' : ' on' ?>" href="<?= url_materia($a) ?>" tabindex="-1" aria-hidden="true" data-foto="<?= $i ?>"><?= capa($a, 'g', $i === 0) ?></a><?php endforeach ?>
    </div>
    <div class="palco__txts">
      <?php foreach ($palco as $i => $a): ?>
      <article class="palco__item<?= $i ? '' : ' on' ?>"<?= $i ? ' aria-hidden="true"' : '' ?>>
        <p class="rot"><span class="rot__n">Manchete</span><?php if ($a['cat_slug']): ?><a href="<?= url_categoria($a['cat_slug']) ?>"<?= $i ? ' tabindex="-1"' : '' ?>><?= e($a['cat_nome']) ?></a><?php endif ?><span><?= e(quando($a['publicado_em'])) ?></span></p>
        <h2 class="palco__t<?= tam_titulo($a['titulo']) ?>"><a href="<?= url_materia($a) ?>"<?= $i ? ' tabindex="-1"' : '' ?>><?= e($a['titulo']) ?></a></h2>
        <?php if ($a['resumo']): ?><p class="palco__r"><?= e($a['resumo']) ?></p><?php endif ?>
        <a class="seta" href="<?= url_materia($a) ?>"<?= $i ? ' tabindex="-1"' : '' ?>>Ler a matéria<?= ic('seta') ?></a>
      </article>
      <?php endforeach ?>
      <?php if (count($palco) > 1): ?>
      <div class="abas" role="tablist" aria-label="Manchetes">
        <?php foreach ($palco as $i => $a): ?><button type="button" role="tab" data-ir="<?= $i ?>" aria-selected="<?= $i ? 'false' : 'true' ?>" aria-label="Manchete <?= $i + 1 ?>: <?= e($a['titulo']) ?>"><b><?= sprintf('%02d', $i + 1) ?></b><i aria-hidden="true"></i></button><?php endforeach ?>
      </div>
      <?php endif ?>
    </div>
  </div>
  <?php if ($destaques): ?><div class="dest4"><?php foreach ($destaques as $a) echo linha($a, 'h2'); ?></div><?php endif ?>
</div></section>

<section class="sec" aria-labelledby="ult-t"><div class="wrap">
  <div class="sec__h"><span class="sec__n"><?= $sec() ?></span><h2 id="ult-t">Últimas</h2><p>O que aconteceu no mercado condominial, da mais nova para a mais antiga.</p><a class="seta" href="/portal/ultimas">Todas as notícias<?= ic('seta') ?></a></div>
  <div class="ult">
    <ol class="tempo"><?php foreach ($ultimas as $a): ?>
      <li><time datetime="<?= e($a['publicado_em']) ?>"><?= e(quando($a['publicado_em'])) ?></time><?= linha($a) ?></li>
    <?php endforeach ?></ol>
    <aside class="ult__lado"><?= slot('home-lateral') ?><?= caixa_news() ?></aside>
  </div>
</div></section>

<section class="lidas" aria-labelledby="lidas-t"><div class="wrap lidas__in">
  <h2 class="lidas__h" id="lidas-t"><?= $titulo_lidas ?></h2>
  <ol class="lidas__l"><?php foreach ($lidas as $i => $a): ?>
    <li><a href="<?= url_materia($a) ?>"><span class="lidas__n"><?= sprintf('%02d', $i + 1) ?></span><span class="lidas__t"><?= e($a['titulo']) ?></span></a></li>
  <?php endforeach ?></ol>
</div></section>

<div class="wrap faixa-ad"><?= slot('home-meio') ?></div>

<?php if ($blocos): ?>
<section class="sec" aria-labelledby="eds-t"><div class="wrap">
  <div class="sec__h"><span class="sec__n"><?= $sec() ?></span><h2 id="eds-t">Por editoria</h2><p>Uma foto por coluna, o resto em título: mais assunto por tela.</p></div>
  <div class="eds-col">
  <?php foreach ($blocos as [$c, $l]): $lead = array_shift($l); ?>
    <section class="edc" aria-label="<?= e($c['nome']) ?>">
      <div class="edc__h"><h3><a href="<?= url_categoria($c['slug']) ?>"><?= e($c['nome']) ?></a></h3><small><?= (int)$c['n'] ?></small></div>
      <?= cartao($lead) ?>
      <?php if ($l): ?><ul class="topicos"><?php foreach ($l as $a) echo topico($a); ?></ul><?php endif ?>
      <a class="seta" href="<?= url_categoria($c['slug']) ?>">Tudo de <?= e($c['nome']) ?><?= ic('seta') ?></a>
    </section>
  <?php endforeach ?>
  </div>
</div></section>
<?php endif ?>

<section class="sec sec--tinta" aria-labelledby="ind-t"><div class="wrap">
  <div class="sec__h"><span class="sec__n"><?= $sec() ?></span><h2 id="ind-t">Índice de editorias</h2><p><?= count($indice) ?> editorias · <?= total_publicados() ?> matérias</p></div>
  <ol class="indice"><?php foreach ($indice as $c): $u = $ultima_de[$c['slug']]; ?>
    <li><a href="<?= url_categoria($c['slug']) ?>"><b><?= e($c['nome']) ?></b><span><?= $u ? e($u['titulo']) : '' ?></span><small><?= sprintf('%02d', (int)$c['n']) ?></small></a></li>
  <?php endforeach ?></ol>
</div></section>

<section class="academy" aria-labelledby="ac-t"><div class="wrap academy__in">
  <div class="academy__txt"><p class="rot"><span class="rot__n">Academy</span></p><h2 id="ac-t">Cursos para quem faz o condomínio funcionar</h2><p>Síndicos, conselheiros, zeladores e equipes: trilhas práticas, no seu ritmo.</p><a class="btn btn--azul" href="/academy/catalogo">Ver o catálogo<?= ic('seta') ?></a></div>
  <div class="academy__g"><?php foreach (array_slice(CURSOS, 0, 4) as [$slug, $nome, $img]): ?>
    <a class="curso" href="/academy/curso/<?= e($slug) ?>"><span class="curso__img"><img src="/cursos/play/<?= e($img) ?>" alt="" loading="lazy" width="640" height="360"></span><b><?= e($nome) ?></b></a>
  <?php endforeach ?></div>
</div></section>

<?php $ap = apoiadores(); ?>
<section class="apoio" aria-label="Patrocinadores do portal"><div class="wrap apoio__in">
  <?php if ($ap): ?><span class="apoio__h">Patrocinadores</span>
  <div class="apoio__l"><?php foreach ($ap as $p): ?><<?= $p['link'] ? 'a href="' . e($p['link']) . '" target="_blank" rel="noopener sponsored"' : 'span' ?> class="apoio__i" data-apoio="<?= (int)$p['id'] ?>" title="<?= e($p['nome']) ?>"><img src="<?= e($p['logo']) ?>" alt="<?= e($p['nome']) ?>" loading="lazy"></<?= $p['link'] ? 'a' : 'span' ?>><?php endforeach ?></div><?php endif ?>
  <a class="btn-sec apoio__cta" href="<?= e(wa('Olá, Rafael! Quero anunciar no Portal SíndicoLab.')) ?>" target="_blank" rel="noopener">Anuncie no portal<?= ic('seta') ?></a>
</div></section>

<div class="wrap faixa-ad faixa-ad--fim"><?= slot('home-fim') ?></div>
<?php rodape();
