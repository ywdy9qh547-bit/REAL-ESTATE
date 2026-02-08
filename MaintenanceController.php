<?php
require_once __DIR__ . '/../models/Maintenance.php';
require_once __DIR__ . '/../utils/Response.php';
require_once __DIR__ . '/../utils/Security.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';

class MaintenanceController {
    private $maintenance;
    
    public function __construct() {
        $this->maintenance = new Maintenance();
    }
    
    public function create($data) {
        $user_id = authMiddleware::authenticate();
        
        if (empty($data['title']) || empty($data['description']) || empty($data['property_id'])) {
            Response::error('Title, description and property ID are required');
        }
        
        $this->maintenance->property_id = (int)$data['property_id'];
        $this->maintenance->tenant_id = (int)($data['tenant_id'] ?? $user_id);
        $this->maintenance->title = Security::sanitize($data['title']);
        $this->maintenance->description = Security::sanitize($data['description']);
        $this->maintenance->request_date = date('Y-m-d');
        $this->maintenance->priority = Security::sanitize($data['priority'] ?? 'medium');
        $this->maintenance->status = 'pending';
        
        if ($this->maintenance->create()) {
            Response::success('Maintenance request submitted', [
                'request_id' => $this->maintenance->request_id
            ]);
        } else {
            Response::error('Failed to submit maintenance request');
        }
    }
    
    public function getAll($filters = []) {
        AuthController::authenticate();
        
        $requests = $this->maintenance->getAll($filters);
        Response::success('Maintenance requests retrieved', $requests);
    }
    
    public function updateStatus($id, $data) {
        AuthMiddleware::authorize(['admin', 'agent']);
        
        if (empty($data['status'])) {
            Response::error('Status is required');
        }
        
        $allowed_statuses = ['pending', 'in_progress', 'completed', 'cancelled'];
        
        if (!in_array($data['status'], $allowed_statuses)) {
            Response::error('Invalid status value');
        }
        
        $assigned_to = !empty($data['assigned_to']) ? (int)$data['assigned_to'] : null;
        $completion_date = !empty($data['completion_date']) ? Security::sanitize($data['completion_date']) : null;
        
        if ($this->maintenance->updateStatus($id, $data['status'], $assigned_to, $completion_date)) {
            Response::success('Maintenance request updated');
        } else {
            Response::error('Failed to update maintenance request');
        }
    }
    
    public function getStatistics() {
        AuthMiddleware::authenticate();
        
        $stats = $this->maintenance->getStatistics();
        Response::success('Maintenance statistics retrieved', $stats);
    }
}
?>