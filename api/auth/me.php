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
    $stmt = db()->prepare(
        'SELECT h.id, COALESCE(h.network_name, h.name_en) AS name, h.name_ar AS nameAr,
                COALESCE(h.city, h.governorate_en) AS city, IF(h.city IS NULL, h.governorate_ar, NULL) AS cityAr
           FROM hospitals h WHERE h.id = ?'
    );
    $stmt->execute([$user['doctor_hospital_id']]);
    $hospital = $stmt->fetch();
    $response['doctor'] = [
        'id' => (int) $user['doctor_id'],
        'name' => $user['doctor_name'],
        'specialty' => $user['specialty'],
        'hospital' => $hospital ? ['id' => (int) $hospital['id']] + $hospital : null,
    ];
} elseif ($user['role'] === 'patient') {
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
