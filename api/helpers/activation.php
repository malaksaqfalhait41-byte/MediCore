<?php
declare(strict_types=1);

// Activation progress is kept in the session so each step must follow the previous one.

function activation_state(string $requiredStep): array
{
    $state = $_SESSION['activation'] ?? null;
    if (!is_array($state) || ($state['expires'] ?? 0) < time()) {
        unset($_SESSION['activation']);
        json_error('Start activation again by verifying your identity.', 409);
    }
    $order = ['identity' => 1, 'phone' => 2];
    if ($order[$state['step']] < $order[$requiredStep]) {
        json_error('Complete the previous activation step first.', 409);
    }
    return $state;
}

function activation_throttle(string $key): void
{
    $stmt = db()->prepare(
        'SELECT COUNT(*) FROM login_attempts
          WHERE (identifier = ? OR ip_address = ?) AND attempted_at > (UTC_TIMESTAMP() - INTERVAL ? MINUTE)'
    );
    $stmt->execute([$key, client_ip(), LOGIN_WINDOW_MINUTES]);
    if ((int) $stmt->fetchColumn() >= LOGIN_MAX_FAILURES * 2) {
        json_error('Too many attempts. Wait a few minutes and try again.', 429);
    }
}

function activation_failure(string $key): void
{
    db()->prepare('INSERT INTO login_attempts (identifier, ip_address, attempted_at) VALUES (?, ?, UTC_TIMESTAMP())')
        ->execute([$key, client_ip()]);
}
