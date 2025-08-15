<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../database/config.php';

class VotersAPI {
    private $db;
    
    public function __construct() {
        $this->db = new Database();
    }
    
    public function handleRequest() {
        $method = $_SERVER['REQUEST_METHOD'];
        $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        $pathParts = explode('/', trim($path, '/'));
        
        try {
            switch ($method) {
                case 'GET':
                    if (isset($_GET['id'])) {
                        $this->getVoter($_GET['id']);
                    } elseif (isset($_GET['constituency_id'])) {
                        $this->getVotersByConstituency($_GET['constituency_id']);
                    } elseif (isset($_GET['export']) && $_GET['export'] === 'csv') {
                        $this->exportVotersCSV();
                    } else {
                        $this->getVoters();
                    }
                    break;
                    
                case 'POST':
                    $this->createVoter();
                    break;
                    
                case 'PUT':
                    if (isset($_GET['id'])) {
                        $this->updateVoter($_GET['id']);
                    } else {
                        throw new Exception('Voter ID required for update');
                    }
                    break;
                    
                case 'DELETE':
                    if (isset($_GET['id'])) {
                        $this->deleteVoter($_GET['id']);
                    } else {
                        throw new Exception('Voter ID required for deletion');
                    }
                    break;
                    
                default:
                    throw new Exception('Method not allowed');
            }
        } catch (Exception $e) {
            http_response_code(400);
            echo json_encode(['error' => $e->getMessage()]);
        }
    }
    
    private function getVoters() {
        $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 20;
        $search = isset($_GET['search']) ? $_GET['search'] : '';
        $constituency = isset($_GET['constituency']) ? $_GET['constituency'] : '';
        
        $offset = ($page - 1) * $limit;
        
        $whereClause = "WHERE 1=1";
        $params = [];
        
        if (!empty($search)) {
            $whereClause .= " AND (v.first_name LIKE ? OR v.last_name LIKE ? OR v.voter_id LIKE ? OR v.email LIKE ?)";
            $searchTerm = "%$search%";
            $params = array_merge($params, [$searchTerm, $searchTerm, $searchTerm, $searchTerm]);
        }
        
        if (!empty($constituency)) {
            $whereClause .= " AND v.constituency_id = ?";
            $params[] = $constituency;
        }
        
        $sql = "SELECT v.*, c.name as constituency_name 
                FROM voters v 
                LEFT JOIN constituencies c ON v.constituency_id = c.id 
                $whereClause 
                ORDER BY v.created_at DESC 
                LIMIT ? OFFSET ?";
        
        $params[] = $limit;
        $params[] = $offset;
        
        $voters = $this->db->query($sql, $params);
        
        // Get total count
        $countSql = "SELECT COUNT(*) as total FROM voters v $whereClause";
        $countParams = array_slice($params, 0, -2); // Remove limit and offset
        $totalResult = $this->db->query($countSql, $countParams);
        $total = $totalResult[0]['total'];
        
        echo json_encode([
            'voters' => $voters,
            'pagination' => [
                'page' => $page,
                'limit' => $limit,
                'total' => (int)$total,
                'pages' => ceil($total / $limit)
            ]
        ]);
    }
    
    private function getVoter($id) {
        $sql = "SELECT v.*, c.name as constituency_name 
                FROM voters v 
                LEFT JOIN constituencies c ON v.constituency_id = c.id 
                WHERE v.id = ?";
        
        $voter = $this->db->query($sql, [$id]);
        
        if (empty($voter)) {
            http_response_code(404);
            echo json_encode(['error' => 'Voter not found']);
            return;
        }
        
        echo json_encode($voter[0]);
    }
    
    private function getVotersByConstituency($constituencyId) {
        $sql = "SELECT v.*, c.name as constituency_name 
                FROM voters v 
                LEFT JOIN constituencies c ON v.constituency_id = c.id 
                WHERE v.constituency_id = ? 
                ORDER BY v.last_name, v.first_name";
        
        $voters = $this->db->query($sql, [$constituencyId]);
        echo json_encode($voters);
    }
    
