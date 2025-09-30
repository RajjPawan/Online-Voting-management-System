<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

session_start();

require_once '../database/config.php';

header('Content-Type: application/json');

// Check if voter is logged in
if (!isset($_SESSION['voter_id'])) {
    http_response_code(401);
    echo json_encode(['status' => 'error', 'message' => 'Unauthorized: Please log in.']);
    exit;
}

$voterId = $_SESSION['voter_id'];

try {
    $db = new DatabaseConfig();
    $pdo = $db->getConnection();

    // 1. Fetch Voter Details
    $stmt = $pdo->prepare("
        SELECT 
            v.first_name, v.last_name, v.email, v.profile_photo_path, v.registration_status, 
            c.constituency_name
        FROM voters v
        JOIN constituencies c ON v.constituency_id = c.constituency_id
        WHERE v.voter_id = ?
    ");
    $stmt->execute([$voterId]);
    $voterDetails = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$voterDetails) {
        throw new Exception('Voter not found.');
    }

    // 2. Fetch Active Election for the voter's constituency
    $stmt = $pdo->prepare("
        SELECT 
            e.election_id, e.election_name, e.start_date, e.end_date, e.start_time, e.end_time
        FROM elections e
        WHERE e.status = 'Active'
        LIMIT 1
    ");
    // In a more complex system, you might link elections to specific constituencies.
    // For now, we assume a general active election is available to all.
    $stmt->execute();
    $activeElection = $stmt->fetch(PDO::FETCH_ASSOC);

    // 3. Check Voting Status for the active election
    $votingStatus = 'Eligible';
    if ($activeElection) {
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM votes WHERE voter_id = ? AND election_id = ?");
        $stmt->execute([$voterId, $activeElection['election_id']]);
        if ($stmt->fetchColumn() > 0) {
            $votingStatus = 'Voted';
        }
    }

    // 4. Mock Notifications (in a real app, this would come from a database table)
    $notifications = [
        [
            'id' => 1,
            'type' => 'reminder',
            'title' => 'Election Reminder',
            'message' => 'The General Election 2024 is currently active. Cast your vote!',
            'time' => '2 hours ago',
            'read' => false
        ],
        [
            'id' => 2,
            'type' => 'approval',
            'title' => 'Registration Approved',
            'message' => 'Your voter registration is approved. You are eligible to vote.',
            'time' => '1 day ago',
            'read' => true
        ]
    ];

    // Assemble the dashboard data
    $dashboardData = [
        'voter' => [
            'fullName' => trim($voterDetails['first_name'] . ' ' . $voterDetails['last_name']),
            'profilePhoto' => $voterDetails['profile_photo_path'] ?? 'assets/images/default-profile.png',
            'constituency' => $voterDetails['constituency_name']
        ],
        'stats' => [
            'registrationStatus' => $voterDetails['registration_status'],
            'votingStatus' => $activeElection ? $votingStatus : 'No Active Election',
            'nextElectionDate' => $activeElection ? date('M d, Y', strtotime($activeElection['start_date'])) : 'N/A',
            'nextElectionName' => $activeElection ? $activeElection['election_name'] : 'N/A'
        ],
        'activeElection' => $activeElection,
        'notifications' => $notifications
    ];

    echo json_encode(['status' => 'success', 'data' => $dashboardData]);

} catch (Exception $e) {
    http_response_code(500);
    error_log('Dashboard Error: ' . $e->getMessage());
    echo json_encode(['status' => 'error', 'message' => 'An internal server error occurred.']);
}
