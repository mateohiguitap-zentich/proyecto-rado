// =====================================================================
// GUARDIÁN DE SESIÓN Y DATOS DEL USUARIO ACTIVO
// =====================================================================
document.addEventListener("DOMContentLoaded", function() {
    const rutaActual = window.location.pathname.toLowerCase();
    // Evitamos que el guardián actúe si estamos en la página de Login
    const esPaginaLogin = rutaActual.includes('index.html') || rutaActual.endsWith('/');

    const nombreUsuarioActivo = localStorage.getItem('rado_usuario_nombre');
    
    // Si no hay usuario en memoria y NO estamos en el login, lo expulsamos
    if (!nombreUsuarioActivo && !esPaginaLogin) {
        alert("Sesión no válida. Por favor inicie sesión.");
        window.location.href = "index.html";
        return;
    }

    // Mostrar el nombre del usuario en la parte superior (si existe el contenedor en el HTML)
    const displayElement = document.getElementById('displayNombreUsuario');
    if (displayElement && nombreUsuarioActivo) {
        displayElement.textContent = nombreUsuarioActivo;
    }
});

// =====================================================================
// CALCULAR EDAD SEGÚN LA FECHA DE NACIMIENTO
// =====================================================================
document.addEventListener("DOMContentLoaded", function() {
    const fechaInput = document.getElementById('fechaNacimiento');
    if (fechaInput) {
        fechaInput.addEventListener('change', function() {
            const fechaNac = new Date(this.value);
            const hoy = new Date();
            if (isNaN(fechaNac.getTime())) return;
            let edad = hoy.getFullYear() - fechaNac.getFullYear();
            const mes = hoy.getMonth() - fechaNac.getMonth();
            if (mes < 0 || (mes === 0 && hoy.getDate() < fechaNac.getDate())) { edad--; }
            document.getElementById('displayEdad').value = edad + (edad === 1 ? " año" : " años");
        });
    }
});

// =====================================================================
// CARGAR CATÁLOGO DE ESTUDIOS Y LÓGICA DE AGREGAR EN ORDEN VIRTUAL
// =====================================================================
document.addEventListener("DOMContentLoaded", async function() {
    const selectEstudio = document.getElementById('selectEstudio');
    const inputObservacion = document.getElementById('inputObservacion');
    const btnAgregar = document.getElementById('btnAgregarEstudio');
    const contenedor = document.getElementById('contenedorEstudios');
    const placeholder = document.getElementById('textoPlaceholder');

    // 1. Cargar la lista de estudios desde MySQL al abrir la página
    if (selectEstudio) {
        try {
            const response = await fetch('https://proyecto-rado.onrender.com/api/estudios/listar');
            if (response.ok) {
                const estudios = await response.json();
                selectEstudio.innerHTML = '<option value="" selected disabled>Seleccione un estudio...</option>';
                
                estudios.forEach(est => {
                    selectEstudio.innerHTML += `<option value="${est.idEstudio}" data-nombre="${est.nombre}">${est.nombre}</option>`;
                });
            }
        } catch (error) {
            console.error("Error al cargar el catálogo de estudios:", error);
            selectEstudio.innerHTML = '<option value="" selected disabled>Error cargando estudios</option>';
        }
    }

    // 2. Lógica para agregar el estudio a la lista (Badges)
    if (btnAgregar && selectEstudio && contenedor) {
        function agregarEstudio() {
            const idEstudio = selectEstudio.value;
            if (!idEstudio) {
                alert("Por favor, seleccione un estudio de la lista.");
                return;
            }

            const opcionSeleccionada = selectEstudio.options[selectEstudio.selectedIndex];
            const nombreEstudio = opcionSeleccionada.dataset.nombre;
            const observacion = inputObservacion.value.trim(); 
            
            if (placeholder) placeholder.style.display = 'none';

            // Armar el texto visual
            let textoVisual = nombreEstudio;
            if(observacion !== "") textoVisual += ` <small class="text-muted fst-italic">(${observacion})</small>`;

            const badge = document.createElement('div');
            badge.className = 'badge bg-white text-dark border p-2 shadow-sm d-inline-flex align-items-center mb-2 me-2';
            
            // Guardar los datos reales en el HTML de forma oculta para leerlos al guardar
            badge.dataset.id = idEstudio;
            badge.dataset.nombre = nombreEstudio;
            badge.dataset.observacion = observacion;

            badge.innerHTML = `
                ${textoVisual} 
                <i class="bi bi-x-circle-fill text-danger ms-2" style="cursor: pointer; font-size: 1.1rem;" title="Eliminar estudio"></i>
            `;

            const btnEliminar = badge.querySelector('i');
            btnEliminar.addEventListener('click', function() {
                badge.remove(); 
                if (contenedor.querySelectorAll('.badge').length === 0) {
                    if (placeholder) placeholder.style.display = 'block';
                }
            });

            contenedor.appendChild(badge);
            
            // Limpiar campos después de agregar
            selectEstudio.value = '';
            inputObservacion.value = '';
        }

        btnAgregar.addEventListener('click', agregarEstudio);

        if(inputObservacion) {
            inputObservacion.addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    e.preventDefault(); 
                    agregarEstudio();
                }
            });
        }
    }
});

// =====================================================================
// CONEXIÓN BACKEND: GUARDAR PACIENTE NUEVO Y REDIRIGIR
// =====================================================================
document.addEventListener("DOMContentLoaded", function() {
    const btnFinalizar = document.getElementById('btnFinalizarRegistro');
    
    if(btnFinalizar) {
        btnFinalizar.addEventListener('click', async function(e) {
            e.preventDefault(); 

            if (this.dataset.existe === "true") {
                guardarDatosMemoria(); 
                window.location.href = "orden_virtual.html";
                return;
            }

            const pacienteDTO = {
                tipoDocumento: document.getElementById('tipoDoc').value,
                nombrePaciente: document.getElementById('nomPaciente').value,
                documentoPaciente: document.getElementById('docPaciente').value,
                fechaNacimientoPaciente: document.getElementById('fechaNacimiento').value,
                direccionPaciente: document.getElementById('dirPaciente').value,
                telefonoPaciente: document.getElementById('telPaciente').value,
                emailPaciente: document.getElementById('emailPaciente').value,
                sexo: document.getElementById('generoPaciente').value,
                estadoCivil: document.getElementById('estadoCivil') ? document.getElementById('estadoCivil').value : "",
                aseguradora: document.getElementById('aseguradora') ? document.getElementById('aseguradora').value : "",
                tipoVinculacion: document.getElementById('tipoVinculacion') ? document.getElementById('tipoVinculacion').value : "",
                nombreContacto: document.getElementById('nomContacto').value,
                telefonoContacto: document.getElementById('telContacto').value,
                parentescoContacto: document.getElementById('parentescoContacto').value
            };

            if(!pacienteDTO.nombrePaciente || !pacienteDTO.documentoPaciente) {
                alert("Por favor, ingrese al menos el nombre y el documento del paciente.");
                return;
            }

            try {
                const response = await fetch('https://proyecto-rado.onrender.com/api/pacientes/registrar', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(pacienteDTO)
                });

                if (response.status === 201) {
                    const data = await response.json();
                    alert("¡Éxito! Paciente " + data.nombrePaciente + " registrado en el Sistema RADO.");
                    
                    guardarDatosMemoria(); 
                    localStorage.setItem('rado_idPaciente', data.idPaciente);

                    window.location.href = "orden_virtual.html";
                } else {
                    const errorMessage = await response.text();
                    alert("Error del servidor: " + errorMessage);
                }
            } catch (error) {
                console.error("Fallo de conexión:", error);
                alert("Error crítico: No se pudo conectar con el servidor backend. Verifica que Spring Boot esté encendido.");
            }
        });
    }
});

