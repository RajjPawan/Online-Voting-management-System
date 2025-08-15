<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../database/config.php';

class ElectionsAPI {
    private $db;

    public function __construct($database) {
        $this->db = $database;
    }

    public function handleRequest() {
        $method = $_SERVER['REQUEST_METHOD'];

        try {
            switch ($method) {
                case 'GET':
                    if (isset($_GET['id'])) {
                        $this->getElection($_GET['id']);
                    } elseif (isset($_GET['active'])) {
                        $this->getActiveElections();
                    } else {
                        $this->getElections();
                    }
                    break;
                case 'POST':
                    $this->createElection();
                    break;
                case 'PUT':
                    $this->updateElection();
                    break;
                case 'DELETE':
                    $input = json_decode(file_get_contents('php://input'), true);
                    $this->deleteElection($input['id']);
                    break;
                default:
                    $this->sendResponse(['success' => false, 'message' => 'Method not allowed'], 405);
            }
        } catch (Exception $e) {
            error_log("Elections API Error: " . $e->getMessage());
            $this->sendResponse(['success' => false, 'message' => 'Internal server error'], 500);
        }
    }

    private function getElections() {
        $sql = "SELECT e.*, 
                       au.full_name as created_by_name,
                       COUNT(DISTINCT c.candidate_id) as candidate_count,
                       COUNT(DISTINCT v.vote_id) as vote_count
                FROM elections e 
                LEFT JOIN admin_users au ON e.created_by = au.admin_id
                LEFT JOIN candidates c ON e.election_id = c.election_id AND c.status = 'Active'
                LEFT JOIN votes v ON e.election_id = v.election_id AND v.is_valid = TRUE
                GROUP BY e.election_id
                ORDER BY e.start_date DESC";

        $elections = $this->db->fetchAll($sql);

        $this->sendResponse([
            'success' => true,
            'elections' => $elections
        ]);
    }

    private function getActiveElections() {
        $sql = "SELECT * FROM elections 
                WHERE status IN ('Scheduled', 'Active') 
                AND start_date >= CURDATE()
                ORDER BY start_date ASC";

        $elections = $this->db->fetchAll($sql);

        $this->sendResponse([
            'success' => true,
            'elections' => $elections
        ]);
    }

    private function getElection($id) {
        $sql = "SELECT e.*, 
                       au.full_name as created_by_name
                FROM elections e 
                LEFT JOIN admin_users au ON e.created_by = au.admin_id
                WHERE e.election_id = ?";

        $election = $this->db->fetchOne($sql, [$id]);

        if ($election) {
            // Get candidate count
            $candidateCount = $this->db->fetchOne(
                "SELECT COUNT(*) as count FROM candidates WHERE election_id = ? AND status = 'Active'",
                [$id]
            );
            $election['candidate_count'] = $candidateCount['count'];

            // Get vote count
            $voteCount = $this->db->fetchOne(
                "SELECT COUNT(*) as count FROM votes WHERE election_id = ? AND is_valid = TRUE",
                [$id]
            );
            $election['vote_count'] = $voteCount['count'];

            $this->sendResponse(['success' => true, 'election' => $election]);
        } else {
            $this->sendResponse(['success' => false, 'message' => 'Election not found'], 404);
        }
    }

    private function createElection() {
        $input = json_decode(file_get_contents('php://input'), true);
        
        $validation = $this->validateElectionData($input);
        if (!$validation['valid']) {
            $this->sendResponse([
                'success' => false, 
                'message' => 'Validation failed', 
                'errors' => $validation['errors']
            ], 400);
            return;
        }

        try {
            $sql = "INSERT INTO elections (
                        election_name, election_type, start_date, end_date,
                        start_time, end_time, description, created_by
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";

            $params = [
                $input['election_name'],
                $input['election_type'],
                $input['start_date'],
                $input['end_date'],
                $input['start_time'],
                $input['end_time'],
                $input['description'] ?? null,
                1 // TODO: Get from session
            ];

            $this->db->query($sql, $params);
            $electionId = $this->db->lastInsertId();

            $this->sendResponse([
                'success' => true, 
                'message' => 'Election created successfully',
                'election_id' => $electionId
            ]);

        } catch (Exception $e) {
            error_log("Error creating election: " . $e->getMessage());
            $this->sendResponse(['success' => false, 'message' => 'Error creating election'], 500);
        }
    }

