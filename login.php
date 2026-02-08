<?php
// login.php

// Include required files
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../controllers/AuthController.php';

// Enable CORS
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

// Handle preflight request
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Get database connection
$database = new Database();
$db = $database->getConnection();

// Initialize controller WITH database connection
$AuthController = new AuthController($db);

// Get posted data
$data = json_decode(file_get_contents("php://input"), true);

// Handle request
if ($_SERVER['REQUEST_METHOD'] == 'POST') {
    if (isset($data['email']) && isset($data['password'])) {
        $result = $AuthController->login($data['email'], $data['password']);
        echo json_encode($result);
    } else {
        http_response_code(400);
        echo json_encode([
            'status' => 'error',
            'message' => 'Email and password are required'
        ]);
    }
} else {
    http_response_code(405);
    echo json_encode([
        'status' => 'error',
        'message' => 'Method not allowed'
    ]);
}
?>