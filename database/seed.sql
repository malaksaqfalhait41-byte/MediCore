-- MediCore sample data
-- All patients, clinicians and records are fictional. Facility names are
-- geographic references only.
-- Demo password for every seeded account: DemoCare2026!
-- Sample activation phone code: 246810

USE medicore;
SET NAMES utf8mb4;
SET time_zone = '+00:00';
SET FOREIGN_KEY_CHECKS = 0;

INSERT INTO hospitals (id, ref_code, network_code, name_en, name_ar, network_name, short_name, city, governorate_en, governorate_ar, type_en, type_ar, provider_en, provider_ar, beds, source_note) VALUES
(1, 'WB-001', NULL, 'Jenin (Khaleel Sulaiman)', 'جنين (خليل سليمان)', NULL, NULL, NULL, 'Jenin', 'جنين', 'General', 'عامة', 'MoH', 'وزارة الصحة', 219, NULL),
(2, 'WB-002', NULL, 'Tubas Turkish', 'طوباس التركي الحكومي', NULL, NULL, NULL, 'Tubas', 'طوباس', 'General', 'عامة', 'MoH', 'وزارة الصحة', 56, NULL),
(3, 'WB-003', NULL, 'Tulkarm (Thabit Thabit)', 'طولكرم (ثابت ثابت)', NULL, NULL, NULL, 'Tulkarm', 'طولكرم', 'General', 'عامة', 'MoH', 'وزارة الصحة', 133, NULL),
(4, 'WB-004', NULL, 'Ateel', 'عتيل', NULL, NULL, NULL, 'Tulkarm', 'طولكرم', 'General', 'عامة', 'MoH', 'وزارة الصحة', NULL, 'Hospital beds not yet operational'),
(5, 'WB-005', NULL, 'Al Watani', 'الوطني', NULL, NULL, NULL, 'Nablus', 'نابلس', 'General', 'عامة', 'MoH', 'وزارة الصحة', 62, NULL),
(6, 'WB-006', 'RAF', 'Rafidia', 'رفيديا', 'Rafidia Governmental Hospital', 'Rafidia', 'Nablus', 'Nablus', 'نابلس', 'General', 'عامة', 'MoH', 'وزارة الصحة', 205, NULL),
(7, 'WB-007', NULL, 'Om Hassan', 'أم حسن', NULL, NULL, NULL, 'Nablus', 'نابلس', 'General', 'عامة', 'MoH', 'وزارة الصحة', NULL, 'Hospital beds not yet operational'),
(8, 'WB-008', NULL, 'Qalqiliya (Darweesh Nazal)', 'قلقيلية (درويش نزال)', NULL, NULL, NULL, 'Qalqiliya', 'قلقيلية', 'General', 'عامة', 'MoH', 'وزارة الصحة', 68, NULL),
(9, 'WB-009', NULL, 'Salfit (Yasser Arafat)', 'سلفيت (ياسر عرفات)', NULL, NULL, NULL, 'Salfit', 'سلفيت', 'General', 'عامة', 'MoH', 'وزارة الصحة', 53, NULL),
(10, 'WB-010', NULL, 'Jericho', 'أريحا', NULL, NULL, NULL, 'Jericho and Al Aghwar', 'أريحا والأغوار', 'General', 'عامة', 'MoH', 'وزارة الصحة', 54, NULL),
(11, 'WB-011', 'BJG', 'Beit Jala (Al Hussein)', 'بيت جالا (الحسين)', 'Beit Jala Governmental Hospital', 'Beit Jala Hospital', 'Beit Jala', 'Bethlehem', 'بيت لحم', 'General', 'عامة', 'MoH', 'وزارة الصحة', 138, NULL),
(12, 'WB-012', NULL, 'Hebron (Alia)', 'الخليل (عالية)', NULL, NULL, NULL, 'Hebron', 'الخليل', 'General', 'عامة', 'MoH', 'وزارة الصحة', 256, NULL),
(13, 'WB-013', NULL, 'Yatta (Abu Al Hassan Al Kassem)', 'يطا (أبو الحسن القاسم)', NULL, NULL, NULL, 'Hebron', 'الخليل', 'General', 'عامة', 'MoH', 'وزارة الصحة', 77, NULL),
(14, 'WB-014', NULL, 'Mohammad Ali Al Mohtaseb', 'محمد علي المحتسب', NULL, NULL, NULL, 'Hebron', 'الخليل', 'General', 'عامة', 'MoH', 'وزارة الصحة', 35, NULL),
(15, 'WB-015', NULL, 'Dora', 'دورا', NULL, NULL, NULL, 'Hebron', 'الخليل', 'General', 'عامة', 'MoH', 'وزارة الصحة', 56, NULL),
(16, 'WB-016', NULL, 'President Mahmoud Abbas - Halhul', 'الرئيس محمود عباس - حلحول', NULL, NULL, NULL, 'Hebron', 'الخليل', 'General', 'عامة', 'MoH', 'وزارة الصحة', 35, NULL),
(17, 'WB-017', 'PMC', 'Palestine Medical Complex (PMC)', 'مجمع فلسطين الطبي', 'Palestine Medical Complex', 'Palestine Medical Complex', 'Ramallah', 'Ramallah and Al Bireh', 'رام الله والبيرة', 'General', 'عامة', 'MoH', 'وزارة الصحة', 303, NULL),
(18, 'WB-018', NULL, 'UNRWA', 'وكالة الغوث الدولية', NULL, NULL, NULL, 'Qalqiliya', 'قلقيلية', 'General', 'عامة', 'UNRWA', 'وكالة الغوث', 58, NULL),
(19, 'WB-019', NULL, 'Al Essra', 'الإسراء', NULL, NULL, NULL, 'Tulkarm', 'طولكرم', 'General', 'عامة', 'NGO', 'غير حكومي', 50, NULL),
(20, 'WB-020', NULL, 'Al Itihad', 'الاتحاد', NULL, NULL, NULL, 'Nablus', 'نابلس', 'General', 'عامة', 'NGO', 'غير حكومي', 51, NULL),
(21, 'WB-021', NULL, 'St. Luke’s', 'الإنجيلي', NULL, NULL, NULL, 'Nablus', 'نابلس', 'General', 'عامة', 'NGO', 'غير حكومي', 48, NULL),
(22, 'WB-022', NULL, 'PRCS- Al Bireh', 'الهلال الأحمر - البيرة', NULL, NULL, NULL, 'Ramallah and Al Bireh', 'رام الله والبيرة', 'General', 'عامة', 'NGO', 'غير حكومي', 64, NULL),
(23, 'WB-023', NULL, 'Al Makassed', 'المقاصد', NULL, NULL, NULL, 'Jerusalem', 'القدس', 'General', 'عامة', 'NGO', 'غير حكومي', 250, NULL),
(24, 'WB-024', NULL, 'Augusta Victoria', 'أوغستا فكتوريا (المطلع)', NULL, NULL, NULL, 'Jerusalem', 'القدس', 'General', 'عامة', 'NGO', 'غير حكومي', 171, NULL),
(25, 'WB-025', NULL, 'St. Josephs', 'سان جوزيف (الفرنساوي)', NULL, NULL, NULL, 'Jerusalem', 'القدس', 'General', 'عامة', 'NGO', 'غير حكومي', 104, NULL),
(26, 'WB-026', NULL, 'Al Ahli', 'الأهلي', NULL, NULL, NULL, 'Hebron', 'الخليل', 'General', 'عامة', 'NGO', 'غير حكومي', 256, NULL),
(27, 'WB-027', NULL, 'PRCS- Hebron', 'الهلال الأحمر - الخليل', NULL, NULL, NULL, 'Hebron', 'الخليل', 'General', 'عامة', 'NGO', 'غير حكومي', 98, NULL),
(28, 'WB-028', NULL, 'Al Razi', 'الرازي', NULL, NULL, NULL, 'Jenin', 'جنين', 'General', 'عامة', 'NGO', 'غير حكومي', 53, NULL),
(29, 'WB-029', NULL, 'Ahmad Al Maslamani', 'أحمد المسلماني', NULL, NULL, NULL, 'Bethlehem', 'بيت لحم', 'General', 'عامة', 'NGO', 'غير حكومي', 14, NULL),
(30, 'WB-030', NULL, 'Al Shifa', 'الشفاء', NULL, NULL, NULL, 'Jenin', 'جنين', 'General', 'عامة', 'Private', 'خاص', 13, NULL),
(31, 'WB-031', NULL, 'Khaled Tarifi', 'خالد الطريفي', NULL, NULL, NULL, 'Ramallah and Al Bireh', 'رام الله والبيرة', 'General', 'عامة', 'Private', 'خاص', 10, NULL),
(32, 'WB-032', NULL, 'Arab Care Medical Services', 'العناية العربية', NULL, NULL, NULL, 'Ramallah and Al Bireh', 'رام الله والبيرة', 'General', 'عامة', 'Private', 'خاص', 46, NULL),
(33, 'WB-033', NULL, 'Al Yamamah', 'اليمامة', NULL, NULL, NULL, 'Bethlehem', 'بيت لحم', 'General', 'عامة', 'Private', 'خاص', 21, NULL),
(34, 'WB-034', NULL, 'Bethlehem (Psychiatric)', 'بيت لحم للأمراض النفسية', NULL, NULL, NULL, 'Bethlehem', 'بيت لحم', 'Specialized', 'تخصصية', 'MoH', 'وزارة الصحة', 140, NULL),
(35, 'WB-035', NULL, 'Palestinian Venezuelan Ophthalmic Hospital Hugo Chavez', 'الفلسطيني الفنزويلي للعيون هوغو تشافيز', NULL, NULL, NULL, 'Ramallah and Al Bireh', 'رام الله والبيرة', 'Specialized', 'تخصصية', 'MoH', 'وزارة الصحة', NULL, 'Daycare beds only'),
(36, 'WB-036', NULL, 'St. John (Ophthalmic)', 'سان جون للعيون', NULL, NULL, NULL, 'Jerusalem', 'القدس', 'Specialized', 'تخصصية', 'NGO', 'غير حكومي', 36, NULL),
(37, 'WB-037', NULL, 'Caritas (Paediatric)', 'الكاريتاس للأطفال', NULL, NULL, NULL, 'Bethlehem', 'بيت لحم', 'Specialized', 'تخصصية', 'NGO', 'غير حكومي', 74, NULL),
(38, 'WB-038', 'NNU', 'An-Najah National University', 'النجاح الوطني الجامعي', 'An-Najah National University Hospital', 'An-Najah Hospital', 'Nablus', 'Nablus', 'نابلس', 'Specialized', 'تخصصية', 'NGO', 'غير حكومي', 105, NULL),
(39, 'WB-039', NULL, 'Nablus Specialized', 'نابلس التخصصي', NULL, NULL, NULL, 'Nablus', 'نابلس', 'Specialized', 'تخصصية', 'Private', 'خاص', 54, NULL),
(40, 'WB-040', NULL, 'Specialized Arab', 'العربي التخصصي', NULL, NULL, NULL, 'Nablus', 'نابلس', 'Specialized', 'تخصصية', 'Private', 'خاص', 105, NULL),
(41, 'WB-041', NULL, 'H - Clinic', 'اتش كلينك', NULL, NULL, NULL, 'Ramallah and Al Bireh', 'رام الله والبيرة', 'Specialized', 'تخصصية', 'Private', 'خاص', 81, NULL),
(42, 'WB-042', 'IAH', 'Istishari Arab', 'الاستشاري العربي', 'Arab Istishari Hospital', 'Arab Istishari Hospital', 'Ramallah', 'Ramallah and Al Bireh', 'رام الله والبيرة', 'Specialized', 'تخصصية', 'Private', 'خاص', 182, NULL),
(43, 'WB-043', NULL, 'Yafa', 'يافا', NULL, NULL, NULL, 'Ramallah and Al Bireh', 'رام الله والبيرة', 'Specialized', 'تخصصية', 'Private', 'خاص', 14, NULL),
(44, 'WB-044', 'MEZ', 'Al Mizan', 'الميزان', 'Al Mezan Specialized Hospital', 'Al Mezan Hospital', 'Hebron', 'Hebron', 'الخليل', 'Specialized', 'تخصصية', 'Private', 'خاص', 120, NULL),
(45, 'WB-045', NULL, 'Al Malaki', 'الملكي', NULL, NULL, NULL, 'Hebron', 'الخليل', 'Specialized', 'تخصصية', 'Private', 'خاص', 15, NULL),
(46, 'WB-046', NULL, 'Al Go''aba (Geriatric)', 'القواسمة (الشيخوخة)', NULL, NULL, NULL, 'Jerusalem', 'القدس', 'Specialized', 'تخصصية', 'Private', 'خاص', 55, NULL),
(47, 'WB-047', NULL, 'Ibn Sena', 'ابن سينا', NULL, NULL, NULL, 'Jenin', 'جنين', 'Specialized', 'تخصصية', 'Private', 'خاص', 62, NULL),
(48, 'WB-048', NULL, 'Princess Basma', 'الأميرة بسمة', NULL, NULL, NULL, 'Jerusalem', 'القدس', 'Rehabilitation', 'تأهيل', 'NGO', 'غير حكومي', 22, NULL),
(49, 'WB-049', NULL, 'Arab Society', 'الجمعية العربية', NULL, NULL, NULL, 'Bethlehem', 'بيت لحم', 'Rehabilitation', 'تأهيل', 'NGO', 'غير حكومي', 83, NULL),
(50, 'WB-050', NULL, 'Al Amal', 'الأمل للتأهيل', NULL, NULL, NULL, 'Nablus', 'نابلس', 'Rehabilitation', 'تأهيل', 'NGO', 'غير حكومي', 10, NULL),
(51, 'WB-051', NULL, 'Al Amal', 'الأمل', NULL, NULL, NULL, 'Jenin', 'جنين', 'Maternity', 'توليد', 'NGO', 'غير حكومي', 30, NULL),
(52, 'WB-052', NULL, 'PRCS/ Jerusalem', 'الهلال الأحمر - القدس', NULL, NULL, NULL, 'Jerusalem', 'القدس', 'Maternity', 'توليد', 'NGO', 'غير حكومي', 30, NULL),
(53, 'WB-053', NULL, 'Shepherds Field', 'حقل الرعاة', NULL, NULL, NULL, 'Bethlehem', 'بيت لحم', 'Maternity', 'توليد', 'NGO', 'غير حكومي', 15, NULL),
(54, 'WB-054', NULL, 'Holy Family', 'العائلة المقدسة', NULL, NULL, NULL, 'Bethlehem', 'بيت لحم', 'Maternity', 'توليد', 'NGO', 'غير حكومي', 69, NULL),
(55, 'WB-055', NULL, 'PRCS / Halhul', 'الهلال الأحمر - حلحول', NULL, NULL, NULL, 'Hebron', 'الخليل', 'Maternity', 'توليد', 'NGO', 'غير حكومي', 10, NULL),
(56, 'WB-056', NULL, 'Walid El Nazer', 'وليد الناظر', NULL, NULL, NULL, 'Ramallah and Al Bireh', 'رام الله والبيرة', 'Maternity', 'توليد', 'Private', 'خاص', 10, NULL),
(57, 'WB-057', NULL, 'Al Mustaqbal', 'المستقبل', NULL, NULL, NULL, 'Ramallah and Al Bireh', 'رام الله والبيرة', 'Maternity', 'توليد', 'Private', 'خاص', 13, NULL),
(58, 'WB-058', NULL, 'Al Dibs', 'الدبس', NULL, NULL, NULL, 'Bethlehem', 'بيت لحم', 'Maternity', 'توليد', 'Private', 'خاص', 10, NULL),
(59, 'WB-059', NULL, 'Naser- Yatta', 'ناصر - يطا', NULL, NULL, NULL, 'Hebron', 'الخليل', 'Maternity', 'توليد', 'Private', 'خاص', 14, NULL),
(60, 'WB-060', NULL, 'Bani Na''em', 'بني نعيم', NULL, NULL, NULL, 'Hebron', 'الخليل', 'Maternity', 'توليد', 'Private', 'خاص', 10, NULL);

