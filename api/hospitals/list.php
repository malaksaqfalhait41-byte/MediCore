<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';

// GET : public hospital directory used by the home page and doctor registration.
require_method('GET');

$rows = db()->query(
    'SELECT ref_code AS id, name_en, name_ar, governorate_en, governorate_ar, type_en, type_ar,
            provider_en, provider_ar, beds, source_note
       FROM hospitals ORDER BY id'
)->fetchAll();

header('Cache-Control: public, max-age=300');
json_response($rows);
