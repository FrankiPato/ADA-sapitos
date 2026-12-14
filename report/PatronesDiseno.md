# Patrones de diseño
**Equipo:** Sapitos · **Versión:** 1.0 (Entrega 3)

Hemos elegido los patrones según los problemas que tiene nuestro diseño, no por cantidad. Son tres patrones aplicados en cuatro sitios. Los cuatro resuelven problemas que ya aparecían en la Entrega 2:
- los sistemas externos simulados que habrá que cambiar por los reales (NFR-24);
- los procesos automáticos que no pueden duplicar ni pararse por un fallo (NFR-11, NFR-12), que es lo que nos pidió el profesor en el feedback sobre CU-13;
- las operaciones que esperan una aprobación (RB-13).

Los identificadores de requisitos, casos de uso y clases son los de las entregas 1 y 2.

## 1. Resumen

| ID | Patrón | Categoría | Problema concreto | Elemento afectado |
|---|---|---|---|---|
| PD-01 | Adapter | Estructural | Stripe (simulado) tiene su propio formato (importes en céntimos, fechas Unix…) y debe poder cambiarse por el real u otra fuente de pago sin tocar el resto (NFR-24) | `PasarelaPagos`, `AdaptadorStripe`, `ProcesoConciliacion` (CU-13) |
| PD-02 | Adapter | Estructural | Email y WhatsApp funcionan de forma distinta, pero `ServicioEnvios` debe tratarlos igual y registrar el resultado de cada envío (FR-37, A-08) | `CanalMensajeria`, `AdaptadorEmail`, `AdaptadorWhatsApp`, `ServicioEnvios` (CU-10, CU-11) |
| PD-03 | Command | Comportamiento | Hay siete tipos de solicitud (RB-13). La operación debe quedar guardada hasta que un administrador la apruebe, a veces días después, y ejecutarse o deshacerse según la decisión | `SolicitudAprobacion`, `OperacionAprobable` y sus 5 operaciones, `ServicioAprobaciones` (CU-21, CU-22) |
| PD-04 | Template Method | Comportamiento | Los cuatro procesos diarios repiten los mismos pasos: registrar la ejecución, no duplicar, seguir aunque falle un elemento y avisar. Si cada uno los programa a su manera, alguno se olvidará de un paso | `ProcesoAutomatico` y sus 4 subclases, `Planificador`, `EjecucionProceso` (CU-09, CU-11, CU-13, CU-17) |

Todas las clases nuevas están en la **vista 4** del diagrama de clases (`entrega2/diagramas/Clases/diagrama_clases.puml`), y los cambios en los demás modelos se recogen en el apartado 4.

## 2. Documentación de cada aplicación

### PD-01 — Adapter: acceso a la pasarela de pagos

**Contexto y trazabilidad:**
- Clases: `ProcesoConciliacion`, `PasarelaPagos`, `AdaptadorStripe`, `PagoExterno` y `ServicioCobros`.
- Componente "Adaptador de pagos" de la capa de integración de la arquitectura.
- Requisitos: CU-13 y CU-14; FR-42 a FR-46; NFR-24; A-08.

**Problema de diseño.** Stripe (simulado) devuelve los pagos en su propio formato:
- importes enteros en céntimos;
- fechas en segundos Unix;
- la referencia de nuestra factura dentro de un campo `metadata`.

Nuestro modelo usa `Decimal` en euros (RB-16) y `DateTime`. Si la conciliación llamara directamente a Stripe, la lógica de negocio (comprobar duplicados, asociar pagos, marcar facturas) quedaría mezclada con detalles de Stripe. Cambiar Stripe simulado por el real, o añadir otra fuente de pago como las transferencias bancarias, obligaría a modificar `ServicioCobros` y la conciliación. Eso es justo lo que prohíbe NFR-24.

**Intención y justificación.** El patrón Adapter convierte la interfaz de una clase en otra que el cliente espera. Definimos nuestra propia interfaz, `PasarelaPagos`, que devuelve los pagos en nuestro formato (`PagoExterno`). `AdaptadorStripe` es el único que conoce Stripe y hace la traducción.
- **Principios que favorece:**
  - separar responsabilidades: la conversión de formatos y los reintentos quedan dentro del adaptador;
  - inversión de dependencias: el proceso depende de una interfaz nuestra, no de Stripe;
  - abierto/cerrado: una fuente nueva es una clase nueva.
