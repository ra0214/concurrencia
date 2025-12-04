<?php
// alta.php - VERSIÓN COMPLETA SIMPLIFICADA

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
        case 'alta_programa':
            echo json_encode(altaProgramaEstudio($db, $data));
            break;
            
        case 'alta_alumno':
            if (!isset($data['alumno'])) throw new Exception("Datos de alumno no recibidos");
            echo json_encode(altaAlumno($db, $data['alumno']));
            break;
            
        case 'alta_docente':
            if (!isset($data['docente'])) throw new Exception("Datos de docente no recibidos");
            echo json_encode(altaDocente($db, $data['docente']));
            break;
            
        case 'alta_grupo':
            if (!isset($data['grupo'])) {
                echo json_encode(jsonResponse("error", "Datos de grupo no recibidos"));
                exit;
            }
            $grupoData = $data['grupo'];
            // AGREGAR LA VALIDACIÓN DE programa_id
            if (empty($grupoData['nombre']) || 
                empty($grupoData['asignatura_id']) || 
                empty($grupoData['docente_id']) ||
                empty($grupoData['programa_id'])) {  // NUEVA VALIDACIÓN
                echo json_encode(jsonResponse("error", "Todos los campos son requeridos"));
                exit;
            }
            echo json_encode(altaGrupo($db, $grupoData));
            break;
            
        case 'alta_asignatura':
            if (!isset($data['asignatura'])) throw new Exception("Datos de asignatura no recibidos");
            echo json_encode(altaAsignatura($db, $data['asignatura']));
            break;
            
        case 'alta_alumnos_masivo':
            if (!isset($data['alumnos'])) throw new Exception("Datos de alumnos masivos no recibidos");
            echo json_encode(altaAlumnoConcurrente($db, $data['alumnos']));
            break;
            
        default:
            throw new Exception("Acción no válida: " . $action);
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(jsonResponse("error", $e->getMessage()));
}

// FUNCIONES DE ALTA
function altaProgramaEstudio($db, $data) {
    try {
        $checkQuery = "SELECT id FROM programa_estudio WHERE nombre = ?";
        $checkStmt = $db->prepare($checkQuery);
        $checkStmt->execute([$data['nombre']]);
        
        if ($checkStmt->rowCount() > 0) {
            return jsonResponse("error", "Ya existe un programa con ese nombre");
        }
        
        $db->beginTransaction();
        
        $query = "INSERT INTO programa_estudio (nombre, cuatrimestres) VALUES (?, ?)";
        $stmt = $db->prepare($query);
        
        if (!$stmt->execute([$data['nombre'], $data['cuatrimestres']])) {
            $db->rollBack();
            return jsonResponse("error", "Error al crear programa");
        }
        
        $programa_id = $db->lastInsertId();
        $num_cuatrimestres = (int)$data['cuatrimestres'];
        
        for ($i = 1; $i <= $num_cuatrimestres; $i++) {
            $query_cuat = "INSERT INTO cuatrimestre (numero, programa_id) VALUES (?, ?)";
            $stmt_cuat = $db->prepare($query_cuat);
            $stmt_cuat->execute([$i, $programa_id]);
        }
        
        $db->commit();
        
        return jsonResponse("success", "Programa creado con {$num_cuatrimestres} cuatrimestres", [
            "id" => $programa_id,
            "nombre" => $data['nombre']
        ]);
        
    } catch (Exception $e) {
        if ($db->inTransaction()) $db->rollBack();
        return jsonResponse("error", "Error: " . $e->getMessage());
    }
}

