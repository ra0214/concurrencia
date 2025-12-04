// consulta.js - Módulo de consulta jerárquica (VERSIÓN CORREGIDA)

class ConsultaModulo {
    constructor() {
        this.apiBase = 'http://localhost:4000/plataforma_virtual/api/';
        this.programaSeleccionado = null;
        this.cuatrimestreSeleccionado = null;
        this.grupoSeleccionado = null;
    }

    // Cargar programas
    async cargarProgramas() {
        try {
            const programas = await this.fetchData('index.php?endpoint=programas');
            this.mostrarProgramas(programas);
        } catch (error) {
            console.error('Error al cargar programas:', error);
            document.getElementById('lista-programas').innerHTML = `
                <div class="col-md-12">
                    <div class="alert alert-danger">
                        <i class="fas fa-exclamation-triangle"></i> Error al cargar los programas. 
                        Por favor, intenta de nuevo.
                    </div>
                </div>
            `;
        }
    }

    mostrarProgramas(programas) {
        const listaProgramas = document.getElementById('lista-programas');
        
        if (!programas || programas.length === 0) {
            listaProgramas.innerHTML = `
                <div class="col-md-12">
                    <div class="alert alert-warning">
                        <i class="fas fa-exclamation-circle"></i> No hay programas registrados.
                        <a href="alta.html" class="alert-link">Crear un nuevo programa</a>
                    </div>
                </div>
            `;
            return;
        }

        let html = '';
        programas.forEach(programa => {
            html += `
                <div class="col-md-4 mb-3">
                    <div class="card card-hover h-100" onclick="consultaModulo.seleccionarPrograma(${programa.id}, '${programa.nombre}')">
                        <div class="card-body text-center">
                            <i class="fas fa-graduation-cap fa-3x text-primary mb-3"></i>
                            <h5 class="card-title">${programa.nombre}</h5>
                            <p class="card-text">
                                <small class="text-muted">${programa.cuatrimestres} cuatrimestres</small>
                            </p>
                            <button class="btn btn-outline-primary btn-sm">
                                Seleccionar <i class="fas fa-arrow-right"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        });

        listaProgramas.innerHTML = html;
    }

    // Seleccionar programa y cargar cuatrimestres
    async seleccionarPrograma(id, nombre) {
        this.programaSeleccionado = { id, nombre };
        
        // Actualizar UI
        document.getElementById('programa-seleccionado').textContent = `Programa: ${nombre}`;
        
        try {
            // Cargar cuatrimestres del programa
            const cuatrimestres = await this.fetchData(`index.php?endpoint=cuatrimestres&programa_id=${id}`);
            
            // Cambiar al paso 2
            this.cambiarPaso(2);
            this.mostrarCuatrimestres(cuatrimestres);
            
        } catch (error) {
            console.error('Error al cargar cuatrimestres:', error);
            alert('Error al cargar los cuatrimestres del programa');
        }
    }

    mostrarCuatrimestres(cuatrimestres) {
        const listaCuatrimestres = document.getElementById('lista-cuatrimestres');
        
        if (!cuatrimestres || cuatrimestres.length === 0) {
            listaCuatrimestres.innerHTML = `
                <div class="col-md-12">
                    <div class="alert alert-warning">
                        <i class="fas fa-exclamation-circle"></i> Este programa no tiene cuatrimestres registrados.
                    </div>
                </div>
            `;
            return;
        }

        let html = '';
        cuatrimestres.forEach(cuatrimestre => {
            html += `
                <div class="col-md-3 mb-3">
                    <div class="card card-hover h-100" onclick="consultaModulo.seleccionarCuatrimestre(${cuatrimestre.id}, ${cuatrimestre.numero})">
                        <div class="card-body text-center">
                            <i class="fas fa-layer-group fa-3x text-info mb-3"></i>
                            <h5 class="card-title">Cuatrimestre ${cuatrimestre.numero}</h5>
                            <button class="btn btn-outline-info btn-sm">
                                Ver grupos <i class="fas fa-arrow-right"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        });

        listaCuatrimestres.innerHTML = html;
    }

