# Manual de usuario
**Aplicación:** Turbine · Facturación y cobros · **Equipo:** Sapitos · **Versión:** 1.0 (Entrega 3)

## 1. Introducción

La aplicación de facturación y cobros de Turbine permite al personal administrativo:
- registrar clientes y sus suscripciones;
- emitir facturas y enviarlas por email y WhatsApp;
- seguir los cobros hasta que se pagan.

También avisa cada día de lo que hay que resolver: facturas vencidas, pagos sin asociar, envíos que han fallado o solicitudes pendientes de aprobar.

Va dirigida a los empleados de Turbine. Cada uno usa la aplicación con uno de estos tres perfiles:

| Perfil | Qué puede hacer |
|---|---|
| **Usuario operativo** | Trabajar con sus clientes asignados: altas, suscripciones, facturas, envíos, cobros e incidencias |
| **Administrador** | Todo lo anterior con todos los clientes, y además aprobar solicitudes, revisar tarifas, gestionar usuarios y consultar el dashboard y los informes |
| **Superadministrador** | Todo lo anterior, y además cambiar la configuración y consultar la auditoría y el estado del sistema |

> Este manual describe el **diseño** de la aplicación: todavía no existe una versión que se pueda usar. Las imágenes son bocetos de las pantallas (apartado `prototipos/` de la entrega) y los datos que aparecen en ellas son inventados.

## 2. Primer acceso

**Qué necesitas:**
- un ordenador, una tablet o un móvil con navegador web e Internet;
- tu **cuenta corporativa de Turbine**, que crea un administrador. No hace falta instalar nada.

**Iniciar sesión**
1. Abre la dirección de la aplicación que te haya dado Turbine. Aparece la pantalla **Inicio de sesión**.
2. Escribe tu **Email corporativo** y tu **Contraseña**.
3. Pulsa **Entrar**. Se abre tu **Pantalla de trabajo**.

![Inicio de sesión](../prototipos/UI-01.png)

**Si algo sale mal:**
| Mensaje | Qué significa | Qué hacer |
|---|---|---|
| "Solo se admiten cuentas corporativas de Turbine" | El email no es de la empresa | Usa tu email de Turbine |
| "El email o la contraseña no son correctos" | Uno de los dos está mal escrito | Revísalos y vuelve a intentarlo |
| "El acceso a esta cuenta está bloqueado temporalmente" | Ha habido varios intentos fallidos seguidos | Espera un rato y vuelve a intentarlo |
| "Esta cuenta está desactivada" | Un administrador ha desactivado tu usuario | Habla con un administrador |
| "Tu sesión se cerró por inactividad" | Has estado un tiempo sin usar la aplicación | Vuelve a entrar |

**Si has olvidado la contraseña**
1. En la pantalla de inicio de sesión, pulsa **He olvidado mi contraseña**.
2. Escribe tu email corporativo y pulsa **Enviar enlace**. Por seguridad, el mensaje de confirmación es siempre el mismo, exista o no la cuenta.
3. Abre el enlace que recibirás por email. Escribe tu **Nueva contraseña** dos veces y pulsa **Guardar contraseña**.
4. Vuelve a la pantalla de inicio de sesión y entra con la contraseña nueva.

El enlace caduca pasado un tiempo. Si ves "Este enlace ha caducado", pulsa **Pedir un enlace nuevo**.

![Recuperar contraseña](../prototipos/UI-02.png)

## 3. Visión general de la interfaz

Todas las pantallas tienen la misma estructura:

![Pantalla de trabajo](../prototipos/UI-03.png)

- **Barra superior (arriba, en oscuro):**
  - **Buscador**: encuentra un cliente o una factura escribiendo su nombre, NIF, contacto, email o número de factura. Está siempre a mano, por ejemplo cuando atiendes una llamada.
  - **Campana 🔔**: tus avisos. El número rojo indica cuántos tienes sin leer.
  - **Tu nombre y tu perfil**: desde aquí cierras la sesión.
- **Menú lateral (izquierda):** las secciones de la aplicación. Solo ves las de tu perfil:
  - **Todos:** Pantalla de trabajo, Clientes, Facturas, Pagos pendientes, Incidencias y Aprobaciones.
  - **Administración** (Administrador y Superadministrador): Dashboard e informes, Revisión de tarifas y Usuarios.
  - **Sistema** (solo Superadministrador): Configuración, y Auditoría y estado.

  Los números rojos del menú indican trabajo pendiente.
