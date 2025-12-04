<?php
// Funciones de utilidad para el sistema

function sanitizarEntrada($data) {
    $data = trim($data);
    $data = stripslashes($data);
    $data = htmlspecialchars($data);
    return $data;
}

function validarEmail($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL);
}

function validarMatricula($matricula) {
    return preg_match('/^[A-Z0-9]{5,10}$/', $matricula);
}

function generarCodigoCurso($nombre, $cuatrimestre) {
    $iniciales = '';
    $palabras = explode(' ', $nombre);
    foreach($palabras as $palabra) {
        $iniciales .= strtoupper(substr($palabra, 0, 1));
    }
    return $iniciales . '-' . str_pad($cuatrimestre, 2, '0', STR_PAD_LEFT);
}

function formatoFecha($fecha, $formato = 'd/m/Y H:i:s') {
    $date = new DateTime($fecha);
    return $date->format($formato);
}

function calcularEdad($fecha_nacimiento) {
    $nacimiento = new DateTime($fecha_nacimiento);
    $hoy = new DateTime();
    $diferencia = $hoy->diff($nacimiento);
    return $diferencia->y;
}

function obtenerSemestreActual() {
    $mes = date('n');
    if($mes >= 1 && $mes <= 6) {
        return ['semestre' => 1, 'anio' => date('Y')];
    } else {
        return ['semestre' => 2, 'anio' => date('Y')];
    }
}

function crearPasswordAleatoria($longitud = 8) {
    $caracteres = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    $password = '';
    for ($i = 0; $i < $longitud; $i++) {
        $password .= $caracteres[rand(0, strlen($caracteres) - 1)];
    }
    return $password;
}

function exportarCSV($datos, $nombre_archivo) {
    header('Content-Type: text/csv');
    header('Content-Disposition: attachment; filename="' . $nombre_archivo . '.csv"');
    
    $output = fopen('php://output', 'w');
    
    // Encabezados
    if(count($datos) > 0) {
        fputcsv($output, array_keys($datos[0]));
    }
    
    // Datos
    foreach($datos as $fila) {
        fputcsv($output, $fila);
    }
    
    fclose($output);
    exit();
}

function importarCSV($archivo_temporal) {
    $datos = [];
    
    if(($handle = fopen($archivo_temporal, "r")) !== FALSE) {
        $encabezados = fgetcsv($handle, 1000, ",");
        
        while(($fila = fgetcsv($handle, 1000, ",")) !== FALSE) {
            $datos[] = array_combine($encabezados, $fila);
        }
        
        fclose($handle);
    }
    
    return $datos;
}

function crearRespuestaJSON($estado, $mensaje, $datos = null) {
    $respuesta = [
        'estado' => $estado,
        'mensaje' => $mensaje,
        'timestamp' => date('Y-m-d H:i:s')
    ];
    
    if($datos !== null) {
        $respuesta['datos'] = $datos;
    }
    
    return json_encode($respuesta, JSON_PRETTY_PRINT);
}

function verificarPermisos($usuario_id, $permiso) {
    // En una implementación real, verificarías en la base de datos
    $permisos_admin = ['crear_curso', 'eliminar_usuario', 'gestionar_grupos'];
    $permisos_docente = ['crear_tarea', 'calificar', 'ver_alumnos'];
    $permisos_alumno = ['ver_cursos', 'entregar_tareas'];
    
    // Simulación
    if(in_array($permiso, $permisos_admin)) {
        return true;
    }
    
    return false;
}

function generarReporteEstadisticas($tipo = 'general') {
    $database = new Database();
    $db = $database->getConnection();
    
    $estadisticas = [];
    
    switch($tipo) {
        case 'alumnos':
            $query = "SELECT cuatrimestre, COUNT(*) as total 
                      FROM alumno 
                      GROUP BY cuatrimestre 
                      ORDER BY cuatrimestre";
            $stmt = $db->prepare($query);
            $stmt->execute();
            $estadisticas = $stmt->fetchAll(PDO::FETCH_ASSOC);
            break;
            
        case 'docentes':
            $query = "SELECT COUNT(*) as total_docentes FROM docente";
            $stmt = $db->prepare($query);
            $stmt->execute();
            $estadisticas = $stmt->fetch(PDO::FETCH_ASSOC);
            break;
            
        case 'cursos':
            $query = "SELECT 
                        programa_estudio.nombre as programa,
                        COUNT(DISTINCT asignatura.id) as asignaturas,
                        COUNT(DISTINCT grupo.id) as grupos
                      FROM programa_estudio
                      LEFT JOIN asignatura ON programa_estudio.id = asignatura.programa_id
                      LEFT JOIN grupo ON asignatura.id = grupo.asignatura_id
                      GROUP BY programa_estudio.id";
            $stmt = $db->prepare($query);
            $stmt->execute();
            $estadisticas = $stmt->fetchAll(PDO::FETCH_ASSOC);
            break;
    }
    
    return $estadisticas;
}

// Funciones de concurrencia (simuladas)
function ejecutarTareasConcurrentes($tareas, $max_concurrentes = 5) {
    $resultados = [];
    $total_tareas = count($tareas);
    
    for($i = 0; $i < $total_tareas; $i += $max_concurrentes) {
        $lote = array_slice($tareas, $i, $max_concurrentes);
        
        foreach($lote as $tarea) {
            // Simulación de procesamiento concurrente
            $resultado = procesarTarea($tarea);
            $resultados[] = $resultado;
        }
        
        // Pequeña pausa para simular concurrencia
        usleep(100000); // 0.1 segundos
    }
    
    return $resultados;
}