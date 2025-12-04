<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");
require_once '../config/database.php';

class ConsultasAvanzadas {
    private $db;
    
    public function __construct() {
        $database = new Database();
        $this->db = $database->getConnection();
    }
    
    // Obtener estadísticas generales
    public function getEstadisticas() {
        $estadisticas = [];
        
        // Contar alumnos
        $query = "SELECT COUNT(*) as total FROM alumno";
        $stmt = $this->db->prepare($query);
        $stmt->execute();
        $estadisticas['alumnos'] = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        // Contar docentes
        $query = "SELECT COUNT(*) as total FROM docente";
        $stmt = $this->db->prepare($query);
        $stmt->execute();
        $estadisticas['docentes'] = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        // Contar grupos
        $query = "SELECT COUNT(*) as total FROM grupo";
        $stmt = $this->db->prepare($query);
        $stmt->execute();
        $estadisticas['grupos'] = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        // Contar asignaturas
        $query = "SELECT COUNT(*) as total FROM asignatura";
        $stmt = $this->db->prepare($query);
        $stmt->execute();
        $estadisticas['asignaturas'] = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        // Contar programas
        $query = "SELECT COUNT(*) as total FROM programa_estudio";
        $stmt = $this->db->prepare($query);
        $stmt->execute();
        $estadisticas['programas'] = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        // Contar cuatrimestres
        $query = "SELECT COUNT(*) as total FROM cuatrimestre";
        $stmt = $this->db->prepare($query);
        $stmt->execute();
        $estadisticas['cuatrimestres'] = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        // Matrículas activas
        $query = "SELECT COUNT(DISTINCT alumno_id) as total FROM alumno_grupo";
        $stmt = $this->db->prepare($query);
        $stmt->execute();
        $estadisticas['matriculas'] = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        return $estadisticas;
    }