- **Contenido:** el título de la pantalla está arriba y los botones de las acciones principales, arriba a la derecha. En los formularios, **Guardar** y **Cancelar** están siempre abajo a la derecha. Los campos obligatorios llevan un asterisco (*).

**Colores de los estados.** Los estados (de un cliente, una factura o un pago) se muestran como una etiqueta con texto y color:
- verde: todo bien, por ejemplo "Pagada" o "Activo";
- amarillo: hay que estar atento, por ejemplo "Diferencia de importe" o "Pausado";
- rojo: hay un problema, por ejemplo "Vencida" o "Envío fallido";
- azul: información, por ejemplo "Pendiente de aprobación".

**Desde el móvil o la tablet,** el menú lateral se abre con el botón ☰ y las tablas se ven como tarjetas.

![Pantalla de trabajo en el móvil](../prototipos/UI-03-movil.png)

**Lo que la aplicación hace sola.** No tienes que hacer nada para que ocurra lo siguiente, pero verás los resultados en tu Pantalla de trabajo:
- **Día 1 de cada mes:** genera y envía las facturas mensuales de las suscripciones activas.
- **Cada día:**
  - envía los recordatorios de pago: a los 3 días de emitir la factura, el día del vencimiento y, después, cada 3 días hasta que se pague;
  - consulta los pagos recibidos y los asocia a sus facturas;
  - aplica las bajas y pausas que empiezan ese día.
- **Si algo falla** (un email que rebota, un pago que no sabe a qué factura asociar…), te avisa para que lo resuelvas.

## 4. Operaciones principales

### Para todos los perfiles

### 4.1. Ver qué tengo que hacer hoy
**Quién puede realizarla:** todos los perfiles. El usuario operativo ve solo sus clientes; el administrador, todos.

**Antes de empezar:** haber iniciado sesión.

**Pasos:**
1. Abre **Pantalla de trabajo** en el menú. Es la pantalla que aparece al entrar.
2. Mira los cinco contadores de arriba: facturas que vencen en los próximos 3 días, facturas vencidas, pagos pendientes de asociar, envíos fallidos y tus solicitudes pendientes de aprobación. Pulsa un contador para ver solo esos elementos.
3. En la lista **Para resolver hoy**, pulsa **Resolver** o **Abrir** en cada fila. Te lleva directamente a la factura, al pago o a la solicitud.
4. En el panel **Notificaciones**, marca cada aviso como **Leída** o como **Resuelta** cuando lo hayas atendido.

**Resultado esperado:** la lista se va vaciando a medida que resuelves cada elemento.

**Si algo sale mal:** si no tienes nada pendiente, verás "No tienes tareas pendientes para hoy". Eso es normal.

### 4.2. Buscar un cliente o una factura
**Quién puede realizarla:** todos los perfiles.

**Antes de empezar:** el usuario operativo solo encuentra sus clientes asignados.

**Pasos:**
1. Escribe en el **buscador** de la barra superior el nombre, la razón social, el NIF, un contacto, un email o un número de factura.
2. Elige el resultado. Se abre la ficha del cliente o el detalle de la factura.
3. Otra forma: abre **Clientes** (o **Facturas**) en el menú y usa los filtros (país, sector, estado, tipo, fechas…). Pulsa **Limpiar filtros** para volver a verlo todo.

![Listado de clientes](../prototipos/UI-04.png)

**Resultado esperado:** ves la lista filtrada y, al pulsar una fila, la ficha completa.

**Si algo sale mal:**
- "Ningún cliente coincide con el filtro": cambia o limpia los filtros.
- "No tienes permiso para ver esta página": el cliente no está asignado a ti. Pide a un administrador que te lo asigne.

### 4.3. Consultar la ficha de un cliente
**Quién puede realizarla:** todos los perfiles (el usuario operativo, solo de sus clientes).

**Antes de empezar:** localizar al cliente (apartado 4.2).

**Pasos:**
1. Abre el cliente. Arriba ves su nombre, su estado y lo que ha **facturado**, **cobrado** y tiene **pendiente de cobro**.
2. Usa las pestañas para ver cada parte: **Resumen**, **Contactos**, **Suscripción**, **Facturas**, **Pagos**, **Incidencias** e **Historial**. El historial muestra todo lo que le ha pasado al cliente: alta, facturas, pagos, cambios de tarifa, bajas…
3. Desde aquí puedes hacer las acciones sobre el cliente: **Editar**, **Abrir incidencia**, **+ Factura puntual** y, en **Más ▾**, pausar la suscripción, solicitar la baja o pedir una excepción comercial.

