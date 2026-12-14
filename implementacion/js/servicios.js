/* Capa de negocio: las clases de control del diagrama de clases.
 * ServicioClientes, ServicioFacturacion, ServicioCobros, ServicioAprobaciones y ServicioEnvios,
 * más la sesión (UsuarioOperativo.iniciarSesion / puedeGestionar), la auditoría y las notificaciones. */
'use strict';

const NOMBRE_ROL = { OPERATIVO: 'Usuario operativo', ADMINISTRADOR: 'Administrador', SUPERADMINISTRADOR: 'Superadministrador' };
const NIVEL_ROL = { OPERATIVO: 1, ADMINISTRADOR: 2, SUPERADMINISTRADOR: 3 };
const ESTADOS_PENDIENTES = ['EMITIDA', 'ENVIADA', 'ENVIO_FALLIDO', 'VENCIDA', 'EN_DISPUTA', 'DIFERENCIA_IMPORTE'];

/* ======================= Sesión y permisos ======================= */
const Sesion = {
  // Solo para el prototipo: en la versión real las contraseñas se comprueban en el servidor con bcrypt
  hash(texto) {
    let h = 5381;
    for (const c of String(texto)) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0;
    return 'h' + h.toString(16);
  },
  usuario() {
    const id = Number(sessionStorage.getItem('turbine_usuario'));
    const u = id ? DB.buscar('usuarios', id) : null;
    return u && u.activo ? u : null;
  },
  iniciarSesion(email, contrasena) {
    email = String(email || '').trim().toLowerCase();
    const dominio = DB.parametro('dominio_correo');
    if (!email.endsWith('@' + dominio)) throw new ErrorNegocio(`Solo se admiten cuentas corporativas de Turbine (@${dominio}).`);
    const u = DB.primero('usuarios', x => x.email === email);
    if (u && u.bloqueadoHasta && u.bloqueadoHasta > Date.now()) {
      throw new ErrorNegocio('Por seguridad, el acceso a esta cuenta está bloqueado temporalmente tras varios intentos fallidos. Inténtalo más tarde.');
    }
    if (!u || u.passwordHash !== this.hash(contrasena)) {
      if (u) {
        u.intentosFallidos = (u.intentosFallidos || 0) + 1;
        if (u.intentosFallidos >= DB.parametroNum('intentos_bloqueo')) {
          u.bloqueadoHasta = Date.now() + DB.parametroNum('minutos_bloqueo') * 60000;
          u.intentosFallidos = 0;
          Comun.auditar('Bloqueo de cuenta', `Usuario ${u.email}`, null, null, u.id);
        }
        DB.guardar();
      }
      throw new ErrorNegocio('El email o la contraseña no son correctos. Vuelve a intentarlo.');
    }
    if (!u.activo) throw new ErrorNegocio('Esta cuenta está desactivada. Contacta con un administrador.');
    u.intentosFallidos = 0;
    u.bloqueadoHasta = null;
    sessionStorage.setItem('turbine_usuario', u.id);
    sessionStorage.setItem('turbine_actividad', Date.now());
    Comun.auditar('Inicio de sesión', `Usuario ${u.email}`, null, null, u.id);
    DB.guardar();
    return u;
  },
  cerrarSesion() {
    sessionStorage.removeItem('turbine_usuario');
  },
  /** FR-04: la sesión caduca tras un tiempo sin actividad */
  comprobarInactividad() {
    const ultima = Number(sessionStorage.getItem('turbine_actividad') || 0);
    if (this.usuario() && Date.now() - ultima > DB.parametroNum('minutos_sesion') * 60000) {
      this.cerrarSesion();
      return true;
    }
    sessionStorage.setItem('turbine_actividad', Date.now());
    return false;
  },
  recuperarContrasena(email) {
    email = String(email || '').trim().toLowerCase();
    const u = DB.primero('usuarios', x => x.email === email && x.activo);
    if (u) {  // FA-1: si no existe, se muestra el mismo mensaje
      u.resetToken = Math.random().toString(36).slice(2, 10);
      u.resetExpira = Date.now() + 30 * 60000;
      new AdaptadorEmail().enviar(u.email, 'Recupera tu contraseña de Turbine',
        `Para crear una contraseña nueva abre este enlace: index.html#/nueva-contrasena/${u.resetToken}`);
      DB.guardar();
    }
  },
  nuevaContrasena(token, p1, p2) {
    const u = DB.primero('usuarios', x => x.resetToken && x.resetToken === token);
    if (!u || u.resetExpira < Date.now()) throw new ErrorNegocio('Este enlace ha caducado. Pide un enlace nuevo.');
    if (!p1 || p1 !== p2) throw new ErrorNegocio('Las dos contraseñas no coinciden.');
    u.passwordHash = this.hash(p1);
    u.resetToken = null;
    Comun.auditar('Cambio de contraseña', `Usuario ${u.email}`, null, null, u.id);
    DB.guardar();
  },
  nivel(u = this.usuario()) { return u ? NIVEL_ROL[u.rol] : 0; },
  esAdmin(u = this.usuario()) { return this.nivel(u) >= 2; },
  esSuper(u = this.usuario()) { return this.nivel(u) >= 3; },
  /** UsuarioOperativo.puedeGestionar(): el operativo solo ve sus clientes asignados (FR-08) */
  puedeGestionar(clienteId, u = this.usuario()) {
    if (!u) return false;
    if (this.esAdmin(u)) return true;
    const hoy = Util.hoy();
    return DB.tabla('asignaciones').some(a => a.usuarioId === u.id && a.clienteId === Number(clienteId)
      && (!a.desde || a.desde <= hoy) && (!a.hasta || a.hasta >= hoy));
  },
  clientesVisibles() {
    return DB.tabla('clientes').filter(c => this.puedeGestionar(c.id));
  },
  exigirCliente(clienteId) {
    if (!this.puedeGestionar(clienteId)) throw new ErrorNegocio('No tienes permiso: este cliente no está asignado a ti.');
  },
};

/* ======================= Auditoría y avisos ======================= */
const Comun = {
  auditar(accion, elemento, antes = null, despues = null, usuarioId = Sesion.usuario()?.id ?? null) {
    DB.insertar('auditoria', { usuarioId, accion, elemento, antes, despues, fecha: Util.ahora() });
  },
  notificar(usuarioId, tipo, mensaje, enlace = null) {
    if (!usuarioId) return;
    DB.insertar('notificaciones', { usuarioId, tipo, mensaje, enlace, leida: false, resuelta: false, fecha: Util.ahora() });
  },
  notificarAdmins(tipo, mensaje, enlace) {
    DB.donde('usuarios', u => u.activo && u.rol !== 'OPERATIVO').forEach(u => this.notificar(u.id, tipo, mensaje, enlace));
  },
};

