<?php
// Página inicial do portal. Identidade do próprio site SíndicoLab (cabeçalho de vidro, fundo lavanda com brilho, cartões
// brancos arredondados, degradê azul → violeta, ciano nas chamadas, rodapé azul-noite), com a densidade e o acabamento técnico
// de um portal (toques do Bruno): banner de topo logo abaixo do menu; manchete inteira na primeira tela; uma foto grande por
// bloco e o resto miniatura ou só título; no computador, imagem e texto menores e mais chamadas por tela.
require_once __DIR__ . '/../cursos.php';
$todas = recentes(60);
if (!$todas) {
    cabecalho(['titulo' => NOME . ': notícias do mercado condominial', 'nav' => 'home', 'noindex' => true, 'tipo' => 'home']);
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
$lado = $pega(4);
$ult_lead = $pega(1);
$ult_linhas = $pega(6);
$ult_mais = $pega(3);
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
        $l = array_slice($l, 0, 4);
        foreach ($l as $a) $fora[$a['id']] = 1;
        $b[] = [$c, $l];
    }
    return $b;
};
$blocos = $monta($usados, 3);
if (count($blocos) < 3) $blocos = $monta([$palco[0]['id'] => 1], 2);
// os três blocos com o mesmo número de chamadas, para os cartões terminarem alinhados
if ($blocos) { $n = min(array_map(fn($b) => count($b[1]), $blocos)); foreach ($blocos as &$b) $b[1] = array_slice($b[1], 0, $n); unset($b); }
// respostas permanentes: uma por editoria, até seis (o bloco fica atrás das notícias)
$resps = []; $vistas = [];
foreach (respostas(500) as $r) { if (isset($vistas[$r['cat_slug']]) || isset($usados[$r['id']])) continue; $vistas[$r['cat_slug']] = 1; $resps[] = $r; if (count($resps) === 6) break; }
$todas_eds = editorias();
usort($todas_eds, fn($x, $y) => $y['n'] <=> $x['n'] ?: strcmp($y['ultima'], $x['ultima']));

cabecalho([
    'titulo' => NOME . ': notícias do mercado condominial',
    'desc' => 'Notícias, análises e bastidores do mercado condominial para síndicos, administradoras e moradores. Gestão, segurança, legislação e o que muda no seu condomínio.',
    'canon' => '/portal/', 'nav' => 'home', 'corpo' => 'p-home', 'tipo' => 'home', 'imagem' => $palco[0]['capa'] ?: null,
    'ld' => [ld_org(), ['@context' => 'https://schema.org', '@type' => 'WebSite', '@id' => SITE . '/#website', 'url' => SITE . '/', 'name' => 'SíndicoLab', 'inLanguage' => 'pt-BR',
        'potentialAction' => ['@type' => 'SearchAction', 'target' => SITE . '/portal/busca?q={q}', 'query-input' => 'required name=q']]],
]);
?>
<h1 class="sr">Portal SíndicoLab: notícias do mercado condominial</h1>

<section class="abre" aria-label="Manchetes"><div class="wrap abre__in">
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
    <div class="palco__nav"><button type="button" data-ant aria-label="Manchete anterior"><?= ic('volta') ?></button><span class="palco__pts" aria-hidden="true"><?php foreach ($palco as $i => $a): ?><i<?= $i ? '' : ' class="on"' ?>></i><?php endforeach ?></span><span class="sr"><b data-n>01</b> de <?= count($palco) ?></span><button type="button" data-prox aria-label="Próxima manchete"><?= ic('seta') ?></button></div>
    <div class="palco__barra" aria-hidden="true"><i></i></div>
    <?php endif ?>
  </div>
  <aside class="destaques" aria-labelledby="dest-t">
    <h2 class="rotulo" id="dest-t">Em destaque</h2>
    <div class="destaques__l"><?php foreach ($lado as $a) echo linha($a, 'h3'); ?></div>
    <a class="destaques__news" href="<?= SUBSTACK ?>" target="_blank" rel="noopener"><img src="/_portal/marcas/icone-newsletter.webp" alt="" width="44" height="44"><span><b>Newsletter SíndicoLab</b><small>O resumo da semana no seu e-mail</small></span><?= ic('seta') ?></a>
  </aside>
</div></section>

<section class="sec" aria-labelledby="ult-t"><div class="wrap">
  <header class="sec__h"><p class="rotulo">Atualizado <?= e(quando($todas[0]['publicado_em'])) ?></p><h2 id="ult-t">Últimas do mercado condominial</h2><a class="mais" href="/portal/ultimas">Todas as notícias<?= ic('seta') ?></a></header>
  <div class="ult">
    <?php if ($ult_lead): ?><div class="ult__lead caixa"><?= cartao($ult_lead[0], 'h3', true, true) ?><?php if ($ult_mais): ?><ul class="topicos ult__mais"><?php foreach ($ult_mais as $a) echo topico($a); ?></ul><?php endif ?></div><?php endif ?>
    <div class="ult__linhas caixa"><?php foreach ($ult_linhas as $a) echo linha($a, 'h3', true); ?></div>
    <aside class="ult__lado">
      <?= slot('home-lateral') ?>
      <section class="lidas caixa" aria-labelledby="lidas-t"><h3 class="rotulo" id="lidas-t"><?= $titulo_lidas ?></h3>
        <ol><?php foreach ($lidas as $i => $a): ?><li><a href="<?= url_materia($a) ?>"><span class="lidas__n"><?= $i + 1 ?></span><span><?= e($a['titulo']) ?></span></a></li><?php endforeach ?></ol></section>
    </aside>
  </div>
