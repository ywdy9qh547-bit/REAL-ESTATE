<?php

class PropertyController {
    private $db;
    
    public function __construct($database) {
        $this->db = $database;
    }
    
    // Get all properties
    public function getAllProperties($filters = []) {
        try {
            $query = "SELECT p.*, u.full_name as owner_name 
                     FROM properties p 
                     LEFT JOIN users u ON p.owner_id = u.id 
                     WHERE 1=1";
            
            $params = [];
            
            // Apply filters
            if (!empty($filters['type'])) {
                $query .= " AND p.type = :type";
                $params[':type'] = $filters['type'];
            }
            
            if (!empty($filters['location'])) {
                $query .= " AND p.location LIKE :location";
                $params[':location'] = "%{$filters['location']}%";
            }
            
            if (!empty($filters['min_price'])) {
                $query .= " AND p.price >= :min_price";
                $params[':min_price'] = $filters['min_price'];
            }
            
            if (!empty($filters['max_price'])) {
                $query .= " AND p.price <= :max_price";
                $params[':max_price'] = $filters['max_price'];
            }
            
            $query .= " ORDER BY p.created_at DESC";
            
            $stmt = $this->db->prepare($query);
            $stmt->execute($params);
            
            $properties = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            return [
                'status' => 'success',
                'count' => count($properties),
                'properties' => $properties
            ];
            
        } catch (PDOException $e) {
            return [
                'status' => 'error',
                'message' => 'Database error: ' . $e->getMessage()
            ];
        }
    }
    
    // Get single property
    public function getPropertyById($id) {
        try {
            $query = "SELECT p.*, u.full_name as owner_name, u.phone as owner_phone, u.email as owner_email
                     FROM properties p 
                     LEFT JOIN users u ON p.owner_id = u.id 
                     WHERE p.id = :id";
            
            $stmt = $this->db->prepare($query);
            $stmt->bindParam(":id", $id);
            $stmt->execute();
            
            if ($stmt->rowCount() > 0) {
                $property = $stmt->fetch(PDO::FETCH_ASSOC);
                
                // Get property images
                $imagesQuery = "SELECT image_url FROM property_images WHERE property_id = :id";
                $imagesStmt = $this->db->prepare($imagesQuery);
                $imagesStmt->bindParam(":id", $id);
                $imagesStmt->execute();
                $property['images'] = $imagesStmt->fetchAll(PDO::FETCH_COLUMN, 0);
                
                return [
                    'status' => 'success',
                    'property' => $property
                ];
            }
            
            return [
                'status' => 'error',
                'message' => 'Property not found'
            ];
            
        } catch (PDOException $e) {
            return [
                'status' => 'error',
                'message' => 'Database error: ' . $e->getMessage()
            ];
        }
    }
    