// =====================================================================
// AUTOCOMPLETAR DATOS SI EL PACIENTE YA EXISTE
// =====================================================================
document.addEventListener("DOMContentLoaded", function() {
    const docInput = document.getElementById('docPaciente');
    
    if(docInput) {
        docInput.addEventListener('blur', async function() {
            const documento = this.value.trim();

            if (document.getElementById('idPacienteOculto').value !== "") {
                return; 
            }
            
            if(documento.length > 0) {
                try {
                    const response = await fetch('https://proyecto-rado.onrender.com/api/pacientes/buscar/' + documento);
                    
                    if(response.status === 200) {
                        const paciente = await response.json();
                        
                        document.getElementById('idPacienteOculto').value = paciente.idPaciente;
                        document.getElementById('barraAccionesPaciente').classList.remove('d-none');
                        
                        if(paciente.tipoDocumento) {
                            document.getElementById('tipoDoc').value = paciente.tipoDocumento; 
                        }
                        document.getElementById('nomPaciente').value = paciente.nombrePaciente;
                        document.getElementById('fechaNacimiento').value = paciente.fechaNacimientoPaciente;
                        document.getElementById('dirPaciente').value = paciente.direccionPaciente || '';
                        document.getElementById('telPaciente').value = paciente.telefonoPaciente || '';
                        document.getElementById('emailPaciente').value = paciente.emailPaciente || '';
                        
                        if(paciente.sexo) {
                            const selectGenero = document.getElementById('generoPaciente');
                            if(selectGenero) selectGenero.value = paciente.sexo;
                        }

                        if(paciente.estadoCivil && document.getElementById('estadoCivil')) {
                            document.getElementById('estadoCivil').value = paciente.estadoCivil;
                        }
                        if(paciente.aseguradora && document.getElementById('aseguradora')) {
                            document.getElementById('aseguradora').value = paciente.aseguradora;
                        }
                        if(paciente.tipoVinculacion && document.getElementById('tipoVinculacion')) {
                            document.getElementById('tipoVinculacion').value = paciente.tipoVinculacion;
                        }
                        
                        if(paciente.contactos && paciente.contactos.length > 0) {
                            document.getElementById('nomContacto').value = paciente.contactos[0].nombreContactoEmergencia;
                            document.getElementById('telContacto').value = paciente.contactos[0].telefonoContactoEmergencia;
                            document.getElementById('parentescoContacto').value = paciente.contactos[0].parentescoContactoEmergencia;
                        }

                        const btn = document.getElementById('btnFinalizarRegistro');
                        btn.innerHTML = '<i class="bi bi-arrow-right-circle-fill me-2"></i> CONTINUAR A ORDEN VIRTUAL';
                        btn.dataset.existe = "true"; 
                        
                        const eventoFecha = new Event('change');
                        document.getElementById('fechaNacimiento').dispatchEvent(eventoFecha);
                    } else {
                        document.getElementById('idPacienteOculto').value = "";
                        document.getElementById('barraAccionesPaciente').classList.add('d-none');

                        const btn = document.getElementById('btnFinalizarRegistro');
                        btn.innerHTML = '<i class="bi bi-file-earmark-plus-fill me-2"></i> FINALIZAR REGISTRO Y GENERAR ORDEN VIRTUAL';
                        btn.dataset.existe = "false";
                    }
                } catch (error) {
                    console.error("Error buscando paciente:", error);
                }
            }
        });
    }
}); 

// =====================================================================
// FUNCIONES DE ACTUALIZAR Y ELIMINAR (BARRA SUPERIOR)
// =====================================================================
document.addEventListener("DOMContentLoaded", function() {
    const btnActualizar = document.getElementById('btnActualizarArriba');
    const btnEliminar = document.getElementById('btnEliminarArriba');

    if (btnActualizar && btnEliminar) {
        
        // -----------------------------------------
        // 1. FUNCIÓN ACTUALIZAR
        // -----------------------------------------
        btnActualizar.addEventListener('click', async function() {
            const idPaciente = document.getElementById('idPacienteOculto').value;
            
            const pacienteDTO = {
                tipoDocumento: document.getElementById('tipoDoc').value, 
                nombrePaciente: document.getElementById('nomPaciente').value,
                documentoPaciente: document.getElementById('docPaciente').value,
                fechaNacimientoPaciente: document.getElementById('fechaNacimiento').value,
                direccionPaciente: document.getElementById('dirPaciente').value,
                telefonoPaciente: document.getElementById('telPaciente').value,
                emailPaciente: document.getElementById('emailPaciente').value,
                sexo: document.getElementById('generoPaciente').value,
                estadoCivil: document.getElementById('estadoCivil') ? document.getElementById('estadoCivil').value : "",
                aseguradora: document.getElementById('aseguradora') ? document.getElementById('aseguradora').value : "",
                tipoVinculacion: document.getElementById('tipoVinculacion') ? document.getElementById('tipoVinculacion').value : "",
                nombreContacto: document.getElementById('nomContacto').value,
                telefonoContacto: document.getElementById('telContacto').value,
                parentescoContacto: document.getElementById('parentescoContacto').value
            };

            try {
                const response = await fetch('https://proyecto-rado.onrender.com/api/pacientes/editar/' + idPaciente, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(pacienteDTO)
                });

                if (response.status === 200) {
                    // Alerta mejorada con SweetAlert2
                    Swal.fire({
                        title: '¡Actualizado!',
                        text: 'Datos del paciente actualizados correctamente.',
                        icon: 'success',
                        confirmButtonColor: '#2D89EF'
                    }).then(() => {
                        window.location.reload(); 
                    });
                } else {
                    Swal.fire({
                        title: 'Error',
                        text: 'Error al actualizar los datos.',
                        icon: 'error',
                        confirmButtonColor: '#2D89EF'
                    });
                }
            } catch (error) {
                console.error("Error:", error);
                Swal.fire({
                    title: 'Error de conexión',
                    text: 'Hubo un problema al comunicarse con el servidor.',
                    icon: 'error',
                    confirmButtonColor: '#2D89EF'
                });
            }
        });

        // -----------------------------------------
        // 2. FUNCIÓN ELIMINAR
        // -----------------------------------------
        btnEliminar.addEventListener('click', function() {
            const idPaciente = document.getElementById('idPacienteOculto').value;
            const nombre = document.getElementById('nomPaciente').value;

            Swal.fire({
                title: `¿Eliminar a ${nombre}?`,
                text: "⚠️ ADVERTENCIA: Esta acción borrará al paciente y sus contactos de emergencia.",
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#d33',
                cancelButtonColor: '#6c757d',
                confirmButtonText: 'Sí, eliminar',
                cancelButtonText: 'Cancelar'
            }).then(async (result) => {
                
                if (result.isConfirmed) {
                    try {
                        const response = await fetch('https://proyecto-rado.onrender.com/api/pacientes/eliminar/' + idPaciente, { method: 'DELETE' });
                        
                        if (response.status === 200) {
                            Swal.fire({
                                title: '¡Eliminado!',
                                text: 'Registro eliminado definitivamente.',
                                icon: 'success',
                                confirmButtonColor: '#2D89EF'
                            }).then(() => {
                                window.location.reload();
                            });
                        } else {
                            Swal.fire({
                                title: 'No se pudo eliminar',
                                text: 'El registro no se puede borrar porque tiene órdenes activas.',
                                icon: 'error',
                                confirmButtonColor: '#2D89EF'
                            });
                        }
                    } catch (error) {
                        console.error("Error:", error);
                        Swal.fire({
                            title: 'Error de conexión',
                            text: 'Hubo un problema al comunicarse con el servidor.',
                            icon: 'error',
                            confirmButtonColor: '#2D89EF'
                        });
                    }
                }
            });
        });

    } 
});

