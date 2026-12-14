<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';

// POST : the signed-in citizen confirms the guardian relationship with their linked children.
require_method('POST');
$user = require_role('patient');

$pdo = db();
$links = $pdo->prepare(
    'SELECT c.health_id AS id, c.full_name AS name
       FROM guardian_links g JOIN patients c ON c.id = g.child_patient_id
      WHERE g.guardian_patient_id = ? ORDER BY c.birth_date'
);
$links->execute([$user['patient_id']]);
$children = $links->fetchAll();
if (!$children) {
    json_error('No child records are linked to this account.', 404);
}

$pdo->prepare('UPDATE guardian_links SET verified_at = UTC_TIMESTAMP() WHERE guardian_patient_id = ? AND verified_at IS NULL')
    ->execute([$user['patient_id']]);
log_activity((int) $user['id'], (int) $user['patient_id'], 'guardian_verify');

json_response(['verified' => true, 'children' => $children]);