    // Create new property
    public function createProperty($data, $owner_id) {
        try {
            $query = "INSERT INTO properties (
                title, description, type, location, price, bedrooms, 
                bathrooms, area, owner_id, status, created_at
            ) VALUES (
                :title, :description, :type, :location, :price, :bedrooms,
                :bathrooms, :area, :owner_id, 'available', NOW()
            )";
            
            $stmt = $this->db->prepare($query);
            $stmt->bindParam(":title", $data['title']);
            $stmt->bindParam(":description", $data['description']);
            $stmt->bindParam(":type", $data['type']);
            $stmt->bindParam(":location", $data['location']);
            $stmt->bindParam(":price", $data['price']);
            $stmt->bindParam(":bedrooms", $data['bedrooms']);
            $stmt->bindParam(":bathrooms", $data['bathrooms']);
            $stmt->bindParam(":area", $data['area']);
            $stmt->bindParam(":owner_id", $owner_id);
            
            if ($stmt->execute()) {
                $property_id = $this->db->lastInsertId();
                
                // Save images if provided
                if (!empty($data['images'])) {
                    $this->savePropertyImages($property_id, $data['images']);
                }
                
                return [
                    'status' => 'success',
                    'message' => 'Property created successfully',
                    'property_id' => $property_id
                ];
            }
            
            return [
                'status' => 'error',
                'message' => 'Failed to create property'
            ];
            
        } catch (PDOException $e) {
            return [
                'status' => 'error',
                'message' => 'Database error: ' . $e->getMessage()
            ];
        }
    }
    
    // Update property
    public function updateProperty($id, $data, $user_id, $user_role) {
        try {
            // Check if user owns the property or is admin
            $checkQuery = "SELECT owner_id FROM properties WHERE id = :id";
            $checkStmt = $this->db->prepare($checkQuery);
            $checkStmt->bindParam(":id", $id);
            $checkStmt->execute();
            
            if ($checkStmt->rowCount() == 0) {
                return [
                    'status' => 'error',
                    'message' => 'Property not found'
                ];
            }
            
            $property = $checkStmt->fetch(PDO::FETCH_ASSOC);
            
            if ($property['owner_id'] != $user_id && $user_role != 'admin') {
                return [
                    'status' => 'error',
                    'message' => 'Unauthorized to update this property'
                ];
            }
            
            // Build update query
            $query = "UPDATE properties SET ";
            $updates = [];
            $params = [':id' => $id];
            
            $fields = ['title', 'description', 'type', 'location', 'price', 
                      'bedrooms', 'bathrooms', 'area', 'status'];
            
            foreach ($fields as $field) {
                if (isset($data[$field])) {
                    $updates[] = "$field = :$field";
                    $params[":$field"] = $data[$field];
                }
            }
            
            if (empty($updates)) {
                return [
                    'status' => 'error',
                    'message' => 'No data to update'
                ];
            }
            
            $query .= implode(", ", $updates) . " WHERE id = :id";
            
            $stmt = $this->db->prepare($query);
            
            if ($stmt->execute($params)) {
                return [
                    'status' => 'success',
                    'message' => 'Property updated successfully'
                ];
            }
            
            return [
                'status' => 'error',
                'message' => 'Failed to update property'
            ];
            
        } catch (PDOException $e) {
            return [
                'status' => 'error',
                'message' => 'Database error: ' . $e->getMessage()
            ];
        }
    }
    
    // Delete property
    public function deleteProperty($id, $user_id, $user_role) {
        try {
            // Check if user owns the property or is admin
            $checkQuery = "SELECT owner_id FROM properties WHERE id = :id";
            $checkStmt = $this->db->prepare($checkQuery);
            $checkStmt->bindParam(":id", $id);
            $checkStmt->execute();
            
            if ($checkStmt->rowCount() == 0) {
                return [
                    'status' => 'error',
                    'message' => 'Property not found'
                ];
            }
            
            $property = $checkStmt->fetch(PDO::FETCH_ASSOC);
            
            if ($property['owner_id'] != $user_id && $user_role != 'admin') {
                return [
                    'status' => 'error',
                    'message' => 'Unauthorized to delete this property'
                ];
            }
            
            // Delete property images first
            $deleteImagesQuery = "DELETE FROM property_images WHERE property_id = :id";
            $deleteImagesStmt = $this->db->prepare($deleteImagesQuery);
            $deleteImagesStmt->bindParam(":id", $id);
            $deleteImagesStmt->execute();
            
            // Delete property
            $query = "DELETE FROM properties WHERE id = :id";
            $stmt = $this->db->prepare($query);
            $stmt->bindParam(":id", $id);
            
            if ($stmt->execute()) {
                return [
                    'status' => 'success',
                    'message' => 'Property deleted successfully'
                ];
            }
            
            return [
                'status' => 'error',
                'message' => 'Failed to delete property'
            ];
            
        } catch (PDOException $e) {
            return [
                'status' => 'error',
                'message' => 'Database error: ' . $e->getMessage()
            ];
        }
    }
    
    // Search properties
    public function searchProperties($search_term, $filters = []) {
        try {
            $query = "SELECT p.*, u.full_name as owner_name 
                     FROM properties p 
                     LEFT JOIN users u ON p.owner_id = u.id 
                     WHERE (p.title LIKE :search OR p.description LIKE :search OR p.location LIKE :search)";
            
            $params = [':search' => "%{$search_term}%"];
            
            // Apply filters
            if (!empty($filters['type'])) {
                $query .= " AND p.type = :type";
                $params[':type'] = $filters['type'];
            }
            
            if (!empty($filters['min_price'])) {
                $query .= " AND p.price >= :min_price";
                $params[':min_price'] = $filters['min_price'];
            }
            
            if (!empty($filters['max_price'])) {
                $query .= " AND p.price <= :max_price";
                $params[':max_price'] = $filters['max_price'];
            }
            
            $query .= " ORDER BY p.created_at DESC";
            
            $stmt = $this->db->prepare($query);
            $stmt->execute($params);
            
            $properties = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            return [
                'status' => 'success',
                'count' => count($properties),
                'properties' => $properties
            ];
            
        } catch (PDOException $e) {
            return [
                'status' => 'error',
                'message' => 'Database error: ' . $e->getMessage()
            ];
        }
    }
    
    // Private method to save property images
    private function savePropertyImages($property_id, $images) {
        try {
            $query = "INSERT INTO property_images (property_id, image_url) VALUES (:property_id, :image_url)";
            $stmt = $this->db->prepare($query);
            
            foreach ($images as $image_url) {
                $stmt->bindParam(":property_id", $property_id);
                $stmt->bindParam(":image_url", $image_url);
                $stmt->execute();
            }
        } catch (PDOException $e) {
            // Log error but don't fail property creation
            error_log("Error saving property images: " . $e->getMessage());
        }
    }
}
?>