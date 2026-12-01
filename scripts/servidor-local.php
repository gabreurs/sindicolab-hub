<?php
// Servidor local que imita o .htaccess do cPanel (site em React + portal em PHP).
// Uso, na raiz do repositório, depois de `npm run build`:
//   php -S localhost:4320 -t dist scripts/servidor-local.php
// O banco local do portal fica em ./portal-dados (fora da dist, como no servidor).
$raiz = $_SERVER['DOCUMENT_ROOT'];
$p = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
if (preg_match('#^/noticias/?$#', $p)) { header('Location: /portal', true, 301); return true; }
if (preg_match('#^/colunistas/?$#', $p)) { header('Location: /portal/colunistas', true, 301); return true; }
if (preg_match('#^/quero1sindico/?$#', $p)) { header('Location: https://quero1sindico.com/', true, 301); return true; }
if (preg_match('#^/_portal/app(/|$)#', $p)) { http_response_code(403); return true; }
if ($p !== '/' && is_file($raiz . $p)) return false; // arquivo real
if (preg_match('#^/portal(/.*)?$#', $p)) {
    putenv('PORTAL_DADOS=' . dirname($raiz) . DIRECTORY_SEPARATOR . 'portal-dados');
    require $raiz . '/_portal/index.php';
    return true;
}
readfile($raiz . '/index.html');
return true;
