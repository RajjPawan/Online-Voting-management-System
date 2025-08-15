<?php
require_once 'config.php';

echo "Testing database connection...\n";

try {
    $db_instance = new DatabaseConfig();
    $pdo = $db_instance->getConnection();
    echo "Database connection successful.\n";

    echo "Testing 'candidates' table access...\n";
    $stmt = $pdo->query('SELECT 1 FROM candidates LIMIT 1');
    if ($stmt) {
        echo "'candidates' table is accessible.\n";
    } else {
        echo "Error accessing 'candidates' table.\n";
    }

} catch (Exception $e) {
    echo "An error occurred: " . $e->getMessage() . "\n";
}
