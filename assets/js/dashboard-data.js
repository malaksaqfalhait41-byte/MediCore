// Real facility names are geographic references. Every clinician, assignment, and record is fictional.
const demoHospitals = {
    RAF: { name: 'Rafidia Governmental Hospital', short: 'Rafidia', city: 'Nablus', governorate: 'Nablus' },
    NNU: { name: 'An-Najah National University Hospital', short: 'An-Najah Hospital', city: 'Nablus', governorate: 'Nablus' },
    PMC: { name: 'Palestine Medical Complex', short: 'Palestine Medical Complex', city: 'Ramallah', governorate: 'Ramallah and Al Bireh' },
    IAH: { name: 'Arab Istishari Hospital', short: 'Arab Istishari Hospital', city: 'Ramallah', governorate: 'Ramallah and Al Bireh' },
    MEZ: { name: 'Al Mezan Specialized Hospital', short: 'Al Mezan Hospital', city: 'Hebron', governorate: 'Hebron' },
    BJG: { name: 'Beit Jala Governmental Hospital', short: 'Beit Jala Hospital', city: 'Beit Jala', governorate: 'Bethlehem' },
};
const demoDoctors = {
    D01: { name: 'Dr. Rania Khalil', specialty: 'Internal Medicine', hospitalId: 'NNU' },
    D02: { name: 'Dr. Ahmad Saleh', specialty: 'Emergency Medicine', hospitalId: 'RAF' },
    D03: { name: 'Dr. Hala Nasser', specialty: 'Gastroenterology', hospitalId: 'PMC' },
    D04: { name: 'Dr. Mohammad Hamdan', specialty: 'Neurology', hospitalId: 'IAH' },
    D05: { name: 'Dr. Yousef Darwish', specialty: 'Orthopedics', hospitalId: 'MEZ' },
    D07: { name: 'Dr. Salma Odeh', specialty: 'Internal Medicine', hospitalId: 'PMC' },
    D06: { name: 'Dr. Lina Qasem', specialty: 'Family Medicine', hospitalId: 'BJG' },
};
const patientDemoId = 'MC-DEMO-014';
const demoTimeZone = 'Asia/Hebron';
const demoDisclaimer = 'Independent university demo. MediCore is not affiliated with any hospital shown. All patients, clinicians, records, referrals, and data connections are fictional.';
const hospitalLabel = (id) => demoHospitals[id].name + ' · ' + demoHospitals[id].governorate;
const demoFacilityList = Object.keys(demoHospitals).map(hospitalLabel);
const demoDateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: demoTimeZone });
const demoDate = (date) => demoDateFormat.format(new Date(date + 'T12:00:00Z'));