    // Seleccionar cuatrimestre y cargar grupos
    async seleccionarCuatrimestre(id, numero) {
        this.cuatrimestreSeleccionado = { id, numero };
        
        // Actualizar UI
        document.getElementById('cuatrimestre-seleccionado').textContent = 
            `Programa: ${this.programaSeleccionado.nombre} | Cuatrimestre: ${numero}`;
        
        try {
            // Usar el nuevo endpoint para obtener grupos por programa y cuatrimestre
            const grupos = await this.fetchData(
                `index.php?endpoint=grupos_por_cuatrimestre&programa_id=${this.programaSeleccionado.id}&cuatrimestre_id=${id}`
            );
            
            // Verificar si hay error en la respuesta
            if (grupos && grupos.error) {
                throw new Error(grupos.error);
            }
            
            // Cambiar al paso 3
            this.cambiarPaso(3);
            this.mostrarGrupos(grupos || []);
            
        } catch (error) {
            console.error('Error al cargar grupos:', error);
            
            // Mostrar mensaje más específico
            const listaGrupos = document.getElementById('lista-grupos');
            listaGrupos.innerHTML = `
                <div class="col-md-12">
                    <div class="alert alert-danger">
                        <i class="fas fa-exclamation-triangle"></i> Error al cargar grupos: ${error.message}
                    </div>
                    <div class="alert alert-info">
                        <i class="fas fa-info-circle"></i> 
                        <strong>Posibles causas:</strong><br>
                        1. No hay grupos creados para este cuatrimestre<br>
                        2. Las asignaturas no están relacionadas correctamente con el cuatrimestre<br>
                        3. Los grupos no tienen asignatura asignada<br>
                        <a href="alta.html" class="alert-link">Crear grupos para este cuatrimestre</a>
                    </div>
                </div>
            `;
            
            // Cambiar al paso 3 de todos modos
            this.cambiarPaso(3);
        }
    }

