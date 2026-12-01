<?php
// Painel: entrada, sessão, papéis e convites. Senhas com password_hash; a sessão guarda só o hash do token.
declare(strict_types=1);

const PAPEIS = [
    'admin' => 'Pode tudo (inclusive a equipe)',
    'editor' => 'Matérias, editorias e banners',
    'redacao' => 'Só matérias',
    'midia' => 'Só banners e relatórios',
];
const SESSAO_DIAS = 30;

function https(): bool { return ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'; }
function hash_token(string $t): string { return hash('sha256', $t); }
function token(): string { return rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '='); }

function cookie(string $nome, string $valor, int $expira, string $path = '/portal', bool $http = true): void {
    setcookie($nome, $valor, ['expires' => $expira, 'path' => $path, 'secure' => https(), 'httponly' => $http, 'samesite' => 'Lax']);
}

/** Usuário da sessão atual, ou null. */
function eu(): ?array {
    static $u = false;
    if ($u !== false) return $u;
    $t = $_COOKIE['sl_sessao'] ?? '';
    $u = null;
    if ($t) {
        $u = q1('select u.id, u.nome, u.email, u.papel from sessoes s join usuarios u on u.id = s.usuario_id where s.hash = ? and s.expira > ? and u.ativo = 1', [hash_token($t), time()]);
    }
    return $u;
}

function pode(string ...$papeis): bool {
    $u = eu();
    return $u && ($u['papel'] === 'admin' || in_array($u['papel'], $papeis, true));
}

function abrir_sessao(int $uid): void {
    $t = token();
    run('insert into sessoes (hash, usuario_id, expira) values (?, ?, ?)', [hash_token($t), $uid, time() + SESSAO_DIAS * 86400]);
    run('update usuarios set ultimo = ? where id = ?', [date('c'), $uid]);
    run('delete from sessoes where expira < ?', [time()]);
    cookie('sl_sessao', $t, time() + SESSAO_DIAS * 86400);
    // quem é da equipe não entra na contagem de banners e leituras
    cookie('sl_equipe', '1', time() + 365 * 86400, '/', false);
}

function fechar_sessao(): void {
    if ($t = $_COOKIE['sl_sessao'] ?? '') run('delete from sessoes where hash = ?', [hash_token($t)]);
    cookie('sl_sessao', '', time() - 3600);
}

/** Limite de tentativas de entrada: 8 a cada 15 minutos por e-mail e por endereço. */
function bloqueado(string $email): bool {
    $chaves = ['e:' . strtolower($email), 'i:' . hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . 'sl')];
    run('delete from tentativas where quando < ?', [time() - 900]);
    foreach ($chaves as $k) if ((int)q1('select count(*) n from tentativas where chave = ?', [$k])['n'] >= 8) return true;
    return false;
}
function anotar_tentativa(string $email): void {
    foreach (['e:' . strtolower($email), 'i:' . hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . 'sl')] as $k) run('insert into tentativas (chave, quando) values (?, ?)', [$k, time()]);
}

function senha_ok(string $s): ?string {
    if (mb_strlen($s) < 10) return 'A senha precisa ter pelo menos 10 caracteres.';
    if (!preg_match('/\p{L}/u', $s) || !preg_match('/\d/', $s)) return 'Use letras e números na senha.';
    return null;
}

/** Primeiro acesso: só existe enquanto não há ninguém cadastrado. O código fica num arquivo fora do public_html. */
function arquivo_ativacao(): string { return pasta_dados() . DIRECTORY_SEPARATOR . 'ativacao.txt'; }
function precisa_primeiro_acesso(): bool { return (int)q1('select count(*) n from usuarios')['n'] === 0; }
function codigo_ativacao(): string {
    $f = arquivo_ativacao();
    if (!is_file($f)) {
        $alf = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $c = ''; for ($i = 0; $i < 12; $i++) $c .= $alf[random_int(0, strlen($alf) - 1)];
        file_put_contents($f, implode('-', str_split($c, 4)));
        @chmod($f, 0600);
    }
    return trim((string)file_get_contents($f));
}

function novo_convite(int $uid): string {
    $t = token();
    run('delete from convites where usuario_id = ?', [$uid]);
    run('insert into convites (hash, usuario_id, expira) values (?, ?, ?)', [hash_token($t), $uid, time() + 7 * 86400]);
    return SITE . '/portal/painel/convite/' . $t;
}
function convite(string $t): ?array {
    return q1('select u.id, u.nome, u.email from convites c join usuarios u on u.id = c.usuario_id where c.hash = ? and c.expira > ? and u.ativo = 1', [hash_token($t), time()]);
}
