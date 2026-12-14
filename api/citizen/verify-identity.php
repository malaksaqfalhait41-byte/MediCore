<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';
require __DIR__ . '/../helpers/activation.php';

// POST { username, nationalId, birthDate } : step 1 of citizen account activation.
require_method('POST');
$input = read_json_body();

$username = strtolower(clean_text($input['username'] ?? ''));
$nationalId = clean_text($input['nationalId'] ?? '');
if ($username === '' || mb_strlen($username) > 254) {
    throw new ValidationError('Choose a citizen.', 'username');
}
if (!preg_match('/^\d{9}$/', $nationalId)) {
    throw new ValidationError('Enter the 9-digit National ID.', 'nationalId');
}
$birthDate = valid_date($input['birthDate'] ?? '', 'birthDate');

$key = 'activation:' . $username;
activation_throttle($key);

$stmt = db()->prepare(
    "SELECT u.id AS user_id, p.id AS patient_id, p.phone
       FROM users u JOIN patients p ON p.user_id = u.id
      WHERE u.username = ? AND u.role = 'patient' AND u.is_active = 1 AND p.national_id = ? AND p.birth_date = ?"
);
$stmt->execute([$username, $nationalId, $birthDate]);
$match = $stmt->fetch();
if (!$match) {
    activation_failure($key);
    json_error('These identity details do not match a citizen record.', 422);
}

session_regenerate_id(true);
$_SESSION['activation'] = [
    'user_id' => (int) $match['user_id'],
    'patient_id' => (int) $match['patient_id'],
    'username' => $username,
    'step' => 'identity',
    'expires' => time() + ACTIVATION_WINDOW_SECONDS,
];

// Only the last digits are returned so the page can say where the code was sent.
json_response(['verified' => true, 'phoneHint' => '•••-•••-' . substr($match['phone'], -4)]);
