<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';

// GET ?id= : streams an attachment. Same access rules as the health record:
// doctors, the patient who owns the record, or that patient's verified guardian.
require_method('GET');
$user = require_login();

$id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
if ($id === false) {
    json_error('Choose a valid attachment.', 422, ['field' => 'id']);
}

$stmt = db()->prepare(
    'SELECT a.id, a.original_name, a.stored_name, a.mime_type, a.size_bytes, p.health_id
       FROM attachments a JOIN patients p ON p.id = a.patient_id
      WHERE a.id = ?'
);
$stmt->execute([$id]);
$attachment = $stmt->fetch();
if (!$attachment) {
    // Citizens get the same answer for missing and unrelated files.
    json_error($user['role'] === 'doctor' ? 'This attachment does not exist.' : 'You do not have access to this record.', $user['role'] === 'doctor' ? 404 : 403);
}
$patient = authorize_patient($user, $attachment['health_id']);

$path = realpath(UPLOAD_DIR . '/' . $attachment['stored_name']);
$folder = realpath(UPLOAD_DIR);
if ($path === false || $folder === false || dirname($path) !== $folder || !is_file($path)) {
    error_log('MediCore attachment file missing: ' . $attachment['stored_name']);
    json_error('This attachment is no longer available.', 410);
}

log_activity((int) $user['id'], (int) $patient['id'], 'attachment_view', (int) $attachment['id']);

// Plain ASCII fallback plus the UTF-8 name for browsers that support it.
$name = $attachment['original_name'];
$fallback = preg_replace('/[^A-Za-z0-9._-]+/', '_', $name) ?: 'attachment';
header('Content-Type: ' . $attachment['mime_type']);
header('Content-Length: ' . filesize($path));
header('Content-Disposition: inline; filename="' . $fallback . '"; filename*=UTF-8\'\'' . rawurlencode($name));
header('Cache-Control: private, no-store');
if ($attachment['mime_type'] === 'application/pdf') {
    // The browser PDF viewer needs to run scripts of its own.
    header_remove('Content-Security-Policy');
} else {
    header("Content-Security-Policy: default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'");
}
readfile($path);
