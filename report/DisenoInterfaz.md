# Diseño de la interfaz gráfica
**Equipo:** Sapitos · **Versión:** 1.0 (Entrega 3)

Los bocetos son de fidelidad media: muestran qué hay en cada pantalla, dónde está y cómo responde, pero no son el diseño visual definitivo. Están hechos en HTML ([`prototipos/bocetos.html`](../prototipos/bocetos.html), fuente editable) y exportados a PNG con [`prototipos/exportar_bocetos.py`](../prototipos/exportar_bocetos.py). Todos los datos que aparecen son ficticios (NFR-29).

Los identificadores de requisitos (FR, NFR, RB, A), casos de uso (CU) y operaciones son los de las entregas 1 y 2.

## 1. Contexto de uso

**Actores.** La aplicación la usan solo los empleados de Turbine, con tres roles (A-01, RB-18):

| Rol | Qué hace en la aplicación | Qué ve |
|---|---|---|
| Usuario operativo | Gestiona sus clientes asignados: altas, suscripciones, facturas, envíos, cobros e incidencias | Solo sus clientes asignados y las facturas de esos clientes (FR-08) |
| Administrador | Todo lo anterior, más aprobaciones, revisión de tarifas, usuarios, dashboard e informes | Todos los clientes |
| Superadministrador | Todo lo anterior, más configuración, auditoría y estado del sistema | Todos los clientes |

Los actores secundarios (Planificador del sistema, Stripe simulado, Servicio de mensajería simulado y Sistema externo vía API) no usan pantallas. Lo que hacen se ve en la interfaz a través de sus resultados: envíos fallidos, pagos pendientes de asociar, ejecuciones de los procesos y bajas recibidas por la API.

**Objetivos principales.** Dar de alta clientes y suscripciones rápido (NFR-01). Saber cada día qué hay que resolver (FR-63). Emitir facturas sin errores (FR-27, FR-28). Seguir los cobros hasta que se paguen (UR-08, UR-09). Controlar las operaciones sensibles mediante aprobaciones (RB-13).

**Dispositivos y entorno.** Es una aplicación web responsive. Se usa sobre todo en el ordenador de la oficina, pero debe funcionar en tablet y en móvil desde 360 px de ancho (NFR-05, NFR-06). Una situación habitual es atender a un cliente por teléfono mientras se consulta su ficha o se registra un aplazamiento (FR-83). Por eso la búsqueda global está siempre visible. Los usuarios conocen el trabajo administrativo, pero no tienen formación en la aplicación (NFR-02).

**Estructura común de las pantallas internas.**
- **Barra superior:**
  - Búsqueda global por nombre, razón social, identificador fiscal, contacto, email o número de factura (FR-69).
  - Campana de notificaciones (FR-62).
  - Nombre y rol del usuario, con la opción de cerrar sesión.
- **Menú lateral.** Muestra solo las opciones del rol (RB-18). Los contadores en rojo indican trabajo pendiente.
- **Contenido.** Título y ruta arriba, con las acciones principales siempre arriba a la derecha. En los formularios, los botones Guardar y Cancelar van siempre abajo a la derecha (NFR-04).

**Casos de uso sin pantalla propia:**
- **CU-09, CU-10, CU-11 y CU-13.** Los lanza el Planificador; sus resultados aparecen en UI-03, UI-14, UI-16 y UI-24.
- **CU-18 y CU-19.** Se usan a través de la API (ver el contrato en el apartado 6).
- **CU-21 (Solicitar aprobación).** Siempre se ejecuta dentro de otro caso de uso. Se ve en UI-08, UI-13, UI-15, UI-18 y UI-20, y en la pestaña "Mis solicitudes" de UI-19.

## 2. Catálogo de pantallas

| ID | Pantalla | Actor | Caso(s) de uso | Objetivo | Boceto |
|---|---|---|---|---|---|
| UI-01 | Inicio de sesión | Todos | CU-01 | Entrar con la cuenta corporativa | [UI-01](../prototipos/UI-01.png) |
| UI-02 | Recuperar contraseña | Todos | CU-02 | Crear una contraseña nueva mediante un enlace que caduca | [UI-02](../prototipos/UI-02.png) |
| UI-03 | Pantalla de trabajo diario | Todos | CU-23 (y resultados de CU-10, CU-11, CU-13) | Ver y resolver lo pendiente de hoy | [UI-03](../prototipos/UI-03.png), [móvil](../prototipos/UI-03-movil.png) |
| UI-04 | Listado y búsqueda de clientes | Todos | CU-24 (FA-1) | Encontrar un cliente y ver su estado | [UI-04](../prototipos/UI-04.png) |
| UI-05 | Ficha de cliente | Todos | CU-04 (FA-1, FA-4), CU-06, CU-17 | Consultar todo sobre un cliente y lanzar acciones | [UI-05](../prototipos/UI-05.png), [móvil](../prototipos/UI-05-movil.png) |
| UI-06 | Alta y edición de cliente | Todos | CU-04 | Registrar o modificar un cliente y sus contactos | [UI-06](../prototipos/UI-06.png) |
| UI-07 | Importar clientes desde CSV | Todos | CU-05 | Dar de alta muchos clientes sin errores | [UI-07](../prototipos/UI-07.png) |
| UI-08 | Alta de suscripción | Todos | CU-06 (y CU-21 en FA-4) | Registrar la suscripción y ver el prorrateo | [UI-08](../prototipos/UI-08.png) |
| UI-09 | Pausar suscripción (diálogo) | Todos | CU-06 (FA-3) | Pausar la facturación de un cliente | [UI-09](../prototipos/UI-09.png) |
| UI-10 | Baja de cliente (diálogo) | Todos | CU-17 | Registrar la baja sin perder deudas ni historial | [UI-10](../prototipos/UI-10.png) |
| UI-11 | Listado de facturas | Todos | CU-24 (FA-2), CU-25 (paso 4) | Filtrar facturas | [UI-11](../prototipos/UI-11.png) |
| UI-12 | Editor de factura puntual | Todos | CU-07 | Preparar una factura puntual en borrador | [UI-12](../prototipos/UI-12.png) |
| UI-13 | Vista previa y emisión | Todos | CU-08, CU-21 | Revisar, emitir o enviar a aprobación | [UI-13](../prototipos/UI-13.png) |
| UI-14 | Detalle de factura | Todos | CU-08, CU-10 (FA-1), CU-11, CU-15 | Ver envíos, pagos e historial y actuar según el estado | [UI-14](../prototipos/UI-14.png) |
| UI-15 | Factura rectificativa | Todos | CU-12, CU-21 | Corregir una factura emitida | [UI-15](../prototipos/UI-15.png) |
| UI-16 | Pagos pendientes de asociar | Todos | CU-14 (extiende CU-13) | Asociar o deshacer pagos a mano | [UI-16](../prototipos/UI-16.png) |
| UI-17 | Incidencias, disputas y aplazamientos | Todos | CU-15 | Seguir un problema de cobro y pausar recordatorios | [UI-17](../prototipos/UI-17.png) |
| UI-18 | Declarar incobrable (diálogo) | Administrador | CU-16, CU-21 | Dar una factura por incobrable con aprobación | [UI-18](../prototipos/UI-18.png) |
| UI-19 | Bandeja de aprobaciones | Administrador (aprobar); todos (Mis solicitudes) | CU-21, CU-22 | Resolver solicitudes y consultar las propias | [UI-19](../prototipos/UI-19.png) |
| UI-20 | Revisión anual de tarifas | Administrador | CU-20 | Revisar el rango de tarifa de cada cliente | [UI-20](../prototipos/UI-20.png) |
| UI-21 | Dashboard e informes | Administrador | CU-25 | Conocer la situación financiera y exportar | [UI-21](../prototipos/UI-21.png) |
| UI-22 | Usuarios y asignaciones | Administrador | CU-03 | Gestionar usuarios, roles y clientes asignados | [UI-22](../prototipos/UI-22.png) |
| UI-23 | Configuración del sistema | Superadministrador | CU-26 | Cambiar parámetros sin tocar el código | [UI-23](../prototipos/UI-23.png) |
| UI-24 | Auditoría y estado del sistema | Superadministrador | CU-27 (y resultados de CU-09, CU-11, CU-13) | Saber quién hizo qué y si los procesos funcionan | [UI-24](../prototipos/UI-24.png) |