![Ficha de cliente](../prototipos/UI-05.png)

**Resultado esperado:** toda la información del cliente en una sola pantalla.

**Si algo sale mal:** si un contacto tiene el aviso "El último envío a este email rebotó", corrige su email (apartado 4.4) y reenvía la factura (apartado 4.10).

### 4.4. Dar de alta un cliente
**Quién puede realizarla:** todos los perfiles.

**Antes de empezar:** tener los datos fiscales de la empresa y, al menos, un contacto para enviar las facturas.

**Pasos:**
1. En **Clientes**, pulsa **+ Nuevo cliente**.
2. Rellena **Datos de la empresa**: nombre comercial, razón social, identificador fiscal, país, dirección fiscal, moneda, sector y responsable interno.
3. En **Personas de contacto**, pulsa **+ Nuevo contacto** y rellena el nombre, la función (por ejemplo, Facturación), el email, el teléfono y el idioma. Marca **WhatsApp** solo si el contacto ha dado su consentimiento. Si la persona ya es contacto de otro cliente, usa **Añadir contacto existente**.
4. Pulsa **Guardar cliente**.

![Alta de cliente](../prototipos/UI-06.png)

**Resultado esperado:** "Cliente guardado" y se abre su ficha. El siguiente paso es darle de alta la suscripción (apartado 4.6).

**Si algo sale mal:**
- **Un campo marcado en rojo** con el motivo (por ejemplo, "Falta la dirección fiscal"): complétalo y vuelve a guardar.
- **"Ya existe un cliente con este identificador fiscal"**: ese cliente ya está en el sistema. Pulsa **Abrir su ficha** en vez de crearlo otra vez.
- **"Este cliente ya existió"**: se dio de baja en el pasado. Pulsa **Reactivar** para recuperar su ficha con todo su historial.
- **Para modificar un cliente**, pulsa **Editar** en su ficha. Si quitas el único contacto de facturación, la aplicación te pedirá confirmación, porque el cliente no podría recibir facturas.

### 4.5. Importar varios clientes desde un fichero CSV
**Quién puede realizarla:** todos los perfiles.

**Antes de empezar:** tener los clientes en un fichero CSV, por ejemplo exportado de una hoja de cálculo.

**Pasos:**
1. En **Clientes**, pulsa **Importar CSV**.
2. **Paso 1 · Fichero:** elige el fichero.
3. **Paso 2 · Columnas:** indica qué columna del fichero corresponde a cada dato (nombre, NIF, email…).
4. **Paso 3 · Vista previa:** revisa cuántas filas son válidas, cuántas tienen errores y cuántas están duplicadas. Cada fila indica su resultado y el motivo.
5. Pulsa **Importar N filas válidas**.
6. **Paso 4 · Resumen:** consulta las filas creadas y las rechazadas. Puedes descargar las rechazadas, corregirlas e importarlas otra vez.

![Importar CSV](../prototipos/UI-07.png)

**Resultado esperado:** los clientes válidos aparecen en el listado de clientes.

**Si algo sale mal:**
- "El fichero no es un CSV válido": revisa el formato del fichero.
- Si ninguna fila es válida, el botón de importar no se activa. Corrige el fichero con los motivos que indica la vista previa.
- Si te arrepientes, pulsa **Cancelar importación**: no se importa nada.

### 4.6. Dar de alta la suscripción de un cliente
**Quién puede realizarla:** todos los perfiles.

**Antes de empezar:** el cliente debe estar dado de alta y tener todos sus datos fiscales.

**Pasos:**
1. En la ficha del cliente, pulsa **Crear suscripción**.
2. Elige la **Fecha de inicio** y el **Rango de tarifa**.
3. En **Condiciones de pago**, deja la general (5 días naturales) o marca **Pactadas con el cliente** y escribe los días acordados.
4. Si se ha acordado un descuento temporal, meses gratis o un precio especial, elígelo en **Excepción comercial**. Necesitará la aprobación de un administrador.
5. Revisa el panel **Importe del primer mes**. Si el cliente empieza a mitad de mes, solo paga los días que quedan; el panel muestra la cuenta. Por ejemplo, del 18 al 31 de diciembre son 14 de 31 días: 89,00 € × 14 / 31 = 40,19 € más IVA.
6. Pulsa **Confirmar alta**.

![Alta de suscripción](../prototipos/UI-08.png)

**Resultado esperado:** "Suscripción activada", el cliente pasa a **Activo** y se emite la factura del primer mes. Desde entonces, el día 1 de cada mes se emite su factura mensual completa.

