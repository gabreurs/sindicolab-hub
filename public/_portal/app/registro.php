<?php
// Contagem: exibição (x) e clique (c) de banners, e leitura (l) de matéria. Nenhum IP é gravado.
// Corpo: {"d":"c|t|p","e":[["x",pecaId,"posicao"],["c",pecaId,"posicao"],["l",artigoId,""]]}
declare(strict_types=1);

const ROBO = '/bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|monitor|facebookexternalhit|whatsapp|curl|wget|python|axios|node-fetch|java\//i';

http_response_code(204);
header('Cache-Control: no-store');
try {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') exit;
    $ua = $_SERVER['HTTP_USER_AGENT'] ?? '';
    if ($ua === '' || preg_match(ROBO, $ua)) exit;
    // só conta pedido feito pelo próprio site
    $origem = $_SERVER['HTTP_ORIGIN'] ?? $_SERVER['HTTP_REFERER'] ?? '';
    $host = parse_url($origem, PHP_URL_HOST);
    if (!$host || $host !== preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? '')) exit;
    // equipe logada no painel não conta
    if (($_COOKIE['sl_equipe'] ?? '') === '1') exit;
    $txt = file_get_contents('php://input', false, null, 0, 4001);
    if (!$txt || strlen($txt) > 4000) exit;
    $j = json_decode($txt, true);
    if (!is_array($j) || !is_array($j['e'] ?? null) || !$j['e'] || count($j['e']) > 40) exit;
    $disp = in_array($j['d'] ?? '', ['c', 't'], true) ? $j['d'] : 'p';

    $dia = hoje();
    $pdo = db();
    $pdo->beginTransaction();
    $peca = $pdo->prepare("select posicoes from pecas where id = ?");
    $soma = $pdo->prepare('insert into dias (dia, peca_id, pos, disp, exib, cliq) values (?, ?, ?, ?, ?, ?)
        on conflict(dia, peca_id, pos, disp) do update set exib = exib + excluded.exib, cliq = cliq + excluded.cliq');
    $leu = $pdo->prepare("insert into leituras (dia, artigo_id, n) select ?, id, 1 from artigos where id = ? and estado = 'publicado'
        on conflict(dia, artigo_id) do update set n = n + 1");
    $lidos = 0;
    foreach ($j['e'] as $ev) {
        if (!is_array($ev) || count($ev) < 2) continue;
        [$t, $id] = $ev; $pos = (string)($ev[2] ?? '');
        if (!is_int($id) || $id < 1) continue;
        if ($t === 'l') { if ($lidos++ === 0) $leu->execute([$dia, $id]); continue; }
        if ($t !== 'x' && $t !== 'c') continue;
        // logos de patrocinadores: contam como peça 1.000.000 + id, posição "apoiadores" (igual ao portal da UC)
        if ($pos === 'apoiadores') {
            $ap = $pdo->prepare('select 1 from apoiadores where id = ? and ativo = 1');
            $ap->execute([$id]); $ok = $ap->fetchColumn(); $ap->closeCursor();
            if ($ok) $soma->execute([$dia, $id + 1000000, $pos, $disp, $t === 'x' ? 1 : 0, $t === 'c' ? 1 : 0]);
            continue;
        }
        if (!isset(POSICOES[$pos])) continue;
        $peca->execute([$id]);
        $p = $peca->fetchColumn();
        $peca->closeCursor();
        if ($p === false || !in_array($pos, json_decode((string)$p, true) ?: [], true)) continue;
        $soma->execute([$dia, $id, $pos, $disp, $t === 'x' ? 1 : 0, $t === 'c' ? 1 : 0]);
    }
    $pdo->commit();
    $peca = $soma = $leu = null; // o VACUUM só roda sem consulta aberta
    copia_diaria();
} catch (Throwable $e) {
    // contagem nunca atrapalha a visita
    error_log('[portal] registro: ' . $e->getMessage());
}

/** Cópia de segurança diária do banco, guardando as 14 últimas. */
function copia_diaria(): void {
    $pasta = pasta_dados() . DIRECTORY_SEPARATOR . 'copias';
    $arq = $pasta . DIRECTORY_SEPARATOR . 'portal-' . hoje() . '.db';
    if (is_file($arq)) return;
    if (!is_dir($pasta)) @mkdir($pasta, 0750, true);
    db()->exec('vacuum into ' . db()->quote($arq));
    $l = glob($pasta . DIRECTORY_SEPARATOR . 'portal-*.db') ?: [];
    sort($l);
    foreach (array_slice($l, 0, -14) as $velho) @unlink($velho);
}
