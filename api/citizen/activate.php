<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';
require __DIR__ . '/../helpers/activation.php';

// POST { password, confirm } : final activation step, sets the citizen's password.
require_method('POST');
$input = read_json_body();
$state = activation_state('phone');

$password = is_string($input['password'] ?? null) ? $input['password'] : '';
$confirm = is_string($input['confirm'] ?? null) ? $input['confirm'] : '';
$length = strlen($password);
if ($length < 8 || $length > 72) {
    throw new ValidationError('Enter a password of 8–72 characters.', 'password');
}
if (!hash_equals($password, $confirm)) {
    throw new ValidationError('The passwords do not match.', 'confirm');
}

$pdo = db();
$pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
    ->execute([password_hash($password, PASSWORD_DEFAULT), $state['user_id']]);
$pdo->prepare('DELETE FROM login_attempts WHERE identifier IN (?, ?)')
    ->execute([$state['username'], 'activation:' . $state['username']]);
log_activity($state['user_id'], $state['patient_id'], 'account_activate');

unset($_SESSION['activation']);
session_regenerate_id(true);

json_response(['activated' => true, 'username' => $state['username']]);