/* ======================= ServicioEnvios (CU-10, CU-11) ======================= */
const ServicioEnvios = {
  contactos(clienteId, funciones) {
    return DB.donde('clienteContactos', cc => cc.clienteId === clienteId && cc.activo && funciones.includes(cc.funcion))
      .map(cc => DB.buscar('contactos', cc.contactoId)).filter(c => c && c.activo);
  },
  texto(tipoPlantilla, factura, idioma) {
    const p = DB.primero('plantillas', x => x.tipo === tipoPlantilla && x.idioma === idioma)
      || DB.primero('plantillas', x => x.tipo === tipoPlantilla && x.idioma === 'ES');
    const cliente = DB.buscar('clientes', factura.clienteId);
    const datos = { numero: factura.numero, cliente: cliente.razonSocial, total: Util.euros(factura.total), vencimiento: Util.fmtFecha(factura.fechaVencimiento) };
    const rellenar = s => s.replace(/\{(\w+)\}/g, (_, k) => datos[k] ?? '');
    return { asunto: rellenar(p.asunto), texto: rellenar(p.texto) };
  },
  /** Envía por todos los canales de los contactos. RB-23: un mismo envío nunca se repite */
  enviar(factura, tipo, funciones, fechaPrevista) {
    const canales = Integracion.canales();
    const tipoPlantilla = tipo.startsWith('RECORDATORIO') ? 'RECORDATORIO' : 'FACTURA';
    const resultados = [];
    for (const ct of this.contactos(factura.clienteId, funciones)) {
      const { asunto, texto } = this.texto(tipoPlantilla, factura, ct.idioma);
      const destinos = [];
      if (ct.email) destinos.push(['EMAIL', ct.email]);
      if (ct.telefono && ct.consentimientoWhatsapp) destinos.push(['WHATSAPP', ct.telefono]);
      for (const [canal, destino] of destinos) {
        const repetido = DB.primero('envios', e => e.facturaId === factura.id && e.contactoId === ct.id && e.canal === canal && e.tipo === tipo && e.fechaPrevista === fechaPrevista);
        if (repetido) continue;
        const r = canales[canal].enviar(destino, asunto, texto, `Factura ${factura.numero}.pdf`);
        DB.insertar('envios', { facturaId: factura.id, contactoId: ct.id, canal, destino, tipo, fechaPrevista, fechaEnvio: Util.ahora(), resultado: r.resultado, motivo: r.motivo });
        resultados.push({ canal, destino, ...r });
      }
    }
    return resultados;
  },
  enviarFactura(factura, reenvio = false) {
    const resultados = this.enviar(factura, reenvio ? 'REENVIO' : 'FACTURA', ['FACTURACION'], reenvio ? Util.ahora() : Util.hoy());
    if (!resultados.length) return resultados;
    const algunoOk = resultados.some(r => r.resultado === 'ENTREGADO');
    if (['EMITIDA', 'ENVIADA', 'ENVIO_FALLIDO'].includes(factura.estado)) {
      factura.estado = algunoOk ? 'ENVIADA' : 'ENVIO_FALLIDO';
      if (algunoOk) ServicioFacturacion.actualizarEstadoCobro(factura);   // si ya ha vencido, pasa a Vencida
    }
    resultados.filter(r => r.resultado === 'FALLIDO').forEach(r =>
      this.notificarResponsable(factura.clienteId, 'ENVIO_FALLIDO', `Envío fallido de ${factura.numero} a ${r.destino}: ${r.motivo}`, `#/facturas/${factura.id}`));
    return resultados;
  },
  enviarRecordatorio(factura, tipo, fecha) {
    return this.enviar(factura, tipo, ['FACTURACION', 'IMPAGOS'], fecha);
  },
  notificarResponsable(clienteId, tipo, mensaje, enlace) {
    const c = DB.buscar('clientes', clienteId);
    if (c) Comun.notificar(c.responsableId, tipo, mensaje, enlace);
  },
};