- **Frente a llamar directamente a Stripe:** el resto del diseño no cambia el día que Stripe deje de ser simulado.

**Participantes:**
| Rol del patrón | Clase/interfaz concreta | Responsabilidad |
|---|---|---|
| Client | `ProcesoConciliacion` | Pide los pagos nuevos desde la última ejecución correcta y pasa cada uno a `ServicioCobros.conciliarPago()` |
| Target | `PasarelaPagos` | Interfaz propia: `obtenerPagos(desde : DateTime) : List<PagoExterno>` |
| Adapter | `AdaptadorStripe` | Llama a Stripe, convierte cada `PaymentIntent` en `PagoExterno` y reintenta si Stripe no responde |
| Adaptee | `StripeSimulado` (sistema externo) | API de Stripe: `listarPaymentIntents(creadoDesde : long)` |
| — | `PagoExterno` | Datos de un pago en nuestro formato: referencias, importe `Decimal`, moneda y fecha |

**Estructura:** [fuente](../sources/Patrones_Diseño_sources/PD01_adapter_pagos_clases.puml)

![PD-01 clases](../diagrams/Patrones_Diseño_diagrams/PD01_adapter_pagos_clases.png)

**Comportamiento.** Escenario: la conciliación diaria del 10/12/2026.
1. `ProcesoConciliacion` llama a `obtenerPagos(desde)`.
2. `AdaptadorStripe` pide a Stripe los PaymentIntent creados desde esa fecha.
3. Recibe, por ejemplo, `amount = 10769` y `created = 1796889600`, y devuelve un `PagoExterno` con `importe = 107,69 €` y la fecha convertida.
4. Si Stripe no responde después de los reintentos, devuelve un error. El proceso registra el fallo sin tocar ninguna factura (CU-13 FE-2).

[Fuente](../sources/Patrones_Diseño_sources/PD01_adapter_pagos_secuencia.puml)

![PD-01 secuencia](../diagrams/Patrones_Diseño_diagrams/PD01_adapter_pagos_secuencia.png)

**Consecuencias:**
- **Beneficios.** La conciliación y `ServicioCobros` no dependen de Stripe. Los formatos y los reintentos están en un solo sitio. Se puede probar la conciliación con una pasarela falsa.
- **Coste.** Hay una interfaz y una clase de datos más (`PagoExterno`), y cada campo nuevo de Stripe hay que traducirlo en el adaptador.
- **Cambio futuro que facilita:** pasar a Stripe real es cambiar `AdaptadorStripe`. Añadir los pagos por transferencia es crear `AdaptadorTransferencias` que implemente `PasarelaPagos`. En los dos casos, `ServicioCobros` y `ProcesoConciliacion` no se modifican.

**Integración:**
- Vista 4 del diagrama de clases y secuencia `CU-13.puml` actualizada.
- En la Entrega 2, el "Adaptador de pagos" solo era un componente de la arquitectura. Ahora es una interfaz y una clase concretas.
- `ServicioCobros.consultarPagos(fecha)` se sustituye por `conciliarPago(pago, ejecucion)`, porque la obtención de los pagos pasa al proceso (PD-04).

### PD-02 — Adapter: envío de mensajes por email y WhatsApp

**Contexto y trazabilidad:**
- Clases: `ServicioEnvios`, `CanalMensajeria`, `AdaptadorEmail`, `AdaptadorWhatsApp` y `Envio`.
- Componente "Adaptador de mensajería" de la arquitectura.
- Requisitos: CU-10, CU-11 y CU-23; FR-35 a FR-40; RB-23; NFR-24; A-08.

**Problema de diseño.** En los casos de uso, el email y WhatsApp son un único actor, "Servicio de mensajería" (A-08), porque hacen lo mismo: entregar un mensaje y decir si ha llegado. Pero técnicamente son muy distintos:
- **Email:** necesita asunto, cuerpo HTML y el PDF como adjunto. Informa de los rebotes.
- **WhatsApp:** necesita el teléfono en formato internacional, una plantilla con parámetros y el PDF como enlace. Responde con un código numérico.

