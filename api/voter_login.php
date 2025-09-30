<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

session_start();

require_once '../database/config.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['status' => 'error', 'message' => 'Method Not Allowed']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);

$username = $input['username'] ?? '';
$password = $input['password'] ?? '';

if (empty($username) || empty($password)) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Username and password are required.']);
    exit;
}

try {
    $db = new DatabaseConfig();
    $pdo = $db->getConnection();

    // Check if the user exists with the given username or email
    $stmt = $pdo->prepare("SELECT voter_id, epic_number, email, password_hash, registration_status FROM voters WHERE epic_number = :username OR email = :username");
    $stmt->execute([':username' => $username]);
    $voter = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$voter) {
        http_response_code(401);
        echo json_encode(['status' => 'error', 'message' => 'Invalid credentials.']);
        exit;
    }

    // Verify the password
    if (!password_verify($password, $voter['password_hash'])) {
        http_response_code(401);
        echo json_encode(['status' => 'error', 'message' => 'Invalid credentials.']);
        exit;
    }

    // Check if the voter's registration is approved
    if ($voter['registration_status'] !== 'Approved') {
        http_response_code(403);
        echo json_encode(['status' => 'error', 'message' => 'Your registration is ' . strtolower($voter['registration_status']) . '. Please wait for approval.']);
        exit;
    }

    // Set session variables
    $_SESSION['voter_id'] = $voter['voter_id'];
    $_SESSION['epic_number'] = $voter['epic_number'];
    $_SESSION['user_role'] = 'voter';

    echo json_encode(['status' => 'success', 'message' => 'Login successful.', 'redirect' => 'voter-dashboard.html']);

} catch (Exception $e) {
    http_response_code(500);
    error_log('Login Error: ' . $e->getMessage());
    echo json_encode(['status' => 'error', 'message' => 'An internal server error occurred.']);
}