const demoPatients = [
    { id: patientDemoId, name: 'Ahmad Khalil', city: 'Nablus', birthDate: '1983-03-05', gender: 'Male', bloodType: 'A+', hospitalId: 'RAF', status: 'Follow-up',
        history: 'Intermittent upper abdominal discomfort reviewed across three fictional visits.', conditions: [], allergies: ['Penicillin — rash documented'], notes: 'Confirm the documented allergy at the next follow-up.' },
    { id: 'MC-DEMO-022', name: 'Mohammad Hamdan', city: 'Ramallah', birthDate: '1969-08-12', gender: 'Male', bloodType: 'O+', hospitalId: 'PMC', status: 'Referral sent', history: 'Intermittent migraine symptoms documented in a prior assessment.', conditions: ['Migraine'] },
    { id: 'MC-DEMO-031', name: 'Yara Saleh', city: 'Bethlehem', birthDate: '1990-04-11', gender: 'Female', bloodType: 'B+', hospitalId: 'BJG', status: 'Reviewed', history: 'Previous evaluation for reflux symptoms.' },
    { id: 'MC-DEMO-043', name: 'Omar Nasser', city: 'Hebron', birthDate: '1962-07-18', gender: 'Male', bloodType: 'A−', hospitalId: 'MEZ', status: 'Reviewed', history: 'Recurring knee stiffness after an old sports injury.' },
    { id: 'MC-DEMO-051', name: 'Leen Qasem', city: 'Jenin', birthDate: '1996-02-14', gender: 'Female', bloodType: 'O+', hospitalId: 'NNU', status: 'Reviewed', history: 'Previous review of fatigue.' },
    { id: 'MC-DEMO-052', name: 'Mariam Darwish', city: 'Tulkarm', birthDate: '1988-04-20', gender: 'Female', bloodType: 'AB+', hospitalId: 'NNU', status: 'Reviewed', history: 'Seasonal nasal symptoms.' },
    { id: 'MC-DEMO-053', name: 'Yousef Mansour', city: 'Qalqilya', birthDate: '1993-11-07', gender: 'Male', bloodType: 'O−', hospitalId: 'RAF', status: 'Reviewed', history: 'Previous review for a minor wrist strain.' },
    { id: 'MC-DEMO-054', name: 'Rawan Ibrahim', city: 'Salfit', birthDate: '1995-09-09', gender: 'Female', bloodType: 'B−', hospitalId: 'PMC', status: 'Reviewed', history: 'Intermittent reflux symptoms.' },
    { id: 'MC-DEMO-055', name: 'Lina Abu Ahmad', city: 'Tubas', birthDate: '1998-01-25', gender: 'Female', bloodType: 'A+', hospitalId: 'NNU', status: 'Reviewed', history: 'Prior review of mild dizziness.' },
    { id: 'MC-DEMO-056', name: 'Noor Hassan', city: 'Jerusalem', birthDate: '1992-06-02', gender: 'Female', bloodType: 'O+', hospitalId: 'BJG', status: 'Reviewed', history: 'Previous assessment after a minor ankle injury.' },
    { id: 'MC-DEMO-057', name: 'Khaled Barakat', city: 'Jericho', birthDate: '1978-12-17', gender: 'Male', bloodType: 'AB−', hospitalId: 'IAH', status: 'Reviewed', history: 'Prior assessment of recurrent headaches.' },
    { id: 'MC-DEMO-058', name: 'Hala Awad', city: 'Gaza', birthDate: '1989-05-28', gender: 'Female', bloodType: 'A+', hospitalId: 'PMC', status: 'Reviewed', history: 'Historical review of intermittent digestive symptoms.' },
    { id: 'MC-DEMO-061', name: 'Layan Khalil', city: 'Nablus', birthDate: '2026-11-24', gender: 'Female', bloodType: null, hospitalId: 'NNU', status: 'Reviewed' },
    { id: 'MC-DEMO-062', name: 'Adam Khalil', city: 'Nablus', birthDate: '2019-06-12', gender: 'Male', bloodType: null, hospitalId: 'NNU', status: 'Reviewed' },
    { id: 'MC-DEMO-063', name: 'Hana Odeh', city: 'Ramallah', birthDate: '2003-08-29', gender: 'Female', bloodType: 'O+', hospitalId: 'PMC', status: 'Reviewed' },
    { id: 'MC-DEMO-064', name: 'Salim Barakat', city: 'Hebron', birthDate: '1948-02-10', gender: 'Male', bloodType: 'A+', hospitalId: 'MEZ', status: 'Reviewed' },
];
const demoVisits = [
    ['V01', patientDemoId, 'D02', '2026-03-12', 'Emergency assessment', 'Upper abdominal pain', 'Recorded the initial assessment and arranged follow-up.'],
    ['V02', patientDemoId, 'D01', '2026-04-08', 'Follow-up consultation', 'Dyspepsia', 'Reviewed the earlier visit and referred for specialist assessment.'],
    ['V03', patientDemoId, 'D03', '2026-05-15', 'Specialist consultation', 'Functional dyspepsia', 'Reviewed findings and recorded a follow-up plan.', 'Famotidine'],
    ['V04', 'MC-DEMO-022', 'D04', '2026-05-14', 'Referral review', 'Migraine', 'Reviewed symptom history and documented follow-up.'],
    ['V05', 'MC-DEMO-031', 'D06', '2026-05-13', 'Primary care visit', 'Reflux symptoms', 'Recorded symptoms and arranged a specialist review.'],
    ['V06', 'MC-DEMO-043', 'D05', '2026-05-12', 'Orthopedic review', 'Chronic knee stiffness', 'Recorded mobility findings and a follow-up plan.'],
    ['V07', 'MC-DEMO-051', 'D01', '2026-03-01', 'Medical review', 'Fatigue', 'Reviewed the fatigue history and arranged a follow-up visit.'],
    ['V08', 'MC-DEMO-052', 'D01', '2026-03-02', 'Medical review', 'Seasonal rhinitis', 'Recorded the symptom history.'],
    ['V09', 'MC-DEMO-053', 'D02', '2026-03-03', 'Emergency assessment', 'Wrist strain', 'Documented findings and follow-up advice.'],
    ['V10', 'MC-DEMO-054', 'D03', '2026-03-04', 'Specialist review', 'Reflux symptoms', 'Recorded the outcome of the assessment.'],
    ['V11', 'MC-DEMO-055', 'D01', '2026-03-05', 'Medical review', 'Dizziness', 'Documented the history and observations.'],
    ['V12', 'MC-DEMO-056', 'D06', '2026-03-06', 'Primary care visit', 'Ankle sprain', 'Reviewed mobility and follow-up.'],
    ['V13', 'MC-DEMO-057', 'D04', '2026-03-07', 'Specialist review', 'Recurrent headache', 'Reviewed the prior symptom summary.'],
    ['V14', 'MC-DEMO-058', 'D03', '2026-03-08', 'Specialist review', 'Intermittent dyspepsia', 'Recorded a historical follow-up summary.'],
].map(([id, patientId, doctorId, date, type, diagnosis, treatment, medications = 'None recorded']) => ({
    id, patientId, doctorId, hospitalId: demoDoctors[doctorId].hospitalId, date, type, diagnosis, treatment, medications,
}));

