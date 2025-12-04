<?php
// HABILITAR ERRORES TEMPORALMENTE
error_reporting(E_ALL);
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

// Incluir database
require_once '../config/database.php';

// Obtener parámetros
$request_method = $_SERVER["REQUEST_METHOD"];
$endpoint = isset($_GET['endpoint']) ? $_GET['endpoint'] : '';

// Inicializar respuesta
$response = [];

try {
    $database = new Database();
    $db = $database->getConnection();
    
    if (!$db) {
        throw new Exception("Error de conexión a la base de datos");
    }
    
    if ($request_method == 'GET') {
        switch($endpoint) {
            case 'programas':
                $query = "SELECT id, nombre, cuatrimestres FROM programa_estudio ORDER BY nombre";
                $stmt = $db->prepare($query);
                $stmt->execute();
                $response = $stmt->fetchAll(PDO::FETCH_ASSOC);
                break;
                
            case 'cuatrimestres':
                // Filtrar por programa si se proporciona
                $programa_id = $_GET['programa_id'] ?? null;
                if ($programa_id) {
                    $query = "SELECT id, numero FROM cuatrimestre WHERE programa_id = ? ORDER BY numero";
                    $stmt = $db->prepare($query);
                    $stmt->execute([$programa_id]);
                } else {
                    $query = "SELECT id, numero FROM cuatrimestre ORDER BY numero";
                    $stmt = $db->prepare($query);
                    $stmt->execute();
                }
                $response = $stmt->fetchAll(PDO::FETCH_ASSOC);
                break;
                
            case 'grupos':
                // MODIFICADO: Incluir programa_id y programa_nombre
                $query = "SELECT g.id, g.nombre, g.programa_id, 
                                 a.nombre as asignatura_nombre, 
                                 d.nombre as docente_nombre,
                                 p.nombre as programa_nombre
                          FROM grupo g 
                          LEFT JOIN asignatura a ON g.asignatura_id = a.id 
                          LEFT JOIN docente d ON g.docente_id = d.id
                          LEFT JOIN programa_estudio p ON g.programa_id = p.id
                          ORDER BY g.nombre";
                $stmt = $db->prepare($query);
                $stmt->execute();
                $response = $stmt->fetchAll(PDO::FETCH_ASSOC);
                break;
                
            case 'asignaturas':
                // Filtrar por cuatrimestre si se proporciona
                $cuatrimestre_id = $_GET['cuatrimestre_id'] ?? null;
                // También filtrar por programa si se necesita
                $programa_id = $_GET['programa_id'] ?? null;
                
                if ($cuatrimestre_id) {
                    $query = "SELECT id, nombre FROM asignatura WHERE cuatrimestre_id = ? ORDER BY nombre";
                    $stmt = $db->prepare($query);
                    $stmt->execute([$cuatrimestre_id]);
                } elseif ($programa_id) {
                    // Filtrar asignaturas por programa
                    $query = "SELECT a.id, a.nombre 
                              FROM asignatura a
                              LEFT JOIN cuatrimestre c ON a.cuatrimestre_id = c.id
                              WHERE c.programa_id = ? 
                              ORDER BY a.nombre";
                    $stmt = $db->prepare($query);
                    $stmt->execute([$programa_id]);
                } else {
                    $query = "SELECT id, nombre FROM asignatura ORDER BY nombre";
                    $stmt = $db->prepare($query);
                    $stmt->execute();
                }
                $response = $stmt->fetchAll(PDO::FETCH_ASSOC);
                break;
                
            case 'asignaturas_con_info':
                $cuatrimestre_id = $_GET['cuatrimestre_id'] ?? null;
                
                if ($cuatrimestre_id) {
                    $query = "SELECT a.id, a.nombre, c.numero as cuatrimestre, 
                                    p.nombre as programa_nombre,
                                    GROUP_CONCAT(DISTINCT d.nombre SEPARATOR ', ') as docente_nombre
                            FROM asignatura a
                            LEFT JOIN cuatrimestre c ON a.cuatrimestre_id = c.id
                            LEFT JOIN programa_estudio p ON c.programa_id = p.id
                            LEFT JOIN docente_asignatura da ON a.id = da.asignatura_id
                            LEFT JOIN docente d ON da.docente_id = d.id
                            WHERE a.cuatrimestre_id = ?
                            GROUP BY a.id
                            ORDER BY a.nombre";
                    $stmt = $db->prepare($query);
                    $stmt->execute([$cuatrimestre_id]);
                } else {
                    $query = "SELECT a.id, a.nombre, c.numero as cuatrimestre, 
                                    p.nombre as programa_nombre,
                                    GROUP_CONCAT(DISTINCT d.nombre SEPARATOR ', ') as docente_nombre
                            FROM asignatura a
                            LEFT JOIN cuatrimestre c ON a.cuatrimestre_id = c.id
                            LEFT JOIN programa_estudio p ON c.programa_id = p.id
                            LEFT JOIN docente_asignatura da ON a.id = da.asignatura_id
                            LEFT JOIN docente d ON da.docente_id = d.id
                            GROUP BY a.id
                            ORDER BY a.nombre";
                    $stmt = $db->prepare($query);
                    $stmt->execute();
                }
                $response = $stmt->fetchAll(PDO::FETCH_ASSOC);
                break;
                
            case 'docentes':
                $programa_id = $_GET['programa_id'] ?? null;
                
                if ($programa_id) {
                    // Filtrar por programa si se proporciona
                    $query = "SELECT id, nombre, numero_empleado, email, especialidad, programa_id 
                             FROM docente 
                             WHERE programa_id = ? 
                             ORDER BY nombre";
                    $stmt = $db->prepare($query);
                    $stmt->execute([$programa_id]);
                } else {
                    // Mostrar todos
                    $query = "SELECT id, nombre, numero_empleado, email, especialidad, programa_id 
                             FROM docente 
                             ORDER BY nombre";
                    $stmt = $db->prepare($query);
                    $stmt->execute();
                }
                $response = $stmt->fetchAll(PDO::FETCH_ASSOC);
                break;
                
            case 'alumnos':
                $limit = $_GET['limit'] ?? 50;
                $query = "SELECT a.id, a.nombre, a.matricula, a.cuatrimestre, p.nombre as programa_nombre 
                          FROM alumno a 
                          LEFT JOIN programa_estudio p ON a.programa_id = p.id 
                          ORDER BY a.nombre LIMIT ?";
                $stmt = $db->prepare($query);
                $stmt->execute([$limit]);
                $response = $stmt->fetchAll(PDO::FETCH_ASSOC);
                break;
                
            case 'alumno_by_id':
                getAlumnoById($_GET['id'] ?? 0);
                exit(); // Salir porque la función ya hace echo
                break;
    
            case 'grupo_by_id':
                getGrupoById($_GET['id'] ?? 0);
                exit(); // Salir porque la función ya hace echo
                break;
                
            case 'asignatura_by_id':
                getAsignaturaById($_GET['id'] ?? 0);
                exit(); // Salir porque la función ya hace echo
                break;
                
            case 'docente_by_id':
                getDocenteById($_GET['id'] ?? 0);
                exit(); // Salir porque la función ya hace echo
                break;
                
            case 'test':
                $response = [
                    "status" => "success",
                    "message" => "API funcionando correctamente",
                    "timestamp" => date("Y-m-d H:i:s"),
                    "endpoints_disponibles" => [
                        "programas",
                        "cuatrimestres",
                        "grupos", 
                        "asignaturas",
                        "asignaturas_con_info",
                        "docentes",
                        "alumnos",
                        "alumno_by_id",
                        "grupo_by_id",
                        "asignatura_by_id",
                        "docente_by_id"
                    ]
                ];
                break;

            case 'debug_docente_asignatura':
                $asignatura_id = $_GET['asignatura_id'] ?? 16;
                
                $query = "SELECT da.*, d.nombre as docente_nombre, a.nombre as asignatura_nombre
                        FROM docente_asignatura da
                        LEFT JOIN docente d ON da.docente_id = d.id
                        LEFT JOIN asignatura a ON da.asignatura_id = a.id
                        WHERE da.asignatura_id = ?";
                
                $stmt = $db->prepare($query);
                $stmt->execute([$asignatura_id]);
                $resultados = $stmt->fetchAll(PDO::FETCH_ASSOC);
                
                echo json_encode([
                    'asignatura_id' => $asignatura_id,
                    'total_docentes' => count($resultados),
                    'docentes' => $resultados
                ]);
                exit();

            case 'grupos_por_cuatrimestre':
                $programa_id = $_GET['programa_id'] ?? null;
                $cuatrimestre_id = $_GET['cuatrimestre_id'] ?? null;
                
                if ($programa_id && $cuatrimestre_id) {
                    // Consulta para obtener grupos por programa y cuatrimestre
                    $query = "SELECT g.*, a.nombre as asignatura_nombre, 
                                    d.nombre as docente_nombre, p.nombre as programa_nombre,
                                    c.numero as cuatrimestre_numero
                            FROM grupo g
                            LEFT JOIN asignatura a ON g.asignatura_id = a.id
                            LEFT JOIN docente d ON g.docente_id = d.id
                            LEFT JOIN programa_estudio p ON g.programa_id = p.id
                            LEFT JOIN cuatrimestre c ON a.cuatrimestre_id = c.id
                            WHERE g.programa_id = ? 
                            AND a.cuatrimestre_id = ?
                            ORDER BY g.nombre";
                    
                    $stmt = $db->prepare($query);
                    $stmt->execute([$programa_id, $cuatrimestre_id]);
                    $response = $stmt->fetchAll(PDO::FETCH_ASSOC);
                } else {
                    $response = ["error" => "Se requieren programa_id y cuatrimestre_id"];
                }
                break;

            case 'alumnos_por_grupo':
                $grupo_id = $_GET['grupo_id'] ?? null;
                
                if ($grupo_id) {
                    // Consulta para obtener alumnos inscritos en un grupo
                    $query = "SELECT a.*, p.nombre as programa_nombre
                            FROM alumno a
                            INNER JOIN alumno_grupo ag ON a.id = ag.alumno_id
                            LEFT JOIN programa_estudio p ON a.programa_id = p.id
                            WHERE ag.grupo_id = ?
                            ORDER BY a.nombre";
                    
                    $stmt = $db->prepare($query);
                    $stmt->execute([$grupo_id]);
                    $response = $stmt->fetchAll(PDO::FETCH_ASSOC);
                } else {
                    $response = ["error" => "Se requiere grupo_id"];
                }
                break;

            // Agrega estos casos al switch existente

            case 'alumnos_disponibles':
                $grupo_id = $_GET['grupo_id'] ?? 0;
                $programa_id = $_GET['programa_id'] ?? 0;
                $cuatrimestre_id = $_GET['cuatrimestre_id'] ?? null;
                echo json_encode($consultas->getAlumnosDisponiblesPorPrograma($grupo_id, $programa_id, $cuatrimestre_id));
                break;

            case 'grupo_vacio':
                $grupo_id = $_GET['grupo_id'] ?? 0;
                echo json_encode(['esta_vacio' => $consultas->grupoEstaVacio($grupo_id)]);
                break;

            case 'inscribir_alumno':
                $alumno_id = $_POST['alumno_id'] ?? 0;
                $grupo_id = $_POST['grupo_id'] ?? 0;
                echo json_encode($consultas->inscribirAlumnoAGrupo($alumno_id, $grupo_id));
                break;

            case 'alumnos_por_programa_cuatrimestre':
                $programa_id = $_GET['programa_id'] ?? null;
                $cuatrimestre = $_GET['cuatrimestre'] ?? null;
                
                if ($programa_id && $cuatrimestre) {
                    // Consulta para obtener alumnos por programa y cuatrimestre (para cuando no hay inscripciones)
                    $query = "SELECT a.*, p.nombre as programa_nombre
                            FROM alumno a
                            LEFT JOIN programa_estudio p ON a.programa_id = p.id
                            WHERE a.programa_id = ? 
                            AND a.cuatrimestre = ?
                            ORDER BY a.nombre";
                    
                    $stmt = $db->prepare($query);
                    $stmt->execute([$programa_id, $cuatrimestre]);
                    $response = $stmt->fetchAll(PDO::FETCH_ASSOC);
                } else {
                    $response = ["error" => "Se requieren programa_id y cuatrimestre"];
                }
                break;
                
            default:
                http_response_code(404);
                $response = [
                    "error" => "Endpoint no encontrado", 
                    "endpoint" => $endpoint,
                    "endpoints_disponibles" => [
                        "programas",
                        "cuatrimestres",
                        "grupos",
                        "asignaturas",
                        "asignaturas_con_info", 
                        "docentes",
                        "alumnos",
                        "alumno_by_id",
                        "grupo_by_id",
                        "asignatura_by_id",
                        "docente_by_id",
                        "test"
                    ]
                ];
        }
    } else {
        http_response_code(405);
        $response = ["error" => "Método no permitido"];
    }
    
} catch(Exception $e) {
    http_response_code(500);
    $response = ["error" => $e->getMessage()];
}

