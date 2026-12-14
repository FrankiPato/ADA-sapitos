# Implementación opcional con IA

**Equipo:** Sapitos 🐸 · **Asignatura:** Análisis y Diseño de Aplicaciones (Grupo A, 2026–27) · **Caso:** Turbine
**Responsable:** Miguel Vargas Peña · **Fecha:** 14/12/2026

---

## 1. Alcance

Hemos hecho un **prototipo web funcional** del sistema de facturación y cobros de Turbine. Parte de las pantallas de [Diseño de la interfaz](DisenoInterfaz.md), del modelo de la Entrega 2 (clases, ER, casos de uso) y de los cuatro [patrones de diseño](PatronesDiseno.md).

El objetivo no es un producto real. Queremos enseñar **cómo quedaría** el sistema y comprobar que lo que diseñamos se puede llevar a código sin contradicciones. Por eso:

- No hay servidor ni base de datos: todo funciona en el navegador.
- Los servicios externos (Stripe, email, WhatsApp) están **simulados** detrás de un Adapter, igual que en PD-01 y PD-02. No se cobra ni se envía nada de verdad.

**Qué incluye** (25 de los 27 casos de uso):

| Área | Casos de uso | Qué se puede hacer |
|---|---|---|
| Acceso | CU-01, CU-02, CU-03 | Login con dominio corporativo, bloqueo tras 5 intentos, recuperar contraseña (el enlace llega a la bandeja simulada), alta y edición de usuarios, asignación de clientes |
| Clientes | CU-04, CU-05, CU-24 | Alta y edición con aviso de duplicado por NIF, contactos con idioma y consentimiento de WhatsApp, importación CSV en 4 pasos con vista previa de errores, búsqueda global |
| Suscripciones | CU-06, CU-17, CU-20 | Alta con prorrateo en vivo, alta futura (queda pendiente de activar), pausa, reactivación, baja con aviso de deuda, revisión anual de tarifa |
| Facturación | CU-07, CU-08, CU-09, CU-12, CU-16 | Factura puntual con totales en vivo, vista previa e impresión a PDF, numeración por serie, facturación mensual recurrente, rectificativa con traslado de cobros, incobrable |
| Envíos | CU-10, CU-11 | Envío por email y WhatsApp, rebotes que marcan *Envío fallido*, reenvío, recordatorios antes y después del vencimiento, sin duplicados (RB-23) |
| Cobros | CU-13, CU-14, CU-15 | Conciliación automática por referencia, asociación manual con motivo y deshacer, diferencias de importe, incidencias, disputas y aplazamientos (los dos últimos pausan los recordatorios) |
| Aprobaciones | CU-21, CU-22 | Descuentos, importes altos, rectificativas, incobrables, cambios de tarifa y excepciones pasan por aprobación. No puedes aprobar lo tuyo si supera el umbral (FR-61) |
| Gestión | CU-23, CU-25, CU-26, CU-27 | Pantalla de trabajo con contadores y notificaciones, dashboard con gráfico e informe CSV/PDF, paquete para la gestoría, configuración de parámetros, estado de los procesos y auditoría de solo lectura |

**Qué no incluye:** CU-18 y CU-19. Los inicia la plataforma de Turbine a través de una API, y aquí no hay servidor que la exponga (ver apartado 5).

**Patrones de diseño en el código:**

| Patrón | Dónde está | Clases |
|---|---|---|
| PD-01 Adapter (pagos) | `js/integracion.js` | `PasarelaPagos` → `AdaptadorStripe` → `StripeSimulado` |
| PD-02 Adapter (mensajería) | `js/integracion.js` | `CanalMensajeria` → `AdaptadorEmail` / `AdaptadorWhatsApp` |
| PD-03 Command (aprobaciones) | `js/operaciones.js` | `OperacionAprobable` y sus 5 subclases. `ServicioAprobaciones.resolver()` hace de *Invoker*: llama a `ejecutar()` o `descartar()` sin saber qué operación es |
| PD-04 Template Method (procesos) | `js/procesos.js` | `ProcesoAutomatico.ejecutar()` y los 4 procesos: facturación mensual, recordatorios, conciliación, bajas y pausas |

## 2. Código e instrucciones de ejecución

El código está en la carpeta [`implementacion/`](../implementacion/). Unas 3.400 líneas de HTML, CSS y JavaScript sin librerías.

**Cómo ejecutarlo:**

1. Abrir la carpeta `implementacion/`.
2. Hacer doble clic en `index.html`. No hay que instalar nada.
3. Entrar con un usuario de prueba. La contraseña de todos es `sapitos`.

| Usuario | Rol |
|---|---|
| lucia.romero@turbine.es | Usuario operativo |
| pablo.sanz@turbine.es | Usuario operativo |
| javier.ortega@turbine.es | Administrador |
| marta.gil@turbine.es | Superadministrador |

Más detalles en el [README de la implementación](../implementacion/README.md).

**Organización por capas:** es la misma arquitectura de la Entrega 2.