/* ======================= ServicioFacturacion ======================= */
const ServicioFacturacion = {
  /** LineaFactura.calcularImporte(): cada línea se redondea al céntimo (RB-16) */
  calcularLinea(l) {
    const importe = Math.round(l.cantidad * l.precio * (100 - (l.descuento || 0)) / 100);
    const cuotaIva = Math.round(importe * l.iva / 100);
    return { ...l, importe, cuotaIva };
  },
  validarLineas(lineas) {
    const errores = {};
    if (!lineas.length) errores.general = 'La factura necesita al menos una línea.';
    lineas.forEach((l, i) => {
      if (!String(l.concepto || '').trim()) errores[i] = 'Falta el concepto';
      else if (!(l.cantidad > 0)) errores[i] = 'La cantidad debe ser mayor que 0';
      else if (!(l.precio >= 0)) errores[i] = 'El precio no es válido';
      else if (!(l.descuento >= 0 && l.descuento <= 100)) errores[i] = 'El descuento debe estar entre 0 y 100';
    });
    return errores;
  },
  /** Factura.calcularTotales() */
  calcularTotales(factura) {
    const lineas = DB.donde('lineas', l => l.facturaId === factura.id);
    factura.base = lineas.reduce((s, l) => s + l.importe, 0);
    factura.impuestos = lineas.reduce((s, l) => s + l.cuotaIva, 0);
    factura.total = factura.base + factura.impuestos;
  },
  guardarLineas(factura, lineas) {
    DB.borrar('lineas', l => l.facturaId === factura.id);
    lineas.forEach(l => DB.insertar('lineas', { facturaId: factura.id, ...this.calcularLinea(l) }));
    this.calcularTotales(factura);
  },
  nuevaFactura(datos) {
    return DB.insertar('facturas', {
      numero: null, estado: 'BORRADOR', fechaEmision: null, fechaVencimiento: null, periodoDesde: null, periodoHasta: null,
      diasFacturados: null, base: 0, impuestos: 0, total: 0, datosFiscales: null, rectificadaId: null, motivo: null,
      recordatoriosPausados: false, suscripcionId: null, creadorId: Sesion.usuario()?.id ?? null, fechaCreacion: Util.ahora(), ...datos,
    });
  },
  crearFacturaPuntual(clienteId, serieId, lineas) {
    Sesion.exigirCliente(clienteId);
    const errores = this.validarLineas(lineas);
    if (Object.keys(errores).length) throw Object.assign(new ErrorNegocio('Hay líneas con errores'), { errores });
    const f = this.nuevaFactura({ tipo: 'PUNTUAL', clienteId: Number(clienteId), serieId: Number(serieId) });
    this.guardarLineas(f, lineas);
    Comun.auditar('Crear borrador', `Factura puntual (borrador ${f.id}) de ${DB.buscar('clientes', f.clienteId).razonSocial}`);
    return f;
  },
  actualizarBorrador(f, serieId, lineas) {
    if (f.estado !== 'BORRADOR') throw new ErrorNegocio('Solo se pueden modificar los borradores.');
    const errores = this.validarLineas(lineas);
    if (Object.keys(errores).length) throw Object.assign(new ErrorNegocio('Hay líneas con errores'), { errores });
    f.serieId = Number(serieId);
    this.guardarLineas(f, lineas);
  },
  /** Factura.necesitaAprobacion(): devuelve los motivos (RB-13) */
  motivosAprobacion(f) {
    const motivos = [];
    if (DB.donde('lineas', l => l.facturaId === f.id).some(l => l.descuento > 0)) motivos.push('DESCUENTO');
    if (f.total > DB.parametroNum('umbral_aprobacion')) motivos.push('IMPORTE_ALTO');
    return motivos;
  },
  /** Comprobaciones antes de emitir (CU-08 FE-1) */
  comprobarEmision(f) {
    const problemas = [];
    const faltan = ServicioClientes.datosFiscalesQueFaltan(DB.buscar('clientes', f.clienteId));
    if (faltan.length) problemas.push(`Faltan datos fiscales del cliente: ${faltan.join(', ')}`);
    if (!ServicioEnvios.contactos(f.clienteId, ['FACTURACION']).length) problemas.push('El cliente no tiene ningún contacto de facturación activo');
    return problemas;
  },
  /** Serie.siguienteNumero(): numeración correlativa sin huecos (RB-11) */
  siguienteNumero(serieId, fechaIso) {
    const s = DB.buscar('series', serieId);
    const anio = Number(fechaIso.slice(0, 4));
    if (s.anio !== anio) { s.anio = anio; s.ultimo = 0; }
    s.ultimo += 1;
    return `${s.prefijo}-${anio}-${String(s.ultimo).padStart(6, '0')}`;
  },
  plazoPago(cliente) {
    return cliente.plazoPagoDias || DB.parametroNum('plazo_pago_dias');
  },
  /** CU-08: emitir. Asigna número, copia los datos fiscales y envía la factura */
  emitirFactura(f) {
    if (!['BORRADOR', 'PENDIENTE_APROBACION'].includes(f.estado)) throw new ErrorNegocio('Esta factura ya está emitida.');
    const problemas = this.comprobarEmision(f);
    if (problemas.length) throw new ErrorNegocio('No se puede emitir: ' + problemas.join('. '));
    const cliente = DB.buscar('clientes', f.clienteId);
    const hoy = Util.hoy();
    f.numero = this.siguienteNumero(f.serieId, hoy);
    f.fechaEmision = hoy;
    f.fechaVencimiento = Util.sumarDias(hoy, this.plazoPago(cliente));
    f.datosFiscales = { razonSocial: cliente.razonSocial, idFiscal: cliente.idFiscal, direccion: cliente.direccion, pais: cliente.pais };
    f.estado = 'EMITIDA';
    if (f.tipo === 'RECTIFICATIVA') {   // CU-12: misma operación (IN-03)
      const original = DB.buscar('facturas', f.rectificadaId);
      this.marcarRectificada(original);
      this.trasladarCobros(original, f);
    }
    Comun.auditar('Emitir factura', `Factura ${f.numero}`, 'BORRADOR', 'EMITIDA');
    ServicioEnvios.enviarFactura(f);
    if (f.tipo === 'RECTIFICATIVA') this.actualizarEstadoCobro(f);
    return f;
  },
  /** Vista previa -> emitir o pedir aprobación (CU-08 + CU-21, PD-03) */
  emitirOSolicitar(f, motivoAprobador) {
    const motivos = this.motivosAprobacion(f);
    if (!motivos.length) return { emitida: this.emitirFactura(f) };
    const problemas = this.comprobarEmision(f);
    if (problemas.length) throw new ErrorNegocio('No se puede emitir: ' + problemas.join('. '));
    if (!String(motivoAprobador || '').trim()) throw new ErrorNegocio('Escribe el motivo para el aprobador.');
    f.estado = 'PENDIENTE_APROBACION';
    const op = new EmitirFacturaPuntual(f.id);
    const sol = ServicioAprobaciones.solicitar(motivos.includes('IMPORTE_ALTO') ? 'IMPORTE_ALTO' : 'DESCUENTO', f.total, motivoAprobador, op);
    return { solicitud: sol };
  },
  descartarBorrador(f) {
    if (f.tipo === 'RECTIFICATIVA') {   // una rectificativa rechazada no llega a existir
      DB.borrar('lineas', l => l.facturaId === f.id);
      DB.borrar('facturas', x => x.id === f.id);
    } else {
      f.estado = 'BORRADOR';
    }
  },
  eliminarBorrador(f) {
    if (f.estado !== 'BORRADOR') throw new ErrorNegocio('Solo se pueden eliminar los borradores.');
    DB.borrar('lineas', l => l.facturaId === f.id);
    DB.borrar('facturas', x => x.id === f.id);
    Comun.auditar('Eliminar borrador', `Borrador ${f.id}`);
  },
  /** CU-09: factura mensual completa de una suscripción (la llama ProcesoFacturacionMensual) */
  generarFacturaRecurrente(suscripcion, periodo) {
    // índice único parcial: una sola recurrente por suscripción y mes (NFR-11)
    const yaExiste = DB.primero('facturas', f => f.tipo === 'RECURRENTE' && f.suscripcionId === suscripcion.id && f.periodoDesde === periodo + '-01');
    if (yaExiste) return yaExiste;
    const cliente = DB.buscar('clientes', suscripcion.clienteId);
    const faltan = ServicioClientes.datosFiscalesQueFaltan(cliente);
    if (faltan.length) throw new Error(`${cliente.idFiscal}: falta ${faltan.join(', ')}`);
    const precio = ServicioClientes.precioVigente(suscripcion, periodo + '-01');
    const f = this.nuevaFactura({ tipo: 'RECURRENTE', clienteId: cliente.id, suscripcionId: suscripcion.id, serieId: 1,
      periodoDesde: periodo + '-01', periodoHasta: Util.finDeMes(periodo + '-01'), creadorId: null });
    this.guardarLineas(f, [{ concepto: `Suscripción Turbine · ${Util.nombreMes(periodo + '-01')}`, cantidad: 1, precio, descuento: 0, iva: 21 }]);
    this.emitirFactura(f);
    return f;
  },
  /** CU-06: primer mes proporcional (RB-05) */
  generarFacturaProporcional(suscripcion) {
    const pr = ServicioClientes.calcularProrrateo(suscripcion.fechaInicio, ServicioClientes.precioVigente(suscripcion, suscripcion.fechaInicio));
    const f = this.nuevaFactura({ tipo: 'PROPORCIONAL', clienteId: suscripcion.clienteId, suscripcionId: suscripcion.id, serieId: 1,
      periodoDesde: suscripcion.fechaInicio, periodoHasta: Util.finDeMes(suscripcion.fechaInicio), diasFacturados: pr.dias });
    this.guardarLineas(f, [{ concepto: `Suscripción Turbine · ${pr.dias} de ${pr.diasMes} días de ${Util.nombreMes(suscripcion.fechaInicio)}`, cantidad: 1, precio: pr.importe, descuento: 0, iva: 21 }]);
    this.emitirFactura(f);
    return f;
  },
  /** CU-12: crea la rectificativa y pide la aprobación con la operación EmitirRectificativa (PD-03) */
  crearRectificativa(original, total, motivo, lineas) {
    Sesion.exigirCliente(original.clienteId);
    if (!ESTADOS_PENDIENTES.concat(['PAGADA']).includes(original.estado)) throw new ErrorNegocio('Solo se pueden rectificar facturas emitidas.');
    if (!String(motivo || '').trim()) throw new ErrorNegocio('Escribe el motivo de la rectificación.');
    if (DB.primero('facturas', f => f.rectificadaId === original.id && f.estado === 'PENDIENTE_APROBACION')) throw new ErrorNegocio('Esta factura ya tiene una rectificativa pendiente de aprobación.');
    if (total) lineas = DB.donde('lineas', l => l.facturaId === original.id).map(l => ({ ...l, cantidad: 0 })).slice(0, 1)
      .map(l => ({ concepto: 'Anulación total de la factura ' + original.numero, cantidad: 1, precio: 0, descuento: 0, iva: l.iva }));
    const errores = total ? {} : this.validarLineas(lineas.filter(l => l.cantidad !== 0));
    if (Object.keys(errores).length) throw Object.assign(new ErrorNegocio('Hay líneas con errores'), { errores });
    const r = this.nuevaFactura({ tipo: 'RECTIFICATIVA', clienteId: original.clienteId, serieId: 3, rectificadaId: original.id, motivo, estado: 'PENDIENTE_APROBACION' });
    this.guardarLineas(r, lineas);
    ServicioAprobaciones.solicitar('RECTIFICATIVA', r.total, motivo, new EmitirRectificativa(r.id));
    return r;
  },
  marcarRectificada(original) {
    original.estado = 'RECTIFICADA';
    original.recordatoriosPausados = true;
  },
  /** Lo ya cobrado de la original se aplica a la rectificativa: el cliente debe solo la diferencia */
  trasladarCobros(original, rectificativa) {
    DB.donde('conciliaciones', c => c.facturaId === original.id && !c.deshecha).forEach(c => {
      c.deshecha = true;
      c.motivoDeshacer = `Trasladado a la rectificativa ${rectificativa.numero}`;
      DB.insertar('conciliaciones', { pagoId: c.pagoId, facturaId: rectificativa.id, importe: c.importe, tipo: 'TRASLADO',
        motivo: `Cobro trasladado desde ${original.numero}`, usuarioId: null, fecha: Util.ahora(), deshecha: false });
    });
  },
  declararIncobrable(f) {
    f.estado = 'INCOBRABLE';
    f.recordatoriosPausados = true;
    Comun.auditar('Declarar incobrable', `Factura ${f.numero}`);
  },
  aplicado(f) {
    return DB.donde('conciliaciones', c => c.facturaId === f.id && !c.deshecha).reduce((s, c) => s + c.importe, 0);
  },
  /** Factura.importePendiente(): se calcula, no se guarda (IN-04) */
  pendiente(f) {
    if (['RECTIFICADA', 'ANULADA', 'INCOBRABLE', 'BORRADOR', 'PENDIENTE_APROBACION'].includes(f.estado)) return 0;
    return f.total - this.aplicado(f);
  },
  /** Estado según lo cobrado (IN-02) */
  actualizarEstadoCobro(f) {
    if (['RECTIFICADA', 'ANULADA', 'INCOBRABLE', 'BORRADOR', 'PENDIENTE_APROBACION'].includes(f.estado)) return;
    const aplicado = this.aplicado(f);
    if (aplicado === f.total) { f.estado = 'PAGADA'; f.recordatoriosPausados = false; return; }
    if (f.estado === 'EN_DISPUTA') return;
    if (aplicado > 0) { f.estado = 'DIFERENCIA_IMPORTE'; return; }
    const envios = DB.donde('envios', e => e.facturaId === f.id && ['FACTURA', 'REENVIO'].includes(e.tipo));
    if (f.fechaVencimiento < Util.hoy()) f.estado = 'VENCIDA';
    else if (envios.some(e => e.resultado === 'ENTREGADO')) f.estado = 'ENVIADA';
    else if (envios.length) f.estado = 'ENVIO_FALLIDO';
    else f.estado = 'EMITIDA';
  },
};