Sin el patrón, `ServicioEnvios` tendría un `if` por canal con el código de cada servicio, y cualquier canal nuevo (por ejemplo, SMS) obligaría a modificarlo.

**Intención y justificación.** Los dos servicios se adaptan a una sola interfaz propia, `CanalMensajeria`, con una sola operación `enviar(...)` que devuelve un `ResultadoEnvio`. `ServicioEnvios` elige el adaptador según `Envio.canal` y registra el resultado igual para todos los canales (FR-37). Así el diseño queda igual que el actor único de los casos de uso, pero cada servicio externo tiene su propia traducción. Favorece el principio abierto/cerrado y la sustitución de integraciones (NFR-24).

**Participantes:**
| Rol del patrón | Clase/interfaz concreta | Responsabilidad |
|---|---|---|
| Client | `ServicioEnvios` | Prepara el mensaje, elige el canal y registra el resultado en `Envio` |
| Target | `CanalMensajeria` | Interfaz propia: `enviar(destinatario, asunto, texto, pdf) : ResultadoEnvio` |
| Adapter | `AdaptadorEmail` | Convierte el texto a HTML, adjunta el PDF y traduce los rebotes a un resultado de fallo con su motivo |
| Adapter | `AdaptadorWhatsApp` | Pone el teléfono en formato E.164, usa la plantilla, envía el PDF como enlace y traduce el código de estado |
| Adaptee | `CorreoSimulado`, `WhatsAppSimulado` (sistemas externos) | Servicios simulados con su propia interfaz |

**Estructura:** [fuente](../sources/Patrones_Diseño_sources/PD02_adapter_mensajeria_clases.puml)

![PD-02 clases](../diagrams/Patrones_Diseño_diagrams/PD02_adapter_mensajeria_clases.png)

**Comportamiento.** Escenario: se envía la factura F-2026-000412 a un contacto con email y WhatsApp (CU-10).
1. `ServicioEnvios` llama a `enviar()` en los dos adaptadores.
2. El email rebota: `AdaptadorEmail` devuelve un resultado de fallo con el motivo "buzón inexistente".
3. WhatsApp responde bien.
4. `ServicioEnvios` registra cada resultado en su `Envio`, que es lo que muestra la pantalla UI-14 del diseño de interfaz.

[Fuente](../sources/Patrones_Diseño_sources/PD02_adapter_mensajeria_secuencia.puml)

![PD-02 secuencia](../diagrams/Patrones_Diseño_diagrams/PD02_adapter_mensajeria_secuencia.png)

**Consecuencias:**
- **Beneficios.** `ServicioEnvios` no cambia si cambia un proveedor. El resultado de los envíos es uniforme, lo que permite reenviar sin duplicar (RB-23). Se puede probar con un canal falso.
- **Coste.** Una interfaz y dos clases más. Además, la interfaz común obliga a pasar algún dato que un canal no usa (el asunto no se usa en WhatsApp).
- **Cambio futuro que facilita:** añadir SMS es crear `AdaptadorSMS` y un valor nuevo en `Canal`. Pasar del email simulado a un proveedor real solo cambia `AdaptadorEmail`.

**Integración:**
- Vista 4 del diagrama de clases y relación `ServicioEnvios → CanalMensajeria` en la vista 3.
- En la Entrega 2, el "Adaptador de mensajería" solo era un componente de la arquitectura. Ahora es una interfaz y dos clases concretas.

### PD-03 — Command: operaciones que esperan una aprobación

**Contexto y trazabilidad:**
- Clases: `SolicitudAprobacion`, `ServicioAprobaciones`, `OperacionAprobable` y las operaciones `EmitirFacturaPuntual`, `EmitirRectificativa`, `DeclararIncobrable`, `AplicarCambioTarifa` y `AplicarExcepcion`.
- Requisitos: CU-06, CU-07, CU-08, CU-12, CU-16, CU-20, CU-21 y CU-22; FR-51, FR-58 a FR-61, FR-81; RB-13.

