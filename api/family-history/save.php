<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';
require __DIR__ . '/../helpers/records.php';

// POST { patientId, id?, relative, condition, age, verified, hereditary } : doctors only.
// Creates an entry, or updates one when id is given. Responds with the updated family block.
require_method('POST');
$user = require_role('doctor');
$input = read_json_body();
$patient = authorize_patient($user, valid_health_id($input['patientId'] ?? ''));
$pid = (int) $patient['id'];

$relativeIds = array_column(family_relatives($pid), 'id');
$relative = valid_choice($input['relative'] ?? '', $relativeIds, 'relative');
$condition = valid_choice($input['condition'] ?? '', FAMILY_CONDITIONS, 'condition');
$age = ($input['age'] ?? null) === null || $input['age'] === '' ? null : valid_int($input['age'], 'age', 0, 125);
if (!is_bool($input['verified'] ?? null) || !is_bool($input['hereditary'] ?? null)) {
    throw new ValidationError('Choose the verification status and hereditary relevance.', 'verified');
}
$entryId = ($input['id'] ?? null) === null ? null : valid_int($input['id'], 'id');

$pdo = db();
$duplicate = $pdo->prepare(
    'SELECT id FROM family_history WHERE patient_id = ? AND relative_key = ? AND condition_name = ? AND id <> ?'
);
$duplicate->execute([$pid, $relative, $condition, $entryId ?? 0]);
if ($duplicate->fetchColumn()) {
    json_error('This relative and condition are already recorded. Edit the existing entry.', 409);
}

$pdo->beginTransaction();
try {
    if ($entryId !== null) {
        $stmt = $pdo->prepare(
            'UPDATE family_history SET relative_key = ?, condition_name = ?, age_at_diagnosis = ?, is_verified = ?, is_hereditary = ?, updated_by = ?
              WHERE id = ? AND patient_id = ?'
        );
        $stmt->execute([$relative, $condition, $age, (int) $input['verified'], (int) $input['hereditary'], $user['id'], $entryId, $pid]);
        $exists = $pdo->prepare('SELECT 1 FROM family_history WHERE id = ? AND patient_id = ?');
        $exists->execute([$entryId, $pid]);
        if (!$exists->fetchColumn()) {
            $pdo->rollBack();
            json_error('This family history entry does not exist.', 404);
        }
    } else {
        $pdo->prepare(
            'INSERT INTO family_history (patient_id, relative_key, condition_name, age_at_diagnosis, is_verified, is_hereditary, updated_by)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        )->execute([$pid, $relative, $condition, $age, (int) $input['verified'], (int) $input['hereditary'], $user['id']]);
        $entryId = (int) $pdo->lastInsertId();
    }
    $pdo->prepare('UPDATE patients SET family_history_collected = 1 WHERE id = ?')->execute([$pid]);
    log_activity((int) $user['id'], $pid, 'family_history', $entryId);
    $pdo->commit();
} catch (Throwable $error) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    throw $error;
}

json_response(['saved' => true, 'family' => family_block($pid, true, 'doctor')]);
