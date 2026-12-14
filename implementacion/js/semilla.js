/* Datos de prueba (ficticios, NFR-29). Las fechas se calculan a partir del día de hoy
 * para que la aplicación tenga siempre facturas vencidas, pendientes, pagadas, etc. */
'use strict';

const Semilla = {
  cargar() {
    const T = Util.hoy();
    const mes = k => { const f = Util.fecha(T); return Util.iso(new Date(f.getFullYear(), f.getMonth() + k, 1)); };
    const dias = n => Util.sumarDias(T, n);
    const ins = DB.insertar.bind(DB);

    /* ---------- Parámetros (CU-26) ---------- */
    const P = (clave, valor, descripcion, tipo, seccion) => { DB.datos.parametros[clave] = { valor: String(valor), descripcion, tipo, seccion }; };
    P('plazo_pago_dias', 5, 'Plazo de pago por defecto (días naturales)', 'entero', 'Plazos y recordatorios');
    P('recordatorio_primero_dias', 3, 'Primer recordatorio (días tras la emisión)', 'entero', 'Plazos y recordatorios');
    P('recordatorio_cada_dias', 3, 'Después del vencimiento, recordar cada (días)', 'entero', 'Plazos y recordatorios');
    P('umbral_aprobacion', 200000, 'Importe a partir del cual una factura necesita aprobación', 'importe', 'Umbrales de aprobación');
    P('umbral_separacion', 1000000, 'Importe a partir del cual debe aprobar otro administrador', 'importe', 'Umbrales de aprobación');
    P('empresa_razon_social', 'Turbine Software S.L.', 'Razón social de Turbine', 'texto', 'Datos fiscales de Turbine');
    P('empresa_id_fiscal', 'B00000000', 'Identificador fiscal de Turbine', 'texto', 'Datos fiscales de Turbine');
    P('empresa_direccion', 'C/ Ejemplo 1, 29001 Málaga', 'Dirección fiscal de Turbine', 'texto', 'Datos fiscales de Turbine');
    P('empresa_soporte', 'soporte@turbine.es · +34 900 000 000', 'Contacto de soporte que aparece en las facturas', 'texto', 'Datos fiscales de Turbine');
    P('dominio_correo', 'turbine.es', 'Dominio de correo de las cuentas corporativas', 'texto', 'Acceso y seguridad');
    P('intentos_bloqueo', 5, 'Intentos fallidos antes de bloquear la cuenta', 'entero', 'Acceso y seguridad');
    P('minutos_bloqueo', 15, 'Minutos de bloqueo de la cuenta', 'entero', 'Acceso y seguridad');
    P('minutos_sesion', 30, 'Minutos sin actividad antes de cerrar la sesión', 'entero', 'Acceso y seguridad');
    P('fecha_simulada', '', 'Fecha simulada del sistema (pruebas)', 'oculto', 'Sistema');
    P('stripe_disponible', 'SI', 'Stripe simulado responde', 'oculto', 'Sistema');
    P('dominio_rebote', '', 'Dominio de email que rebota (pruebas)', 'oculto', 'Sistema');
    P('ultima_ejecucion_planificador', dias(-1), 'Último día en que se lanzaron los procesos', 'oculto', 'Sistema');

    /* ---------- Usuarios (contraseña de prueba de todos: sapitos) ---------- */
    const pass = Sesion.hash('sapitos');
    const lucia = ins('usuarios', { nombre: 'Lucía Romero', email: 'lucia.romero@turbine.es', rol: 'OPERATIVO', activo: true, passwordHash: pass, intentosFallidos: 0 });
    const pablo = ins('usuarios', { nombre: 'Pablo Sanz', email: 'pablo.sanz@turbine.es', rol: 'OPERATIVO', activo: true, passwordHash: pass, intentosFallidos: 0 });
    const javier = ins('usuarios', { nombre: 'Javier Ortega', email: 'javier.ortega@turbine.es', rol: 'ADMINISTRADOR', activo: true, passwordHash: pass, intentosFallidos: 0 });
    ins('usuarios', { nombre: 'Marta Gil', email: 'marta.gil@turbine.es', rol: 'SUPERADMINISTRADOR', activo: true, passwordHash: pass, intentosFallidos: 0 });
    ins('usuarios', { nombre: 'Raúl Vega', email: 'raul.vega@turbine.es', rol: 'OPERATIVO', activo: false, passwordHash: pass, intentosFallidos: 0 });

    /* ---------- Catálogos ---------- */
    const R = [ins('rangos', { nombre: 'Rango 1', desde: 0, hasta: 49999999, precio: 5900 }),
      ins('rangos', { nombre: 'Rango 2', desde: 50000000, hasta: 99999999, precio: 8900 }),
      ins('rangos', { nombre: 'Rango 3', desde: 100000000, hasta: 199999999, precio: 11900 }),
      ins('rangos', { nombre: 'Rango 4', desde: 200000000, hasta: null, precio: 14900 })];
    ins('series', { codigo: 'A', descripcion: 'Recurrentes y proporcionales', prefijo: 'F', anio: Number(T.slice(0, 4)), ultimo: 0 });
    ins('series', { codigo: 'B', descripcion: 'Puntuales', prefijo: 'P', anio: Number(T.slice(0, 4)), ultimo: 0 });
    ins('series', { codigo: 'R', descripcion: 'Rectificativas', prefijo: 'R', anio: Number(T.slice(0, 4)), ultimo: 0 });
    ins('impuestos', { nombre: 'IVA 21 %', porcentaje: 21 });
    ins('impuestos', { nombre: 'IVA 10 %', porcentaje: 10 });
    ins('impuestos', { nombre: 'Exento', porcentaje: 0 });
    ins('conceptos', { nombre: 'Instalación de equipo', precio: 180000, iva: 21 });
    ins('conceptos', { nombre: 'Consultoría (sesión)', precio: 15000, iva: 21 });
    ins('conceptos', { nombre: 'Formación al personal (hora)', precio: 6500, iva: 21 });
    ins('conceptos', { nombre: 'Soporte técnico extra (hora)', precio: 4450, iva: 21 });
    ins('plantillas', { tipo: 'FACTURA', idioma: 'ES', asunto: 'Factura {numero} de Turbine', texto: 'Hola,\nTe enviamos la factura {numero} por un total de {total}, con vencimiento el {vencimiento}.\nGracias por confiar en Turbine.' });
    ins('plantillas', { tipo: 'FACTURA', idioma: 'EN', asunto: 'Turbine invoice {numero}', texto: 'Hello,\nPlease find attached invoice {numero} for {total}, due on {vencimiento}.\nThank you for choosing Turbine.' });
    ins('plantillas', { tipo: 'RECORDATORIO', idioma: 'ES', asunto: 'Recordatorio: factura {numero} pendiente', texto: 'Hola,\nTe recordamos que la factura {numero} ({total}) vence o venció el {vencimiento}.\nSi ya la has pagado, ignora este mensaje.' });
    ins('plantillas', { tipo: 'RECORDATORIO', idioma: 'EN', asunto: 'Reminder: invoice {numero} pending', texto: 'Hello,\nThis is a reminder that invoice {numero} ({total}) is due on {vencimiento}.\nIf you have already paid, please ignore this message.' });

    /* ---------- Clientes, contactos y suscripciones ---------- */
    const cli = (datos, contactos, rango, estadoSus = 'ACTIVA', usuario = lucia, inicio = mes(-8)) => {
      const c = ins('clientes', { moneda: 'EUR', plazoPagoDias: null, fechaAlta: inicio, responsableId: usuario.id, estado: 'ACTIVO', ...datos });
      ins('asignaciones', { usuarioId: usuario.id, clienteId: c.id, tipo: 'HABITUAL', desde: null, hasta: null });
      contactos.forEach(ct => {
        const x = ins('contactos', { idioma: 'ES', consentimientoWhatsapp: false, activo: true, telefono: '', ...ct });
        ins('clienteContactos', { clienteId: c.id, contactoId: x.id, funcion: ct.funcion || 'FACTURACION', activo: true });
      });
      c.sus = ins('suscripciones', { clienteId: c.id, rangoId: R[rango - 1].id, fechaInicio: inicio, fechaFin: null, estado: estadoSus });
      return c;
    };
    const talleres = cli({ nombreComercial: 'Talleres Norte', razonSocial: 'Talleres Norte S.L.', idFiscal: 'B12345678', direccion: 'C/ Mayor 12, 33001 Oviedo', pais: 'España', sector: 'Industria' },
      [{ nombre: 'Ana Pérez', email: 'facturacion@talleresnorte.es', telefono: '+34 600 000 001' }, { nombre: 'Luis Gómez', email: 'luis@talleresnorte.es', funcion: 'IMPAGOS' }], 2);
    const alba = cli({ nombreComercial: 'Grupo Alba', razonSocial: 'Grupo Alba Logística S.A.', idFiscal: 'A87654321', direccion: 'Polígono El Viso, nave 4, 29006 Málaga', pais: 'España', sector: 'Logística' },
      [{ nombre: 'Marta Ruiz', email: 'administracion@grupoalba.es', telefono: '+34 611 222 333', consentimientoWhatsapp: true }], 2);
    const bright = cli({ nombreComercial: 'Brightwave', razonSocial: 'Brightwave Ltd', idFiscal: 'GB123456789', direccion: '10 King Street, Manchester M2 6AZ', pais: 'Reino Unido', sector: 'Software' },
      [{ nombre: 'John Smith', email: 'billing@brightwave.co.uk', telefono: '+44 7700 900123', idioma: 'EN', consentimientoWhatsapp: true }], 3);
    const panaderia = cli({ nombreComercial: 'Panadería Sol', razonSocial: 'Panadería Sol S.L.', idFiscal: 'B11223344', direccion: 'Av. de Andalucía 33, 29002 Málaga', pais: 'España', sector: 'Alimentación', estado: 'PAUSADO' },
      [{ nombre: 'Carmen Sol', email: 'carmen@panaderiasol.es', telefono: '+34 622 333 444', consentimientoWhatsapp: true }], 1, 'PAUSADA');
    const clinica = cli({ nombreComercial: 'Clínica Dental Mar', razonSocial: 'Clínica Dental Mar S.L.P.', idFiscal: 'B99887766', direccion: 'Paseo Marítimo 5, 29016 Málaga', pais: 'España', sector: 'Salud', estado: 'PENDIENTE_ACTIVACION', plazoPagoDias: 30, fechaAlta: T },
      [{ nombre: 'Mar Ortega', email: 'admin@clinicadentalmar.es' }], 2, 'PENDIENTE', lucia, dias(4));
    const hoteles = cli({ nombreComercial: 'Hotel Ría', razonSocial: 'Hoteles Ría S.A.', idFiscal: 'A55667788', direccion: 'Rúa do Porto 8, 36202 Vigo', pais: 'España', sector: 'Hostelería', estado: 'BAJA_SOLICITADA' },
      [{ nombre: 'Jorge Ría', email: 'contabilidad@hotelesria.es' }], 2);
    const lienzo = cli({ nombreComercial: 'Arquitectura Lienzo', razonSocial: 'Lienzo Arquitectos S.L.', idFiscal: 'B44556677', direccion: 'C/ Larios 2, 29005 Málaga', pais: 'España', sector: 'Servicios', estado: 'INACTIVO' },
      [{ nombre: 'Elena Campos', email: 'estudio@lienzoarquitectos.es' }], 1, 'FINALIZADA');
    lienzo.sus.fechaFin = mes(-2);
    const ferre = cli({ nombreComercial: 'Ferretería Luz', razonSocial: 'Ferretería Luz S.L.', idFiscal: 'B10101010', direccion: 'C/ Granada 40, 18001 Granada', pais: 'España', sector: 'Comercio' },
      [{ nombre: 'Luz Martín', email: 'admin@ferrelux.es' }], 1, 'ACTIVA', pablo);
    ins('pausas', { suscripcionId: panaderia.sus.id, motivo: 'Cierre por reforma del local', inicio: mes(0), reactivacion: mes(2), estado: 'EN_CURSO' });
    const finMes = Util.finDeMes(T) === T ? dias(1) : Util.finDeMes(T);
    ins('bajas', { clienteId: hoteles.id, fechaEfectiva: finMes, origen: 'MANUAL', estado: 'SOLICITADA', fechaSolicitud: dias(-3) });
    ins('bajas', { clienteId: lienzo.id, fechaEfectiva: mes(-2), origen: 'API', estado: 'EFECTIVA', fechaSolicitud: Util.sumarDias(mes(-2), -10) });

    /* ---------- Facturas ---------- */
    const especificaciones = [];
    const recurrente = (c, k, opciones = {}) => especificaciones.push({ tipo: 'RECURRENTE', c, fecha: mes(k), periodo: mes(k), serie: 1,
      lineas: [{ concepto: `Suscripción Turbine · ${Util.nombreMes(mes(k))}`, cantidad: 1, precio: DB.buscar('rangos', c.sus.rangoId).precio, descuento: 0, iva: 21 }], ...opciones });
    [talleres, alba, bright, panaderia, hoteles, ferre].forEach(c => [-3, -2, -1, 0].forEach(k => {
      if (c === panaderia && k === 0) return;
      const pagada = !(k === -1 && (c === panaderia || c === bright)) && !(k === 0 && (c === talleres || c === ferre));
      recurrente(c, k, { pagada, emailFalla: k === 0 && c === talleres });
    }));
    recurrente(lienzo, -3, { pagada: true });
    especificaciones.push({ tipo: 'PUNTUAL', c: alba, fecha: dias(-16), serie: 2, pagoParcial: 10000,
      lineas: [{ concepto: 'Soporte técnico extra (hora)', cantidad: 2, precio: 4450, descuento: 0, iva: 21 }] });
    especificaciones.push({ tipo: 'PUNTUAL', c: bright, fecha: dias(-2), serie: 2,
      lineas: [{ concepto: 'Consultoría (sesión)', cantidad: 1, precio: 15000, descuento: 0, iva: 21 }] });
    especificaciones.push({ tipo: 'PUNTUAL', c: hoteles, fecha: dias(-50), serie: 2, disputa: true,
      lineas: [{ concepto: 'Formación al personal (hora)', cantidad: 5, precio: 10000, descuento: 0, iva: 21 }] });
    especificaciones.sort((a, b) => a.fecha.localeCompare(b.fecha));

    const crearPago = (f, importe, fecha, conRef = true) => {
      const id = 'pi_' + Math.random().toString(36).slice(2, 12);
      const created = Math.floor(new Date(fecha + 'T10:00:00').getTime() / 1000);
      ins('stripePaymentIntents', { id, amount: importe, currency: 'eur', created, metadata: conRef ? { factura: f.numero } : {}, billing_details: { name: DB.buscar('clientes', f.clienteId).razonSocial.toUpperCase() }, description: 'Pago de factura' });
      const p = ins('pagos', { referenciaExterna: id, referenciaCliente: conRef ? f.numero : '', ordenante: DB.buscar('clientes', f.clienteId).razonSocial.toUpperCase(), concepto: 'Pago de factura', importe, moneda: 'EUR', fechaPago: fecha + ' 10:00', estado: 'ASOCIADO' });
      ins('conciliaciones', { pagoId: p.id, facturaId: f.id, importe, tipo: 'AUTOMATICA', motivo: null, usuarioId: null, fecha: fecha + ' 07:00', deshecha: false });
      return p;
    };
    const enviosDe = (f, fecha, emailFalla) => ServicioEnvios.contactos(f.clienteId, ['FACTURACION']).forEach(ct => {
      ins('envios', { facturaId: f.id, contactoId: ct.id, canal: 'EMAIL', destino: ct.email, tipo: 'FACTURA', fechaPrevista: fecha, fechaEnvio: fecha + ' 08:02', resultado: emailFalla ? 'FALLIDO' : 'ENTREGADO', motivo: emailFalla ? 'Buzón inexistente (rebote)' : null });
      if (ct.consentimientoWhatsapp && ct.telefono) ins('envios', { facturaId: f.id, contactoId: ct.id, canal: 'WHATSAPP', destino: ct.telefono, tipo: 'FACTURA', fechaPrevista: fecha, fechaEnvio: fecha + ' 08:02', resultado: 'ENTREGADO', motivo: null });
    });

    let porFactura = {};
    especificaciones.forEach(e => {
      const f = ServicioFacturacion.nuevaFactura({ tipo: e.tipo, clienteId: e.c.id, suscripcionId: e.tipo === 'RECURRENTE' ? e.c.sus.id : null, serieId: e.serie,
        periodoDesde: e.periodo || null, periodoHasta: e.periodo ? Util.finDeMes(e.periodo) : null, creadorId: e.tipo === 'PUNTUAL' ? lucia.id : null, fechaCreacion: e.fecha + ' 06:00' });
      ServicioFacturacion.guardarLineas(f, e.lineas);
      f.numero = ServicioFacturacion.siguienteNumero(e.serie, e.fecha);
      f.fechaEmision = e.fecha;
      f.fechaVencimiento = Util.sumarDias(e.fecha, ServicioFacturacion.plazoPago(e.c));
      f.datosFiscales = { razonSocial: e.c.razonSocial, idFiscal: e.c.idFiscal, direccion: e.c.direccion, pais: e.c.pais };
      f.estado = 'ENVIADA';
      enviosDe(f, e.fecha, e.emailFalla);
      if (e.pagada) crearPago(f, f.total, Util.sumarDias(e.fecha, 2));
      if (e.pagoParcial) { const p = crearPago(f, e.pagoParcial, Util.sumarDias(e.fecha, 3)); p.estado = 'CON_DIFERENCIA'; }
      ServicioFacturacion.actualizarEstadoCobro(f);
      if (e.emailFalla) f.estado = 'ENVIO_FALLIDO';
      porFactura[`${e.c.id}:${e.tipo}:${e.fecha}`] = f;
      e.f = f;
    });

    // Recordatorios ya enviados de las facturas vencidas
    especificaciones.filter(e => ['VENCIDA'].includes(e.f.estado)).forEach(e => {
      const f = e.f;
      const ct = ServicioEnvios.contactos(f.clienteId, ['FACTURACION'])[0];
      [['RECORDATORIO_DIA3', Util.sumarDias(f.fechaEmision, 3)], ['RECORDATORIO_VENCIMIENTO', f.fechaVencimiento]].forEach(([tipo, fecha]) => {
        if (fecha < T) ins('envios', { facturaId: f.id, contactoId: ct.id, canal: 'EMAIL', destino: ct.email, tipo, fechaPrevista: fecha, fechaEnvio: fecha + ' 08:00', resultado: 'ENTREGADO', motivo: null });
      });
    });

    // Disputa de Hoteles Ría (CU-15)
    const fHotel = especificaciones.find(e => e.disputa).f;
    fHotel.estado = 'EN_DISPUTA';
    fHotel.recordatoriosPausados = true;
    const inc = ins('incidencias', { clienteId: hoteles.id, tipo: 'DISPUTA', estado: 'ABIERTA', motivo: 'El cliente reclama el importe: dice que la formación fue de 3 horas y no de 5', fechaRevision: T, fechaReanudacion: null, responsableId: lucia.id, resolucion: null, fechaApertura: Util.sumarDias(fHotel.fechaEmision, 2) });
    ins('incidenciaFacturas', { incidenciaId: inc.id, facturaId: fHotel.id });
    ins('comentarios', { incidenciaId: inc.id, usuarioId: lucia.id, texto: 'El cliente dice que la formación fue de 3 horas y no de 5.', fecha: Util.sumarDias(fHotel.fechaEmision, 2) + ' 10:15' });
    ins('comentarios', { incidenciaId: inc.id, usuarioId: javier.id, texto: 'Confirmado con el técnico: fueron 3 horas. Hay que rectificar.', fecha: Util.sumarDias(fHotel.fechaEmision, 5) + ' 12:40' });

    // Pago recibido ayer sin referencia (CU-13 FA-2 -> CU-14)
    const fBrightPend = especificaciones.find(e => e.c === bright && e.periodo === mes(-1)).f;
    const idPi = 'pi_7Hq' + Math.random().toString(36).slice(2, 9);
    ins('stripePaymentIntents', { id: idPi, amount: fBrightPend.total, currency: 'eur', created: Math.floor(new Date(dias(-1) + 'T10:00:00').getTime() / 1000), metadata: {}, billing_details: { name: 'BRIGHTWAVE LTD' }, description: 'Monthly invoice' });
    ins('pagos', { referenciaExterna: idPi, referenciaCliente: '', ordenante: 'BRIGHTWAVE LTD', concepto: 'Monthly invoice', importe: fBrightPend.total, moneda: 'EUR', fechaPago: dias(-1) + ' 10:00', estado: 'PENDIENTE_ASOCIAR' });

    // Factura puntual pendiente de aprobación (importe alto + descuento)
    const borrador = ServicioFacturacion.nuevaFactura({ tipo: 'PUNTUAL', clienteId: talleres.id, serieId: 2, estado: 'PENDIENTE_APROBACION', creadorId: lucia.id, fechaCreacion: T + ' 09:12' });
    ServicioFacturacion.guardarLineas(borrador, [
      { concepto: 'Instalación de equipo', cantidad: 1, precio: 180000, descuento: 0, iva: 21 },
      { concepto: 'Formación al personal (4 h)', cantidad: 4, precio: 6500, descuento: 0, iva: 21 },
      { concepto: 'Consultoría (sesión)', cantidad: 2, precio: 15000, descuento: 10, iva: 21 }]);
    ins('solicitudes', { tipo: 'IMPORTE_ALTO', solicitanteId: lucia.id, aprobadorId: null, facturaId: borrador.id, importe: borrador.total, motivo: 'Instalación y formación pactadas con el cliente; 10 % de descuento en consultoría', estado: 'PENDIENTE', comentario: null, fechaSolicitud: T + ' 09:15', fechaResolucion: null });

    // Revisión anual de tarifas: Brightwave sube de rango (pendiente de aprobar)
    const rev = ins('revisiones', { clienteId: bright.id, anio: Number(T.slice(0, 4)) + 1, facturacion: 240000000, fuente: 'Cuentas anuales', fechaDato: mes(-5), rangoActualId: R[2].id, rangoPropuestoId: R[3].id, fechaEfecto: mes(1), estado: 'PENDIENTE_APROBACION' });
    ins('revisiones', { clienteId: alba.id, anio: Number(T.slice(0, 4)) + 1, facturacion: 90000000, fuente: 'Registro Mercantil', fechaDato: mes(-4), rangoActualId: R[1].id, rangoPropuestoId: R[1].id, fechaEfecto: mes(1), estado: 'SIN_CAMBIO' });
    ins('solicitudes', { tipo: 'CAMBIO_TARIFA', solicitanteId: javier.id, aprobadorId: null, revisionId: rev.id, importe: 14900, motivo: 'Revisión anual: la facturación supera los 2.000.000 €', estado: 'PENDIENTE', comentario: null, fechaSolicitud: dias(-1) + ' 17:30', fechaResolucion: null });

    // Notificaciones
    const n = (u, tipo, mensaje, enlace, leida = false, fecha = T + ' 08:05') => ins('notificaciones', { usuarioId: u.id, tipo, mensaje, enlace, leida, resuelta: false, fecha });
    n(lucia, 'ENVIO_FALLIDO', `Envío fallido de ${especificaciones.find(e => e.emailFalla).f.numero} a facturacion@talleresnorte.es: Buzón inexistente (rebote)`, `#/facturas/${especificaciones.find(e => e.emailFalla).f.id}`, false, mes(0) + ' 08:02');
    n(lucia, 'VENCIDA', `La factura ${especificaciones.find(e => e.c === panaderia && e.periodo === mes(-1)).f.numero} de Panadería Sol S.L. está vencida`, `#/facturas/${especificaciones.find(e => e.c === panaderia && e.periodo === mes(-1)).f.id}`, true, dias(-2) + ' 08:00');
    n(javier, 'APROBACION_PENDIENTE', 'Lucía Romero pide aprobar: factura puntual de Talleres Norte S.L.', '#/aprobaciones');

    // Ejecuciones anteriores de los procesos
    const ej = (proceso, periodo, inicio, procesados, fallos, detalle = []) => ins('ejecuciones', { proceso, periodo, inicio, fin: inicio, procesados, fallos, detalle, correcta: fallos === 0 });
    ej('FACTURACION_MENSUAL', mes(-1).slice(0, 7), mes(-1) + ' 06:00', 6, 0);
    ej('FACTURACION_MENSUAL', mes(0).slice(0, 7), mes(0) + ' 06:00', 5, 0);
    ej('CONCILIACION', dias(-2), dias(-2) + ' 07:00', 0, 1, ['pasarela no disponible (timeout: Stripe no responde)']);
    ej('CONCILIACION', dias(-1), dias(-1) + ' 07:00', 3, 0);
    ej('RECORDATORIOS', dias(-1), dias(-1) + ' 08:00', 2, 0);
    ej('BAJAS_Y_PAUSAS', dias(-1), dias(-1) + ' 05:00', 0, 0);

    ins('auditoria', { usuarioId: javier.id, accion: 'Cambiar parámetro', elemento: 'Logo de la empresa', antes: 'logo_2025.png', despues: 'logo_2026.png', fecha: dias(-5) + ' 17:12' });
  },
};
