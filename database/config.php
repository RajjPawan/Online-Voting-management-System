<?php
// Database configuration for E-JanMat Digital Voting System
class DatabaseConfig {
    private $host = 'localhost';
    private $database = 'ejanmat_voting';
    private $username = 'root';
    private $password = '';
    private $charset = 'utf8mb4';
    private $pdo;

    public function __construct() {
        $this->connect();
    }

    private function connect() {
        $dsn = "mysql:host={$this->host};dbname={$this->database};charset={$this->charset}";
        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];

        try {
            $this->pdo = new PDO($dsn, $this->username, $this->password, $options);
        } catch (PDOException $e) {
            throw new PDOException($e->getMessage(), (int)$e->getCode());
        }
    }

    public function getConnection() {
        return $this->pdo;
    }

    // Helper method to execute queries
    public function query($sql, $params = []) {
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt;
    }

    // Helper method to fetch single row
    public function fetchOne($sql, $params = []) {
        $stmt = $this->query($sql, $params);
        return $stmt->fetch();
    }

    // Helper method to fetch all rows
    public function fetchAll($sql, $params = []) {
        $stmt = $this->query($sql, $params);
        return $stmt->fetchAll();
    }

    // Helper method to get last insert ID
    public function lastInsertId() {
        return $this->pdo->lastInsertId();
    }

    // Helper method to begin transaction
    public function beginTransaction() {
        return $this->pdo->beginTransaction();
    }

    // Helper method to commit transaction
    public function commit() {
        return $this->pdo->commit();
    }

    // Helper method to rollback transaction
    public function rollback() {
        return $this->pdo->rollback();
    }
}

// Initialize database connection
try {
    $db = new DatabaseConfig();
} catch (Exception $e) {
    error_log("Database connection failed: " . $e->getMessage());
    die("Database connection failed. Please check your configuration.");
}
?>
