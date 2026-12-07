<?php
// Casca do painel: a tela é montada pelo painel.js (React). Nunca indexada.
declare(strict_types=1);
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header("Content-Security-Policy: frame-ancestors 'none'");
?><!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Painel do Portal | SíndicoLab</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/Inter-Variable.ttf" as="font" type="font/ttf" crossorigin>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Mona+Sans:wght@400..700&display=swap">
<link rel="stylesheet" href="<?= v('painel.css') ?>">
<link rel="stylesheet" href="<?= v('painel-uc.css') ?>">
</head>
<body>
<div id="painel"><div class="carregando">Carregando o painel…</div></div>
<script src="<?= v('painel.js') ?>" defer></script>
</body>
</html>
