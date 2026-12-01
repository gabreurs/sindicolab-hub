<?php
// Listas: editoria, autor, últimas e busca. $L, $lista, $pag e $total vêm do roteador.
// Topo de uma faixa só (título + editorias em pílulas), sem cabeçalho gigante.
$canon = $pag > 1 ? $L['base'] . '/pagina/' . $pag : $L['base'];
cabecalho([
    'titulo' => $L['titulo'] . ($pag > 1 ? ' (página ' . $pag . ')' : '') . ' | Portal SíndicoLab', 'desc' => $L['desc'], 'canon' => $canon,
    'nav' => $L['nav'], 'corpo' => 'p-lista', 'busca' => $L['busca'] ?? '', 'noindex' => $L['noindex'] ?? false, 'temas' => $L['temas'] ?? [], 'ld' => [ld_org()],
]);
$busca = isset($L['busca']);
$primeira = $pag === 1 && !$busca ? array_shift($lista) : null;
$linhas = array_slice($lista, 0, 10);
$topicos = array_slice($lista, 10);
?>
<header class="lh wrap" style="--c:<?= e($L['cor']) ?>">
  <div class="lh__in"><h1><?= e($L['titulo']) ?></h1><?php if ($L['sub']): ?><span class="lh__sub"><?= e($L['sub']) ?></span><?php endif ?></div>
  <?php if (!$busca): ?><?= pilulas($L['nav']) ?><?php endif ?>
</header>
<?php if (!empty($L['bio'])): ?><p class="wrap lh__bio"><?= e($L['bio']) ?></p><?php endif ?>
<?php if ($busca): ?><div class="wrap"><form class="busca-g" action="/portal/busca" role="search"><?= ic('busca') ?><input name="q" type="search" value="<?= e($L['busca']) ?>" placeholder="O que você procura?" aria-label="Buscar notícias"><button class="btn btn--tinta" type="submit">Buscar</button></form></div><?php endif ?>

<div class="wrap lista">
  <div class="lista__main">
    <?php if ($primeira): ?>
    <article class="dest" style="--c:<?= cor_cat($primeira) ?>">
      <a class="dest__img" href="<?= url_materia($primeira) ?>" tabindex="-1" aria-hidden="true"><?= capa($primeira, 'g', true) ?></a>
      <div class="dest__txt"><?= kicker($primeira) ?><h2 class="dest__t"><a href="<?= url_materia($primeira) ?>"><?= e($primeira['titulo']) ?></a></h2>
        <?php if ($primeira['resumo']): ?><p class="dest__r"><?= e($primeira['resumo']) ?></p><?php endif ?><?= meta($primeira, true) ?></div>
    </article>
    <?php endif ?>
    <?php if ($linhas): ?>
    <div class="lista__g">
      <div class="lista__linhas"><?php foreach ($linhas as $a) echo linha($a, 'h2', true); ?></div>
      <?php if ($topicos): ?><ul class="topicos"><?php foreach ($topicos as $a) echo topico($a); ?></ul><?php endif ?>
    </div>
    <?php elseif (!$primeira): ?><p class="vazio-txt"><?= $busca && $L['busca'] !== '' ? 'Nenhuma notícia encontrada. Tente outra palavra.' : 'Digite o que você procura.' ?></p><?php endif ?>
    <?= paginacao($L['base'], $pag, $total) ?>
  </div>
  <aside class="lista__lado"><?= slot('lista-lateral', '', $L['temas'] ?? []) ?><?= caixa_news() ?></aside>
</div>
<?php rodape();
