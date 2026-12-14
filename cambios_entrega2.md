# Cambios respecto a la Entrega 2

La versión nueva del informe responde a los puntos «A mejorar» del informe de revisión del profesor sobre la Entrega 2, siendo lo único que se nos ha entregado como feedback.

## Cambios ya hechos

| Elemento | Cambio | Motivo | Impacto en Entrega 2 | Validación / pendiente |
| --- | --- | --- | --- | --- |
| Cap. 2, tabla de pendientes (cabecera) | «Hipótesis actual» pasa a «Hipótesis usada en el diseño» | Profesor (2.6): mantener las dudas del cliente como hipótesis no validadas y anotar cuál se ha usado | Deja claro que son supuestos de diseño, no decisiones confirmadas | Hecho |
| Cap. 2, Q-01 (baja con deuda) | Se concreta: se dejan de generar las facturas recurrentes y se sigue reclamando lo pendiente, sea de facturas recurrentes o puntuales | Profesor (2.1 y 2.6): la baja con deuda condiciona el diseño | Coherente con RB-14, IN-05, IN-06 y la secuencia CU-17 | Hecho. Sigue pendiente de confirmar con el cliente |
| Cap. 2, Q-04 (nueva) | Si se rectifica una factura ya pagada o con cobro parcial, la original pasa a `RECTIFICADA`, lo cobrado se traslada a la rectificativa y el saldo queda como importe pendiente positivo o negativo | Profesor (2.2): qué operación modifica el saldo y qué relación se conserva con la factura inicial | Base de IN-03, IN-04, `trasladarCobros` y la secuencia CU-12 | Hecho. Hay que preguntarlo al cliente |
| Cap. 2, Q-11 y Q-13 | Se precisa: el plazo de conservación es un registro de `PARAMETRO` y los datos fiscales de clientes de otros países son razón social, identificador fiscal y dirección | Profesor (2.6) | Si cambian, se modifica un parámetro y las validaciones de cliente | Hecho. Pendiente de confirmar con la gestoría |
| Cap. 2, Q-14 | Se añade «salvo confirmación distinta expresa» a los umbrales de 2.000 € y 10.000 € | Profesor (2.6) | Ninguno | Hecho. Pendiente de confirmar los importes |
| Cap. 3, restricción `UNIQUE (id_suscripcion, periodo_desde)` | Pasa a ser un índice único parcial, solo para `tipo = 'RECURRENTE'` | Corrección: sin el filtro, una factura puntual o rectificativa del mismo periodo chocaría con la restricción | Afecta a NFR-11 y a la generación de facturas del día 1 | Hecho |
| Cap. 3, sección «Invariantes entre varias tablas» (nueva) | Tabla con IN-01 a IN-08, con las tablas y reglas de cada una | Profesor (2.1): las reglas que combinan suscripción, facturas y pagos deben explicar cómo se mantienen consistentes | La regla de negocio ya no se queda solo en texto | Hecho |
| Cap. 3, IN-01 e IN-02 | Lo aplicado a un pago no supera su importe, y una factura solo está `PAGADA` si lo aplicado vigente es igual a su total | Profesor (2.1) y prioridad «conciliación» | Sustenta `marcarPagada()` y `registrarDiferencia()` en CU-13 | Hecho |
| Cap. 3, IN-03 e IN-04 | La rectificativa se numera, se emite y deja la original en `RECTIFICADA` en una sola transacción. El saldo pendiente se calcula, no se guarda | Profesor (2.1 y 2.2) y prioridad «rectificativas» | Sustenta `crearRectificativa()` y `trasladarCobros()` en CU-12 | Hecho |
| Cap. 3, IN-05 e IN-06 | Un cliente en `BAJA_SOLICITADA` tiene una única baja con fecha efectiva futura. Con baja solicitada o inactivo no se crean suscripciones, pausas ni facturas recurrentes desde la fecha efectiva | Profesor (2.1): qué operaciones posteriores quedan prohibidas | Sustenta CU-17 y RB-14 | Hecho |
| Cap. 3, IN-07 e IN-08 | `recordatorios_pausados` es verdadero si y solo si hay una incidencia abierta. Un pago repetido no se cuenta dos veces gracias a la restricción única de `PAGO.referencia_externa` | RB-22, FR-83 y profesor (2.3): duplicidad de eventos | Sustenta la comprobación `existePago` en CU-13 | Hecho |
| Cap. 3, decisiones abiertas | Se añaden dos viñetas: rectificativa de una factura pagada (Q-04) y baja con deuda (Q-01) | Profesor (2.6) | Ambas quedan señaladas como hipótesis sin validar | Hecho |
| Cap. 4, alcance y Vista 4 | De «vista general y tres vistas» a «vista general y cuatro vistas». Se añade la Vista 4 y su imagen `Vista4_clases.png` | Se incorporan los patrones de diseño | Clases nuevas: `ProcesoAutomatico` (Template Method), `PasarelaPagos`, `AdaptadorStripe`, `CanalMensajeria`, `AdaptadorEmail`, `AdaptadorWhatsApp` (Adapter) y `OperacionAprobable` (Command). El informe habla de 17 clases e interfaces nuevas | Hecho |
| Cap. 4, `Planificador` | Ya no llama directamente a los servicios: lanza procesos automáticos, que registran ejecuciones y fallos sin duplicar nada | Profesor (2.3): toda acción de secuencia debe tener un responsable reconocible | Afecta a CU-13, CU-17 y a la arquitectura | Hecho |
| Cap. 4, sistemas externos | Stripe y la mensajería siguen sin ser clases, pero sus adaptadores sí | Profesor (2.3): frontera explícita entre el sistema y los servicios simulados | Capa de integración de la arquitectura | Hecho |
| Cap. 4, `SolicitudAprobacion` | Guarda una `OperacionAprobable` que se ejecuta al aprobar o se descarta al rechazar | Soporte de CU-12 | Aparece como `EmitirRectificativa` en la secuencia | Hecho |
| Cap. 4, importes con `Decimal` | Decisión de diseño nueva, en línea con `DECIMAL(12,2)` del modelo de datos | Profesor (2.2): terminología común | Ligada a RB-16 | Hecho |
| Cap. 4, factura rectificativa | Es un documento nuevo, relacionado con la original por `rectifica`. Lo crea `crearRectificativa()` y, al aprobarse, `marcarRectificada()` y `trasladarCobros()` actualizan el saldo | Profesor (2.2): qué operación lo realiza y qué relación se conserva | Une CU-12, IN-03, IN-04 y `FACTURA.id_factura_rectificada` | Hecho |
| Cap. 4, una operación por paso | Cada paso de las secuencias tiene su operación, por ejemplo `marcarPendienteActivacion()` y `marcarPendienteAsociar()` | Profesor (2.3) | Alinea clases y secuencias | Hecho |
| Cap. 4, tabla «Mismo vocabulario en todos los modelos» (nueva) | Relaciona estados y operaciones entre clases, tablas y secuencias para factura, pago, cliente y suscripción, además de `rectifica` y `Decimal` | Profesor (2.2): contrastar el vocabulario de estados y operaciones | Permite detectar desajustes entre artefactos | Hecho |
| Cap. 4, trazabilidad | Las filas de conciliación y envíos incluyen `ProcesoConciliacion`, `PasarelaPagos`, `ProcesoRecordatorios`, `CanalMensajeria` y `conciliarPago` | Coherencia con los patrones nuevos | `consultarPagos` y `enviarRecordatoriosDelDia` desaparecen del texto | Hecho |
| Cap. 5, CU-13 (título y resumen) | De «tres escenarios de pago» a cinco casos: pasarela no disponible, pago ya procesado, pago correcto, importe distinto y pago sin referencia | Profesor (2.3): distinguir indisponibilidad, pago sin referencia y pago ya procesado | `CU-13.puml` incorpora `ProcesoConciliacion`, `EjecucionProceso` y `PasarelaPagos` | Hecho |
| Cap. 5, CU-13 (fallo de Stripe) | Se registra con `EjecucionProceso.registrarFallo()` sin tocar facturas ni saldos. La siguiente ejecución pide los pagos desde la última correcta | Profesor (2.3): cómo queda el saldo tras un fallo | Se enlaza con la tabla de calidad de la arquitectura | Hecho |
| Cap. 5, CU-13 (duplicidad) | `existePago` se comprueba antes de buscar la factura, para cada pago del bucle | Profesor (2.3): en qué punto se comprueba la duplicidad | Respaldado por IN-08 y NFR-11 | Hecho |
| Cap. 5, CU-13 (operaciones) | Se nombran `asociarPago`, `marcarPagada`, `registrarDiferencia`, `marcarPendienteAsociar` y `buscarFactura`. El pago sin referencia no modifica ninguna factura | Profesor (2.2 y 2.3) | Alinea secuencia, clases y estados | Hecho |
| Cap. 5, CU-12 | `ServicioFacturacion` crea `EmitirRectificativa` y se la pasa a `ServicioAprobaciones`. Si se aprueba, `ejecutar()` emite, marca la original y aplica `trasladarCobros`. Si se rechaza, `descartar()` | Profesor (2.2). Responde a la pregunta del cliente sobre la secuencia de la rectificativa | `CU-12.puml` tiene un participante nuevo y el paso `trasladarCobros` | Hecho |
| Cap. 5, CU-17 | La fecha efectiva de la baja la gestiona `ProcesoBajasYPausas`, que llama a `ServicioClientes.procesarBajaOPausa()` | Profesor (2.3): responsables reconocibles | Participante nuevo en `CU-17.puml` | Hecho |
| Cap. 5, trazabilidad y consistencia | Las tablas de participantes de CU-12, CU-13 y CU-17 incluyen las clases nuevas. Se añade `marcarPendienteAsociar` a los métodos y se aclara que los mensajes a `BaseDatos` representan consultas | Profesor (2.3) | `AdaptadorStripe` forma parte de la capa de integración | Hecho |
| Capa de integración | Se indica que contiene los adaptadores de pagos y de mensajería | Coherencia con la Vista 4 | Ninguno | Hecho |
| «Cómo se consiguen las propiedades de calidad» (nueva) | Tabla con seis propiedades y su mecanismo: disponibilidad de la conciliación, reintentos, registro de fallos, recuperación sin duplicados, rendimiento asíncrono y operaciones síncronas | Profesor (2.4): la separación en capas no garantiza esas propiedades | Enlaza con `EjecucionProceso`, `EJECUCION_PROCESO`, las restricciones `UNIQUE`, NFR-09, NFR-11 y RB-23 | Hecho |
| Rendimiento | Se indica qué operaciones van en segundo plano (facturas del día 1, PDF, envíos, consulta de pagos) y cuáles son síncronas | Profesor (2.4) | Ninguno | Hecho |