/* ======================= ServicioClientes ======================= */
const ServicioClientes = {
  CAMPOS_FISCALES: { razonSocial: 'razón social', idFiscal: 'identificador fiscal', direccion: 'dirección fiscal', pais: 'país' },
  /** Cliente.tieneDatosFiscalesCompletos() */
  datosFiscalesQueFaltan(c) {
    return Object.entries(this.CAMPOS_FISCALES).filter(([k]) => !String(c[k] || '').trim()).map(([, v]) => v);
  },
  validarCliente(datos, idActual = null) {
    const errores = {};
    const obligatorios = { nombreComercial: 'Falta el nombre comercial', razonSocial: 'Falta la razón social', idFiscal: 'Falta el identificador fiscal', direccion: 'Falta la dirección fiscal', pais: 'Falta el país', responsableId: 'Elige el responsable' };
    Object.entries(obligatorios).forEach(([k, msg]) => { if (!String(datos[k] || '').trim()) errores[k] = msg; });
    const existente = datos.idFiscal && DB.primero('clientes', c => c.idFiscal.toUpperCase() === datos.idFiscal.trim().toUpperCase() && c.id !== idActual);
    return { errores, existente };
  },
  crearCliente(datos, contactos) {
    const { errores, existente } = this.validarCliente(datos);
    if (existente) throw Object.assign(new ErrorNegocio('Ya existe un cliente con este identificador fiscal'), { existente });
    if (Object.keys(errores).length) throw Object.assign(new ErrorNegocio('Revisa los campos marcados'), { errores });
    const c = DB.insertar('clientes', { ...datos, idFiscal: datos.idFiscal.trim().toUpperCase(), responsableId: Number(datos.responsableId), estado: 'ACTIVO', plazoPagoDias: null, fechaAlta: Util.hoy() });
    DB.insertar('asignaciones', { usuarioId: c.responsableId, clienteId: c.id, tipo: 'HABITUAL', desde: null, hasta: null });
    contactos.forEach(ct => this.anadirContacto(c, ct));
    Comun.auditar('Alta de cliente', `Cliente ${c.razonSocial} (${c.idFiscal})`);
    return c;
  },
  actualizarCliente(c, datos) {
    Sesion.exigirCliente(c.id);
    const { errores, existente } = this.validarCliente(datos, c.id);
    if (existente) throw Object.assign(new ErrorNegocio('Ya existe un cliente con este identificador fiscal'), { existente });
    if (Object.keys(errores).length) throw Object.assign(new ErrorNegocio('Revisa los campos marcados'), { errores });
    const antes = `${c.razonSocial} · ${c.direccion}`;
    Object.assign(c, datos, { idFiscal: datos.idFiscal.trim().toUpperCase(), responsableId: Number(datos.responsableId) });
    Comun.auditar('Modificar cliente', `Cliente ${c.razonSocial}`, antes, `${c.razonSocial} · ${c.direccion}`);
  },
  /** Cliente.reactivar() (CU-04 FA-5) */
  reactivar(c) {
    c.estado = 'ACTIVO';
    Comun.auditar('Reactivar cliente', `Cliente ${c.razonSocial}`, 'INACTIVO', 'ACTIVO');
  },
  anadirContacto(cliente, datos) {
    if (!String(datos.nombre || '').trim()) throw new ErrorNegocio('Falta el nombre del contacto.');
    if (datos.email && !Util.emailValido(datos.email)) throw new ErrorNegocio(`El email "${datos.email}" no es válido.`);
    let ct = datos.contactoId ? DB.buscar('contactos', datos.contactoId) : null;
    if (!ct) ct = DB.insertar('contactos', { nombre: datos.nombre.trim(), email: (datos.email || '').trim(), telefono: (datos.telefono || '').trim(), idioma: datos.idioma || 'ES', consentimientoWhatsapp: !!datos.consentimientoWhatsapp, activo: true });
    DB.insertar('clienteContactos', { clienteId: cliente.id, contactoId: ct.id, funcion: datos.funcion || 'FACTURACION', activo: true });
    return ct;
  },
  contactosDe(clienteId) {
    return DB.donde('clienteContactos', cc => cc.clienteId === clienteId).map(cc => ({ ...DB.buscar('contactos', cc.contactoId), funcion: cc.funcion, vinculoActivo: cc.activo, cc }));
  },
  /** Cliente.calcularSaldo() (FR-48) */
  saldo(clienteId) {
    const facturas = DB.donde('facturas', f => f.clienteId === clienteId && f.numero && f.estado !== 'RECTIFICADA' && f.estado !== 'ANULADA');
    const facturado = facturas.reduce((s, f) => s + f.total, 0);
    const cobrado = facturas.reduce((s, f) => s + ServicioFacturacion.aplicado(f), 0);
    const pendiente = facturas.reduce((s, f) => s + Math.max(0, ServicioFacturacion.pendiente(f)), 0);
    return { facturado, cobrado, pendiente };
  },
  facturasPendientes(clienteId) {
    return DB.donde('facturas', f => f.clienteId === clienteId && ESTADOS_PENDIENTES.includes(f.estado));
  },
  suscripcionVigente(clienteId) {
    return DB.donde('suscripciones', s => s.clienteId === clienteId && s.estado !== 'FINALIZADA').pop();
  },
  rangoParaFacturacion(facturacionCent) {
    return DB.tabla('rangos').find(r => facturacionCent >= r.desde && (r.hasta === null || facturacionCent <= r.hasta));
  },
  /** Precio mensual teniendo en cuenta una excepción comercial activa */
  precioVigente(s, fechaIso) {
    let precio = DB.buscar('rangos', s.rangoId).precio;
    const ex = DB.primero('excepciones', e => e.suscripcionId === s.id && e.estado === 'ACTIVA' && e.desde <= fechaIso && (!e.hasta || e.hasta >= fechaIso));
    if (ex?.tipo === 'DESCUENTO') precio = Math.round(precio * (100 - ex.valor) / 100);
    if (ex?.tipo === 'MESES_GRATIS') precio = 0;
    if (ex?.tipo === 'PRECIO_PACTADO') precio = ex.valor;
    return precio;
  },
  /** Suscripcion.calcularProrrateo() (RB-05): precio × días restantes (incluido el de alta) / días del mes */
  calcularProrrateo(fechaInicio, precioMensual) {
    const diasMes = Util.diasDelMes(fechaInicio);
    const dias = diasMes - Number(fechaInicio.slice(8, 10)) + 1;
    return { dias, diasMes, importe: Math.round(precioMensual * dias / diasMes) };
  },
  /** CU-06: alta de la suscripción */
  confirmarAlta(cliente, { fechaInicio, rangoId, plazoPactado, excepcion }) {
    Sesion.exigirCliente(cliente.id);
    const faltan = this.datosFiscalesQueFaltan(cliente);
    if (faltan.length) throw new ErrorNegocio(`No se puede activar la suscripción: al cliente le falta ${faltan.join(', ')}.`);
    if (this.suscripcionVigente(cliente.id)) throw new ErrorNegocio('Este cliente ya tiene una suscripción en vigor.');
    if (!fechaInicio) throw new ErrorNegocio('Elige la fecha de inicio.');
    if (fechaInicio < Util.hoy()) throw new ErrorNegocio('La fecha de inicio no puede ser anterior a hoy.');
    cliente.plazoPagoDias = plazoPactado ? Number(plazoPactado) : null;
    const s = DB.insertar('suscripciones', { clienteId: cliente.id, rangoId: Number(rangoId), fechaInicio, fechaFin: null, estado: 'PENDIENTE' });
    if (excepcion) {
      const ex = DB.insertar('excepciones', { suscripcionId: s.id, tipo: excepcion.tipo, valor: excepcion.valor, desde: fechaInicio, hasta: excepcion.hasta || null, estado: 'PENDIENTE' });
      ServicioAprobaciones.solicitar('EXCEPCION', 0, excepcion.motivo || 'Excepción comercial en el alta', new AplicarExcepcion(ex.id));
    }
    Comun.auditar('Alta de suscripción', `Cliente ${cliente.razonSocial}`, null, `inicio ${Util.fmtFecha(fechaInicio)}`);
    if (fechaInicio > Util.hoy()) {
      cliente.estado = 'PENDIENTE_ACTIVACION';   // Cliente.marcarPendienteActivacion() (FA-1)
      return { s, pendiente: true };
    }
    const factura = this.activar(s);
    return { s, factura };
  },
  /** Suscripcion.activar(): el día de inicio se activa y se emite el primer mes */
  activar(s) {
    const c = DB.buscar('clientes', s.clienteId);
    s.estado = 'ACTIVA';
    c.estado = 'ACTIVO';
    if (s.fechaInicio.endsWith('-01')) return ServicioFacturacion.generarFacturaRecurrente(s, s.fechaInicio.slice(0, 7));
    return ServicioFacturacion.generarFacturaProporcional(s);
  },
  pausarSuscripcion(cliente, { motivo, inicio, reactivacion }) {
    Sesion.exigirCliente(cliente.id);
    const s = this.suscripcionVigente(cliente.id);
    if (!s || s.estado !== 'ACTIVA') throw new ErrorNegocio('Solo se puede pausar una suscripción activa.');
    if (!String(motivo || '').trim() || !inicio || !reactivacion) throw new ErrorNegocio('Rellena el motivo y las dos fechas.');
    if (reactivacion <= inicio) throw new ErrorNegocio('La reactivación debe ser posterior al inicio de la pausa.');
    const p = DB.insertar('pausas', { suscripcionId: s.id, motivo, inicio, reactivacion, estado: 'PROGRAMADA' });
    if (inicio <= Util.hoy()) this.empezarPausa(p);
    Comun.auditar('Pausar suscripción', `Cliente ${cliente.razonSocial}`, null, `${Util.fmtFecha(inicio)} – ${Util.fmtFecha(reactivacion)}`);
    return p;
  },
  empezarPausa(p) {
    const s = DB.buscar('suscripciones', p.suscripcionId);
    p.estado = 'EN_CURSO';
    s.estado = 'PAUSADA';
    DB.buscar('clientes', s.clienteId).estado = 'PAUSADO';
  },
  reactivarSuscripcion(cliente) {
    Sesion.exigirCliente(cliente.id);
    const s = this.suscripcionVigente(cliente.id);
    if (!s || s.estado !== 'PAUSADA') throw new ErrorNegocio('La suscripción no está pausada.');
    DB.donde('pausas', p => p.suscripcionId === s.id && p.estado === 'EN_CURSO').forEach(p => { p.estado = 'TERMINADA'; });
    s.estado = 'ACTIVA';
    cliente.estado = 'ACTIVO';
    Comun.auditar('Reactivar suscripción', `Cliente ${cliente.razonSocial}`, 'PAUSADA', 'ACTIVA');
  },
  /** CU-17 / CU-18: la baja no cancela la deuda (RB-14) */
  solicitarBaja(cliente, fechaEfectiva, origen = 'MANUAL') {
    if (origen === 'MANUAL') Sesion.exigirCliente(cliente.id);
    if (!fechaEfectiva) throw new ErrorNegocio('Indica la fecha efectiva de la baja.');
    if (fechaEfectiva < Util.hoy()) throw new ErrorNegocio('La fecha efectiva no puede ser anterior a hoy.');
    if (DB.primero('bajas', b => b.clienteId === cliente.id && b.estado === 'SOLICITADA')) throw new ErrorNegocio('Este cliente ya tiene una baja registrada.');
    if (!['ACTIVO', 'PAUSADO', 'PENDIENTE_ACTIVACION'].includes(cliente.estado)) throw new ErrorNegocio('El cliente no tiene una suscripción en vigor.');
    const b = DB.insertar('bajas', { clienteId: cliente.id, fechaEfectiva, origen, estado: 'SOLICITADA', fechaSolicitud: Util.hoy() });
    cliente.estado = 'BAJA_SOLICITADA';
    Comun.auditar('Solicitar baja', `Cliente ${cliente.razonSocial}`, null, `efectiva ${Util.fmtFecha(fechaEfectiva)} (${origen})`);
    if (fechaEfectiva === Util.hoy()) this.hacerEfectiva(b);
    return b;
  },
  /** Baja.hacerEfectiva() */
  hacerEfectiva(b) {
    const c = DB.buscar('clientes', b.clienteId);
    b.estado = 'EFECTIVA';
    DB.donde('suscripciones', s => s.clienteId === c.id && s.estado !== 'FINALIZADA').forEach(s => { s.estado = 'FINALIZADA'; s.fechaFin = b.fechaEfectiva; });
    c.estado = 'INACTIVO';
  },
  /** La llama ProcesoBajasYPausas para cada elemento del día */
  procesarBajaOPausa(elemento, fecha) {
    if (elemento.tipo === 'ACTIVACION') this.activar(elemento.s);
    if (elemento.tipo === 'BAJA') this.hacerEfectiva(elemento.b);
    if (elemento.tipo === 'INICIO_PAUSA') this.empezarPausa(elemento.p);
    if (elemento.tipo === 'FIN_PAUSA') {
      const s = DB.buscar('suscripciones', elemento.p.suscripcionId);
      ServicioEnvios.notificarResponsable(s.clienteId, 'REACTIVACION', `Hoy termina la pausa de ${DB.buscar('clientes', s.clienteId).razonSocial}: confirma la reactivación`, `#/clientes/${s.clienteId}`);
    }
  },
  /** CU-05: lee el CSV y valida cada fila */
  analizarCSV(texto, mapeo) {
    const lineas = texto.replace(/\r/g, '').split('\n').filter(l => l.trim());
    const sep = (lineas[0].match(/;/g) || []).length >= (lineas[0].match(/,/g) || []).length ? ';' : ',';
    const cabecera = lineas[0].split(sep).map(s => s.trim());
    const filas = lineas.slice(1).map((l, i) => {
      const celdas = l.split(sep).map(s => s.trim());
      const dato = campo => mapeo[campo] !== undefined && mapeo[campo] !== '' ? (celdas[Number(mapeo[campo])] || '') : '';
      const fila = { numero: i + 2, nombreComercial: dato('nombreComercial'), razonSocial: dato('razonSocial') || dato('nombreComercial'), idFiscal: dato('idFiscal').toUpperCase(),
        pais: dato('pais'), direccion: dato('direccion'), sector: dato('sector'), email: dato('email'), telefono: dato('telefono') };
      if (!fila.nombreComercial) fila.error = 'Falta el nombre';
      else if (!fila.idFiscal) fila.error = 'Falta el identificador fiscal';
      else if (!fila.pais) fila.error = 'Falta el país';
      else if (!fila.direccion) fila.error = 'Falta la dirección fiscal';
      else if (!Util.emailValido(fila.email)) fila.error = 'Email no válido';
      else {
        const dup = DB.primero('clientes', c => c.idFiscal === fila.idFiscal);
        if (dup) { fila.duplicado = true; fila.error = `Ya existe ${dup.razonSocial}`; }
      }
      return fila;
    });
    // duplicados dentro del propio fichero
    const vistos = new Set();
    filas.forEach(f => { if (!f.error) { if (vistos.has(f.idFiscal)) { f.duplicado = true; f.error = 'Repetido en el fichero'; } vistos.add(f.idFiscal); } });
    return { cabecera, filas };
  },
  importarCSV(nombreFichero, filas) {
    const u = Sesion.usuario();
    const validas = filas.filter(f => !f.error);
    if (!validas.length) throw new ErrorNegocio('No hay ninguna fila válida para importar.');
    validas.forEach(f => this.crearCliente(
      { nombreComercial: f.nombreComercial, razonSocial: f.razonSocial, idFiscal: f.idFiscal, direccion: f.direccion, pais: f.pais, moneda: 'EUR', sector: f.sector, responsableId: u.id },
      [{ nombre: 'Facturación ' + f.nombreComercial, email: f.email, telefono: f.telefono, funcion: 'FACTURACION', idioma: 'ES' }]));
    const imp = DB.insertar('importaciones', { usuarioId: u.id, fichero: nombreFichero, filas: filas.length, creadas: validas.length, rechazadas: filas.length - validas.length, fecha: Util.ahora() });
    Comun.auditar('Importar CSV', nombreFichero, null, `${validas.length} clientes creados`);
    return imp;
  },
};

