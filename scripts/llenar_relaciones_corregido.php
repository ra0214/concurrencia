<?php
require_once '../config/database.php';

class LlenarRelaciones {
    private $db;
    
    public function __construct() {
        $database = new Database();
        $this->db = $database->getConnection();
    }
    
    // Llenar alumno_grupo (matricular alumnos en grupos)
    public function matricularAlumnosEnGrupos() {
        echo "Matriculando alumnos en grupos...<br>";
        
        // Primero, limpiar la tabla si ya tiene datos
        $query = "TRUNCATE TABLE alumno_grupo";
        $this->db->exec($query);
        echo "Tabla alumno_grupo limpiada.<br>";
        
        // Obtener todos los alumnos
        $query = "SELECT id FROM alumno ORDER BY id";
        $stmt = $this->db->prepare($query);
        $stmt->execute();
        $alumnos = $stmt->fetchAll(PDO::FETCH_COLUMN);
        
        echo "Total alumnos encontrados: " . count($alumnos) . "<br>";
        
        // Obtener todos los grupos
        $query = "SELECT id FROM grupo ORDER BY id";
        $stmt = $this->db->prepare($query);
        $stmt->execute();
        $grupos = $stmt->fetchAll(PDO::FETCH_COLUMN);
        
        echo "Total grupos encontrados: " . count($grupos) . "<br>";
        
        if (count($alumnos) == 0 || count($grupos) == 0) {
            echo "Error: No hay suficientes alumnos o grupos.<br>";
            return 0;
        }
        
        $totalMatriculas = 0;
        $alumnosPorGrupo = 25; // Como especifica el proyecto
        
        // Matricular 25 alumnos por grupo
        $alumnoIndex = 0;
        foreach($grupos as $grupoId) {
            echo "Matriculando alumnos en grupo {$grupoId}... ";
            
            $alumnosMatriculados = 0;
            for ($i = 0; $i < $alumnosPorGrupo; $i++) {
                if ($alumnoIndex >= count($alumnos)) {
                    // Si se acaban los alumnos, empezar de nuevo
                    $alumnoIndex = 0;
                }
                
                $alumnoId = $alumnos[$alumnoIndex];
                
                // Insertar matrícula
                $query = "INSERT INTO alumno_grupo (alumno_id, grupo_id) 
                          VALUES (?, ?)";
                $stmt = $this->db->prepare($query);
                
                try {
                    if($stmt->execute([$alumnoId, $grupoId])) {
                        $totalMatriculas++;
                        $alumnosMatriculados++;
                    }
                } catch(PDOException $e) {
                    // Si hay error de duplicado, continuar
                    if ($e->getCode() == '23000') {
                        // Duplicado, continuar
                    } else {
                        echo "Error: " . $e->getMessage() . "<br>";
                    }
                }
                
                $alumnoIndex++;
            }
            
            echo "{$alumnosMatriculados} alumnos matriculados.<br>";
            
            // Si ya hemos usado todos los alumnos, salir
            if ($alumnoIndex >= count($alumnos) && $alumnoIndex > 0) {
                // Reiniciar índice para siguiente grupo si es necesario
                $alumnoIndex = 0;
            }
        }
        
        echo "Total matrículas creadas: {$totalMatriculas}<br>";
        return $totalMatriculas;
    }
    
    // Asignar docentes a asignaturas (solo cuatrimestres impares)
    public function asignarDocentesAAsignaturas() {
        echo "<br>Asignando docentes a asignaturas...<br>";
        
        // Primero, limpiar la tabla si ya tiene datos
        $query = "TRUNCATE TABLE docente_asignatura";
        $this->db->exec($query);
        echo "Tabla docente_asignatura limpiada.<br>";
        
        // Obtener docentes
        $query = "SELECT id FROM docente ORDER BY RAND()";
        $stmt = $this->db->prepare($query);
        $stmt->execute();
        $docentes = $stmt->fetchAll(PDO::FETCH_COLUMN);
        
        echo "Total docentes encontrados: " . count($docentes) . "<br>";
        
        // Obtener asignaturas de cuatrimestres impares (1, 3, 5, 7, 9)
        $query = "SELECT a.id 
                  FROM asignatura a 
                  INNER JOIN cuatrimestre c ON a.cuatrimestre_id = c.id 
                  WHERE c.numero IN (1, 3, 5, 7, 9) 
                  ORDER BY a.id";
        $stmt = $this->db->prepare($query);
        $stmt->execute();
        $asignaturas = $stmt->fetchAll(PDO::FETCH_COLUMN);
        
        echo "Total asignaturas (cuatrimestres impares): " . count($asignaturas) . "<br>";
        
        if (count($docentes) == 0 || count($asignaturas) == 0) {
            echo "Error: No hay suficientes docentes o asignaturas.<br>";
            return 0;
        }
        
        $totalAsignaciones = 0;
        $docenteIndex = 0;
        
        // Asignar cada asignatura a un docente
        foreach($asignaturas as $asignaturaId) {
            $docenteId = $docentes[$docenteIndex];
            
            $query = "INSERT INTO docente_asignatura (docente_id, asignatura_id) 
                      VALUES (?, ?)";
            $stmt = $this->db->prepare($query);
            
            try {
                if($stmt->execute([$docenteId, $asignaturaId])) {
                    $totalAsignaciones++;
                }
            } catch(PDOException $e) {
                // Si hay error de duplicado, continuar
                if ($e->getCode() == '23000') {
                    // Duplicado, continuar
                } else {
                    echo "Error: " . $e->getMessage() . "<br>";
                }
            }
            
            // Cambiar al siguiente docente
            $docenteIndex++;
            if ($docenteIndex >= count($docentes)) {
                $docenteIndex = 0;
            }
        }
        
        echo "Total asignaciones creadas: {$totalAsignaciones}<br>";
        return $totalAsignaciones;
    }
    
