<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';
require __DIR__ . '/../helpers/activation.php';

// POST { code } : step 2 of citizen account activation.
require_method('POST');
$input = read_json_body();
$state = activation_state('identity');

$code = clean_text($input['code'] ?? '');
if (!preg_match('/^\d{6}$/', $code)) {
    throw new ValidationError('Enter the 6-digit verification code.', 'code');
}

$key = 'activation:' . $state['username'];
activation_throttle($key);

$stmt = db()->prepare(
    'SELECT id, code_hash FROM activation_codes
      WHERE patient_id = ? AND expires_at > UTC_TIMESTAMP() ORDER BY id DESC LIMIT 5'
);
$stmt->execute([$state['patient_id']]);
$matched = null;
foreach ($stmt->fetchAll() as $row) {
    if (password_verify($code, $row['code_hash'])) {
        $matched = (int) $row['id'];
        break;
    }
}
if ($matched === null) {
    activation_failure($key);
    json_error('The verification code is not correct.', 422, ['field' => 'code']);
}

db()->prepare('UPDATE activation_codes SET used_at = UTC_TIMESTAMP() WHERE id = ?')->execute([$matched]);
$_SESSION['activation']['step'] = 'phone';
$_SESSION['activation']['expires'] = time() + ACTIVATION_WINDOW_SECONDS;

json_response(['verified' => true]);