/* ======================= ServicioCobros ======================= */
const ServicioCobros = {
  /** CU-13: la llama ProcesoConciliacion para cada pago (PD-04) */
  conciliarPago(pagoExterno) {
    // Control de duplicados ANTES de tocar ninguna factura (FE-1, NFR-11)
    if (DB.primero('pagos', p => p.referenciaExterna === pagoExterno.referenciaExterna)) return 'DUPLICADO';
    const pago = DB.insertar('pagos', { referenciaExterna: pagoExterno.referenciaExterna, referenciaCliente: pagoExterno.referenciaCliente, ordenante: pagoExterno.ordenante,
      concepto: pagoExterno.concepto, importe: pagoExterno.importe, moneda: pagoExterno.moneda, fechaPago: pagoExterno.fechaPago, estado: 'PENDIENTE_ASOCIAR' });
    const factura = pagoExterno.referenciaCliente && DB.primero('facturas', f => f.numero === pagoExterno.referenciaCliente && ESTADOS_PENDIENTES.includes(f.estado));
    if (!factura) {   // FA-2: sin referencia clara
      Comun.notificarAdmins('PAGO_SIN_ASOCIAR', `Pago ${Util.euros(pago.importe)} de "${pago.ordenante}" sin referencia clara: asóciaselo a mano`, '#/pagos');
      return 'PENDIENTE_ASOCIAR';
    }
    this.aplicar(pago, factura, 'AUTOMATICA', null, null);
    const f = factura;
    if (f.estado === 'PAGADA') ServicioEnvios.notificarResponsable(f.clienteId, 'PAGO_RECIBIDO', `Pago recibido de ${f.numero} (${Util.euros(pago.importe)})`, `#/facturas/${f.id}`);
    else ServicioEnvios.notificarResponsable(f.clienteId, 'DIFERENCIA', `Pago con importe distinto en ${f.numero}: revisa la diferencia`, '#/pagos');
    return pago.estado;
  },
  aplicar(pago, factura, tipo, motivo, usuarioId) {
    const importe = Math.min(pago.importe - this.aplicadoDelPago(pago), Math.max(0, ServicioFacturacion.pendiente(factura)));
    DB.insertar('conciliaciones', { pagoId: pago.id, facturaId: factura.id, importe, tipo, motivo, usuarioId, fecha: Util.ahora(), deshecha: false });
    ServicioFacturacion.actualizarEstadoCobro(factura);
    pago.estado = this.aplicadoDelPago(pago) === pago.importe && factura.estado === 'PAGADA' ? 'ASOCIADO' : 'CON_DIFERENCIA';
  },
  aplicadoDelPago(pago) {
    return DB.donde('conciliaciones', c => c.pagoId === pago.id && !c.deshecha).reduce((s, c) => s + c.importe, 0);
  },
  /** CU-14: asociación manual con motivo obligatorio (FR-47) */
  asociarPago(pago, factura, motivo) {
    Sesion.exigirCliente(factura.clienteId);
    if (!String(motivo || '').trim()) throw new ErrorNegocio('Escribe el motivo de la asociación.');
    if (!ESTADOS_PENDIENTES.includes(factura.estado)) throw new ErrorNegocio('La factura no tiene importe pendiente.');
    if (pago.importe - this.aplicadoDelPago(pago) <= 0) throw new ErrorNegocio('Este pago ya está aplicado entero.');
    this.aplicar(pago, factura, 'MANUAL', motivo, Sesion.usuario().id);
    Comun.auditar('Asociar pago', `Pago ${pago.referenciaExterna} → ${factura.numero}`, null, motivo);
  },
  /** CU-14 FA-1: deshacer sin borrar nada */
  deshacerAsociacion(conciliacion, motivo) {
    if (!String(motivo || '').trim()) throw new ErrorNegocio('Escribe el motivo para deshacer la asociación.');
    const factura = DB.buscar('facturas', conciliacion.facturaId);
    Sesion.exigirCliente(factura.clienteId);
    conciliacion.deshecha = true;
    conciliacion.motivoDeshacer = motivo;
    const pago = DB.buscar('pagos', conciliacion.pagoId);
    pago.estado = this.aplicadoDelPago(pago) > 0 ? 'CON_DIFERENCIA' : 'PENDIENTE_ASOCIAR';
    ServicioFacturacion.actualizarEstadoCobro(factura);
    Comun.auditar('Deshacer asociación', `Pago ${pago.referenciaExterna} → ${factura.numero}`, 'asociado', motivo);
  },
  candidatas(pago) {
    return DB.donde('facturas', f => ESTADOS_PENDIENTES.includes(f.estado) && Sesion.puedeGestionar(f.clienteId))
      .map(f => {
        const pendiente = ServicioFacturacion.pendiente(f);
        const cliente = DB.buscar('clientes', f.clienteId);
        const nombre = Util.normalizar(pago.ordenante);
        const coincideCliente = nombre && (Util.normalizar(cliente.razonSocial).includes(nombre) || nombre.includes(Util.normalizar(cliente.nombreComercial)));
        const coincideImporte = pendiente === pago.importe;
        return { f, cliente, pendiente, puntos: (coincideCliente ? 2 : 0) + (coincideImporte ? 1 : 0),
          coincidencia: [coincideImporte && 'importe', coincideCliente && 'cliente'].filter(Boolean).join(' y ') || '—' };
      })
      .sort((a, b) => b.puntos - a.puntos || a.f.fechaVencimiento.localeCompare(b.f.fechaVencimiento));
  },
  /** CU-15: disputa, incidencia o aplazamiento */
  abrirIncidencia(clienteId, { tipo, motivo, facturas, fechaRevision, fechaReanudacion }) {
    Sesion.exigirCliente(clienteId);
    if (!tipo) throw new ErrorNegocio('Elige el tipo de incidencia.');
    if (!String(motivo || '').trim()) throw new ErrorNegocio('Escribe el motivo.');
    if (tipo === 'APLAZAMIENTO' && !fechaReanudacion) throw new ErrorNegocio('Indica la fecha en la que se reanudan los recordatorios.');
    if (tipo === 'DISPUTA' && !fechaRevision) throw new ErrorNegocio('Indica la fecha de revisión de la disputa.');
    if (tipo !== 'INCIDENCIA' && !facturas.length) throw new ErrorNegocio('Elige al menos una factura.');
    const inc = DB.insertar('incidencias', { clienteId: Number(clienteId), tipo, estado: 'ABIERTA', motivo, fechaRevision: fechaRevision || null,
      fechaReanudacion: fechaReanudacion || null, responsableId: DB.buscar('clientes', clienteId).responsableId, resolucion: null, fechaApertura: Util.hoy() });
    facturas.forEach(id => {
      DB.insertar('incidenciaFacturas', { incidenciaId: inc.id, facturaId: Number(id) });
      const f = DB.buscar('facturas', id);
      if (tipo !== 'INCIDENCIA') f.recordatoriosPausados = true;   // Factura.pausarRecordatorios() (RB-22)
      if (tipo === 'DISPUTA') f.estado = 'EN_DISPUTA';
    });
    Comun.auditar('Abrir incidencia', `Incidencia #${inc.id} (${tipo})`, null, motivo);
    return inc;
  },
  comentar(inc, texto) {
    if (!String(texto || '').trim()) throw new ErrorNegocio('El comentario está vacío.');
    DB.insertar('comentarios', { incidenciaId: inc.id, usuarioId: Sesion.usuario().id, texto: texto.trim(), fecha: Util.ahora() });
  },
  cerrarIncidencia(inc, resolucion, reanudar) {
    Sesion.exigirCliente(inc.clienteId);
    if (!String(resolucion || '').trim()) throw new ErrorNegocio('Falta la resolución.');
    inc.estado = 'CERRADA';
    inc.resolucion = resolucion;
    DB.donde('incidenciaFacturas', x => x.incidenciaId === inc.id).forEach(x => {
      const f = DB.buscar('facturas', x.facturaId);
      if (f.estado === 'EN_DISPUTA') { f.estado = 'ENVIADA'; ServicioFacturacion.actualizarEstadoCobro(f); }
      if (reanudar && !['PAGADA', 'RECTIFICADA', 'INCOBRABLE', 'ANULADA'].includes(f.estado)) f.recordatoriosPausados = false;
    });
    Comun.auditar('Cerrar incidencia', `Incidencia #${inc.id}`, 'ABIERTA', resolucion);
  },
};