**Problema de diseño.** RB-13 obliga a aprobar siete tipos de operación: descuento, importe alto, cambio de importe, rectificativa, incobrable, cambio de tarifa y excepción comercial. En todos los casos:
1. la operación se prepara,
2. se queda esperando, a veces días,
3. y cuando el administrador decide, hay que **hacer** la operación o **deshacer** lo preparado.

En la Entrega 2 esto no estaba bien resuelto. En la secuencia CU-12, era la pantalla la que, tras la aprobación, llamaba a `emitirFactura()`: la lógica de qué hacer al aprobar quedaba en la capa de presentación. La alternativa directa sería un `switch` por `TipoSolicitud` dentro de `ServicioAprobaciones`, que tendría que conocer todos los servicios y cambiarse cada vez que apareciera una operación nueva.

Al revisar este punto encontramos además un hueco en el modelo de datos: la solicitud no sabía a qué factura afectaba (ver apartado 4).

**Intención y justificación.** El patrón Command convierte una petición en un objeto, de modo que se puede guardar y ejecutar más tarde.
- Quien crea la solicitud (por ejemplo, `ServicioFacturacion` al crear una rectificativa) crea también el objeto con la operación pendiente y lo entrega junto a la solicitud.
- `ServicioAprobaciones` solo llama a `ejecutar()` si se aprueba, o a `descartar()` si se rechaza, sin saber qué operación es.
- Así se cumple RB-13 de la misma forma para todos los tipos, se saca la lógica de la pantalla y `ServicioAprobaciones` no depende de los demás servicios. Favorece la responsabilidad única y el principio abierto/cerrado.

**Participantes:**
| Rol del patrón | Clase/interfaz concreta | Responsabilidad |
|---|---|---|
| Command | `OperacionAprobable` | `ejecutar()` al aprobar, `descartar()` al rechazar, `describir()` para mostrarla en la bandeja (UI-19) |
| ConcreteCommand | `EmitirFacturaPuntual` | Tipos DESCUENTO, IMPORTE_ALTO y CAMBIO_IMPORTE: emite el borrador o lo devuelve a edición |
| ConcreteCommand | `EmitirRectificativa` | Tipo RECTIFICATIVA: emite la rectificativa (`marcarRectificada`, `trasladarCobros`) o la descarta |
| ConcreteCommand | `DeclararIncobrable` | Tipo INCOBRABLE: marca la factura como incobrable; si se rechaza, no hace nada |
| ConcreteCommand | `AplicarCambioTarifa` | Tipo CAMBIO_TARIFA: aplica el rango nuevo desde la fecha de efecto (RB-03) |
| ConcreteCommand | `AplicarExcepcion` | Tipo EXCEPCION: activa la excepción comercial |
| Invoker | `ServicioAprobaciones` | Guarda la solicitud y, al resolverla, llama a `ejecutar()` o `descartar()` |
| Receiver | `ServicioFacturacion`, `RevisionTarifa`, `ExcepcionComercial` | Hacen el trabajo real |
| Client | `ServicioFacturacion`, `ServicioClientes` | Crean la operación y piden la aprobación |

**Estructura:** [fuente](../sources/Patrones_Diseño_sources/PD03_command_aprobaciones_clases.puml)

![PD-03 clases](../diagrams/Patrones_Diseño_diagrams/PD03_command_aprobaciones_clases.png)

**Comportamiento.** Escenario: la rectificativa de F-2026-000398 (CU-12 y CU-22).
1. `ServicioFacturacion` crea la rectificativa y el objeto `EmitirRectificativa`, y llama a `solicitar(RECTIFICATIVA, usuario, importe, op)`.
2. Días después, el administrador la aprueba. `ServicioAprobaciones` marca la solicitud como aprobada y llama a `op.ejecutar()`, que llama a `ServicioFacturacion.emitirFactura(rectificativa)`.
3. Si la hubiera rechazado, llamaría a `op.descartar()` y la original no cambiaría.

[Fuente](../sources/Patrones_Diseño_sources/PD03_command_aprobaciones_secuencia.puml)