    // Verificar que las tablas tengan los datos esperados
    public function verificarDatos() {
        echo "<br>=== VERIFICACIÓN DE DATOS ===<br>";
        
        // Verificar conteos
        $tablas = [
            'programa_estudio' => 'Programas',
            'cuatrimestre' => 'Cuatrimestres', 
            'asignatura' => 'Asignaturas',
            'docente' => 'Docentes',
            'grupo' => 'Grupos',
            'alumno' => 'Alumnos'
        ];
        
        foreach($tablas as $tabla => $nombre) {
            $query = "SELECT COUNT(*) as total FROM {$tabla}";
            $stmt = $this->db->prepare($query);
            $stmt->execute();
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            echo "{$nombre}: {$result['total']} registros<br>";
        }
        
        // Verificar relaciones
        echo "<br>=== VERIFICACIÓN DE RELACIONES ===<br>";
        
        $query = "SELECT COUNT(*) as total FROM alumno_grupo";
        $stmt = $this->db->prepare($query);
        $stmt->execute();
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        echo "Matrículas (alumno_grupo): {$result['total']} registros<br>";
        
        $query = "SELECT COUNT(*) as total FROM docente_asignatura";
        $stmt = $this->db->prepare($query);
        $stmt->execute();
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        echo "Asignaciones docente-asignatura: {$result['total']} registros<br>";
        
        // Verificar que cada grupo tenga 25 alumnos
        $query = "SELECT g.id as grupo_id, COUNT(ag.alumno_id) as alumnos_count
                  FROM grupo g
                  LEFT JOIN alumno_grupo ag ON g.id = ag.grupo_id
                  GROUP BY g.id
                  HAVING alumnos_count != 25";
        $stmt = $this->db->prepare($query);
        $stmt->execute();
        $gruposIncompletos = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        if (count($gruposIncompletos) > 0) {
            echo "<br>⚠️ ADVERTENCIA: Algunos grupos no tienen 25 alumnos:<br>";
            foreach($gruposIncompletos as $grupo) {
                echo "  Grupo {$grupo['grupo_id']}: {$grupo['alumnos_count']} alumnos<br>";
            }
        } else {
            echo "<br>✅ Todos los grupos tienen 25 alumnos<br>";
        }
    }
    
    // Generar datos completos para el proyecto
    public function generarDatosCompletos() {
        echo "<h2>=== GENERANDO DATOS COMPLETOS PARA EL PROYECTO ===</h2><br>";
        
        $matriculas = $this->matricularAlumnosEnGrupos();
        $asignaciones = $this->asignarDocentesAAsignaturas();
        
        echo "<br><h3>=== RESUMEN ===</h3>";
        echo "Alumnos matriculados en grupos: {$matriculas}<br>";
        echo "Docentes asignados a asignaturas: {$asignaciones}<br>";
        echo "Total relaciones creadas: " . ($matriculas + $asignaciones) . "<br>";
        
        // Verificar datos
        $this->verificarDatos();
    }
}

// Ejecutar si se llama directamente
if (isset($_GET['ejecutar']) || php_sapi_name() === 'cli') {
    echo "<pre>";
    $llenar = new LlenarRelaciones();
    $llenar->generarDatosCompletos();
    echo "</pre>";
    
    echo "<br><hr>";
    echo '<a href="verificar_datos.php">Verificar datos completos</a> | ';
    echo '<a href="../frontend/index.html">Ir al sistema</a>';
} else {
    echo "<h1>Script de Llenado de Relaciones</h1>";
    echo "<p>Este script llenará las tablas alumno_grupo y docente_asignatura</p>";
    echo "<p><strong>NOTA:</strong> Las tablas serán limpiadas antes de insertar nuevos datos.</p>";
    echo '<a class="btn btn-primary" href="?ejecutar=true">EJECUTAR SCRIPT</a><br><br>';
    echo '<small>Puede tomar algunos segundos dependiendo de la cantidad de datos.</small>';
}
?>