Los 27 casos de uso quedan cubiertos: 21 tienen pantalla y los otros 6 se explican en el apartado 1.

## 3. Modelo de navegación

La navegación está dividida en cuatro diagramas de estados para que se puedan leer. Notación:
- Cada estado es una pantalla o un diálogo.
- Las flechas son acciones del usuario.
- Entre corchetes va la condición de la transición.
- Después de "/" va la respuesta del sistema.
- Las flechas que vuelven a la misma pantalla son errores o validaciones que no cambian de pantalla.

**3.1. Navegación general** ([fuente](../sources/Diseño_Interfaz_sources/navegacion_general.puml)). Cubre el acceso, el menú lateral y qué rol ve cada opción.

![Navegación general](../diagrams/Diseño_Interfaz_diagrams/navegacion_general.png)

**3.2. Clientes y suscripciones** ([fuente](../sources/Diseño_Interfaz_sources/navegacion_clientes.puml)).

![Navegación de clientes](../diagrams/Diseño_Interfaz_diagrams/navegacion_clientes.png)

**3.3. Facturas y cobros** ([fuente](../sources/Diseño_Interfaz_sources/navegacion_facturas.puml)).

![Navegación de facturas](../diagrams/Diseño_Interfaz_diagrams/navegacion_facturas.png)

**3.4. Aprobaciones, administración y sistema** ([fuente](../sources/Diseño_Interfaz_sources/navegacion_administracion.puml)).

![Navegación de administración](../diagrams/Diseño_Interfaz_diagrams/navegacion_administracion.png)

**Reglas que valen para todas las pantallas:**
- **Acceso por URL.** Si un usuario escribe la dirección de una pantalla o de un elemento para el que no tiene permiso (otro rol o un cliente no asignado), se muestra "No tienes permiso para ver esta página" y el enlace para volver a la pantalla de trabajo (FR-08, NFR-15).
- **Sesión caducada.** Si la sesión se cierra por inactividad, se vuelve a UI-01 con el aviso correspondiente (FR-04).
- **Diálogos.** Se pueden cerrar con Cancelar o con la tecla Esc sin hacer ningún cambio.
- **Cambios sin guardar.** Si el usuario intenta salir de un formulario con cambios sin guardar, se le pregunta si quiere descartarlos.

## 4. Especificación de pantallas

### UI-01 — Inicio de sesión
- Actor(es): Usuario operativo, Administrador, Superadministrador
- Requisitos y casos de uso: CU-01; FR-01, FR-02, FR-04; NFR-15, NFR-16, NFR-17
- Acceso: dirección de la aplicación sin sesión, cierre de sesión o sesión caducada
- Objetivo: entrar en la aplicación con la cuenta corporativa

