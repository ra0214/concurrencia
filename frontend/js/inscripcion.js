// inscripcion.js - Módulo para inscribir alumnos a grupos

class InscripcionModulo {
    constructor() {
        this.apiBase = 'http://localhost:4000/plataforma_virtual/api/';
    }

    // Inscribir alumno a un grupo
    async inscribirAlumnoGrupo(alumnoId, grupoId) {
        try {
            const response = await fetch(`${this.apiBase}inscripcion.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'inscribir_alumno_grupo',
                    alumno_id: alumnoId,
                    grupo_id: grupoId
                })
            });
            
            return await response.json();
        } catch (error) {
            console.error('Error al inscribir alumno:', error);
            return { status: 'error', message: 'Error de conexión' };
        }
    }

    // Desinscribir alumno de un grupo
    async desinscribirAlumnoGrupo(alumnoId, grupoId) {
        try {
            const response = await fetch(`${this.apiBase}inscripcion.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'desinscribir_alumno_grupo',
                    alumno_id: alumnoId,
                    grupo_id: grupoId
                })
            });
            
            return await response.json();
        } catch (error) {
            console.error('Error al desinscribir alumno:', error);
            return { status: 'error', message: 'Error de conexión' };
        }
    }

    // Obtener alumnos disponibles para inscribir en un grupo
    async obtenerAlumnosDisponibles(grupoId, programaId, cuatrimestre) {
        try {
            const response = await fetch(
                `${this.apiBase}index.php?endpoint=alumnos_por_programa_cuatrimestre&programa_id=${programaId}&cuatrimestre=${cuatrimestre}`
            );
            
            const todosAlumnos = await response.json();
            
            if (todosAlumnos.error) {
                return { status: 'error', message: todosAlumnos.error };
            }
            
            // Obtener alumnos ya inscritos
            const alumnosInscritos = await fetch(
                `${this.apiBase}index.php?endpoint=alumnos_por_grupo&grupo_id=${grupoId}`
            );
            
            const inscritos = await alumnosInscritos.json();
            const inscritosIds = Array.isArray(inscritos) ? inscritos.map(a => a.id) : [];
            
            // Filtrar alumnos no inscritos
            const disponibles = todosAlumnos.filter(alumno => 
                !inscritosIds.includes(alumno.id)
            );
            
            return { 
                status: 'success', 
                data: disponibles,
                total: disponibles.length,
                inscritos: inscritosIds.length
            };
            
        } catch (error) {
            console.error('Error al obtener alumnos disponibles:', error);
            return { status: 'error', message: 'Error al cargar alumnos' };
        }
    }
}