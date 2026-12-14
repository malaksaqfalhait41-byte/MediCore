<?php
declare(strict_types=1);

final class ValidationError extends RuntimeException
{
    public function __construct(string $message, public readonly ?string $field = null)
    {
        parent::__construct($message);
    }
}

function read_json_body(): array
{
    $type = $_SERVER['CONTENT_TYPE'] ?? '';
    if (stripos($type, 'application/json') !== 0) {
        json_error('Send the request body as JSON.', 415);
    }
    $raw = file_get_contents('php://input', false, null, 0, 65536);
    if ($raw === false || $raw === '') {
        return [];
    }
    try {
        $data = json_decode($raw, true, 16, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        json_error('The request body is not valid JSON.', 400);
    }
    if (!is_array($data)) {
        json_error('The request body must be a JSON object.', 400);
    }
    return $data;
}

function clean_text(mixed $value): string
{
    if (!is_string($value) && !is_int($value) && !is_float($value)) {
        return '';
    }
    $text = trim((string) $value);
    // Drop control characters except tab and newline.
    return preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $text) ?? '';
}

function required_text(array $input, string $field, int $max = 400, int $min = 1): string
{
    $value = clean_text($input[$field] ?? '');
    if ($value === '') {
        throw new ValidationError('This field is required.', $field);
    }
    $length = mb_strlen($value);
    if ($length < $min || $length > $max) {
        throw new ValidationError("Enter between $min and $max characters.", $field);
    }
    return $value;
}

function optional_text(array $input, string $field, int $max = 400): ?string
{
    $value = clean_text($input[$field] ?? '');
    if ($value === '') {
        return null;
    }
    if (mb_strlen($value) > $max) {
        throw new ValidationError("Enter at most $max characters.", $field);
    }
    return $value;
}

function valid_date(mixed $value, string $field): string
{
    $value = clean_text($value);
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value);
    if (!$date || $date->format('Y-m-d') !== $value || $value < '1900-01-01' || $value > '2100-12-31') {
        throw new ValidationError('Enter a valid date.', $field);
    }
    return $value;
}

function valid_time(mixed $value, string $field): string
{
    $value = clean_text($value);
    if (!preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $value)) {
        throw new ValidationError('Enter a valid time.', $field);
    }
    return $value;
}

function valid_int(mixed $value, string $field, int $min = 1, int $max = PHP_INT_MAX): int
{
    $int = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => $min, 'max_range' => $max]]);
    if ($int === false) {
        throw new ValidationError('Choose a valid value.', $field);
    }
    return $int;
}

function valid_choice(mixed $value, array $choices, string $field): string
{
    $value = is_string($value) ? $value : '';
    if (!in_array($value, $choices, true)) {
        throw new ValidationError('Choose a valid option.', $field);
    }
    return $value;
}

function valid_health_id(mixed $value): string
{
    $value = is_string($value) ? strtoupper(trim($value)) : '';
    if (!preg_match('/^MC-[A-Z0-9]{2,8}-\d{3,6}$/', $value)) {
        json_error('Enter a valid Health ID.', 422, ['field' => 'patientId']);
    }
    return $value;
}

function today(): string
{
    return (new DateTimeImmutable('now', new DateTimeZone(APP_TIMEZONE)))->format('Y-m-d');
}

function client_ip(): string
{
    return substr((string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown'), 0, 45);
}
