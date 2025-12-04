    // Funciones para la conexión con Moodle
    class ConexionMoodle {
        constructor() {
            this.apiBase = 'http://localhost:4000/plataforma_virtual/api/';
            this.inicializar();
        }

        async inicializar() {
            await this.cargarSelectores();
            this.configurarEventos();
            console.log('ConexionMoodle inicializado correctamente');
        }

        async cargarSelectores() {
            try {
                // Cargar programas
                const programas = await this.fetchData('index.php?endpoint=programas');
                const selectPrograma = document.getElementById('filtroPrograma');
                
                if (!selectPrograma) {
                    console.error('No se encontró el elemento filtroPrograma');
                    return;
                }
                
                selectPrograma.innerHTML = '<option value="">Seleccionar programa...</option>';
                
                programas.forEach(programa => {
                    const option = document.createElement('option');
                    option.value = programa.id;
                    option.textContent = programa.nombre;
                    selectPrograma.appendChild(option);
                });

                // Cargar grupos para sincronización
                const grupos = await this.fetchData('index.php?endpoint=grupos');
                const selectGrupo = document.getElementById('grupoSincronizar');
                
                if (selectGrupo) {
                    selectGrupo.innerHTML = '<option value="">Seleccionar grupo...</option>';
                    
                    grupos.forEach(grupo => {
                        const option = document.createElement('option');
                        option.value = grupo.id;
                        option.textContent = `${grupo.nombre} - ${grupo.asignatura_nombre || 'Sin asignatura'}`;
                        selectGrupo.appendChild(option);
                    });
                }

                console.log('Selectores cargados correctamente');
            } catch (error) {
                console.error('Error al cargar selectores:', error);
                this.mostrarError('Error al cargar datos iniciales');
            }
        }

        configurarEventos() {
            const filtroPrograma = document.getElementById('filtroPrograma');
            const filtroCuatrimestre = document.getElementById('filtroCuatrimestre');
            
            if (filtroPrograma) {
                filtroPrograma.addEventListener('change', async () => {
                    await this.cargarCuatrimestres();
                    // Limpiar asignaturas cuando cambia el programa
                    const filtroAsignatura = document.getElementById('filtroAsignatura');
                    if (filtroAsignatura) {
                        filtroAsignatura.innerHTML = '<option value="">Seleccionar asignatura...</option>';
                    }
                });
            }
            
            if (filtroCuatrimestre) {
                filtroCuatrimestre.addEventListener('change', async () => {
                    await this.cargarAsignaturas();
                });
            }
        }

        async cargarCuatrimestres() {
            const programaId = document.getElementById('filtroPrograma').value;
            const selectCuatrimestre = document.getElementById('filtroCuatrimestre');
            
            if (!selectCuatrimestre) {
                console.error('No se encontró el elemento filtroCuatrimestre');
                return;
            }
            
            if (!programaId) {
                // Limpiar cuatrimestres y asignaturas
                selectCuatrimestre.innerHTML = '<option value="">Seleccionar cuatrimestre...</option>';
                const selectAsignatura = document.getElementById('filtroAsignatura');
                if (selectAsignatura) {
                    selectAsignatura.innerHTML = '<option value="">Seleccionar asignatura...</option>';
                }
                return;
            }

            try {
                // Cargar cuatrimestres del programa seleccionado
                const cuatrimestres = await this.fetchData(`index.php?endpoint=cuatrimestres&programa_id=${programaId}`);
                
                selectCuatrimestre.innerHTML = '<option value="">Seleccionar cuatrimestre...</option>';
                
                if (cuatrimestres.length === 0) {
                    const option = document.createElement('option');
                    option.value = "";
                    option.textContent = "No hay cuatrimestres para este programa";
                    option.disabled = true;
                    selectCuatrimestre.appendChild(option);
                    console.log('No hay cuatrimestres para este programa');
                } else {
                    cuatrimestres.forEach(cuatrimestre => {
                        const option = document.createElement('option');
                        option.value = cuatrimestre.id;
                        option.textContent = `Cuatrimestre ${cuatrimestre.numero}`;
                        selectCuatrimestre.appendChild(option);
                    });
                    console.log(`Cuatrimestres cargados: ${cuatrimestres.length} para programa ${programaId}`);
                }
            } catch (error) {
                console.error('Error al cargar cuatrimestres:', error);
                this.mostrarError('Error al cargar cuatrimestres');
            }
        }

    async cargarAsignaturas() {
        const cuatrimestreId = document.getElementById('filtroCuatrimestre').value;
        const selectAsignatura = document.getElementById('filtroAsignatura');
        
        if (!selectAsignatura) {
            console.error('No se encontró el elemento filtroAsignatura');
            return;
        }
        
        if (!cuatrimestreId) {
            selectAsignatura.innerHTML = '<option value="">Seleccionar asignatura...</option>';
            return;
        }

        try {
            console.log(`Cargando asignaturas para cuatrimestre ID: ${cuatrimestreId}`);
            
            // DEPURACIÓN: Ver qué endpoint se está llamando
            const endpoint = `index.php?endpoint=asignaturas&cuatrimestre_id=${cuatrimestreId}`;
            console.log(`Endpoint: ${endpoint}`);
            
            // Cargar asignaturas filtradas por cuatrimestre
            const asignaturas = await this.fetchData(endpoint);
            
            console.log(`Respuesta del servidor:`, asignaturas);
            
            selectAsignatura.innerHTML = '<option value="">Seleccionar asignatura...</option>';
            
            if (!asignaturas || asignaturas.length === 0) {
                const option = document.createElement('option');
                option.value = "";
                option.textContent = "No hay asignaturas en este cuatrimestre";
                option.disabled = true;
                selectAsignatura.appendChild(option);
                console.warn('No hay asignaturas para este cuatrimestre');
            } else {
                // DEPURACIÓN: Mostrar las asignaturas recibidas
                console.log(`Asignaturas recibidas:`, asignaturas);
                
                asignaturas.forEach(asignatura => {
                    const option = document.createElement('option');
                    option.value = asignatura.id;
                    // Mostrar información útil para depuración
                    option.textContent = `${asignatura.nombre} (ID: ${asignatura.id})`;
                    option.setAttribute('data-cuatrimestre', asignatura.cuatrimestre_id || asignatura.cuatrimestre || '?');
                    selectAsignatura.appendChild(option);
                });
                console.log(`Total asignaturas cargadas: ${asignaturas.length}`);
            }
        } catch (error) {
            console.error('Error al cargar asignaturas:', error);
            this.mostrarError('Error al cargar asignaturas');
            
            // Cargar todas las asignaturas como fallback
            await this.cargarTodasAsignaturas();
        }
    }

    // Método de fallback si el filtro no funciona
    async cargarTodasAsignaturas() {
        try {
            const asignaturas = await this.fetchData('index.php?endpoint=asignaturas');
            const selectAsignatura = document.getElementById('filtroAsignatura');
            
            if (selectAsignatura && asignaturas && asignaturas.length > 0) {
                selectAsignatura.innerHTML = '<option value="">Seleccionar asignatura...</option>';
                asignaturas.forEach(asignatura => {
                    const option = document.createElement('option');
                    option.value = asignatura.id;
                    option.textContent = asignatura.nombre;
                    selectAsignatura.appendChild(option);
                });
            }
        } catch (error) {
            console.error('Error cargando todas las asignaturas:', error);
        }
    }

        // En el método cargarInformacion() de conexion.js
    async cargarInformacion() {
        const asignaturaId = document.getElementById('filtroAsignatura').value;
        if (!asignaturaId) {
            this.mostrarError('Por favor selecciona una asignatura');
            return;
        }

        try {
            // Mostrar sección de resultados
            const resultadosBusqueda = document.getElementById('resultadosBusqueda');
            if (resultadosBusqueda) {
                resultadosBusqueda.style.display = 'block';
            }
            
            console.log(`Cargando información para asignatura ID: ${asignaturaId}`);
            
            // Cargar información detallada de la asignatura
            const asignaturaInfo = await this.fetchData(`index.php?endpoint=asignatura_by_id&id=${asignaturaId}`);
            
            console.log('Respuesta recibida:', asignaturaInfo);
            
            if (!asignaturaInfo || asignaturaInfo.error) {
                this.mostrarError(asignaturaInfo?.error || 'No se pudo cargar la información');
                return;
            }

            // Formatear la información del curso
            const infoCurso = document.getElementById('infoCurso');
            if (infoCurso) {
                let docentesHTML = 'No asignado';
                if (asignaturaInfo.docentes && asignaturaInfo.docentes.length > 0) {
                    if (asignaturaInfo.docentes.length === 1) {
                        const docente = asignaturaInfo.docentes[0];
                        docentesHTML = `<strong>${docente.nombre}</strong>`;
                    } else {
                        docentesHTML = '<ul class="mb-0">';
                        asignaturaInfo.docentes.forEach(docente => {
                            docentesHTML += `<li><strong>${docente.nombre}</strong></li>`;
                        });
                        docentesHTML += '</ul>';
                    }
                }
                
                infoCurso.innerHTML = `
                    <div class="row">
                        <div class="col-md-6">
                            <h6>Información del Curso:</h6>
                            <p><strong>Asignatura:</strong> ${asignaturaInfo.nombre || 'No disponible'}</p>
                            <p><strong>Cuatrimestre:</strong> ${asignaturaInfo.cuatrimestre_numero || 'No asignado'}</p>
                            <p><strong>Programa:</strong> ${asignaturaInfo.programa_nombre || 'No asignado'}</p>
                        </div>
                        <div class="col-md-6">
                            <h6>Docente(s) Asignado(s):</h6>
                            <div class="alert alert-info">
                                ${docentesHTML}
                            </div>
                            <h6 class="mt-3">Detalles:</h6>
                            <p><strong>ID Asignatura:</strong> ${asignaturaInfo.id}</p>
                            <p><strong>Total docentes:</strong> ${asignaturaInfo.docentes ? asignaturaInfo.docentes.length : 0}</p>
                        </div>
                    </div>
                `;
            }

            console.log('Información del curso cargada exitosamente');
        } catch (error) {
            console.error('Error al cargar información:', error);
            this.mostrarError('Error al cargar la información del curso');
        }
    }

        async verificarCursoMoodle() {
            const asignaturaSelect = document.getElementById('filtroAsignatura');
            if (!asignaturaSelect || !asignaturaSelect.value) {
                this.mostrarError('Selecciona una asignatura primero');
                return;
            }

            try {
                const asignaturaNombre = asignaturaSelect.selectedOptions[0].text;
                
                const response = await fetch(`${this.apiBase}conexion.php?action=verificar_curso`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        curso_nombre: asignaturaNombre 
                    })
                });
                
                const resultado = await response.json();
                this.mostrarResultado('Verificación de Curso en Moodle', resultado);
            } catch (error) {
                console.error('Error:', error);
                this.mostrarError('Error al conectar con Moodle');
            }
        }

        async crearCursoMoodle() {
            const asignaturaSelect = document.getElementById('filtroAsignatura');
            if (!asignaturaSelect || !asignaturaSelect.value) {
                this.mostrarError('Selecciona una asignatura primero');
                return;
            }

            const asignaturaNombre = asignaturaSelect.selectedOptions[0].text;
            const asignaturaId = asignaturaSelect.value;
            
            // Obtener más información de la asignatura
            let asignaturaInfo = {};
            try {
                asignaturaInfo = await this.fetchData(`index.php?endpoint=asignatura_by_id&id=${asignaturaId}`);
            } catch (e) {
                console.log('No se pudo obtener información adicional de la asignatura');
            }

            const cursoData = {
                nombre: asignaturaNombre,
                codigo: `ASIG-${asignaturaId}-${Date.now()}`, // Ya no usamos asignaturaInfo.clave
                descripcion: `Curso de ${asignaturaNombre}`,
                cuatrimestre: asignaturaInfo.cuatrimestre_numero || 'No definido',
                // Ya no hay créditos en tu tabla asignatura
            };

            try {
                const response = await fetch(`${this.apiBase}conexion.php?action=crear_curso`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(cursoData)
                });
                
                const resultado = await response.json();
                this.mostrarResultado('Creación de Curso en Moodle', resultado);
            } catch (error) {
                console.error('Error:', error);
                this.mostrarError('Error al crear curso en Moodle');
            }
        }

        async sincronizarMasivo() {
            const grupoSelect = document.getElementById('grupoSincronizar');
            if (!grupoSelect || !grupoSelect.value) {
                this.mostrarError('Selecciona un grupo para sincronizar');
                return;
            }

            const grupoId = grupoSelect.value;
            const concurrentes = document.getElementById('concurrentes')?.value || 5;
            
            // Mostrar barra de progreso
            const progressBar = document.getElementById('barraProgreso');
            const progressContainer = progressBar?.parentElement?.parentElement;
            if (progressContainer) {
                progressContainer.style.display = 'block';
            }
            if (progressBar) {
                progressBar.style.width = '0%';
                progressBar.textContent = '0%';
            }
            
            try {
                // Mostrar mensaje de inicio
                const resultadoDiv = document.getElementById('resultadoSincronizacion');
                if (resultadoDiv) {
                    resultadoDiv.innerHTML = '<div class="alert alert-info">Iniciando sincronización...</div>';
                }
                
                // Obtener alumnos del grupo
                const alumnos = await this.fetchData(`consultas.php?action=alumnos_grupo&grupo_id=${grupoId}`);
                
                // Actualizar progreso
                if (progressBar) {
                    progressBar.style.width = '30%';
                    progressBar.textContent = '30%';
                }
                
                const response = await fetch(`${this.apiBase}conexion.php?action=sincronizar_alumnos`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        alumnos: alumnos,
                        concurrentes: parseInt(concurrentes)
                    })
                });
                
                // Actualizar progreso
                if (progressBar) {
                    progressBar.style.width = '70%';
                    progressBar.textContent = '70%';
                }
                
                const resultados = await response.json();
                
                // Actualizar progreso final
                if (progressBar) {
                    progressBar.style.width = '100%';
                    progressBar.textContent = '100%';
                }
                
                // Mostrar resultados
                this.mostrarResultadoSincronizacion(resultados);
                
            } catch (error) {
                console.error('Error:', error);
                this.mostrarError('Error en sincronización masiva');
                if (progressBar) {
                    progressBar.style.width = '0%';
                    progressBar.textContent = '0%';
                }
            }
        }

        mostrarResultado(titulo, datos) {
            // Crear modal si no existe
            let modal = document.getElementById('resultadoModal');
            if (!modal) {
                const modalHTML = `
                    <div class="modal fade" id="resultadoModal" tabindex="-1">
                        <div class="modal-dialog modal-lg">
                            <div class="modal-content">
                                <div class="modal-header">
                                    <h5 class="modal-title">${titulo}</h5>
                                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                                </div>
                                <div class="modal-body" id="modalBody">
                                    <div class="alert alert-info">
                                        <pre style="white-space: pre-wrap; word-wrap: break-word; margin: 0;">${JSON.stringify(datos, null, 2)}</pre>
                                    </div>
                                </div>
                                <div class="modal-footer">
                                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cerrar</button>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
                document.body.insertAdjacentHTML('beforeend', modalHTML);
                modal = document.getElementById('resultadoModal');
            } else {
                const modalBody = document.getElementById('modalBody');
                if (modalBody) {
                    modalBody.innerHTML = `
                        <div class="alert alert-info">
                            <pre style="white-space: pre-wrap; word-wrap: break-word; margin: 0;">${JSON.stringify(datos, null, 2)}</pre>
                        </div>
                    `;
                }
            }
            
            // Mostrar modal usando Bootstrap
            if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
                const bsModal = new bootstrap.Modal(modal);
                bsModal.show();
            } else {
                modal.style.display = 'block';
                modal.classList.add('show');
            }
        }

        mostrarError(mensaje) {
            alert(mensaje);
            console.error(mensaje);
        }

        mostrarResultadoSincronizacion(resultados) {
            const container = document.getElementById('resultadoSincronizacion');
            if (!container) return;
            
            let html = '<h6>Resultados de Sincronización:</h6>';
            
            if (!Array.isArray(resultados) || resultados.length === 0) {
                html += '<div class="alert alert-warning">No hay resultados para mostrar</div>';
                container.innerHTML = html;
                return;
            }
            
            html += '<div class="table-responsive"><table class="table table-sm table-hover">';
            html += '<thead><tr><th>#</th><th>Alumno</th><th>Matrícula</th><th>Estado</th><th>Detalles</th></tr></thead><tbody>';
            
            let exitosos = 0;
            let fallidos = 0;
            
            resultados.forEach((resultado, index) => {
                const status = resultado.status || 'desconocido';
                const statusClass = status === 'sincronizado' || status === 'success' ? 'success' : 'warning';
                
                if (status === 'sincronizado' || status === 'success') exitosos++;
                else fallidos++;
                
                html += `
                    <tr>
                        <td>${index + 1}</td>
                        <td>${resultado.alumno || resultado.nombre || 'Desconocido'}</td>
                        <td>${resultado.matricula || 'N/A'}</td>
                        <td><span class="badge bg-${statusClass}">${status}</span></td>
                        <td>${resultado.curso_id ? `Curso ID: ${resultado.curso_id}` : resultado.message || ''}</td>
                    </tr>
                `;
            });
            
            html += '</tbody></table></div>';
            
            // Resumen
            html += `<div class="alert alert-${exitosos > 0 ? 'success' : 'warning'}">
                <strong>Resumen:</strong> ${exitosos} sincronizados exitosamente, ${fallidos} con advertencias
            </div>`;
            
            container.innerHTML = html;
        }

        async fetchData(endpoint) {
            try {
                const url = `${this.apiBase}${endpoint}`;
                console.log(`Solicitando: ${url}`);
                
                const response = await fetch(url);
                
                if (!response.ok) {
                    throw new Error(`Error ${response.status}: ${response.statusText}`);
                }
                
                const data = await response.json();
                
                // Si la respuesta es un objeto de error
                if (data && data.error) {
                    console.error('Error en respuesta:', data.error);
                    throw new Error(data.error);
                }
                
                return data;
                
            } catch (error) {
                console.error(`Error fetching data from ${endpoint}:`, error);
                // Retornar array vacío o objeto de error según el caso
                if (endpoint.includes('?')) {
                    return { error: error.message };
                }
                return [];
            }
        }
    }

    // Inicializar cuando el DOM esté listo
    document.addEventListener('DOMContentLoaded', function() {
        try {
            window.conexionMoodle = new ConexionMoodle();
            
            // Asignar funciones globales para los botones HTML
            window.cargarInformacion = () => {
                if (window.conexionMoodle && typeof window.conexionMoodle.cargarInformacion === 'function') {
                    window.conexionMoodle.cargarInformacion();
                } else {
                    console.error('conexionMoodle no está disponible');
                }
            };
            
            window.verificarCursoMoodle = () => {
                if (window.conexionMoodle && typeof window.conexionMoodle.verificarCursoMoodle === 'function') {
                    window.conexionMoodle.verificarCursoMoodle();
                } else {
                    console.error('conexionMoodle no está disponible');
                }
            };
            
            window.crearCursoMoodle = () => {
                if (window.conexionMoodle && typeof window.conexionMoodle.crearCursoMoodle === 'function') {
                    window.conexionMoodle.crearCursoMoodle();
                } else {
                    console.error('conexionMoodle no está disponible');
                }
            };
            
            window.sincronizarMasivo = () => {
                if (window.conexionMoodle && typeof window.conexionMoodle.sincronizarMasivo === 'function') {
                    window.conexionMoodle.sincronizarMasivo();
                } else {
                    console.error('conexionMoodle no está disponible');
                }
            };
            
            console.log('Módulo de conexión inicializado correctamente');
            
        } catch (error) {
            console.error('Error al inicializar ConexionMoodle:', error);
            alert('Error al inicializar el módulo de conexión. Ver consola para detalles.');
        }
    });

    // Función para buscar cursos de usuario (si existe en el HTML)
    // Función para buscar cursos de usuario - VERSIÓN SIMPLIFICADA Y ROBUSTA
    async function buscarCursosUsuario() {
        const usernameInput = document.getElementById('usuarioBuscar');
        if (!usernameInput) {
            console.error('No se encontró el campo usuarioBuscar');
            return;
        }
        
        const username = usernameInput.value.trim();
        if (!username) {
            alert('Por favor ingresa un nombre, matrícula o ID de usuario');
            return;
        }

        const container = document.getElementById('listaCursos');
        if (!container) {
            console.error('No se encontró el contenedor listaCursos');
            return;
        }
        
        // Mostrar carga
        container.innerHTML = `
            <div class="alert alert-info">
                <i class="fas fa-spinner fa-spin"></i>
                Buscando "${username}" en el sistema...
            </div>
        `;
        
        try {
            const apiBase = window.conexionMoodle?.apiBase || 'http://localhost:4000/plataforma_virtual/api/';
            const response = await fetch(`${apiBase}conexion.php?action=verificar_usuario`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username })
            });
            
            // Obtener la respuesta como texto primero
            const responseText = await response.text();
            
            // Intentar parsear como JSON
            let resultado;
            try {
                resultado = JSON.parse(responseText);
            } catch (jsonError) {
                console.error('Error parseando JSON:', jsonError);
                console.error('Respuesta del servidor:', responseText.substring(0, 200));
                
                // Si hay error HTML, mostrar mensaje amigable
                if (responseText.includes('<br />') || responseText.includes('<b>')) {
                    throw new Error('El servidor encontró un error interno. Por favor, intenta más tarde.');
                } else {
                    throw new Error('Respuesta inesperada del servidor');
                }
            }
            
            // Verificar si hubo error en la respuesta
            if (!response.ok || resultado.error) {
                throw new Error(resultado.error || `Error ${response.status}: ${response.statusText}`);
            }
            
            // Mostrar resultados
            if (resultado.existe) {
                const usuario = resultado.usuario;
                const tipo = resultado.tipo || 'usuario';
                
                let infoHTML = '';
                if (tipo === 'alumno') {
                    infoHTML = `
                        <strong>Alumno encontrado:</strong><br>
                        <strong>Nombre:</strong> ${usuario.nombre || 'N/A'}<br>
                        <strong>Matrícula:</strong> ${usuario.matricula || 'N/A'}<br>
                        <strong>Cuatrimestre:</strong> ${usuario.cuatrimestre || 'N/A'}<br>
                        <strong>Programa:</strong> ${usuario.programa_nombre || 'N/A'}
                    `;
                } else if (tipo === 'docente') {
                    infoHTML = `
                        <strong>Docente encontrado:</strong><br>
                        <strong>Nombre:</strong> ${usuario.nombre || 'N/A'}<br>
                        <strong>ID:</strong> ${usuario.id || 'N/A'}
                    `;
                }
                
                container.innerHTML = `
                    <div class="alert alert-success">
                        <i class="fas fa-check-circle"></i>
                        ${infoHTML}
                        <br><small><em>${resultado.origen || 'Sistema local'}</em></small>
                    </div>
                    <div class="alert alert-info">
                        <i class="fas fa-info-circle"></i>
                        <strong>Información adicional:</strong>
                        <p>Para ver los cursos específicos de este usuario, selecciona una asignatura en los filtros superiores y usa la opción de sincronización masiva.</p>
                        <p>La integración completa con Moodle requiere configuración adicional del servidor.</p>
                    </div>
                `;
            } else {
                container.innerHTML = `
                    <div class="alert alert-warning">
                        <i class="fas fa-exclamation-triangle"></i>
                        <strong>Usuario no encontrado:</strong> "${username}"
                        <br><small>${resultado.mensaje || 'El usuario no existe en el sistema'}</small>
                        ${resultado.sugerencia ? `<br><small><em>${resultado.sugerencia}</em></small>` : ''}
                    </div>
                    <div class="alert alert-secondary">
                        <strong>Prueba con:</strong>
                        <ul>
                            <li>Matrículas de alumnos (ej: A123456)</li>
                            <li>Nombres completos o parciales</li>
                            <li>Verifica en el módulo de "Altas" si el usuario está registrado</li>
                        </ul>
                    </div>
                `;
            }
            
        } catch (error) {
            console.error('Error al buscar usuario:', error);
            
            let errorMessage = error.message;
            
            // Mensajes más amigables para errores comunes
            if (errorMessage.includes('Failed to fetch') || errorMessage.includes('NetworkError')) {
                errorMessage = 'No se pudo conectar con el servidor. Verifica que el servidor esté funcionando.';
            } else if (errorMessage.includes('JSON') || errorMessage.includes('parse')) {
                errorMessage = 'Error en la comunicación con el servidor. Por favor, intenta más tarde.';
            }
            
            container.innerHTML = `
                <div class="alert alert-danger">
                    <i class="fas fa-times-circle"></i>
                    <strong>Error:</strong> ${errorMessage}
                    <br><small>Intenta de nuevo o contacta al administrador del sistema.</small>
                </div>
            `;
        }
    }

    // Asegurarse de que la función esté disponible globalmente
    window.buscarCursosUsuario = buscarCursosUsuario;

    // También agregar un manejador de evento al botón si existe
    document.addEventListener('DOMContentLoaded', function() {
        const buscarBtn = document.querySelector('button[onclick*="buscarCursosUsuario"]');
        if (buscarBtn) {
            // Reemplazar el onclick con un event listener más limpio
            buscarBtn.onclick = null;
            buscarBtn.addEventListener('click', buscarCursosUsuario);
        }
    });

    // Asignar la función al global si existe el botón en el HTML
    if (document.querySelector('button[onclick*="buscarCursosUsuario"]')) {
        window.buscarCursosUsuario = buscarCursosUsuario;
    }