![PD-03 secuencia](../diagrams/Patrones_Diseño_diagrams/PD03_command_aprobaciones_secuencia.png)

**Consecuencias:**
- **Beneficios:**
  - un único flujo de aprobación para todos los tipos;
  - la pantalla ya no decide qué hacer al aprobar;
  - la bandeja puede mostrar qué hará cada solicitud con `describir()`;
  - las operaciones son fáciles de probar una a una.
- **Costes:**
  - cinco clases pequeñas más;
  - la operación tiene que poder reconstruirse desde la base de datos, porque la aprobación puede llegar días después. Lo resolvemos guardando en la solicitud el tipo y el elemento afectado (la factura, la revisión de tarifa o la excepción) y creando la operación a partir de ellos.
- **Cambio futuro que facilita:** si Turbine decide que otra operación necesita aprobación, por ejemplo deshacer una asociación de pago, basta con crear una operación nueva. `ServicioAprobaciones` y la bandeja de aprobaciones no cambian.

**Integración:**
- Vista 3: nueva composición `SolicitudAprobacion *-- OperacionAprobable`, nueva relación `SolicitudAprobacion → Factura : afecta a`, parámetro `operacion` en `ServicioAprobaciones.solicitar()` y nueva operación `ServicioFacturacion.descartarBorrador()`.
- Vista 4: las clases del patrón.
- Secuencia `CU-12.puml` actualizada.
- Modelo de datos: nueva columna `SOLICITUD_APROBACION.id_factura`.

### PD-04 — Template Method: procesos automáticos del Planificador

**Contexto y trazabilidad:**
- Clases: `Planificador`, `ProcesoAutomatico`, `ProcesoFacturacionMensual`, `ProcesoRecordatorios`, `ProcesoConciliacion`, `ProcesoBajasYPausas` y `EjecucionProceso`.
- Requisitos: CU-09, CU-11, CU-13 y CU-17; FR-23, FR-39, FR-42, FR-75; NFR-11, NFR-12; A-18. Corresponde a los mecanismos de "Recuperación sin duplicados" y "Registro de fallos" de la arquitectura.

**Problema de diseño.** Cada día, el Planificador lanza cuatro procesos (los valores de `TipoProceso`):
- facturación del día 1,
- recordatorios,
- conciliación de pagos,
- bajas y pausas.

Los cuatro deben hacer los mismos pasos:
1. Registrar la ejecución en `EjecucionProceso`.
2. No duplicar nada si se repiten (NFR-11).
3. Si falla un elemento, registrarlo y seguir con el resto (NFR-12).
4. Contar los procesados y los fallos.
5. Avisar al responsable si algo falla.

Solo cambia qué elementos se recorren y qué se hace con cada uno. En la Entrega 2, cada servicio tenía su método (`generarFacturasMensuales`, `consultarPagos`, `enviarRecordatoriosDelDia`, `procesarBajasYPausas`) y cada uno debía repetir esos pasos. Si uno se olvida de capturar el fallo de un cliente, el proceso entero se para. Es exactamente lo que el profesor nos señaló sobre CU-13.

**Intención y justificación.** El patrón Template Method define el esqueleto de un algoritmo en una clase base y deja que las subclases redefinan solo algunos pasos.
- `ProcesoAutomatico.ejecutar(fecha)` es el método plantilla y no se puede redefinir (`{leaf}`). Hace siempre, en este orden:
  1. Busca o crea la `EjecucionProceso` de su tipo y periodo.
  2. Llama a `obtenerElementos()`. Si falla, registra el fallo y termina.
  3. Para cada elemento llama a `procesar()`, capturando el fallo de cada uno.
  4. Llama a `alTerminar()`, que por defecto avisa si hubo fallos.
- Las subclases solo implementan `obtenerElementos()` y `procesar()`, y si hace falta `periodo()`: por ejemplo, la facturación usa el mes, "2026-12".
- Así NFR-11 y NFR-12 se cumplen en un solo sitio para todos los procesos, en vez de confiar en que cada uno lo haga bien. Evita duplicar código y favorece el principio de Hollywood ("no nos llames, nosotros te llamamos").

