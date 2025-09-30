<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

session_start();

require_once '../database/config.php';

header('Content-Type: application/json');

// Mock voter ID for testing. In a real application, this would come from a secure session after login.
if (!isset($_SESSION['voter_id'])) {
    // For development, we can hardcode a voter_id. Remove this in production.
    // $_SESSION['voter_id'] = 1; 
    // In a real scenario, you should return an error if the user is not logged in.
     http_response_code(401);
     echo json_encode(['status' => 'error', 'message' => 'Unauthorized: Voter not logged in.']);
     exit;
}

$voterId = $_SESSION['voter_id'];
$action = $_POST['action'] ?? $_GET['action'] ?? '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $data = json_decode(file_get_contents('php://input'), true);
    $action = $data['action'] ?? $action;
}


try {
    $db = new DatabaseConfig();
    $pdoconnection = $db->getConnection();

    switch ($action) {
        case 'check_status':
            $electionId = isset($_GET['election_id']) ? (int)$_GET['election_id'] : 0;
            if (!$electionId) {
                throw new Exception('Election ID is required.');
            }

            $stmt = $pdoconnection->prepare("SELECT COUNT(*) FROM votes WHERE voter_id = ? AND election_id = ?");
            $stmt->execute([$voterId, $electionId]);
            $hasVoted = $stmt->fetchColumn() > 0;

            echo json_encode(['status' => 'success', 'voted' => $hasVoted]);
            break;

        case 'request_otp':
            // Generate a 6-digit OTP
            $otp = rand(100000, 999999);
            $_SESSION['vote_otp'] = $otp;
            $_SESSION['otp_timestamp'] = time();

            // In a real application, you would send this OTP via SMS or email.
            // For this simulation, we'll just return it in the response for testing.
            error_log("Generated OTP for voter $voterId: $otp"); // Log for debugging

            echo json_encode(['status' => 'success', 'message' => 'OTP has been generated.', 'otp' => $otp]); // Remove 'otp' in production
            break;

        case 'verify_otp_and_vote':
            $input = json_decode(file_get_contents('php://input'), true);
            $otp = $input['otp'] ?? '';
            $electionId = $input['election_id'] ?? 0;
            $candidateId = $input['candidate_id'] ?? 0;

            if (empty($otp) || empty($electionId) || empty($candidateId)) {
                throw new Exception('Missing required parameters.');
            }

            if (!isset($_SESSION['vote_otp']) || !isset($_SESSION['otp_timestamp'])) {
                throw new Exception('OTP not requested or session expired.');
            }

            // OTP valid for 5 minutes (300 seconds)
            if ((time() - $_SESSION['otp_timestamp']) > 300) {
                unset($_SESSION['vote_otp'], $_SESSION['otp_timestamp']);
                throw new Exception('OTP has expired.');
            }

            if ($_SESSION['vote_otp'] != $otp) {
                throw new Exception('Invalid OTP.');
            }

            // Check if voter has already voted (double-check)
            $stmt = $pdoconnection->prepare("SELECT COUNT(*) FROM votes WHERE voter_id = ? AND election_id = ?");
            $stmt->execute([$voterId, $electionId]);
            if ($stmt->fetchColumn() > 0) {
                throw new Exception('You have already voted in this election.');
            }
            
            // Get constituency ID from voter's profile
            $stmt = $pdoconnection->prepare("SELECT constituency_id FROM voters WHERE voter_id = ?");
            $stmt->execute([$voterId]);
            $constituencyId = $stmt->fetchColumn();

            if (!$constituencyId) {
                throw new Exception('Could not determine voter constituency.');
            }

            // Insert the vote
            $stmt = $pdoconnection->prepare("
                INSERT INTO votes (voter_id, candidate_id, election_id, constituency_id, ip_address, user_agent)
                VALUES (?, ?, ?, ?, ?, ?)
            ");
            $ipAddress = $_SERVER['REMOTE_ADDR'];
            $userAgent = $_SERVER['HTTP_USER_AGENT'];
            $stmt->execute([$voterId, $candidateId, $electionId, $constituencyId, $ipAddress, $userAgent]);

            // Clear OTP from session
            unset($_SESSION['vote_otp'], $_SESSION['otp_timestamp']);

            echo json_encode(['status' => 'success', 'message' => 'Your vote has been cast successfully!']);
            break;

        default:
            throw new Exception('Invalid action specified.');
    }
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => $e->getMessage()]);
}
