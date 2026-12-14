<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';

// POST multipart/form-data { patientId, recordType: "lab" | "report", recordId, file } : doctors only.
// Attaches a PDF, JPG or PNG of up to 5 MB to a lab result or medical report.
require_method('POST');
$user = require_role('doctor');

// When the body is larger than post_max_size PHP discards it, leaving $_FILES and $_POST empty.
if (!$_FILES && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
    json_error('The file is larger than 5 MB.', 413, ['field' => 'file']);
}

$patient = authorize_patient($user, valid_health_id($_POST['patientId'] ?? ''));
$recordType = valid_choice($_POST['recordType'] ?? '', ['lab', 'report'], 'recordType');
$recordId = valid_int($_POST['recordId'] ?? null, 'recordId');

$table = $recordType === 'lab' ? 'lab_results' : 'medical_reports';
$owned = db()->prepare("SELECT 1 FROM $table WHERE id = ? AND patient_id = ?");
$owned->execute([$recordId, $patient['id']]);
if (!$owned->fetchColumn()) {
    json_error('No matching record was found for this patient.', 404, ['field' => 'recordId']);
}

$file = $_FILES['file'] ?? null;
if (!is_array($file) || !is_string($file['name'] ?? null) || !is_string($file['tmp_name'] ?? null)) {
    throw new ValidationError('Choose one file to attach.', 'file');
}
switch ($file['error']) {
    case UPLOAD_ERR_OK:
        break;
    case UPLOAD_ERR_INI_SIZE:
    case UPLOAD_ERR_FORM_SIZE:
        json_error('The file is larger than 5 MB.', 413, ['field' => 'file']);
    case UPLOAD_ERR_NO_FILE:
        throw new ValidationError('Choose one file to attach.', 'file');
    default:
        error_log('MediCore upload error code ' . $file['error']);
        json_error('The file could not be uploaded. Try again.', 500);
}
if (!is_uploaded_file($file['tmp_name'])) {
    json_error('The file could not be uploaded. Try again.', 400);
}

$size = (int) $file['size'];
if ($size <= 0) {
    throw new ValidationError('The file is empty.', 'file');
}
if ($size > UPLOAD_MAX_BYTES) {
    json_error('The file is larger than 5 MB.', 413, ['field' => 'file']);
}

$originalName = mb_substr(clean_text(basename(str_replace('\\', '/', $file['name']))), 0, 255);
$extension = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));

// The type comes from the file contents, not from the browser or the file name.
$mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
if (!isset(UPLOAD_TYPES[$mime]) || !in_array($extension, UPLOAD_TYPES[$mime], true)) {
    json_error('Attach a PDF, JPG or PNG file.', 415, ['field' => 'file']);
}

if (!is_dir(UPLOAD_DIR) || !is_writable(UPLOAD_DIR)) {
    error_log('MediCore upload folder is missing or not writable: ' . UPLOAD_DIR);
    json_error('The file could not be uploaded. Try again.', 500);
}
$storedName = bin2hex(random_bytes(16)) . '.' . UPLOAD_TYPES[$mime][0];
$target = UPLOAD_DIR . '/' . $storedName;
if (!move_uploaded_file($file['tmp_name'], $target)) {
    json_error('The file could not be uploaded. Try again.', 500);
}
chmod($target, 0640);

try {
    db()->prepare(
        'INSERT INTO attachments (patient_id, lab_result_id, report_id, original_name, stored_name, mime_type, size_bytes, uploaded_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )->execute([
        $patient['id'],
        $recordType === 'lab' ? $recordId : null,
        $recordType === 'report' ? $recordId : null,
        $originalName,
        $storedName,
        $mime,
        $size,
        $user['id'],
    ]);
    $id = (int) db()->lastInsertId();
    log_activity((int) $user['id'], (int) $patient['id'], 'attachment', $id);
} catch (Throwable $error) {
    // Never leave a stored file without its database row.
    @unlink($target);
    throw $error;
}

json_response(['attachment' => ['id' => $id, 'name' => $originalName, 'mime' => $mime, 'size' => $size]], 201);