/* ======================= ServicioAprobaciones (Invoker de PD-03) ======================= */
const ServicioAprobaciones = {
  solicitar(tipo, importe, motivo, operacion) {
    const u = Sesion.usuario();
    const sol = DB.insertar('solicitudes', { tipo, solicitanteId: u.id, aprobadorId: null, importe, motivo, estado: 'PENDIENTE', comentario: null,
      fechaSolicitud: Util.ahora(), fechaResolucion: null, ...operacion.referencia() });
    Comun.notificarAdmins('APROBACION_PENDIENTE', `${u.nombre} pide aprobar: ${operacion.describir()}`, '#/aprobaciones');
    Comun.auditar('Solicitar aprobación', `Solicitud #${sol.id} (${tipo})`, null, motivo);
    return sol;
  },
  /** Separación de funciones (FR-61): el solicitante no aprueba lo suyo por encima del umbral */
  puedeResolver(sol, u = Sesion.usuario()) {
    if (!Sesion.esAdmin(u) || sol.estado !== 'PENDIENTE') return false;
    return !(sol.solicitanteId === u.id && Math.abs(sol.importe || 0) > DB.parametroNum('umbral_separacion'));
  },
  resolver(sol, aprobada, comentario) {
    const u = Sesion.usuario();
    if (!String(comentario || '').trim()) throw new ErrorNegocio('Escribe un comentario.');
    if (!this.puedeResolver(sol, u)) throw new ErrorNegocio('Debe aprobarla otro administrador: la solicitud es tuya y supera el umbral.');
    const op = Operaciones.desdeSolicitud(sol);
    if (aprobada) op.ejecutar(); else op.descartar();   // patrón Command: no sabe qué operación es
    Object.assign(sol, { estado: aprobada ? 'APROBADA' : 'RECHAZADA', aprobadorId: u.id, comentario, fechaResolucion: Util.ahora() });
    Comun.notificar(sol.solicitanteId, 'APROBACION_RESUELTA', `Tu solicitud "${op.describir()}" ha sido ${aprobada ? 'aprobada' : 'rechazada'} por ${u.nombre}: ${comentario}`, '#/aprobaciones/mias');
    Comun.auditar(aprobada ? 'Aprobar solicitud' : 'Rechazar solicitud', `Solicitud #${sol.id} (${sol.tipo})`, 'PENDIENTE', sol.estado);
  },
};

