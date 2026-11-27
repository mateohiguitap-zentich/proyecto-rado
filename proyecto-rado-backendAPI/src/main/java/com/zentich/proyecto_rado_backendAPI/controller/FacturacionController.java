package com.zentich.proyecto_rado_backendAPI.controller;

import com.zentich.proyecto_rado_backendAPI.dto.FacturacionDTO;
import com.zentich.proyecto_rado_backendAPI.model.DetalleOrden;
import com.zentich.proyecto_rado_backendAPI.model.Factura;
import com.zentich.proyecto_rado_backendAPI.repository.DetalleOrdenRepository;
import com.zentich.proyecto_rado_backendAPI.repository.FacturaRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.sql.Timestamp;
import java.util.*;

@RestController
@RequestMapping("/api/facturacion")
@CrossOrigin(origins = {"https://zenthic-facturacion-rado.netlify.app", "http://127.0.0.1:5500", "http://localhost:5500"})
public class FacturacionController {

    @Autowired
    private FacturaRepository facturaRepository;

    @Autowired
    private DetalleOrdenRepository detalleOrdenRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // 1. CREAR Y COBRAR FACTURA NUEVA
    @PostMapping("/cobrar")
    @Transactional
    public ResponseEntity<?> generarFactura(@RequestBody FacturacionDTO payload) {
        try {
            Factura nuevaFactura = new Factura();
            nuevaFactura.setIdOrden(payload.getIdOrden());
            nuevaFactura.setTotalFactura(payload.getTotalFactura());
            nuevaFactura.setFechaFactura(new Timestamp(System.currentTimeMillis()));
            nuevaFactura.setMetodoPago(payload.getMetodoPago());

            Factura guardada = facturaRepository.save(nuevaFactura);

            String consecutivo = String.format("FAC-%04d", guardada.getIdFactura());
            guardada.setNumeroFactura(consecutivo);
            facturaRepository.save(guardada);

            if (payload.getDetalles() != null && !payload.getDetalles().isEmpty()) {
                for (FacturacionDTO.DetalleDTO item : payload.getDetalles()) {
                    DetalleOrden detalle = new DetalleOrden();
                    detalle.setIdOrden(payload.getIdOrden());
                    detalle.setIdEstudio(item.getIdEstudio());
                    detalle.setCantidad(item.getCantidad() != null ? item.getCantidad() : 1);
                    detalle.setSubtotal(item.getSubtotal());
                    detalle.setObservacion(item.getObservacion());
                    detalleOrdenRepository.save(detalle);
                }
            }

            return new ResponseEntity<>(Map.of(
                "mensaje", "Factura generada y cobrada con éxito",
                "idFactura", guardada.getIdFactura(),
                "numeroFactura", consecutivo
            ), HttpStatus.CREATED);

        } catch (Exception e) {
            return new ResponseEntity<>("Error al generar la factura: " + e.getMessage(), HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    // 2. CONSULTAR EL SIGUIENTE CONSECUTIVO DE FACTURA (FAC-XXXX)
    @GetMapping("/siguiente-numero")
    public ResponseEntity<?> obtenerSiguienteNumeroFactura() {
        try {
            Integer maxId = jdbcTemplate.queryForObject(
                "SELECT COALESCE(MAX(id_factura), 0) FROM factura",
                Integer.class
            );
            int siguiente = (maxId != null ? maxId : 0) + 1;
            String numeroFormateado = String.format("FAC-%04d", siguiente);
            return ResponseEntity.ok(Map.of("siguienteNumero", numeroFormateado));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error al calcular consecutivo: " + e.getMessage());
        }
    }

    // 3. BUSCAR FACTURA POR NÚMERO O ID (ADAPTABLE A COLUMNAS DE MYSQL)
 @GetMapping("/buscar/{criterio}")
 public ResponseEntity<?> buscarFactura(@PathVariable String criterio) {
     try {
         String clean = criterio.trim();
         String sqlFactura = """
             SELECT * FROM factura
             WHERE UPPER(numero_factura) = UPPER(?) OR CAST(id_factura AS CHAR) = ?
             LIMIT 1
         """;

         var resultados = jdbcTemplate.queryForList(sqlFactura, clean, clean);
         if (resultados.isEmpty()) {
             return ResponseEntity.status(HttpStatus.NOT_FOUND).body("No se encontró ninguna factura con ese número.");
         }

         var f = resultados.get(0);
         Map<String, Object> facturaData = new HashMap<>();
         facturaData.put("id_factura", f.get("id_factura"));
         facturaData.put("numero_factura", f.get("numero_factura"));
         facturaData.put("fecha_factura", f.get("fecha_factura"));
         facturaData.put("total_factura", f.get("total_factura"));
         facturaData.put("id_orden", f.get("id_orden"));
         facturaData.put("metodo_pago", f.get("metodo_pago"));

         Object idOrdenObj = f.get("id_orden");
         Object detalles = Collections.emptyList();

         if (idOrdenObj != null) {
             var ordenes = jdbcTemplate.queryForList("SELECT 1 WHERE 1 = 0");
             String[] tablasOrden = {"orden_servicio", "orden_servido", "orden"};
             String[] colsOrden = {"id_orden", "id_orden_servicio", "id_orden_servido"};

             for (String tabla : tablasOrden) {
                 for (String col : colsOrden) {
                     try {
                         var res = jdbcTemplate.queryForList("SELECT * FROM " + tabla + " WHERE " + col + " = ?", idOrdenObj);
                         if (!res.isEmpty()) {
                             ordenes = res;
                             break;
                         }
                     } catch (Exception ignored) {}
                 }
                 if (!ordenes.isEmpty()) break;
             }

             if (!ordenes.isEmpty()) {
                 var o = ordenes.get(0);
                 Object idPacienteObj = o.get("id_paciente");
                 Object idSedeObj = o.get("id_sede");

                 if (idPacienteObj != null) {
                     var pacientes = jdbcTemplate.queryForList("SELECT * FROM paciente WHERE id_paciente = ?", idPacienteObj);
                     if (!pacientes.isEmpty()) {
                         var p = pacientes.get(0);
                         facturaData.put("nombre_paciente", p.get("nombre_paciente") != null ? p.get("nombre_paciente") : p.get("nombre"));
                         facturaData.put("documento_paciente", p.get("documento_paciente") != null ? p.get("documento_paciente") : p.get("documento"));
                         facturaData.put("direccion_paciente", p.get("direccion_paciente") != null ? p.get("direccion_paciente") : p.get("direccion"));
                         facturaData.put("telefono_paciente", p.get("telefono_paciente") != null ? p.get("telefono_paciente") : p.get("telefono"));
                         Object correo = p.get("email_paciente") != null ? p.get("email_paciente") : (p.get("email") != null ? p.get("email") : p.get("correo"));
                         facturaData.put("email_paciente", correo);
                     }
                 }

                 if (idSedeObj != null) {
                     var sedes = jdbcTemplate.queryForList("SELECT * FROM sede WHERE id_sede = ?", idSedeObj);
                     if (!sedes.isEmpty()) {
                         var s = sedes.get(0);
                         facturaData.put("nombre_sede", s.get("nombre_sede") != null ? s.get("nombre_sede") : s.get("nombre"));
                     }
                 }
             }

             try {
                 String sqlDetalles = """
                     SELECT d.id_estudio, e.nombre AS nombre_estudio, e.codigo_cups,
                            d.cantidad, d.subtotal, d.observacion
                     FROM detalle_orden d
                     INNER JOIN estudio e ON d.id_estudio = e.id_estudio
                     WHERE d.id_orden = ?
                 """;
                 detalles = jdbcTemplate.queryForList(sqlDetalles, idOrdenObj);
             } catch (Exception ignored) {}
         }

         facturaData.put("detalles", detalles);
         return ResponseEntity.ok(facturaData);
     } catch (Exception e) {
         return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                 .body("Error al buscar factura: " + e.getMessage());
     }
 }

    // 4. VALIDAR CREDENCIALES DE USUARIO ADMINISTRADOR
    @PostMapping("/validar-admin")
    public ResponseEntity<?> validarAdministrador(@RequestBody Map<String, String> credenciales) {
        String nombreUsuario = credenciales.get("nombreUsuario");
        String password = credenciales.get("password");

        if (!esAdminValido(nombreUsuario, password)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Credenciales incorrectas o usuario sin permisos administrativos.");
        }
        return ResponseEntity.ok(Map.of("autorizado", true));
    }

    // 5. EDITAR NÚMERO DE FACTURA (SOLO ADMINISTRADOR)
    @PutMapping("/editar/{idFactura}")
    @Transactional
    public ResponseEntity<?> editarFactura(@PathVariable Integer idFactura, @RequestBody Map<String, String> payload) {
        String nombreUsuario = payload.get("nombreUsuario");
        String password = payload.get("password");
        String nuevoNumero = payload.get("numeroFactura");

        if (!esAdminValido(nombreUsuario, password)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Acceso denegado: Se requiere rol administrativo y contraseña válida.");
        }

        if (nuevoNumero == null || nuevoNumero.trim().isEmpty()) {
            return ResponseEntity.badRequest().body("El número de factura no puede estar vacío.");
        }

        Optional<Factura> optFactura = facturaRepository.findById(idFactura);
        if (optFactura.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Factura no encontrada.");
        }

        Integer duplicados = jdbcTemplate.queryForObject(
            "SELECT COUNT(*) FROM factura WHERE UPPER(numero_factura) = UPPER(?) AND id_factura <> ?",
            Integer.class, nuevoNumero.trim(), idFactura
        );
        if (duplicados != null && duplicados > 0) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body("Ya existe otra factura registrada con el número " + nuevoNumero.trim());
        }

        Factura factura = optFactura.get();
        factura.setNumeroFactura(nuevoNumero.trim());
        if (payload.get("metodoPago") != null && !payload.get("metodoPago").isEmpty()) {
            factura.setMetodoPago(payload.get("metodoPago"));
        }
        facturaRepository.save(factura);

        return ResponseEntity.ok(Map.of(
            "mensaje", "Factura actualizada correctamente",
            "numeroFactura", factura.getNumeroFactura()
        ));
    }

    // 6. ELIMINAR FACTURA (SOLO ADMINISTRADOR)
    @DeleteMapping("/eliminar/{idFactura}")
    @Transactional
    public ResponseEntity<?> eliminarFactura(@PathVariable Integer idFactura, @RequestBody Map<String, String> credenciales) {
        String nombreUsuario = credenciales.get("nombreUsuario");
        String password = credenciales.get("password");

        if (!esAdminValido(nombreUsuario, password)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Acceso denegado: Solo un administrador puede eliminar facturas.");
        }

        Optional<Factura> optFactura = facturaRepository.findById(idFactura);
        if (optFactura.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("La factura no existe.");
        }

        Factura factura = optFactura.get();
        if (factura.getIdOrden() != null) {
            jdbcTemplate.update("DELETE FROM detalle_orden WHERE id_orden = ?", factura.getIdOrden());
        }
        facturaRepository.delete(factura);

        return ResponseEntity.ok("Factura eliminada definitivamente del sistema.");
    }

    // Método auxiliar que valida contraseña y rol administrativo en tabla usuario
    private boolean esAdminValido(String nombreUsuario, String password) {
        if (nombreUsuario == null || password == null || password.isBlank()) return false;
        try {
            var usuarios = jdbcTemplate.queryForList(
                "SELECT * FROM usuario WHERE TRIM(UPPER(nombre_usuario)) = TRIM(UPPER(?))",
                nombreUsuario
            );
            for (var u : usuarios) {
                Object passDb = u.get("password") != null ? u.get("password") : u.get("contrasena");
                Object rolDb = u.get("rol") != null ? u.get("rol") : u.get("role");

                boolean passOk = passDb != null && passDb.toString().equals(password);
                boolean rolAdmin = rolDb != null && rolDb.toString().toUpperCase().contains("ADMIN");

                if (passOk && rolAdmin) return true;
            }
        } catch (Exception e) {
            return false;
        }
        return false;
    }
}