**Si algo sale mal:**
- **"No se puede activar la suscripción: faltan…"**: pulsa **Completar datos del cliente**, añade lo que falta y vuelve a intentarlo.
- **Fecha de inicio futura:** no es un error. El cliente queda **Pendiente de activación** hasta esa fecha y no se le factura nada antes.

### 4.7. Pausar la suscripción de un cliente
**Quién puede realizarla:** todos los perfiles.

**Antes de empezar:** el cliente debe tener la suscripción activa.

**Pasos:**
1. En la ficha del cliente, pulsa **Pausar suscripción**.
2. Escribe el **Motivo**, el **Inicio de la pausa** y la **Reactivación prevista**.
3. Lee el aviso: mientras dura la pausa no se generan facturas nuevas, pero las que ya se habían emitido se siguen cobrando.
4. Pulsa **Pausar suscripción**.

![Pausar suscripción](../prototipos/UI-09.png)

**Resultado esperado:** el cliente pasa a **Pausado**. El día de la reactivación prevista recibirás un aviso para confirmarla.

**Si algo sale mal:** si falta un dato o la fecha de reactivación es anterior a la de inicio, verás el error debajo del campo. Corrígelo y vuelve a pulsar el botón.

### 4.8. Dar de baja a un cliente
**Quién puede realizarla:** todos los perfiles (el usuario operativo, solo sus clientes).

**Antes de empezar:** saber la fecha a partir de la cual el cliente deja de estar suscrito.

**Pasos:**
1. En la ficha del cliente, pulsa **Más ▾** y luego **Solicitar baja**.
2. Escribe la **Fecha efectiva de la baja**.
3. Lee el apartado **Qué va a pasar**. Si el cliente tiene facturas sin pagar, aparece un aviso con el importe pendiente.
4. Pulsa **Confirmar baja**, o **Cancelar** si no quieres seguir.

![Baja de cliente](../prototipos/UI-10.png)

**Resultado esperado:**
- Hasta la fecha efectiva, el cliente aparece como **Baja solicitada**.
- Desde esa fecha no se le generan más facturas mensuales y pasa a **Inactivo**.
- **Las facturas pendientes se siguen reclamando** hasta que las pague: la baja no cancela la deuda.
- No se borra ningún dato del cliente, y se le puede reactivar más adelante.

**Si algo sale mal:** si no ves la opción, el cliente no está asignado a ti.

### 4.9. Crear y emitir una factura puntual
**Quién puede realizarla:** todos los perfiles.

**Antes de empezar:** el cliente debe tener sus datos fiscales completos y un contacto de facturación activo. Las facturas mensuales no se crean a mano: las genera la aplicación el día 1.

**Pasos:**
1. En la ficha del cliente o en **Facturas**, pulsa **+ Factura puntual**.
2. Comprueba el **Cliente** y elige la **Serie**.
3. Añade las líneas con **+ Añadir línea** o con **+ Concepto del catálogo**. En cada línea indica el concepto, la cantidad, el precio, el descuento y el impuesto. Los totales se calculan solos.
4. Pulsa **Revisar y emitir ›**. Si quieres terminarla más tarde, pulsa **Guardar borrador**.
5. En la **vista previa** verás la factura tal como la recibirá el cliente, y las **Comprobaciones** (datos fiscales, contacto, si necesita aprobación).
6. Pulsa el botón final:
   - **Emitir factura**, si no necesita aprobación;
   - **Enviar a aprobación**, si la necesita (tiene descuento o supera 2.000 €). En ese caso escribe antes el **Motivo para el aprobador**.

![Editor de factura](../prototipos/UI-12.png)

![Vista previa y emisión](../prototipos/UI-13.png)

**Resultado esperado:**
- **Si se emite:** "Factura emitida y enviada". La factura recibe su número, se genera el PDF y se envía al cliente.
- **Si va a aprobación:** queda como **Pendiente de aprobación**. Cuando un administrador la apruebe, recibirás un aviso y podrás emitirla desde la misma vista previa.

**Si algo sale mal:**
- **Una línea en rojo** (por ejemplo, "La cantidad debe ser mayor que 0"): corrígela. El botón **Revisar y emitir** no se activa mientras haya errores.
- **"No se puede emitir: falta…"**: completa los datos del cliente. La factura sigue en borrador.
- **La solicitud ha sido rechazada:** recibirás un aviso con el comentario del administrador y la factura vuelve a borrador para que la corrijas.
- **Una factura emitida no se puede modificar.** Para corregirla hay que hacer una rectificativa (apartado 4.11).

