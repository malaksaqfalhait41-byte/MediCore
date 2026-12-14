<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';

require_method('GET');
$user = require_login();

$response = [
    'user' => [
        'username' => $user['username'],
        'role' => $user['role'],
        'name' => $user['name'],
    ],
];

if ($user['role'] === 'doctor') {
    $response['doctor'] = [
        'id' => (int) $user['doctor_id'],
        'name' => $user['doctor_name'],
        'specialty' => $user['specialty'],
    ];
} else {
    $response['patient'] = ['id' => $user['health_id'], 'name' => $user['patient_name']];
    $stmt = db()->prepare(
        'SELECT c.health_id AS id, c.full_name AS name, g.verified_at
           FROM guardian_links g
           JOIN patients c ON c.id = g.child_patient_id
          WHERE g.guardian_patient_id = ?
          ORDER BY c.birth_date'
    );
    $stmt->execute([$user['patient_id']]);
    $links = $stmt->fetchAll();
    $verified = $links && !in_array(null, array_column($links, 'verified_at'), true);
    $response['guardian'] = [
        'verified' => $verified,
        // Children are named only after the relationship has been verified.
        'linked' => count($links),
        'children' => $verified ? array_map(fn ($row) => ['id' => $row['id'], 'name' => $row['name']], $links) : [],
    ];
}

json_response($response);
