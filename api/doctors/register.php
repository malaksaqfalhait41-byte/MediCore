<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';

// POST { name, email, governorate, hospitalId } : public doctor registration request.
// The account stays inactive and pending until an administrator approves it and sets a password.
require_method('POST');
$input = read_json_body();

$name = required_text($input, 'name', 100, 2);
$email = strtolower(clean_text($input['email'] ?? ''));
if ($email === '' || strlen($email) > 254 || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    throw new ValidationError('Enter a valid email address.', 'email');
}
$governorate = required_text($input, 'governorate', 80);
$hospitalRef = clean_text($input['hospitalId'] ?? '');

$pdo = db();
$hospital = $pdo->prepare('SELECT id FROM hospitals WHERE ref_code = ? AND governorate_en = ?');
$hospital->execute([$hospitalRef, $governorate]);
$hospitalId = $hospital->fetchColumn();
if ($hospitalId === false) {
    throw new ValidationError('Select a hospital in the chosen governorate.', 'hospitalId');
}

$taken = $pdo->prepare('SELECT 1 FROM users WHERE email = ? OR username = ?');
$taken->execute([$email, $email]);
if ($taken->fetchColumn()) {
    json_error('A registration already exists for this email.', 409, ['field' => 'email']);
}

$pdo->beginTransaction();
try {
    $pdo->prepare("INSERT INTO users (username, email, password_hash, role, is_active) VALUES (?, ?, NULL, 'doctor', 0)")
        ->execute([$email, $email]);
    $userId = (int) $pdo->lastInsertId();
    $pdo->prepare("INSERT INTO doctors (user_id, full_name, hospital_id, approval_status) VALUES (?, ?, ?, 'pending')")
        ->execute([$userId, $name, $hospitalId]);
    log_activity($userId, null, 'doctor_register');
    $pdo->commit();
} catch (PDOException $error) {
    $pdo->rollBack();
    // A parallel request may have taken the email between the check and the insert.
    if ($error->getCode() === '23000') {
        json_error('A registration already exists for this email.', 409, ['field' => 'email']);
    }
    throw $error;
}

json_response(['registered' => true, 'status' => 'pending'], 201);
