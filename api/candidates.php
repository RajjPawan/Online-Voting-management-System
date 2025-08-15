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

class CandidatesAPI {
    private $db;
    private $uploadDir = '../uploads/candidates/';

    public function __construct($database) {
        $this->db = $database;
        
        // Create upload directory if it doesn't exist
        if (!file_exists($this->uploadDir)) {
            mkdir($this->uploadDir, 0777, true);
        }
    }

    public function handleRequest() {
        $method = $_SERVER['REQUEST_METHOD'];
        
        // Check for method override
        if ($method === 'POST' && isset($_POST['_method'])) {
            $method = $_POST['_method'];
        }

        try {
            switch ($method) {
                case 'GET':
                    if (isset($_GET['id'])) {
                        $this->getCandidate($_GET['id']);
                    } elseif (isset($_GET['export'])) {
                        $this->exportCandidates();
                    } else {
                        $this->getCandidates();
                    }
                    break;
                case 'POST':
                    $this->createCandidate();
                    break;
                case 'PUT':
                    $this->updateCandidate();
                    break;
                case 'DELETE':
                    $input = json_decode(file_get_contents('php://input'), true);
                    $this->deleteCandidate($input['id']);
                    break;
                default:
                    $this->sendResponse(['success' => false, 'message' => 'Method not allowed'], 405);
            }
        } catch (Exception $e) {
            error_log("Candidates API Error: " . $e->getMessage());
            $this->sendResponse(['success' => false, 'message' => 'Internal server error'], 500);
        }
    }

    private function getCandidates() {
        $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 10;
        $offset = ($page - 1) * $limit;

        // Build WHERE clause based on filters
        $whereConditions = [];
        $params = [];

        if (!empty($_GET['election'])) {
            $whereConditions[] = "c.election_id = ?";
            $params[] = $_GET['election'];
        }

        if (!empty($_GET['constituency'])) {
            $whereConditions[] = "c.constituency_id = ?";
            $params[] = $_GET['constituency'];
        }

        if (!empty($_GET['party'])) {
            $whereConditions[] = "c.party_name = ?";
            $params[] = $_GET['party'];
        }

        if (!empty($_GET['status'])) {
            $whereConditions[] = "c.status = ?";
            $params[] = $_GET['status'];
        }

        if (!empty($_GET['search'])) {
            $whereConditions[] = "(c.candidate_name LIKE ? OR c.party_name LIKE ?)";
            $searchTerm = '%' . $_GET['search'] . '%';
            $params[] = $searchTerm;
            $params[] = $searchTerm;
        }

        $whereClause = !empty($whereConditions) ? 'WHERE ' . implode(' AND ', $whereConditions) : '';

        // Get total count
        $countSql = "SELECT COUNT(*) as total 
                     FROM candidates c 
                     JOIN constituencies co ON c.constituency_id = co.constituency_id 
                     JOIN elections e ON c.election_id = e.election_id 
                     $whereClause";
        
        $totalResult = $this->db->fetchOne($countSql, $params);
        $total = $totalResult['total'];

        // Get candidates with pagination
        $sql = "SELECT c.*, 
                       co.constituency_name, 
                       co.constituency_code,
                       e.election_name,
                       au.full_name as created_by_name
                FROM candidates c 
                JOIN constituencies co ON c.constituency_id = co.constituency_id 
                JOIN elections e ON c.election_id = e.election_id 
                LEFT JOIN admin_users au ON c.created_by = au.admin_id
                $whereClause 
                ORDER BY c.created_at DESC 
                LIMIT ? OFFSET ?";

        $params[] = $limit;
        $params[] = $offset;

        $candidates = $this->db->fetchAll($sql, $params);

        $this->sendResponse([
            'success' => true,
            'candidates' => $candidates,
            'total' => $total,
            'page' => $page,
            'limit' => $limit,
            'totalPages' => ceil($total / $limit)
        ]);
    }

    private function getCandidate($id) {
        $sql = "SELECT c.*, 
                       co.constituency_name, 
                       co.constituency_code,
                       e.election_name,
                       au.full_name as created_by_name
                FROM candidates c 
                JOIN constituencies co ON c.constituency_id = co.constituency_id 
                JOIN elections e ON c.election_id = e.election_id 
                LEFT JOIN admin_users au ON c.created_by = au.admin_id
                WHERE c.candidate_id = ?";

        $candidate = $this->db->fetchOne($sql, [$id]);

        if ($candidate) {
            $this->sendResponse(['success' => true, 'candidate' => $candidate]);
        } else {
            $this->sendResponse(['success' => false, 'message' => 'Candidate not found'], 404);
        }
    }

