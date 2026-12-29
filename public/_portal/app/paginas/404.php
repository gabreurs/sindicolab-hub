<?php
// Página não encontrada (status 404 já enviado).
cabecalho(['titulo' => 'Página não encontrada | Portal SíndicoLab', 'desc' => 'Esta página não existe no Portal SíndicoLab.', 'noindex' => true, 'corpo' => 'p-404', 'tipo' => 'erro_404']);
$rec = recentes(4);
?>
<div class="wrap vazio">
  <span class="olho olho--azul">Erro 404</span>
  <h1>Não encontramos esta página</h1>
  <p>A notícia pode ter mudado de endereço ou saído do ar. Tente a busca ou veja as mais recentes.</p>
  <form class="busca-g" action="/portal/busca" role="search"><?= ic('busca') ?><input name="q" type="search" placeholder="Buscar notícias" aria-label="Buscar notícias"><button class="btn btn--azul" type="submit">Buscar</button></form>
</div>
<?php if ($rec): ?><section class="sec wrap"><div class="sec__h"><h2>Mais recentes</h2></div><div class="grade4"><?php foreach ($rec as $x) echo cartao($x); ?></div></section><?php endif ?>
<?php rodape();
