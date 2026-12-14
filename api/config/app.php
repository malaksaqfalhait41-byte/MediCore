<?php
declare(strict_types=1);

// Exposes the sample account pickers used on the login and activation pages.
// Set to false for any deployment that holds real records.
const DEMO_MODE = true;

const APP_TIMEZONE = 'Asia/Hebron';
const SESSION_NAME = 'medicore_session';
const SESSION_IDLE_SECONDS = 1800;

const LOGIN_MAX_FAILURES = 5;
const LOGIN_WINDOW_MINUTES = 15;

const ACTIVATION_WINDOW_SECONDS = 600;

const ADMIN_DISPLAY_NAME = 'MediCore administrator';
const ROLES = ['patient', 'doctor', 'admin'];

// Remembers only the role chosen on the login page. Never holds a password or session id.
const ROLE_COOKIE = 'medicore_role';
const ROLE_COOKIE_DAYS = 30;

const UPLOAD_DIR = __DIR__ . '/../../uploads';
const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
// Allowed attachment types: real MIME type => accepted file extensions.
const UPLOAD_TYPES = [
    'application/pdf' => ['pdf'],
    'image/jpeg' => ['jpg', 'jpeg'],
    'image/png' => ['png'],
];

const DOCTOR_SPECIALTIES = [
    'Cardiology', 'Dermatology', 'Emergency Medicine', 'Family Medicine', 'Gastroenterology', 'General Surgery',
    'Internal Medicine', 'Neurology', 'Obstetrics and Gynecology', 'Ophthalmology', 'Orthopedics', 'Pediatrics',
    'Psychiatry', 'Radiology',
];
