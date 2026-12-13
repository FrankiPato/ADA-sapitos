# Diagrama UML de clases

## Alcance

El diagrama representa la estructura estática del sistema de facturación y cobros de Turbine: las clases del dominio (clientes, suscripciones, facturas, pagos…) y las clases de control que aplican las reglas de negocio. Los sistemas externos (Stripe y el servicio de mensajería simulados) no se modelan como clases: aparecen en el diagrama de arquitectura. Lo que sí se modela, desde la Entrega 3, son los adaptadores que los traducen a nuestras interfaces.

Tiene 40 clases (29 del dominio, 5 de registro del sistema y 6 de control), más 17 clases e interfaces añadidas en la Entrega 3 al aplicar los patrones de diseño. Como no se leen bien en una sola página, lo hemos dividido en una vista general y cuatro vistas más específicas donde se encuentran al menos uno de los bloques de la vista general (`diagramas/Clases/diagrama_clases.puml`):

| Vista | Contenido |
|---|---|
| Vista general | Solo se observan las relaciones entre las clases sin mucho detalle sobre las clases en sí |
| Vista 1 | Usuarios, clientes, contactos, suscripciones, pausas, bajas y tarifas |
| Vista 2 | Facturas, líneas, series, impuestos, pagos, conciliaciones, envíos e incidencias |
| Vista 3 | Clases de control (planificador y servicios) y registro del sistema (notificaciones, auditoría, procesos, parámetros e importaciones) |
| Vista 4 (Entrega 3) | Patrones de diseño: procesos automáticos (Template Method), adaptadores de pagos y de mensajería (Adapter) y operaciones que esperan aprobación (Command). Se explican en `entrega3/report/PatronesDiseno.md` |

Cuando una clase aparece en una vista sin atributos es porque está detallada en otra; se muestra en su respectivo paquete y se pone solo para mostrar la relación.

## Decisiones de diseño

- **Herencia de roles.** `Administrador` hereda de `UsuarioOperativo` y `Superadministrador` de `Administrador`. Es la misma generalización que en los diagramas de casos de uso: cada rol puede hacer todo lo del anterior (RB-18, A-01).
- **`Factura` es abstracta** y tiene cuatro subclases: puntual, recurrente, proporcional y rectificativa. Las cuatro comparten casi todo, pero cada una tiene datos propios (periodo, días facturados, factura que rectifica).
- **La factura guarda una copia de los datos fiscales** del cliente al emitirse, porque una factura emitida no puede cambiar aunque después cambien los datos del cliente o la plantilla (RB-10, FR-32).
- **Composiciones.** `Factura`–`LineaFactura`, `Factura`–`Envio`, `Cliente`–`Suscripcion`, `Suscripcion`–`Pausa`, `Suscripcion`–`ExcepcionComercial` e `Incidencia`–`Comentario`: las partes no tienen sentido sin el todo.
- **Clases asociación.** `AsignacionCliente` (fechas de una asignación o sustitución, FR-07 y UR-19), `ClienteContacto` (función de un contacto en cada empresa, FR-82) y `Conciliacion` (importe aplicado de un pago a una factura, FR-43 y FR-47).
- **`Pago` y `Factura` se relacionan muchos a muchos** a través de `Conciliacion`: un pago puede cubrir varias facturas y una factura puede pagarse en varios pagos. Solo se marca pagada cuando el total está cubierto (RB-12).
- **Seis clases de control** agrupan las reglas de negocio por área: `ServicioClientes` (clientes, suscripciones, pausas y bajas), `ServicioFacturacion`, `ServicioCobros` (pagos, recordatorios e incidencias), `ServicioAprobaciones`, `ServicioEnvios` y `Planificador`. Hemos preferido pocas clases con responsabilidades claras antes que una por cada caso de uso.
- **`Planificador`** es la parte interna del sistema que ejecuta lo que en los casos de uso es el actor "Planificador del sistema": cada día lanza los procesos automáticos de facturación, recordatorios, conciliación, bajas y pausas (A-18). Desde la Entrega 3, cada proceso es una subclase de `ProcesoAutomatico` (patrón Template Method, PD-04), que se encarga de registrar la ejecución y los fallos sin duplicar nada.
- **Los sistemas externos no son clases, pero sus adaptadores sí.** Los pagos de Stripe llegan a través de la interfaz `PasarelaPagos` (implementada por `AdaptadorStripe`) y los mensajes salen por `CanalMensajeria` (implementada por `AdaptadorEmail` y `AdaptadorWhatsApp`). Es el patrón Adapter (PD-01 y PD-02) y corresponde a la capa de integración de la arquitectura (A-08, NFR-24).
- **Las operaciones que necesitan aprobación se guardan como objetos.** Cada `SolicitudAprobacion` tiene una `OperacionAprobable` que se ejecuta al aprobarla o se descarta al rechazarla (patrón Command, PD-03). La solicitud se relaciona con la factura afectada (`afecta a`).
- **`EjecucionProceso` con proceso y periodo únicos**, para que si el proceso del día 1 se lanza dos veces no se dupliquen facturas (NFR-11).
- **`Envio` con factura, tipo y fecha prevista únicos**, para no enviar dos veces el mismo mensaje aunque el Servicio de mensajería tarde en responder (RB-23).
- **Aplazamientos negociados.** Se representan como una `Incidencia` de tipo `APLAZAMIENTO` con `fechaReanudacion`, que pausa los recordatorios de las facturas afectadas hasta esa fecha (FR-83, RB-22).
- **Importes con `Decimal`.** Todos los importes, precios y porcentajes son `Decimal`, igual que las columnas `DECIMAL` del modelo de datos, porque con decimales en coma flotante se pierden céntimos (RB-16).
- **Factura rectificativa.** Es un documento nuevo que sustituye a la original y se relaciona con ella mediante `rectifica`. `ServicioFacturacion.crearRectificativa()` la crea; al aprobarse, `Factura.marcarRectificada()` deja la original en RECTIFICADA (deja de reclamarse) y `ServicioFacturacion.trasladarCobros()` aplica a la rectificativa lo ya cobrado. El cliente debe solo la diferencia.
- **Cada paso de las secuencias tiene su operación.** Por ejemplo, `Cliente.marcarPendienteActivacion()` (CU-06) y `Pago.marcarPendienteAsociar()` (CU-13).
- **Las operaciones** representan las responsabilidades de cada clase, no las firmas finales de la implementación.

