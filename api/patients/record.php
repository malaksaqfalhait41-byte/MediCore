<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';
require __DIR__ . '/../helpers/records.php';

// GET ?id=MC-DEMO-014 : full health record.
// Doctors may open any record; citizens their own and verified children's records.
require_method('GET');
$user = require_login();
$patient = authorize_patient($user, valid_health_id($_GET['id'] ?? ''));

log_activity((int) $user['id'], (int) $patient['id'], 'record_view');

json_response(['patient' => patient_record($patient, $user['role'])]);