// =====================================================================
// FUNCIÓN AUXILIAR: GUARDAR DATOS EN MEMORIA LOCAL
// =====================================================================
function guardarDatosMemoria() {
    const idOculto = document.getElementById('idPacienteOculto');
    if (idOculto && idOculto.value !== "") {
        localStorage.setItem('rado_idPaciente', idOculto.value);
    }
    
    // Guardar nombre, documento y fecha
    localStorage.setItem('rado_nombre', document.getElementById('nomPaciente').value);
    localStorage.setItem('rado_documento', document.getElementById('docPaciente').value);
    localStorage.setItem('rado_fechaNac', document.getElementById('fechaNacimiento').value);
    
    // --- NUEVAS LÍNEAS AGREGADAS PARA LA FACTURACIÓN ---
    const direccion = document.getElementById('dirPaciente');
    if(direccion) localStorage.setItem('rado_direccion', direccion.value || 'No registrada');

    const telefono = document.getElementById('telPaciente');
    if(telefono) localStorage.setItem('rado_telefono', telefono.value || 'No registrado');

    const correo = document.getElementById('emailPaciente');
    if(correo) localStorage.setItem('rado_correo', correo.value || 'No registrado');
    // ---------------------------------------------------

    const genero = document.getElementById('generoPaciente');
    if(genero) localStorage.setItem('rado_sexo', genero.value);

    const estCivil = document.getElementById('estadoCivil');
    if(estCivil) localStorage.setItem('rado_estadoCivil', estCivil.value);
    
    const aseguradora = document.getElementById('aseguradora');
    if(aseguradora) localStorage.setItem('rado_aseguradora', aseguradora.value);
    
    const vinculacion = document.getElementById('tipoVinculacion');
    if(vinculacion) localStorage.setItem('rado_tipoVinculacion', vinculacion.value);
}

// =====================================================================
// CARGAR DATOS AUTOMÁTICAMENTE EN ORDEN VIRTUAL
// =====================================================================
document.addEventListener("DOMContentLoaded", function() {
    const docOrdenInput = document.getElementById('docOrden'); 
    
    if (docOrdenInput) {
        const nombre = localStorage.getItem('rado_nombre');
        const doc = localStorage.getItem('rado_documento');
        const fecha = localStorage.getItem('rado_fechaNac');
        const sexo = localStorage.getItem('rado_sexo');

        if (nombre) document.getElementById('nombreOrden').value = nombre;
        if (doc) docOrdenInput.value = doc;
        
        if (sexo) {
            const sexoSelect = document.getElementById('sexoOrden');
            if(sexoSelect) sexoSelect.value = sexo;
        }
        
        if (fecha) {
            const fechaInput = document.getElementById('fechaNacOrden');
            if(fechaInput) fechaInput.value = fecha;
            
            const fechaNac = new Date(fecha);
            const hoy = new Date();
            let edad = hoy.getFullYear() - fechaNac.getFullYear();
            const mes = hoy.getMonth() - fechaNac.getMonth();
            if (mes < 0 || (mes === 0 && hoy.getDate() < fechaNac.getDate())) { edad--; }
            
            const edadInput = document.getElementById('edadOrden');
            if(edadInput) edadInput.value = edad;
        }
    }
});

// =====================================================================
// GUARDAR ORDEN Y MOSTRAR VENTANA EMERGENTE PARA IMPRESIÓN (MVP)
// =====================================================================
document.addEventListener("DOMContentLoaded", function() {
    const formOrden = document.querySelector('form'); 
    const btnGuardarOrden = document.querySelector('button[type="submit"].btn-primary'); 

    if (formOrden && btnGuardarOrden && window.location.pathname.includes('orden_virtual')) {
        
        formOrden.addEventListener('submit', async function(e) {
            e.preventDefault();

            const badges = document.querySelectorAll('#contenedorEstudios .badge');
            let listaEstudiosEstructurada = [];
            let descripcionNombres = [];

            badges.forEach(b => {
                listaEstudiosEstructurada.push({
                    idEstudio: b.dataset.id,
                    nombre: b.dataset.nombre,
                    observacion: b.dataset.observacion
                });
                
                let textoDesc = b.dataset.nombre;
                if(b.dataset.observacion) textoDesc += ` (${b.dataset.observacion})`;
                descripcionNombres.push(textoDesc);
            });

            if (listaEstudiosEstructurada.length === 0) {
                alert("Debe agregar al menos un estudio a la orden.");
                return;
            }

            const odontologo = document.getElementById('odontologoOrden').value.trim() || "N/A";
            const correo = document.getElementById('correoOdontologoOrden').value.trim() || "N/A";
            const formatoEntrega = document.getElementById('formatoEntregaOrden') ? document.getElementById('formatoEntregaOrden').value : "No especificado";
            const descripcionFinal = descripcionNombres.join(", ");

            let idSedeActual = localStorage.getItem('rado_sede_id');
            if(!idSedeActual) {
                alert("Por favor seleccione una sede en el Dashboard antes de crear órdenes.");
                return;
            }

            const ordenDTO = {
                idPaciente: localStorage.getItem('rado_idPaciente') || 0,
                idUsuario: 1, 
                idSede: parseInt(idSedeActual),
                descripcion: descripcionFinal,
                odontologoRemitente: odontologo
            };

            try {
                const response = await fetch('https://proyecto-rado.onrender.com/api/ordenes/guardar', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(ordenDTO)
                });

                if (response.status === 201) {
                    const ordenGuardada = await response.json();
                    
                    // Guardamos en memoria para la factura
                    localStorage.setItem('rado_estudios_orden_json', JSON.stringify(listaEstudiosEstructurada));
                    localStorage.setItem('rado_ultima_orden_id', ordenGuardada.idOrden);

                    // =========================================================
                    // NUEVA LÓGICA: LLENAR Y MOSTRAR LA VENTANA EMERGENTE
                    // =========================================================
                    
                    // 1. Llenar textos básicos
                    document.getElementById('modalOrdenId').textContent = "ORD-00" + ordenGuardada.idOrden;
                    document.getElementById('modalPacienteNombre').textContent = document.getElementById('nombreOrden').value || "No especificado";
                    document.getElementById('modalPacienteDoc').textContent = document.getElementById('docOrden').value || "No especificado";
                    
                    // Capturamos los nuevos datos
                    const inputFechaNac = document.getElementById('fechaNacOrden'); 
                    const inputEdad = document.getElementById('edadOrden'); 
                    
                    document.getElementById('modalPacienteFecNac').textContent = inputFechaNac && inputFechaNac.value ? inputFechaNac.value : "No especificada";
                    document.getElementById('modalPacienteEdad').textContent = inputEdad && inputEdad.value ? inputEdad.value : "Sin edad";
                    
                    document.getElementById('modalOdontologo').textContent = odontologo;
                    document.getElementById('modalCorreoOdonto').textContent = correo;
                    document.getElementById('modalFormato').textContent = formatoEntrega;
                    
                    // Fecha actual
                    const hoy = new Date();
                    document.getElementById('modalFecha').textContent = hoy.toLocaleDateString();

                    // 2. Llenar la lista de estudios dinámicamente
                    const listaHtml = document.getElementById('modalListaEstudios');
                    listaHtml.innerHTML = '';
                    listaEstudiosEstructurada.forEach(est => {
                        let obs = est.observacion ? ` <small class="text-muted fst-italic">(${est.observacion})</small>` : '';
                        listaHtml.innerHTML += `<li class="list-group-item py-1 small"><i class="bi bi-check2-square me-2 text-success"></i> ${est.nombre}${obs}</li>`;
                    });

                    // 3. Mostrar el Modal (Ventana Emergente) de Bootstrap
                    const modal = new bootstrap.Modal(document.getElementById('modalImpresionOrden'));
                    modal.show();

                } else {
                    const errorMsg = await response.text();
                    alert("Error al guardar la orden: " + errorMsg);
                }
            } catch (error) {
                console.error("Error crítico:", error);
                alert("Error de conexión con el servidor backend.");
            }
        });
    }
});

