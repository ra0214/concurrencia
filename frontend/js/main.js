class GestorConcurrente {
    constructor() {
        this.tareas = [];
        this.resultados = [];
    }

    async ejecutarTarea(tarea) {
        return new Promise((resolve) => {
            setTimeout(async () => {
                const resultado = await this.procesarTarea(tarea);
                resolve(resultado);
            }, Math.random() * 1000); // Simula concurrencia
        });
    }

    async procesarTarea(tarea) {
        try {
            const response = await fetch(`http://localhost:4000/plataforma_virtual/api/${tarea.endpoint}`, {
                method: tarea.method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(tarea.data)
            });
            return await response.json();
        } catch (error) {
            return { error: error.message };
        }
    }

    async ejecutarTareasConcurrentes(tareas, maxConcurrentes = 5) {
        const resultados = [];
        
        for (let i = 0; i < tareas.length; i += maxConcurrentes) {
            const lote = tareas.slice(i, i + maxConcurrentes);
            const promesas = lote.map(tarea => this.ejecutarTarea(tarea));
            const resultadosLote = await Promise.all(promesas);
            resultados.push(...resultadosLote);
        }
        
        return resultados;
    }
}

// Ejemplo de uso para matricular alumnos masivamente
async function matricularAlumnosMasivo(alumnos) {
    const gestor = new GestorConcurrente();
    const tareas = alumnos.map(alumno => ({
        endpoint: 'alta.php',
        method: 'POST',
        data: { action: 'alta_alumno', alumno: alumno }
    }));
    
    const resultados = await gestor.ejecutarTareasConcurrentes(tareas, 10);
    console.log('Resultados concurrentes:', resultados);
    return resultados;
}

// Función para verificar existencia en Moodle
async function verificarCursoMoodle(cursoId) {
    try {
        const response = await fetch('http://localhost:4000/moodle/webservice/rest/server.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                wstoken: 'TU_TOKEN_MOODLE',
                wsfunction: 'core_course_get_courses',
                moodlewsrestformat: 'json',
                options: { ids: [cursoId] }
            })
        });
        return await response.json();
    } catch (error) {
        console.error('Error conexión Moodle:', error);
        return null;
    }
}

// Función para cargar consultas/visualización de datos
async function cargarConsultas() {
    const response = await fetch('http://localhost:4000/plataforma_virtual/api/consultas.php?action=tablas');
    const datos = await response.json();
    
    let html = '<div class="row"><div class="col-md-12">';
    html += '<h3><i class="fas fa-database"></i> Visualización de Datos</h3>';
    
    for (const [tabla, info] of Object.entries(datos)) {
        html += `<div class="card mt-3">
            <div class="card-header">
                <h5>${tabla.toUpperCase()} (Total: ${info.total})</h5>
            </div>
            <div class="card-body">
                <div class="table-responsive">
                    <table class="table table-striped">
                        <thead>
                            <tr>`;
        
        // Encabezados
        if (info.datos.length > 0) {
            const headers = Object.keys(info.datos[0]);
            headers.forEach(header => {
                html += `<th>${header}</th>`;
            });
        }
        
        html += `</tr></thead><tbody>`;
        
        // Datos
        info.datos.forEach(fila => {
            html += '<tr>';
            Object.values(fila).forEach(valor => {
                html += `<td>${valor}</td>`;
            });
            html += '</tr>';
        });
        
        html += `</tbody></table></div></div></div>`;
    }
    
    html += '</div></div>';
    
    // Mostrar en el dashboard
    document.getElementById('dashboard').innerHTML = html;
    document.getElementById('dashboard').scrollIntoView();
}

// main.js - Agrega esta función si no existe
function cargarConsultas() {
    // Redirigir a la página de consultas
    window.location.href = 'consulta.html';
}