### Enumeraciones

Para no cargar el diagrama, las enumeraciones se indican como tipo de los atributos y sus valores se recogen aquí:

| Enumeración | Valores |
|---|---|
| Rol | OPERATIVO, ADMINISTRADOR, SUPERADMINISTRADOR |
| EstadoCliente | PENDIENTE_ACTIVACION, ACTIVO, PAUSADO, BAJA_SOLICITADA, INACTIVO (RB-20) |
| EstadoSuscripcion | PENDIENTE, ACTIVA, PAUSADA, FINALIZADA |
| EstadoFactura | BORRADOR, PENDIENTE_APROBACION, EMITIDA, ENVIADA, ENVIO_FALLIDO, VENCIDA, PAGADA, EN_DISPUTA, DIFERENCIA_IMPORTE, RECTIFICADA, ANULADA, INCOBRABLE (RB-09) |
| EstadoPago | ASOCIADO, PENDIENTE_ASOCIAR, CON_DIFERENCIA |
| TipoIncidencia | DISPUTA, INCIDENCIA, APLAZAMIENTO |
| TipoSolicitud | DESCUENTO, IMPORTE_ALTO, CAMBIO_IMPORTE, RECTIFICATIVA, INCOBRABLE, CAMBIO_TARIFA, EXCEPCION |
| TipoProceso | FACTURACION_MENSUAL, RECORDATORIOS, CONCILIACION, BAJAS_Y_PAUSAS, COPIA_SEGURIDAD |
| Otras | TipoAsignacion, FuncionContacto, Idioma, OrigenBaja, TipoExcepcion, TipoSerie, TipoConciliacion, EstadoIncidencia, TipoEnvio, Canal, ResultadoEnvio, TipoPlantilla, EstadoSolicitud, TipoNotificacion |

## Trazabilidad