-- Network facilities: RAF=6, BJG=11, PMC=17, NNU=38, IAH=42, MEZ=44

INSERT INTO users (id, username, email, password_hash, role, is_active) VALUES
(1, 'doctor',            'doctor@medicore.example',            '$2y$10$8gBwdNnNI3nig9zxxb0zb.q7hrLEFNTDo0O9XFa2JojVpQihREdIm', 'doctor',  1),
(2, 'doctor.pending',    'doctor.pending@medicore.example',    '$2y$10$8gBwdNnNI3nig9zxxb0zb.q7hrLEFNTDo0O9XFa2JojVpQihREdIm', 'doctor',  1),
(3, 'patient',           'patient@medicore.example',           '$2y$10$8gBwdNnNI3nig9zxxb0zb.q7hrLEFNTDo0O9XFa2JojVpQihREdIm', 'patient', 1),
(4, 'patient.mohammad',  'patient.mohammad@medicore.example',  '$2y$10$8gBwdNnNI3nig9zxxb0zb.q7hrLEFNTDo0O9XFa2JojVpQihREdIm', 'patient', 1),
(5, 'citizen.newborn',   'citizen.newborn@medicore.example',   '$2y$10$8gBwdNnNI3nig9zxxb0zb.q7hrLEFNTDo0O9XFa2JojVpQihREdIm', 'patient', 1),
(6, 'citizen.child',     'citizen.child@medicore.example',     '$2y$10$8gBwdNnNI3nig9zxxb0zb.q7hrLEFNTDo0O9XFa2JojVpQihREdIm', 'patient', 1),
(7, 'citizen.young',     'citizen.young@medicore.example',     '$2y$10$8gBwdNnNI3nig9zxxb0zb.q7hrLEFNTDo0O9XFa2JojVpQihREdIm', 'patient', 1),
(8, 'citizen.senior',    'citizen.senior@medicore.example',    '$2y$10$8gBwdNnNI3nig9zxxb0zb.q7hrLEFNTDo0O9XFa2JojVpQihREdIm', 'patient', 1),
(9, 'admin',             'admin@medicore.example',             '$2y$10$8gBwdNnNI3nig9zxxb0zb.q7hrLEFNTDo0O9XFa2JojVpQihREdIm', 'admin',   1);

