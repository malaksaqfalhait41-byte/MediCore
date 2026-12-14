<?php
declare(strict_types=1);

// Builds patient records in the shape the dashboards render.

const NO_ALLERGIES = 'No allergies documented in the demo record';

const FAMILY_CONDITIONS = [
    'Type 2 diabetes', 'Coronary artery disease', 'Hypertension', 'Beta thalassemia',
    'Sickle cell disease', 'Colorectal cancer', 'Breast cancer', 'Familial hypercholesterolemia',
];

const FAMILY_ROLES = [
    ['Father', 'Paternal'], ['Mother', 'Maternal'],
    ['Paternal grandfather', 'Paternal'], ['Paternal grandmother', 'Paternal'],
    ['Maternal grandfather', 'Maternal'], ['Maternal grandmother', 'Maternal'],
];

// Free-text fields per entry type; the browser shows them verbatim instead of translating them.
const ENTERED_FIELDS = [
    'visit' => ['type', 'department', 'diagnosis', 'treatment', 'medications', 'followUp'],
    'diagnosis' => ['diagnosis'],
    'note' => ['note'],
    'prescription' => ['medication', 'dosage', 'frequency'],
    'lab' => ['test', 'report'],
    'report' => ['test', 'report'],
    'referral' => ['reason'],
    'appointment' => ['type', 'department'],
    'allergy' => ['allergy'],
    'chronic' => ['condition'],
    'vaccination' => ['name'],
];

function facility_sql(string $alias): string
{
    return "CONCAT(COALESCE($alias.network_name, $alias.name_en), ' · ', $alias.governorate_en)";
}

function fetch_rows(string $sql, array $params): array
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return $stmt->fetchAll();
}

/** Marks entries added through MediCore and removes internal columns. */
function finish_entries(array $rows, string $type): array
{
    return array_map(static function (array $row) use ($type): array {
        if ($row['created_by'] !== null) {
            $row['enteredFields'] = ENTERED_FIELDS[$type];
        }
        unset($row['created_by']);
        foreach ($row as $key => $value) {
            if ($value === null) {
                unset($row[$key]);
            }
        }
        return $row;
    }, $rows);
}