| Requisito / CU | Clases y operaciones | Motivo |
|---|---|---|
| FR-01 a FR-08, RB-18 · CU-01, CU-02, CU-03 | `UsuarioOperativo.iniciarSesion`, `recuperarContrasena`, `Administrador`, `Superadministrador`, `AsignacionCliente` | Acceso, roles y permisos por cliente asignado |
| FR-09 a FR-15, FR-71, FR-72, FR-82, RB-01, RB-19, RB-20 · CU-04, CU-05, CU-24 | `Cliente`, `Contacto`, `ClienteContacto`, `ServicioClientes.importarCSV`, `ImportacionCSV` | Gestión de clientes, contactos e importación |
| FR-16 a FR-20, FR-52 a FR-56, RB-05, RB-14, RB-15 · CU-06, CU-17, CU-18 | `Suscripcion.calcularProrrateo`, `Pausa`, `Baja`, `ServicioClientes` | Alta con prorrateo, pausas y bajas |
| FR-57, FR-58, FR-81, RB-02, RB-03 · CU-20 | `RangoTarifa`, `RevisionTarifa`, `ExcepcionComercial` | Tarifas y su revisión anual |
| FR-21 a FR-34, FR-80, RB-04, RB-09 a RB-11, RB-16 · CU-07, CU-08, CU-09, CU-12 | `Factura` y subclases, `LineaFactura`, `Serie`, `Impuesto`, `ServicioFacturacion` | Facturas puntuales, recurrentes, proporcionales y rectificativas |
| FR-42 a FR-48, RB-12 · CU-13, CU-14 | `Pago`, `Conciliacion`, `ProcesoConciliacion`, `PasarelaPagos`, `ServicioCobros.conciliarPago`, `asociarPago` | Consulta de pagos y conciliación |
| FR-35 a FR-41, RB-07, RB-08, RB-23 · CU-10, CU-11 | `Envio`, `PlantillaMensaje`, `ServicioEnvios`, `ProcesoRecordatorios`, `CanalMensajeria` | Envío de facturas y recordatorios sin duplicados |
| FR-49, FR-50, FR-83, RB-22 · CU-15 | `Incidencia`, `Comentario`, `ServicioCobros.registrarAplazamiento` | Disputas, incidencias y aplazamientos |
| FR-51, FR-58 a FR-61, RB-13 · CU-16, CU-21, CU-22 | `SolicitudAprobacion`, `ServicioAprobaciones` | Aprobaciones con separación de funciones |
| FR-62 a FR-68 · CU-23, CU-25 | `Notificacion`, `ServicioEnvios.notificarResponsable`, `Administrador.consultarDashboard`, `generarInforme` | Avisos, dashboard e informes |
| FR-73 a FR-75, RB-17, NFR-21 · CU-26, CU-27 | `Parametro`, `Superadministrador.modificarParametro`, `RegistroAuditoria`, `EjecucionProceso` | Configuración, auditoría y estado de los procesos |
| FR-23, FR-39, FR-42, A-18 · CU-09, CU-11, CU-13 | `Planificador`, `EjecucionProceso` | Procesos que se inician por fecha u hora |

## Consistencia con otros modelos

**Mismo vocabulario en todos los modelos.** Los estados y las operaciones se llaman igual en las clases, en las tablas y en las secuencias:

| Clases | Modelo de datos | Secuencias |
|---|---|---|
| `EstadoFactura` (EMITIDA, PAGADA, DIFERENCIA_IMPORTE, RECTIFICADA…) | `FACTURA.estado`, con los mismos valores en la nota del diagrama | `marcarPagada()`, `registrarDiferencia()`, `marcarRectificada()` en CU-12 y CU-13 |
| `EstadoPago` (ASOCIADO, PENDIENTE_ASOCIAR, CON_DIFERENCIA) | `PAGO.estado` | `asociarPago()`, `marcarPendienteAsociar()` en CU-13 |
| `EstadoCliente` (PENDIENTE_ACTIVACION … INACTIVO) | `CLIENTE.estado` | `marcarPendienteActivacion()` en CU-06, `solicitarBaja()` en CU-17 |
| `EstadoSuscripcion` (PENDIENTE, ACTIVA, PAUSADA, FINALIZADA) | `SUSCRIPCION.estado` | `activar()` en CU-06, `finalizar()` en CU-17 |
| Relación `rectifica` | `FACTURA.id_factura_rectificada` (relación `rectifica`) | `crearRectificativa()`, `trasladarCobros()` en CU-12 |
| Importes `Decimal` | `DECIMAL(12,2)` | — |

- **Modelo de datos.** Las clases del dominio (vistas 1 y 2) corresponden a tablas del ER con el mismo nombre. No todas las clases son tablas: las seis clases de control no guardan datos. La herencia de `Factura` se guarda en una sola tabla `FACTURA` con una columna `tipo`, y la de los roles en la tabla `USUARIO` con una columna `rol`. Las clases asociación pasan a ser tablas intermedias.
- **Secuencias.** Los objetos de los diagramas de secuencia son instancias de estas clases, y los mensajes son sus operaciones.
- **Arquitectura.** Cada clase de control corresponde a un componente de la capa de negocio. La comunicación con Stripe y con el servicio de mensajería se representa allí, en la capa de integración.