// =====================================================================
// CARGAR SEDES DINÁMICAMENTE EN EL DASHBOARD
// =====================================================================
document.addEventListener("DOMContentLoaded", async function() {
    const sedeActualSpan = document.getElementById('sedeActual');
    const dropdownMenu = document.querySelector('ul[aria-labelledby="dropdownSedes"]');

    if (sedeActualSpan && dropdownMenu) {
        try {
            const response = await fetch('https://proyecto-rado.onrender.com/api/sedes/listar');
            if (response.ok) {
                const sedes = await response.json();
                dropdownMenu.innerHTML = '<li><h6 class="dropdown-header small text-muted">Seleccionar Sede</h6></li>';

                let sedeGuardadaId = localStorage.getItem('rado_sede_id');
                let sedeGuardadaNombre = localStorage.getItem('rado_sede_nombre');

                if ((!sedeGuardadaId || !sedeGuardadaNombre) && sedes.length > 0) {
                    sedeGuardadaId = sedes[0].idSede;
                    sedeGuardadaNombre = sedes[0].nombreSede;
                    localStorage.setItem('rado_sede_id', sedeGuardadaId);
                    localStorage.setItem('rado_sede_nombre', sedeGuardadaNombre);
                }

                if (sedeGuardadaNombre) {
                    sedeActualSpan.textContent = sedeGuardadaNombre;
                }

                if (sedeGuardadaId) {
                    cargarMetricasDashboard(sedeGuardadaId);
                }

                sedes.forEach(sede => {
                    const li = document.createElement('li');
                    const a = document.createElement('a');
                    a.className = 'dropdown-item small py-2';
                    a.href = '#';
                    a.innerHTML = `<i class="bi bi-geo-alt me-2"></i> ${sede.nombreSede}`;

                    a.addEventListener('click', function(e) {
                        e.preventDefault();
                        localStorage.setItem('rado_sede_id', sede.idSede);
                        localStorage.setItem('rado_sede_nombre', sede.nombreSede);
                        sedeActualSpan.textContent = sede.nombreSede;
                        cargarMetricasDashboard(sede.idSede);
                    });

                    li.appendChild(a);
                    dropdownMenu.appendChild(li);
                });
            }
        } catch (error) {
            console.error("Fallo de conexión al cargar sedes:", error);
        }
    }
});

// =====================================================================
// FUNCIÓN PARA CONSULTAR Y PINTAR MÉTRICAS DEL DASHBOARD
// =====================================================================
async function cargarMetricasDashboard(idSede) {
    try {
        const response = await fetch('https://proyecto-rado.onrender.com/api/dashboard/metricas/' + idSede);
        if (response.ok) {
            const data = await response.json();
            const formater = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 });

            // 1. Cargar las tarjetas numéricas superiores
            document.getElementById('totalPacientesTxt').textContent = data.totalPacientes;
            document.getElementById('pacientesHoyTxt').textContent = data.pacientesHoy;
            document.getElementById('facturacionHoyTxt').textContent = formater.format(data.facturacionHoy);

            // 2. --- MAGIA DE LA GRÁFICA: ACTUALIZAR CHART.JS ---
            const chartExistente = Chart.getChart('graficoPacientes');
            if (chartExistente && data.pacientesPorDia) {
                // Inyectamos el arreglo que llegó de la base de datos MySQL
                chartExistente.data.datasets[0].data = data.pacientesPorDia;
                // Le ordenamos a la gráfica redibujarse con los nuevos picos
                chartExistente.update(); 
            }
            // ---------------------------------------------------

            // 3. Cargar la lista de actividad reciente (facturas)
            const contenedor = document.getElementById('contenedorActividad');
            contenedor.innerHTML = ''; 
            
            if(data.actividadReciente.length === 0) {
                 contenedor.innerHTML = '<p class="text-muted small">No hay facturación reciente en esta sede.</p>';
            } else {
                 data.actividadReciente.forEach(item => {
                     contenedor.innerHTML += `
                        <div class="activity-item d-flex align-items-center justify-content-between mb-4">
                            <div class="d-flex align-items-center">
                                <div class="rounded-circle me-3 bg-light text-primary d-flex align-items-center justify-content-center border" style="width: 40px; height: 40px; font-size: 1.2rem;">
                                    <i class="bi bi-person-check"></i>
                                </div>
                                <div>
                                    <p class="mb-0 fw-bold small text-dark">${item.nombre_paciente}</p>
                                    <p class="mb-0 text-muted smaller" style="font-size: 0.75rem;">${item.descripcion}</p>
                                </div>
                            </div>
                            <span class="text-success fw-bold small">${formater.format(item.total_factura)}</span>
                        </div>
                     `;
                 });
            }
        }
    } catch (error) {
        console.error("Error al cargar métricas:", error);
    }
}