INSERT INTO doctors (id, user_id, code, full_name, specialty, hospital_id, approval_status, approved_at) VALUES
(1, 1,    'D01', 'Dr. Rania Khalil',    'Internal Medicine',  38, 'approved', '2026-01-05 09:00:00'),
(2, NULL, 'D02', 'Dr. Ahmad Saleh',     'Emergency Medicine',  6, 'approved', '2026-01-05 09:00:00'),
(3, NULL, 'D03', 'Dr. Hala Nasser',     'Gastroenterology',   17, 'approved', '2026-01-05 09:00:00'),
(4, NULL, 'D04', 'Dr. Mohammad Hamdan', 'Neurology',          42, 'approved', '2026-01-05 09:00:00'),
(5, NULL, 'D05', 'Dr. Yousef Darwish',  'Orthopedics',        44, 'approved', '2026-01-05 09:00:00'),
(6, NULL, 'D06', 'Dr. Lina Qasem',      'Family Medicine',    11, 'approved', '2026-01-05 09:00:00'),
(7, NULL, 'D07', 'Dr. Salma Odeh',      'Internal Medicine',  17, 'approved', '2026-01-05 09:00:00'),
(8, 2,    NULL,  'Dr. Sami Haddad',     'Family Medicine',    38, 'pending',  NULL);

