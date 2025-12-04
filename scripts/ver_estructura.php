<?php
require_once '../config/database.php';

$database = new Database();
$db = $database->getConnection();

// Ver estructura de la tabla grupo
$query = "DESCRIBE grupo";
$stmt = $db->prepare($query);
$stmt->execute();
$columnas = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo "<h2>Estructura de la tabla 'grupo'</h2>";
echo "<table border='1'>";
echo "<tr><th>Field</th><th>Type</th><th>Null</th><th>Key</th><th>Default</th><th>Extra</th></tr>";
foreach($columnas as $columna) {
    echo "<tr>";
    echo "<td>{$columna['Field']}</td>";
    echo "<td>{$columna['Type']}</td>";
    echo "<td>{$columna['Null']}</td>";
    echo "<td>{$columna['Key']}</td>";
    echo "<td>{$columna['Default']}</td>";
    echo "<td>{$columna['Extra']}</td>";
    echo "</tr>";
}
echo "</table>";

// Contar registros en cada tabla
$tablas = ['alumno', 'grupo', 'alumno_grupo', 'docente_asignatura'];
foreach($tablas as $tabla) {
    $query = "SELECT COUNT(*) as total FROM {$tabla}";
    $stmt = $db->prepare($query);
    $stmt->execute();
    $result = $stmt->fetch(PDO::FETCH_ASSOC);
    echo "<p><strong>{$tabla}:</strong> {$result['total']} registros</p>";
}
?>