function altaAlumno($db, $data) {
    try {
        // Validaciones básicas
        if (empty(trim($data['nombre']))) {
            return jsonResponse("error", "El nombre del alumno es obligatorio");
        }
        
        if (empty(trim($data['matricula']))) {
            return jsonResponse("error", "La matrícula es obligatoria");
        }
        
        if (empty($data['cuatrimestre']) || !is_numeric($data['cuatrimestre'])) {
            return jsonResponse("error", "Debe seleccionar un cuatrimestre válido");
        }
        
        if (empty($data['programa_id']) || !is_numeric($data['programa_id'])) {
            return jsonResponse("error", "Debe seleccionar un programa válido");
        }
        
        // Verificar si ya existe un alumno con esa matrícula
        $checkQuery = "SELECT id FROM alumno WHERE matricula = ?";
        $checkStmt = $db->prepare($checkQuery);
        $checkStmt->execute([$data['matricula']]);
        
        if ($checkStmt->rowCount() > 0) {
            return jsonResponse("error", "Ya existe un alumno con esa matrícula");
        }
        
        // VALIDACIÓN NUEVA: Verificar que el cuatrimestre pertenece al programa
        $checkCuatrimestre = "SELECT id FROM cuatrimestre WHERE id = ? AND programa_id = ?";
        $stmtCheck = $db->prepare($checkCuatrimestre);
        $stmtCheck->execute([$data['cuatrimestre'], $data['programa_id']]);
        
        if ($stmtCheck->rowCount() === 0) {
            return jsonResponse("error", "El cuatrimestre seleccionado no pertenece al programa elegido");
        }
        
        // Verificar si el programa existe
        $checkPrograma = "SELECT id FROM programa_estudio WHERE id = ?";
        $stmtCheckPrograma = $db->prepare($checkPrograma);
        $stmtCheckPrograma->execute([$data['programa_id']]);
        
        if ($stmtCheckPrograma->rowCount() === 0) {
            return jsonResponse("error", "El programa seleccionado no existe");
        }
        
        // Insertar el alumno
        $query = "INSERT INTO alumno (nombre, matricula, cuatrimestre, programa_id) VALUES (?, ?, ?, ?)";
        $stmt = $db->prepare($query);
        
        if ($stmt->execute([trim($data['nombre']), trim($data['matricula']), $data['cuatrimestre'], $data['programa_id']])) {
            return jsonResponse("success", "Alumno creado exitosamente", ["id" => $db->lastInsertId()]);
        }
        
        return jsonResponse("error", "Error al crear alumno en la base de datos");
        
    } catch (Exception $e) {
        return jsonResponse("error", "Error del sistema: " . $e->getMessage());
    }
}

function altaDocente($db, $data) {
    try {
        // Validaciones básicas
        if (empty(trim($data['nombre']))) {
            return jsonResponse("error", "El nombre del docente es obligatorio");
        }
        
        if (empty(trim($data['numero_empleado']))) {
            return jsonResponse("error", "El número de empleado es obligatorio");
        }
        
        if (empty(trim($data['email']))) {
            return jsonResponse("error", "El email es obligatorio");
        }
        
        if (empty($data['programa_id']) || !is_numeric($data['programa_id'])) {
            return jsonResponse("error", "Debe seleccionar un programa válido");
        }
        
        // Verificar si ya existe un docente con ese número de empleado
        $checkQuery = "SELECT id FROM docente WHERE numero_empleado = ?";
        $checkStmt = $db->prepare($checkQuery);
        $checkStmt->execute([$data['numero_empleado']]);
        
        if ($checkStmt->rowCount() > 0) {
            return jsonResponse("error", "Ya existe un docente con ese número de empleado");
        }
        
        // Verificar si el programa existe
        $checkPrograma = "SELECT id FROM programa_estudio WHERE id = ?";
        $stmtCheckPrograma = $db->prepare($checkPrograma);
        $stmtCheckPrograma->execute([$data['programa_id']]);
        
        if ($stmtCheckPrograma->rowCount() === 0) {
            return jsonResponse("error", "El programa seleccionado no existe");
        }
        
        // Insertar el docente
        $query = "INSERT INTO docente (nombre, numero_empleado, email, especialidad, programa_id) VALUES (?, ?, ?, ?, ?)";
        $stmt = $db->prepare($query);
        
        if ($stmt->execute([
            trim($data['nombre']), 
            trim($data['numero_empleado']), 
            trim($data['email']), 
            $data['especialidad'] ?? '',
            $data['programa_id']
        ])) {
            return jsonResponse("success", "Docente creado exitosamente", ["id" => $db->lastInsertId()]);
        }
        
        return jsonResponse("error", "Error al crear docente en la base de datos");
        
    } catch (Exception $e) {
        return jsonResponse("error", "Error del sistema: " . $e->getMessage());
    }
}

