<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';

// GET : specialties accepted by doctor registration.
require_method('GET');

header('Cache-Control: public, max-age=300');
json_response(['specialties' => DOCTOR_SPECIALTIES]);
