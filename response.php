<?php
class Response {
    public static function send($status, $message = '', $data = null) {
        header('Content-Type: application/json');
        
        $response = [
            'status' => $status,
            'message' => $message,
            'data' => $data
        ];
        
        echo json_encode($response);
        exit;
    }
    
    public static function success($message = 'Success', $data = null) {
        self::send(API_SUCCESS, $message, $data);
    }
    
    public static function error($message = 'Error', $data = null) {
        self::send(API_ERROR, $message, $data);
    }
}
?>