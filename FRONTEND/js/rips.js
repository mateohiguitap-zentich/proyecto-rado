// =====================================================================
// MÓDULO DE GENERACIÓN DE RIPS (PROTOTIPO FRONTEND - RESOLUCIÓN 2275)
// =====================================================================
document.addEventListener("DOMContentLoaded", function () {
    const btnConsultar = document.getElementById("btnConsultarRips");
    const btnVerJson = document.getElementById("btnVerJsonRips");
    const btnDescargar = document.getElementById("btnDescargarRips");
    const btnCopiarJson = document.getElementById("btnCopiarJsonRips");

    const inputInicio = document.getElementById("ripsFechaInicio");
    const inputFin = document.getElementById("ripsFechaFin");
    const selectSede = document.getElementById("ripsSede");

    const tablaCuerpo = document.getElementById("tablaCuerpoRips");
    const checkTodos = document.getElementById("checkTodosRips");
    const contadorBadge = document.getElementById("contadorSeleccionRips");
    const contenedorPreview = document.getElementById("contenedorPreviewJson");
    const visorJson = document.getElementById("visorJsonRips");

    if (!btnConsultar) return;

    // 1. Inicializar fechas (primer día del mes hasta hoy) y sede activa
    const hoy = new Date();
    const primerDia = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    inputInicio.value = primerDia.toISOString().split("T")[0];
    inputFin.value = hoy.toISOString().split("T")[0];

    const sedeGuardada = localStorage.getItem("rado_sede_nombre");
    if (sedeGuardada) {
        for (const opt of selectSede.options) {
            if (sedeGuardada.toLowerCase().includes(opt.value.toLowerCase())) {
                selectSede.value = opt.value;
                break;
            }
        }
    }

    // Dataset de demostración homologado con códigos CUPS de radiología oral
    const registrosDemo = [
        {
            id: 1,
            factura: "FAC-0049",
            fecha: inputFin.value,
            tipoDoc: "CC",
            documento: "1037636164",
            paciente: "MATEO HIGUITA PATIÑO",
            cups: "870112",
            procedimiento: "RADIOGRAFÍA PANORÁMICA DE MAXILARES, SUPERIOR E INFERIOR",
            cie10: "K088",
            sede: "Rado Obelisco",
            valor: 45000
        },
        {
            id: 2,
            factura: "FAC-0050",
            fecha: inputFin.value,
            tipoDoc: "CC",
            documento: "43600362",
            paciente: "PAULA ANDREA PATIÑO DUQUE",
            cups: "870131",
            procedimiento: "TOMOGRAFÍA AXIAL COMPUTARIZADA DE MAXILARES (CONE BEAM)",
            cie10: "K021",
            sede: "Rado Centro",
            valor: 180000
        },
        {
            id: 3,
            factura: "FAC-0051",
            fecha: inputFin.value,
            tipoDoc: "CC",
            documento: "71789452",
            paciente: "CARLOS ANDRÉS RESTREPO GÓMEZ",
            cups: "870001",
            procedimiento: "RADIOGRAFÍA INTRAORAL PERIAPICAL MILIMETRADA",
            cie10: "K040",
            sede: "Rado Obelisco",
            valor: 25000
        },
        {
            id: 4,
            factura: "FAC-0052",
            fecha: inputFin.value,
            tipoDoc: "TI",
            documento: "1025884120",
            paciente: "SOFÍA VALENCIA JARAMILLO",
            cups: "870114",
            procedimiento: "RADIOGRAFÍA DE ARTICULACIÓN TEMPOROMANDIBULAR (ATM)",
            cie10: "K076",
            sede: "Rado Centro",
            valor: 65000
        }
    ];

    let registrosFiltrados = [];

    // 2. Consultar y renderizar registros
    btnConsultar.addEventListener("click", function () {
        if (!inputInicio.value || !inputFin.value) {
            return Swal.fire({
                icon: "warning",
                title: "Fechas requeridas",
                text: "Seleccione el rango de fechas para consultar.",
                confirmButtonColor: "#2D89EF"
            });
        }

        if (inputInicio.value > inputFin.value) {
            return Swal.fire({
                icon: "error",
                title: "Rango inválido",
                text: "La fecha inicial no puede ser mayor que la fecha final.",
                confirmButtonColor: "#2D89EF"
            });
        }

        const sedeFiltro = selectSede.value;
        registrosFiltrados = registrosDemo.filter(r =>
            sedeFiltro === "TODAS" || r.sede.toLowerCase() === sedeFiltro.toLowerCase()
        ).map(r => ({ ...r, fecha: inputFin.value }));

        renderizarTabla(registrosFiltrados);
    });

    function renderizarTabla(lista) {
        tablaCuerpo.innerHTML = "";
        contenedorPreview.classList.add("d-none");

        if (lista.length === 0) {
            tablaCuerpo.innerHTML = `<tr><td colspan="9" class="text-center text-muted py-4 small">No hay facturas para la sede seleccionada.</td></tr>`;
            checkTodos.disabled = true;
            actualizarEstadoSeleccion();
            return;
        }

        checkTodos.disabled = false;
        checkTodos.checked = true;

        lista.forEach(item => {
            tablaCuerpo.innerHTML += `
                <tr>
                    <td class="text-center">
                        <input type="checkbox" class="form-check-input check-item-rips" value="${item.id}" checked>
                    </td>
                    <td class="fw-bold text-primary small font-monospace">${item.factura}</td>
                    <td class="small text-muted">${item.fecha}</td>
                    <td class="small">${item.documento}</td>
                    <td class="small fw-bold">${item.paciente}</td>
                    <td class="text-center"><span class="badge bg-primary bg-opacity-10 text-primary border">${item.cups}</span></td>
                    <td class="small">${item.procedimiento}</td>
                    <td class="text-center small fw-bold text-secondary">${item.cie10}</td>
                    <td class="text-end fw-bold text-success small">$ ${item.valor.toLocaleString("es-CO")}</td>
                </tr>
            `;
        });

        actualizarEstadoSeleccion();
    }

    // 3. Control de selección de filas
    checkTodos.addEventListener("change", function () {
        document.querySelectorAll(".check-item-rips").forEach(cb => {
            cb.checked = checkTodos.checked;
        });
        actualizarEstadoSeleccion();
    });

    tablaCuerpo.addEventListener("change", function (e) {
        if (e.target.classList.contains("check-item-rips")) {
            const todos = document.querySelectorAll(".check-item-rips");
            const marcados = document.querySelectorAll(".check-item-rips:checked");
            checkTodos.checked = todos.length > 0 && todos.length === marcados.length;
            actualizarEstadoSeleccion();
        }
    });

    function obtenerSeleccionados() {
        const ids = Array.from(document.querySelectorAll(".check-item-rips:checked")).map(cb => parseInt(cb.value));
        return registrosFiltrados.filter(r => ids.includes(r.id));
    }

    function actualizarEstadoSeleccion() {
        const seleccionados = obtenerSeleccionados();
        contadorBadge.textContent = `${seleccionados.length} registro(s) seleccionado(s)`;
        const haySeleccion = seleccionados.length > 0;
        btnVerJson.disabled = !haySeleccion;
        btnDescargar.disabled = !haySeleccion;

        if (haySeleccion && !contenedorPreview.classList.contains("d-none")) {
            visorJson.textContent = JSON.stringify(construirPaqueteRips2275(seleccionados), null, 2);
        } else if (!haySeleccion) {
            contenedorPreview.classList.add("d-none");
        }
    }

    // 4. Construir JSON oficial Resolución 2275
    function construirPaqueteRips2275(seleccionados) {
        return {
            numDocumentoIdObligado: "900123456",
            numFactura: seleccionados.length === 1 ? seleccionados[0].factura : "LOTE-RADO-2026",
            tipoNota: null,
            numNota: null,
            usuarios: seleccionados.map((item, idx) => ({
                tipoDocumentoIdentificacion: item.tipoDoc,
                numDocumentoIdentificacion: item.documento,
                tipoUsuario: "04",
                fechaNacimiento: "1995-05-14",
                codSexo: "M",
                codPaisResidencia: "170",
                codMunicipioResidencia: "05001",
                codZonaTerritorialResidencia: "02",
                incapacidad: "NO",
                consecutivo: idx + 1,
                servicios: {
                    procedimientos: [
                        {
                            codPrestador: "050010999901",
                            fechaInicioAtencion: `${item.fecha} 09:30`,
                            idMIPRES: null,
                            numAutorizacion: item.factura,
                            codProcedimiento: item.cups,
                            viaIngresoServicioSalud: "01",
                            modalidadGrupoServicioTecSal: "01",
                            grupoServicios: "02",
                            codServicio: 325,
                            finalidadTecnologiaSalud: "15",
                            codDiagnosticoPrincipal: item.cie10,
                            codDiagnosticoRelacionado: null,
                            codComplicacion: null,
                            vrServicio: item.valor,
                            conceptoRecaudo: "05",
                            valorPagoModerador: 0,
                            numFEVPagoModerador: null,
                            consecutivo: 1
                        }
                    ]
                }
            }))
        };
    }

    // 5. Previsualizar y descargar archivo .JSON
    btnVerJson.addEventListener("click", function () {
        const seleccionados = obtenerSeleccionados();
        if (seleccionados.length === 0) return;
        visorJson.textContent = JSON.stringify(construirPaqueteRips2275(seleccionados), null, 2);
        contenedorPreview.classList.remove("d-none");
        contenedorPreview.scrollIntoView({ behavior: "smooth" });
    });

    btnCopiarJson.addEventListener("click", function () {
        navigator.clipboard.writeText(visorJson.textContent);
        Swal.fire({
            icon: "success",
            title: "JSON Copiado",
            text: "La estructura RIPS Resolución 2275 se copió al portapapeles.",
            timer: 1800,
            showConfirmButton: false
        });
    });

    btnDescargar.addEventListener("click", function () {
        const seleccionados = obtenerSeleccionados();
        if (seleccionados.length === 0) return;

        const paquete = construirPaqueteRips2275(seleccionados);
        const blob = new Blob([JSON.stringify(paquete, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);

        const a = document.createElement("a");
        const fechaNombre = inputFin.value.replace(/-/g, "");
        a.href = url;
        a.download = `RIPS_RADO_Res2275_${fechaNombre}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);

        Swal.fire({
            icon: "success",
            title: "¡Archivo RIPS Generado!",
            text: `Se descargó el paquete JSON con ${seleccionados.length} procedimiento(s) homologados.`,
            confirmButtonColor: "#2D89EF"
        });
    });
});