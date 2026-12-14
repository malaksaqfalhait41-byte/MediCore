<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';

require_method('GET');
if (!DEMO_MODE) {
    json_error('Not found.', 404);
}

// Sample sign-in accounts listed on the login page. Passwords are never returned.
$rows = db()->query(
    "SELECT u.username, u.role, COALESCE(p.full_name, d.full_name) AS name
       FROM users u
       LEFT JOIN patients p ON p.user_id = u.id
       LEFT JOIN doctors d ON d.user_id = u.id
      WHERE u.is_active = 1 AND u.email LIKE '%@medicore.example'
        AND (u.role = 'patient' OR d.approval_status = 'approved')
      ORDER BY u.role = 'patient', u.id"
)->fetchAll();

json_response(['accounts' => $rows]);