function altaGrupo($db, $data) {
    try {
        // VALIDACIONES BÁSICAS - AGREGAR VALIDACIÓN DE programa_id
        if (empty(trim($data['nombre']))) {
            return jsonResponse("error", "El nombre del grupo es obligatorio");
        }
        
        if (empty($data['asignatura_id']) || !is_numeric($data['asignatura_id'])) {
            return jsonResponse("error", "Debe seleccionar una asignatura válida");
        }
        
        if (empty($data['docente_id']) || !is_numeric($data['docente_id'])) {
            return jsonResponse("error", "Debe seleccionar un docente válido");
        }
        
        if (empty($data['programa_id']) || !is_numeric($data['programa_id'])) { // NUEVA VALIDACIÓN
            return jsonResponse("error", "Debe seleccionar un programa válido");
        }
        
        // Verificar si ya existe un grupo con ese nombre para esta asignatura
        $checkQuery = "SELECT id FROM grupo WHERE nombre = ? AND asignatura_id = ?";
        $checkStmt = $db->prepare($checkQuery);
        $checkStmt->execute([trim($data['nombre']), $data['asignatura_id']]);
        
        if ($checkStmt->rowCount() > 0) {
            return jsonResponse("error", "Ya existe un grupo con ese nombre para esta asignatura");
        }
        
        // Verificar si el programa existe
        $checkPrograma = "SELECT id FROM programa_estudio WHERE id = ?";
        $stmtCheckPrograma = $db->prepare($checkPrograma);
        $stmtCheckPrograma->execute([$data['programa_id']]);
        
        if ($stmtCheckPrograma->rowCount() === 0) {
            return jsonResponse("error", "El programa seleccionado no existe");
        }
        
        // Verificar si la asignatura existe
        $checkAsignatura = "SELECT id FROM asignatura WHERE id = ?";
        $stmtCheckAsignatura = $db->prepare($checkAsignatura);
        $stmtCheckAsignatura->execute([$data['asignatura_id']]);
        
        if ($stmtCheckAsignatura->rowCount() === 0) {
            return jsonResponse("error", "La asignatura seleccionada no existe");
        }
        
        // Verificar si el docente existe
        $checkDocente = "SELECT id FROM docente WHERE id = ?";
        $stmtCheckDocente = $db->prepare($checkDocente);
        $stmtCheckDocente->execute([$data['docente_id']]);
        
        if ($stmtCheckDocente->rowCount() === 0) {
            return jsonResponse("error", "El docente seleccionado no existe");
        }
        
        // MODIFICAR LA CONSULTA PARA INCLUIR programa_id
        $query = "INSERT INTO grupo (nombre, asignatura_id, docente_id, programa_id) VALUES (?, ?, ?, ?)";
        $stmt = $db->prepare($query);
        
        if ($stmt->execute([
            trim($data['nombre']), 
            $data['asignatura_id'], 
            $data['docente_id'],
            $data['programa_id']  // NUEVO PARÁMETRO
        ])) {
            return jsonResponse("success", "Grupo creado exitosamente", [
                "id" => $db->lastInsertId(),
                "nombre" => trim($data['nombre']),
                "asignatura_id" => $data['asignatura_id'],
                "docente_id" => $data['docente_id'],
                "programa_id" => $data['programa_id']
            ]);
        }
        
        return jsonResponse("error", "Error al crear grupo en la base de datos");
        
    } catch (Exception $e) {
        return jsonResponse("error", "Error del sistema: " . $e->getMessage());
    }
}

