<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';
require __DIR__ . '/../helpers/records.php';

// GET : facilities for the record editor and the signed-in doctor, who is always
// recorded as the responsible clinician.
require_method('GET');
$user = require_role('doctor');

$f = facility_sql('h');
$facilities = fetch_rows(
    "SELECT h.id, $f AS label FROM hospitals h
      WHERE h.network_code IS NOT NULL OR h.id = ?
      ORDER BY h.network_code IS NULL, FIELD(h.network_code, 'RAF','NNU','PMC','IAH','MEZ','BJG'), h.id",
    [$user['doctor_hospital_id']]
);

json_response([
    'facilities' => $facilities,
    'doctor' => ['id' => (int) $user['doctor_id'], 'name' => $user['doctor_name']],
    'defaultFacilityId' => (int) $user['doctor_hospital_id'],
]);
