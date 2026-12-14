# MediCore

MediCore is a unified, lifelong health record for Palestinian citizens, shared across the hospitals of a care network so that a patient's history follows them from birth onwards. Doctors record visits, diagnoses, prescriptions, lab results and more against a single Health ID, and citizens can view their own record and their children's records. It is a university project for the Web Programming course at An-Najah National University; all patients, clinicians and records in it are fictional.

## Features
ٍ
### Citizen / Patient

- Three-step account activation: identity check (National ID and date of birth), phone verification code, then a new password.
- Personal dashboard with personal information, recent medical updates and notifications such as pending lab results.
- Full medical record: visits, diagnoses, prescriptions, lab results, medical reports, vaccinations, allergies, chronic conditions, appointments and referrals.
- Lifelong health timeline and a visit history with search and filters.
- Verified family medical history.
- Guardian access: a parent confirms the relationship once, then opens their children's records.
- View attachments on lab results and reports, and download the full record as XML.
- Clinical-team notes are never sent to the citizen; only notes marked for the citizen are shown.

### Doctor

- Public registration form (name, email, specialty, governorate, hospital); the account stays pending until an admin approves it.
- Workspace overview: recent visits, medical alerts, recent activity, upcoming appointments, prescriptions, lab results and referrals.
- Patient directory search by name, National ID or Health ID, with a status filter.
- Open any patient record and add entries: visits, diagnoses, prescriptions, lab results, medical reports, notes, vaccinations, allergies, chronic conditions, appointments and referrals.
- Add and edit family history entries.
- Upload PDF, JPG or PNG attachments (up to 5 MB) to lab results and medical reports.
- Export a patient record as XML.

### Admin

- Admin console listing pending doctor registrations and recently reviewed ones.
- Approve or reject a registration; only approved doctors can sign in.

### General

- English and Arabic interface with right-to-left layout; the choice is saved in the browser.
- Role-based sign-in (patient, doctor, admin) with an optional "Remember me" for the selected role.
- Public home page with a directory of West Bank hospitals and the MediCore network.

## Tech stack

| Layer | Technology |
|---|---|
| Markup and styling | HTML5, CSS3 |
| Client logic | Vanilla JavaScript (no frameworks) |
| Server | PHP 8 with PDO |
| Database | MySQL / MariaDB (utf8mb4) |
| Client–server communication | AJAX with `fetch` and JSON |
| Data export | XML (PHP `DOMDocument`) |
| Web server | Apache (XAMPP) |

## Course topics covered

