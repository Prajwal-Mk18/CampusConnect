<?php
header("Content-Type: application/json");

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Invalid request method"]);
    exit;
}

function len($s) { return function_exists("mb_strlen") ? mb_strlen($s) : strlen($s); }

function clean($val) {
    $val = trim((string)($val ?? ""));
    // Stop Google Sheets from treating text as a formula
    if ($val !== "" && strpos("=+-@", $val[0]) !== false) {
        $val = "'" . $val;
    }
    return $val;
}

$fields = ["fullName", "usn", "email", "phone", "department", "year", "event", "attendance", "comments"];
$data = [];
foreach ($fields as $f) {
    $data[$f] = clean($_POST[$f] ?? "");
}
$declaration = isset($_POST["declaration"]);

// ---------- Server-side validation ----------
$errors = [];
if (len($data["fullName"]) < 3) $errors[] = "Please enter a valid full name.";
if (len($data["usn"]) < 5) $errors[] = "Please enter a valid USN / Student ID.";
if (!filter_var($data["email"], FILTER_VALIDATE_EMAIL)) $errors[] = "Please enter a valid email address.";
if (!preg_match('/^[6-9][0-9]{9}$/', $data["phone"])) $errors[] = "Please enter a valid 10-digit mobile number.";
if ($data["department"] === "" || $data["year"] === "" || $data["event"] === "" || $data["attendance"] === "") $errors[] = "Please complete all academic and event selections.";
if (!$declaration) $errors[] = "Please accept the declaration.";
if (len($data["comments"]) > 300) $errors[] = "Additional requirements must be 300 characters or fewer.";

if ($errors) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Registration not completed", "errors" => $errors]);
    exit;
}

$data = ["reference" => "CC" . date("ymd") . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6))] + $data;
$data["submittedAt"] = date("d-M-Y h:i A");

// ---------- Save to Google Sheet (Apps Script web app) ----------
// Set these in Vercel > Project > Settings > Environment Variables
$url   = getenv("SHEETS_URL");
$token = getenv("SHEETS_TOKEN");

if (!$url || !$token) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Server not configured"]);
    exit;
}

$ch = curl_init($url);
curl_setopt_array($ch, [
    CURLOPT_POST           => true,
    CURLOPT_POSTFIELDS     => json_encode(["token" => $token, "data" => $data]),
    CURLOPT_HTTPHEADER     => ["Content-Type: text/plain"],
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_TIMEOUT        => 20,
]);
$resp = curl_exec($ch);
curl_close($ch);

$result = json_decode($resp ?: "", true);
if (!$result || empty($result["success"])) {
    http_response_code(502);
    echo json_encode(["success" => false, "message" => "Could not save your registration. Please try again."]);
    exit;
}

echo json_encode(["success" => true, "data" => $data]);
