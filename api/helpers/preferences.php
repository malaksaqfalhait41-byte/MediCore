<?php
declare(strict_types=1);

// Role preference cookie used by "Remember me" on the login page.

function remembered_role(): ?string
{
    $role = $_COOKIE[ROLE_COOKIE] ?? null;
    return is_string($role) && in_array($role, ROLES, true) ? $role : null;
}

function remember_role(?string $role): void
{
    $options = [
        'path' => '/',
        'secure' => (($_SERVER['HTTPS'] ?? '') !== '' && $_SERVER['HTTPS'] !== 'off'),
        'httponly' => true,
        'samesite' => 'Strict',
    ];
    if ($role !== null && in_array($role, ROLES, true)) {
        setcookie(ROLE_COOKIE, $role, ['expires' => time() + ROLE_COOKIE_DAYS * 86400] + $options);
        $_COOKIE[ROLE_COOKIE] = $role;
    } else {
        setcookie(ROLE_COOKIE, '', ['expires' => time() - 3600] + $options);
        unset($_COOKIE[ROLE_COOKIE]);
    }
}
