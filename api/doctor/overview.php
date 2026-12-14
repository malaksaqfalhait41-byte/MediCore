<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';
require __DIR__ . '/../helpers/records.php';

// GET : data for the doctor workspace overview, schedules and clinical lists.
require_method('GET');
require_role('doctor');

$f = facility_sql('h');

$totalPatients = (int) db()->query('SELECT COUNT(*) FROM patients')->fetchColumn();

$recentVisits = finish_entries(fetch_rows(
    "SELECT CONCAT('V', v.id) AS id, p.health_id AS patientId, p.full_name AS patientName,
            v.visit_date AS date, v.visit_type AS type, $f AS facility, v.created_by
       FROM visits v JOIN patients p ON p.id = v.patient_id JOIN hospitals h ON h.id = v.hospital_id
      ORDER BY v.visit_date DESC, v.id DESC LIMIT 4",
    []
), 'visit');

$appointments = appointment_rows("a.status <> 'Completed'", []);
$referrals = referral_rows('1 = 1', []);

$prescriptions = finish_entries(fetch_rows(
    "SELECT CONCAT('RX', x.id) AS id, p.health_id AS patientId, p.full_name AS patientName,
            x.medication, x.prescribed_on AS date, x.status, d.full_name AS doctor, x.created_by
       FROM prescriptions x JOIN patients p ON p.id = x.patient_id JOIN doctors d ON d.id = x.doctor_id
      ORDER BY x.prescribed_on DESC, x.id DESC LIMIT 100",
    []
), 'prescription');

$labs = finish_entries(fetch_rows(
    "SELECT CONCAT('L', x.id) AS id, p.health_id AS patientId, p.full_name AS patientName,
            x.test_name AS test, x.test_date AS date, x.status, $f AS facility, x.created_by
       FROM lab_results x JOIN patients p ON p.id = x.patient_id JOIN hospitals h ON h.id = x.hospital_id
      ORDER BY x.test_date DESC, x.id DESC LIMIT 100",
    []
), 'lab');

$conditionAlerts = array_map(static fn (array $row): array => [
    'patientId' => $row['patientId'],
    'patientName' => $row['patientName'],
    'conditions' => explode("\x1F", $row['conditions']),
], fetch_rows(
    "SELECT p.health_id AS patientId, p.full_name AS patientName,
            GROUP_CONCAT(DISTINCT c.condition_name ORDER BY c.id SEPARATOR '\x1F') AS conditions
       FROM chronic_conditions c JOIN patients p ON p.id = c.patient_id
      GROUP BY p.id ORDER BY p.id",
    []
));

$activity = fetch_rows(
    "SELECT a.action AS type, p.health_id AS patientId, p.full_name AS patientName, a.entry_date AS date
       FROM activity_log a JOIN patients p ON p.id = a.patient_id
      WHERE a.action IN ('visit','diagnosis','note','prescription','lab','referral','appointment','allergy','chronic','vaccination','report')
      ORDER BY a.id DESC LIMIT 5",
    []
);

json_response([
    'totalPatients' => $totalPatients,
    'recentVisits' => $recentVisits,
    'appointments' => $appointments,
    'referrals' => $referrals,
    'prescriptions' => $prescriptions,
    'labs' => $labs,
    'conditionAlerts' => $conditionAlerts,
    'activity' => $activity,
]);