### 4.10. Consultar una factura y reenviarla
**Quién puede realizarla:** todos los perfiles.

**Antes de empezar:** localizar la factura (apartado 4.2).

**Pasos:**
1. Abre la factura. Arriba ves su estado, sus fechas, el total y lo que queda pendiente.
2. En la pestaña **Envíos y recordatorios** ves cada envío: la fecha, el canal (email o WhatsApp), el destinatario, si ha llegado y, si ha fallado, el motivo. También se indica cuándo será el próximo recordatorio.
3. Si un envío ha fallado, pulsa **Corregir contacto**, corrige el email o el teléfono y luego pulsa **Reenviar factura**.
4. Las demás pestañas muestran las **Líneas**, los **Pagos** recibidos, las **Incidencias** y el **Historial**. Con **Descargar PDF** obtienes la factura.

![Detalle de factura](../prototipos/UI-14.png)

**Resultado esperado:** "Factura reenviada" y una nueva fila en la tabla de envíos. La factura **mantiene el mismo número**.

**Si algo sale mal:** si el envío vuelve a fallar, comprueba con el cliente su email o su teléfono. Mientras un envío no llegue, la factura no se considera notificada.

### 4.11. Rectificar una factura emitida
**Quién puede realizarla:** todos los perfiles. Siempre necesita la aprobación de un administrador.

**Antes de empezar:** la factura debe estar emitida. Las facturas emitidas nunca se modifican: se corrigen con una factura rectificativa.

**Pasos:**
1. En el detalle de la factura, pulsa **Rectificar**.
2. Elige el **Tipo de rectificación**: **Parcial**, para corregir datos o importes, o **Total**, para anular la factura entera.
3. Escribe el **Motivo** y corrige las líneas.
4. Revisa **Cómo queda el saldo cuando se apruebe**. Lo que el cliente ya hubiera pagado se descuenta de la rectificativa.
5. Pulsa **Enviar a aprobación**.

![Factura rectificativa](../prototipos/UI-15.png)

**Resultado esperado:** "Rectificativa pendiente de aprobación". Cuando se apruebe:
- la rectificativa se emite y se envía al cliente;
- la factura original pasa a **Rectificada** y deja de reclamarse;
- el cliente solo debe la diferencia.

**Si algo sale mal:** si se rechaza, recibirás un aviso con el comentario. La factura original no cambia.

### 4.12. Asociar a mano un pago a su factura
**Quién puede realizarla:** todos los perfiles (el usuario operativo, solo pagos de sus clientes).

**Antes de empezar:** que haya pagos en **Pagos pendientes**. Aparecen cuando la aplicación no ha podido asociar sola un pago (no traía referencia) o cuando el importe no coincide con la factura.

**Pasos:**
1. Abre **Pagos pendientes** en el menú, o pulsa **Resolver** en la Pantalla de trabajo.
2. Selecciona el pago. Verás quién lo ha pagado, el concepto y las **Facturas candidatas**.
3. Elige la factura correcta.
4. Escribe el **Motivo de la asociación** (por ejemplo, "El cliente confirma por email que es el pago de diciembre").
5. Pulsa **Asociar a…**. Si todavía no lo tienes claro, pulsa **Dejar pendiente**.

![Pagos pendientes](../prototipos/UI-16.png)

**Resultado esperado:** "Pago asociado". La factura pasa a **Pagada** si el pago cubre todo lo pendiente. Si no lo cubre, queda con **Diferencia de importe**.

**Si algo sale mal:**
- **Te has equivocado de factura:** en **Asociaciones recientes**, pulsa **Deshacer** y escribe el motivo. El pago vuelve a quedar pendiente y queda registrado quién lo deshizo y por qué.
- **"No tienes asignado a este cliente":** pídele a un administrador que lo asocie o que te asigne el cliente.

### 4.13. Registrar una disputa, una incidencia o un aplazamiento
**Quién puede realizarla:** todos los perfiles.

**Antes de empezar:** según el caso:
- **Disputa:** el cliente no está de acuerdo con una factura.
- **Incidencia:** cualquier otro problema con un cobro.
- **Aplazamiento:** has acordado con el cliente, por ejemplo por teléfono, que pagará más tarde.

**Pasos:**
1. En la ficha del cliente o en el detalle de la factura, pulsa **Abrir incidencia**, **Marcar en disputa** o **Aplazamiento**.
2. Rellena los datos que pide:
   - **disputa:** el motivo y la fecha de revisión;
   - **aplazamiento:** las facturas afectadas, el motivo y la fecha en la que se reanudan los recordatorios.
