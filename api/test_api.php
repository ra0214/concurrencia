<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

// Respuesta simple para test
$response = [
    "status" => "success",
    "message" => "API funcionando correctamente",
    "timestamp" => date("Y-m-d H:i:s"),
    "endpoint" => $_GET['endpoint'] ?? 'none',
    "method" => $_SERVER['REQUEST_METHOD']
];

echo json_encode($response, JSON_PRETTY_PRINT);
?>