INSERT INTO patients (id, user_id, health_id, national_id, full_name, name_ar, birth_date, gender, blood_type, city, birth_city, phone, contact_email, emergency_contact, hospital_id, status, history_summary, family_history_collected) VALUES
(1,  3,    'MC-DEMO-014', '000000014', 'Ahmad Khalil',    'أحمد خليل',     '1983-03-05', 'Male',   'A+',  'Nablus',    'Nablus',   '000-000-0014', 'mc-demo-014@patient.example', 'Demo family contact · emergency-mc-demo-014@patient.example',  6, 'Follow-up',     'Intermittent upper abdominal discomfort reviewed across three fictional visits.', 1),
(2,  4,    'MC-DEMO-022', '000000022', 'Mohammad Hamdan', 'محمد حمدان',    '1969-08-12', 'Male',   'O+',  'Ramallah',  'Ramallah', '000-000-0022', 'mc-demo-022@patient.example', 'Demo family contact · emergency-mc-demo-022@patient.example', 17, 'Referral sent', 'Intermittent migraine symptoms documented in a prior assessment.', 0),
(3,  NULL, 'MC-DEMO-031', '000000031', 'Yara Saleh',      'يارا صالح',     '1990-04-11', 'Female', 'B+',  'Bethlehem', NULL,       '000-000-0031', 'mc-demo-031@patient.example', 'Demo family contact · emergency-mc-demo-031@patient.example', 11, 'Reviewed',      'Previous evaluation for reflux symptoms.', 0),
(4,  NULL, 'MC-DEMO-043', '000000043', 'Omar Nasser',     'عمر ناصر',      '1962-07-18', 'Male',   'A−',  'Hebron',    NULL,       '000-000-0043', 'mc-demo-043@patient.example', 'Demo family contact · emergency-mc-demo-043@patient.example', 44, 'Reviewed',      'Recurring knee stiffness after an old sports injury.', 0),
(5,  NULL, 'MC-DEMO-051', '000000051', 'Leen Qasem',      'لين قاسم',      '1996-02-14', 'Female', 'O+',  'Jenin',     NULL,       '000-000-0051', 'mc-demo-051@patient.example', 'Demo family contact · emergency-mc-demo-051@patient.example', 38, 'Reviewed',      'Previous review of fatigue.', 0),
(6,  NULL, 'MC-DEMO-052', '000000052', 'Mariam Darwish',  'مريم درويش',    '1988-04-20', 'Female', 'AB+', 'Tulkarm',   NULL,       '000-000-0052', 'mc-demo-052@patient.example', 'Demo family contact · emergency-mc-demo-052@patient.example', 38, 'Reviewed',      'Seasonal nasal symptoms.', 0),
(7,  NULL, 'MC-DEMO-053', '000000053', 'Yousef Mansour',  'يوسف منصور',    '1993-11-07', 'Male',   'O−',  'Qalqilya',  NULL,       '000-000-0053', 'mc-demo-053@patient.example', 'Demo family contact · emergency-mc-demo-053@patient.example',  6, 'Reviewed',      'Previous review for a minor wrist strain.', 0),
(8,  NULL, 'MC-DEMO-054', '000000054', 'Rawan Ibrahim',   'روان إبراهيم',  '1995-09-09', 'Female', 'B−',  'Salfit',    NULL,       '000-000-0054', 'mc-demo-054@patient.example', 'Demo family contact · emergency-mc-demo-054@patient.example', 17, 'Reviewed',      'Intermittent reflux symptoms.', 0),
(9,  NULL, 'MC-DEMO-055', '000000055', 'Lina Abu Ahmad',  'لينا أبو أحمد', '1998-01-25', 'Female', 'A+',  'Tubas',     NULL,       '000-000-0055', 'mc-demo-055@patient.example', 'Demo family contact · emergency-mc-demo-055@patient.example', 38, 'Reviewed',      'Prior review of mild dizziness.', 0),
(10, NULL, 'MC-DEMO-056', '000000056', 'Noor Hassan',     'نور حسن',       '1992-06-02', 'Female', 'O+',  'Jerusalem', NULL,       '000-000-0056', 'mc-demo-056@patient.example', 'Demo family contact · emergency-mc-demo-056@patient.example', 11, 'Reviewed',      'Previous assessment after a minor ankle injury.', 0),
(11, NULL, 'MC-DEMO-057', '000000057', 'Khaled Barakat',  'خالد بركات',    '1978-12-17', 'Male',   'AB−', 'Jericho',   NULL,       '000-000-0057', 'mc-demo-057@patient.example', 'Demo family contact · emergency-mc-demo-057@patient.example', 42, 'Reviewed',      'Prior assessment of recurrent headaches.', 0),
(12, NULL, 'MC-DEMO-058', '000000058', 'Hala Awad',       'هالة عوض',      '1989-05-28', 'Female', 'A+',  'Gaza',      NULL,       '000-000-0058', 'mc-demo-058@patient.example', 'Demo family contact · emergency-mc-demo-058@patient.example', 17, 'Reviewed',      'Historical review of intermittent digestive symptoms.', 0),
(13, 5,    'MC-DEMO-061', '000000061', 'Layan Khalil',    'ليان خليل',     '2026-11-24', 'Female', NULL,  'Nablus',    'Nablus',   '000-000-0061', 'mc-demo-061@patient.example', 'Demo family contact · emergency-mc-demo-061@patient.example', 38, 'Reviewed',      NULL, 1),
(14, 6,    'MC-DEMO-062', '000000062', 'Adam Khalil',     'آدم خليل',      '2019-06-12', 'Male',   NULL,  'Nablus',    'Nablus',   '000-000-0062', 'mc-demo-062@patient.example', 'Demo family contact · emergency-mc-demo-062@patient.example', 38, 'Reviewed',      NULL, 1),
(15, 7,    'MC-DEMO-063', '000000063', 'Hana Odeh',       'هناء عودة',     '2003-08-29', 'Female', 'O+',  'Ramallah',  'Ramallah', '000-000-0063', 'mc-demo-063@patient.example', 'Demo family contact · emergency-mc-demo-063@patient.example', 17, 'Reviewed',      NULL, 1),
(16, 8,    'MC-DEMO-064', '000000064', 'Salim Barakat',   'سليم بركات',    '1948-02-10', 'Male',   'A+',  'Hebron',    'Hebron',   '000-000-0064', 'mc-demo-064@patient.example', 'Demo family contact · emergency-mc-demo-064@patient.example', 44, 'Reviewed',      NULL, 0);

