<?php
// Listas: editoria, autor, últimas e busca. $L, $lista, $pag e $total vêm do roteador.
// Topo de uma faixa só (título + editorias em pílulas), sem cabeçalho gigante.
$canon = $pag > 1 ? $L['base'] . '/pagina/' . $pag : $L['base'];
cabecalho([
    'titulo' => $L['titulo'] . ($pag > 1 ? ' (página ' . $pag . ')' : '') . ' | Portal SíndicoLab', 'desc' => $L['desc'], 'canon' => $canon,
    'nav' => $L['nav'], 'corpo' => 'p-lista', 'busca' => $L['busca'] ?? '', 'noindex' => ($L['noindex'] ?? false) || !$lista, 'temas' => $L['temas'] ?? [], 'ld' => [ld_org()],
    'tipo' => $L['tipo'], 'editoria' => $L['editoria'] ?? '', 'autor' => $L['autor'] ?? '',
]);
$busca = isset($L['busca']);
$primeira = $pag === 1 && !$busca ? array_shift($lista) : null;
$linhas = array_slice($lista, 0, 10);
$topicos = array_slice($lista, 10);
// editoria com pouca matéria: completa a página com as últimas do portal (em bloco à parte, para não confundir)
$mais = [];
if (!$busca && $pag === 1 && count($lista) < 6) {
    $ids = array_column($lista, 'id'); if ($primeira) $ids[] = $primeira['id'];
    $mais = array_slice(array_values(array_filter(recentes(12), fn($x) => !in_array($x['id'], $ids, true))), 0, 6);
}
?>
<header class="lh"><div class="wrap">
  <div class="lh__in"><h1><?= e($L['titulo']) ?></h1><?php if ($L['sub']): ?><span class="lh__sub"><?= e($L['sub']) ?></span><?php endif ?></div>
  <?php if (!empty($L['bio'])): ?><p class="lh__bio"><?= e($L['bio']) ?></p><?php endif ?>
  <?php if ($busca): ?><form class="busca-g" action="/portal/busca" role="search"><?= ic('busca') ?><input name="q" type="search" value="<?= e($L['busca']) ?>" placeholder="O que você procura?" aria-label="Buscar notícias"><button class="btn btn--azul" type="submit">Buscar</button></form><?php else: ?><?= pilulas($L['nav']) ?><?php endif ?>
</div></header>

<div class="wrap lista<?= in_array($L['nav'], array_column(editorias(), 'slug'), true) ? ' lista--cat' : '' ?>">
  <div class="lista__main">
    <?php if ($primeira): ?>
    <article class="dest" style="--c:<?= cor_cat($primeira) ?>">
      <a class="dest__img" href="<?= url_materia($primeira) ?>" tabindex="-1" aria-hidden="true"><?= capa($primeira, 'g', true) ?></a>
      <div class="dest__txt"><?= kicker($primeira) ?><h2 class="dest__t<?= tam_titulo($primeira['titulo']) ?>"><a href="<?= url_materia($primeira) ?>"><?= e($primeira['titulo']) ?></a></h2>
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
    <?php if ($mais): ?><section class="mais-portal" aria-labelledby="mp-t"><div class="sec__h"><h2 id="mp-t">Mais do portal</h2><a class="mais" href="/portal/ultimas">Todas as notícias<?= ic('seta') ?></a></div><div class="grade3"><?php foreach ($mais as $x) echo cartao($x); ?></div></section><?php endif ?>
  </div>
  <aside class="lista__lado"><?= slot('lista-lateral', '', $L['temas'] ?? []) ?><?= caixa_news() ?></aside>
</div>
<?php rodape();
