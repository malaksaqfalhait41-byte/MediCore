<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';

require_method('GET');
if (!DEMO_MODE) {
    json_error('Not found.', 404);
}

// Sample sign-in accounts listed on the login page. Passwords are never returned.
$stmt = db()->prepare(
    "SELECT u.username, u.role, COALESCE(p.full_name, d.full_name, ?) AS name
       FROM users u
       LEFT JOIN patients p ON p.user_id = u.id
       LEFT JOIN doctors d ON d.user_id = u.id
      WHERE u.is_active = 1 AND u.email LIKE '%@medicore.example'
        AND (u.role IN ('patient', 'admin') OR d.approval_status = 'approved')
      ORDER BY FIELD(u.role, 'doctor', 'patient', 'admin'), u.id"
);
$stmt->execute([ADMIN_DISPLAY_NAME]);
$rows = $stmt->fetchAll();

json_response(['accounts' => $rows]);
