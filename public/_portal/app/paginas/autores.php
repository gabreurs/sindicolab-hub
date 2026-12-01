<?php
// Autores com matéria publicada.
$lista = autores_com_materia();
cabecalho(['titulo' => 'Autores | Portal SíndicoLab', 'desc' => 'Quem escreve no Portal SíndicoLab.', 'canon' => '/portal/autores', 'nav' => 'autores', 'corpo' => 'p-lista', 'ld' => [ld_org()]]);
?>
<header class="lh wrap" style="--c:#2f5bea">
  <nav class="trilha" aria-label="Você está em"><a href="/portal/">Portal</a></nav>
  <div class="lh__in"><h1>Autores</h1><span class="lh__sub">Quem escreve no portal</span></div>
</header>
<div class="wrap autores">
  <?php foreach ($lista as $u): $ult = do_autor($u['slug'], 1)[0] ?? null; ?>
  <article class="autor">
    <div class="autor__ini" aria-hidden="true"><?= e(mb_strtoupper(mb_substr($u['nome'], 0, 1))) ?></div>
    <div><h2><a href="<?= url_autor($u['slug']) ?>"><?= e($u['nome']) ?></a></h2>
      <span class="autor__n"><?= (int)$u['n'] ?> <?= (int)$u['n'] === 1 ? 'matéria' : 'matérias' ?></span>
      <?php if ($u['bio']): ?><p><?= e($u['bio']) ?></p><?php endif ?>
      <?php if ($ult): ?><a class="autor__ult" href="<?= url_materia($ult) ?>"><span>Última:</span> <?= e($ult['titulo']) ?></a><?php endif ?></div>
  </article>
  <?php endforeach ?>
</div>
<?php rodape();