    private function createCandidate() {
        $validation = $this->validateCandidateData($_POST);
        if (!$validation['valid']) {
            $this->sendResponse([
                'success' => false, 
                'message' => 'Validation failed', 
                'errors' => $validation['errors']
            ], 400);
            return;
        }

        // Check for duplicate candidate in same constituency and election
        $duplicateCheck = $this->db->fetchOne(
            "SELECT candidate_id FROM candidates 
             WHERE candidate_name = ? AND constituency_id = ? AND election_id = ?",
            [$_POST['candidateName'], $_POST['constituencyId'], $_POST['electionId']]
        );

        if ($duplicateCheck) {
            $this->sendResponse([
                'success' => false, 
                'message' => 'A candidate with this name already exists in the selected constituency for this election'
            ], 400);
            return;
        }

        $this->db->beginTransaction();

        try {
            // Handle file upload
            $photoPath = null;
            if (isset($_FILES['candidatePhoto']) && $_FILES['candidatePhoto']['error'] === UPLOAD_ERR_OK) {
                $photoPath = $this->handleFileUpload($_FILES['candidatePhoto']);
            }

            // Insert candidate
            $sql = "INSERT INTO candidates (
                        candidate_name, party_name, party_symbol, constituency_id, election_id,
                        candidate_photo_path, biography, age, education, profession,
                        criminal_cases, assets_declared, contact_email, contact_phone,
                        status, nomination_date, created_by
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

            $params = [
                $_POST['candidateName'],
                $_POST['partyName'],
                $_POST['partySymbol'] ?? null,
                $_POST['constituencyId'],
                $_POST['electionId'],
                $photoPath,
                $_POST['biography'] ?? null,
                !empty($_POST['age']) ? (int)$_POST['age'] : null,
                $_POST['education'] ?? null,
                $_POST['profession'] ?? null,
                !empty($_POST['criminalCases']) ? (int)$_POST['criminalCases'] : 0,
                !empty($_POST['assetsDeclared']) ? (float)$_POST['assetsDeclared'] : null,
                $_POST['contactEmail'] ?? null,
                $_POST['contactPhone'] ?? null,
                $_POST['status'] ?? 'Active',
                !empty($_POST['nominationDate']) ? $_POST['nominationDate'] : null,
                1 // TODO: Get from session
            ];

            $this->db->query($sql, $params);
            $candidateId = $this->db->lastInsertId();

            $this->db->commit();

            $this->sendResponse([
                'success' => true, 
                'message' => 'Candidate created successfully',
                'candidate_id' => $candidateId
            ]);

        } catch (Exception $e) {
            $this->db->rollback();
            error_log("Error creating candidate: " . $e->getMessage());
            $this->sendResponse(['success' => false, 'message' => 'Error creating candidate'], 500);
        }
    }

