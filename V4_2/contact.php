<?php
// Receive contact form data and prepare a message on the server.
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    http_response_code(405);
    echo json_encode(['error' => 'Please submit the contact form.']);
    exit;
}

// Read and trim each submitted field.
function getField($name) {
    if (isset($_POST[$name]) && is_string($_POST[$name])) {
        return trim($_POST[$name]);
    }
    return '';
}

$fields = [
    'name' => getField('name'),
    'email' => getField('email'),
    'subject' => getField('subject'),
    'message' => getField('message')
];
$limits = ['name' => 100, 'email' => 254, 'subject' => 120, 'message' => 1500];
$errors = [];

// Validate again on the server, even if JavaScript has checked the form.
foreach ($fields as $key => $value) {
    $length = preg_match_all('/./us', $value); // Count UTF-8 characters.
    if ($value === '') {
        $errors[$key] = 'This field is required.';
    } elseif ($length === false || $length > $limits[$key]) {
        $errors[$key] = 'Enter valid text of at most ' . $limits[$key] . ' characters.';
    } elseif ($key === 'email' && !filter_var($value, FILTER_VALIDATE_EMAIL)) {
        $errors[$key] = 'Enter a valid email address.';
    } elseif ($key === 'message' && $length < 10) {
        $errors[$key] = 'Write at least 10 characters.';
    }
}

if (count($errors) > 0) {
    http_response_code(400);
    echo json_encode(['errors' => $errors]);
    exit;
}

// Generate the message preview dynamically. Nothing is stored or sent.
$body = $fields['message'] . "\n\nFrom: " . $fields['name'] . "\nEmail: " . $fields['email'];
$draft = 'Subject: ' . $fields['subject'] . "\n\n" . $body;
echo json_encode(['draft' => $draft, 'subject' => $fields['subject'], 'body' => $body]);
