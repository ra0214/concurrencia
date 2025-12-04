class ModuloConsultas {
    constructor() {
        this.apiBase = 'http://localhost:4000/plataforma_virtual/api/';
        this.paginaActual = 1;
        this.porPagina = 50;
        this.filtroActual = '';
        this.grafico = null;
        
        this.inicializar();
    }
    
    async inicializar() {
        // Cargar estadísticas iniciales
        await this.cargarEstadisticas();
        
        // Cargar datos de la primera pestaña
        await this.cargarAlumnos();
        
        // Configurar eventos
        this.configurarEventos();
        
        // Cargar gráfico
        this.inicializarGrafico();
    }
    
    configurarEventos() {
        // Buscar alumno al presionar Enter
        document.getElementById('buscarAlumno')?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.cargarAlumnos();
            }
        });
        
        // Cambio de pestañas
        const tabTriggers = document.querySelectorAll('#consultasTabs [data-bs-toggle="tab"]');
        tabTriggers.forEach(tab => {
            tab.addEventListener('shown.bs.tab', (event) => {
                const tabId = event.target.getAttribute('href').substring(1);
                this.cambiarTab(tabId);
            });
        });
    }
    
    async cargarEstadisticas() {
        try {
            const response = await fetch(`${this.apiBase}consultas.php?action=estadisticas`);
            const estadisticas = await response.json();
            
            // Actualizar estadísticas en la UI
            document.getElementById('totalAlumnos').textContent = estadisticas.alumnos || 0;
            document.getElementById('totalDocentes').textContent = estadisticas.docentes || 0;
            document.getElementById('totalGrupos').textContent = estadisticas.grupos || 0;
            document.getElementById('totalAsignaturas').textContent = estadisticas.asignaturas || 0;
            document.getElementById('totalProgramas').textContent = estadisticas.programas || 0;
            document.getElementById('totalCuatrimestres').textContent = estadisticas.cuatrimestres || 0;
            
        } catch (error) {
            console.error('Error cargando estadísticas:', error);
        }
    }
    
    async cargarAlumnos(pagina = 1) {
        this.paginaActual = pagina;
        this.filtroActual = document.getElementById('buscarAlumno')?.value || '';
        
        try {
            const url = `${this.apiBase}consultas.php?action=alumnos&filtro=${encodeURIComponent(this.filtroActual)}&pagina=${pagina}&porPagina=${this.porPagina}`;
            const response = await fetch(url);
            const data = await response.json();
            
            this.mostrarAlumnos(data.alumnos);
            this.mostrarPaginacion(data.paginacion);
            
        } catch (error) {
            console.error('Error cargando alumnos:', error);
            this.mostrarError('Error al cargar alumnos');
        }
    }
    
    mostrarAlumnos(alumnos) {
        const tbody = document.getElementById('tbodyAlumnos');
        tbody.innerHTML = '';
        
        if (alumnos.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center">No se encontraron alumnos</td>
                </tr>
            `;
            return;
        }
        
        alumnos.forEach(alumno => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${alumno.id}</td>
                <td>${alumno.nombre}</td>
                <td>${alumno.matricula}</td>
                <td>${alumno.email || '-'}</td>
                <td>${alumno.cuatrimestre_numero || '-'}</td>
                <td>${alumno.programa_nombre || '-'}</td>
                <td>
                    <button class="btn btn-sm btn-info" onclick="consultas.verDetalleAlumno(${alumno.id})">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-warning" onclick="consultas.editarAlumno(${alumno.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
        
        document.getElementById('mostrandoAlumnos').textContent = alumnos.length;
    }
    
    mostrarPaginacion(paginacion) {
        const paginacionElement = document.getElementById('paginacionAlumnos');
        paginacionElement.innerHTML = '';
        
        document.getElementById('totalAlumnosTabla').textContent = paginacion.total;
        
        // Botón anterior
        const liAnterior = document.createElement('li');
        liAnterior.className = `page-item ${this.paginaActual === 1 ? 'disabled' : ''}`;
        liAnterior.innerHTML = `
            <a class="page-link" href="#" onclick="consultas.cargarAlumnos(${this.paginaActual - 1}); return false;">
                &laquo;
            </a>
        `;
        paginacionElement.appendChild(liAnterior);
        
        // Números de página
        const paginasMostrar = 5;
        let inicio = Math.max(1, this.paginaActual - Math.floor(paginasMostrar / 2));
        let fin = Math.min(paginacion.totalPaginas, inicio + paginasMostrar - 1);
        
        if (fin - inicio + 1 < paginasMostrar) {
            inicio = Math.max(1, fin - paginasMostrar + 1);
        }
        
        for (let i = inicio; i <= fin; i++) {
            const li = document.createElement('li');
            li.className = `page-item ${i === this.paginaActual ? 'active' : ''}`;
            li.innerHTML = `
                <a class="page-link" href="#" onclick="consultas.cargarAlumnos(${i}); return false;">
                    ${i}
                </a>
            `;
            paginacionElement.appendChild(li);
        }
        
        // Botón siguiente
        const liSiguiente = document.createElement('li');
        liSiguiente.className = `page-item ${this.paginaActual === paginacion.totalPaginas ? 'disabled' : ''}`;
        liSiguiente.innerHTML = `
            <a class="page-link" href="#" onclick="consultas.cargarAlumnos(${this.paginaActual + 1}); return false;">
                &raquo;
            </a>
        `;
        paginacionElement.appendChild(liSiguiente);
    }
    
    async cargarGrupos() {
        try {
            const response = await fetch(`${this.apiBase}consultas.php?action=grupos_completos`);
            const grupos = await response.json();
            
            this.mostrarGrupos(grupos);
            
        } catch (error) {
            console.error('Error cargando grupos:', error);
            this.mostrarError('Error al cargar grupos');
        }
    }
    
    mostrarGrupos(grupos) {
        const tbody = document.getElementById('tbodyGrupos');
        tbody.innerHTML = '';
        
        if (grupos.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="text-center">No se encontraron grupos</td>
                </tr>
            `;
            return;
        }
        
        grupos.forEach(grupo => {
            const porcentaje = grupo.capacidad > 0 
                ? Math.round((grupo.alumnos_inscritos / grupo.capacidad) * 100) 
                : 0;
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${grupo.id}</td>
                <td>${grupo.nombre}</td>
                <td>${grupo.asignatura_nombre || '-'}</td>
                <td>${grupo.docente_nombre || '-'}</td>
                <td>${grupo.cuatrimestre_numero || '-'}</td>
                <td>
                    <div class="d-flex align-items-center">
                        <div class="progress flex-grow-1 me-2" style="height: 20px;">
                            <div class="progress-bar ${porcentaje >= 80 ? 'bg-success' : porcentaje >= 50 ? 'bg-warning' : 'bg-danger'}" 
                                 style="width: ${porcentaje}%">
                                ${grupo.alumnos_inscritos}/${grupo.capacidad}
                            </div>
                        </div>
                        <span>${porcentaje}%</span>
                    </div>
                </td>
                <td>${grupo.capacidad}</td>
                <td>
                    <button class="btn btn-sm btn-info" onclick="consultas.verAlumnosGrupo(${grupo.id}, '${grupo.nombre}')">
                        <i class="fas fa-users"></i>
                    </button>
                    <button class="btn btn-sm btn-warning" onclick="consultas.verDetalleGrupo(${grupo.id})">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }
    
    async cargarReporteMatriculas() {
        try {
            const response = await fetch(`${this.apiBase}consultas.php?action=reporte_matriculas`);
            const reporte = await response.json();
            
            this.mostrarReporteMatriculas(reporte);
            this.actualizarGrafico(reporte);
            
        } catch (error) {
            console.error('Error cargando reporte:', error);
        }
    }
    
    mostrarReporteMatriculas(reporte) {
        const tbody = document.getElementById('reporteMatriculas');
        tbody.innerHTML = '';
        
        reporte.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>Cuatrimestre ${item.cuatrimestre}</td>
                <td>${item.total_alumnos}</td>
                <td>${item.total_matriculas}</td>
                <td>${item.total_grupos}</td>
                <td>${item.promedio_por_grupo}</td>
            `;
            tbody.appendChild(row);
        });
    }
    
    inicializarGrafico() {
        const ctx = document.getElementById('graficoDistribucion').getContext('2d');
        
        this.grafico = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: [],
                datasets: [{
                    label: 'Alumnos por Cuatrimestre',
                    data: [],
                    backgroundColor: 'rgba(54, 162, 235, 0.5)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Cantidad de Alumnos'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Cuatrimestre'
                        }
                    }
                }
            }
        });
    }
    
    actualizarGrafico(reporte) {
        if (!this.grafico) return;
        
        const labels = reporte.map(item => `Cuatrimestre ${item.cuatrimestre}`);
        const data = reporte.map(item => item.total_alumnos);
        
        this.grafico.data.labels = labels;
        this.grafico.data.datasets[0].data = data;
        this.grafico.update();
    }
    
    cambiarTab(tabId) {
        switch(tabId) {
            case 'alumnosTab':
                this.cargarAlumnos();
                break;
            case 'gruposTab':
                this.cargarGrupos();
                break;
            case 'reportesTab':
                this.cargarReporteMatriculas();
                break;
        }
    }
    
    // Métodos de acciones
    
    async verDetalleAlumno(alumnoId) {
        try {
            const response = await fetch(`${this.apiBase}index.php?endpoint=alumnos&limit=1&id=${alumnoId}`);
            const alumnos = await response.json();
            
            if (alumnos.length > 0) {
                const alumno = alumnos[0];
                const html = `
                    <h5>${alumno.nombre}</h5>
                    <hr>
                    <p><strong>Matrícula:</strong> ${alumno.matricula}</p>
                    <p><strong>Email:</strong> ${alumno.email || 'No especificado'}</p>
                    <p><strong>Programa:</strong> ${alumno.programa_nombre || 'No asignado'}</p>
                    <p><strong>Cuatrimestre:</strong> ${alumno.cuatrimestre_numero || 'No asignado'}</p>
                    <p><strong>Fecha registro:</strong> ${alumno.created_at || 'No disponible'}</p>
                `;
                
                this.mostrarModal('Detalles del Alumno', html);
            }
        } catch (error) {
            console.error('Error obteniendo detalles:', error);
        }
    }
    
    async verAlumnosGrupo(grupoId, grupoNombre) {
        try {
            const response = await fetch(`${this.apiBase}consultas.php?action=alumnos_grupo&grupo_id=${grupoId}`);
            const alumnos = await response.json();
            
            let html = `<h5>Alumnos del Grupo: ${grupoNombre}</h5>`;
            html += `<p class="text-muted">Total: ${alumnos.length} alumnos</p>`;
            html += '<hr><div class="table-responsive"><table class="table table-sm"><thead><tr><th>ID</th><th>Nombre</th><th>Matrícula</th><th>Email</th></tr></thead><tbody>';
            
            alumnos.forEach(alumno => {
                html += `
                    <tr>
                        <td>${alumno.id}</td>
                        <td>${alumno.nombre}</td>
                        <td>${alumno.matricula}</td>
                        <td>${alumno.email || '-'}</td>
                    </tr>
                `;
            });
            
            html += '</tbody></table></div>';
            
            this.mostrarModal(`Alumnos del Grupo ${grupoNombre}`, html);
        } catch (error) {
            console.error('Error obteniendo alumnos del grupo:', error);
        }
    }
    
    async exportarAlumnosCSV() {
        try {
            const response = await fetch(`${this.apiBase}consultas.php?action=alumnos&porPagina=1000`);
            const data = await response.json();
            
            const alumnos = data.alumnos;
            let csv = 'ID,Nombre,Matrícula,Email,Cuatrimestre,Programa\n';
            
            alumnos.forEach(alumno => {
                csv += `"${alumno.id}","${alumno.nombre}","${alumno.matricula}","${alumno.email || ''}","${alumno.cuatrimestre_numero || ''}","${alumno.programa_nombre || ''}"\n`;
            });
            
            this.descargarArchivo(csv, 'alumnos.csv', 'text/csv');
            this.mostrarMensaje('Archivo CSV exportado exitosamente', 'success');
            
        } catch (error) {
            console.error('Error exportando CSV:', error);
            this.mostrarMensaje('Error al exportar CSV', 'danger');
        }
    }
    
    async exportarReporteJSON() {
        try {
            const response = await fetch(`${this.apiBase}consultas.php?action=reporte_matriculas`);
            const reporte = await response.json();
            
            const jsonStr = JSON.stringify(reporte, null, 2);
            this.descargarArchivo(jsonStr, 'reporte_matriculas.json', 'application/json');
            this.mostrarMensaje('Reporte JSON exportado exitosamente', 'success');
            
        } catch (error) {
            console.error('Error exportando JSON:', error);
            this.mostrarMensaje('Error al exportar JSON', 'danger');
        }
    }
    
    generarReporteCompleto() {
        // Simulación de generación de reporte PDF
        this.mostrarMensaje('Generando reporte PDF... Esto puede tomar unos momentos.', 'info');
        
        setTimeout(() => {
            this.mostrarMensaje('Reporte PDF generado exitosamente (simulación)', 'success');
        }, 2000);
    }
    
    descargarArchivo(contenido, nombre, tipo) {
        const blob = new Blob([contenido], { type: tipo });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nombre;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    }
    
    mostrarModal(titulo, contenido) {
        document.getElementById('modalTitulo').textContent = titulo;
        document.getElementById('modalDetalle').innerHTML = contenido;
        
        const modal = new bootstrap.Modal(document.getElementById('detalleModal'));
        modal.show();
    }
    
    mostrarMensaje(mensaje, tipo = 'info') {
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${tipo} alert-dismissible fade show position-fixed top-0 end-0 m-3`;
        alertDiv.style.zIndex = '1050';
        alertDiv.innerHTML = `
            ${mensaje}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        document.body.appendChild(alertDiv);
        
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.remove();
            }
        }, 5000);
    }
    
    mostrarError(mensaje) {
        this.mostrarMensaje(mensaje, 'danger');
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    window.consultas = new ModuloConsultas();
    
    // Hacer funciones globales
    window.cargarAlumnos = (pagina) => consultas.cargarAlumnos(pagina);
    window.exportarAlumnosCSV = () => consultas.exportarAlumnosCSV();
    window.exportarGruposCSV = () => consultas.exportarGruposCSV();
    window.exportarReporteJSON = () => consultas.exportarReporteJSON();
    window.generarReporteCompleto = () => consultas.generarReporteCompleto();
});