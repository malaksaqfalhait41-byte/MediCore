<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';
require __DIR__ . '/../helpers/preferences.php';

// GET  : the role remembered in the preference cookie, or null.
// POST { remember: bool, role? } : sets or clears the cookie.
require_method('GET', 'POST');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = read_json_body();
    if (!is_bool($input['remember'] ?? null)) {
        throw new ValidationError('Choose whether to remember the role.', 'remember');
    }
    $role = null;
    if ($input['remember']) {
        $role = valid_choice($input['role'] ?? '', ROLES, 'role');
    }
    remember_role($role);
}

json_response(['role' => remembered_role(), 'remember' => remembered_role() !== null]);