| Topic | Where it is used |
|---|---|
| HTML5 | `index.html` and `pages/*.html`: semantic page structure and forms with built-in validation attributes |
| CSS3 | `assets/css/`: responsive layouts, custom properties, RTL support in `bilingual.css` |
| JavaScript | `assets/js/`: dashboards, search with debouncing, timeline, language switching, product tour |
| PHP | `api/`: one script per endpoint, shared helpers in `api/helpers/` |
| MySQL | `database/schema.sql` (22 tables with foreign keys), `database/seed.sql`, PDO prepared statements in every endpoint |
| AJAX | `assets/js/api.js`: `fetch` client used by every page |
| JSON | All API requests and responses; `read_json_body()` and `json_response()` in `api/helpers/` |
| XML | `api/patients/record-xml.php`: health record export built with `DOMDocument` |
| Sessions | `api/helpers/auth.php`: login session, idle timeout; activation steps tracked in the session (`api/helpers/activation.php`) |
| Cookies | `medicore_role` "Remember me" cookie in `api/helpers/preferences.php` and `api/auth/preferences.php` |
| File uploads | `api/attachments/upload.php` (store) and `api/attachments/view.php` (serve) |
| Security | Password hashing, rate limiting, access checks, headers; see [Security measures](#security-measures) |

## Requirements

- XAMPP (or any Apache + PHP + MySQL stack) with:
  - Apache
  - MySQL 8.0+ or MariaDB 10.4+
  - PHP 8.1 or later with the `pdo_mysql`, `fileinfo` and `dom` extensions enabled
- A modern browser

## Installation (Windows / XAMPP)

1. **Get the code.** Clone or copy the project into the XAMPP web root so that the folder is `C:\xampp\htdocs\MediCore`.
2. **Start the services.** Open the XAMPP Control Panel and start **Apache** and **MySQL**.
3. **Create the database.** `schema.sql` drops and recreates the `medicore` database, so import it first, then `seed.sql`.

   **Option A: phpMyAdmin**
   1. Open <http://localhost/phpmyadmin>.
   2. Without selecting a database, open the **Import** tab, choose `database/schema.sql` and click **Import**.
   3. Open **Import** again, choose `database/seed.sql` and click **Import**.

   **Option B: command line** (Command Prompt, from the project folder)

   ```bat
   cd C:\xampp\htdocs\MediCore
   C:\xampp\mysql\bin\mysql.exe -u root < database\schema.sql
   C:\xampp\mysql\bin\mysql.exe -u root < database\seed.sql
   ```

   If your MySQL `root` user has a password, add `-p` and update `api/config/db.php`.
4. **Open the site** at <http://localhost/MediCore/>.

Database connection settings are in `api/config/db.php` (default: `127.0.0.1:3306`, user `root`, empty password, database `medicore`).

> **Note:** GitHub Pages serves static files only, so it cannot run this version of MediCore. The site needs PHP and MySQL, which means it must run on Apache (XAMPP) or another PHP host.

## Demo accounts

Every seeded account uses the password **`DemoCare2026!`**. You can sign in with either the username or the email (`<username>@medicore.example`). The login page also lists these accounts while `DEMO_MODE` is enabled in `api/config/app.php`.

| Username | Password | Role | Notes |
|---|---|---|---|
| `doctor` | `DemoCare2026!` | Doctor | Dr. Rania Khalil, Internal Medicine, approved |
| `doctor.pending` | `DemoCare2026!` | Doctor | Dr. Sami Haddad, **pending**: cannot sign in until approved by the admin |
| `admin` | `DemoCare2026!` | Admin | Reviews doctor registrations |
| `patient` | `DemoCare2026!` | Patient | Ahmad Khalil (`MC-DEMO-014`), guardian of two children (links not yet verified) |
| `patient.mohammad` | `DemoCare2026!` | Patient | Mohammad Hamdan (`MC-DEMO-022`) |
| `citizen.newborn` | `DemoCare2026!` | Patient | Layan Khalil (`MC-DEMO-061`), newborn |
| `citizen.child` | `DemoCare2026!` | Patient | Adam Khalil (`MC-DEMO-062`), child |
| `citizen.young` | `DemoCare2026!` | Patient | Hana Odeh (`MC-DEMO-063`), young adult |
| `citizen.senior` | `DemoCare2026!` | Patient | Salim Barakat (`MC-DEMO-064`), senior |

**Account activation:** the phone verification code for every seeded citizen is **`246810`**. On the activation page, choose a citizen; the National ID is `000000` followed by the last three digits of the Health ID (for example `000000014` for `MC-DEMO-014`), and the date of birth must match the record (Ahmad Khalil: `1983-03-05`). Activation replaces that account's password with the new one.

## Project structure

```
MediCore/
├── index.html      Public home page
├── api/            PHP JSON API: one folder per resource, plus config/ and helpers/ (not web-accessible)
├── assets/         CSS, JavaScript, fonts and images used by all pages
├── database/       schema.sql (tables) and seed.sql (fictional sample data); blocked from the web
├── pages/          Login, activation, doctor registration, patient, doctor and admin dashboards
└── uploads/        Stored attachments; blocked from direct web access, served only through the API
```

## API overview

All endpoints live under `api/` and return JSON (except the XML export and attachment downloads). Requests other than `GET` must send the `X-Requested-With: XMLHttpRequest` header.

| Method | Path | Purpose | Access |
|---|---|---|---|
| POST | `auth/login.php` | Sign in with role, username/email and password | Public |
| POST | `auth/logout.php` | Sign out | Signed in |
| GET | `auth/me.php` | Current user and session data | Signed in |
| GET, POST | `auth/preferences.php` | Read, set or clear the remembered-role cookie | Public |
| GET | `auth/demo-accounts.php` | Sample accounts for the login page | Public (demo mode only) |
| GET | `citizen/accounts.php` | Sample citizens for the activation page | Public (demo mode only) |
| POST | `citizen/verify-identity.php` | Activation step 1: National ID and date of birth | Public |
| POST | `citizen/verify-phone.php` | Activation step 2: phone verification code | Activation session |
| POST | `citizen/activate.php` | Activation step 3: set the password | Activation session |
| POST | `guardian/verify.php` | Confirm the guardian link to one's children | Patient |
| GET | `hospitals/list.php` | Hospital directory | Public |
| GET | `doctors/specialties.php` | Specialties accepted at registration | Public |
| POST | `doctors/register.php` | Register a doctor account (saved as pending) | Public |
| GET | `doctors/options.php` | Facilities and the signed-in doctor for the record editor | Doctor |
| GET | `doctor/overview.php` | Doctor workspace data | Doctor |
| GET | `patients/search.php?q=&status=` | Search the patient directory | Doctor |
| GET | `patients/record.php?id=` | Full health record by Health ID | Doctor, owner, verified guardian |
| GET | `patients/record-xml.php?id=` | Health record as an XML download | Doctor, owner, verified guardian |
| POST | `visits/`, `diagnoses/`, `prescriptions/`, `lab-results/`, `reports/`, `notes/`, `vaccinations/`, `allergies/`, `chronic-conditions/`, `appointments/`, `referrals/` + `create.php` | Add a clinical entry to a record | Doctor |
| POST | `family-history/save.php` | Add or edit a family history entry | Doctor |
| POST | `attachments/upload.php` | Attach a PDF/JPG/PNG to a lab result or report | Doctor |
| GET | `attachments/view.php?id=` | Open an attachment | Doctor, owner, verified guardian |
| GET | `admin/doctors.php` | Pending and recently reviewed registrations | Admin |
| POST | `admin/review-doctor.php` | Approve or reject a registration | Admin |

## Security measures

- **Passwords** are stored with `password_hash()` (bcrypt) and checked with `password_verify()`; hashes are upgraded on login when needed. Activation codes are stored hashed as well.
- **SQL injection:** every query uses PDO prepared statements with native (non-emulated) prepares.
- **Sessions:** HttpOnly, `SameSite=Strict` cookies, strict mode, cookie-only IDs, ID regeneration on login and activation, and a 30-minute idle timeout.
- **Brute-force protection:** failed sign-ins and activation attempts are logged per account and per IP; after 5 failed sign-ins in 15 minutes the account is temporarily blocked, with a wider limit per IP address. Unknown usernames are checked against a dummy hash so response timing does not reveal them.
- **Access control:** every endpoint checks the role server-side. Citizens can open only their own record and their verified children's, and get the same error for missing and unrelated records so Health IDs cannot be probed. Doctors must be approved by an admin before they can sign in.
- **Data minimisation:** clinical-team notes and unverified family history are filtered out on the server before a record is sent to a citizen.
- **CSRF:** state-changing requests require the `X-Requested-With` header, which other sites cannot send without a CORS preflight that the API never approves; cookies are also `SameSite=Strict`.
- **Input validation:** all input is validated and length-limited on the server (dates, Health IDs, National IDs, choices, text fields); clinical dates cannot be before birth or in the future.
- **File uploads:** maximum 5 MB; the type is detected from the file contents with `fileinfo` and must match the extension (PDF, JPG, PNG); files are saved under random names in `uploads/`, which denies direct web access, and are served only through `attachments/view.php` after an access check.
- **XSS:** the frontend builds the page with DOM methods and `textContent` (no `innerHTML`); JSON output escapes HTML characters.
- **HTTP headers:** `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` and `Cache-Control: no-store` on API responses.
- **Server configuration:** `api/config/`, `api/helpers/`, `database/` and `uploads/` are blocked by `.htaccess`; directory listing is disabled; PHP errors are logged, never shown to users.
- **Audit trail:** logins, record views, new entries, attachments and admin decisions are written to `activity_log`.
- **Role cookie:** the "Remember me" cookie stores only the role name, never a password or session ID.

## Resetting the data

To return to the original demo data:

1. Re-import `database/schema.sql` and then `database/seed.sql`, exactly as in [Installation](#installation-windows--xampp). The schema file drops the existing `medicore` database first, so all changes, new accounts and activations are removed.
2. Delete the uploaded files in `uploads/`, keeping `uploads/.htaccess` and `uploads/.gitkeep`. For example, in Command Prompt:

   ```bat
   cd C:\xampp\htdocs\MediCore\uploads
   for %f in (*) do @if /I not "%f"==".htaccess" if /I not "%f"==".gitkeep" del "%f"
   ```

## Team

- Weam Hmeidan
- Malak