## Pendiente de confirmar con el cliente

Estas decisiones se mantienen como hipótesis no validadas. No cambian el diseño actual, pero hay que confirmarlas.

| Elemento | Hipótesis usada en el diseño | Pendiente |
| --- | --- | --- |
| Q-01 | Un cliente con deuda puede darse de baja. Se dejan de generar sus facturas recurrentes y se sigue reclamando lo pendiente, ya sea de facturas recurrentes o puntuales | Confirmar con el cliente (ya lo confirmó de forma implícita en su informe) |
| Q-04 | Si se rectifica una factura ya pagada o no se ha ingresado el importe total, la original pasa a `RECTIFICADA`, lo ya cobrado se traslada a la rectificativa y el saldo a favor queda como importe pendiente positivo o negativo | Preguntar al cliente |
| Q-17 | El plazo de pago de 5 días se cuenta en días naturales | Confirmar con el cliente |
| Q-10 | Los rangos de tarifa son configurables | Pedir la tabla de tarifas actual |
| Q-11, Q-13 | Plazo de conservación de datos (un registro de `PARAMETRO`) y datos fiscales obligatorios de clientes de otros países (razón social, identificador fiscal y dirección) | Confirmar con la gestoría |
| Q-12 | Campos del PDF de la factura | Recibir la factura de ejemplo |
| Q-14 | Umbrales de aprobación: 2.000 € y 10.000 € (salvo confirmación distinta expresa) | Confirmar los importes |
