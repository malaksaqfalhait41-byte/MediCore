<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';

require_method('POST');

$user = current_user();
if ($user !== null) {
    log_activity((int) $user['id'], $user['patient_id'] ?? null, 'logout');
}
end_session();

json_response(['signedOut' => true]);
