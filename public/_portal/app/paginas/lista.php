<?php
// Listas: editoria, autor, últimas e busca. $L, $lista, $pag e $total vêm do roteador.
$canon = $pag > 1 ? $L['base'] . '/pagina/' . $pag : $L['base'];
cabecalho([
    'titulo' => $L['titulo'] . ($pag > 1 ? ' (página ' . $pag . ')' : '') . ' | Portal SíndicoLab', 'desc' => $L['desc'], 'canon' => $canon,
    'nav' => $L['nav'], 'corpo' => 'p-lista', 'busca' => $L['busca'] ?? '', 'noindex' => $L['noindex'] ?? false, 'ld' => [ld_org()],
]);
$primeira = $pag === 1 && !isset($L['busca']) ? array_shift($lista) : null;
?>
<header class="lh wrap" style="--c:<?= e($L['cor']) ?>">
  <nav class="trilha" aria-label="Você está em"><a href="/portal/">Portal</a></nav>
  <div class="lh__in"><h1><?= e($L['titulo']) ?></h1><?php if ($L['sub']): ?><span class="lh__sub"><?= e($L['sub']) ?></span><?php endif ?></div>
  <?php if (!empty($L['bio'])): ?><p class="lh__bio"><?= e($L['bio']) ?></p><?php endif ?>
  <?php if (isset($L['busca'])): ?><form class="lh__busca" action="/portal/busca" role="search"><input name="q" type="search" value="<?= e($L['busca']) ?>" placeholder="O que você procura?" aria-label="Buscar notícias"><button class="btn btn--tinta" type="submit"><?= ic('busca') ?>Buscar</button></form><?php endif ?>
</header>
<div class="wrap lista">
  <div class="lista__main">
    <?php if ($primeira): ?>
    <article class="lead lead--lista">
      <a class="lead__img" href="<?= url_materia($primeira) ?>" tabindex="-1" aria-hidden="true"><?= capa($primeira, 'g', true) ?></a>
      <div class="lead__txt"><?= kicker($primeira) ?><h2 class="lead__t"><a href="<?= url_materia($primeira) ?>"><?= e($primeira['titulo']) ?></a></h2>
        <?php if ($primeira['resumo']): ?><p class="lead__r"><?= e($primeira['resumo']) ?></p><?php endif ?><?= meta($primeira, true) ?></div>
    </article>
    <?php endif ?>
    <?php if ($lista): ?><div class="grade3"><?php foreach ($lista as $a) echo cartao($a, 'h2'); ?></div>
    <?php elseif (!$primeira): ?><p class="vazio-txt"><?= isset($L['busca']) && $L['busca'] !== '' ? 'Nenhuma notícia encontrada. Tente outra palavra.' : 'Digite o que você procura.' ?></p><?php endif ?>
    <?= paginacao($L['base'], $pag, $total) ?>
  </div>
  <aside class="lista__lado"><?= slot('lista-lateral') ?>
    <section class="news news--lado"><span class="news__olho">Newsletter</span><h2>O que importa para o condomínio, toda semana</h2><a class="btn btn--amb" href="<?= SUBSTACK ?>" target="_blank" rel="noopener"><?= ic('mail') ?>Assinar grátis</a></section>
  </aside>
</div>
<?php rodape();