    private function updateCandidate() {
        $candidateId = $_POST['candidateId'] ?? null;
        if (!$candidateId) {
            $this->sendResponse(['success' => false, 'message' => 'Candidate ID is required'], 400);
            return;
        }

        $validation = $this->validateCandidateData($_POST, $candidateId);
        if (!$validation['valid']) {
            $this->sendResponse([
                'success' => false, 
                'message' => 'Validation failed', 
                'errors' => $validation['errors']
            ], 400);
            return;
        }

        // Check for duplicate candidate in same constituency and election (excluding current)
        $duplicateCheck = $this->db->fetchOne(
            "SELECT candidate_id FROM candidates 
             WHERE candidate_name = ? AND constituency_id = ? AND election_id = ? AND candidate_id != ?",
            [$_POST['candidateName'], $_POST['constituencyId'], $_POST['electionId'], $candidateId]
        );

        if ($duplicateCheck) {
            $this->sendResponse([
                'success' => false, 
                'message' => 'A candidate with this name already exists in the selected constituency for this election'
            ], 400);
            return;
        }

        $this->db->beginTransaction();

        try {
            // Get current candidate data
            $currentCandidate = $this->db->fetchOne(
                "SELECT candidate_photo_path FROM candidates WHERE candidate_id = ?",
                [$candidateId]
            );

            if (!$currentCandidate) {
                $this->sendResponse(['success' => false, 'message' => 'Candidate not found'], 404);
                return;
            }

            // Handle file upload
            $photoPath = $currentCandidate['candidate_photo_path'];
            if (isset($_FILES['candidatePhoto']) && $_FILES['candidatePhoto']['error'] === UPLOAD_ERR_OK) {
                // Delete old photo if exists
                if ($photoPath && file_exists($photoPath)) {
                    unlink($photoPath);
                }
                $photoPath = $this->handleFileUpload($_FILES['candidatePhoto']);
            }

            // Update candidate
            $sql = "UPDATE candidates SET 
                        candidate_name = ?, party_name = ?, party_symbol = ?, 
                        constituency_id = ?, election_id = ?, candidate_photo_path = ?,
                        biography = ?, age = ?, education = ?, profession = ?,
                        criminal_cases = ?, assets_declared = ?, contact_email = ?, 
                        contact_phone = ?, status = ?, nomination_date = ?,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE candidate_id = ?";

            $params = [
                $_POST['candidateName'],
                $_POST['partyName'],
                $_POST['partySymbol'] ?? null,
                $_POST['constituencyId'],
                $_POST['electionId'],
                $photoPath,
                $_POST['biography'] ?? null,
                !empty($_POST['age']) ? (int)$_POST['age'] : null,
                $_POST['education'] ?? null,
                $_POST['profession'] ?? null,
                !empty($_POST['criminalCases']) ? (int)$_POST['criminalCases'] : 0,
                !empty($_POST['assetsDeclared']) ? (float)$_POST['assetsDeclared'] : null,
                $_POST['contactEmail'] ?? null,
                $_POST['contactPhone'] ?? null,
                $_POST['status'] ?? 'Active',
                !empty($_POST['nominationDate']) ? $_POST['nominationDate'] : null,
                $candidateId
            ];

            $this->db->query($sql, $params);
            $this->db->commit();

            $this->sendResponse(['success' => true, 'message' => 'Candidate updated successfully']);

        } catch (Exception $e) {
            $this->db->rollback();
            error_log("Error updating candidate: " . $e->getMessage());
            $this->sendResponse(['success' => false, 'message' => 'Error updating candidate'], 500);
        }
    }

    private function deleteCandidate($id) {
        if (!$id) {
            $this->sendResponse(['success' => false, 'message' => 'Candidate ID is required'], 400);
            return;
        }

        $this->db->beginTransaction();

        try {
            // Get candidate data to delete photo
            $candidate = $this->db->fetchOne(
                "SELECT candidate_photo_path FROM candidates WHERE candidate_id = ?",
                [$id]
            );

            if (!$candidate) {
                $this->sendResponse(['success' => false, 'message' => 'Candidate not found'], 404);
                return;
            }

            // Check if candidate has votes
            $voteCount = $this->db->fetchOne(
                "SELECT COUNT(*) as count FROM votes WHERE candidate_id = ?",
                [$id]
            );

            if ($voteCount['count'] > 0) {
                $this->sendResponse([
                    'success' => false, 
                    'message' => 'Cannot delete candidate with existing votes. Consider marking as withdrawn instead.'
                ], 400);
                return;
            }

            // Delete candidate
            $this->db->query("DELETE FROM candidates WHERE candidate_id = ?", [$id]);

            // Delete photo file if exists
            if ($candidate['candidate_photo_path'] && file_exists($candidate['candidate_photo_path'])) {
                unlink($candidate['candidate_photo_path']);
            }

            $this->db->commit();

            $this->sendResponse(['success' => true, 'message' => 'Candidate deleted successfully']);

        } catch (Exception $e) {
            $this->db->rollback();
            error_log("Error deleting candidate: " . $e->getMessage());
            $this->sendResponse(['success' => false, 'message' => 'Error deleting candidate'], 500);
        }
    }