function patient_record(array $patientRow, string $viewerRole): array
{
    $pid = (int) $patientRow['id'];
    $f = facility_sql('h');

    $p = fetch_rows(
        "SELECT p.*, $f AS facility FROM patients p JOIN hospitals h ON h.id = p.hospital_id WHERE p.id = ?",
        [$pid]
    )[0];
    $healthId = $p['health_id'];

    $visits = finish_entries(fetch_rows(
        "SELECT CONCAT('V', v.id) AS id, p.health_id AS patientId, v.visit_date AS date, v.visit_type AS type,
                v.department, v.diagnosis, v.treatment, v.medications, v.follow_up AS followUp,
                d.full_name AS doctor, $f AS facility, v.created_by
           FROM visits v JOIN doctors d ON d.id = v.doctor_id JOIN hospitals h ON h.id = v.hospital_id
           JOIN patients p ON p.id = v.patient_id
          WHERE v.patient_id = ? ORDER BY v.visit_date DESC, v.id DESC",
        [$pid]
    ), 'visit');

    $diagnoses = finish_entries(fetch_rows(
        "SELECT CONCAT('DX', x.id) AS id, x.diagnosis, x.diagnosed_on AS date, d.full_name AS doctor, $f AS facility, x.created_by
           FROM diagnoses x JOIN doctors d ON d.id = x.doctor_id JOIN hospitals h ON h.id = x.hospital_id
          WHERE x.patient_id = ? ORDER BY x.diagnosed_on, x.id",
        [$pid]
    ), 'diagnosis');

    $prescriptions = finish_entries(fetch_rows(
        "SELECT CONCAT('RX', x.id) AS id, x.medication, x.dosage, x.frequency, x.prescribed_on AS date, x.status,
                d.full_name AS doctor, $f AS facility, x.created_by
           FROM prescriptions x JOIN doctors d ON d.id = x.doctor_id JOIN hospitals h ON h.id = x.hospital_id
          WHERE x.patient_id = ? ORDER BY x.prescribed_on, x.id",
        [$pid]
    ), 'prescription');

    $labs = finish_entries(fetch_rows(
        "SELECT CONCAT('L', x.id) AS id, x.test_name AS test, x.test_date AS date, x.status, x.report,
                d.full_name AS doctor, $f AS facility, x.created_by
           FROM lab_results x JOIN doctors d ON d.id = x.doctor_id JOIN hospitals h ON h.id = x.hospital_id
          WHERE x.patient_id = ? ORDER BY x.test_date, x.id",
        [$pid]
    ), 'lab');

    $reports = finish_entries(fetch_rows(
        "SELECT CONCAT('MR', x.id) AS id, x.title AS test, x.summary AS report, x.report_date AS date, 'Reviewed' AS status,
                d.full_name AS doctor, $f AS facility, x.created_by
           FROM medical_reports x JOIN doctors d ON d.id = x.doctor_id JOIN hospitals h ON h.id = x.hospital_id
          WHERE x.patient_id = ? ORDER BY x.report_date, x.id",
        [$pid]
    ), 'report');

    $attachments = attachments_by_record($pid);
    $labs = array_map(static fn (array $lab): array => $lab + ['attachments' => $attachments[$lab['id']] ?? []], $labs);
    $reports = array_map(static fn (array $report): array => $report + ['attachments' => $attachments[$report['id']] ?? []], $reports);

    // Clinical-team notes never leave the server for citizens.
    $noteFilter = $viewerRole === 'doctor' ? '' : "AND x.visibility = 'citizen'";
    $notes = finish_entries(fetch_rows(
        "SELECT CONCAT('N', x.id) AS id, x.note, x.note_date AS date, x.visibility,
                d.full_name AS doctor, IF(h.id IS NULL, NULL, $f) AS facility, x.created_by
           FROM medical_notes x LEFT JOIN doctors d ON d.id = x.doctor_id LEFT JOIN hospitals h ON h.id = x.hospital_id
          WHERE x.patient_id = ? $noteFilter ORDER BY x.note_date IS NOT NULL, x.note_date, x.id",
        [$pid]
    ), 'note');

    $allergyRows = fetch_rows(
        "SELECT CONCAT('AL', x.id) AS id, x.allergy, x.recorded_on AS date, d.full_name AS doctor,
                IF(h.id IS NULL, NULL, $f) AS facility, x.created_by
           FROM allergies x LEFT JOIN doctors d ON d.id = x.doctor_id LEFT JOIN hospitals h ON h.id = x.hospital_id
          WHERE x.patient_id = ? ORDER BY x.recorded_on IS NOT NULL, x.recorded_on, x.id",
        [$pid]
    );
    $conditionRows = fetch_rows(
        "SELECT CONCAT('CC', x.id) AS id, x.condition_name AS `condition`, x.recorded_on AS date, d.full_name AS doctor,
                IF(h.id IS NULL, NULL, $f) AS facility, x.created_by
           FROM chronic_conditions x LEFT JOIN doctors d ON d.id = x.doctor_id LEFT JOIN hospitals h ON h.id = x.hospital_id
          WHERE x.patient_id = ? ORDER BY x.recorded_on IS NOT NULL, x.recorded_on, x.id",
        [$pid]
    );
    $vaccinations = finish_entries(fetch_rows(
        "SELECT CONCAT('VX', x.id) AS id, x.vaccine_name AS name, x.vaccination_date AS date, d.full_name AS doctor,
                COALESCE(IF(h.id IS NULL, NULL, $f), x.location, 'Not recorded') AS facility, x.created_by
           FROM vaccinations x LEFT JOIN doctors d ON d.id = x.doctor_id LEFT JOIN hospitals h ON h.id = x.hospital_id
          WHERE x.patient_id = ? ORDER BY x.vaccination_date, x.id",
        [$pid]
    ), 'vaccination');

    $appointmentRows = patient_appointments($pid);
    $referrals = referral_rows('r.patient_id = ?', [$pid]);

    $allergies = array_values(array_unique(array_column($allergyRows, 'allergy')));
    $conditions = array_values(array_unique(array_column($conditionRows, 'condition')));

    // Dated entries documented by a clinician also appear on the timeline.
    $allergyEntries = finish_entries(array_values(array_filter($allergyRows, fn ($row) => $row['date'] !== null)), 'allergy');
    $conditionEntries = finish_entries(array_values(array_filter($conditionRows, fn ($row) => $row['date'] !== null)), 'chronic');

    return [
        'id' => $healthId,
        'healthId' => $healthId,
        'nationalId' => $p['national_id'],
        'name' => $p['full_name'],
        'nameAr' => $p['name_ar'],
        'birthDate' => $p['birth_date'],
        'gender' => $p['gender'],
        'bloodType' => $p['blood_type'],
        'city' => $p['city'],
        'birthCity' => $p['birth_city'] ?? 'Not recorded',
        'address' => $p['city'] . ' · Palestine (demo locality)',
        'phone' => $p['phone'],
        'contact' => $p['contact_email'] ?? 'Not recorded',
        'emergencyContact' => $p['emergency_contact'] ?? 'Not recorded',
        'facility' => $p['facility'],
        'status' => $p['status'],
        'history' => $p['history_summary'],
        'conditions' => $conditions,
        'allergies' => $allergies ?: [NO_ALLERGIES],
        'allergyEntries' => $allergyEntries,
        'conditionEntries' => $conditionEntries,
        'visits' => $visits,
        'diagnoses' => $diagnoses,
        'prescriptions' => $prescriptions,
        'labs' => $labs,
        'reports' => $reports,
        'notes' => $notes,
        'vaccinations' => $vaccinations,
        'appointments' => array_values(array_filter($appointmentRows, fn ($a) => $a['status'] !== 'Completed')),
        'previousAppointments' => array_values(array_filter($appointmentRows, fn ($a) => $a['status'] === 'Completed')),
        'referrals' => $referrals,
        'family' => family_block($pid, (bool) $p['family_history_collected'], $viewerRole),
    ];
}

