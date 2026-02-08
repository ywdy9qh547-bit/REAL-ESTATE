<?php
// search.php

// Include required files
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../controllers/PropertyController.php';

// Enable CORS
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: GET");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

// Initialize database connection
$database = new Database();
$db = $database->getConnection();

// Initialize controller WITH database connection
$propertyController = new PropertyController($db);

// Get query parameters
$query = $_GET;

// Prepare filters - based on what your PropertyController expects
$filters = [
    'type' => isset($query['type']) && !empty($query['type']) ? $query['type'] : null,
    'location' => isset($query['location']) && !empty($query['location']) ? $query['location'] : 
                 (isset($query['city']) && !empty($query['city']) ? $query['city'] : null),
    'status' => isset($query['status']) && !empty($query['status']) ? $query['status'] : null,
    'min_price' => isset($query['min_price']) && is_numeric($query['min_price']) ? floatval($query['min_price']) : null,
    'max_price' => isset($query['max_price']) && is_numeric($query['max_price']) ? floatval($query['max_price']) : null,
    'bedrooms' => isset($query['bedrooms']) && is_numeric($query['bedrooms']) ? intval($query['bedrooms']) : null,
    'bathrooms' => isset($query['bathrooms']) && is_numeric($query['bathrooms']) ? intval($query['bathrooms']) : null
];

// Remove null and empty values
$filters = array_filter($filters, function($value) {
    return $value !== null && $value !== '';
});

// Handle request
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        // Check if there's a search query parameter
        if (isset($query['q']) && !empty(trim($query['q']))) {
            // Use searchProperties method if search term exists
            $searchTerm = trim($query['q']);
            $result = $propertyController->searchProperties($searchTerm, $filters);
        } else {
            // Use getAllProperties method for general filtering
            $result = $propertyController->getAllProperties($filters);
        }
        
        // Output the result as JSON
        echo json_encode($result);
        
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode([
            'status' => 'error',
            'message' => 'Server error: ' . $e->getMessage()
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