// =====================================================================
// MÓDULO DE FACTURACIÓN ELECTRÓNICA (CREAR, BUSCAR, EDITAR, PDF, ELIMINAR)
// =====================================================================
document.addEventListener("DOMContentLoaded", function() {
    const tablaEstudios = document.getElementById('tablaEstudiosCobrar');
    const totalInput = document.getElementById('totalAPagar');
    if (!tablaEstudios || !totalInput) return;

    const API_FACT = 'https://proyecto-rado.onrender.com/api/facturacion';

    const btnGuardarFactura = document.getElementById('btnGuardarFactura');
    const btnEditarFactura = document.getElementById('btnEditarFactura');
    const btnBuscarFactura = document.getElementById('btnBuscarFactura');
    const btnDescargarFacturaPDF = document.getElementById('btnDescargarFacturaPDF');
    const btnEliminarFactura = document.getElementById('btnEliminarFactura');

    const inputNumFactura = document.getElementById('numFactura');
    const inputNombre = document.getElementById('nombrePacienteFac');
    const inputDoc = document.getElementById('docPacienteFac');
    const spanSede = document.getElementById('infoSedeFactura');
    const inputDireccion = document.getElementById('dirPacienteFac');
    const inputTelefono = document.getElementById('telPacienteFac');
    const inputCorreo = document.getElementById('emailPacienteFac');
    const selectMetodoPago = document.getElementById('metodoPago');

    // Estado de factura consultada/en edición
    let facturaCargada = null;
    let modoEdicion = false;
    let credencialesAdminValidadas = null;

    // 1. Cargar datos si viene de una Orden Virtual reciente
    const nombre = localStorage.getItem('rado_nombre') || 'Paciente no seleccionado';
    const documento = localStorage.getItem('rado_documento') || 'N/A';
    const direccion = localStorage.getItem('rado_direccion') || '';
    const telefono = localStorage.getItem('rado_telefono') || '';
    const correo = localStorage.getItem('rado_correo') || '';
    const idOrden = localStorage.getItem('rado_ultima_orden_id');
    const estudiosJson = localStorage.getItem('rado_estudios_orden_json');
    const sedeNombre = localStorage.getItem('rado_sede_nombre') || 'Sede Principal';

    if (inputNombre) inputNombre.value = nombre;
    if (inputDoc) inputDoc.value = documento;
    if (inputDireccion) inputDireccion.value = direccion;
    if (inputTelefono) inputTelefono.value = telefono;
    if (inputCorreo) inputCorreo.value = correo;
    if (inputNumFactura && idOrden) {
    inputNumFactura.value = "FAC-" + String(idOrden).padStart(4, '0');

    // Consulta en el backend el consecutivo exacto que asignará la tabla factura
    fetch(`${API_FACT}/siguiente-numero`)
        .then(res => res.ok ? res.json() : null)
        .then(data => {
            if (data && data.siguienteNumero && !facturaCargada) {
                inputNumFactura.value = data.siguienteNumero;
            }
        })
        .catch(() => {});
}
    if (spanSede) spanSede.textContent = "Sede: " + sedeNombre;

    if (estudiosJson) {
        const estudios = JSON.parse(estudiosJson);
        tablaEstudios.innerHTML = '';
        estudios.forEach(est => {
            const observacionTexto = est.observacion ? est.observacion : 'N/A';
            tablaEstudios.innerHTML += `
                <tr data-idestudio="${est.idEstudio}" data-observacion="${est.observacion}">
                    <td class="small fw-bold">${est.nombre}</td>
                    <td class="small text-muted">${observacionTexto}</td>
                    <td>
                        <input type="number" class="form-control form-control-sm text-end input-precio fw-bold text-primary" placeholder="Ej: 25000" min="0">
                    </td>
                </tr>
            `;
        });
    }

    function calcularTotal() {
        let total = 0;
        document.querySelectorAll('.input-precio').forEach(input => {
            total += parseFloat(input.value) || 0;
        });
        const formater = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 0 });
        totalInput.value = formater.format(total);
        totalInput.dataset.valorReal = total;
    }

    tablaEstudios.addEventListener('input', function(e) {
        if (e.target.classList.contains('input-precio')) calcularTotal();
    });

    // Función auxiliar: Verificar Rol Administrativo + Contraseña
    async function solicitarAutorizacionAdmin(accionTexto) {
        const rolActual = (localStorage.getItem('rado_rol') || '').toUpperCase();
        const usuarioActual = localStorage.getItem('rado_usuario_nombre') || '';

        if (!rolActual.includes('ADMIN')) {
            await Swal.fire({
                icon: 'error',
                title: 'Acceso Restringido',
                text: `Solo un usuario con rol administrativo puede ${accionTexto}.`,
                confirmButtonColor: '#2D89EF'
            });
            return null;
        }

        const { value: password } = await Swal.fire({
            title: 'Autorización Administrativa',
            text: `Ingrese su contraseña (${usuarioActual}) para ${accionTexto}:`,
            input: 'password',
            inputPlaceholder: 'Contraseña del administrador',
            showCancelButton: true,
            confirmButtonText: 'Autorizar',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#2D89EF',
            inputValidator: (val) => {
                if (!val) return 'Debe ingresar su contraseña.';
            }
        });

        if (!password) return null;

        try {
            const resp = await fetch(`${API_FACT}/validar-admin`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nombreUsuario: usuarioActual, password })
            });

            if (!resp.ok) {
                await Swal.fire({
                    icon: 'error',
                    title: 'Contraseña Incorrecta',
                    text: 'No se pudo verificar la autorización administrativa.',
                    confirmButtonColor: '#2D89EF'
                });
                return null;
            }
            return { nombreUsuario: usuarioActual, password };
        } catch (err) {
            await Swal.fire({ icon: 'error', title: 'Error de conexión', text: 'No se pudo validar con el servidor.' });
            return null;
        }
    }

    // =========================================================
    // 2. BUSCAR FACTURA POR NÚMERO (Reemplaza "Enviar")
    // =========================================================
    if (btnBuscarFactura) {
        btnBuscarFactura.addEventListener('click', async function() {
            const { value: numBuscar } = await Swal.fire({
                title: 'Buscar Factura',
                input: 'text',
                inputLabel: 'Ingrese el número de factura (Ej: FAC-0001 o 1)',
                inputPlaceholder: 'Número de factura...',
                showCancelButton: true,
                confirmButtonText: 'Buscar',
                cancelButtonText: 'Cancelar',
                confirmButtonColor: '#2D89EF',
                inputValidator: (val) => {
                    if (!val || !val.trim()) return 'Digite un número de factura válido.';
                }
            });

            if (!numBuscar) return;

            try {
                const resp = await fetch(`${API_FACT}/buscar/${encodeURIComponent(numBuscar.trim())}`);
                if (!resp.ok) {
                    const msg = await resp.text();
                    return Swal.fire({ icon: 'warning', title: 'No encontrada', text: msg, confirmButtonColor: '#2D89EF' });
                }

                const data = await resp.json();
                facturaCargada = data;
                modoEdicion = false;
                credencialesAdminValidadas = null;

                // Bloquear número de factura hasta que pulse Editar
                inputNumFactura.setAttribute('readonly', true);
                inputNumFactura.classList.add('bg-light', 'text-danger');
                inputNumFactura.classList.remove('border-warning', 'bg-white');

                inputNumFactura.value = data.numero_factura || `FAC-${String(data.id_factura).padStart(4, '0')}`;
                inputNombre.value = data.nombre_paciente || 'No registrado';
                inputDoc.value = data.documento_paciente || 'N/A';
                inputDireccion.value = data.direccion_paciente || 'No registrada';
                inputTelefono.value = data.telefono_paciente || 'No registrado';
                inputCorreo.value = data.email_paciente || 'No registrado';
                if (spanSede) spanSede.textContent = "Sede: " + (data.nombre_sede || sedeNombre);

                if (data.metodo_pago) {
                    selectMetodoPago.value = data.metodo_pago.toLowerCase();
                }

                const totalVal = parseFloat(data.total_factura) || 0;
                totalInput.value = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 0 }).format(totalVal);
                totalInput.dataset.valorReal = totalVal;

                // Pintar estudios facturados
                tablaEstudios.innerHTML = '';
                const detalles = data.detalles || [];
                if (detalles.length === 0) {
                    tablaEstudios.innerHTML = '<tr><td colspan="3" class="text-center text-muted small">Sin estudios detallados</td></tr>';
                } else {
                    detalles.forEach(det => {
                        const sub = parseFloat(det.subtotal) || 0;
                        tablaEstudios.innerHTML += `
                            <tr>
                                <td class="small fw-bold">${det.nombre_estudio}</td>
                                <td class="small text-muted">${det.observacion || 'N/A'}</td>
                                <td class="text-end small fw-bold text-primary">$ ${sub.toLocaleString('es-CO')}</td>
                            </tr>
                        `;
                    });
                }

                Swal.fire({
                    icon: 'success',
                    title: 'Factura Cargada',
                    text: `Mostrando factura ${inputNumFactura.value}`,
                    timer: 1500,
                    showConfirmButton: false
                });

            } catch (error) {
                console.error(error);
                Swal.fire({ icon: 'error', title: 'Error', text: 'Error de conexión al buscar la factura.' });
            }
        });
    }

    // =========================================================
    // 3. EDITAR NÚMERO DE FACTURA (SOLO ROL ADMINISTRATIVO)
    // =========================================================
    if (btnEditarFactura) {
        btnEditarFactura.addEventListener('click', async function() {
            if (!facturaCargada || !facturaCargada.id_factura) {
                return Swal.fire({
                    icon: 'info',
                    title: 'Busque una factura primero',
                    text: 'Use el botón "Buscar" para cargar la factura que desea editar.',
                    confirmButtonColor: '#2D89EF'
                });
            }

            const auth = await solicitarAutorizacionAdmin('editar el número de factura');
            if (!auth) return;

            credencialesAdminValidadas = auth;
            modoEdicion = true;

            // Desbloquear SOLO el campo Número de Factura
            inputNumFactura.removeAttribute('readonly');
            inputNumFactura.classList.remove('bg-light', 'text-danger');
            inputNumFactura.classList.add('bg-white', 'border-warning', 'text-dark');
            inputNumFactura.focus();
            inputNumFactura.select();

            Swal.fire({
                icon: 'info',
                title: 'Edición Habilitada',
                text: 'Modifique el Número de Factura y haga clic en "Guardar" para confirmar el cambio.',
                confirmButtonColor: '#2D89EF'
            });
        });
    }

    // =========================================================
    // 4. GUARDAR (NUEVA FACTURA O ACTUALIZACIÓN DE EDICIÓN)
    // =========================================================
    if (btnGuardarFactura) {
        btnGuardarFactura.addEventListener('click', async function() {
            // CASO A: Guardar edición del número de factura existente
            if (modoEdicion && facturaCargada) {
                const nuevoNumero = inputNumFactura.value.trim();
                if (!nuevoNumero) {
                    return Swal.fire({ icon: 'warning', title: 'Campo vacío', text: 'El número de factura no puede estar vacío.' });
                }

                try {
                    const resp = await fetch(`${API_FACT}/editar/${facturaCargada.id_factura}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            numeroFactura: nuevoNumero,
                            metodoPago: selectMetodoPago.value,
                            nombreUsuario: credencialesAdminValidadas.nombreUsuario,
                            password: credencialesAdminValidadas.password
                        })
                    });

                    if (!resp.ok) {
                        const errText = await resp.text();
                        return Swal.fire({ icon: 'error', title: 'No se pudo actualizar', text: errText });
                    }

                    const resData = await resp.json();
                    facturaCargada.numero_factura = resData.numeroFactura;
                    facturaCargada.metodo_pago = selectMetodoPago.value;
                    modoEdicion = false;

                    inputNumFactura.setAttribute('readonly', true);
                    inputNumFactura.classList.add('bg-light', 'text-danger');
                    inputNumFactura.classList.remove('border-warning', 'bg-white');

                    return Swal.fire({
                        icon: 'success',
                        title: '¡Factura Actualizada!',
                        text: `Nuevo número guardado: ${resData.numeroFactura}`,
                        confirmButtonColor: '#2D89EF'
                    });
                } catch (err) {
                    return Swal.fire({ icon: 'error', title: 'Error de conexión', text: 'No se pudo guardar el cambio.' });
                }
            }

            // CASO B: Crear y cobrar una factura nueva desde Orden Virtual
            if (!idOrden) {
                return Swal.fire({ icon: 'warning', title: 'Sin Orden Activa', text: 'Vaya a "Orden Virtual" y genere una primero.', confirmButtonColor: '#2D89EF' });
            }

            const metodoPago = selectMetodoPago.value;
            if (!metodoPago) {
                return Swal.fire({ icon: 'warning', title: 'Falta Método de Pago', text: 'Seleccione un Método de Pago antes de guardar.', confirmButtonColor: '#2D89EF' });
            }

            const totalFactura = parseFloat(totalInput.dataset.valorReal) || 0;
            if (totalFactura <= 0) {
                return Swal.fire({ icon: 'warning', title: 'Total en Cero', text: 'Asigne precios válidos a los estudios.', confirmButtonColor: '#2D89EF' });
            }

            const detallesDTO = [];
            tablaEstudios.querySelectorAll('tr').forEach(fila => {
                const idEst = fila.dataset.idestudio;
                const obs = fila.dataset.observacion;
                const inputPrecio = fila.querySelector('.input-precio');
                const subtotal = inputPrecio ? (parseFloat(inputPrecio.value) || 0) : 0;

                if (subtotal > 0) {
                    detallesDTO.push({
                        idEstudio: parseInt(idEst),
                        cantidad: 1,
                        subtotal: subtotal,
                        observacion: obs === 'undefined' ? '' : obs
                    });
                }
            });

            if (detallesDTO.length === 0) {
                return Swal.fire({ icon: 'warning', title: 'Precios Inválidos', text: 'Debe asignar un precio válido a los estudios.', confirmButtonColor: '#2D89EF' });
            }

            try {
                const response = await fetch(`${API_FACT}/cobrar`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        idOrden: parseInt(idOrden),
                        totalFactura: totalFactura,
                        metodoPago: metodoPago,
                        detalles: detallesDTO
                    })
                });

                if (response.status === 201) {
                    const creada = await response.json();
                    await Swal.fire({
                        title: '¡Factura Generada!',
                        text: `Factura ${creada.numeroFactura || ''} cobrada con éxito.`,
                        icon: 'success',
                        confirmButtonColor: '#2D89EF'
                    });

                    localStorage.removeItem('rado_ultima_orden_id');
                    localStorage.removeItem('rado_estudios_orden_json');
                    localStorage.removeItem('rado_direccion');
                    localStorage.removeItem('rado_telefono');
                    localStorage.removeItem('rado_correo');
                    window.location.href = "dashboard.html";
                } else {
                    const errorMsg = await response.text();
                    Swal.fire({ icon: 'error', title: 'Error al facturar', text: errorMsg, confirmButtonColor: '#2D89EF' });
                }
            } catch (error) {
                console.error("Error crítico:", error);
                Swal.fire({ icon: 'error', title: 'Error de conexión', text: 'No se pudo conectar con el servidor backend.' });
            }
        });
    }

    // =========================================================
    // 5. ELIMINAR FACTURA (SOLO ROL ADMINISTRATIVO)
    // =========================================================
    if (btnEliminarFactura) {
        btnEliminarFactura.addEventListener('click', async function() {
            if (!facturaCargada || !facturaCargada.id_factura) {
                return Swal.fire({
                    icon: 'info',
                    title: 'Busque una factura primero',
                    text: 'Use el botón "Buscar" para cargar la factura que desea eliminar.',
                    confirmButtonColor: '#2D89EF'
                });
            }

            const auth = await solicitarAutorizacionAdmin(`eliminar la factura ${inputNumFactura.value}`);
            if (!auth) return;

            const confirmacion = await Swal.fire({
                title: `¿Eliminar factura ${inputNumFactura.value}?`,
                text: 'Esta acción borrará permanentemente la factura del sistema.',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#d33',
                cancelButtonColor: '#6c757d',
                confirmButtonText: 'Sí, eliminar',
                cancelButtonText: 'Cancelar'
            });

            if (!confirmacion.isConfirmed) return;

            try {
                const resp = await fetch(`${API_FACT}/eliminar/${facturaCargada.id_factura}`, {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(auth)
                });

                if (!resp.ok) {
                    const msg = await resp.text();
                    return Swal.fire({ icon: 'error', title: 'No se pudo eliminar', text: msg });
                }

                await Swal.fire({
                    icon: 'success',
                    title: 'Factura Eliminada',
                    text: 'El registro fue eliminado correctamente.',
                    confirmButtonColor: '#2D89EF'
                });
                window.location.reload();
            } catch (err) {
                Swal.fire({ icon: 'error', title: 'Error de conexión', text: 'No se pudo comunicar con el servidor.' });
            }
        });
    }

    // =========================================================
    // 6. DESCARGAR FACTURA EN PDF (Reemplaza "Cargar")
    // =========================================================
    if (btnDescargarFacturaPDF) {
        btnDescargarFacturaPDF.addEventListener('click', function() {
            if (!facturaCargada && !idOrden) {
                return Swal.fire({
                    icon: 'info',
                    title: 'Sin datos para exportar',
                    text: 'Busque primero una factura con el botón "Buscar".',
                    confirmButtonColor: '#2D89EF'
                });
            }

            const { jsPDF } = window.jspdf;
            const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });

            const numFac = inputNumFactura.value || 'FAC-000';
            const pacNombre = inputNombre.value || 'N/A';
            const pacDoc = inputDoc.value || 'N/A';
            const pacDir = inputDireccion.value || 'No registrada';
            const pacTel = inputTelefono.value || 'No registrado';
            const pacEmail = inputCorreo.value || 'No registrado';
            const sedeTxt = spanSede ? spanSede.textContent.replace('Sede:', '').trim() : 'Principal';
            const metodoTxt = selectMetodoPago.options[selectMetodoPago.selectedIndex]?.text || 'N/A';
            const totalTxt = totalInput.value || '0';
            const fechaTxt = facturaCargada?.fecha_factura
                ? new Date(facturaCargada.fecha_factura).toLocaleDateString('es-CO')
                : new Date().toLocaleDateString('es-CO');

            // Encabezado corporativo
            doc.setFillColor(13, 71, 161);
            doc.rect(0, 0, 216, 28, 'F');
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(15);
            doc.setFont('helvetica', 'bold');
            doc.text('CLÍNICA INTEGRAL RADO S.A.S', 14, 12);
            doc.setFontSize(9.5);
            doc.setFont('helvetica', 'normal');
            doc.text('NIT: 900.123.456-7  |  Resolución DIAN N° 18764005551234', 14, 18);
            doc.text(`FACTURA ELECTRÓNICA: ${numFac}  |  Fecha: ${fechaTxt}`, 14, 24);

            // Datos del Paciente y Pago
            doc.setTextColor(33, 37, 41);
            doc.setFontSize(10);
            doc.setFont('helvetica', 'bold');
            doc.text('DATOS DEL PACIENTE', 14, 38);
            doc.text('INFORMACIÓN DE PAGO', 120, 38);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            doc.text(`Nombre: ${pacNombre}`, 14, 44);
            doc.text(`Documento: ${pacDoc}`, 14, 50);
            doc.text(`Dirección: ${pacDir}`, 14, 56);
            doc.text(`Teléfono: ${pacTel}  |  Email: ${pacEmail}`, 14, 62);

            doc.text(`Sede: ${sedeTxt}`, 120, 44);
            doc.text(`Método de Pago: ${metodoTxt}`, 120, 50);
            doc.setFont('helvetica', 'bold');
            doc.text(`TOTAL PAGADO: $ ${totalTxt}`, 120, 56);

            // Tabla de estudios cobrados
            const filas = [];
            if (facturaCargada && facturaCargada.detalles) {
                facturaCargada.detalles.forEach((d, idx) => {
                    filas.push([
                        idx + 1,
                        d.codigo_cups || 'N/A',
                        d.nombre_estudio,
                        d.observacion || 'Sin observaciones',
                        `$ ${(parseFloat(d.subtotal) || 0).toLocaleString('es-CO')}`
                    ]);
                });
            } else {
                tablaEstudios.querySelectorAll('tr').forEach((tr, idx) => {
                    const tds = tr.querySelectorAll('td');
                    if (tds.length >= 3) {
                        const inputP = tds[2].querySelector('input');
                        const val = inputP ? (parseFloat(inputP.value) || 0) : 0;
                        filas.push([idx + 1, 'N/A', tds[0].textContent.trim(), tds[1].textContent.trim(), `$ ${val.toLocaleString('es-CO')}`]);
                    }
                });
            }

            doc.autoTable({
                startY: 70,
                head: [['#', 'CUPS', 'Estudio Radiológico', 'Observación', 'Subtotal']],
                body: filas,
                theme: 'grid',
                headStyles: { fillColor: [13, 71, 161], textColor: 255, fontStyle: 'bold' },
                styles: { fontSize: 8.5, cellPadding: 3 },
                columnStyles: {
                    0: { cellWidth: 10, halign: 'center' },
                    1: { cellWidth: 22, halign: 'center' },
                    2: { cellWidth: 72 },
                    3: { cellWidth: 54 },
                    4: { cellWidth: 30, halign: 'right' }
                },
                margin: { left: 14, right: 14 }
            });

            const finalY = doc.lastAutoTable.finalY + 12;
            doc.setFontSize(10);
            doc.setFont('helvetica', 'bold');
            doc.text(`TOTAL FACTURA: $ ${totalTxt} COP`, 202, finalY, { align: 'right' });

            doc.save(`Factura_RADO_${numFac}.pdf`);
        });
    }
});

// =====================================================================
// GRÁFICO DINÁMICO DE PACIENTES ATENDIDOS (CHART.JS)
// =====================================================================
document.addEventListener("DOMContentLoaded", function() {
    const ctx = document.getElementById('graficoPacientes');
    
    if (ctx) {
        // 1. Calcular dinámicamente los nombres de los últimos 7 días
        const diasSemana = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
        const etiquetasDias = [];
        
        for (let i = 6; i >= 0; i--) {
            const fecha = new Date();
            fecha.setDate(fecha.getDate() - i);
            etiquetasDias.push(diasSemana[fecha.getDay()]);
        }

        // 2. Iniciar la gráfica con las etiquetas calculadas
        new Chart(ctx, {
            type: 'line',
            data: {
                labels: etiquetasDias, // <-- Se inyectan los días dinámicos aquí
                datasets: [{
                    label: 'Pacientes',
                    data: [], // <-- Nace vacío, el fetch de Spring Boot lo llenará
                    borderColor: '#2D89EF', 
                    backgroundColor: 'rgba(45, 137, 239, 0.15)', 
                    borderWidth: 3,
                    pointBackgroundColor: '#ffffff',
                    pointBorderColor: '#2D89EF',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    fill: true, 
                    tension: 0.4 
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }, 
                    tooltip: {
                        backgroundColor: '#2D89EF',
                        titleFont: { family: 'Poppins', size: 13 },
                        bodyFont: { family: 'Poppins', size: 14, weight: 'bold' },
                        padding: 12,
                        displayColors: false, 
                        callbacks: {
                            label: function(context) {
                                return context.parsed.y + ' atendidos';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            drawBorder: false,
                            color: '#f0f0f0', 
                        },
                        ticks: {
                            font: { family: 'Poppins', size: 11 },
                            color: '#a0a0a0',
                            stepSize: 1
                        }
                    },
                    x: {
                        grid: { display: false }, 
                        ticks: {
                            font: { family: 'Poppins', size: 12 },
                            color: '#6c757d'
                        }
                    }
                }
            }
        });
    }
});

// =====================================================================
// FUNCIÓN PARA CERRAR SESIÓN DE FORMA SEGURA
// =====================================================================
function cerrarSesion() {
    // Borramos toda la memoria de seguridad del navegador
    localStorage.removeItem('rado_rol');
    localStorage.removeItem('rado_usuario_nombre');
    
    // Lo enviamos al login
    window.location.href = "index.html";
}

// =====================================================================
// MÓDULO DE GENERACIÓN DE REPORTES Y EXPORTACIÓN A EXCEL
// =====================================================================
document.addEventListener("DOMContentLoaded", function() {
    const btnPrevisualizar = document.getElementById('btnPrevisualizar');
    const btnExportar = document.getElementById('btnExportar');
    
    // Verificamos si estamos en la página de reportes
    if (btnPrevisualizar) {
        const selectTipo = document.getElementById('tipoReporte');
        const inputInicio = document.getElementById('fechaInicio');
        const inputFin = document.getElementById('fechaFin');
        
        const estadoVacio = document.getElementById('estadoVacio');
        const tablaResultados = document.getElementById('tablaResultados');
        const cabeceraReporte = document.getElementById('cabeceraReporte');
        const cuerpoReporte = document.getElementById('cuerpoReporte');
        const contadorRegistros = document.getElementById('contadorRegistros');

        // 1. LÓGICA DE PREVISUALIZAR
        btnPrevisualizar.addEventListener('click', async function() {
            const tipo = selectTipo.value;
            const fechaInicio = inputInicio.value;
            const fechaFin = inputFin.value;

            // Validación 1: Campos vacíos con SweetAlert2
            if (!tipo || !fechaInicio || !fechaFin) {
                return Swal.fire({
                    icon: 'warning',
                    title: 'Faltan Filtros',
                    text: 'Por favor, seleccione el tipo de reporte y el rango completo de fechas.',
                    confirmButtonColor: '#2D89EF'
                });
            }

            // Validación 2: EL ESCUDO CONTRA FECHAS INVERTIDAS con SweetAlert2
            if (fechaInicio > fechaFin) {
                return Swal.fire({
                    icon: 'error',
                    title: 'Rango Inválido',
                    text: 'La Fecha de Inicio no puede ser mayor que la Fecha Final.',
                    confirmButtonColor: '#2D89EF'
                });
            }

            // Ocultamos el estado vacío y preparamos la tabla
            estadoVacio.style.display = 'none';
            tablaResultados.style.display = 'block';
            btnExportar.style.display = 'none'; // Se oculta hasta que carguen los datos
            
            cabeceraReporte.innerHTML = '';
            cuerpoReporte.innerHTML = '<tr><td colspan="10" class="text-center py-5"><div class="spinner-border text-primary" role="status"></div><p class="mt-2 text-muted">Consultando la base de datos...</p></td></tr>';
            contadorRegistros.innerHTML = '';

            try {
                // LLAMADA REAL A LA API DE SPRING BOOT
                const response = await fetch(`https://proyecto-rado.onrender.com/api/reportes/${tipo}?inicio=${fechaInicio}&fin=${fechaFin}`);
                
                if (!response.ok) throw new Error("Error en el servidor");
                
                const datosReales = await response.json();

                // DIBUJAR LAS TABLAS CON LOS DATOS DE MYSQL
                if (tipo === 'consolidado') {
                    dibujarTablaConsolidado(datosReales);
                } else if (tipo === 'facturacion') {
                    dibujarTablaFacturacion(datosReales);
                }

                // MOSTRAR BOTÓN EXPORTAR SI HAY DATOS
                if (datosReales.length > 0) {
                    btnExportar.style.display = 'inline-flex';
                    contadorRegistros.innerHTML = `Mostrando <strong>${datosReales.length}</strong> registros encontrados.`;
                } else {
                    cuerpoReporte.innerHTML = '<tr><td colspan="10" class="text-center py-4 text-muted">No se encontraron registros en este rango de fechas.</td></tr>';
                }

            } catch (error) {
                console.error("Error al cargar el reporte:", error);
                cuerpoReporte.innerHTML = '<tr><td colspan="10" class="text-center text-danger fw-bold py-4">Error de conexión con el servidor.</td></tr>';
                
                // Alerta elegante de error de red
                Swal.fire({
                    icon: 'error',
                    title: 'Error de Conexión',
                    text: 'No se pudo conectar con el servidor para generar el reporte.',
                    confirmButtonColor: '#2D89EF'
                });
            }
            
        });

        // 2. LÓGICA DE EXPORTAR A EXCEL (SheetJS)
        btnExportar.addEventListener('click', function() {
            const tablaElement = document.getElementById('tablaReporteFinal');
            
            // Convertimos la tabla HTML a un libro de Excel
            const workbook = XLSX.utils.table_to_book(tablaElement, { sheet: "Reporte" });
            
            // Generamos el nombre del archivo dinámico
            const nombreReporte = selectTipo.options[selectTipo.selectedIndex].text.replace(/ /g, '_');
            const fechaTxt = inputInicio.value.replace(/-/g, '');
            const nombreArchivo = `RADO_${nombreReporte}_${fechaTxt}.xlsx`;
            
            // Forzamos la descarga
            XLSX.writeFile(workbook, nombreArchivo);
            
            // Notificación sutil de éxito en la descarga
            Swal.fire({
                icon: 'success',
                title: '¡Exportado con Éxito!',
                text: `El archivo Excel ha sido descargado.`,
                confirmButtonColor: '#2D89EF',
                timer: 3000,
                timerProgressBar: true
            });
        });

        // ==========================================
        // FUNCIONES DIBUJANTES DE TABLAS
        // ==========================================
        const formater = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 });

        function dibujarTablaConsolidado(datos) {
            cabeceraReporte.innerHTML = `
                <tr>
                    <th>Sede</th>
                    <th>Método de Pago</th>
                    <th class="text-end">Valor Total Agrupado</th>
                </tr>`;
            
            cuerpoReporte.innerHTML = '';
            datos.forEach(d => {
                cuerpoReporte.innerHTML += `
                    <tr>
                        <td class="fw-bold text-dark"><i class="bi bi-geo-alt text-primary me-1"></i> ${d.sede}</td>
                        <td><span class="badge bg-secondary bg-opacity-10 text-secondary border">${d.metodoPago || 'NO REGISTRA'}</span></td>
                        <!-- Aquí agregamos data-v y data-t para que exporte el número limpio a Excel -->
                        <td class="text-end text-success fw-bold" data-v="${d.total}" data-t="n">${formater.format(d.total)}</td>
                    </tr>`;
            });
        }

        function dibujarTablaFacturacion(datos) {
            cabeceraReporte.innerHTML = `
                <tr>
                    <th>Fecha</th>
                    <th>Documento</th>
                    <th>Nombre Paciente</th>
                    <th>Convenio</th>
                    <th>Referido Por</th>
                    <th>Factura</th>
                    <th>Descripción</th>
                    <th>Método Pago</th>
                    <th>Sede</th>
                    <th class="text-end">Valor</th>
                </tr>`;
            
            cuerpoReporte.innerHTML = '';
            datos.forEach(d => {
                cuerpoReporte.innerHTML += `
                    <tr>
                        <td class="text-muted">${d.fecha}</td>
                        <td class="text-muted">${d.idPaciente}</td>
                        <td class="fw-bold">${d.nombre}</td>
                        <td>${d.convenio}</td>
                        <td class="fst-italic text-muted">${d.referido || 'No Registra'}</td>
                        <td class="font-monospace text-primary fw-bold">${d.factura}</td>
                        <td class="small">${d.descripcion}</td>
                        <td>${d.metodoPago || 'NO REGISTRA'}</td>
                        <td>${d.sede}</td>
                        <!-- Aquí agregamos data-v y data-t para que exporte el número limpio a Excel -->
                        <td class="text-end text-success fw-bold" data-v="${d.valor}" data-t="n">${formater.format(d.valor)}</td>
                    </tr>`;
            });
        }
    }
});


