<?php
// inscripcion.php - Manejo de inscripciones de alumnos a grupos

error_reporting(E_ALL);
ini_set('display_errors', 1);

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once '../config/database.php';

function jsonResponse($status, $message, $data = null) {
    $response = ["status" => $status, "message" => $message];
    if ($data !== null) $response["data"] = $data;
    return $response;
}

try {
    $json = file_get_contents('php://input');
    $data = json_decode($json, true);
    
    if (!$data) {
        throw new Exception("No se recibieron datos JSON válidos");
    }
    
    $database = new Database();
    $db = $database->getConnection();
    
    if (!$db) {
        throw new Exception("No se pudo conectar a la base de datos");
    }
    
    $action = $data['action'] ?? '';
    
    switch($action) {
        case 'inscribir_alumno_grupo':
            echo json_encode(inscribirAlumnoGrupo($db, $data));
            break;
            
        case 'desinscribir_alumno_grupo':
            echo json_encode(desinscribirAlumnoGrupo($db, $data));
            break;
            
        case 'verificar_inscripcion':
            echo json_encode(verificarInscripcion($db, $data));
            break;
            
        default:
            throw new Exception("Acción no válida: " . $action);
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(jsonResponse("error", $e->getMessage()));
}

// Inscribir alumno a grupo
function inscribirAlumnoGrupo($db, $data) {
    try {
        if (empty($data['alumno_id']) || empty($data['grupo_id'])) {
            return jsonResponse("error", "Datos incompletos");
        }
        
        // Verificar si ya está inscrito
        $checkQuery = "SELECT id FROM alumno_grupo WHERE alumno_id = ? AND grupo_id = ?";
        $checkStmt = $db->prepare($checkQuery);
        $checkStmt->execute([$data['alumno_id'], $data['grupo_id']]);
        
        if ($checkStmt->rowCount() > 0) {
            return jsonResponse("error", "El alumno ya está inscrito en este grupo");
        }
        
        // Verificar que el alumno existe
        $checkAlumno = "SELECT id FROM alumno WHERE id = ?";
        $stmtAlumno = $db->prepare($checkAlumno);
        $stmtAlumno->execute([$data['alumno_id']]);
        
        if ($stmtAlumno->rowCount() === 0) {
            return jsonResponse("error", "El alumno no existe");
        }
        
        // Verificar que el grupo existe
        $checkGrupo = "SELECT id FROM grupo WHERE id = ?";
        $stmtGrupo = $db->prepare($checkGrupo);
        $stmtGrupo->execute([$data['grupo_id']]);
        
        if ($stmtGrupo->rowCount() === 0) {
            return jsonResponse("error", "El grupo no existe");
        }
        
        // Insertar la inscripción
        $query = "INSERT INTO alumno_grupo (alumno_id, grupo_id) VALUES (?, ?)";
        $stmt = $db->prepare($query);
        
        if ($stmt->execute([$data['alumno_id'], $data['grupo_id']])) {
            return jsonResponse("success", "Alumno inscrito exitosamente", [
                "id" => $db->lastInsertId(),
                "alumno_id" => $data['alumno_id'],
                "grupo_id" => $data['grupo_id']
            ]);
        }
        
        return jsonResponse("error", "Error al inscribir alumno");
        
    } catch (Exception $e) {
        return jsonResponse("error", "Error del sistema: " . $e->getMessage());
    }
}

// Desinscribir alumno de grupo
function desinscribirAlumnoGrupo($db, $data) {
    try {
        if (empty($data['alumno_id']) || empty($data['grupo_id'])) {
            return jsonResponse("error", "Datos incompletos");
        }
        
        // Verificar si está inscrito
        $checkQuery = "SELECT id FROM alumno_grupo WHERE alumno_id = ? AND grupo_id = ?";
        $checkStmt = $db->prepare($checkQuery);
        $checkStmt->execute([$data['alumno_id'], $data['grupo_id']]);
        
        if ($checkStmt->rowCount() === 0) {
            return jsonResponse("error", "El alumno no está inscrito en este grupo");
        }
        
        // Eliminar la inscripción
        $query = "DELETE FROM alumno_grupo WHERE alumno_id = ? AND grupo_id = ?";
        $stmt = $db->prepare($query);
        
        if ($stmt->execute([$data['alumno_id'], $data['grupo_id']])) {
            return jsonResponse("success", "Alumno desinscrito exitosamente");
        }
        
        return jsonResponse("error", "Error al desinscribir alumno");
        
    } catch (Exception $e) {
        return jsonResponse("error", "Error del sistema: " . $e->getMessage());
    }
}

// Verificar inscripción
function verificarInscripcion($db, $data) {
    try {
        if (empty($data['alumno_id']) || empty($data['grupo_id'])) {
            return jsonResponse("error", "Datos incompletos");
        }
        
        $query = "SELECT ag.*, a.nombre as alumno_nombre, g.nombre as grupo_nombre
                  FROM alumno_grupo ag
                  LEFT JOIN alumno a ON ag.alumno_id = a.id
                  LEFT JOIN grupo g ON ag.grupo_id = g.id
                  WHERE ag.alumno_id = ? AND ag.grupo_id = ?";
        
        $stmt = $db->prepare($query);
        $stmt->execute([$data['alumno_id'], $data['grupo_id']]);
        
        $inscripcion = $stmt->fetch(PDO::FETCH_ASSOC);
        
        return jsonResponse("success", "Consulta exitosa", [
            "inscrito" => ($inscripcion !== false),
            "data" => $inscripcion
        ]);
        
    } catch (Exception $e) {
        return jsonResponse("error", "Error del sistema: " . $e->getMessage());
    }
}
?>