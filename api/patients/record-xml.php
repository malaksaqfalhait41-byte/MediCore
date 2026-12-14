<?php
declare(strict_types=1);

require __DIR__ . '/../helpers/bootstrap.php';
require __DIR__ . '/../helpers/records.php';

// GET ?id=MC-DEMO-014 : the health record as an XML download.
// Same access rules and the same citizen filtering as patients/record.php.
require_method('GET');
$user = require_login();
$patient = authorize_patient($user, valid_health_id($_GET['id'] ?? ''));
$record = patient_record($patient, $user['role']);

// Element name for one item of each list.
const XML_ITEM_NAMES = [
    'conditions' => 'condition',
    'allergies' => 'allergy',
    'allergyEntries' => 'allergy',
    'conditionEntries' => 'condition',
    'visits' => 'visit',
    'diagnoses' => 'diagnosis',
    'prescriptions' => 'prescription',
    'labs' => 'labResult',
    'reports' => 'report',
    'notes' => 'note',
    'vaccinations' => 'vaccination',
    'appointments' => 'appointment',
    'previousAppointments' => 'appointment',
    'referrals' => 'referral',
    'attachments' => 'attachment',
    'relatives' => 'relative',
    'entries' => 'entry',
];
// Display helpers that do not belong in an exported record.
const XML_SKIPPED = ['enteredFields', 'patientName', 'timeZone'];

function xml_append(DOMDocument $doc, DOMElement $parent, string $name, mixed $value): void
{
    if ($value === null || in_array($name, XML_SKIPPED, true)) {
        return;
    }
    $element = $doc->createElement($name);
    if (is_array($value)) {
        if (array_is_list($value)) {
            $itemName = XML_ITEM_NAMES[$name] ?? 'item';
            foreach ($value as $item) {
                xml_append($doc, $element, $itemName, $item);
            }
        } else {
            foreach ($value as $key => $child) {
                // Short scalar identifiers read better as attributes.
                if ($key === 'id' && !is_array($child)) {
                    $element->setAttribute('id', (string) $child);
                    continue;
                }
                xml_append($doc, $element, (string) $key, $child);
            }
        }
    } else {
        // createTextNode escapes <, > and & so entered text cannot change the document structure.
        $text = is_bool($value) ? ($value ? 'true' : 'false') : (string) $value;
        $element->appendChild($doc->createTextNode($text));
    }
    $parent->appendChild($element);
}

$doc = new DOMDocument('1.0', 'UTF-8');
$doc->formatOutput = true;
$root = $doc->createElement('healthRecord');
$root->setAttribute('healthId', $record['healthId']);
$root->setAttribute('exportedAt', (new DateTimeImmutable('now', new DateTimeZone(APP_TIMEZONE)))->format(DATE_ATOM));
$root->setAttribute('exportedBy', $user['role']);
$doc->appendChild($root);

$details = $doc->createElement('patient');
$root->appendChild($details);
$sections = ['visits', 'diagnoses', 'prescriptions', 'labs', 'reports', 'notes', 'vaccinations',
    'allergyEntries', 'conditionEntries', 'appointments', 'previousAppointments', 'referrals'];
foreach ($record as $key => $value) {
    if ($key === 'family' || in_array($key, $sections, true)) {
        continue;
    }
    xml_append($doc, $details, $key, $value);
}
foreach ($sections as $section) {
    xml_append($doc, $root, $section, $record[$section]);
}
$family = $record['family'];
unset($family['conditions']);
xml_append($doc, $root, 'familyHistory', $family);

log_activity((int) $user['id'], (int) $patient['id'], 'record_export');

$xml = $doc->saveXML();
header('Content-Type: application/xml; charset=utf-8');
header('Content-Disposition: attachment; filename="' . $record['healthId'] . '-health-record.xml"');
header('Content-Length: ' . strlen($xml));
echo $xml;
