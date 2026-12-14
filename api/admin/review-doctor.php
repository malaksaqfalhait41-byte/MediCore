<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';

// POST { doctorId, decision: "approve" | "reject" } : decides a pending registration. Admins only.
require_method('POST');
$admin = require_role('admin');
$input = read_json_body();

$doctorId = valid_int($input['doctorId'] ?? null, 'doctorId');
$decision = valid_choice($input['decision'] ?? '', ['approve', 'reject'], 'decision');
$status = $decision === 'approve' ? 'approved' : 'rejected';

$pdo = db();
$pdo->beginTransaction();
try {
    $stmt = $pdo->prepare('SELECT id, user_id, approval_status FROM doctors WHERE id = ? FOR UPDATE');
    $stmt->execute([$doctorId]);
    $doctor = $stmt->fetch();
    if (!$doctor) {
        $pdo->rollBack();
        json_error('No doctor registration matches this id.', 404);
    }
    if ($doctor['approval_status'] !== 'pending') {
        $pdo->rollBack();
        json_error('This registration has already been reviewed.', 409);
    }
    $pdo->prepare(
        'UPDATE doctors SET approval_status = ?, approved_at = IF(? = \'approved\', UTC_TIMESTAMP(), NULL),
                            reviewed_by = ?, reviewed_at = UTC_TIMESTAMP()
          WHERE id = ?'
    )->execute([$status, $status, $admin['id'], $doctorId]);
    log_activity((int) $admin['id'], null, 'doctor_' . $decision, $doctorId);
    $pdo->commit();
} catch (Throwable $error) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    throw $error;
}

json_response(['doctorId' => $doctorId, 'status' => $status]);
