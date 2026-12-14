-- MediCore database schema
-- MariaDB 10.4+ / MySQL 8.0+

DROP DATABASE IF EXISTS medicore;
CREATE DATABASE medicore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE medicore;

SET NAMES utf8mb4;

-- Facilities in the West Bank hospital directory. Rows with a network_code
-- belong to the MediCore care network and can be used in clinical records.
CREATE TABLE hospitals (
    id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
    ref_code       VARCHAR(10)  NOT NULL,
    network_code   CHAR(3)      NULL,
    name_en        VARCHAR(150) NOT NULL,
    name_ar        VARCHAR(150) NOT NULL,
    network_name   VARCHAR(150) NULL,
    short_name     VARCHAR(100) NULL,
    city           VARCHAR(80)  NULL,
    governorate_en VARCHAR(80)  NOT NULL,
    governorate_ar VARCHAR(80)  NOT NULL,
    type_en        VARCHAR(40)  NOT NULL,
    type_ar        VARCHAR(40)  NOT NULL,
    provider_en    VARCHAR(40)  NOT NULL,
    provider_ar    VARCHAR(60)  NOT NULL,
    beds           SMALLINT UNSIGNED NULL,
    source_note    VARCHAR(255) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_hospitals_ref (ref_code),
    UNIQUE KEY uq_hospitals_network (network_code),
    KEY idx_hospitals_governorate (governorate_en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Login accounts. A NULL password_hash means the account exists but has not
-- been activated yet.
CREATE TABLE users (
    id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
    username      VARCHAR(254) NOT NULL,
    email         VARCHAR(254) NOT NULL,
    password_hash VARCHAR(255) NULL,
    role          ENUM('patient','doctor','admin') NOT NULL,
    is_active     TINYINT(1)   NOT NULL DEFAULT 1,
    last_login_at DATETIME     NULL,
    created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_username (username),
    UNIQUE KEY uq_users_email (email),
    KEY idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE login_attempts (
    id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
    identifier   VARCHAR(254) NOT NULL,
    ip_address   VARCHAR(45)  NOT NULL,
    attempted_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_login_attempts_lookup (identifier, attempted_at),
    KEY idx_login_attempts_ip (ip_address, attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Citizen health records. A record exists from birth; user_id is set once the
-- citizen has an account.
CREATE TABLE patients (
    id                       INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id                  INT UNSIGNED NULL,
    health_id                VARCHAR(20)  NOT NULL,
    national_id              CHAR(9)      NOT NULL,
    full_name                VARCHAR(120) NOT NULL,
    name_ar                  VARCHAR(120) NULL,
    birth_date               DATE         NOT NULL,
    gender                   ENUM('Male','Female') NOT NULL,
    blood_type               VARCHAR(3)   NULL,
    city                     VARCHAR(80)  NOT NULL,
    birth_city               VARCHAR(80)  NULL,
    phone                    VARCHAR(20)  NOT NULL,
    contact_email            VARCHAR(254) NULL,
    emergency_contact        VARCHAR(254) NULL,
    hospital_id              INT UNSIGNED NOT NULL,
    status                   ENUM('Follow-up','Referral sent','Reviewed') NOT NULL DEFAULT 'Reviewed',
    history_summary          TEXT         NULL,
    family_history_collected TINYINT(1)   NOT NULL DEFAULT 0,
    created_at               DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_patients_health_id (health_id),
    UNIQUE KEY uq_patients_national_id (national_id),
    UNIQUE KEY uq_patients_user (user_id),
    KEY idx_patients_name (full_name),
    KEY idx_patients_status (status),
    CONSTRAINT fk_patients_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_patients_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE doctors (
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id         INT UNSIGNED NULL,
    code            VARCHAR(10)  NULL,
    full_name       VARCHAR(120) NOT NULL,
    specialty       VARCHAR(80)  NULL,
    hospital_id     INT UNSIGNED NOT NULL,
    approval_status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
    approved_at     DATETIME     NULL,
    reviewed_by     INT UNSIGNED NULL,
    reviewed_at     DATETIME     NULL,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_doctors_user (user_id),
    UNIQUE KEY uq_doctors_code (code),
    KEY idx_doctors_status (approval_status),
    CONSTRAINT fk_doctors_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_doctors_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id),
    CONSTRAINT fk_doctors_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A parent or legal guardian who may open a child's record once verified.
CREATE TABLE guardian_links (
    id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
    guardian_patient_id INT UNSIGNED NOT NULL,
    child_patient_id    INT UNSIGNED NOT NULL,
    relationship        ENUM('Father','Mother','Legal guardian') NOT NULL,
    verified_at         DATETIME     NULL,
    created_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_guardian_pair (guardian_patient_id, child_patient_id),
    KEY idx_guardian_child (child_patient_id),
    CONSTRAINT fk_guardian_parent FOREIGN KEY (guardian_patient_id) REFERENCES patients (id) ON DELETE CASCADE,
    CONSTRAINT fk_guardian_child FOREIGN KEY (child_patient_id) REFERENCES patients (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One-time phone codes used during citizen account activation.
CREATE TABLE activation_codes (
    id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
    patient_id INT UNSIGNED NOT NULL,
    code_hash  VARCHAR(255) NOT NULL,
    expires_at DATETIME     NOT NULL,
    used_at    DATETIME     NULL,
    created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_activation_patient (patient_id, used_at),
    CONSTRAINT fk_activation_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Clinical records. created_by is NULL for records imported from earlier
-- systems and holds the doctor's user id for entries added in MediCore.

CREATE TABLE visits (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    patient_id  INT UNSIGNED NOT NULL,
    doctor_id   INT UNSIGNED NOT NULL,
    hospital_id INT UNSIGNED NOT NULL,
    visit_date  DATE         NOT NULL,
    visit_type  VARCHAR(120) NOT NULL,
    department  VARCHAR(120) NULL,
    diagnosis   VARCHAR(400) NOT NULL,
    treatment   TEXT         NOT NULL,
    medications VARCHAR(400) NULL,
    follow_up   TEXT         NULL,
    created_by  INT UNSIGNED NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_visits_patient (patient_id, visit_date),
    KEY idx_visits_date (visit_date),
    CONSTRAINT fk_visits_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE,
    CONSTRAINT fk_visits_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id),
    CONSTRAINT fk_visits_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id),
    CONSTRAINT fk_visits_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE diagnoses (
    id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
    patient_id     INT UNSIGNED NOT NULL,
    doctor_id      INT UNSIGNED NOT NULL,
    hospital_id    INT UNSIGNED NOT NULL,
    diagnosis      VARCHAR(400) NOT NULL,
    diagnosed_on   DATE         NOT NULL,
    created_by     INT UNSIGNED NULL,
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_diagnoses_patient (patient_id, diagnosed_on),
    CONSTRAINT fk_diagnoses_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE,
    CONSTRAINT fk_diagnoses_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id),
    CONSTRAINT fk_diagnoses_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id),
    CONSTRAINT fk_diagnoses_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE prescriptions (
    id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
    patient_id    INT UNSIGNED NOT NULL,
    doctor_id     INT UNSIGNED NOT NULL,
    hospital_id   INT UNSIGNED NOT NULL,
    medication    VARCHAR(400) NOT NULL,
    dosage        VARCHAR(400) NOT NULL,
    frequency     VARCHAR(400) NOT NULL,
    prescribed_on DATE         NOT NULL,
    status        ENUM('Active','Completed','Stopped') NOT NULL DEFAULT 'Active',
    created_by    INT UNSIGNED NULL,
    created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_prescriptions_patient (patient_id, prescribed_on),
    KEY idx_prescriptions_status (status),
    CONSTRAINT fk_prescriptions_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE,
    CONSTRAINT fk_prescriptions_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id),
    CONSTRAINT fk_prescriptions_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id),
    CONSTRAINT fk_prescriptions_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE lab_results (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    patient_id  INT UNSIGNED NOT NULL,
    doctor_id   INT UNSIGNED NOT NULL,
    hospital_id INT UNSIGNED NOT NULL,
    test_name   VARCHAR(400) NOT NULL,
    test_date   DATE         NOT NULL,
    status      ENUM('Pending','Reviewed') NOT NULL DEFAULT 'Pending',
    report      TEXT         NULL,
    created_by  INT UNSIGNED NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_labs_patient (patient_id, test_date),
    CONSTRAINT fk_labs_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE,
    CONSTRAINT fk_labs_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id),
    CONSTRAINT fk_labs_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id),
    CONSTRAINT fk_labs_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE medical_reports (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    patient_id  INT UNSIGNED NOT NULL,
    doctor_id   INT UNSIGNED NOT NULL,
    hospital_id INT UNSIGNED NOT NULL,
    title       VARCHAR(400) NOT NULL,
    summary     TEXT         NOT NULL,
    report_date DATE         NOT NULL,
    created_by  INT UNSIGNED NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_reports_patient (patient_id, report_date),
    CONSTRAINT fk_reports_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE,
    CONSTRAINT fk_reports_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id),
    CONSTRAINT fk_reports_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id),
    CONSTRAINT fk_reports_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE referrals (
    id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
    patient_id       INT UNSIGNED NOT NULL,
    doctor_id        INT UNSIGNED NOT NULL,
    from_hospital_id INT UNSIGNED NOT NULL,
    to_hospital_id   INT UNSIGNED NOT NULL,
    referral_date    DATE         NOT NULL,
    reason           TEXT         NOT NULL,
    status           ENUM('Awaiting review','Received','Completed') NOT NULL DEFAULT 'Awaiting review',
    created_by       INT UNSIGNED NULL,
    created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_referrals_patient (patient_id, referral_date),
    KEY idx_referrals_to (to_hospital_id, status),
    CONSTRAINT fk_referrals_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE,
    CONSTRAINT fk_referrals_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id),
    CONSTRAINT fk_referrals_from FOREIGN KEY (from_hospital_id) REFERENCES hospitals (id),
    CONSTRAINT fk_referrals_to FOREIGN KEY (to_hospital_id) REFERENCES hospitals (id),
    CONSTRAINT fk_referrals_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT chk_referrals_hospitals CHECK (from_hospital_id <> to_hospital_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE appointments (
    id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
    patient_id       INT UNSIGNED NOT NULL,
    doctor_id        INT UNSIGNED NOT NULL,
    hospital_id      INT UNSIGNED NOT NULL,
    appointment_date DATE         NOT NULL,
    appointment_time TIME         NOT NULL,
    appointment_type VARCHAR(400) NOT NULL,
    department       VARCHAR(400) NULL,
    status           ENUM('Pending','Confirmed','Completed','Cancelled') NOT NULL DEFAULT 'Confirmed',
    created_by       INT UNSIGNED NULL,
    created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_appointments_patient (patient_id, appointment_date),
    KEY idx_appointments_schedule (appointment_date, appointment_time),
    KEY idx_appointments_status (status),
    CONSTRAINT fk_appointments_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE,
    CONSTRAINT fk_appointments_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id),
    CONSTRAINT fk_appointments_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id),
    CONSTRAINT fk_appointments_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Allergies and chronic conditions may come from an earlier summary (no
-- doctor or date) or be documented by a doctor in MediCore.
CREATE TABLE allergies (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    patient_id  INT UNSIGNED NOT NULL,
    allergy     VARCHAR(400) NOT NULL,
    doctor_id   INT UNSIGNED NULL,
    hospital_id INT UNSIGNED NULL,
    recorded_on DATE         NULL,
    created_by  INT UNSIGNED NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_allergies_patient (patient_id),
    CONSTRAINT fk_allergies_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE,
    CONSTRAINT fk_allergies_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id),
    CONSTRAINT fk_allergies_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id),
    CONSTRAINT fk_allergies_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE chronic_conditions (
    id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
    patient_id     INT UNSIGNED NOT NULL,
    condition_name VARCHAR(400) NOT NULL,
    doctor_id      INT UNSIGNED NULL,
    hospital_id    INT UNSIGNED NULL,
    recorded_on    DATE         NULL,
    created_by     INT UNSIGNED NULL,
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_conditions_patient (patient_id),
    CONSTRAINT fk_conditions_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE,
    CONSTRAINT fk_conditions_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id),
    CONSTRAINT fk_conditions_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id),
    CONSTRAINT fk_conditions_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- location holds the place name for vaccinations given outside the network.
CREATE TABLE vaccinations (
    id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
    patient_id       INT UNSIGNED NOT NULL,
    vaccine_name     VARCHAR(400) NOT NULL,
    vaccination_date DATE         NOT NULL,
    doctor_id        INT UNSIGNED NULL,
    hospital_id      INT UNSIGNED NULL,
    location         VARCHAR(120) NULL,
    created_by       INT UNSIGNED NULL,
    created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_vaccinations_patient (patient_id, vaccination_date),
    CONSTRAINT fk_vaccinations_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE,
    CONSTRAINT fk_vaccinations_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id),
    CONSTRAINT fk_vaccinations_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id),
    CONSTRAINT fk_vaccinations_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- visibility 'clinical' notes are never sent to the citizen.
CREATE TABLE medical_notes (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    patient_id  INT UNSIGNED NOT NULL,
    doctor_id   INT UNSIGNED NULL,
    hospital_id INT UNSIGNED NULL,
    note        TEXT         NOT NULL,
    note_date   DATE         NULL,
    visibility  ENUM('clinical','citizen') NOT NULL DEFAULT 'clinical',
    created_by  INT UNSIGNED NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_notes_patient (patient_id, visibility),
    CONSTRAINT fk_notes_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE,
    CONSTRAINT fk_notes_doctor FOREIGN KEY (doctor_id) REFERENCES doctors (id),
    CONSTRAINT fk_notes_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id),
    CONSTRAINT fk_notes_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- People in a patient's family tree. relative_key is either another
-- patient's health ID or a key for a relative without a MediCore record.
-- ancestor_slot: 0 father, 1 mother, 2/3 paternal grandparents,
-- 4/5 maternal grandparents; NULL for siblings, children and others.
CREATE TABLE family_relatives (
    id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
    patient_id    INT UNSIGNED NOT NULL,
    relative_key  VARCHAR(40)  NOT NULL,
    ancestor_slot TINYINT UNSIGNED NULL,
    role          VARCHAR(40)  NULL,
    branch        ENUM('Paternal','Maternal','Immediate family') NULL,
    sort_order    TINYINT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uq_family_relative (patient_id, relative_key),
    UNIQUE KEY uq_family_slot (patient_id, ancestor_slot),
    CONSTRAINT fk_family_relatives_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE,
    CONSTRAINT chk_family_slot CHECK (ancestor_slot IS NULL OR ancestor_slot <= 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE family_history (
    id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
    patient_id        INT UNSIGNED NOT NULL,
    relative_key      VARCHAR(40)  NOT NULL,
    condition_name    VARCHAR(80)  NOT NULL,
    age_at_diagnosis  TINYINT UNSIGNED NULL,
    is_verified       TINYINT(1)   NOT NULL DEFAULT 0,
    is_hereditary     TINYINT(1)   NOT NULL DEFAULT 0,
    updated_by        INT UNSIGNED NULL,
    created_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_family_condition (patient_id, relative_key, condition_name),
    CONSTRAINT fk_family_history_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE,
    CONSTRAINT fk_family_history_user FOREIGN KEY (updated_by) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT chk_family_age CHECK (age_at_diagnosis IS NULL OR age_at_diagnosis <= 125)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Files attached to a lab result or a medical report. Files live in the
-- uploads folder under a random stored_name; original_name is for display only.
CREATE TABLE attachments (
    id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
    patient_id       INT UNSIGNED NOT NULL,
    lab_result_id    INT UNSIGNED NULL,
    report_id        INT UNSIGNED NULL,
    original_name    VARCHAR(255) NOT NULL,
    stored_name      CHAR(36)     NOT NULL,
    mime_type        VARCHAR(50)  NOT NULL,
    size_bytes       INT UNSIGNED NOT NULL,
    uploaded_by      INT UNSIGNED NULL,
    created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_attachments_stored (stored_name),
    KEY idx_attachments_patient (patient_id),
    KEY idx_attachments_lab (lab_result_id),
    KEY idx_attachments_report (report_id),
    CONSTRAINT fk_attachments_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE,
    CONSTRAINT fk_attachments_lab FOREIGN KEY (lab_result_id) REFERENCES lab_results (id) ON DELETE CASCADE,
    CONSTRAINT fk_attachments_report FOREIGN KEY (report_id) REFERENCES medical_reports (id) ON DELETE CASCADE,
    CONSTRAINT fk_attachments_user FOREIGN KEY (uploaded_by) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT chk_attachments_target CHECK ((lab_result_id IS NULL) <> (report_id IS NULL))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Audit trail of record views and clinical changes.
CREATE TABLE activity_log (
    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id     INT UNSIGNED NULL,
    patient_id  INT UNSIGNED NULL,
    action      VARCHAR(30)  NOT NULL,
    record_id   INT UNSIGNED NULL,
    entry_date  DATE         NULL,
    ip_address  VARCHAR(45)  NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_activity_created (created_at),
    KEY idx_activity_patient (patient_id),
    KEY idx_activity_action (action),
    CONSTRAINT fk_activity_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_activity_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