INSERT INTO guardian_links (guardian_patient_id, child_patient_id, relationship, verified_at) VALUES
(1, 13, 'Father', NULL),
(1, 14, 'Father', NULL);

-- Sample phone code 246810 for every seeded citizen
INSERT INTO activation_codes (patient_id, code_hash, expires_at) VALUES
(1,  '$2y$10$w739pjoY6C1Zje4bhqnEO.agzy9Jp.Ia3bTEtuXcvmyZhvjXuY9Rm', '2030-12-31 23:59:59'),
(2,  '$2y$10$w739pjoY6C1Zje4bhqnEO.agzy9Jp.Ia3bTEtuXcvmyZhvjXuY9Rm', '2030-12-31 23:59:59'),
(13, '$2y$10$w739pjoY6C1Zje4bhqnEO.agzy9Jp.Ia3bTEtuXcvmyZhvjXuY9Rm', '2030-12-31 23:59:59'),
(14, '$2y$10$w739pjoY6C1Zje4bhqnEO.agzy9Jp.Ia3bTEtuXcvmyZhvjXuY9Rm', '2030-12-31 23:59:59'),
(15, '$2y$10$w739pjoY6C1Zje4bhqnEO.agzy9Jp.Ia3bTEtuXcvmyZhvjXuY9Rm', '2030-12-31 23:59:59'),
(16, '$2y$10$w739pjoY6C1Zje4bhqnEO.agzy9Jp.Ia3bTEtuXcvmyZhvjXuY9Rm', '2030-12-31 23:59:59');