// FUNCIÓN DE ALTA DE ASIGNATURA - VERSIÓN COMPLETA CON VALIDACIÓN DE PROGRAMA Y CUATRIMESTRE
function altaAsignatura($db, $data) {
    try {
        // VALIDACIONES BÁSICAS
        if (empty(trim($data['nombre']))) {
            return jsonResponse("error", "El nombre de la asignatura es obligatorio");
        }
        
        if (empty($data['cuatrimestre_id']) || !is_numeric($data['cuatrimestre_id'])) {
            return jsonResponse("error", "Debe seleccionar un cuatrimestre válido");
        }
        
        if (empty($data['programa_estudio_id']) || !is_numeric($data['programa_estudio_id'])) {
            return jsonResponse("error", "Debe seleccionar un programa de estudio válido");
        }
        
        // Verificar si el cuatrimestre existe y pertenece al programa
        $checkCuatrimestre = "SELECT id FROM cuatrimestre WHERE id = ? AND programa_id = ?";
        $stmtCheck = $db->prepare($checkCuatrimestre);
        $stmtCheck->execute([$data['cuatrimestre_id'], $data['programa_estudio_id']]);
        
        if ($stmtCheck->rowCount() === 0) {
            return jsonResponse("error", "El cuatrimestre seleccionado no pertenece al programa elegido");
        }
        
        // Verificar si el programa de estudio existe
        $checkPrograma = "SELECT id FROM programa_estudio WHERE id = ?";
        $stmtCheckPrograma = $db->prepare($checkPrograma);
        $stmtCheckPrograma->execute([$data['programa_estudio_id']]);
        
        if ($stmtCheckPrograma->rowCount() === 0) {
            return jsonResponse("error", "El programa de estudio seleccionado no existe");
        }
        
        // Verificar si ya existe la asignatura con ese nombre en ese cuatrimestre y programa
        $checkQuery = "SELECT id FROM asignatura WHERE nombre = ? AND cuatrimestre_id = ? AND programa_estudio_id = ?";
        $checkStmt = $db->prepare($checkQuery);
        $checkStmt->execute([trim($data['nombre']), $data['cuatrimestre_id'], $data['programa_estudio_id']]);
        
        if ($checkStmt->rowCount() > 0) {
            return jsonResponse("error", "Ya existe una asignatura con ese nombre en este cuatrimestre y programa");
        }
        
        // Insertar la asignatura
        $query = "INSERT INTO asignatura (nombre, cuatrimestre_id, programa_estudio_id) VALUES (?, ?, ?)";
        $stmt = $db->prepare($query);
        
        if ($stmt->execute([trim($data['nombre']), $data['cuatrimestre_id'], $data['programa_estudio_id']])) {
            $asignatura_id = $db->lastInsertId();
            
            return jsonResponse("success", "Asignatura creada exitosamente", [
                "id" => $asignatura_id,
                "nombre" => trim($data['nombre']),
                "cuatrimestre_id" => $data['cuatrimestre_id'],
                "programa_estudio_id" => $data['programa_estudio_id']
            ]);
        }
        
        return jsonResponse("error", "Error al crear asignatura en la base de datos");
        
    } catch (Exception $e) {
        return jsonResponse("error", "Error del sistema: " . $e->getMessage());
    }
}

function altaAlumnoConcurrente($db, $alumnos) {
    try {
        if (!is_array($alumnos) || empty($alumnos)) {
            return jsonResponse("error", "No se proporcionaron alumnos");
        }
        
        $results = [];
        $successCount = 0;
        
        foreach($alumnos as $alumno) {
            $result = altaAlumno($db, $alumno);
            $results[] = $result;
            if ($result['status'] === 'success') $successCount++;
        }
        
        return [
            "status" => "success",
            "message" => "Procesados {$successCount} de " . count($alumnos) . " alumnos",
            "results" => $results
        ];
        
    } catch (Exception $e) {
        return jsonResponse("error", "Error: " . $e->getMessage());
    }
}
?>