const demoPrescriptions = [
    { id: 'RX01', patientId: patientDemoId, doctorId: 'D03', medication: 'Famotidine', dosage: '20 mg', frequency: 'Once daily', date: '2026-05-15', status: 'Active' },
];
const demoAppointments = [
    { id: 'A01', patientId: patientDemoId, doctorId: 'D03', date: '2026-12-01', time: '09:00', type: 'Specialist follow-up', status: 'Confirmed' },
    { id: 'A02', patientId: 'MC-DEMO-022', doctorId: 'D04', date: '2026-12-01', time: '11:30', type: 'Neurology review', status: 'Pending' },
    { id: 'A03', patientId: 'MC-DEMO-043', doctorId: 'D05', date: '2026-12-03', time: '10:15', type: 'Orthopedic review', status: 'Confirmed' },
    { id: 'A04', patientId: patientDemoId, doctorId: 'D03', date: '2026-05-15', time: '10:00', type: 'Specialist consultation', status: 'Completed' },
];
const demoReferrals = [
    { id: 'R01', patientId: patientDemoId, doctorId: 'D02', fromId: 'RAF', toId: 'NNU', date: '2026-03-12', reason: 'Follow-up assessment of upper abdominal discomfort', status: 'Received' },
    { id: 'R02', patientId: patientDemoId, doctorId: 'D01', fromId: 'NNU', toId: 'PMC', date: '2026-04-08', reason: 'Specialist review of persistent dyspepsia', status: 'Received' },
    { id: 'R03', patientId: 'MC-DEMO-022', doctorId: 'D07', fromId: 'PMC', toId: 'IAH', date: '2026-05-14', reason: 'Neurology review of recurrent migraine', status: 'Awaiting review' },
    { id: 'R04', patientId: 'MC-DEMO-031', doctorId: 'D06', fromId: 'BJG', toId: 'PMC', date: '2026-05-13', reason: 'Gastroenterology review of reflux symptoms', status: 'Awaiting review' },
];
const demoLabs = [
    { id: 'L01', patientId: patientDemoId, hospitalId: 'RAF', doctorId: 'D02', test: 'Complete blood count', date: '2026-03-12', status: 'Reviewed', report: 'Fictional report. Hemoglobin 13.2 g/dL, white blood cells 6.1 × 10⁹/L, platelets 248 × 10⁹/L.' },
    { id: 'L02', patientId: patientDemoId, hospitalId: 'PMC', doctorId: 'D03', test: 'Stool antigen test', date: '2026-05-15', status: 'Pending', report: 'The fictional sample was received. No result has been posted.' },
];