function patient_appointments(int $pid): array
{
    return appointment_rows('a.patient_id = ?', [$pid]);
}

function appointment_rows(string $where, array $params): array
{
    $f = facility_sql('h');
    return finish_entries(fetch_rows(
        "SELECT CONCAT('A', a.id) AS id, p.health_id AS patientId, p.full_name AS patientName,
                a.appointment_date AS date, DATE_FORMAT(a.appointment_time, '%H:%i') AS time,
                a.appointment_type AS type, a.department, a.status, d.full_name AS doctor,
                $f AS facility, '" . APP_TIMEZONE . "' AS timeZone, a.created_by
           FROM appointments a JOIN patients p ON p.id = a.patient_id
           JOIN doctors d ON d.id = a.doctor_id JOIN hospitals h ON h.id = a.hospital_id
          WHERE $where ORDER BY a.appointment_date, a.appointment_time, a.id",
        $params
    ), 'appointment');
}

function referral_rows(string $where, array $params): array
{
    $from = facility_sql('hf');
    $to = facility_sql('ht');
    return finish_entries(fetch_rows(
        "SELECT CONCAT('R', r.id) AS id, p.health_id AS patientId, p.full_name AS patientName,
                r.referral_date AS date, r.reason, r.status, d.full_name AS doctor,
                $from AS `from`, $to AS `to`, r.created_by
           FROM referrals r JOIN patients p ON p.id = r.patient_id JOIN doctors d ON d.id = r.doctor_id
           JOIN hospitals hf ON hf.id = r.from_hospital_id JOIN hospitals ht ON ht.id = r.to_hospital_id
          WHERE $where ORDER BY r.referral_date DESC, r.id DESC",
        $params
    ), 'referral');
}

/** Relatives shown in the family tree: six ancestor slots, then other relatives. */
function family_relatives(int $pid): array
{
    $rows = fetch_rows(
        'SELECT relative_key, ancestor_slot, role, branch FROM family_relatives WHERE patient_id = ? ORDER BY sort_order, id',
        [$pid]
    );
    $slots = [];
    $others = [];
    foreach ($rows as $row) {
        if ($row['ancestor_slot'] !== null) {
            $slots[(int) $row['ancestor_slot']] = $row['relative_key'];
        } else {
            $others[] = ['id' => $row['relative_key'], 'role' => $row['role'], 'branch' => $row['branch'] ?? 'Immediate family', 'known' => true];
        }
    }
    $relatives = [];
    foreach (FAMILY_ROLES as $index => [$role, $branch]) {
        $relatives[] = [
            'id' => $slots[$index] ?? 'slot-' . $index,
            'known' => isset($slots[$index]),
            'role' => $role,
            'branch' => $branch,
        ];
    }
    return array_merge($relatives, $others);
}

function family_block(int $pid, bool $collected, string $viewerRole): array
{
    // Citizens only see clinically verified family history.
    $filter = $viewerRole === 'doctor' ? '' : 'AND is_verified = 1';
    $entries = array_map(static fn (array $row): array => [
        'id' => (string) $row['id'],
        'relative' => $row['relative_key'],
        'condition' => $row['condition_name'],
        'age' => $row['age_at_diagnosis'] === null ? null : (int) $row['age_at_diagnosis'],
        'verified' => (bool) $row['is_verified'],
        'hereditary' => (bool) $row['is_hereditary'],
    ], fetch_rows(
        "SELECT id, relative_key, condition_name, age_at_diagnosis, is_verified, is_hereditary
           FROM family_history WHERE patient_id = ? $filter ORDER BY id",
        [$pid]
    ));

    return [
        'collected' => $collected || $entries,
        'relatives' => family_relatives($pid),
        'entries' => $entries,
        'conditions' => FAMILY_CONDITIONS,
    ];
}

/** Attachments of a patient's lab results and reports, keyed by entry id (L1, MR2). */
function attachments_by_record(int $pid): array
{
    $grouped = [];
    foreach (fetch_rows(
        'SELECT id, lab_result_id, report_id, original_name, mime_type, size_bytes
           FROM attachments WHERE patient_id = ? ORDER BY id',
        [$pid]
    ) as $row) {
        $key = $row['lab_result_id'] !== null ? 'L' . $row['lab_result_id'] : 'MR' . $row['report_id'];
        $grouped[$key][] = [
            'id' => (int) $row['id'],
            'name' => $row['original_name'],
            'mime' => $row['mime_type'],
            'size' => (int) $row['size_bytes'],
        ];
    }
    return $grouped;
}