3. Guarda. **Los recordatorios de esas facturas se pausan** hasta la fecha indicada.
4. En la pantalla de la incidencia, añade lo que vaya ocurriendo con **Añadir comentario**.
5. Cuando se resuelva, escribe la **Resolución**, marca si quieres **Reanudar los recordatorios de la factura** y pulsa **Cerrar incidencia**.

![Incidencias, disputas y aplazamientos](../prototipos/UI-17.png)

**Resultado esperado:** la factura muestra "Recordatorios pausados hasta…". Cuando llega la fecha de revisión o de reanudación, recibes un aviso.

**Si algo sale mal:**
- Si falta un dato obligatorio (el tipo, el motivo o la fecha), se indica en el propio campo.
- No se puede cerrar una incidencia sin escribir la resolución.
- Un aplazamiento no da la factura por pagada: sigue pendiente.

### 4.14. Consultar el estado de mis solicitudes de aprobación
**Quién puede realizarla:** todos los perfiles.

**Antes de empezar:** haber enviado alguna solicitud: una factura con descuento o de importe alto, una rectificativa, una excepción comercial…

**Pasos:**
1. Abre **Aprobaciones** en el menú.
2. Abre la pestaña **Mis solicitudes**.
3. Selecciona una solicitud para ver su estado y, si ya está resuelta, el comentario del administrador.

**Resultado esperado:** sabes si cada solicitud está pendiente, aprobada o rechazada. Cuando se resuelve, también recibes un aviso.

**Si algo sale mal:** si una solicitud lleva mucho tiempo pendiente, coméntalo con un administrador.

### Para administradores

### 4.15. Aprobar o rechazar solicitudes
**Quién puede realizarla:** Administrador y Superadministrador.

**Antes de empezar:** que haya solicitudes pendientes. Verás el número en el menú **Aprobaciones**.

**Pasos:**
1. Abre **Aprobaciones**, pestaña **Pendientes de aprobar**.
2. Selecciona una solicitud. Verás quién la pide, cuándo, el motivo y la operación completa: por ejemplo, las líneas de la factura.
3. Escribe un **Comentario**.
4. Pulsa **Aprobar** o **Rechazar**.

![Bandeja de aprobaciones](../prototipos/UI-19.png)

**Resultado esperado:**
- **Si apruebas,** la operación se aplica: la factura se puede emitir, la rectificativa se emite, la tarifa cambia…
- **Si rechazas,** no se aplica.

En los dos casos se avisa a quien la pidió.

**Si algo sale mal:** "Debe aprobarla otro administrador": la solicitud es tuya y supera 10.000 €. Por seguridad no puedes aprobarla tú, así que los botones aparecen desactivados.

### 4.16. Declarar una factura incobrable
**Quién puede realizarla:** Administrador y Superadministrador.

**Antes de empezar:** la factura debe estar emitida y sin pagar, y debe estar claro que no se va a cobrar.

**Pasos:**
1. En el detalle de la factura, pulsa **Más ▾** y luego **Declarar incobrable**.
2. Escribe el **Motivo**.
3. Pulsa **Enviar a aprobación**.

![Declarar incobrable](../prototipos/UI-18.png)

**Resultado esperado:** cuando se aprueba, la factura pasa a **Incobrable** y se dejan de enviar sus recordatorios. **No** se marca como pagada. Hasta que se apruebe, sigue su cobro normal.

**Si algo sale mal:** sin motivo, el botón **Enviar a aprobación** está desactivado.

### 4.17. Revisar las tarifas de los clientes (revisión anual)
**Quién puede realizarla:** Administrador y Superadministrador.

**Antes de empezar:** tener la facturación anual de cada cliente y de dónde sale ese dato (por ejemplo, sus cuentas anuales).

**Pasos:**
1. Abre **Revisión de tarifas**.
2. Para cada cliente, pulsa **Introducir dato** y escribe su facturación anual, la fuente y la fecha. La aplicación calcula el **Rango propuesto**.
3. Si el rango cambia, pulsa **Proponer cambio** e indica la **Fecha de efecto del nuevo precio**.

![Revisión de tarifas](../prototipos/UI-20.png)

**Resultado esperado:**
- **Si el rango cambia,** se crea una solicitud de aprobación. Cuando se aprueba, el nuevo precio se aplica desde la fecha de efecto; las facturas anteriores no cambian.
- **Si el rango no cambia,** se registra como "Sin cambio".

