<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';
require __DIR__ . '/../helpers/records.php';

// GET ?q=&status= : patient directory search for doctors.
require_method('GET');
require_role('doctor');

$query = mb_substr(clean_text($_GET['q'] ?? ''), 0, 100);
$status = clean_text($_GET['status'] ?? '');
if ($status !== '' && !in_array($status, ['Follow-up', 'Referral sent', 'Reviewed'], true)) {
    json_error('Choose a valid status.', 422, ['field' => 'status']);
}

$where = [];
$params = [];
foreach (array_slice(preg_split('/\s+/u', $query, -1, PREG_SPLIT_NO_EMPTY), 0, 6) as $term) {
    $like = '%' . addcslashes($term, '%_\\') . '%';
    $where[] = '(p.full_name LIKE ? OR p.name_ar LIKE ? OR p.health_id LIKE ? OR p.national_id LIKE ?)';
    array_push($params, $like, $like, $like, $like);
}
if ($status !== '') {
    $where[] = 'p.status = ?';
    $params[] = $status;
}

$f = facility_sql('h');
$rows = fetch_rows(
    "SELECT p.health_id AS id, p.health_id AS healthId, p.national_id AS nationalId, p.full_name AS name,
            p.name_ar AS nameAr, p.birth_date AS birthDate, p.status, $f AS facility,
            (SELECT MAX(v.visit_date) FROM visits v WHERE v.patient_id = p.id) AS lastVisit
       FROM patients p JOIN hospitals h ON h.id = p.hospital_id
      " . ($where ? 'WHERE ' . implode(' AND ', $where) : '') . "
      ORDER BY p.id LIMIT 100",
    $params
);

json_response(['patients' => $rows, 'count' => count($rows)]);