| Capa | Ficheros |
|---|---|
| Presentación | `app.js` y `vistas/*.js` |
| Negocio | `servicios.js`, `operaciones.js`, `procesos.js` |
| Integración | `integracion.js` |
| Persistencia | `datos.js`. Una "tabla" por entidad del modelo ER, guardada en `localStorage` |

**Decisiones de implementación:**

- **Importes en céntimos enteros.** Cada línea se redondea al céntimo (RB-16), así no salen errores de decimales.
- **Datos de prueba relativos a hoy.** Hay facturas vencidas, una disputa, un pago sin referencia, una diferencia de importe, un envío fallido y solicitudes pendientes, para que cualquier día que se abra haya algo que enseñar.
- **Planificador.** En la vida real los procesos se lanzarían cada día a una hora fija. Aquí se ejecutan la primera vez que se abre la aplicación cada día. También se pueden lanzar a mano desde *Sistema*, junto con una **fecha simulada** para ver, por ejemplo, la facturación del día 1.

## 3. Uso de herramientas de IA

Como el profesor nos indicó, al no tener experiencia en desarrollo web, hemos usado una herramienta de IA generativa (**Claude, de Anthropic**) para escribir el código.

**Qué hicimos nosotros:**

- Todo el **análisis y diseño** que sirvió de entrada: requisitos, reglas de negocio, casos de uso, modelo de clases y ER, arquitectura, prototipos de pantallas y patrones de diseño (Entregas 1, 2 y 3).
- **Elegir la tecnología.** Empezamos con una versión en Python y Flask, pero la cambiamos a HTML, CSS y JavaScript puro para que se pudiera abrir con doble clic, sin instalar nada.
- **Pedir cada parte** a la IA indicando qué caso de uso, pantalla, regla de negocio o patrón tenía que seguir.
- **Revisar el resultado**: probarlo pantalla a pantalla, comparar con nuestros documentos y pedir cambios cuando algo no cuadraba.
- **Decidir el aspecto**: tema verde con la rana en honor al nombre del equipo.

**Qué delegamos en la IA:**

- Escribir el código HTML, CSS y JavaScript.
- Generar los datos de prueba.
- Escribir un guion de pruebas automáticas (con Playwright) que recorre los flujos principales.

**Errores que encontramos al revisar y que se corrigieron:**

| Problema | Corrección |
|---|---|
| Al fallar una validación, el formulario se volvía a pintar y se perdía lo que habías escrito | Ahora los errores se marcan en el campo sin perder los datos |
| Un pago aplicado a una factura con diferencia quedaba como "asociado" aunque faltara dinero | Se calcula lo aplicado del pago y queda "con diferencia" |
| Un usuario operativo veía pagos de clientes que no eran suyos | Se filtra por cliente asignado |
| La notificación de la disputa salía dos veces | Se quitó la duplicada de los datos de prueba |
| Algunas fechas salían en formato técnico (`2026-12-14T09:15`) | Se muestran como `14/12/2026 09:15` |
| Al reenviar una factura ya vencida pasaba a "Enviada" | Vuelve a "Vencida" |

**Lo que aprendimos:**

- La IA escribe código rápido, pero no conoce nuestro caso. Si el diseño no era preciso, se lo inventaba.
- Cuanto mejor estaban la Entrega 2 y los patrones, mejor salía el código.
- Revisar sigue siendo trabajo nuestro: varios errores (los de la tabla) solo se vieron probando con datos reales del caso.

## 4. Coherencia y validación

Hemos comprobado que el prototipo cumple lo diseñado de dos formas:

1. **A mano**, recorriendo las pantallas con los cuatro usuarios.
2. **Con un guion automático** que hace en el navegador lo mismo que haría un usuario y comprueba el resultado. **Última ejecución: 44 de 44 comprobaciones correctas, sin errores de JavaScript.**