    private function exportCandidates() {
        // Build WHERE clause based on filters (same as getCandidates)
        $whereConditions = [];
        $params = [];

        if (!empty($_GET['election'])) {
            $whereConditions[] = "c.election_id = ?";
            $params[] = $_GET['election'];
        }

        if (!empty($_GET['constituency'])) {
            $whereConditions[] = "c.constituency_id = ?";
            $params[] = $_GET['constituency'];
        }

        if (!empty($_GET['party'])) {
            $whereConditions[] = "c.party_name = ?";
            $params[] = $_GET['party'];
        }

        if (!empty($_GET['status'])) {
            $whereConditions[] = "c.status = ?";
            $params[] = $_GET['status'];
        }

        $whereClause = !empty($whereConditions) ? 'WHERE ' . implode(' AND ', $whereConditions) : '';

        $sql = "SELECT c.candidate_name, c.party_name, c.party_symbol,
                       co.constituency_name, co.constituency_code,
                       e.election_name, c.age, c.education, c.profession,
                       c.criminal_cases, c.assets_declared, c.status,
                       c.nomination_date, c.created_at
                FROM candidates c 
                JOIN constituencies co ON c.constituency_id = co.constituency_id 
                JOIN elections e ON c.election_id = e.election_id 
                $whereClause 
                ORDER BY c.created_at DESC";

        $candidates = $this->db->fetchAll($sql, $params);

        // Set headers for CSV download
        header('Content-Type: text/csv');
        header('Content-Disposition: attachment; filename="candidates_' . date('Y-m-d') . '.csv"');

        // Output CSV
        $output = fopen('php://output', 'w');
        
        // CSV headers
        fputcsv($output, [
            'Candidate Name', 'Party Name', 'Party Symbol', 'Constituency', 'Constituency Code',
            'Election', 'Age', 'Education', 'Profession', 'Criminal Cases', 'Assets Declared',
            'Status', 'Nomination Date', 'Registration Date'
        ]);

        // CSV data
        foreach ($candidates as $candidate) {
            fputcsv($output, [
                $candidate['candidate_name'],
                $candidate['party_name'],
                $candidate['party_symbol'],
                $candidate['constituency_name'],
                $candidate['constituency_code'],
                $candidate['election_name'],
                $candidate['age'],
                $candidate['education'],
                $candidate['profession'],
                $candidate['criminal_cases'],
                $candidate['assets_declared'],
                $candidate['status'],
                $candidate['nomination_date'],
                $candidate['created_at']
            ]);
        }

        fclose($output);
        exit;
    }

    private function validateCandidateData($data, $candidateId = null) {
        $errors = [];

        // Required fields
        if (empty($data['candidateName'])) {
            $errors['candidateName'] = 'Candidate name is required';
        }

        if (empty($data['partyName'])) {
            $errors['partyName'] = 'Party name is required';
        }

        if (empty($data['electionId'])) {
            $errors['electionId'] = 'Election is required';
        }

        if (empty($data['constituencyId'])) {
            $errors['constituencyId'] = 'Constituency is required';
        }

        // Validate age if provided
        if (!empty($data['age'])) {
            $age = (int)$data['age'];
            if ($age < 25 || $age > 100) {
                $errors['age'] = 'Age must be between 25 and 100';
            }
        }

        // Validate email if provided
        if (!empty($data['contactEmail']) && !filter_var($data['contactEmail'], FILTER_VALIDATE_EMAIL)) {
            $errors['contactEmail'] = 'Invalid email format';
        }

        // Validate election exists and is not completed
        if (!empty($data['electionId'])) {
            $election = $this->db->fetchOne(
                "SELECT status FROM elections WHERE election_id = ?",
                [$data['electionId']]
            );
            
            if (!$election) {
                $errors['electionId'] = 'Selected election does not exist';
            } elseif ($election['status'] === 'Completed') {
                $errors['electionId'] = 'Cannot add candidates to completed elections';
            }
        }

        // Validate constituency exists
        if (!empty($data['constituencyId'])) {
            $constituency = $this->db->fetchOne(
                "SELECT constituency_id FROM constituencies WHERE constituency_id = ?",
                [$data['constituencyId']]
            );
            
            if (!$constituency) {
                $errors['constituencyId'] = 'Selected constituency does not exist';
            }
        }

        return [
            'valid' => empty($errors),
            'errors' => $errors
        ];
    }

    private function handleFileUpload($file) {
        $allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
        $maxSize = 5 * 1024 * 1024; // 5MB

        if (!in_array($file['type'], $allowedTypes)) {
            throw new Exception('Invalid file type. Only JPG, PNG, and GIF are allowed.');
        }

        if ($file['size'] > $maxSize) {
            throw new Exception('File size too large. Maximum 5MB allowed.');
        }

        $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
        $filename = uniqid('candidate_') . '.' . $extension;
        $filepath = $this->uploadDir . $filename;

        if (!move_uploaded_file($file['tmp_name'], $filepath)) {
            throw new Exception('Failed to upload file.');
        }

        return $filepath;
    }

    private function sendResponse($data, $statusCode = 200) {
        http_response_code($statusCode);
        echo json_encode($data);
        exit;
    }
}

// Initialize and handle request
try {
    $api = new CandidatesAPI($db);
    $api->handleRequest();
} catch (Exception $e) {
    error_log("Candidates API Fatal Error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Internal server error']);
}
?>
