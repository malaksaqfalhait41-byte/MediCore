<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';
require __DIR__ . '/../helpers/records.php';

// GET : doctor registrations waiting for review, and the most recent decisions. Admins only.
require_method('GET');
require_role('admin');

$f = facility_sql('h');
$columns = "SELECT d.id, d.full_name AS name, u.email, d.specialty, $f AS hospital,
                   d.approval_status AS status, d.created_at AS registeredAt, d.reviewed_at AS reviewedAt
              FROM doctors d
              JOIN users u ON u.id = d.user_id
              JOIN hospitals h ON h.id = d.hospital_id";

$pending = fetch_rows("$columns WHERE d.approval_status = 'pending' ORDER BY d.created_at, d.id", []);
$reviewed = fetch_rows("$columns WHERE d.reviewed_at IS NOT NULL ORDER BY d.reviewed_at DESC, d.id DESC LIMIT 50", []);

json_response(['pending' => $pending, 'reviewed' => $reviewed]);
