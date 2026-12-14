<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';

// GET : sample citizens offered on the activation page (demo mode only).
require_method('GET');
if (!DEMO_MODE) {
    json_error('Not found.', 404);
}

$rows = db()->query(
    "SELECT u.username, p.full_name AS name, p.national_id AS nationalId, p.birth_date AS birthDate, p.phone
       FROM patients p JOIN users u ON u.id = p.user_id
      WHERE u.role = 'patient' AND u.is_active = 1
      ORDER BY u.id"
)->fetchAll();

json_response(['accounts' => $rows]);
