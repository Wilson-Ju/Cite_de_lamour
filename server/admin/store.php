<?php
declare(strict_types=1);
namespace CiteDeLamour\Admin;

function database(string $root): \PDO
{
    $directory = $root . '/storage/admin';
    if (!is_dir($directory) && !@mkdir($directory, 0700, true) && !is_dir($directory)) {
        throw new \RuntimeException('Stockage inaccessible.');
    }
    $path = $directory . '/accounts.sqlite';
    $db = new \PDO('sqlite:' . $path, null, null, [\PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION]);
    @chmod($path, 0600);
    $db->exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;');
    $db->exec('CREATE TABLE IF NOT EXISTS accounts (
        id INTEGER PRIMARY KEY, username TEXT NOT NULL COLLATE NOCASE UNIQUE,
        email TEXT NOT NULL COLLATE NOCASE UNIQUE, phone TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL, email_verified INTEGER NOT NULL DEFAULT 0,
        phone_verified INTEGER NOT NULL DEFAULT 0, version INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS resets (
        token_hash TEXT PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES accounts(id),
        expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS limits (
        bucket TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires INTEGER NOT NULL
    );');
    return $db;
}

function query(\PDO $db, string $sql, array $params = []): \PDOStatement
{
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    return $stmt;
}

function limit(\PDO $db, string $key, int $maximum, int $seconds): bool
{
    $now = time();
    $key = hash('sha256', $key);
    $row = query($db, 'INSERT INTO limits VALUES (?, 1, ?) ON CONFLICT(bucket) DO UPDATE SET
        attempts = CASE WHEN expires <= ? THEN 1 ELSE attempts + 1 END,
        expires = CASE WHEN expires <= ? THEN excluded.expires ELSE expires END
        RETURNING attempts', [$key, $now + $seconds, $now, $now])->fetchColumn();
    if (random_int(1, 100) === 1) {
        query($db, 'DELETE FROM limits WHERE expires <= ?', [$now]);
        query($db, 'DELETE FROM resets WHERE expires <= ?', [$now]);
    }
    return (int) $row <= $maximum;
}

function account(\PDO $db, int $id): ?array
{
    return query($db, 'SELECT * FROM accounts WHERE id = ?', [$id])->fetch(\PDO::FETCH_ASSOC) ?: null;
}

function resetPassword(\PDO $db, string $digest, string $hash): bool
{
    $db->beginTransaction();
    try {
        $id = query($db, 'DELETE FROM resets WHERE token_hash = ? AND expires > ? RETURNING account_id',
            [$digest, time()])->fetchColumn();
        if ($id === false) {
            $db->rollBack();
            return false;
        }
        query($db, 'UPDATE accounts SET password_hash = ?, version = version + 1 WHERE id = ?', [$hash, $id]);
        query($db, 'DELETE FROM resets WHERE account_id = ?', [$id]);
        $db->commit();
        return true;
    } catch (\Throwable $error) {
        $db->rollBack();
        throw $error;
    }
}
