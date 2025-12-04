<?php
require_once '../config/database.php';

$database = new Database();
$db = $database->getConnection();

echo "<h1>Verificación de Datos del Sistema</h1>";

// Verificar todas las tablas
$tablas = [
    'programa_estudio' => 'Programas de Estudio',
    'cuatrimestre' => 'Cuatrimestres',
    'asignatura' => 'Asignaturas',
    'docente' => 'Docentes',
    'docente_asignatura' => 'Asignaciones Docente-Asignatura',
    'grupo' => 'Grupos',
    'alumno' => 'Alumnos',
    'alumno_grupo' => 'Matrículas'
];

$totalRegistros = 0;

echo "<table border='1' cellpadding='10'>";
echo "<tr><th>Tabla</th><th>Descripción</th><th>Registros</th><th>Estado</th></tr>";

foreach($tablas as $tabla => $descripcion) {
    $query = "SELECT COUNT(*) as total FROM {$tabla}";
    $stmt = $db->prepare($query);
    $stmt->execute();
    $result = $stmt->fetch(PDO::FETCH_ASSOC);
    $count = $result['total'];
    $totalRegistros += $count;
    
    $estado = $count > 0 ? '✅' : '❌';
    
    if ($tabla == 'alumno' && $count >= 875) $estado = '✅ (Completo)';
    elseif ($tabla == 'alumno') $estado = '⚠️ (Faltan: ' . (875 - $count) . ')';
    
    if ($tabla == 'asignatura' && $count >= 70) $estado = '✅ (Completo)';
    elseif ($tabla == 'asignatura') $estado = '⚠️ (Faltan: ' . (70 - $count) . ')';
    
    if ($tabla == 'docente' && $count >= 35) $estado = '✅ (Completo)';
    elseif ($tabla == 'docente') $estado = '⚠️ (Faltan: ' . (35 - $count) . ')';
    
    if ($tabla == 'grupo' && $count >= 35) $estado = '✅ (Completo)';
    elseif ($tabla == 'grupo') $estado = '⚠️ (Faltan: ' . (35 - $count) . ')';
    
    echo "<tr>";
    echo "<td>{$tabla}</td>";
    echo "<td>{$descripcion}</td>";
    echo "<td>{$count}</td>";
    echo "<td>{$estado}</td>";
    echo "</tr>";
}

echo "</table>";

echo "<h3>Resumen del Sistema</h3>";
echo "<p><strong>Total de registros en todas las tablas:</strong> {$totalRegistros}</p>";

// Verificar relaciones clave
echo "<h3>Verificación de Relaciones</h3>";

// Alumnos por grupo
$query = "SELECT 
            g.id as grupo_id,
            g.nombre as grupo_nombre,
            COUNT(ag.alumno_id) as alumnos_count
          FROM grupo g
          LEFT JOIN alumno_grupo ag ON g.id = ag.grupo_id
          GROUP BY g.id
          ORDER BY alumnos_count DESC";
$stmt = $db->prepare($query);
$stmt->execute();
$grupos = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo "<h4>Alumnos por Grupo</h4>";
echo "<table border='1' cellpadding='5'>";
echo "<tr><th>Grupo ID</th><th>Nombre</th><th>Alumnos</th><th>Estado</th></tr>";

foreach($grupos as $grupo) {
    $estado = $grupo['alumnos_count'] == 25 ? '✅' : 
              ($grupo['alumnos_count'] > 0 ? '⚠️' : '❌');
    
    echo "<tr>";
    echo "<td>{$grupo['grupo_id']}</td>";
    echo "<td>{$grupo['grupo_nombre']}</td>";
    echo "<td>{$grupo['alumnos_count']}</td>";
    echo "<td>{$estado}</td>";
    echo "</tr>";
}

echo "</table>";

// Docentes por asignatura (cuatrimestres impares)
$query = "SELECT 
            c.numero as cuatrimestre,
            COUNT(DISTINCT a.id) as asignaturas_count,
            COUNT(DISTINCT da.docente_id) as docentes_asignados
          FROM cuatrimestre c
          LEFT JOIN asignatura a ON c.id = a.cuatrimestre_id
          LEFT JOIN docente_asignatura da ON a.id = da.asignatura_id
          WHERE c.numero IN (1, 3, 5, 7, 9)
          GROUP BY c.id
          ORDER BY c.numero";
$stmt = $db->prepare($query);
$stmt->execute();
$cuatrimestres = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo "<h4>Docentes en Cuatrimestres Impares</h4>";
echo "<table border='1' cellpadding='5'>";
echo "<tr><th>Cuatrimestre</th><th>Asignaturas</th><th>Docentes Asignados</th><th>Estado</th></tr>";

foreach($cuatrimestres as $cuatrimestre) {
    $estado = $cuatrimestre['docentes_asignados'] > 0 ? '✅' : '❌';
    
    echo "<tr>";
    echo "<td>{$cuatrimestre['cuatrimestre']}</td>";
    echo "<td>{$cuatrimestre['asignaturas_count']}</td>";
    echo "<td>{$cuatrimestre['docentes_asignados']}</td>";
    echo "<td>{$estado}</td>";
    echo "</tr>";
}

echo "</table>";

echo "<br><hr>";
echo '<a href="llenar_relaciones_corregido.php?ejecutar=true">Ejecutar llenado de relaciones</a> | ';
echo '<a href="../frontend/index.html">Ir al sistema</a>';
?>