    private function createVoter() {
        $input = json_decode(file_get_contents('php://input'), true);
        
        // Validate required fields
        $required = ['voter_id', 'first_name', 'last_name', 'email', 'phone', 'date_of_birth', 'constituency_id', 'address'];
        foreach ($required as $field) {
            if (empty($input[$field])) {
                throw new Exception("Field '$field' is required");
            }
        }
        
        // Check if voter ID already exists
        $existingVoter = $this->db->query("SELECT id FROM voters WHERE voter_id = ?", [$input['voter_id']]);
        if (!empty($existingVoter)) {
            throw new Exception('Voter ID already exists');
        }
        
        // Check if email already exists
        $existingEmail = $this->db->query("SELECT id FROM voters WHERE email = ?", [$input['email']]);
        if (!empty($existingEmail)) {
            throw new Exception('Email already registered');
        }
        
        // Validate constituency exists
        $constituency = $this->db->query("SELECT id FROM constituencies WHERE id = ?", [$input['constituency_id']]);
        if (empty($constituency)) {
            throw new Exception('Invalid constituency');
        }
        
        // Handle file upload for profile photo
        $profilePhoto = null;
        if (isset($_FILES['profile_photo']) && $_FILES['profile_photo']['error'] === UPLOAD_ERR_OK) {
            $profilePhoto = $this->handleFileUpload($_FILES['profile_photo'], 'profile_photos');
        }
        
        $sql = "INSERT INTO voters (voter_id, first_name, last_name, email, phone, date_of_birth, 
                constituency_id, address, profile_photo, status, created_at) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW())";
        
        $params = [
            $input['voter_id'],
            $input['first_name'],
            $input['last_name'],
            $input['email'],
            $input['phone'],
            $input['date_of_birth'],
            $input['constituency_id'],
            $input['address'],
            $profilePhoto
        ];
        
        $result = $this->db->execute($sql, $params);
        
        if ($result) {
            $voterId = $this->db->getConnection()->lastInsertId();
            echo json_encode([
                'success' => true,
                'message' => 'Voter created successfully',
                'voter_id' => $voterId
            ]);
        } else {
            throw new Exception('Failed to create voter');
        }
    }
    
    private function updateVoter($id) {
        $input = json_decode(file_get_contents('php://input'), true);
        
        // Check if voter exists
        $existingVoter = $this->db->query("SELECT * FROM voters WHERE id = ?", [$id]);
        if (empty($existingVoter)) {
            http_response_code(404);
            echo json_encode(['error' => 'Voter not found']);
            return;
        }
        
        $updateFields = [];
        $params = [];
        
        $allowedFields = ['first_name', 'last_name', 'email', 'phone', 'date_of_birth', 'constituency_id', 'address', 'status'];
        
        foreach ($allowedFields as $field) {
            if (isset($input[$field])) {
                $updateFields[] = "$field = ?";
                $params[] = $input[$field];
            }
        }
        
        if (empty($updateFields)) {
            throw new Exception('No fields to update');
        }
        
        $updateFields[] = "updated_at = NOW()";
        $params[] = $id;
        
        $sql = "UPDATE voters SET " . implode(', ', $updateFields) . " WHERE id = ?";
        
        $result = $this->db->execute($sql, $params);
        
        if ($result) {
            echo json_encode([
                'success' => true,
                'message' => 'Voter updated successfully'
            ]);
        } else {
            throw new Exception('Failed to update voter');
        }
    }
    
    private function deleteVoter($id) {
        // Check if voter exists
        $existingVoter = $this->db->query("SELECT * FROM voters WHERE id = ?", [$id]);
        if (empty($existingVoter)) {
            http_response_code(404);
            echo json_encode(['error' => 'Voter not found']);
            return;
        }
        
        // Check if voter has cast votes
        $votes = $this->db->query("SELECT id FROM votes WHERE voter_id = ?", [$id]);
        if (!empty($votes)) {
            throw new Exception('Cannot delete voter who has cast votes. Consider deactivating instead.');
        }
        
        $result = $this->db->execute("DELETE FROM voters WHERE id = ?", [$id]);
        
        if ($result) {
            echo json_encode([
                'success' => true,
                'message' => 'Voter deleted successfully'
            ]);
        } else {
            throw new Exception('Failed to delete voter');
        }
    }
    
    private function exportVotersCSV() {
        $sql = "SELECT v.voter_id, v.first_name, v.last_name, v.email, v.phone, 
                v.date_of_birth, c.name as constituency, v.address, v.status, v.created_at
                FROM voters v 
                LEFT JOIN constituencies c ON v.constituency_id = c.id 
                ORDER BY v.last_name, v.first_name";
        
        $voters = $this->db->query($sql);
        
        header('Content-Type: text/csv');
        header('Content-Disposition: attachment; filename="voters_' . date('Y-m-d') . '.csv"');
        
        $output = fopen('php://output', 'w');
        
        // CSV headers
        fputcsv($output, [
            'Voter ID', 'First Name', 'Last Name', 'Email', 'Phone', 
            'Date of Birth', 'Constituency', 'Address', 'Status', 'Registered Date'
        ]);
        
        // CSV data
        foreach ($voters as $voter) {
            fputcsv($output, [
                $voter['voter_id'],
                $voter['first_name'],
                $voter['last_name'],
                $voter['email'],
                $voter['phone'],
                $voter['date_of_birth'],
                $voter['constituency'],
                $voter['address'],
                $voter['status'],
                $voter['created_at']
            ]);
        }
        
        fclose($output);
    }
    
    private function handleFileUpload($file, $directory) {
        $uploadDir = "../uploads/$directory/";
        
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }
        
        $allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
        if (!in_array($file['type'], $allowedTypes)) {
            throw new Exception('Invalid file type. Only JPEG, PNG, and GIF are allowed.');
        }
        
        $maxSize = 5 * 1024 * 1024; // 5MB
        if ($file['size'] > $maxSize) {
            throw new Exception('File size too large. Maximum 5MB allowed.');
        }
        
        $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
        $filename = uniqid() . '_' . time() . '.' . $extension;
        $filepath = $uploadDir . $filename;
        
        if (move_uploaded_file($file['tmp_name'], $filepath)) {
            return "uploads/$directory/$filename";
        } else {
            throw new Exception('Failed to upload file');
        }
    }
}

// Handle the request
$api = new VotersAPI();
$api->handleRequest();
?>