    private function updateElection() {
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($input['election_id'])) {
            $this->sendResponse(['success' => false, 'message' => 'Election ID is required'], 400);
            return;
        }

        $validation = $this->validateElectionData($input, $input['election_id']);
        if (!$validation['valid']) {
            $this->sendResponse([
                'success' => false, 
                'message' => 'Validation failed', 
                'errors' => $validation['errors']
            ], 400);
            return;
        }

        try {
            $sql = "UPDATE elections SET 
                        election_name = ?, election_type = ?, start_date = ?, end_date = ?,
                        start_time = ?, end_time = ?, description = ?, status = ?,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE election_id = ?";

            $params = [
                $input['election_name'],
                $input['election_type'],
                $input['start_date'],
                $input['end_date'],
                $input['start_time'],
                $input['end_time'],
                $input['description'] ?? null,
                $input['status'] ?? 'Scheduled',
                $input['election_id']
            ];

            $this->db->query($sql, $params);

            $this->sendResponse(['success' => true, 'message' => 'Election updated successfully']);

        } catch (Exception $e) {
            error_log("Error updating election: " . $e->getMessage());
            $this->sendResponse(['success' => false, 'message' => 'Error updating election'], 500);
        }
    }

    private function deleteElection($id) {
        if (!$id) {
            $this->sendResponse(['success' => false, 'message' => 'Election ID is required'], 400);
            return;
        }

        try {
            // Check if election has votes
            $voteCount = $this->db->fetchOne(
                "SELECT COUNT(*) as count FROM votes WHERE election_id = ?",
                [$id]
            );

            if ($voteCount['count'] > 0) {
                $this->sendResponse([
                    'success' => false, 
                    'message' => 'Cannot delete election with existing votes'
                ], 400);
                return;
            }

            // Delete election (candidates will be deleted due to CASCADE)
            $this->db->query("DELETE FROM elections WHERE election_id = ?", [$id]);

            $this->sendResponse(['success' => true, 'message' => 'Election deleted successfully']);

        } catch (Exception $e) {
            error_log("Error deleting election: " . $e->getMessage());
            $this->sendResponse(['success' => false, 'message' => 'Error deleting election'], 500);
        }
    }

    private function validateElectionData($data, $electionId = null) {
        $errors = [];

        // Required fields
        if (empty($data['election_name'])) {
            $errors['election_name'] = 'Election name is required';
        }

        if (empty($data['election_type'])) {
            $errors['election_type'] = 'Election type is required';
        }

        if (empty($data['start_date'])) {
            $errors['start_date'] = 'Start date is required';
        }

        if (empty($data['end_date'])) {
            $errors['end_date'] = 'End date is required';
        }

        if (empty($data['start_time'])) {
            $errors['start_time'] = 'Start time is required';
        }

        if (empty($data['end_time'])) {
            $errors['end_time'] = 'End time is required';
        }

        // Validate dates
        if (!empty($data['start_date']) && !empty($data['end_date'])) {
            $startDate = strtotime($data['start_date']);
            $endDate = strtotime($data['end_date']);
            
            if ($startDate > $endDate) {
                $errors['end_date'] = 'End date must be after start date';
            }
            
            // Start date should not be in the past (unless updating existing election)
            if (!$electionId && $startDate < strtotime('today')) {
                $errors['start_date'] = 'Start date cannot be in the past';
            }
        }

        // Validate times
        if (!empty($data['start_time']) && !empty($data['end_time'])) {
            if ($data['start_date'] === $data['end_date']) {
                $startTime = strtotime($data['start_time']);
                $endTime = strtotime($data['end_time']);
                
                if ($startTime >= $endTime) {
                    $errors['end_time'] = 'End time must be after start time';
                }
            }
        }

        return [
            'valid' => empty($errors),
            'errors' => $errors
        ];
    }

    private function sendResponse($data, $statusCode = 200) {
        http_response_code($statusCode);
        echo json_encode($data);
        exit;
    }
}

// Initialize and handle request
try {
    $api = new ElectionsAPI($db);
    $api->handleRequest();
} catch (Exception $e) {
    error_log("Elections API Fatal Error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Internal server error']);
}
?>