/* ======================= Administración ======================= */
const ServicioUsuarios = {
  guardar(datos, id = null) {
    const email = String(datos.email || '').trim().toLowerCase();
    if (!String(datos.nombre || '').trim()) throw new ErrorNegocio('Falta el nombre.');
    if (!email.endsWith('@' + DB.parametro('dominio_correo'))) throw new ErrorNegocio(`El email debe ser del dominio @${DB.parametro('dominio_correo')}.`);
    if (DB.primero('usuarios', u => u.email === email && u.id !== id)) throw new ErrorNegocio('Ya existe un usuario con ese email.');
    if (datos.rol === 'SUPERADMINISTRADOR' && !Sesion.esSuper()) throw new ErrorNegocio('Solo un superadministrador puede crear superadministradores.');
    if (id) {
      const u = DB.buscar('usuarios', id);
      const antes = u.rol;
      Object.assign(u, { nombre: datos.nombre.trim(), email, rol: datos.rol });
      Comun.auditar('Modificar usuario', `Usuario ${email}`, antes, u.rol);
      return u;
    }
    const u = DB.insertar('usuarios', { nombre: datos.nombre.trim(), email, rol: datos.rol, activo: true, passwordHash: Sesion.hash('sapitos'), intentosFallidos: 0 });
    Comun.auditar('Crear usuario', `Usuario ${email}`, null, u.rol);
    return u;
  },
  desactivar(u) {
    if (u.id === Sesion.usuario().id) throw new ErrorNegocio('No puedes desactivar tu propio usuario.');
    u.activo = false;
    Comun.auditar('Desactivar usuario', `Usuario ${u.email}`, 'activo', 'desactivado');
  },
  asignar(usuarioId, clienteId, tipo, desde, hasta) {
    if (!clienteId) throw new ErrorNegocio('Elige un cliente.');
    if (tipo === 'SUSTITUCION' && (!desde || !hasta)) throw new ErrorNegocio('Una sustitución necesita las dos fechas.');
    DB.insertar('asignaciones', { usuarioId: Number(usuarioId), clienteId: Number(clienteId), tipo, desde: desde || null, hasta: hasta || null });
    Comun.auditar('Asignar cliente', `Usuario ${DB.buscar('usuarios', usuarioId).email}`, null, DB.buscar('clientes', clienteId).razonSocial);
  },
};