**Participantes:**
| Rol del patrón | Clase/interfaz concreta | Responsabilidad |
|---|---|---|
| AbstractClass | `ProcesoAutomatico` | Método plantilla `ejecutar()`; pasos comunes: ejecución, control de fallos, recuento y aviso |
| ConcreteClass | `ProcesoFacturacionMensual` | Elementos: suscripciones activas. Cada una: `ServicioFacturacion.generarFacturaRecurrente(suscripcion, periodo)` |
| ConcreteClass | `ProcesoRecordatorios` | Elementos: facturas con recordatorio hoy (RB-07). Cada una: `ServicioEnvios.enviarRecordatorio(factura)` |
| ConcreteClass | `ProcesoConciliacion` | Elementos: `PasarelaPagos.obtenerPagos()` (PD-01). Cada uno: `ServicioCobros.conciliarPago(pago, ejecucion)` |
| ConcreteClass | `ProcesoBajasYPausas` | Elementos: suscripciones con baja o pausa hoy. Cada una: `ServicioClientes.procesarBajaOPausa(suscripcion, fecha)` |
| — | `Planificador` | Recibe la señal del temporizador y llama a `ejecutar()` de cada proceso |
| — | `EjecucionProceso` | Guarda el proceso, el periodo, los procesados y los fallos con su motivo |

**Estructura:** [fuente](../sources/Patrones_Diseño_sources/PD04_template_procesos_clases.puml)

![PD-04 clases](../diagrams/Patrones_Diseño_diagrams/PD04_template_procesos_clases.png)

**Comportamiento.** Escenario: facturación del 1/12/2026 con un cliente sin dirección fiscal (CU-09 y NFR-12).
1. El Planificador llama a `ejecutar()` de `ProcesoFacturacionMensual`.
2. El método plantilla busca la ejecución de FACTURACION_MENSUAL para "2026-12". No existe, así que la crea.
3. Obtiene las suscripciones activas y, para cada una, llama a `procesar()`.
4. La factura de un cliente falla. Se registra el fallo con su motivo y se sigue con el resto.
5. Al terminar, `alTerminar()` avisa al responsable.
6. Si el proceso se lanzara otra vez ese mes, no se duplicaría ninguna factura, porque existe `UNIQUE (id_suscripcion, periodo_desde)` en FACTURA. Lo mismo vale para los pagos (`referencia_externa` única) y los envíos (factura, tipo y fecha prevista).

[Fuente](../sources/Patrones_Diseño_sources/PD04_template_procesos_secuencia.puml)

![PD-04 secuencia](../diagrams/Patrones_Diseño_diagrams/PD04_template_procesos_secuencia.png)

**Consecuencias:**
- **Beneficios:**
  - las reglas de fiabilidad (NFR-11, NFR-12) están en una sola clase;
  - los procesos nuevos las cumplen sin hacer nada;
  - el `Planificador` ya no depende de los servicios, solo de `ProcesoAutomatico`;
  - la pantalla de estado del sistema (UI-24) muestra todos los procesos de la misma forma.
- **Costes:**
  - cinco clases más;
  - la herencia es rígida: si un proceso necesitara pasos muy distintos, no encajaría en la plantilla.
- **Cambio futuro que facilita:** añadir un proceso, por ejemplo la anonimización de datos antiguos de RB-19 o el aviso de revisión anual de tarifas de CU-20, es crear una subclase con `obtenerElementos()` y `procesar()`. Hereda sin hacer nada el registro de la ejecución, los fallos y los avisos.

**Integración:**
- Vista 3: `Planificador o-- ProcesoAutomatico` sustituye a la agregación directa con los servicios, y se añade `EjecucionProceso.registrarProcesado()`. Además, los métodos de proceso completo de los servicios pasan a ser de un solo elemento:
  - `generarFacturasMensuales` → `generarFacturaRecurrente`
  - `consultarPagos` → `conciliarPago`
  - `procesarBajasYPausas` → `procesarBajaOPausa`
  - `enviarRecordatoriosDelDia` desaparece porque ya lo hace `ProcesoRecordatorios`.
