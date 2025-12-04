// altas.js - VERSIÓN MODIFICADA PARA FILTRAR ASIGNATURAS POR PROGRAMA

class ModuloAltas {
    constructor() {
        this.apiBase = 'http://localhost:4000/plataforma_virtual/api/';
        this.inicializarFormularios();
        this.cargarSelectores();
        this.configurarEventListeners();
    }

    inicializarFormularios() {
        // Formulario de programa
        document.getElementById('formPrograma')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.registrarPrograma();
        });

        // Formulario de alumno
        document.getElementById('formAlumno')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.registrarAlumno();
        });

        // Formulario de docente
        document.getElementById('formDocente')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.registrarDocente();
        });

        // Formulario de grupo
        document.getElementById('formGrupo')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.registrarGrupo();
        });

        // Formulario de asignatura
        document.getElementById('formAsignatura')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.registrarAsignatura();
        });
    }

    configurarEventListeners() {
        // Escuchar cambios en el selector de programa del grupo
        const grupoProgramaSelect = document.getElementById('grupoPrograma');
        if (grupoProgramaSelect) {
            grupoProgramaSelect.addEventListener('change', async () => {
                await this.cargarAsignaturasPorPrograma();
                await this.cargarDocentesPorPrograma();
            });
        }
    }

    async cargarSelectores() {
        try {
            // 1. Cargar programas (para alumno, asignatura, docente Y GRUPO)
            const programas = await this.fetchData('index.php?endpoint=programas');
            this.llenarSelect('alumnoPrograma', programas, 'id', 'nombre');
            this.llenarSelect('asignaturaPrograma', programas, 'id', 'nombre');
            this.llenarSelect('docentePrograma', programas, 'id', 'nombre');
            this.llenarSelect('grupoPrograma', programas, 'id', 'nombre'); // SELECTOR PARA GRUPO
            
            // 2. Cargar docentes (para grupo - todos inicialmente)
            const docentes = await this.fetchData('index.php?endpoint=docentes');
            this.llenarSelect('grupoDocente', docentes, 'id', 'nombre');
            
            // 3. Cargar asignaturas (para grupo - todas inicialmente)
            const asignaturas = await this.fetchData('index.php?endpoint=asignaturas');
            this.llenarSelect('grupoAsignatura', asignaturas, 'id', 'nombre');
            
            console.log('Selectores cargados exitosamente');
            
        } catch (error) {
            console.error('Error al cargar selectores:', error);
        }
    }

    // NUEVA FUNCIÓN: Cargar asignaturas filtradas por programa
    async cargarAsignaturasPorPrograma() {
        const programaId = document.getElementById('grupoPrograma').value;
        const selectAsignatura = document.getElementById('grupoAsignatura');
        
        if (!programaId) {
            // Si no hay programa seleccionado, mostrar todas las asignaturas
            const asignaturas = await this.fetchData('index.php?endpoint=asignaturas');
            this.llenarSelect('grupoAsignatura', asignaturas, 'id', 'nombre');
            return;
        }
        
        try {
            // Obtener asignaturas del programa seleccionado
            const asignaturas = await this.fetchData(`index.php?endpoint=asignaturas&programa_id=${programaId}`);
            
            // Limpiar y actualizar el select
            const defaultOption = selectAsignatura.options[0];
            selectAsignatura.innerHTML = '';
            if (defaultOption) selectAsignatura.appendChild(defaultOption);
            
            // Agregar opciones
            if (Array.isArray(asignaturas) && asignaturas.length > 0) {
                asignaturas.forEach(asignatura => {
                    const option = document.createElement('option');
                    option.value = asignatura.id;
                    option.textContent = asignatura.nombre;
                    selectAsignatura.appendChild(option);
                });
            } else {
                const option = document.createElement('option');
                option.value = '';
                option.textContent = 'No hay asignaturas para este programa';
                option.disabled = true;
                selectAsignatura.appendChild(option);
            }
            
        } catch (error) {
            console.error('Error al cargar asignaturas:', error);
            const selectAsignatura = document.getElementById('grupoAsignatura');
            selectAsignatura.innerHTML = '<option value="">Error al cargar asignaturas...</option>';
        }
    }

    // NUEVA FUNCIÓN: Cargar docentes filtrados por programa
    async cargarDocentesPorPrograma() {
        const programaId = document.getElementById('grupoPrograma').value;
        const selectDocente = document.getElementById('grupoDocente');
        
        if (!programaId) {
            // Si no hay programa seleccionado, mostrar todos los docentes
            const docentes = await this.fetchData('index.php?endpoint=docentes');
            this.llenarSelect('grupoDocente', docentes, 'id', 'nombre');
            return;
        }
        
        try {
            // Obtener docentes del programa seleccionado
            const docentes = await this.fetchData(`index.php?endpoint=docentes&programa_id=${programaId}`);
            
            // Limpiar y actualizar el select
            const defaultOption = selectDocente.options[0];
            selectDocente.innerHTML = '';
            if (defaultOption) selectDocente.appendChild(defaultOption);
            
            // Agregar opciones
            if (Array.isArray(docentes) && docentes.length > 0) {
                docentes.forEach(docente => {
                    const option = document.createElement('option');
                    option.value = docente.id;
                    option.textContent = docente.nombre;
                    selectDocente.appendChild(option);
                });
            } else {
                const option = document.createElement('option');
                option.value = '';
                option.textContent = 'No hay docentes para este programa';
                option.disabled = true;
                selectDocente.appendChild(option);
            }
            
        } catch (error) {
            console.error('Error al cargar docentes:', error);
            const selectDocente = document.getElementById('grupoDocente');
            selectDocente.innerHTML = '<option value="">Error al cargar docentes...</option>';
        }
    }

    llenarSelect(selectId, data, valueField, textField, prefix = '') {
        const select = document.getElementById(selectId);
        if (!select) return;
        
        // Limpiar excepto primera opción
        const defaultOption = select.options[0];
        select.innerHTML = '';
        if (defaultOption) select.appendChild(defaultOption);
        
        // Agregar opciones
        if (Array.isArray(data) && data.length > 0) {
            data.forEach(item => {
                const option = document.createElement('option');
                option.value = item[valueField];
                option.textContent = prefix + item[textField];
                select.appendChild(option);
            });
        } else {
            const option = document.createElement('option');
            option.value = '';
            option.textContent = 'No hay datos disponibles';
            option.disabled = true;
            select.appendChild(option);
        }
    }

    async registrarPrograma() {
        const programaData = {
            nombre: document.getElementById('programaNombre').value.trim(),
            cuatrimestres: document.getElementById('programaCuatrimestres').value
        };

        if (!programaData.nombre) {
            alert('Por favor, ingresa un nombre para el programa');
            return;
        }

        try {
            const response = await fetch(`${this.apiBase}alta.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'alta_programa',
                    ...programaData
                })
            });
            
            const resultado = await response.json();
            this.mostrarResultado('Programa Registrado', resultado);
            
            if (resultado.status === 'success') {
                document.getElementById('formPrograma').reset();
                this.cargarSelectores();
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error al registrar programa');
        }
    }

    // Función para cargar cuatrimestres según el programa seleccionado (para asignatura)
    async cargarCuatrimestresPorPrograma() {
        const programaId = document.getElementById('asignaturaPrograma').value;
        const selectCuatrimestre = document.getElementById('asignaturaCuatrimestre');
        
        if (!programaId) {
            selectCuatrimestre.disabled = true;
            selectCuatrimestre.innerHTML = '<option value="">Primero selecciona un programa...</option>';
            return;
        }
        
        try {
            // Obtener cuatrimestres del programa seleccionado
            const cuatrimestres = await this.fetchData(`index.php?endpoint=cuatrimestres&programa_id=${programaId}`);
            
            // Limpiar y habilitar el select
            selectCuatrimestre.disabled = false;
            selectCuatrimestre.innerHTML = '<option value="">Seleccionar cuatrimestre...</option>';
            
            // Agregar opciones
            if (Array.isArray(cuatrimestres) && cuatrimestres.length > 0) {
                cuatrimestres.forEach(cuat => {
                    const option = document.createElement('option');
                    option.value = cuat.id;
                    option.textContent = `Cuatrimestre ${cuat.numero}`;
                    selectCuatrimestre.appendChild(option);
                });
            } else {
                const option = document.createElement('option');
                option.value = '';
                option.textContent = 'No hay cuatrimestres para este programa';
                option.disabled = true;
                selectCuatrimestre.appendChild(option);
            }
            
        } catch (error) {
            console.error('Error al cargar cuatrimestres:', error);
            selectCuatrimestre.disabled = true;
            selectCuatrimestre.innerHTML = '<option value="">Error al cargar cuatrimestres...</option>';
        }
    }

    async registrarAlumno() {
        const alumnoData = {
            nombre: document.getElementById('alumnoNombre').value.trim(),
            matricula: document.getElementById('alumnoMatricula').value.trim(),
            cuatrimestre: document.getElementById('alumnoCuatrimestre').value,
            programa_id: document.getElementById('alumnoPrograma').value
        };

        if (!alumnoData.nombre || !alumnoData.matricula) {
            alert('Nombre y matrícula son obligatorios');
            return;
        }

        if (!alumnoData.programa_id) {
            alert('Por favor, selecciona un programa');
            return;
        }

        if (!alumnoData.cuatrimestre) {
            alert('Por favor, selecciona un cuatrimestre');
            return;
        }

        try {
            const response = await fetch(`${this.apiBase}alta.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'alta_alumno',
                    alumno: alumnoData
                })
            });
            
            const resultado = await response.json();
            this.mostrarResultado('Alumno Registrado', resultado);
            
            if (resultado.status === 'success') {
                document.getElementById('formAlumno').reset();
                // Resetear el select de cuatrimestre
                const selectCuatrimestre = document.getElementById('alumnoCuatrimestre');
                selectCuatrimestre.disabled = true;
                selectCuatrimestre.innerHTML = '<option value="">Primero selecciona un programa...</option>';
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error al registrar alumno');
        }
    }

    async registrarDocente() {
        const docenteData = {
            nombre: document.getElementById('docenteNombre').value.trim(),
            numero_empleado: document.getElementById('docenteEmpleado').value.trim(),
            email: document.getElementById('docenteEmail').value.trim(),
            especialidad: document.getElementById('docenteEspecialidad').value.trim(),
            programa_id: document.getElementById('docentePrograma').value
        };

        if (!docenteData.nombre || !docenteData.numero_empleado || !docenteData.email) {
            alert('Nombre, número de empleado y email son obligatorios');
            return;
        }
        
        if (!docenteData.programa_id) {
            alert('Por favor, selecciona un programa');
            return;
        }

        try {
            const response = await fetch(`${this.apiBase}alta.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'alta_docente',
                    docente: docenteData
                })
            });
            
            const resultado = await response.json();
            this.mostrarResultado('Docente Registrado', resultado);
            
            if (resultado.status === 'success') {
                document.getElementById('formDocente').reset();
                this.cargarSelectores();
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error al registrar docente');
        }
    }

    async registrarGrupo() {
        const grupoData = {
            nombre: document.getElementById('grupoNombre').value.trim(),
            asignatura_id: document.getElementById('grupoAsignatura').value,
            docente_id: document.getElementById('grupoDocente').value,
            programa_id: document.getElementById('grupoPrograma').value
        };

        if (!grupoData.nombre) {
            alert('Por favor, ingresa un nombre para el grupo');
            return;
        }
        
        if (!grupoData.asignatura_id) {
            alert('Por favor, selecciona una asignatura');
            return;
        }
        
        if (!grupoData.docente_id) {
            alert('Por favor, selecciona un docente');
            return;
        }
        
        if (!grupoData.programa_id) {
            alert('Por favor, selecciona un programa');
            return;
        }

        try {
            const response = await fetch(`${this.apiBase}alta.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'alta_grupo',
                    grupo: grupoData
                })
            });
            
            const resultado = await response.json();
            this.mostrarResultado('Grupo Registrado', resultado);
            
            if (resultado.status === 'success') {
                document.getElementById('formGrupo').reset();
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error al registrar grupo');
        }
    }

    // Función para cargar cuatrimestres para alumno según el programa
    async cargarCuatrimestresParaAlumno() {
        const programaId = document.getElementById('alumnoPrograma').value;
        const selectCuatrimestre = document.getElementById('alumnoCuatrimestre');
        
        if (!programaId) {
            selectCuatrimestre.disabled = true;
            selectCuatrimestre.innerHTML = '<option value="">Primero selecciona un programa...</option>';
            return;
        }
        
        try {
            // Obtener cuatrimestres del programa seleccionado
            const cuatrimestres = await this.fetchData(`index.php?endpoint=cuatrimestres&programa_id=${programaId}`);
            
            // Limpiar y habilitar el select
            selectCuatrimestre.disabled = false;
            selectCuatrimestre.innerHTML = '<option value="">Seleccionar cuatrimestre...</option>';
            
            // Agregar opciones
            if (Array.isArray(cuatrimestres) && cuatrimestres.length > 0) {
                cuatrimestres.forEach(cuat => {
                    const option = document.createElement('option');
                    option.value = cuat.id;
                    option.textContent = `Cuatrimestre ${cuat.numero}`;
                    selectCuatrimestre.appendChild(option);
                });
            } else {
                const option = document.createElement('option');
                option.value = '';
                option.textContent = 'No hay cuatrimestres para este programa';
                option.disabled = true;
                selectCuatrimestre.appendChild(option);
            }
            
        } catch (error) {
            console.error('Error al cargar cuatrimestres:', error);
            selectCuatrimestre.disabled = true;
            selectCuatrimestre.innerHTML = '<option value="">Error al cargar cuatrimestres...</option>';
        }
    }

    async registrarAsignatura() {
        const asignaturaData = {
            nombre: document.getElementById('asignaturaNombre').value.trim(),
            cuatrimestre_id: document.getElementById('asignaturaCuatrimestre').value,
            programa_estudio_id: document.getElementById('asignaturaPrograma').value
        };

        // Validaciones básicas
        if (!asignaturaData.nombre) {
            alert('Por favor, ingresa un nombre para la asignatura');
            return;
        }
        
        if (!asignaturaData.programa_estudio_id) {
            alert('Por favor, selecciona un programa de estudio');
            return;
        }
        
        if (!asignaturaData.cuatrimestre_id) {
            alert('Por favor, selecciona un cuatrimestre');
            return;
        }

        try {
            const response = await fetch(`${this.apiBase}alta.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'alta_asignatura',
                    asignatura: asignaturaData
                })
            });
            
            const resultado = await response.json();
            this.mostrarResultado('Asignatura Registrada', resultado);
            
            if (resultado.status === 'success') {
                document.getElementById('formAsignatura').reset();
                // Resetear el select de cuatrimestre
                const selectCuatrimestre = document.getElementById('asignaturaCuatrimestre');
                selectCuatrimestre.disabled = true;
                selectCuatrimestre.innerHTML = '<option value="">Primero selecciona un programa...</option>';
                
                this.cargarSelectores();
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error al registrar asignatura');
        }
    }

    mostrarResultado(titulo, datos) {
        const modalBody = document.getElementById('modalBody');
        if (!modalBody) return;
        
        modalBody.innerHTML = `
            <h5>${titulo}</h5>
            <div class="alert alert-${datos.status === 'success' ? 'success' : 'danger'}">
                ${datos.message || JSON.stringify(datos, null, 2)}
            </div>
        `;
        
        const modal = new bootstrap.Modal(document.getElementById('resultadoModal'));
        modal.show();
    }

    async fetchData(endpoint) {
        try {
            const response = await fetch(`${this.apiBase}${endpoint}`);
            if (!response.ok) throw new Error(`Error ${response.status}`);
            const data = await response.json();
            return Array.isArray(data) ? data : [];
        } catch (error) {
            console.error(`Error fetching ${endpoint}:`, error);
            return [];
        }
    }
}

// Inicializar
document.addEventListener('DOMContentLoaded', function() {
    window.moduloAltas = new ModuloAltas();
});

// Función global para cargar cuatrimestres por programa (para asignatura)
function cargarCuatrimestresPorPrograma() {
    if (window.moduloAltas && typeof window.moduloAltas.cargarCuatrimestresPorPrograma === 'function') {
        window.moduloAltas.cargarCuatrimestresPorPrograma();
    }
}

// Función global para cargar cuatrimestres para alumno
function cargarCuatrimestresParaAlumno() {
    if (window.moduloAltas && typeof window.moduloAltas.cargarCuatrimestresParaAlumno === 'function') {
        window.moduloAltas.cargarCuatrimestresParaAlumno();
    }
}

// Función global para recargar selectores
function recargarSelectores() {
    if (window.moduloAltas && typeof window.moduloAltas.cargarSelectores === 'function') {
        window.moduloAltas.cargarSelectores();
    }
    // Cerrar modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('resultadoModal'));
    if (modal) modal.hide();
}