// Funciones auxiliares
function getAlumnoById($id) {
    global $db;
    if (!$id || !is_numeric($id)) {
        echo json_encode(["error" => "ID no válido"]);
        return;
    }
    
    $query = "SELECT a.*, p.nombre as programa_nombre 
              FROM alumno a 
              LEFT JOIN programa_estudio p ON a.programa_id = p.id 
              WHERE a.id = ?";
    $stmt = $db->prepare($query);
    $stmt->execute([$id]);
    
    $result = $stmt->fetch(PDO::FETCH_ASSOC);
    echo json_encode($result ?: ["error" => "Alumno no encontrado"]);
    exit();
}

function getGrupoById($id) {
    global $db;
    if (!$id || !is_numeric($id)) {
        echo json_encode(["error" => "ID no válido"]);
        return;
    }
    
    // MODIFICADO: Incluir programa_id y programa_nombre
    $query = "SELECT g.*, a.nombre as asignatura_nombre, 
                     d.nombre as docente_nombre,
                     p.nombre as programa_nombre,
                     p.id as programa_id
              FROM grupo g 
              LEFT JOIN asignatura a ON g.asignatura_id = a.id 
              LEFT JOIN docente d ON g.docente_id = d.id 
              LEFT JOIN programa_estudio p ON g.programa_id = p.id
              WHERE g.id = ?";
    $stmt = $db->prepare($query);
    $stmt->execute([$id]);
    
    $result = $stmt->fetch(PDO::FETCH_ASSOC);
    echo json_encode($result ?: ["error" => "Grupo no encontrado"]);
    exit();
}

