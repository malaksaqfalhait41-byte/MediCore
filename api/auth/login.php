<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';
require __DIR__ . '/../helpers/preferences.php';

require_method('POST');
$input = read_json_body();

$role = $input['role'] ?? '';
$identifier = strtolower(clean_text($input['identifier'] ?? ''));
$password = is_string($input['password'] ?? null) ? $input['password'] : '';

$errors = [];
if (!in_array($role, ROLES, true)) {
    $errors['role'] = 'Choose a role.';
}
if ($identifier === '' || mb_strlen($identifier) > 254) {
    $errors['identifier'] = 'Enter your email or username.';
}
if ($password === '' || strlen($password) > 72) {
    $errors['password'] = 'Enter your password.';
}
if (array_key_exists('remember', $input) && !is_bool($input['remember'])) {
    $errors['remember'] = 'Choose whether to remember the role.';
}
if ($errors) {
    json_error('Complete the highlighted fields.', 422, ['fields' => $errors]);
}

$pdo = db();
$ip = client_ip();

$recent = $pdo->prepare(
    'SELECT COUNT(*) FROM login_attempts
      WHERE (identifier = ? OR ip_address = ?) AND attempted_at > (UTC_TIMESTAMP() - INTERVAL ? MINUTE)'
);
$recent->execute([$identifier, $ip, LOGIN_WINDOW_MINUTES]);
if ((int) $recent->fetchColumn() >= LOGIN_MAX_FAILURES * 4) {
    json_error('Too many sign-in attempts. Wait a few minutes and try again.', 429);
}
$byAccount = $pdo->prepare(
    'SELECT COUNT(*) FROM login_attempts WHERE identifier = ? AND attempted_at > (UTC_TIMESTAMP() - INTERVAL ? MINUTE)'
);
$byAccount->execute([$identifier, LOGIN_WINDOW_MINUTES]);
if ((int) $byAccount->fetchColumn() >= LOGIN_MAX_FAILURES) {
    json_error('Too many sign-in attempts. Wait a few minutes and try again.', 429);
}

$stmt = $pdo->prepare(
    'SELECT u.id, u.role, u.password_hash, u.is_active, d.approval_status, p.id AS patient_id
       FROM users u
       LEFT JOIN doctors d ON d.user_id = u.id
       LEFT JOIN patients p ON p.user_id = u.id
      WHERE u.username = ? OR u.email = ?
      LIMIT 1'
);
$stmt->execute([$identifier, $identifier]);
$user = $stmt->fetch();

// Verify against a dummy hash when the account is unknown so timing does not reveal it.
$hash = $user['password_hash'] ?? '$2y$10$.CIv0yhIo3XG90pFmBCNmedT9cX.fRr90wz5fNFvUAolr0CCzay2u';
$valid = password_verify($password, $hash) && $user && $user['password_hash'] !== null;

if (!$valid || !$user['is_active'] || $user['role'] !== $role
    || ($role === 'patient' && !$user['patient_id'])) {
    $pdo->prepare('INSERT INTO login_attempts (identifier, ip_address, attempted_at) VALUES (?, ?, UTC_TIMESTAMP())')
        ->execute([$identifier, $ip]);
    json_error('Those details do not match the selected role.', 401);
}

if ($role === 'doctor' && $user['approval_status'] === 'rejected') {
    json_error('Your doctor registration was not approved.', 403);
}
if ($role === 'doctor' && $user['approval_status'] !== 'approved') {
    json_error('Your doctor registration is waiting for approval.', 403);
}

if (password_needs_rehash($user['password_hash'], PASSWORD_DEFAULT)) {
    $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
        ->execute([password_hash($password, PASSWORD_DEFAULT), $user['id']]);
}
$pdo->prepare('DELETE FROM login_attempts WHERE identifier = ?')->execute([$identifier]);
$pdo->prepare('UPDATE users SET last_login_at = UTC_TIMESTAMP() WHERE id = ?')->execute([$user['id']]);

login_session($user);
if (array_key_exists('remember', $input)) {
    remember_role($input['remember'] ? $role : null);
}
$current = current_user();
log_activity((int) $user['id'], $current['patient_id'] ?? null, 'login');

json_response([
    'user' => [
        'username' => $current['username'],
        'role' => $current['role'],
        'name' => $current['name'],
    ],
]);