// =====================================================================
// GENERACION DE ORDEN VIRTUAL PDF
// =====================================================================

function descargarOrdenPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });

    // 1. Leer datos que ya cargaste en el modal y localStorage
    const ordenId = document.getElementById('modalOrdenId')?.textContent.trim() || 'ORD-000';
    const nombre = document.getElementById('modalPacienteNombre')?.textContent.trim() || 'N/A';
    const docPaciente = document.getElementById('modalPacienteDoc')?.textContent.trim() || '0000';
    const fecNac = document.getElementById('modalPacienteFecNac')?.textContent.trim() || 'N/A';
    const edad = document.getElementById('modalPacienteEdad')?.textContent.trim() || '';
    const odontologo = document.getElementById('modalOdontologo')?.textContent.trim() || 'N/A';
    const correo = document.getElementById('modalCorreoOdonto')?.textContent.trim() || 'N/A';
    const formato = document.getElementById('modalFormato')?.textContent.trim() || 'N/A';
    const fechaOrden = document.getElementById('modalFecha')?.textContent.trim() || '';

    const estudios = JSON.parse(localStorage.getItem('rado_estudios_orden_json') || '[]');

    // 2. Encabezado corporativo
    doc.setFillColor(13, 71, 161); // Azul RADO
    doc.rect(0, 0, 216, 26, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('CLÍNICA INTEGRAL RADO S.A.S', 14, 12);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Orden de Servicio Radiológico  |  ${ordenId}`, 14, 19);

    // 3. Bloque de datos del paciente y remisión
    doc.setTextColor(33, 37, 41);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('DATOS DEL PACIENTE', 14, 36);
    doc.text('DATOS DE REMISIÓN', 115, 36);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(`Nombre: ${nombre}`, 14, 43);
    doc.text(`Documento: ${docPaciente}`, 14, 49);
    doc.text(`F. Nacimiento: ${fecNac} (${edad} años)`, 14, 55);

    doc.text(`Odontólogo: ${odontologo}`, 115, 43);
    doc.text(`Correo: ${correo}`, 115, 49);
    doc.text(`Formato: ${formato}  |  Fecha: ${fechaOrden}`, 115, 55);

    // 4. Tabla automática multipágina de estudios
    const filas = estudios.map((est, index) => [
        index + 1,
        est.nombre || '',
        est.observacion || 'Sin observaciones'
    ]);

    doc.autoTable({
        startY: 64,
        head: [['#', 'Estudio Radiológico Solicitado', 'Observaciones']],
        body: filas,
        theme: 'grid',
        headStyles: { fillColor: [13, 71, 161], textColor: 255, fontStyle: 'bold' },
        styles: { fontSize: 9, cellPadding: 3 },
        columnStyles: {
            0: { cellWidth: 12, halign: 'center' },
            1: { cellWidth: 95 },
            2: { cellWidth: 81 }
        },
        margin: { left: 14, right: 14 }
    });

    // 5. Firma del profesional al final de la última tabla (salta de hoja si no cabe)
    let finalY = doc.lastAutoTable.finalY + 25;
    if (finalY > 255) {
        doc.addPage();
        finalY = 35;
    }
    doc.setDrawColor(100);
    doc.line(68, finalY, 148, finalY);
    doc.setFontSize(9);
    doc.text('Firma del Profesional', 108, finalY + 5, { align: 'center' });

    // 6. Descarga directa con el documento del paciente
    doc.save(`Orden_RADO_${docPaciente}.pdf`);
}