-- Imported clinical history (created_by is NULL)
INSERT INTO visits (id, patient_id, doctor_id, hospital_id, visit_date, visit_type, department, diagnosis, treatment, medications) VALUES
(1,  1,  2,  6, '2026-03-12', 'Emergency assessment',    'Emergency Medicine', 'Upper abdominal pain',   'Recorded the initial assessment and arranged follow-up.', 'None recorded'),
(2,  1,  1, 38, '2026-04-08', 'Follow-up consultation',  'Internal Medicine',  'Dyspepsia',              'Reviewed the earlier visit and referred for specialist assessment.', 'None recorded'),
(3,  1,  3, 17, '2026-05-15', 'Specialist consultation', 'Gastroenterology',   'Functional dyspepsia',   'Reviewed findings and recorded a follow-up plan.', 'Famotidine'),
(4,  2,  4, 42, '2026-05-14', 'Referral review',         'Neurology',          'Migraine',               'Reviewed symptom history and documented follow-up.', 'None recorded'),
(5,  3,  6, 11, '2026-05-13', 'Primary care visit',      'Family Medicine',    'Reflux symptoms',        'Recorded symptoms and arranged a specialist review.', 'None recorded'),
(6,  4,  5, 44, '2026-05-12', 'Orthopedic review',       'Orthopedics',        'Chronic knee stiffness', 'Recorded mobility findings and a follow-up plan.', 'None recorded'),
(7,  5,  1, 38, '2026-03-01', 'Medical review',          'Internal Medicine',  'Fatigue',                'Reviewed the fatigue history and arranged a follow-up visit.', 'None recorded'),
(8,  6,  1, 38, '2026-03-02', 'Medical review',          'Internal Medicine',  'Seasonal rhinitis',      'Recorded the symptom history.', 'None recorded'),
(9,  7,  2,  6, '2026-03-03', 'Emergency assessment',    'Emergency Medicine', 'Wrist strain',           'Documented findings and follow-up advice.', 'None recorded'),
(10, 8,  3, 17, '2026-03-04', 'Specialist review',       'Gastroenterology',   'Reflux symptoms',        'Recorded the outcome of the assessment.', 'None recorded'),
(11, 9,  1, 38, '2026-03-05', 'Medical review',          'Internal Medicine',  'Dizziness',              'Documented the history and observations.', 'None recorded'),
(12, 10, 6, 11, '2026-03-06', 'Primary care visit',      'Family Medicine',    'Ankle sprain',           'Reviewed mobility and follow-up.', 'None recorded'),
(13, 11, 4, 42, '2026-03-07', 'Specialist review',       'Neurology',          'Recurrent headache',     'Reviewed the prior symptom summary.', 'None recorded'),
(14, 12, 3, 17, '2026-03-08', 'Specialist review',       'Gastroenterology',   'Intermittent dyspepsia', 'Recorded a historical follow-up summary.', 'None recorded');

