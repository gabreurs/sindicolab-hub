<?php
// Adaptador: quando o servidor não tem o pdo_sqlite ligado (caso do cPanel da SíndicoLab), o portal usa a
// extensão sqlite3 com a mesma cara do PDO que o resto do código usa (prepare/execute/fetch, transação, quote).
declare(strict_types=1);

final class BancoSqlite3 {
    private SQLite3 $db;
    public function __construct(string $arquivo) {
        $this->db = new SQLite3($arquivo);
        $this->db->enableExceptions(true);
        $this->db->busyTimeout(4000);
    }
    public function exec(string $sql): int { $this->db->exec($sql); return $this->db->changes(); }
    public function prepare(string $sql): ConsultaSqlite3 { return new ConsultaSqlite3($this->db, $sql); }
    public function query(string $sql): ConsultaSqlite3 { $c = $this->prepare($sql); $c->execute(); return $c; }
    public function beginTransaction(): bool { $this->db->exec('begin immediate'); return true; }
    public function commit(): bool { $this->db->exec('commit'); return true; }
    public function rollBack(): bool { $this->db->exec('rollback'); return true; }
    public function lastInsertId(): string { return (string)$this->db->lastInsertRowID(); }
    public function quote(string $v): string { return "'" . SQLite3::escapeString($v) . "'"; }
}

final class ConsultaSqlite3 {
    private SQLite3Stmt $st;
    private ?SQLite3Result $res = null;
    private int $mudou = 0;
    public function __construct(private SQLite3 $db, string $sql) { $this->st = $db->prepare($sql); }
    public function execute(array $p = []): bool {
        $this->closeCursor();
        $this->st->reset();
        $this->st->clear();
        $i = 1;
        foreach ($p as $v) {
            $tipo = is_int($v) ? SQLITE3_INTEGER : (is_float($v) ? SQLITE3_FLOAT : (is_null($v) ? SQLITE3_NULL : SQLITE3_TEXT));
            $this->st->bindValue($i++, is_bool($v) ? (int)$v : $v, is_bool($v) ? SQLITE3_INTEGER : $tipo);
        }
        $this->res = $this->st->execute() ?: null;
        $this->mudou = $this->db->changes();
        return true;
    }
    public function fetch(int $modo = 0): array|false {
        if (!$this->res) return false;
        $l = $this->res->fetchArray(SQLITE3_ASSOC);
        return $l === false ? false : $l;
    }
    public function fetchAll(int $modo = 0): array {
        $out = [];
        while (($l = $this->fetch()) !== false) {
            if ($modo === PDO::FETCH_KEY_PAIR) { $v = array_values($l); $out[$v[0]] = $v[1]; }
            else $out[] = $l;
        }
        return $out;
    }
    public function fetchColumn(int $col = 0): mixed {
        $l = $this->fetch();
        return $l === false ? false : array_values($l)[$col];
    }
    public function rowCount(): int { return $this->mudou; }
    public function closeCursor(): bool { if ($this->res) { $this->res->finalize(); $this->res = null; } return true; }
}