**Boceto:** ![UI-01](../prototipos/UI-01.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Email corporativo | Email | — | Obligatorio; debe ser del dominio configurado |
| Contraseña | Contraseña (oculta) | — | Obligatoria |
| Botón "Entrar" | — | Comprueba el acceso y abre UI-03 | Se desactiva mientras se comprueba, para evitar el doble envío |
| Enlace "He olvidado mi contraseña" | — | Abre UI-02 | — |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Se inicia la sesión con los permisos del rol | UI-03 |
| Email fuera del dominio (FE-1) | "Solo se admiten cuentas corporativas de Turbine" | Se queda en UI-01 |
| Credenciales incorrectas (FE-2) | "El email o la contraseña no son correctos", sin decir cuál de los dos falla | Se queda en UI-01 para reintentar |
| Demasiados intentos (FE-3) | Aviso de bloqueo temporal de la cuenta | Se queda en UI-01 |
| Cuenta desactivada (FE-4) | "Esta cuenta está desactivada. Contacta con un administrador" | Se queda en UI-01 |
| Sesión caducada | "Tu sesión se cerró por inactividad" | Se queda en UI-01 |

### UI-02 — Recuperar contraseña
- Actor(es): todos
- Requisitos y casos de uso: CU-02; FR-03; NFR-16
- Acceso: UI-01 → "He olvidado mi contraseña" (paso 1), o el enlace recibido por email (paso 2)
- Objetivo: crear una contraseña nueva

**Boceto:** ![UI-02](../prototipos/UI-02.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Email corporativo + "Enviar enlace" | Email | Genera un enlace que caduca y lo envía | Siempre muestra el mismo mensaje, exista o no la cuenta (FA-1) |
| Nueva contraseña y repetición | Contraseña nueva (dos veces) | "Guardar contraseña" | Las dos deben coincidir |
| Enlace "Volver al inicio de sesión" | — | Vuelve a UI-01 | — |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | "Contraseña cambiada" | UI-01 |
| Email sin cuenta (FA-1) | El mismo mensaje que si existiera, para no revelar qué cuentas hay | Se queda en UI-02 |
| Enlace caducado (FE-1) | "Este enlace ha caducado" y la opción de pedir otro | Paso 1 de UI-02 |
| Fallo en el envío (FE-2) | "No se ha podido enviar el enlace" | Reintentar |

### UI-03 — Pantalla de trabajo diario
- Actor(es): todos. El Administrador y el Superadministrador ven todos los clientes (FA-2)
- Requisitos y casos de uso: CU-23; FR-62, FR-63; muestra resultados de CU-10, CU-11 y CU-13
- Acceso: después de iniciar sesión, o desde el menú "Pantalla de trabajo"
- Objetivo: ver de un vistazo qué hay que resolver hoy e ir directamente a cada elemento

**Boceto:** ![UI-03](../prototipos/UI-03.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Cinco contadores | Facturas que vencen pronto, vencidas, pagos pendientes de asociar, envíos fallidos y solicitudes pendientes | Al pulsar uno, se filtra la lista | Color y texto (no solo color) |
| Lista "Para resolver hoy" | Tipo, cliente, factura, detalle e importe, ordenados por urgencia | "Resolver" o "Abrir" lleva a UI-14, UI-16 o UI-19 | — |
| Panel de notificaciones | Pagos recibidos, vencidas, disputas, revisiones y aprobaciones resueltas | "Leída" o "Resuelta" en cada una; "Marcar todas como leídas" | La notificación leída se muestra en gris |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Se muestran los pendientes de los clientes del usuario | Elemento seleccionado |
| Nada pendiente (FA-3) | "No tienes tareas pendientes para hoy" | — |
| Envío fallido o pago dudoso (CU-10 FE-1, CU-13 FA-2) | Aparece en la lista con su motivo | UI-14 o UI-16 |

### UI-04 — Listado y búsqueda de clientes
- Actor(es): todos (el usuario operativo solo ve sus clientes asignados)
- Requisitos y casos de uso: CU-24 (FA-1, FA-3, FE-1); FR-08, FR-70, FR-79; RB-20; NFR-08, NFR-10
- Acceso: menú "Clientes"
- Objetivo: encontrar un cliente y ver su estado sin abrir la ficha

**Boceto:** ![UI-04](../prototipos/UI-04.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Filtro de texto y filtros por país, sector y estado | Criterios | Filtra el listado al momento | "Limpiar filtros" |
| Tabla de clientes | Nombre, razón social, id. fiscal, país, sector, responsable, estado y pendiente de cobro | Al pulsar una fila se abre UI-05 | El estado se muestra con etiqueta de texto (FR-79) |
| Paginación | 20 clientes por página | Cambia de página | Total de resultados visible (NFR-10) |
| "+ Nuevo cliente" / "Importar CSV" | — | Abre UI-06 / UI-07 | — |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Listado filtrado | UI-05 |
| Sin resultados (FA-3) | "Ningún cliente coincide con el filtro" y "Limpiar filtros" | Se queda en UI-04 |
| Cliente no asignado por URL (FE-1) | "No tienes permiso para ver esta página" | UI-03 |

### UI-05 — Ficha de cliente
- Actor(es): todos (el usuario operativo, solo de sus clientes)
- Requisitos y casos de uso: CU-04 (FA-1, FA-2, FA-4), CU-06, CU-15, CU-17; FR-13 a FR-15, FR-48, FR-52, FR-53
- Acceso: UI-04, búsqueda global, UI-03 o cualquier enlace a un cliente
- Objetivo: consultar toda la información del cliente y lanzar las acciones sobre él

**Boceto:** ![UI-05](../prototipos/UI-05.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Cabecera | Nombre y estado del cliente | "Editar" (UI-06), "Abrir incidencia" (UI-17), "+ Factura puntual" (UI-12), "Más" (pausar, baja, excepción comercial) | Solo se muestran las acciones posibles en el estado actual |
| Saldo | Total facturado, cobrado y pendiente | — | Incluye las rectificativas (FR-48) |
| Pestañas | Resumen, contactos, suscripción, facturas, pagos, incidencias e historial | Cambian el contenido | El historial muestra alta, facturas, pagos, incidencias, cambios de tarifa y bajas (FR-15) |
| Tarjeta de suscripción | Estado, tarifa, rango, plazo de pago y excepciones | "Pausar suscripción" (UI-09), "Excepción comercial", "Solicitar baja" (UI-10) | Si no hay suscripción, se muestra "Crear suscripción" (UI-08) |
| Contactos | Nombre, función, canal, idioma y consentimiento de WhatsApp | — | Aviso si el último envío a ese contacto falló |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Ficha completa | Acción elegida |
| Cliente no asignado (FE-4) | "No tienes permiso para ver esta página" | UI-03 |
| Cliente dado de baja | Estado "Inactivo", sin acciones de facturación nuevas; se conservan todos los datos (FR-12) | Reactivar desde UI-06 |

### UI-06 — Alta y edición de cliente
- Actor(es): todos
- Requisitos y casos de uso: CU-04 (flujo principal, FA-1, FA-2, FA-3, FA-5, FE-1, FE-2, FE-3); FR-09 a FR-14, FR-56, FR-82; RB-01; NFR-03
- Acceso: UI-04 → "+ Nuevo cliente", o UI-05 → "Editar"
- Objetivo: registrar o modificar una empresa y sus personas de contacto

**Boceto:** ![UI-06](../prototipos/UI-06.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Datos de la empresa | Nombre comercial, razón social, id. fiscal, dirección fiscal, país, moneda, sector y responsable (FR-10) | — | Los obligatorios llevan "*"; el error aparece debajo del campo |
| Id. fiscal | Texto | Al salir del campo, se comprueba si ya existe | Aviso de duplicado con enlace a la ficha existente (FE-1) |
| Tabla de contactos | Nombre, función, email, teléfono, idioma y consentimiento de WhatsApp | "+ Nuevo contacto", "Añadir contacto existente" (FA-3), "Inactivar" (FA-2) | Recordatorio de que hace falta un contacto de facturación activo (RB-01) |
| "Guardar cliente" / "Cancelar" | — | Guarda y abre UI-05 / vuelve sin cambios | — |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | "Cliente guardado" | UI-05 |
| Faltan datos (FE-2) | Se marcan los campos con el motivo, por ejemplo "Falta la dirección fiscal" (NFR-03) | Se queda en UI-06 |
| Id. fiscal de un cliente activo (FE-1) | "Ya existe un cliente con este identificador fiscal" y "Abrir su ficha" | UI-05 del cliente existente |
| Id. fiscal de un cliente dado de baja (FA-5) | "Este cliente ya existió" y botón "Reactivar" | Se reutiliza su ficha (UI-05) |
| Quitar el único contacto de facturación (FE-3) | Diálogo de confirmación: el cliente se quedaría sin contacto de facturación | Solo se quita si se confirma |
| Cancelación | Si hay cambios, se pregunta si se descartan | UI-04 o UI-05 |

### UI-07 — Importar clientes desde CSV
- Actor(es): todos
- Requisitos y casos de uso: CU-05; FR-71, FR-72; A-19
- Acceso: UI-04 → "Importar CSV"
- Objetivo: dar de alta varios clientes sin introducir datos erróneos

**Boceto:** ![UI-07](../prototipos/UI-07.png) (paso 3 de 4)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Pasos 1–4 | Fichero, columnas, vista previa y resumen | Se avanza paso a paso | El paso actual está resaltado |
| Paso 1: selector de fichero | Fichero CSV | Lee el fichero | Se rechaza si no es un CSV válido (FE-1) |
| Paso 2: relación de columnas | Columna del CSV → campo del sistema | — | Los campos obligatorios deben estar relacionados |
| Paso 3: contadores y tabla | Filas leídas, válidas, con errores y duplicadas; cada fila con su resultado y motivo | Filtro "Mostrar" | Errores en rojo y duplicados en amarillo, con texto |
| "Importar N filas válidas" | — | Importa solo las válidas y pasa al paso 4 | Desactivado si no hay ninguna válida (FE-2) |
| Paso 4: resumen | Filas creadas, rechazadas y motivo | "Descargar filas rechazadas" | Se guarda en el historial de importaciones (FR-72) |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Resumen de la importación | UI-04 |
| Fichero no válido (FE-1) | "El fichero no es un CSV válido" y el motivo | Paso 1 |
| Ninguna fila válida (FE-2) | Se listan los errores y el botón de importar queda desactivado | Corregir el fichero |
| Cancelación (FA-1) | No se importa nada | UI-04 |

### UI-08 — Alta de suscripción
- Actor(es): todos
- Requisitos y casos de uso: CU-06 (flujo principal, FA-1, FA-2, FA-4, FE-1), CU-21; FR-16 a FR-20, FR-81; RB-02, RB-05, RB-06
- Acceso: UI-05 → "Crear suscripción"
- Objetivo: registrar la suscripción viendo el importe del primer mes antes de confirmar

**Boceto:** ![UI-08](../prototipos/UI-08.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Fecha de inicio | Fecha | Recalcula el prorrateo | Si es futura, aviso de "pendiente de activación" (FA-1) |
| Rango de tarifa | Rango y precio mensual | Recalcula el prorrateo | — |
| Condiciones de pago | General (5 días) o pactadas (N días) | — | Las pactadas tienen prioridad (FA-2, RB-06) |
| Excepción comercial | Tipo y valor | Crea una solicitud de aprobación al confirmar | "Requiere aprobación" (FA-4, RB-13) |
| Panel "Importe del primer mes" | Tarifa × días facturados / días del mes, IVA y total | Se actualiza al cambiar los datos | Muestra la fórmula de RB-05 |
| Comprobación de datos fiscales | Resultado | — | Verde si están completos; rojo con los datos que faltan (FE-1) |
| "Confirmar alta" | — | Guarda la suscripción | Desactivado si faltan datos fiscales |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito (fecha de hoy) | "Suscripción activada" | UI-05 con el cliente activo |
| Fecha futura (FA-1) | "Cliente pendiente de activación hasta el dd/mm/aaaa" | UI-05 |
| Faltan datos fiscales (FE-1) | "No se puede activar la suscripción: faltan …" y "Completar datos del cliente" | UI-06 |
| Excepción comercial (FA-4) | "La excepción quedará pendiente de aprobación" | Se ve en UI-19 → Mis solicitudes |
| Cancelación | No se guarda nada | UI-05 |

### UI-09 — Pausar suscripción (diálogo)
- Actor(es): todos
- Requisitos y casos de uso: CU-06 (FA-3); FR-52; RB-15
- Acceso: UI-05 → "Pausar suscripción" (solo con la suscripción activa)
- Objetivo: dejar de facturar temporalmente sin perder el cobro de lo ya emitido

**Boceto:** ![UI-09](../prototipos/UI-09.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Motivo, inicio de la pausa y reactivación prevista | Texto y fechas | — | Los tres son obligatorios; la reactivación debe ser posterior al inicio |
| Explicación de las consecuencias | Qué pasa con las facturas | — | Se muestra siempre, antes de confirmar |
| "Pausar suscripción" / "Cancelar" | — | Pausa / cierra el diálogo | — |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | "Suscripción pausada hasta el dd/mm/aaaa"; el cliente pasa a "Pausado" | UI-05 |
| Datos incompletos o fechas incoherentes | Error debajo del campo | Se queda en el diálogo |
| Llega la fecha de reactivación | Notificación al responsable en UI-03 | UI-05 para confirmar la reactivación |
| Cancelación | Sin cambios | UI-05 |

### UI-10 — Baja de cliente (diálogo)
- Actor(es): todos
- Requisitos y casos de uso: CU-17 (flujo principal, FA-1, FA-2, FE-1); FR-53 a FR-55, FR-12; RB-14, RB-19; Q-01
- Acceso: UI-05 → "Solicitar baja"
- Objetivo: registrar la baja y dejar claro qué va a pasar antes de confirmarla

**Boceto:** ![UI-10](../prototipos/UI-10.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Fecha efectiva y origen | Fecha; manual o API | — | La fecha es obligatoria |
| Aviso de facturas pendientes | Número e importe pendiente | — | Solo aparece si las hay (FA-1) |
| "Qué va a pasar" | Consecuencias de la baja | — | Siempre visible (paso 3 del CU) |
| "Confirmar baja" / "Cancelar" | — | Registra la baja / cierra el diálogo | El botón de confirmar es rojo porque la acción afecta a la facturación |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | El cliente pasa a "Baja solicitada" hasta la fecha efectiva | UI-05 |
| Con facturas pendientes (FA-1) | La baja se registra; las facturas siguen con sus recordatorios | UI-05 |
| Cliente no asignado (FE-1) | La opción no aparece; por URL, acceso denegado | UI-03 |
| Cancelación (FA-2) | Sin cambios | UI-05 |

### UI-11 — Listado de facturas
- Actor(es): todos (el usuario operativo, solo las de sus clientes)
- Requisitos y casos de uso: CU-24 (FA-2), CU-25 (paso 4); FR-34; RB-09; NFR-08, NFR-10
- Acceso: menú "Facturas", o una cifra del dashboard (UI-21)
- Objetivo: localizar facturas por estado, tipo, cliente y fecha

**Boceto:** ![UI-11](../prototipos/UI-11.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Filtros | Texto, estado, tipo, cliente y rango de fechas | Filtran la tabla | Si se llega desde el dashboard, el filtro viene aplicado |
| Tabla | Número, cliente, tipo, emisión, vencimiento, estado y total | Al pulsar una fila: UI-14 (emitidas) o UI-12 (borradores) | Los borradores no tienen número hasta emitirse (RB-11) |
| "Exportar CSV" | — | Exporta lo filtrado | Solo los datos que el usuario puede ver (FR-67) |
| "+ Factura puntual" | — | Abre UI-12 | — |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Listado filtrado | UI-14 o UI-12 |
| Sin resultados | "Ninguna factura coincide con el filtro" | Cambiar el filtro |

### UI-12 — Editor de factura puntual
- Actor(es): todos
- Requisitos y casos de uso: CU-07 (flujo principal, FA-1, FA-2, FE-1); FR-21, FR-22, FR-29, FR-80; RB-10, RB-16
- Acceso: UI-05, UI-11 → "+ Factura puntual", o un borrador de UI-11
- Objetivo: preparar una factura por un servicio adicional

**Boceto:** ![UI-12](../prototipos/UI-12.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Cliente y serie | Cliente asignado y serie de facturación | — | Obligatorios |
| Líneas | Concepto, cantidad, precio, descuento e impuesto | "+ Añadir línea", "+ Concepto del catálogo" (FA-1), papelera | El error aparece en la línea y el campo afectados (FE-1) |
| Impuesto | Lista de impuestos configurados (FR-80) | — | — |
| Totales | Base, impuestos y total | Se recalculan al momento | Redondeo de cada línea al céntimo (RB-16) |
| Aviso de aprobación | Motivo por el que hará falta aprobación | — | Se avisa antes de emitir (RB-13) |
| "Guardar borrador", "Eliminar borrador", "Revisar y emitir" | — | Guarda / elimina / abre UI-13 | "Revisar y emitir" está desactivado mientras haya líneas no válidas |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Borrador guardado | UI-13 o UI-11 |
| Línea no válida (FE-1) | Por ejemplo, "La cantidad debe ser mayor que 0" en esa línea | Corregir la línea |
| Salir sin emitir (FA-2) | Se conserva como borrador, que se puede modificar o eliminar | UI-11 |
| Eliminar borrador | Confirmación, porque no se puede deshacer | UI-11 |

### UI-13 — Vista previa y emisión
- Actor(es): todos
- Requisitos y casos de uso: CU-08 (flujo principal, FA-1, FE-1, FE-2, FE-3), CU-21; FR-27, FR-28, FR-30 a FR-32, FR-59; RB-11, RB-13; NFR-11, NFR-13
- Acceso: UI-12 → "Revisar y emitir", o la notificación "Aprobación resuelta"
- Objetivo: ver la factura tal como saldrá en el PDF y emitirla o enviarla a aprobación

**Boceto:** ![UI-13](../prototipos/UI-13.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Vista previa | La factura como en el PDF; el número aparece como "se asignará al emitir" | — | — |
| Comprobaciones | Datos fiscales, contacto de facturación y necesidad de aprobación | — | ✓ o ⚠ en cada comprobación |
| Motivo para el aprobador | Texto | — | Obligatorio si hace falta aprobación (CU-21 FE-1) |
| Botón principal | "Emitir factura" si no necesita aprobación; "Enviar a aprobación" si la necesita | Emite / crea la solicitud | Se desactiva al pulsarlo, para no emitir dos veces (FE-2) |
| "Volver a editar" | — | Vuelve a UI-12 | — |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito sin aprobación | "Factura F-2026-000xxx emitida y enviada"; número, PDF y envío | UI-14 |
| Necesita aprobación (FA-1) | "Pendiente de aprobación"; cuando se aprueba, el usuario recibe un aviso y vuelve aquí a emitirla | UI-19 → Mis solicitudes |
| Falta un dato fiscal (FE-1) | "No se puede emitir: falta …"; la factura sigue en borrador | UI-12 o UI-06 |
| Doble pulsación o emisión simultánea (FE-2) | Se procesa una sola vez y no hay números duplicados | UI-14 |
| Solicitud rechazada (FE-3) | Notificación con el comentario del aprobador; la factura vuelve a borrador | UI-12 |

### UI-14 — Detalle de factura
- Actor(es): todos (declarar incobrable, solo Administrador)
- Requisitos y casos de uso: CU-08 (POST-2), CU-10 (FA-1, FE-1), CU-11, CU-12, CU-15, CU-16; FR-35 a FR-40, FR-43, FR-49, FR-83; RB-07, RB-10, RB-22, RB-23; NFR-20
- Acceso: UI-11, UI-05, UI-03 o la búsqueda global
- Objetivo: ver todo lo que le ha pasado a una factura y actuar según su estado

**Boceto:** ![UI-14](../prototipos/UI-14.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Cabecera | Número, estado y acciones permitidas en ese estado | "Descargar PDF", "Abrir incidencia", "Marcar en disputa", "Aplazamiento", "Rectificar", "Más" (declarar incobrable) | Una factura emitida nunca muestra "Editar" (RB-10) |
| Resumen | Cliente, tipo, serie, fechas, total y pendiente | — | — |
| Pestaña "Envíos y recordatorios" | Fecha, tipo, canal, destinatario, resultado y motivo | "Corregir contacto", "Reenviar factura" | Mensaje claro si un envío ha fallado; se muestra el próximo recordatorio |
| Pestaña "Pagos" | Pagos asociados e importe aplicado | Enlace a UI-16 | De cada factura pagada se ve el pago que la justifica (NFR-20) |
| Pestañas "Líneas", "Incidencias" e "Historial" | Contenido de la factura | — | — |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Detalle completo | Acción elegida |
| Envío fallido (CU-10 FE-1) | Aviso con el motivo; la factura no se da por notificada | Corregir contacto y reenviar |
| Reenviar (CU-10 FA-1) | "Factura reenviada"; mantiene el mismo número | Nueva fila en la tabla de envíos |
| Factura pagada (CU-11 FA-4) | No se muestran próximos recordatorios | — |
| Recordatorios pausados (RB-22) | "⏸ Recordatorios pausados hasta …" y el motivo | UI-17 |
| Intento de editar una emitida (CU-12 FE-2) | La acción no existe; se ofrece "Rectificar" | UI-15 |

### UI-15 — Factura rectificativa
- Actor(es): todos
- Requisitos y casos de uso: CU-12 (flujo principal, FA-1, FE-1), CU-21; FR-33, FR-48, FR-59; RB-10, RB-13; A-03
- Acceso: UI-14 → "Rectificar" (solo facturas emitidas)
- Objetivo: corregir una factura emitida con una nueva factura vinculada

**Boceto:** ![UI-15](../prototipos/UI-15.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Factura original | Líneas, total, cobrado y estado | Solo lectura | "No se modifica" |
| Tipo de rectificación | Parcial o total (FA-1) | Si es total, se rellena con el importe completo | — |
| Motivo y líneas corregidas | Texto y líneas | Recalcula los totales | El motivo es obligatorio |
| "Cómo queda el saldo" | Original rectificada, cobros trasladados y diferencia | Se actualiza al cambiar las líneas | Explica la regla de la Entrega 2 |
| "Enviar a aprobación" / "Cancelar" | — | Crea la solicitud (siempre necesaria) / vuelve | — |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | "Rectificativa pendiente de aprobación" | UI-14 |
| Aprobada | La rectificativa se emite y se envía; la original pasa a "Rectificada" | UI-14 de la rectificativa |
| Rechazada (FE-1) | Notificación con el comentario; la original no cambia | UI-14 |
| Cancelación | No se crea nada | UI-14 |

### UI-16 — Pagos pendientes de asociar
- Actor(es): todos (el usuario operativo, solo pagos de sus clientes)
- Requisitos y casos de uso: CU-14 (flujo principal, FA-1, FA-2, FE-1), que extiende CU-13 (FA-2, FA-3); FR-45 a FR-48; RB-12; NFR-20
- Acceso: menú "Pagos pendientes" o UI-03
- Objetivo: resolver los pagos que el sistema no ha podido asociar solo

**Boceto:** ![UI-16](../prototipos/UI-16.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Lista de pagos | Fecha, referencia, importe y estado (pendiente de asociar o con diferencia) | Al seleccionar uno, se ve su detalle | — |
| Detalle del pago | Ordenante, concepto y facturas candidatas con el motivo de la coincidencia | Elegir una factura | — |
| Motivo de la asociación | Texto | — | Obligatorio (FR-47) |
| "Asociar a …" / "Dejar pendiente" | — | Asocia / no hace nada | Si no cubre todo el importe, la factura queda con diferencia (FA-2) |
| "Asociaciones recientes" → "Deshacer" | — | Pide motivo y deshace (FA-1) | No se borra nada: queda quién y por qué |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | "Pago asociado"; la factura pasa a "Pagada" si está cubierta | Siguiente pago |
| Diferencia de importe (FA-2) | "La factura queda con diferencia de importe" | UI-14 |
| Cliente no asignado (FE-1) | "No tienes asignado a este cliente" | El pago sigue pendiente |
| Deshacer (FA-1) | "Asociación deshecha" y el motivo en el historial | El pago vuelve a estar pendiente |

### UI-17 — Incidencias, disputas y aplazamientos
- Actor(es): todos
- Requisitos y casos de uso: CU-15 (flujo principal, FA-1, FA-2, FA-3, FE-1); FR-49, FR-50, FR-62, FR-83; RB-22
- Acceso: UI-05 o UI-14 → "Abrir incidencia", "Marcar en disputa" o "Aplazamiento"; menú "Incidencias"
- Objetivo: registrar y seguir un problema de cobro, pausando los recordatorios cuando haga falta

**Boceto:** ![UI-17](../prototipos/UI-17.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Datos de la incidencia | Cliente, factura, tipo, responsable y estado de los recordatorios | "Reasignar" | Recordatorios pausados con la fecha de revisión |
| Comentarios internos | Autor, fecha y texto | "Añadir comentario" | — |
| "Cerrar incidencia" | Resolución; reanudar recordatorios | Cierra la incidencia | La resolución es obligatoria |
| Diálogo "Aplazamiento" (FA-3) | Facturas afectadas del cliente, motivo y fecha de reanudación | Pausa los recordatorios de esas facturas | Las facturas siguen como no cobradas |
| Diálogo "Marcar en disputa" (FA-1) | Motivo y fecha de revisión | Pausa los recordatorios de la factura | Obligatorios (FE-1) |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito al abrir | "Incidencia abierta" | UI-17 |
| Faltan datos (FE-1) | Error en el campo (tipo, motivo o fecha de revisión) | Se queda en el formulario |
| Llega la fecha de revisión o de reanudación | Notificación al responsable; en el aplazamiento, se reanudan los recordatorios | UI-03 |
| Cierre | "Incidencia cerrada" y la resolución guardada | UI-14 o UI-05 |

### UI-18 — Declarar factura incobrable (diálogo)
- Actor(es): Administrador, Superadministrador
- Requisitos y casos de uso: CU-16 (flujo principal, FE-1, FE-2), CU-21; FR-51, FR-74; RB-12, RB-13
- Acceso: UI-14 → "Más" → "Declarar incobrable" (solo emitidas y no pagadas; la opción no aparece al usuario operativo)
- Objetivo: dar una factura por imposible de cobrar de forma controlada

**Boceto:** ![UI-18](../prototipos/UI-18.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Datos de la factura | Cliente, pendiente y vencimiento | — | — |
| Motivo | Texto | — | Obligatorio; sin él, el botón está desactivado (FE-1) |
| Explicación | "No se marcará como pagada" | — | Diferencia incobrable de pagada (RB-12) |
| "Enviar a aprobación" / "Cancelar" | — | Crea la solicitud / cierra | — |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | "Solicitud enviada"; la factura sigue su cobro hasta que se apruebe | UI-14 |
| Aprobada | La factura pasa a "Incobrable" y se detienen sus recordatorios | UI-14 |
| Rechazada (FE-2) | Notificación con el comentario; la factura sigue pendiente | UI-14 |

### UI-19 — Bandeja de aprobaciones
- Actor(es): Administrador y Superadministrador (aprobar); todos (pestaña "Mis solicitudes")
- Requisitos y casos de uso: CU-21, CU-22 (flujo principal, FA-1, FE-1); FR-59 a FR-61, FR-74; RB-13; A-12
- Acceso: menú "Aprobaciones", UI-03 o la notificación de aprobación
- Objetivo: revisar y resolver las operaciones sensibles; el solicitante ve el estado de las suyas

**Boceto:** ![UI-19](../prototipos/UI-19.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Pestañas | Pendientes de aprobar, Mis solicitudes y Resueltas | — | El usuario operativo solo ve "Mis solicitudes" |
| Lista | Tipo, cliente, solicitante e importe | Al seleccionar una, se ve el detalle | — |
| Detalle | Solicitante, fecha, motivo y operación completa | — | — |
| Comentario | Texto | — | Obligatorio para aprobar o rechazar |
| "Aprobar" / "Rechazar" | — | Aplica o descarta la operación | Desactivados si el solicitante es el propio usuario y supera el umbral (FE-1) |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Aprobada | "Solicitud aprobada"; se aplica la operación y se avisa al solicitante | Siguiente solicitud |
| Rechazada (FA-1) | "Solicitud rechazada"; se avisa al solicitante | Siguiente solicitud |
| Propia y por encima del umbral (FE-1) | "Debe aprobarla otro administrador" | La solicitud sigue pendiente |
| Bandeja vacía | "No hay solicitudes pendientes" | — |

### UI-20 — Revisión anual de tarifas
- Actor(es): Administrador, Superadministrador
- Requisitos y casos de uso: CU-20 (flujo principal, FA-1, FA-2, FE-1), CU-21; FR-57, FR-58; RB-02, RB-03; A-09
- Acceso: menú "Revisión de tarifas", o la notificación de revisión anual
- Objetivo: revisar el rango de tarifa de cada cliente según su facturación anual

**Boceto:** ![UI-20](../prototipos/UI-20.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Progreso | Clientes revisados del total | — | — |
| Tabla | Rango actual, facturación anual, fuente y fecha del dato, rango propuesto y estado | "Introducir dato", "Proponer cambio" | El rango propuesto se calcula al introducir la facturación |
| Fecha de efecto | Fecha | — | Obligatoria; nunca cambia facturas anteriores (RB-03) |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| El rango cambia | Se crea la solicitud y el estado pasa a "Pendiente de aprobación" | UI-19 |
| El rango no cambia (FA-1) | "Sin cambio"; se registra la revisión | Siguiente cliente |
| Sin dato (FA-2) | "Pendiente de dato" | Siguiente cliente |
| Cambio rechazado (FE-1) | Se mantiene la tarifa anterior y se registra como rechazada | — |

### UI-21 — Dashboard e informes
- Actor(es): Administrador, Superadministrador
- Requisitos y casos de uso: CU-25 (flujo principal, FA-1, FA-2, FE-1, FE-2); FR-64 a FR-68; RB-21; A-07, A-17; NFR-09, NFR-14
- Acceso: menú "Dashboard e informes"
- Objetivo: conocer la situación financiera y exportar informes

**Boceto:** ![UI-21](../prototipos/UI-21.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Periodo | Semana, mes, trimestre o año (A-07) | Recalcula las cifras | — |
| Cifras | Facturado, cobrado, pendiente, vencido y tiempo medio de cobro | Al pulsar una, se abre UI-11 filtrado (FR-65) | Las mismas cifras que el PDF y la base de datos (NFR-14) |
| Gráfico y "Clientes con mayor deuda" | Evolución mensual y ranking | — | Leyenda con texto, no solo color |
| Previsión | Ingresos recurrentes del mes siguiente | — | — |
| "Generar informe" | Periodo, cliente, responsable, país, sector, estado y tipo | "Exportar CSV" / "Exportar PDF" | Los informes grandes se generan en segundo plano (FA-2) |
| "Paquete para la gestoría" | Mes o trimestre | Genera un archivo comprimido con CSV y PDF (A-17) | Aviso cuando está listo |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Cifras del periodo | UI-11 o descarga |
| Informe grande (FA-2) | "Te avisaremos cuando esté listo" | Notificación en UI-03 |
| Sin datos (FE-2) | "No hay datos para este periodo" | Elegir otro periodo |
| Usuario operativo (FE-1) | La opción no aparece; por URL, acceso denegado | UI-03 |

### UI-22 — Usuarios y asignaciones
- Actor(es): Administrador, Superadministrador
- Requisitos y casos de uso: CU-03 (flujo principal, FA-1, FA-2, FE-1); FR-05 a FR-08, FR-74; UR-19
- Acceso: menú "Usuarios"
- Objetivo: crear y mantener usuarios, sus roles y sus clientes asignados

**Boceto:** ![UI-22](../prototipos/UI-22.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Tabla de usuarios | Nombre, email, rol, número de clientes y estado | "Editar" | Los desactivados se muestran en gris |
| Formulario | Nombre, email y rol | "Guardar" | El email debe ser del dominio de Turbine (FE-1) |
| Clientes asignados | Cliente y tipo de asignación (permanente o sustitución con fechas) | "+ Asignar clientes", "Quitar" | — |
| "Desactivar usuario" | — | Pide confirmación, cierra sus sesiones y conserva sus acciones (FA-2) | Botón rojo |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | "Usuario guardado" y registro en la auditoría | UI-22 |
| Datos incorrectos (FE-1) | Error en el campo | Se queda en el formulario |
| Desactivación (FA-2) | "Usuario desactivado. Sus sesiones se han cerrado" | UI-22 |

### UI-23 — Configuración del sistema
- Actor(es): Superadministrador
- Requisitos y casos de uso: CU-26 (flujo principal, FA-1, FE-1, FE-2); FR-41, FR-73, FR-74; RB-17
- Acceso: menú "Configuración"
- Objetivo: cambiar los parámetros de negocio sin tocar el código

**Boceto:** ![UI-23](../prototipos/UI-23.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Secciones | Plazos y recordatorios, datos fiscales y logo, series, impuestos, rangos de tarifa, umbrales, dominio y plantillas de mensaje (ES/EN) | Cambian el formulario | — |
| Campos de la sección | Valores actuales | — | Se valida que sean coherentes (FE-1) |
| Aviso | "Solo afecta a las facturas nuevas" | — | RB-17 |
| "Guardar" / "Descartar cambios" | — | Guarda y registra en la auditoría / descarta | — |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | "Configuración guardada" | UI-23 |
| Valor no válido (FE-1) | Error en el campo, por ejemplo "Debe ser un número de días mayor que 0"; no se guarda nada | Corregir |
| Usuario sin permiso (FE-2) | La opción no aparece; por URL, acceso denegado | UI-03 |

### UI-24 — Auditoría y estado del sistema
- Actor(es): Superadministrador
- Requisitos y casos de uso: CU-27 (flujo principal, FA-1, FE-1); FR-74, FR-75; NFR-12, NFR-21, NFR-22; resultados de CU-09, CU-11 y CU-13
- Acceso: menú "Auditoría y estado"
- Objetivo: saber quién hizo cada acción y comprobar que los procesos automáticos funcionan

**Boceto:** ![UI-24](../prototipos/UI-24.png)

| Elemento de interfaz | Datos mostrados/introducidos | Acción o comportamiento | Validación / feedback |
|---|---|---|---|
| Pestaña "Estado del sistema" | Última generación de facturas, mensajes pendientes, errores recientes y última copia de seguridad | — | Verde, amarillo o rojo, siempre con texto |
| Tabla de ejecuciones | Proceso, periodo, inicio, procesados, fallos y resultado | "Detalle": elementos y motivo de cada fallo | — |
| Pestaña "Auditoría" | Fecha, usuario, acción, elemento y valores antes y después | Filtros por usuario, acción, cliente y fecha | Solo lectura: no hay botones de editar ni de borrar (FE-1, NFR-21) |

| Situación | Respuesta de la interfaz | Destino o recuperación |
|---|---|---|
| Éxito | Estado y registros | Detalle de una ejecución |
| Proceso con fallos (NFR-12) | Se marca la ejecución y se indica el motivo de cada fallo | Detalle |
| Stripe no disponible (CU-13 FE-2) | Ejecución con fallo "Pasarela no disponible"; la siguiente la recupera | — |

## 5. Decisiones de usabilidad y accesibilidad

| Principio | Decisión concreta | Pantalla(s) |
|---|---|---|
| Consistencia y estándares | La misma estructura en todas las pantallas: barra superior, menú lateral, título con acciones arriba a la derecha y botones Guardar/Cancelar abajo a la derecha (NFR-04). Los mismos nombres de estado que en el modelo de datos (RB-09, RB-20) | Todas |
| Visibilidad del estado y feedback | Etiquetas de estado en listados y fichas (FR-79). Contadores de trabajo pendiente en la pantalla de trabajo y en el menú. Mensaje de confirmación después de cada acción. Aviso cuando un proceso en segundo plano termina (NFR-09) | UI-03, UI-04, UI-11, UI-14, UI-24 |
| Prevención de errores | Vista previa antes de emitir (FR-27) y del CSV antes de importar (FR-71). Prorrateo visible antes de confirmar el alta (FR-17). "Qué va a pasar" antes de una baja. Los botones se desactivan mientras haya errores o al pulsarlos (doble envío, NFR-11). Se confirma solo lo irreversible o lo que afecta a varios elementos (NFR-04) | UI-07, UI-08, UI-10, UI-12, UI-13 |
| Mensajes de error comprensibles | Cada error aparece junto al campo e indica qué falla y por qué, sin códigos técnicos (NFR-03) | UI-06, UI-08, UI-12, UI-23 |
| Eficiencia y simplicidad | Búsqueda global siempre visible (FR-69). Desde la pantalla de trabajo se va directamente al elemento que hay que resolver (FR-63). Catálogo de conceptos (FR-22). Cada rol solo ve sus opciones. Alta de cliente y suscripción en dos formularios cortos (NFR-01) | UI-03, UI-05, UI-12 |
| Ayuda sin formación previa | Las consecuencias de cada acción se explican en la propia pantalla: aprobaciones, pausas, bajas y rectificativas (NFR-02) | UI-08, UI-09, UI-10, UI-15, UI-18 |
| Accesibilidad | Todos los campos tienen etiqueta visible. El estado nunca se indica solo con color: siempre hay texto o icono. Hay contraste suficiente. Todo se puede usar con teclado (Tab, Enter y Esc para cerrar diálogos) (NFR-07) | Todas |
| Adaptación a móvil y tablet | En pantallas pequeñas, el menú lateral pasa a un menú desplegable (☰), las tablas se convierten en tarjetas y los botones principales ocupan todo el ancho. No hay desplazamiento horizontal a 360 px (NFR-05) | [UI-03 móvil](../prototipos/UI-03-movil.png), [UI-05 móvil](../prototipos/UI-05-movil.png) |
| Seguridad visible | No se dice si el email existe en la recuperación de contraseña. Las opciones sin permiso no se muestran y el acceso por URL se deniega (NFR-15) | UI-01, UI-02, menú |

**Bocetos para móvil (360 px):**

![UI-03 móvil](../prototipos/UI-03-movil.png) ![UI-05 móvil](../prototipos/UI-05-movil.png)

## 6. Coherencia con el diseño del sistema

Cada acción de la interfaz llama a una operación de las clases de la Entrega 2 (`entrega2/diagramas/Clases/diagrama_clases.puml`). Las pantallas forman parte del componente "Interfaz web" de la arquitectura y llaman a los servicios de la capa de negocio.

| Caso de uso | Pantalla y acción | Componente / operación del diseño | Requisito |
|---|---|---|---|
| CU-01 | UI-01 / Entrar | `UsuarioOperativo.iniciarSesion()`, `cerrarSesion()` | FR-01, FR-02, FR-04 |
| CU-02 | UI-02 / Enviar enlace | `UsuarioOperativo.recuperarContrasena()` | FR-03 |
| CU-03 | UI-22 / Guardar, asignar, desactivar | `Administrador.crearUsuario()`, `asignarCliente()`, `desactivarUsuario()`; `AsignacionCliente` | FR-05 a FR-07 |
| CU-04 | UI-06 / Guardar cliente | `ServicioClientes.crearCliente()`; `Cliente.reactivar()` (FA-5); `ClienteContacto` | FR-09 a FR-14, FR-56, FR-82 |
| CU-04 | UI-05 / Historial y saldo | `Cliente.calcularSaldo()` | FR-15, FR-48 |
| CU-05 | UI-07 / Importar filas válidas | `ServicioClientes.importarCSV()` → `ImportacionCSV` | FR-71, FR-72 |
| CU-06 | UI-08 / Confirmar alta | `ServicioClientes.prepararAlta()` (`Cliente.tieneDatosFiscalesCompletos()`, `Suscripcion.calcularProrrateo()`) y `confirmarAlta()` (`Suscripcion.activar()` o `Cliente.marcarPendienteActivacion()`) — secuencia CU-06 | FR-16 a FR-20 |
| CU-06 | UI-08 / Excepción comercial | `ExcepcionComercial`, `ServicioAprobaciones.solicitar()` | FR-81 |
| CU-06 | UI-09 / Pausar | `ServicioClientes.pausarSuscripcion()` → `Suscripcion.pausar()` → `Pausa` | FR-52 |
| CU-07 | UI-12 / Añadir líneas y guardar | `ServicioFacturacion.crearFacturaPuntual()`, `Factura.anadirLinea()`, `calcularTotales()`, `LineaFactura.calcularImporte()`; `Concepto`, `Impuesto` | FR-21, FR-22, FR-29, FR-80 |
| CU-08 | UI-13 / Emitir | `Factura.necesitaAprobacion()`, `ServicioFacturacion.emitirFactura()` → `Factura.emitir()`, `Serie.siguienteNumero()`, `ServicioFacturacion.generarPDF()` | FR-27, FR-28, FR-30 a FR-32 |
| CU-10 | UI-14 / Reenviar factura | `ServicioEnvios.enviarFactura()`, `Envio.registrarResultado()` | FR-35 a FR-38 |
| CU-11 | UI-14 / Próximos recordatorios | `ServicioCobros.enviarRecordatoriosDelDia()`, `ServicioEnvios.enviarRecordatorio()` | FR-39 a FR-41 |
| CU-12 | UI-15 / Enviar a aprobación | `ServicioFacturacion.crearRectificativa()`; al aprobarse, `Factura.marcarRectificada()` y `ServicioFacturacion.trasladarCobros()` — secuencia CU-12 | FR-33, FR-48 |
| CU-13 | UI-03, UI-16, UI-24 / Resultados | `ServicioCobros.consultarPagos()`, `Pago.marcarPendienteAsociar()`, `EjecucionProceso.registrarFallo()` — secuencia CU-13 | FR-42 a FR-46 |
| CU-14 | UI-16 / Asociar, deshacer | `ServicioCobros.asociarPago()` → `Conciliacion`; `Conciliacion.deshacer()` | FR-45 a FR-47 |
| CU-15 | UI-17 / Abrir, disputa, aplazamiento, cerrar | `ServicioCobros.abrirIncidencia()`, `registrarAplazamiento()`, `Factura.pausarRecordatorios()`, `Incidencia.anadirComentario()`, `resolver()`, `reanudarRecordatorios()` | FR-49, FR-50, FR-83 |
| CU-16 | UI-18 / Enviar a aprobación | `ServicioAprobaciones.solicitar()`; al aprobarse, `ServicioFacturacion.declararIncobrable()` | FR-51 |
| CU-17 | UI-10 / Confirmar baja | `ServicioClientes.comprobarBaja()`, `registrarBaja()` → `Cliente.solicitarBaja()` → `Baja` — secuencia CU-17 | FR-53 a FR-55 |
| CU-18, CU-19 | Sin pantalla (API REST) | `ServicioClientes.registrarBaja()` con origen API; `Cliente.tieneFacturasPendientes()` | FR-76 a FR-78 |
| CU-20 | UI-20 / Proponer cambio | `RevisionTarifa.proponerRango()`, `aplicar()`; `RangoTarifa.contiene()`; `ServicioAprobaciones.solicitar()` | FR-57, FR-58 |
| CU-21 | UI-13, UI-15, UI-18, UI-20 / Enviar a aprobación; UI-19 / Mis solicitudes | `ServicioAprobaciones.solicitar()` → `SolicitudAprobacion` | FR-59, FR-60 |
| CU-22 | UI-19 / Aprobar, rechazar | `Administrador.resolverSolicitud()`, `ServicioAprobaciones.resolver()`, `SolicitudAprobacion.aprobar()`, `rechazar()` | FR-60, FR-61 |
| CU-23 | UI-03 / Marcar leída o resuelta | `Notificacion.marcarLeida()`; `ServicioEnvios.notificarResponsable()` | FR-62, FR-63 |
| CU-24 | Búsqueda global, UI-04, UI-11 | `ServicioClientes.buscar()`, `UsuarioOperativo.puedeGestionar()` | FR-08, FR-34, FR-69, FR-70, FR-79 |
| CU-25 | UI-21 / Cifras, informes, paquete | `Administrador.consultarDashboard()`, `generarInforme()`, `exportarPaqueteGestoria()` | FR-64 a FR-68 |
| CU-26 | UI-23 / Guardar | `Superadministrador.modificarParametro()` → `Parametro`, `RegistroAuditoria` | FR-41, FR-73 |
| CU-27 | UI-24 / Filtrar, ver ejecución | `Superadministrador.consultarAuditoria()`, `EjecucionProceso` | FR-74, FR-75 |

### Contrato de interfaz de sistema (API REST)

La API no tiene pantallas, pero es la otra interfaz del sistema (componente "API REST" de la arquitectura). Usa los mismos servicios que la interfaz web, así que aplica las mismas reglas y permisos (FR-78).

**Consultar facturas pendientes de un cliente (CU-19)**
- Operación / proveedor / consumidor: `GET /api/clientes/{idFiscal}/facturas-pendientes` / sistema de facturación / sistema externo de Turbine
- Entradas: identificador fiscal del cliente (texto, en la ruta); token de autenticación (cabecera)
- Salidas: JSON con `tienePendientes` (booleano) y, si las hay, la lista de facturas pendientes con su número, vencimiento e importe pendiente
- Precondiciones y postcondiciones: el sistema externo está autenticado y tiene permiso; la consulta no modifica datos
- Errores y restricciones: 401 sin token o token no válido; 403 sin permiso; 404 si el cliente no existe. Comunicación por HTTPS (NFR-16)

**Comunicar una solicitud de baja (CU-18)**
- Operación / proveedor / consumidor: `POST /api/clientes/{idFiscal}/bajas` / sistema de facturación / sistema externo de Turbine
- Entradas: identificador fiscal (ruta); fecha efectiva (fecha ISO 8601, en el cuerpo); token (cabecera)
- Salidas: 201 con la baja registrada (estado del cliente "Baja solicitada", fecha efectiva y número de facturas pendientes)
- Precondiciones y postcondiciones: el cliente tiene una suscripción activa o pausada; la baja se registra con origen API y sigue las mismas reglas que la manual (RB-14), así que las facturas pendientes se siguen reclamando
- Errores y restricciones: 401/403 como arriba; 404 cliente inexistente; 409 si ya tiene una baja registrada; 422 si la fecha no es válida. Repetir la misma petición no crea una segunda baja (NFR-11)

La documentación completa de la API se entregará con la implementación (NFR-25).

## 7. Revisión del diseño

**Método.** El equipo ha hecho una revisión interna de los bocetos comparándolos uno a uno con la especificación de los casos de uso (Entrega 1) y con los diagramas de clases y de secuencia (Entrega 2). Se ha comprobado que:
- cada flujo alternativo y de excepción tiene una respuesta visible en alguna pantalla;
- los estados, los importes y las fechas de los ejemplos son coherentes entre todas las pantallas;
- cada acción corresponde a una operación del diagrama de clases.

No se han hecho pruebas con usuarios reales.

**Problemas detectados y cambios hechos durante la revisión:**

| Problema detectado | Cambio realizado |
|---|---|
| En el primer boceto, una factura en borrador tenía número, lo que contradice RB-11 (el número se asigna al emitir) | Los borradores aparecen como "— (borrador)" en todos los listados, y la vista previa indica "se asignará al emitir" |
| Tras una aprobación, el borrador se emitía solo, pero CU-08 FA-1 dice que la emisión continúa en el paso 5 (confirma el usuario) | El usuario recibe el aviso y emite la factura desde UI-13. Si se rechaza, vuelve a borrador (FE-3) |
| El diálogo de aplazamiento permitía elegir facturas de clientes distintos, pero el aplazamiento se negocia con un cliente (FR-83) | Solo se ofrecen las facturas pendientes del cliente desde el que se abre |
| La rectificativa no explicaba qué pasaba con lo ya cobrado | Se añadió el panel "Cómo queda el saldo", con la regla de la Entrega 2 (`trasladarCobros`) |
| El aviso de separación de funciones aparecía en una solicitud que no superaba el umbral | Se dejó como ejemplo genérico y se indica que los botones se desactivan solo cuando se cumple la condición de FR-61 |
| Las pantallas de administración no indicaban qué rol las ve | El menú lateral cambia según el rol, y los diagramas de navegación indican el rol en cada transición |
| "Marcar como resuelta" una notificación (FR-62) no tenía una operación propia en el diagrama de clases (solo el atributo `resuelta`) | Se añade la operación `Notificacion.marcarResuelta()` al diagrama de clases de la Entrega 2 |

**Pruebas pendientes.** Cuando haya una versión navegable, se comprobarán los criterios de NFR-01 (alta de cliente con suscripción en menos de 1 minuto) y NFR-02 (un usuario sin formación da de alta un cliente sin ayuda), con al menos un usuario que no conozca la aplicación.
