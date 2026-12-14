<?php
declare(strict_types=1);

function start_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.use_trans_sid', '0');
    session_name(SESSION_NAME);
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => (($_SERVER['HTTPS'] ?? '') !== '' && $_SERVER['HTTPS'] !== 'off'),
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
    session_start();

    if (isset($_SESSION['user_id'])) {
        $idle = time() - (int) ($_SESSION['last_seen'] ?? 0);
        if ($idle > SESSION_IDLE_SECONDS) {
            end_session();
            session_start();
        } else {
            $_SESSION['last_seen'] = time();
        }
    }
}

function end_session(): void
{
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires' => time() - 3600,
            'path' => $params['path'],
            'secure' => $params['secure'],
            'httponly' => true,
            'samesite' => 'Strict',
        ]);
    }
    session_destroy();
}

function login_session(array $user): void
{
    session_regenerate_id(true);
    $_SESSION = [
        'user_id' => (int) $user['id'],
        'role' => $user['role'],
        'last_seen' => time(),
    ];
}

/**
 * Loads the signed-in user with their patient or doctor profile.
 * Returns null when nobody is signed in or the account was disabled.
 */
function current_user(): ?array
{
    static $cached = false;
    if ($cached !== false) {
        return $cached;
    }
    $cached = null;
    if (!isset($_SESSION['user_id'])) {
        return null;
    }
    $stmt = db()->prepare(
        'SELECT u.id, u.username, u.email, u.role, u.is_active,
                p.id AS patient_id, p.health_id, p.full_name AS patient_name,
                d.id AS doctor_id, d.full_name AS doctor_name, d.approval_status, d.specialty,
                d.hospital_id AS doctor_hospital_id
           FROM users u
           LEFT JOIN patients p ON p.user_id = u.id
           LEFT JOIN doctors d ON d.user_id = u.id
          WHERE u.id = ?'
    );
    $stmt->execute([$_SESSION['user_id']]);
    $user = $stmt->fetch();
    if (!$user || !$user['is_active'] || $user['role'] !== $_SESSION['role']
        || ($user['role'] === 'patient' && !$user['patient_id'])
        || ($user['role'] === 'doctor' && $user['approval_status'] !== 'approved')) {
        end_session();
        return null;
    }
    $user['name'] = match ($user['role']) {
        'doctor' => $user['doctor_name'],
        'patient' => $user['patient_name'],
        default => ADMIN_DISPLAY_NAME,
    };
    $cached = $user;
    return $user;
}

function require_login(): array
{
    $user = current_user();
    if ($user === null) {
        json_error('Sign in to continue.', 401);
    }
    return $user;
}

function require_role(string $role): array
{
    $user = require_login();
    if ($user['role'] !== $role) {
        json_error('You do not have permission to do this.', 403);
    }
    return $user;
}

/**
 * Finds a patient by Health ID and checks the signed-in user may read the record:
 * doctors may open any record, citizens their own and their verified children's.
 */
function authorize_patient(array $user, string $healthId): array
{
    $stmt = db()->prepare('SELECT id, health_id, full_name, birth_date FROM patients WHERE health_id = ?');
    $stmt->execute([$healthId]);
    $patient = $stmt->fetch();

    if ($user['role'] === 'doctor') {
        if (!$patient) {
            json_error('No record matches this Health ID.', 404);
        }
        return $patient;
    }

    // Citizens get the same 403 for missing and unrelated records so IDs cannot be probed.
    if (!$patient) {
        json_error('You do not have access to this record.', 403);
    }
    if ((int) $patient['id'] === (int) $user['patient_id']) {
        return $patient;
    }
    $stmt = db()->prepare(
        'SELECT 1 FROM guardian_links
          WHERE guardian_patient_id = ? AND child_patient_id = ? AND verified_at IS NOT NULL'
    );
    $stmt->execute([$user['patient_id'], $patient['id']]);
    if (!$stmt->fetchColumn()) {
        json_error('You do not have access to this record.', 403);
    }
    return $patient;
}

function log_activity(?int $userId, ?int $patientId, string $action, ?int $recordId = null, ?string $entryDate = null): void
{
    db()->prepare(
        'INSERT INTO activity_log (user_id, patient_id, action, record_id, entry_date, ip_address) VALUES (?, ?, ?, ?, ?, ?)'
    )->execute([$userId, $patientId, $action, $recordId, $entryDate, client_ip()]);
}