- Vista 4: las clases del patrón.
- Secuencias `CU-13.puml` y `CU-17.puml` (parte automática) actualizadas.

## 3. Patrones considerados y descartados

Para no añadir complejidad sin necesidad, hemos descartado estos patrones, aunque podrían parecer aplicables:

| Patrón | Dónde podría encajar | Por qué no lo usamos |
|---|---|---|
| State | Los 12 estados de `Factura` (RB-09) | Sería una clase por estado (12 clases) y las transiciones son sencillas: basta con que `Factura` compruebe el estado antes de cada operación (por ejemplo, `emitir()` solo desde BORRADOR). Lo reconsideraríamos si cada estado tuviera mucho comportamiento propio |
| Observer | Los avisos internos al responsable (FR-62) | Los que avisan ya pasan todos por `ServicioEnvios.notificarResponsable()`, y en PD-04 los procesos avisan desde `alTerminar()`. Un sistema de suscriptores añadiría indirección sin ganar nada |
| Singleton | `Planificador` o los parámetros (`Parametro`) | Crearía estado global y dificultaría las pruebas. Basta con que la aplicación cree un único `Planificador` al arrancar |
| Strategy | Exportar informes en CSV o PDF (FR-67) | Son dos formatos fijos y no se prevén más. Si se añadieran más formatos, sería la opción natural |

## 4. Evolución del diseño

Cambios en los modelos de la Entrega 2 provocados por los patrones. Los archivos actualizados están en `entrega2/` (o en `entrega2_updated/`, según la estructura de la entrega).

| Artefacto anterior | Cambio | Motivo / patrón | Versión o enlace actualizado |
|---|---|---|---|
| Diagrama de clases (vista 4, nueva) | Nueva vista con las 17 clases e interfaces de los patrones | PD-01 a PD-04 | `diagramas/Clases/diagrama_clases.puml` (`CL_4_patrones`) |
| Diagrama de clases (vista 3) | `Planificador o-- ProcesoAutomatico`; `SolicitudAprobacion *-- OperacionAprobable`; `SolicitudAprobacion → Factura : afecta a`; `ServicioEnvios → CanalMensajeria`; operaciones de los servicios cambiadas (ver PD-04); `solicitar(…, operacion)`; `descartarBorrador()`; `registrarProcesado()` | PD-01, PD-02, PD-03, PD-04 | `CL_3_control_y_registro` |
| Diagrama de clases (vista general) | Relación `SolicitudAprobacion → Factura : afecta a` | PD-03 | `CL_0_vista_general` |
| Modelo de datos (ER1 y ER2) | Nueva columna `SOLICITUD_APROBACION.id_factura` (FK, opcional) y relación `FACTURA |o--o{ SOLICITUD_APROBACION` | PD-03: antes no se podía saber a qué factura afectaba una solicitud | `diagramas/Modelo_datos_ER/modelo_datos.puml`, `documentacion/modelo_datos.md` |
| Secuencia CU-12 | Al aprobar, `ServicioAprobaciones` llama a `ejecutar()` de `EmitirRectificativa`; al rechazar, a `descartar()`. La pantalla ya no llama a `emitirFactura()` | PD-03 | `diagramas/secuencias/CU-12.puml` |
| Secuencia CU-13 | La conciliación la hace `ProcesoConciliacion` (método plantilla) y los pagos llegan por `PasarelaPagos` (`AdaptadorStripe`) | PD-01, PD-04 | `diagramas/secuencias/CU-13.puml` |
| Secuencia CU-17 | La baja en la fecha efectiva la procesa `ProcesoBajasYPausas` | PD-04 | `diagramas/secuencias/CU-17.puml` |
| Documentación de clases y secuencias | Vista 4, decisiones de diseño (adaptadores y aprobaciones), trazabilidad y descripciones de CU-12, CU-13 y CU-17 | PD-01 a PD-04 | `documentacion/diagrama_clases.md`, `documentacion/diagramas_secuencia.md` |
| Arquitectura | Sin cambios: los adaptadores ya estaban en la capa de integración y los procesos forman parte del componente Planificador de la capa de negocio | — | `documentacion/arquitectura.md` |
