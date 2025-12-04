<?php
class Database {
    private $host = "localhost";
    private $db_name = "plataforma_virtual";
    private $username = "root";
    private $password = "";
    public $conn;

    public function getConnection() {
        $this->conn = null;
        try {
            $this->conn = new PDO(
                "mysql:host=" . $this->host . ";dbname=" . $this->db_name,
                $this->username,
                $this->password,
                [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8"
                ]
            );
            // ¡NO hagas echo aquí! Solo establece la conexión
            return $this->conn;
            
        } catch(PDOException $exception) {
            // Solo registra el error, no lo imprimas
            error_log("Error de conexión BD: " . $exception->getMessage());
            return false;
        }
    }
}
?>