const ServicioConfiguracion = {
  /** Superadministrador.modificarParametro(): valida y deja rastro en la auditoría (RB-17) */
  guardar(valores) {
    const errores = {};
    Object.entries(valores).forEach(([clave, valor]) => {
      const p = DB.datos.parametros[clave];
      if (p.tipo === 'entero' && !(/^\d+$/.test(valor) && Number(valor) > 0)) errores[clave] = 'Debe ser un número mayor que 0';
      if (p.tipo === 'importe' && !(Util.aCentimos(valor) > 0)) errores[clave] = 'Debe ser un importe mayor que 0';
      if (p.tipo === 'texto' && !String(valor).trim()) errores[clave] = 'No puede estar vacío';
    });
    if (Object.keys(errores).length) throw Object.assign(new ErrorNegocio('Hay valores no válidos. No se ha guardado nada.'), { errores });
    Object.entries(valores).forEach(([clave, valor]) => {
      const p = DB.datos.parametros[clave];
      const nuevo = p.tipo === 'importe' ? String(Util.aCentimos(valor)) : String(valor).trim();
      if (nuevo !== p.valor) { Comun.auditar('Cambiar parámetro', p.descripcion, p.tipo === 'importe' ? Util.euros(p.valor) : p.valor, p.tipo === 'importe' ? Util.euros(nuevo) : nuevo); p.valor = nuevo; }
    });
  },
};