</div></section>

<div class="wrap faixa-ad"><?= slot('home-meio') ?></div>

<?php if ($blocos): ?>
<section class="sec" aria-labelledby="eds-t"><div class="wrap">
  <header class="sec__h"><p class="rotulo">Por editoria</p><h2 id="eds-t">O que está movimentando cada área</h2></header>
  <div class="eds-col">
  <?php foreach ($blocos as [$c, $l]): $lead = array_shift($l); ?>
    <section class="edc caixa" aria-label="<?= e($c['nome']) ?>">
      <div class="edc__h"><h3><a href="<?= url_categoria($c['slug']) ?>"><?= e($c['nome']) ?></a></h3><a class="mais" href="<?= url_categoria($c['slug']) ?>">Ver tudo<?= ic('seta') ?></a></div>
      <?= cartao($lead) ?>
      <?php if ($l): ?><ul class="topicos"><?php foreach ($l as $a) echo topico($a); ?></ul><?php endif ?>
    </section>
  <?php endforeach ?>
  </div>
</div></section>
<?php endif ?>

<?php if ($resps): ?>
<section class="sec" aria-labelledby="resp-t"><div class="wrap">
  <header class="sec__h"><p class="rotulo">Respostas do síndico</p><h2 id="resp-t">Dúvidas de condomínio, respondidas na primeira frase</h2><a class="mais" href="/portal/respostas">Todas as respostas<?= ic('seta') ?></a></header>
  <div class="resps"><?php foreach ($resps as $a) echo resposta_card($a); ?></div>
</div></section>
<?php endif ?>

<section class="faixa-lab" aria-labelledby="todas-t"><div class="wrap faixa-lab__in">
  <div class="faixa-lab__txt"><img src="/_portal/marcas/icone-blog.webp" alt="" width="64" height="64"><div><h2 id="todas-t">Todas as editorias</h2><p><?= count($todas_eds) ?> editorias e <?= total_publicados() ?> matérias sobre o dia a dia do condomínio.</p></div></div>
  <nav class="faixa-lab__l" aria-label="Editorias"><?php foreach ($todas_eds as $c): ?><a href="<?= url_categoria($c['slug']) ?>"><?= e($c['nome']) ?><small><?= (int)$c['n'] ?></small></a><?php endforeach ?></nav>
</div></section>

<section class="sec" aria-labelledby="ac-t"><div class="wrap academy">
  <div class="academy__txt"><img src="/_portal/marcas/icone-academy.webp" alt="" width="64" height="64"><p class="rotulo">SíndicoLab Academy</p><h2 id="ac-t">Cursos para quem faz o condomínio funcionar</h2><p>Síndicos, conselheiros, zeladores e equipes: trilhas práticas, no seu ritmo.</p><a class="btn btn--tinta" href="/academy/catalogo">Ver o catálogo<?= ic('seta') ?></a></div>
  <div class="academy__g"><?php foreach (array_slice(CURSOS, 0, 4) as [$slug, $nome, $img]): ?>
    <a class="curso" href="/academy/curso/<?= e($slug) ?>"><span class="curso__img"><img src="/cursos/play/<?= e($img) ?>" alt="" loading="lazy" width="640" height="360"></span><b><?= e($nome) ?></b></a>
  <?php endforeach ?></div>
</div></section>

<?php $ap = apoiadores(); ?>
<section class="apoio" aria-label="Patrocinadores do portal"><div class="wrap apoio__in caixa">
  <?php if ($ap): ?><span class="rotulo">Patrocinadores do portal</span>
  <div class="apoio__l"><?php foreach ($ap as $p): ?><<?= $p['link'] ? 'a href="' . e($p['link']) . '" target="_blank" rel="sponsored noopener"' : 'span' ?> class="apoio__i" data-apoio="<?= (int)$p['id'] ?>" title="<?= e($p['nome']) ?>"><img src="<?= e($p['logo']) ?>" alt="<?= e($p['nome']) ?>" loading="lazy"></<?= $p['link'] ? 'a' : 'span' ?>><?php endforeach ?></div><?php endif ?>
  <a class="btn btn--claro apoio__cta" href="<?= e(wa('Olá, Rafael! Quero anunciar no Portal SíndicoLab.')) ?>" target="_blank" rel="noopener">Anuncie no portal<?= ic('seta') ?></a>
</div></section>

<div class="wrap faixa-ad faixa-ad--fim"><?= slot('home-fim') ?></div>
<?php rodape();