**Si algo sale mal:**
- Si un cliente no tiene dato, queda como "Pendiente de dato".
- Si se rechaza el cambio, se mantiene la tarifa anterior.

### 4.18. Consultar el dashboard y generar informes
**Quién puede realizarla:** Administrador y Superadministrador.

**Antes de empezar:** nada.

**Pasos:**
1. Abre **Dashboard e informes**.
2. Elige el periodo: **Semana**, **Mes**, **Trimestre** o **Año**. Verás lo facturado, lo cobrado, lo pendiente, lo vencido, el tiempo medio de cobro, el gráfico por meses y los clientes con más deuda.
3. Pulsa una cifra para ver las facturas que la forman.
4. Para un informe, usa **Generar informe**: elige el periodo y los filtros (cliente, responsable, país, sector, estado, tipo) y pulsa **Exportar CSV** o **Exportar PDF**.
5. Para enviar la documentación a la gestoría, pulsa **Paquete para la gestoría** y elige el mes o el trimestre.

![Dashboard e informes](../prototipos/UI-21.png)

**Resultado esperado:** las cifras del periodo y el archivo descargado.

**Si algo sale mal:**
- **Informe grande:** se genera en segundo plano y recibirás un aviso cuando esté listo. Puedes seguir trabajando mientras tanto.
- **"No hay datos para este periodo":** elige otro periodo.

### 4.19. Gestionar usuarios y asignar clientes
**Quién puede realizarla:** Administrador y Superadministrador.

**Antes de empezar:** que la persona tenga un email corporativo de Turbine.

**Pasos:**
1. Abre **Usuarios**.
2. Pulsa **+ Nuevo usuario**, o **Editar** en un usuario que ya existe.
3. Escribe el **Email corporativo** y elige el **Rol**.
4. En **Clientes asignados**, pulsa **+ Asignar clientes**. La asignación puede ser permanente o una **sustitución** con fechas, por ejemplo durante unas vacaciones. Con **Quitar** se retira una asignación.
5. Pulsa **Guardar**.

![Usuarios y asignaciones](../prototipos/UI-22.png)

**Resultado esperado:** "Usuario guardado". El usuario ya puede entrar y ver sus clientes.

**Si algo sale mal:**
- **"El email debe ser del dominio de Turbine":** usa el email corporativo.
- **Desactivar a alguien que deja la empresa:** pulsa **Desactivar usuario** y confirma. Sus sesiones se cierran y lo que hizo queda registrado. Los usuarios no se borran.

### Para superadministradores

### 4.20. Cambiar la configuración
**Quién puede realizarla:** solo el Superadministrador.

**Antes de empezar:** saber qué valor quieres cambiar.

**Pasos:**
1. Abre **Configuración**.
2. Elige la sección: plazos y recordatorios, datos fiscales y logo de Turbine, series de facturación, impuestos, rangos de tarifa, umbrales de aprobación, dominio de correo o plantillas de mensaje en español e inglés.
3. Cambia los valores y pulsa **Guardar**. Si te equivocas, pulsa **Descartar cambios**.

![Configuración](../prototipos/UI-23.png)

**Resultado esperado:** "Configuración guardada". **Los cambios solo afectan a las facturas nuevas**: las ya emitidas no cambian. El cambio queda registrado en la auditoría.

**Si algo sale mal:** si un valor no es válido (por ejemplo, "Debe ser un número de días mayor que 0"), no se guarda nada hasta que lo corrijas.

### 4.21. Consultar la auditoría y el estado del sistema
**Quién puede realizarla:** solo el Superadministrador.

**Antes de empezar:** nada.

**Pasos:**
1. Abre **Auditoría y estado**.
2. En la pestaña **Estado del sistema** ves:
   - la última generación de facturas;
   - los mensajes pendientes de enviar;
   - los errores recientes;
   - la última copia de seguridad;
   - una tabla con cada ejecución de los procesos automáticos.

   Pulsa **Detalle** para ver los elementos de una ejecución y el motivo de cada fallo.
3. En la pestaña **Auditoría** ves quién hizo cada acción, cuándo y qué cambió. Puedes filtrar por usuario, acción, cliente y fechas.

![Auditoría y estado del sistema](../prototipos/UI-24.png)

**Resultado esperado:** sabes si los procesos automáticos funcionan y quién ha hecho cada cambio.

