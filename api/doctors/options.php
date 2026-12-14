<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';
require __DIR__ . '/../helpers/records.php';

// GET : facilities and clinicians that can be chosen in the record editor.
require_method('GET');
$user = require_role('doctor');

$f = facility_sql('h');
$facilities = fetch_rows(
    "SELECT h.id, $f AS label FROM hospitals h WHERE h.network_code IS NOT NULL ORDER BY FIELD(h.network_code, 'RAF','NNU','PMC','IAH','MEZ','BJG'), h.id",
    []
);
$doctors = fetch_rows(
    "SELECT d.id, d.full_name AS name FROM doctors d WHERE d.approval_status = 'approved' ORDER BY d.code IS NULL, d.code, d.id",
    []
);

json_response([
    'facilities' => $facilities,
    'doctors' => $doctors,
    'currentDoctorId' => (int) $user['doctor_id'],
]);
