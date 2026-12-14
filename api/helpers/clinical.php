<?php
declare(strict_types=1);

require_once __DIR__ . '/records.php';

// Shared create handler for clinical entries. Only approved doctors reach it.

/**
 * A facility a doctor may record against: any hospital in the MediCore network,
 * or the doctor's own hospital when it is outside the network.
 */
function allowed_facility(array $fields, string $field, array $user): int
{
    $id = valid_int($fields[$field] ?? null, $field);
    $stmt = db()->prepare('SELECT 1 FROM hospitals WHERE id = ? AND (network_code IS NOT NULL OR id = ?)');
    $stmt->execute([$id, $user['doctor_hospital_id']]);
    if (!$stmt->fetchColumn()) {
        throw new ValidationError('Choose a facility in the MediCore network.', $field);
    }
    return $id;
}

/** A clinical event date: not before birth and not in the future. */
function event_date(array $fields, array $patient, string $field = 'date'): string
{
    $date = valid_date($fields[$field] ?? '', $field);
    if ($date < $patient['birth_date']) {
        throw new ValidationError('The date cannot be before the patient’s date of birth.', $field);
    }
    if ($date > today()) {
        throw new ValidationError('The date cannot be in the future.', $field);
    }
    return $date;
}

/**
 * Validates the submitted fields for one entry type.
 * The responsible doctor is always the signed-in doctor; a doctor value sent by the client is ignored.
 * Returns [table, column => value map, entry date].
 */
function clinical_definition(string $type, array $fields, array $patient, array $user): array
{
    $doctorId = (int) $user['doctor_id'];
    switch ($type) {
        case 'visit':
            $date = event_date($fields, $patient);
            return ['visits', [
                'doctor_id' => $doctorId,
                'hospital_id' => allowed_facility($fields, 'facility', $user),
                'visit_date' => $date,
                'visit_type' => required_text($fields, 'type', 120),
                'department' => required_text($fields, 'department', 120),
                'diagnosis' => required_text($fields, 'diagnosis'),
                'treatment' => required_text($fields, 'treatment'),
                'medications' => optional_text($fields, 'medications'),
                'follow_up' => optional_text($fields, 'followUp'),
            ], $date];

        case 'diagnosis':
            $date = event_date($fields, $patient);
            return ['diagnoses', [
                'doctor_id' => $doctorId,
                'hospital_id' => allowed_facility($fields, 'facility', $user),
                'diagnosis' => required_text($fields, 'diagnosis'),
                'diagnosed_on' => $date,
            ], $date];

        case 'prescription':
            $date = event_date($fields, $patient);
            return ['prescriptions', [
                'doctor_id' => $doctorId,
                'hospital_id' => allowed_facility($fields, 'facility', $user),
                'medication' => required_text($fields, 'medication'),
                'dosage' => required_text($fields, 'dosage'),
                'frequency' => required_text($fields, 'frequency'),
                'prescribed_on' => $date,
                'status' => 'Active',
            ], $date];

        case 'lab':
            $date = event_date($fields, $patient);
            return ['lab_results', [
                'doctor_id' => $doctorId,
                'hospital_id' => allowed_facility($fields, 'facility', $user),
                'test_name' => required_text($fields, 'test'),
                'test_date' => $date,
                'report' => required_text($fields, 'report'),
                'status' => 'Reviewed',
            ], $date];

        case 'report':
            $date = event_date($fields, $patient);
            return ['medical_reports', [
                'doctor_id' => $doctorId,
                'hospital_id' => allowed_facility($fields, 'facility', $user),
                'title' => required_text($fields, 'test'),
                'summary' => required_text($fields, 'report'),
                'report_date' => $date,
            ], $date];

        case 'referral':
            $date = event_date($fields, $patient);
            $from = allowed_facility($fields, 'from', $user);
            $to = allowed_facility($fields, 'to', $user);
            if ($from === $to) {
                throw new ValidationError('Choose two different facilities.', 'to');
            }
            return ['referrals', [
                'doctor_id' => $doctorId,
                'from_hospital_id' => $from,
                'to_hospital_id' => $to,
                'referral_date' => $date,
                'reason' => required_text($fields, 'reason'),
                'status' => 'Awaiting review',
            ], $date];

        case 'appointment':
            $date = valid_date($fields['date'] ?? '', 'date');
            $time = valid_time($fields['time'] ?? '', 'time');
            $now = new DateTimeImmutable('now', new DateTimeZone(APP_TIMEZONE));
            if ($date . ' ' . $time < $now->format('Y-m-d H:i')) {
                throw new ValidationError('Choose a date and time that has not passed.', 'date');
            }
            return ['appointments', [
                'doctor_id' => $doctorId,
                'hospital_id' => allowed_facility($fields, 'facility', $user),
                'appointment_date' => $date,
                'appointment_time' => $time . ':00',
                'appointment_type' => required_text($fields, 'type'),
                'department' => required_text($fields, 'department'),
                'status' => 'Confirmed',
            ], $date];

        case 'note':
            $date = event_date($fields, $patient);
            return ['medical_notes', [
                'doctor_id' => $doctorId,
                'hospital_id' => allowed_facility($fields, 'facility', $user),
                'note' => required_text($fields, 'note'),
                'note_date' => $date,
                'visibility' => valid_choice($fields['visibility'] ?? '', ['clinical', 'citizen'], 'visibility'),
            ], $date];

        case 'allergy':
            $date = event_date($fields, $patient);
            return ['allergies', [
                'doctor_id' => $doctorId,
                'hospital_id' => allowed_facility($fields, 'facility', $user),
                'allergy' => required_text($fields, 'allergy'),
                'recorded_on' => $date,
            ], $date];

        case 'chronic':
            $date = event_date($fields, $patient);
            return ['chronic_conditions', [
                'doctor_id' => $doctorId,
                'hospital_id' => allowed_facility($fields, 'facility', $user),
                'condition_name' => required_text($fields, 'condition'),
                'recorded_on' => $date,
            ], $date];

        case 'vaccination':
            $date = event_date($fields, $patient);
            return ['vaccinations', [
                'doctor_id' => $doctorId,
                'hospital_id' => allowed_facility($fields, 'facility', $user),
                'vaccine_name' => required_text($fields, 'name'),
                'vaccination_date' => $date,
            ], $date];
    }
    throw new LogicException('Unknown entry type ' . $type);
}

/** Handles POST { patientId, fields: {...} } for one entry type and responds with 201. */
function handle_clinical_create(string $type): never
{
    require_method('POST');
    $user = require_role('doctor');
    $input = read_json_body();
    $patient = authorize_patient($user, valid_health_id($input['patientId'] ?? ''));
    $fields = is_array($input['fields'] ?? null) ? $input['fields'] : [];

    [$table, $values, $entryDate] = clinical_definition($type, $fields, $patient, $user);
    $values = ['patient_id' => (int) $patient['id']] + $values + ['created_by' => (int) $user['id']];

    // Table and column names come from the fixed definitions above, never from input.
    $columns = implode(', ', array_keys($values));
    $placeholders = implode(', ', array_fill(0, count($values), '?'));

    $pdo = db();
    $pdo->beginTransaction();
    try {
        $pdo->prepare("INSERT INTO $table ($columns) VALUES ($placeholders)")->execute(array_values($values));
        $id = (int) $pdo->lastInsertId();
        log_activity((int) $user['id'], (int) $patient['id'], $type, $id, $entryDate);
        $pdo->commit();
    } catch (Throwable $error) {
        $pdo->rollBack();
        throw $error;
    }

    json_response(['saved' => true, 'type' => $type, 'id' => $id], 201);
}
