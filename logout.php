<?php
require_once __DIR__ . '/../../controllers/AuthController.php';

// Enable CORS
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

// Initialize controller
$authController = new AuthController();

// Handle request
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $authController->logout();
} else {
    http_response_code(405);
    echo json_encode([
        'status' => 'error',
        'message' => 'Method not allowed'
    ]);
}
?>