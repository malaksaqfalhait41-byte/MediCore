<?php
declare(strict_types=1);

// Shared setup for every endpoint: errors stay in the server log, responses are JSON.
ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

require_once __DIR__ . '/../config/app.php';
require_once __DIR__ . '/../config/db.php';
require_once __DIR__ . '/response.php';
require_once __DIR__ . '/validation.php';
require_once __DIR__ . '/auth.php';

date_default_timezone_set(APP_TIMEZONE);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
header('Cache-Control: no-store');

set_error_handler(static function (int $severity, string $message, string $file, int $line): bool {
    if (!(error_reporting() & $severity)) {
        return false;
    }
    throw new ErrorException($message, 0, $severity, $file, $line);
});

set_exception_handler(static function (Throwable $error): void {
    if ($error instanceof ValidationError) {
        $body = ['error' => $error->getMessage()];
        if ($error->field !== null) {
            $body['field'] = $error->field;
        }
        http_response_code(422);
        echo json_encode($body, JSON_UNESCAPED_UNICODE);
        return;
    }
    error_log('MediCore API: ' . $error::class . ': ' . $error->getMessage() . ' in ' . $error->getFile() . ':' . $error->getLine());
    if (!headers_sent()) {
        http_response_code($error instanceof PDOException ? 503 : 500);
    }
    echo json_encode(['error' => 'The server could not complete the request. Try again later.']);
});

start_session();
