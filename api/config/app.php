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
