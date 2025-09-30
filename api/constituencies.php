<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once '../database/config.php';

class ConstituenciesAPI {
    private $db;

    public function __construct($database) {
        $this->db = $database;
    }

    public function handleRequest() {
        $method = $_SERVER['REQUEST_METHOD'];

        try {
            if ($method === 'GET') {
                $this->getConstituencies();
            } else {
                $this->sendResponse(['success' => false, 'message' => 'Method not allowed'], 405);
            }
        } catch (Exception $e) {
            error_log("Constituencies API Error: " . $e->getMessage());
            $this->sendResponse(['success' => false, 'message' => 'Internal server error'], 500);
        }
    }

    private function getConstituencies() {
        $sql = "SELECT constituency_id, constituency_name, constituency_code FROM constituencies ORDER BY constituency_name ASC";
        $constituencies = $this->db->fetchAll($sql);

        $this->sendResponse([
            'success' => true,
            'constituencies' => $constituencies
        ]);
    }

    private function sendResponse($data, $statusCode = 200) {
        http_response_code($statusCode);
        echo json_encode($data);
        exit;
    }
}

// Initialize and handle request
try {
    $api = new ConstituenciesAPI($db);
    $api->handleRequest();
} catch (Exception $e) {
    error_log("Constituencies API Fatal Error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Internal server error']);
}
?>