    mostrarGrupos(grupos) {
        const listaGrupos = document.getElementById('lista-grupos');
        
        if (!grupos || grupos.length === 0) {
            listaGrupos.innerHTML = `
                <div class="col-md-12">
                    <div class="alert alert-warning">
                        <i class="fas fa-exclamation-circle"></i> No hay grupos registrados para este cuatrimestre.
                        <br><br>
                        <strong>Programa:</strong> ${this.programaSeleccionado.nombre}<br>
                        <strong>Cuatrimestre:</strong> ${this.cuatrimestreSeleccionado.numero}
                        <br><br>
                        <a href="alta.html" class="btn btn-primary btn-sm">
                            <i class="fas fa-plus"></i> Crear un nuevo grupo
                        </a>
                    </div>
                </div>
            `;
            return;
        }

        let html = '';
        grupos.forEach(grupo => {
            html += `
                <div class="col-md-6 mb-3">
                    <div class="card card-hover h-100" onclick="consultaModulo.seleccionarGrupo(${grupo.id})">
                        <div class="card-body">
                            <h5 class="card-title">${grupo.nombre}</h5>
                            <p class="card-text">
                                <strong>Asignatura:</strong> ${grupo.asignatura_nombre || 'No asignada'}<br>
                                <strong>Docente:</strong> ${grupo.docente_nombre || 'No asignado'}<br>
                                <strong>Programa:</strong> ${grupo.programa_nombre || 'No asignado'}<br>
                                <strong>Cuatrimestre:</strong> ${grupo.cuatrimestre_numero || 'No disponible'}
                            </p>
                            <button class="btn btn-outline-secondary btn-sm">
                                Ver participantes <i class="fas fa-arrow-right"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        });

        listaGrupos.innerHTML = html;
    }

    // Seleccionar grupo y cargar participantes
    async seleccionarGrupo(id) {
        this.grupoSeleccionado = { id };
        
        try {
            // Obtener información detallada del grupo
            const grupo = await this.fetchData(`index.php?endpoint=grupo_by_id&id=${id}`);
            
            if (grupo && grupo.error) {
                throw new Error(grupo.error);
            }
            
            this.grupoSeleccionado = { ...this.grupoSeleccionado, ...grupo };
            
            // Actualizar UI
            document.getElementById('grupo-seleccionado').textContent = `Grupo: ${grupo.nombre}`;
            document.getElementById('nombre-grupo').textContent = `Grupo: ${grupo.nombre}`;
            document.getElementById('asignatura-grupo').textContent = grupo.asignatura_nombre || 'No disponible';
            document.getElementById('programa-grupo').textContent = grupo.programa_nombre || 'No disponible';
            
            // Obtener cuatrimestre del grupo
            if (grupo.asignatura_id) {
                const asignatura = await this.fetchData(`index.php?endpoint=asignatura_by_id&id=${grupo.asignatura_id}`);
                if (asignatura && !asignatura.error) {
                    document.getElementById('cuatrimestre-grupo').textContent = asignatura.cuatrimestre_numero || 'No disponible';
                }
            }
            
            // Cambiar al paso 4
            this.cambiarPaso(4);
            
            // Cargar docente
            if (grupo.docente_id) {
                this.cargarDocente(grupo.docente_id);
            } else {
                this.mostrarDocenteNoDisponible();
            }
            
            // Cargar alumnos desde la tabla alumno_grupo
            this.cargarAlumnos(grupo.id);
            
        } catch (error) {
            console.error('Error al cargar información del grupo:', error);
            alert('Error al cargar la información del grupo: ' + error.message);
        }
    }

    // Cargar información del docente
    async cargarDocente(docenteId) {
        try {
            const docente = await this.fetchData(`index.php?endpoint=docente_by_id&id=${docenteId}`);
            
            if (docente && docente.error) {
                throw new Error(docente.error);
            }
            
            const docenteHTML = `
                <div class="row">
                    <div class="col-md-3 text-center">
                        <i class="fas fa-chalkboard-teacher fa-4x text-success mb-3"></i>
                    </div>
                    <div class="col-md-9">
                        <h4>${docente.nombre || 'Nombre no disponible'}</h4>
                        <p><strong>Número de empleado:</strong> ${docente.numero_empleado || 'No disponible'}</p>
                        <p><strong>Email:</strong> ${docente.email || 'No disponible'}</p>
                        <p><strong>Especialidad:</strong> ${docente.especialidad || 'No especificada'}</p>
                        <p><strong>Programa:</strong> ${docente.programa_nombre || 'No asignado'}</p>
                    </div>
                </div>
            `;
            
            document.getElementById('docente-info').innerHTML = docenteHTML;
            
        } catch (error) {
            console.error('Error al cargar docente:', error);
            this.mostrarDocenteNoDisponible();
        }
    }

    mostrarDocenteNoDisponible() {
        document.getElementById('docente-info').innerHTML = `
            <div class="card-body text-center">
                <i class="fas fa-exclamation-triangle fa-3x text-warning mb-3"></i>
                <h5>Docente no disponible</h5>
                <p class="text-muted">No se pudo cargar la información del docente</p>
            </div>
        `;
    }

    // Modifica la función cargarAlumnos en consulta.js
async cargarAlumnos(grupoId) {
    try {
        console.log('Cargando alumnos para el grupo:', grupoId);
        
        // Verificar si el grupo está vacío
        const grupoVacio = await this.fetchData(
            `index.php?endpoint=grupo_vacio&grupo_id=${grupoId}`
        );
        
        const estaVacio = grupoVacio && grupoVacio.esta_vacio;
        
        if (estaVacio) {
            // Grupo vacío - cargar alumnos disponibles del mismo programa
            console.log('Grupo vacío, cargando alumnos disponibles...');
            
            // Obtener información del programa del grupo
            const grupoInfo = await this.fetchData(`index.php?endpoint=grupo_by_id&id=${grupoId}`);
            
            if (grupoInfo && !grupoInfo.error) {
                // Cargar alumnos del mismo programa
                const alumnosDisponibles = await this.fetchData(
                    `index.php?endpoint=alumnos_disponibles&grupo_id=${grupoId}&programa_id=${grupoInfo.programa_id}`
                );
                
                if (alumnosDisponibles && alumnosDisponibles.length > 0) {
                    // Mostrar alumnos disponibles para inscribir
                    this.mostrarAlumnosDisponibles(alumnosDisponibles, grupoId);
                } else {
                    this.mostrarAlumnos([], true, 'No hay alumnos disponibles en el mismo programa');
                }
            } else {
                this.mostrarAlumnos([], true, 'No se pudo obtener información del grupo');
            }
        } else {
            // Grupo tiene alumnos - cargar normalmente
            const alumnosInscritos = await this.fetchData(
                `index.php?endpoint=alumnos_por_grupo&grupo_id=${grupoId}`
            );
            
            console.log('Alumnos inscritos recibidos:', alumnosInscritos);
            
            if (alumnosInscritos && alumnosInscritos.length > 0) {
                this.mostrarAlumnos(alumnosInscritos, false);
            } else {
                this.mostrarAlumnos([], true, 'Error al cargar alumnos inscritos');
            }
        }
        
    } catch (error) {
        console.error('Error al cargar alumnos:', error);
        this.mostrarAlumnos([], true, error.message);
    }
}

// Nueva función para mostrar alumnos disponibles
mostrarAlumnosDisponibles(alumnos, grupoId) {
    const listaAlumnos = document.getElementById('lista-alumnos');
    const totalAlumnos = document.getElementById('total-alumnos');
    
    totalAlumnos.textContent = `${alumnos.length} alumno(s) disponibles para inscribir`;
    
    let html = `
        <div class="alert alert-info mb-3">
            <i class="fas fa-info-circle"></i> 
            <strong>Este grupo no tiene alumnos inscritos.</strong><br>
            A continuación se muestran alumnos del mismo programa que pueden ser inscritos.
        </div>
        <div class="row">
    `;
    
    alumnos.forEach(alumno => {
        html += `
            <div class="col-md-4 mb-3">
                <div class="card student-card h-100">
                    <div class="card-body">
                        <h6 class="card-title">${alumno.nombre || 'Nombre no disponible'}</h6>
                        <p class="card-text">
                            <small><strong>Matrícula:</strong> ${alumno.matricula || 'No disponible'}</small><br>
                            <small><strong>Cuatrimestre:</strong> ${alumno.cuatrimestre_numero || 'No disponible'}</small><br>
                            <small><strong>Programa:</strong> ${alumno.programa_nombre || 'No disponible'}</small>
                        </p>
                        <button class="btn btn-sm btn-success" onclick="consultaModulo.inscribirAlumno(${alumno.id}, ${grupoId}, this)">
                            <i class="fas fa-user-plus"></i> Inscribir
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
    
    html += `
        </div>
        <div class="mt-3">
            <button class="btn btn-primary" onclick="consultaModulo.recargarAlumnos(${grupoId})">
                <i class="fas fa-sync-alt"></i> Recargar lista de alumnos
            </button>
        </div>
    `;
    
    listaAlumnos.innerHTML = html;
}

// Función para inscribir alumno
async inscribirAlumno(alumnoId, grupoId, buttonElement) {
    if (!confirm('¿Desea inscribir a este alumno en el grupo?')) {
        return;
    }
    
    try {
        // Deshabilitar el botón mientras se procesa
        if (buttonElement) {
            buttonElement.disabled = true;
            buttonElement.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Inscribiendo...';
        }
        
        const response = await fetch(`${this.apiBase}index.php?endpoint=inscribir_alumno`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: `alumno_id=${alumnoId}&grupo_id=${grupoId}`
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('Alumno inscrito correctamente');
            // Recargar la lista de alumnos
            this.cargarAlumnos(grupoId);
        } else {
            alert('Error: ' + result.message);
            if (buttonElement) {
                buttonElement.disabled = false;
                buttonElement.innerHTML = '<i class="fas fa-user-plus"></i> Inscribir';
            }
        }
        
    } catch (error) {
        console.error('Error al inscribir alumno:', error);
        alert('Error al inscribir alumno: ' + error.message);
        
        if (buttonElement) {
            buttonElement.disabled = false;
            buttonElement.innerHTML = '<i class="fas fa-user-plus"></i> Inscribir';
        }
    }
}

// Función para recargar alumnos
recargarAlumnos(grupoId) {
    this.cargarAlumnos(grupoId);
}

    mostrarAlumnos(alumnos, noEncontrados = false, errorMsg = '') {
        const listaAlumnos = document.getElementById('lista-alumnos');
        const totalAlumnos = document.getElementById('total-alumnos');
        
        if (errorMsg) {
            listaAlumnos.innerHTML = `
                <div class="alert alert-danger">
                    <i class="fas fa-exclamation-triangle"></i> Error al cargar alumnos: ${errorMsg}
                </div>
            `;
            totalAlumnos.textContent = 'Error';
            return;
        }
        
        if (!alumnos || alumnos.length === 0) {
            if (noEncontrados) {
                listaAlumnos.innerHTML = `
                    <div class="alert alert-warning">
                        <i class="fas fa-user-slash"></i> No hay alumnos inscritos en este grupo.
                        <br><br>
                        <strong>¿Por qué no veo alumnos?</strong><br>
                        1. Los alumnos no están inscritos en este grupo específico<br>
                        2. La tabla alumno_grupo no tiene registros para este grupo<br>
                        3. Los alumnos están en el programa pero no en este grupo
                        <br><br>
                        <button class="btn btn-sm btn-success" onclick="consultaModulo.debugInscripciones()">
                            <i class="fas fa-bug"></i> Depurar inscripciones
                        </button>
                    </div>
                `;
            } else {
                listaAlumnos.innerHTML = `
                    <div class="alert alert-warning">
                        <i class="fas fa-user-slash"></i> No hay alumnos registrados en este grupo.
                    </div>
                `;
            }
            totalAlumnos.textContent = '0 alumnos';
            return;
        }

        totalAlumnos.textContent = `${alumnos.length} alumno(s)`;

        let html = '<div class="row">';
        
        alumnos.forEach(alumno => {
            html += `
                <div class="col-md-4 mb-3">
                    <div class="card student-card h-100">
                        <div class="card-body">
                            <h6 class="card-title">${alumno.nombre || 'Nombre no disponible'}</h6>
                            <p class="card-text">
                                <small><strong>Matrícula:</strong> ${alumno.matricula || 'No disponible'}</small><br>
                                <small><strong>Cuatrimestre:</strong> ${alumno.cuatrimestre || 'No disponible'}</small><br>
                                <small><strong>Programa:</strong> ${alumno.programa_nombre || this.programaSeleccionado?.nombre || 'No disponible'}</small>
                            </p>
                        </div>
                    </div>
                </div>
            `;
        });
        
        html += '</div>';
        listaAlumnos.innerHTML = html;
    }

    // Función para debuggear inscripciones
    async debugInscripciones() {
        if (!this.grupoSeleccionado || !this.grupoSeleccionado.id) {
            alert('Primero selecciona un grupo');
            return;
        }
        
        console.log('=== DEPURACIÓN DE INSCRIPCIONES ===');
        console.log('Grupo ID:', this.grupoSeleccionado.id);
        console.log('Grupo nombre:', this.grupoSeleccionado.nombre);
        
        try {
            // 1. Verificar si el endpoint alumnos_por_grupo funciona
            console.log('1. Probando endpoint alumnos_por_grupo...');
            const alumnosResp = await fetch(
                `${this.apiBase}index.php?endpoint=alumnos_por_grupo&grupo_id=${this.grupoSeleccionado.id}`
            );
            const alumnosData = await alumnosResp.json();
            console.log('Respuesta de alumnos_por_grupo:', alumnosData);
            
            // 2. Verificar directamente en la API si hay datos
            console.log('2. Verificando datos en alumno_grupo...');
            const debugResp = await fetch(
                `${this.apiBase}index.php?endpoint=debug_inscripciones&grupo_id=${this.grupoSeleccionado.id}`
            );
            
            if (debugResp.ok) {
                const debugData = await debugResp.json();
                console.log('Datos de depuración:', debugData);
                alert(`Datos de depuración:\n\nAlumnos encontrados: ${debugData.alumnos_count || 0}\nConsulta SQL: ${debugData.query || 'N/A'}\n\nRevisa la consola para más detalles.`);
            } else {
                console.log('Endpoint debug_inscripciones no disponible');
            }
            
            // 3. Verificar todos los alumnos del programa
            console.log('3. Verificando alumnos del programa...');
            const alumnosPrograma = await this.fetchData(
                `index.php?endpoint=alumnos_por_programa_cuatrimestre&programa_id=${this.programaSeleccionado.id}&cuatrimestre=${this.cuatrimestreSeleccionado.numero}`
            );
            console.log('Alumnos del programa/cuatrimestre:', alumnosPrograma);
            
        } catch (error) {
            console.error('Error en depuración:', error);
            alert('Error en depuración: ' + error.message);
        }
    }

    // Función para debuggear grupos
    async debugGrupos() {
        if (!this.programaSeleccionado || !this.cuatrimestreSeleccionado) {
            console.error('Debes seleccionar programa y cuatrimestre primero');
            return;
        }
        
        console.log('Programa seleccionado:', this.programaSeleccionado);
        console.log('Cuatrimestre seleccionado:', this.cuatrimestreSeleccionado);
        
        // Probar la consulta directamente
        const url = `${this.apiBase}index.php?endpoint=grupos_por_cuatrimestre&programa_id=${this.programaSeleccionado.id}&cuatrimestre_id=${this.cuatrimestreSeleccionado.id}`;
        console.log('URL de consulta:', url);
        
        try {
            const response = await fetch(url);
            const data = await response.json();
            console.log('Respuesta de la API:', data);
            
            // También verificar asignaturas del cuatrimestre
            const asignaturas = await this.fetchData(`index.php?endpoint=asignaturas&cuatrimestre_id=${this.cuatrimestreSeleccionado.id}`);
            console.log('Asignaturas del cuatrimestre:', asignaturas);
            
        } catch (error) {
            console.error('Error en debug:', error);
        }
    }

    // Cambiar entre pasos
    cambiarPaso(paso) {
        // Ocultar todos los pasos
        for (let i = 1; i <= 4; i++) {
            document.getElementById(`paso-${i}`).className = 'paso-oculto';
            document.getElementById(`step${i}`).className = 'step-indicator step-inactive';
        }
        
        // Mostrar el paso seleccionado
        document.getElementById(`paso-${paso}`).className = 'paso-activo';
        
        // Actualizar indicadores de paso
        for (let i = 1; i <= paso; i++) {
            document.getElementById(`step${i}`).className = 'step-indicator step-active';
        }
    }

    async fetchData(endpoint) {
        try {
            console.log(`Fetching: ${endpoint}`);
            const response = await fetch(`${this.apiBase}${endpoint}`);
            if (!response.ok) {
                throw new Error(`Error ${response.status}: ${response.statusText}`);
            }
            const data = await response.json();
            console.log(`Response from ${endpoint}:`, data);
            return data;
        } catch (error) {
            console.error(`Error fetching ${endpoint}:`, error);
            // Devolver un array vacío en lugar de lanzar error
            return [];
        }
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    window.consultaModulo = new ConsultaModulo();
});