INSERT INTO prescriptions (id, patient_id, doctor_id, hospital_id, medication, dosage, frequency, prescribed_on, status) VALUES
(1, 1, 3, 17, 'Famotidine', '20 mg', 'Once daily', '2026-05-15', 'Active');

INSERT INTO appointments (id, patient_id, doctor_id, hospital_id, appointment_date, appointment_time, appointment_type, department, status) VALUES
(1, 1, 3, 17, '2026-12-01', '09:00:00', 'Specialist follow-up',   'Gastroenterology', 'Confirmed'),
(2, 2, 4, 42, '2026-12-01', '11:30:00', 'Neurology review',       'Neurology',        'Pending'),
(3, 4, 5, 44, '2026-12-03', '10:15:00', 'Orthopedic review',      'Orthopedics',      'Confirmed'),
(4, 1, 3, 17, '2026-05-15', '10:00:00', 'Specialist consultation', 'Gastroenterology', 'Completed');

INSERT INTO referrals (id, patient_id, doctor_id, from_hospital_id, to_hospital_id, referral_date, reason, status) VALUES
(1, 1, 2,  6, 38, '2026-03-12', 'Follow-up assessment of upper abdominal discomfort', 'Received'),
(2, 1, 1, 38, 17, '2026-04-08', 'Specialist review of persistent dyspepsia', 'Received'),
(3, 2, 7, 17, 42, '2026-05-14', 'Neurology review of recurrent migraine', 'Awaiting review'),
(4, 3, 6, 11, 17, '2026-05-13', 'Gastroenterology review of reflux symptoms', 'Awaiting review');