function getAsignaturaById($id) {
    global $db;
    if (!$id || !is_numeric($id)) {
        echo json_encode(["error" => "ID no válido"]);
        return;
    }
    
    try {
        // CONSULTA PRINCIPAL de la asignatura
        $query = "SELECT a.*, c.numero as cuatrimestre_numero, 
                         p.nombre as programa_nombre,
                         c.programa_id
                  FROM asignatura a 
                  LEFT JOIN cuatrimestre c ON a.cuatrimestre_id = c.id 
                  LEFT JOIN programa_estudio p ON c.programa_id = p.id
                  WHERE a.id = ?";
        
        $stmt = $db->prepare($query);
        $stmt->execute([$id]);
        $asignatura = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$asignatura) {
            echo json_encode(["error" => "Asignatura no encontrada"]);
            exit();
        }
        
        // BUSCAR DOCENTES EN LA TABLA docente_asignatura
        $queryDocentes = "SELECT d.id, d.nombre
                          FROM docente_asignatura da
                          LEFT JOIN docente d ON da.docente_id = d.id 
                          WHERE da.asignatura_id = ? 
                          AND d.id IS NOT NULL
                          ORDER BY d.nombre";
        
        $stmtDocentes = $db->prepare($queryDocentes);
        $stmtDocentes->execute([$id]);
        $docentes = $stmtDocentes->fetchAll(PDO::FETCH_ASSOC);
        
        // Agregar docentes al resultado
        if (!empty($docentes)) {
            $asignatura['docentes'] = $docentes;
            $asignatura['docente_nombre'] = implode(', ', array_column($docentes, 'nombre'));
            $asignatura['docente_id'] = $docentes[0]['id'];
        } else {
            $asignatura['docentes'] = [];
            $asignatura['docente_nombre'] = 'No asignado';
            $asignatura['docente_id'] = null;
        }
        
        echo json_encode($asignatura);
        
    } catch (Exception $e) {
        echo json_encode(["error" => "Error en consulta: " . $e->getMessage()]);
    }
    exit();
}

function getDocenteById($id) {
    global $db;
    if (!$id || !is_numeric($id)) {
        echo json_encode(["error" => "ID no válido"]);
        return;
    }
    
    $query = "SELECT d.*, p.nombre as programa_nombre 
              FROM docente d 
              LEFT JOIN programa_estudio p ON d.programa_id = p.id 
              WHERE d.id = ?";
    $stmt = $db->prepare($query);
    $stmt->execute([$id]);
    
    $result = $stmt->fetch(PDO::FETCH_ASSOC);
    echo json_encode($result ?: ["error" => "Docente no encontrado"]);
    exit();
}

// Solo UN echo de JSON (excepto para las funciones que ya hicieron echo)
if (isset($response)) {
    echo json_encode($response, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
}
?>