**Si algo sale mal:**
- **Una ejecución con fallos:** el detalle indica qué falló y por qué. Por ejemplo, "Cliente sin dirección fiscal": completa sus datos y la factura se generará en la siguiente ejecución.
- **"Pasarela no disponible":** la pasarela de pagos (Stripe) no respondió ese día. La siguiente ejecución recupera los pagos sin duplicarlos.
- La auditoría es de solo lectura: no se puede modificar ni borrar.

## 5. Problemas frecuentes y ayuda

| Problema | Qué puede hacer el usuario |
|---|---|
| No puedo entrar | Comprueba que usas tu email de Turbine. Si la cuenta está bloqueada, espera un rato. Si está desactivada, habla con un administrador. Si no recuerdas la contraseña, usa **He olvidado mi contraseña** (apartado 2) |
| No encuentro a un cliente | El usuario operativo solo ve sus clientes asignados. Limpia los filtros y, si sigue sin aparecer, pide a un administrador que te lo asigne |
| Aparece "No tienes permiso para ver esta página" | Esa pantalla es de otro perfil o el cliente no es tuyo. Vuelve a tu **Pantalla de trabajo** |
| Una factura tiene "Envío fallido" | Abre la factura, mira el motivo en **Envíos y recordatorios**, corrige el contacto y pulsa **Reenviar factura** (apartado 4.10) |
| Me he equivocado en una factura ya emitida | No se puede editar: haz una **rectificativa** (apartado 4.11) |
| Un cliente ha pagado pero la factura sigue pendiente | Mira **Pagos pendientes**: puede que el pago no trajera referencia. Asócialo a mano (apartado 4.12) |
| La factura aparece con "Diferencia de importe" | El cliente pagó una cantidad distinta. Habla con él y, si hace falta, registra una incidencia (apartado 4.13) o una rectificativa (apartado 4.11) |
| El cliente me ha pedido más tiempo para pagar | Registra un **Aplazamiento** con la fecha acordada. Los recordatorios se pausan hasta entonces (apartado 4.13) |
| No puedo emitir una factura | Lee las **Comprobaciones** de la vista previa: suele faltar un dato fiscal o un contacto de facturación. Si necesita aprobación, envíala y espera el aviso |
| Mi solicitud sigue pendiente | Consulta **Aprobaciones → Mis solicitudes** (apartado 4.14) y, si urge, avisa a un administrador |
| El informe tarda | Los informes grandes se generan en segundo plano. Recibirás un aviso cuando esté listo |
| La sesión se ha cerrado sola | Se cierra tras un tiempo sin actividad, por seguridad. Vuelve a entrar |

## 6. Cobertura (anexo técnico breve)

| Apartado del manual | Caso de uso | Pantallas |
|---|---|---|
| 2 | CU-01, CU-02 | UI-01, UI-02 |
| 3 (procesos automáticos) | CU-09, CU-10, CU-11, CU-13 | UI-03, UI-14, UI-16, UI-24 |
| 4.1 | CU-23 | UI-03 |
| 4.2 | CU-24 | UI-04, UI-11 |
| 4.3 | CU-04 (FA-4) | UI-05 |
| 4.4 | CU-04 | UI-06 |
| 4.5 | CU-05 | UI-07 |
| 4.6 | CU-06, CU-21 | UI-08 |
| 4.7 | CU-06 (FA-3) | UI-09 |
| 4.8 | CU-17 | UI-10 |
| 4.9 | CU-07, CU-08, CU-21 | UI-12, UI-13 |
| 4.10 | CU-10 (FA-1), CU-11 | UI-14 |
| 4.11 | CU-12, CU-21 | UI-15 |
| 4.12 | CU-14 | UI-16 |
| 4.13 | CU-15 | UI-17 |
| 4.14 | CU-21 | UI-19 |
| 4.15 | CU-22 | UI-19 |
| 4.16 | CU-16 | UI-18 |
| 4.17 | CU-20 | UI-20 |
| 4.18 | CU-25 | UI-21, UI-11 |
| 4.19 | CU-03 | UI-22 |
| 4.20 | CU-26 | UI-23 |
| 4.21 | CU-27 | UI-24 |

Los casos de uso **CU-18** (comunicar una baja desde otro sistema) y **CU-19** (consultar facturas pendientes desde otro sistema) no los usan las personas, sino otros sistemas de Turbine a través de la API. Por eso no tienen apartado en el manual. Su contrato está en `DisenoInterfaz.md`, apartado 6. Una baja que llega por la API se ve en la ficha del cliente igual que una manual (apartado 4.8).