| CU / regla | Prueba | Resultado esperado | ✔ |
|---|---|---|---|
| CU-01 | Email `@gmail.com` | "Solo se admiten cuentas corporativas" | ✔ |
| CU-01 | 5 contraseñas incorrectas | Cuenta bloqueada | ✔ |
| CU-01 | Usuario desactivado | Mensaje de cuenta desactivada | ✔ |
| CU-03 / permisos | Lucía abre un cliente de Pablo o la configuración | "No tienes permiso" | ✔ |
| CU-04 / RB-01 | Alta con un NIF que ya existe | Aviso de duplicado con "Abrir su ficha" | ✔ |
| CU-04 | Guardar sin dirección fiscal | Error en el campo, el resto de datos se conserva | ✔ |
| CU-05 | CSV con 1 fila válida, 1 sin NIF y 1 duplicada | Vista previa: solo importa la válida | ✔ |
| CU-06 / RB-05 | Alta de suscripción hoy | Factura proporcional emitida y enviada por email y WhatsApp | ✔ |
| CU-07 | Cantidad negativa en una línea | Error en la línea y botón desactivado | ✔ |
| CU-07 / RB-16 | 3 × 65 € + IVA | Total 235,95 € | ✔ |
| CU-08 | Revisar y emitir | Vista previa y luego número de serie P | ✔ |
| CU-21 | Descuento en una línea | Aviso y solicitud de aprobación con motivo | ✔ |
| CU-22 / PD-03 | Javier aprueba importe alto, rectificativa, descuento y su cambio de tarifa (por debajo del umbral) | Se aplica cada operación | ✔ |
| FR-61 | Javier pide una factura de más de 10.000 € e intenta aprobarla él | Botón desactivado y aviso; la aprueba Marta | ✔ |
| CU-12 | Rectificativa de una factura ya cobrada | Original "Rectificada", cobros trasladados a la nueva | ✔ |
| CU-20 | Aprobar revisión de tarifa de Brightwave | Pasa al rango 4 | ✔ |
| CU-16 | Incobrable sin motivo / con motivo y aprobación | Botón desactivado / factura "Incobrable" | ✔ |
| CU-14 | Asociar el pago sin referencia | Factura "Pagada" | ✔ |
| CU-15 | Aplazamiento | Recordatorios pausados | ✔ |
| CU-10 | Reenviar factura con envío fallido | Estado correcto (Vencida si ya venció) | ✔ |
| CU-17 | Solicitar baja con deuda | Aviso de importe pendiente; cliente inactivo en la fecha efectiva | ✔ |
| CU-13 / PD-01 | Pago simulado en Stripe + procesos del día | Conciliación automática: factura "Pagada" | ✔ |
| CU-13 / PD-04 | Stripe apagado | Ejecución fallida registrada y aviso a admins | ✔ |
| CU-13 | Reintento con Stripe encendido | Correcto, sin pagos duplicados | ✔ |
| CU-09 / PD-04 | Fecha simulada al día 1 y ejecutar dos veces | Facturas del mes una sola vez | ✔ |
| CU-06 | Clínica con alta futura | Se activa en su fecha | ✔ |
| CU-06 | Panadería pausada | No se le factura | ✔ |
| CU-26 | Plazo de pago −3 | "Debe ser mayor que 0" | ✔ |
| CU-27 | Auditoría | Solo lectura, sin botones de borrar | ✔ |

**Capturas** (carpeta [`implementacion/capturas/`](../implementacion/capturas/)):

| Pantalla de trabajo | Ficha de cliente |
|---|---|
| ![Pantalla de trabajo](../implementacion/capturas/02_pantalla_trabajo.png) | ![Ficha de cliente](../implementacion/capturas/04_ficha_cliente.png) |
| **Nueva factura puntual** | **Aprobaciones** |
| ![Nueva factura](../implementacion/capturas/06_nueva_factura.png) | ![Aprobaciones](../implementacion/capturas/09_aprobaciones.png) |
| **Dashboard** | **Sistema y procesos** |
| ![Dashboard](../implementacion/capturas/10_dashboard.png) | ![Sistema](../implementacion/capturas/12_sistema.png) |

**Coherencia con el diseño:**

- **Pantallas.** Siguen la estructura, los nombres y los estados de [DisenoInterfaz.md](DisenoInterfaz.md): barra superior con buscador y campana, menú lateral según el rol, pantalla de trabajo como inicio, ficha de cliente con pestañas.
- **Estados de factura.** Son los del diagrama de estados de la Entrega 2: Borrador, Pendiente de aprobación, Emitida, Enviada, Envío fallido, Vencida, Pagada, Diferencia de importe, En disputa, Rectificada, Incobrable.
- **Nombres de clases y métodos.** Se han mantenido los del diagrama de clases siempre que ha sido posible.

## 5. Desviaciones y limitaciones

| Diseño (Entrega 2) | Prototipo | Motivo |
|---|---|---|
| Base de datos relacional (modelo ER) | Tablas en `localStorage` del navegador | Poder abrirlo sin instalar nada. Las tablas y los campos siguen el ER |
| Servidor con API REST | Todo en el navegador | Prototipo de demostración |
| CU-18 y CU-19 (llamadas desde la plataforma de Turbine) | No implementados | Necesitan una API expuesta a un sistema externo |
| Stripe, email y WhatsApp reales | Simulados: los mensajes llegan a una "Bandeja" | No se deben hacer pagos ni envíos reales. Gracias al Adapter, cambiarlo solo afectaría a `integracion.js` |
| Procesos programados a una hora fija | Se ejecutan al abrir la app cada día o a mano | No hay servidor que los lance |
| PDF de factura generado por el sistema | Impresión del navegador ("Guardar como PDF") | Evitar librerías externas |
| Contraseñas con hash seguro (bcrypt o similar) | Hash simple de demostración | No es un sistema real. Los datos son ficticios |
| Varios usuarios a la vez | Cada navegador tiene sus propios datos | Sin servidor no hay datos compartidos |

**Limitaciones conocidas:**

- Los datos se borran si se limpia el navegador. Se pueden recuperar con *Restablecer datos de prueba*.
- Solo se ha probado en navegadores basados en Chromium (Chrome y Edge).
- La vista móvil funciona, pero las tablas anchas necesitan desplazamiento horizontal.
- Los textos de la aplicación están solo en español. Las plantillas de factura y mensajes sí están en español e inglés.