INSERT INTO lab_results (id, patient_id, doctor_id, hospital_id, test_name, test_date, status, report) VALUES
(1, 1, 2,  6, 'Complete blood count', '2026-03-12', 'Reviewed', 'Fictional report. Hemoglobin 13.2 g/dL, white blood cells 6.1 × 10⁹/L, platelets 248 × 10⁹/L.'),
(2, 1, 3, 17, 'Stool antigen test',   '2026-05-15', 'Pending',  'The fictional sample was received. No result has been posted.');

INSERT INTO allergies (patient_id, allergy) VALUES
(1, 'Penicillin — rash documented');

INSERT INTO chronic_conditions (patient_id, condition_name) VALUES
(2, 'Migraine');

INSERT INTO vaccinations (patient_id, vaccine_name, vaccination_date, location) VALUES
(14, 'Routine childhood vaccination', '2020-03-17', 'Nablus'),
(15, 'Routine vaccination review',    '2018-09-10', 'Ramallah');

INSERT INTO medical_notes (patient_id, note, visibility) VALUES
(1, 'Confirm the documented allergy at the next follow-up.', 'citizen');

-- Family trees for the Khalil family
INSERT INTO family_relatives (patient_id, relative_key, ancestor_slot, role, branch, sort_order) VALUES
(1,  'khalil-grandfather', 2,    NULL,             NULL,               0),
(1,  'khalil-grandmother', 3,    NULL,             NULL,               0),
(1,  'MC-DEMO-061',        NULL, 'Daughter',       'Immediate family', 1),
(1,  'MC-DEMO-062',        NULL, 'Son',            'Immediate family', 2),
(1,  'khalil-sister',      NULL, 'Sister',         'Immediate family', 3),
(13, 'MC-DEMO-014',        0,    NULL,             NULL,               0),
(13, 'khalil-mother',      1,    NULL,             NULL,               0),
(13, 'khalil-grandfather', 2,    NULL,             NULL,               0),
(13, 'khalil-grandmother', 3,    NULL,             NULL,               0),
(13, 'saleh-grandfather',  4,    NULL,             NULL,               0),
(13, 'saleh-grandmother',  5,    NULL,             NULL,               0),
(13, 'MC-DEMO-062',        NULL, 'Brother',        'Immediate family', 1),
(13, 'khalil-sister',      NULL, 'Paternal aunt',  'Paternal',         2),
(14, 'MC-DEMO-014',        0,    NULL,             NULL,               0),
(14, 'khalil-mother',      1,    NULL,             NULL,               0),
(14, 'khalil-grandfather', 2,    NULL,             NULL,               0),
(14, 'khalil-grandmother', 3,    NULL,             NULL,               0),
(14, 'saleh-grandfather',  4,    NULL,             NULL,               0),
(14, 'saleh-grandmother',  5,    NULL,             NULL,               0),
(14, 'MC-DEMO-061',        NULL, 'Sister',         'Immediate family', 1),
(14, 'khalil-sister',      NULL, 'Paternal aunt',  'Paternal',         2);

INSERT INTO family_history (patient_id, relative_key, condition_name, age_at_diagnosis, is_verified, is_hereditary) VALUES
(1,  'khalil-grandfather', 'Type 2 diabetes',  54,   1, 0),
(1,  'khalil-grandmother', 'Hypertension',     NULL, 1, 0),
(1,  'khalil-sister',      'Beta thalassemia', NULL, 0, 0),
(13, 'khalil-grandfather', 'Type 2 diabetes',  54,   1, 0),
(14, 'khalil-grandmother', 'Hypertension',     NULL, 1, 0);

SET FOREIGN_KEY_CHECKS = 1;
