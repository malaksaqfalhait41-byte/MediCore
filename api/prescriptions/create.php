<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';
require __DIR__ . '/../helpers/clinical.php';

// POST { patientId, fields } : doctors only.
handle_clinical_create('prescription');
