<?php
// Autores com matéria publicada.
$lista = autores_com_materia();
cabecalho(['titulo' => 'Autores | Portal SíndicoLab', 'desc' => 'Quem escreve no Portal SíndicoLab.', 'canon' => '/portal/autores', 'nav' => 'autores', 'corpo' => 'p-lista', 'tipo' => 'autores', 'noindex' => !$lista, 'ld' => [ld_org()]]);
?>
<header class="lh"><div class="wrap"><div class="lh__in"><h1>Autores</h1><span class="lh__sub">Quem escreve no portal</span></div></div></header>
<div class="wrap autores">
  <?php foreach ($lista as $u): $ult = do_autor($u['slug'], 2); $ini = mb_strtoupper(implode('', array_map(fn($p) => mb_substr($p, 0, 1), array_slice(preg_split('/\s+/', preg_replace('/[^\p{L}\s]/u', '', $u['nome'])), 0, 2)))); ?>
  <article class="autor">
    <div class="autor__top"><span class="por__av" aria-hidden="true"><?= e($ini) ?></span>
      <div><h2><a href="<?= url_autor($u['slug']) ?>"><?= e($u['nome']) ?></a></h2><span class="autor__n"><?= (int)$u['n'] ?> <?= (int)$u['n'] === 1 ? 'matéria' : 'matérias' ?></span></div></div>
    <?php if ($u['bio']): ?><p><?= e($u['bio']) ?></p><?php endif ?>
    <ul class="topicos"><?php foreach ($ult as $a) echo topico($a); ?></ul>
    <a class="mais" href="<?= url_autor($u['slug']) ?>">Ver tudo<?= ic('seta') ?></a>
  </article>
  <?php endforeach ?>
</div>
<?php rodape();
