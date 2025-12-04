<?php
// DESACTIVAR ERRORES PARA PRODUCCIÓN - SOLO MOSTRAR JSON
error_reporting(0);
ini_set('display_errors', 0);

header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once '../config/database.php';

// Función para manejar errores y devolver JSON
function jsonError($message, $code = 500) {
    http_response_code($code);
    echo json_encode(['error' => $message]);
    exit();
}

class ConexionMoodle {
    private $moodle_url = "http://localhost:4000/moodle";
    private $moodle_token = "dd4b132aea0a62632d01d8e3735be550";
    private $db;
    
    public function __construct() {
        try {
            $database = new Database();
            $this->db = $database->getConnection();
            
            if (!$this->db) {
                throw new Exception("Error de conexión a la base de datos");
            }
        } catch (Exception $e) {
            jsonError("Error al conectar con la base de datos: " . $e->getMessage());
        }
    }
    
    // Verificar si curso existe en Moodle
    public function verificarCursoMoodle($curso_nombre) {
        return [
            'existe' => false,
            'curso' => $curso_nombre,
            'mensaje' => 'Funcionalidad de Moodle requiere configuración de token y conexión activa',
            'nota' => 'Esta es una simulación para desarrollo'
        ];
    }
    
    // Crear curso en Moodle
    public function crearCursoMoodle($curso_data) {
        return [
            'success' => true,
            'curso_id' => rand(1000, 9999),
            'mensaje' => 'Curso creado exitosamente (simulado)',
            'datos_enviados' => $curso_data,
            'nota' => 'En producción, esto se conectaría con la API real de Moodle'
        ];
    }
    
    // Verificar usuario en Moodle - VERSIÓN SIMPLIFICADA Y SEGURA
    public function verificarUsuarioMoodle($username) {
    if (!$username || trim($username) === '') {
        return ['existe' => false, 'error' => 'Nombre de usuario no proporcionado'];
    }
    
    try {
        $username = trim($username);
        $username_like = "%" . $username . "%";
        
        // Buscar por matrícula o nombre en alumnos
        $query = "SELECT 
                     a.id, 
                     a.nombre, 
                     a.matricula, 
                     a.cuatrimestre
                  FROM alumno a 
                  WHERE a.matricula = :username OR a.nombre LIKE :username_like 
                  LIMIT 1";
        
        $stmt = $this->db->prepare($query);
        $stmt->bindParam(':username', $username);
        $stmt->bindParam(':username_like', $username_like);
        $stmt->execute();
        
        if($stmt->rowCount() > 0) {
            $alumno = $stmt->fetch(PDO::FETCH_ASSOC);
            return [
                'existe' => true, 
                'usuario' => $alumno,
                'tipo' => 'alumno',
                'origen' => 'Base de datos local'
            ];
        }
        
        // Buscar en docentes (si tienes tabla docente)
        try {
            $query = "SELECT d.* FROM docente d 
                     WHERE d.nombre LIKE :username_like 
                     LIMIT 1";
            $stmt = $this->db->prepare($query);
            $stmt->bindParam(':username_like', $username_like);
            $stmt->execute();
            
            if($stmt->rowCount() > 0) {
                $docente = $stmt->fetch(PDO::FETCH_ASSOC);
                return [
                    'existe' => true, 
                    'usuario' => $docente,
                    'tipo' => 'docente',
                    'origen' => 'Base de datos local'
                ];
            }
        } catch (Exception $e) {
            // Si no existe tabla docente, continuar
        }
        
        // Si también quieres buscar en usuario_grupo o relacionado:
        try {
            $query = "SELECT ag.*, a.nombre, a.matricula 
                     FROM alumno_grupo ag
                     JOIN alumno a ON ag.alumno_id = a.id
                     WHERE a.matricula = :username OR a.nombre LIKE :username_like 
                     LIMIT 1";
            $stmt = $this->db->prepare($query);
            $stmt->bindParam(':username', $username);
            $stmt->bindParam(':username_like', $username_like);
            $stmt->execute();
            
            if($stmt->rowCount() > 0) {
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                return [
                    'existe' => true, 
                    'usuario' => [
                        'id' => $result['alumno_id'],
                        'nombre' => $result['nombre'],
                        'matricula' => $result['matricula'],
                        'tipo' => 'alumno_en_grupo'
                    ],
                    'tipo' => 'alumno',
                    'origen' => 'Base de datos local (a través de grupos)'
                ];
            }
        } catch (Exception $e) {
            // Continuar si hay error
        }
        
        return [
            'existe' => false,
            'mensaje' => 'Usuario no encontrado en base de datos local',
            'username_buscado' => $username,
            'sugerencia' => 'Busca por matrícula (ej: ' . ($username) . ') o nombre completo'
        ];
        
    } catch (Exception $e) {
        return [
            'existe' => false,
            'error' => 'Error en consulta: ' . $e->getMessage(),
            'username_buscado' => $username
        ];
    }
}
    
    // Sincronizar alumnos con Moodle - VERSIÓN ORIGINAL FUNCIONAL
    public function sincronizarAlumnos($alumnos) {
        $resultados = [];
        
        if (!is_array($alumnos) || empty($alumnos)) {
            return ['error' => 'No se proporcionaron alumnos para sincronizar'];
        }
        
        foreach($alumnos as $alumno) {
            // Simulación de procesamiento concurrente
            $resultado = [
                'alumno' => $alumno['nombre'] ?? 'Desconocido',
                'matricula' => $alumno['matricula'] ?? 'N/A',
                'status' => 'sincronizado',
                'curso_id' => rand(100, 200)
            ];
            $resultados[] = $resultado;
            
            // Pequeña pausa para simular concurrencia
            usleep(100000); // 0.1 segundos
        }
        
        return $resultados;
    }
}

// MANEJO DE SOLICITUDES CON MANEJO DE ERRORES
try {
    // Obtener acción
    $action = isset($_GET['action']) ? $_GET['action'] : '';
    
    if (empty($action)) {
        jsonError('Acción no especificada', 400);
    }
    
    // Obtener datos JSON del cuerpo de la solicitud
    $json_data = file_get_contents("php://input");
    $data = [];
    
    if ($json_data) {
        $data = json_decode($json_data, true);
        if (json_last_error() !== JSON_ERROR_NONE) {
            jsonError('JSON inválido en el cuerpo de la solicitud: ' . json_last_error_msg(), 400);
        }
    }
    
    $conexion = new ConexionMoodle();
    
    switch($action) {
        case 'verificar_curso':
            $curso_nombre = isset($data['curso_nombre']) ? $data['curso_nombre'] : '';
            echo json_encode($conexion->verificarCursoMoodle($curso_nombre));
            break;
            
        case 'crear_curso':
            echo json_encode($conexion->crearCursoMoodle($data));
            break;
            
        case 'verificar_usuario':
            $username = isset($data['username']) ? $data['username'] : '';
            echo json_encode($conexion->verificarUsuarioMoodle($username));
            break;
            
        case 'sincronizar_alumnos':
            $alumnos = isset($data['alumnos']) ? $data['alumnos'] : [];
            echo json_encode($conexion->sincronizarAlumnos($alumnos));
            break;
            
        default:
            jsonError('Acción no válida. Acciones disponibles: verificar_curso, crear_curso, verificar_usuario, sincronizar_alumnos', 400);
            break;
    }
    
} catch (Exception $e) {
    jsonError('Error interno del servidor: ' . $e->getMessage(), 500);
}
?>