    // Agrega estas funciones a tu clase ConsultasAvanzadas en el archivo API

// Obtener alumnos no inscritos en un grupo pero del mismo programa
public function getAlumnosDisponiblesPorPrograma($grupo_id, $programa_id, $cuatrimestre_id = null) {
    // Primero obtener información del grupo
    $queryGrupo = "SELECT g.*, a.programa_id as programa_asignatura, a.cuatrimestre_id 
                  FROM grupo g 
                  LEFT JOIN asignatura a ON g.asignatura_id = a.id 
                  WHERE g.id = ?";
    $stmtGrupo = $this->db->prepare($queryGrupo);
    $stmtGrupo->execute([$grupo_id]);
    $grupo = $stmtGrupo->fetch(PDO::FETCH_ASSOC);
    
    $programa_id = $grupo['programa_asignatura'] ?? $programa_id;
    $cuatrimestre_id = $cuatrimestre_id ?? ($grupo['cuatrimestre_id'] ?? null);
    
    // Consulta para obtener alumnos del mismo programa que NO están en el grupo
    $query = "SELECT a.*, p.nombre as programa_nombre, c.numero as cuatrimestre_numero
              FROM alumno a
              LEFT JOIN programa_estudio p ON a.programa_id = p.id
              LEFT JOIN cuatrimestre c ON a.cuatrimestre_id = c.id
              WHERE a.programa_id = ?
              AND a.id NOT IN (
                  SELECT ag.alumno_id 
                  FROM alumno_grupo ag 
                  WHERE ag.grupo_id = ?
              )";
    
    $params = [$programa_id, $grupo_id];
    
    // Si se especifica cuatrimestre, filtrar por él también
    if ($cuatrimestre_id) {
        $query .= " AND a.cuatrimestre_id = ?";
        $params[] = $cuatrimestre_id;
    }
    
    $query .= " ORDER BY a.nombre";
    
    $stmt = $this->db->prepare($query);
    $stmt->execute($params);
    
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

// Verificar si un grupo está vacío
public function grupoEstaVacio($grupo_id) {
    $query = "SELECT COUNT(*) as total FROM alumno_grupo WHERE grupo_id = ?";
    $stmt = $this->db->prepare($query);
    $stmt->execute([$grupo_id]);
    $result = $stmt->fetch(PDO::FETCH_ASSOC);
    
    return $result['total'] == 0;
}

// Inscribir alumno a un grupo
public function inscribirAlumnoAGrupo($alumno_id, $grupo_id) {
    try {
        // Verificar si ya está inscrito
        $queryCheck = "SELECT COUNT(*) as total FROM alumno_grupo WHERE alumno_id = ? AND grupo_id = ?";
        $stmtCheck = $this->db->prepare($queryCheck);
        $stmtCheck->execute([$alumno_id, $grupo_id]);
        $existe = $stmtCheck->fetch(PDO::FETCH_ASSOC)['total'];
        
        if ($existe > 0) {
            return ['success' => false, 'message' => 'El alumno ya está inscrito en este grupo'];
        }
        
        // Insertar inscripción
        $query = "INSERT INTO alumno_grupo (alumno_id, grupo_id) VALUES (?, ?)";
        $stmt = $this->db->prepare($query);
        $stmt->execute([$alumno_id, $grupo_id]);
        
        return ['success' => true, 'message' => 'Alumno inscrito correctamente'];
        
    } catch (PDOException $e) {
        return ['success' => false, 'message' => 'Error: ' . $e->getMessage()];
    }
}
    
    // Obtener alumnos con paginación y búsqueda
    public function getAlumnos($filtro = '', $pagina = 1, $porPagina = 50) {
        $offset = ($pagina - 1) * $porPagina;
        
        $query = "SELECT a.*, p.nombre as programa_nombre, c.numero as cuatrimestre_numero 
                  FROM alumno a 
                  LEFT JOIN programa_estudio p ON a.programa_id = p.id 
                  LEFT JOIN cuatrimestre c ON a.cuatrimestre_id = c.id 
                  WHERE 1=1";
        
        $params = [];
        
        if (!empty($filtro)) {
            $query .= " AND (a.nombre LIKE ? OR a.matricula LIKE ? OR a.email LIKE ?)";
            $likeFiltro = "%" . $filtro . "%";
            $params[] = $likeFiltro;
            $params[] = $likeFiltro;
            $params[] = $likeFiltro;
        }
        
        $query .= " ORDER BY a.id LIMIT ? OFFSET ?";
        $params[] = $porPagina;
        $params[] = $offset;
        
        $stmt = $this->db->prepare($query);
        $stmt->execute($params);
        
        $alumnos = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Contar total para paginación
        $queryCount = "SELECT COUNT(*) as total FROM alumno a WHERE 1=1";
        if (!empty($filtro)) {
            $queryCount .= " AND (a.nombre LIKE ? OR a.matricula LIKE ? OR a.email LIKE ?)";
        }
        
        $stmtCount = $this->db->prepare($queryCount);
        if (!empty($filtro)) {
            $stmtCount->execute([$likeFiltro, $likeFiltro, $likeFiltro]);
        } else {
            $stmtCount->execute();
        }
        
        $total = $stmtCount->fetch(PDO::FETCH_ASSOC)['total'];
        
        return [
            'alumnos' => $alumnos,
            'paginacion' => [
                'pagina' => $pagina,
                'porPagina' => $porPagina,
                'total' => $total,
                'totalPaginas' => ceil($total / $porPagina)
            ]
        ];
    }
    
    // Obtener grupos con información completa
    public function getGruposCompletos() {
        $query = "SELECT g.*, 
                  a.nombre as asignatura_nombre,
                  d.nombre as docente_nombre,
                  c.numero as cuatrimestre_numero,
                  COUNT(ag.alumno_id) as alumnos_inscritos
                  FROM grupo g
                  LEFT JOIN asignatura a ON g.asignatura_id = a.id
                  LEFT JOIN docente d ON g.docente_id = d.id
                  LEFT JOIN cuatrimestre c ON a.cuatrimestre_id = c.id
                  LEFT JOIN alumno_grupo ag ON g.id = ag.grupo_id
                  GROUP BY g.id
                  ORDER BY g.nombre";
        
        $stmt = $this->db->prepare($query);
        $stmt->execute();
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
    
    // Obtener alumnos por grupo
    public function getAlumnosPorGrupo($grupo_id) {
        $query = "SELECT a.* 
                  FROM alumno a
                  INNER JOIN alumno_grupo ag ON a.id = ag.alumno_id
                  WHERE ag.grupo_id = ?
                  ORDER BY a.nombre";
        
        $stmt = $this->db->prepare($query);
        $stmt->execute([$grupo_id]);
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
    
    // Obtener información de un curso específico
    public function getInfoCurso($asignatura_id) {
        $query = "SELECT a.*, 
                  c.numero as cuatrimestre_numero,
                  p.nombre as programa_nombre,
                  GROUP_CONCAT(DISTINCT d.nombre SEPARATOR ', ') as docentes,
                  COUNT(DISTINCT g.id) as total_grupos,
                  COUNT(DISTINCT ag.alumno_id) as total_alumnos
                  FROM asignatura a
                  LEFT JOIN cuatrimestre c ON a.cuatrimestre_id = c.id
                  LEFT JOIN programa_estudio p ON a.programa_id = p.id
                  LEFT JOIN docente_asignatura da ON a.id = da.asignatura_id
                  LEFT JOIN docente d ON da.docente_id = d.id
                  LEFT JOIN grupo g ON a.id = g.asignatura_id
                  LEFT JOIN alumno_grupo ag ON g.id = ag.grupo_id
                  WHERE a.id = ?
                  GROUP BY a.id";
        
        $stmt = $this->db->prepare($query);
        $stmt->execute([$asignatura_id]);
        
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
    
    // Reporte de matrículas por cuatrimestre
    public function getReporteMatriculas() {
        $query = "SELECT 
                  c.numero as cuatrimestre,
                  COUNT(DISTINCT a.id) as total_alumnos,
                  COUNT(DISTINCT ag.id) as total_matriculas,
                  COUNT(DISTINCT g.id) as total_grupos,
                  ROUND(COUNT(DISTINCT ag.id) / COUNT(DISTINCT g.id), 1) as promedio_por_grupo
                  FROM cuatrimestre c
                  LEFT JOIN alumno a ON c.id = a.cuatrimestre_id
                  LEFT JOIN asignatura asig ON c.id = asig.cuatrimestre_id
                  LEFT JOIN grupo g ON asig.id = g.asignatura_id
                  LEFT JOIN alumno_grupo ag ON g.id = ag.grupo_id
                  GROUP BY c.id
                  ORDER BY c.numero";
        
        $stmt = $this->db->prepare($query);
        $stmt->execute();
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
    
    // Obtener docentes con sus asignaturas
    public function getDocentesConAsignaturas() {
        $query = "SELECT d.*, 
                  GROUP_CONCAT(DISTINCT a.nombre SEPARATOR '<br>') as asignaturas,
                  COUNT(DISTINCT a.id) as total_asignaturas,
                  COUNT(DISTINCT g.id) as total_grupos
                  FROM docente d
                  LEFT JOIN docente_asignatura da ON d.id = da.docente_id
                  LEFT JOIN asignatura a ON da.asignatura_id = a.id
                  LEFT JOIN grupo g ON d.id = g.docente_id
                  GROUP BY d.id
                  ORDER BY d.nombre";
        
        $stmt = $this->db->prepare($query);
        $stmt->execute();
        
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}

// Manejo de solicitudes
$consultas = new ConsultasAvanzadas();
$action = $_GET['action'] ?? '';

switch($action) {
    case 'estadisticas':
        echo json_encode($consultas->getEstadisticas());
        break;
        
    case 'alumnos':
        $filtro = $_GET['filtro'] ?? '';
        $pagina = $_GET['pagina'] ?? 1;
        $porPagina = $_GET['porPagina'] ?? 50;
        echo json_encode($consultas->getAlumnos($filtro, $pagina, $porPagina));
        break;
        
    case 'grupos_completos':
        echo json_encode($consultas->getGruposCompletos());
        break;
        
    case 'alumnos_grupo':
        $grupo_id = $_GET['grupo_id'] ?? 0;
        echo json_encode($consultas->getAlumnosPorGrupo($grupo_id));
        break;
        
    case 'info_curso':
        $asignatura_id = $_GET['asignatura_id'] ?? 0;
        echo json_encode($consultas->getInfoCurso($asignatura_id));
        break;
        
    case 'reporte_matriculas':
        echo json_encode($consultas->getReporteMatriculas());
        break;
        
    case 'docentes_asignaturas':
        echo json_encode($consultas->getDocentesConAsignaturas());
        break;
        
    default:
        echo json_encode([
            'error' => 'Acción no especificada',
            'acciones_disponibles' => [
                'estadisticas',
                'alumnos',
                'grupos_completos', 
                'alumnos_grupo',
                'info_curso',
                'reporte_matriculas',
                'docentes_asignaturas'
            ]
        ]);
        break;
}
?>