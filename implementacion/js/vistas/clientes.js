/* UI-04 Listado, UI-05 Ficha, UI-06 Alta/edición, UI-07 Importar CSV, UI-08 Suscripción,
 * UI-09 Pausa y UI-10 Baja (CU-04, CU-05, CU-06, CU-17, CU-24) */
'use strict';

Vistas.clientes = {
  /* ---------------- UI-04 ---------------- */
  listado() {
    const f = App.estado.filtrosClientes || { texto: '', pais: '', sector: '', estado: '' };
    const visibles = Sesion.clientesVisibles();
    const lista = visibles.filter(c =>
      (!f.texto || Util.normalizar(`${c.nombreComercial} ${c.razonSocial} ${c.idFiscal}`).includes(Util.normalizar(f.texto)))
      && (!f.pais || c.pais === f.pais) && (!f.sector || c.sector === f.sector) && (!f.estado || c.estado === f.estado))
      .sort((a, b) => a.razonSocial.localeCompare(b.razonSocial));
    const unicos = k => [...new Set(visibles.map(c => c[k]).filter(Boolean))].sort().map(v => [v, v]);
    const pagina = Math.min(App.estado.paginaClientes || 1, Math.max(1, Math.ceil(lista.length / 20)));
    const trozo = lista.slice((pagina - 1) * 20, pagina * 20);
    return `${cabecera('Clientes', { acciones: '<a class="btn" href="#/clientes/importar">Importar CSV</a><a class="btn p" href="#/clientes/nuevo">+ Nuevo cliente</a>' })}
      <div class="fila" style="margin-bottom:12px">
        <input type="search" style="width:300px" placeholder="Filtrar por nombre, razón social o NIF" value="${H(f.texto)}" oninput="Vistas.clientes.filtrar('texto', this.value, true)">
        <select style="width:160px" onchange="Vistas.clientes.filtrar('pais', this.value)">${opciones(unicos('pais'), f.pais, 'País: todos')}</select>
        <select style="width:160px" onchange="Vistas.clientes.filtrar('sector', this.value)">${opciones(unicos('sector'), f.sector, 'Sector: todos')}</select>
        <select style="width:190px" onchange="Vistas.clientes.filtrar('estado', this.value)">${opciones(Object.entries(ESTADOS.cliente).map(([k, v]) => [k, v[0]]), f.estado, 'Estado: todos')}</select>
        <button class="enlace sm" onclick="App.estado.filtrosClientes=null;App.render()">Limpiar filtros</button>
      </div>
      ${trozo.length ? `<div class="tabla-marco"><table><tr><th>Nombre comercial</th><th>Razón social</th><th>Id. fiscal</th><th>País</th><th>Sector</th><th>Responsable</th><th>Estado</th><th class="n">Pendiente de cobro</th></tr>
        ${trozo.map(c => `<tr class="clic" onclick="App.ir('#/clientes/${c.id}')"><td><b>${H(c.nombreComercial)}</b></td><td>${H(c.razonSocial)}</td><td>${H(c.idFiscal)}</td>
          <td>${H(c.pais)}</td><td>${H(c.sector || '—')}</td><td>${H(nombreUsuario(c.responsableId))}</td><td>${bdg('cliente', c.estado)}</td><td class="n">${Util.euros(ServicioClientes.saldo(c.id).pendiente)}</td></tr>`).join('')}
      </table></div>
      <div class="paginacion"><span>${(pagina - 1) * 20 + 1}–${(pagina - 1) * 20 + trozo.length} de ${lista.length} clientes</span>
        <span>${pagina > 1 ? `<button class="enlace" onclick="App.estado.paginaClientes=${pagina - 1};App.render()">‹ Anterior</button>` : ''} Página ${pagina}
        ${pagina * 20 < lista.length ? `<button class="enlace" onclick="App.estado.paginaClientes=${pagina + 1};App.render()">Siguiente ›</button>` : ''}</span></div>`
      : '<div class="aviso in">ℹ Ningún cliente coincide con el filtro. <button class="enlace" onclick="App.estado.filtrosClientes=null;App.render()">Limpiar filtros</button></div>'}`;
  },
  filtrar(clave, valor, mantenerFoco = false) {
    App.estado.filtrosClientes = { texto: '', pais: '', sector: '', estado: '', ...App.estado.filtrosClientes, [clave]: valor };
    App.estado.paginaClientes = 1;
    App.render();
    if (mantenerFoco) { const i = document.querySelector('input[type=search][oninput*=texto]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  },

  /* ---------------- UI-05 ---------------- */
  ficha({ id }) {
    const c = DB.buscar('clientes', id);
    if (!c) throw new ErrorNegocio('El cliente no existe.');
    Sesion.exigirCliente(c.id);
    const s = ServicioClientes.suscripcionVigente(c.id);
    const saldo = ServicioClientes.saldo(c.id);
    const pestana = App.estado.pestanaCliente?.[c.id] || 'resumen';
    const contactos = ServicioClientes.contactosDe(c.id);
    const facturas = DB.donde('facturas', f => f.clienteId === c.id).sort((a, b) => (b.fechaEmision || b.fechaCreacion).localeCompare(a.fechaEmision || a.fechaCreacion));
    const vigente = ['ACTIVO', 'PAUSADO', 'PENDIENTE_ACTIVACION'].includes(c.estado);
    const acciones = `<a class="btn" href="#/clientes/${c.id}/editar">Editar</a>
      ${c.estado !== 'INACTIVO' ? `<button class="btn" onclick="Vistas.cobros.dialogoIncidencia(${c.id})">Abrir incidencia</button>` : ''}
      ${c.estado === 'ACTIVO' ? `<a class="btn p" href="#/facturas/nueva/${c.id}">+ Factura puntual</a>` : ''}`;
    const pestanas = [['resumen', 'Resumen'], ['contactos', `Contactos (${contactos.filter(x => x.vinculoActivo).length})`], ['facturas', `Facturas (${facturas.length})`], ['pagos', 'Pagos'],
      ['incidencias', `Incidencias (${DB.donde('incidencias', i => i.clienteId === c.id).length})`], ['historial', 'Historial']];
    let cuerpo = '';
    if (pestana === 'resumen') {
      cuerpo = `<div class="rejilla g3">
        <div class="tarjeta"><h3>Datos fiscales</h3><table>
          <tr><td class="mut">Razón social</td><td>${H(c.razonSocial)}</td></tr><tr><td class="mut">Id. fiscal</td><td>${H(c.idFiscal)}</td></tr>
          <tr><td class="mut">Dirección</td><td>${H(c.direccion || '—')}</td></tr><tr><td class="mut">País · Moneda</td><td>${H(c.pais)} · ${H(c.moneda)}</td></tr>
          <tr><td class="mut">Sector</td><td>${H(c.sector || '—')}</td></tr><tr><td class="mut">Responsable</td><td>${H(nombreUsuario(c.responsableId))}</td></tr></table></div>
        <div class="tarjeta"><h3>Suscripción</h3>${s ? `<table>
          <tr><td class="mut">Estado</td><td>${bdg('suscripcion', s.estado)}</td></tr>
          <tr><td class="mut">Tarifa mensual</td><td>${Util.euros(ServicioClientes.precioVigente(s, Util.hoy()))} + IVA (${H(DB.buscar('rangos', s.rangoId).nombre)})</td></tr>
          <tr><td class="mut">Desde</td><td>${Util.fmtFecha(s.fechaInicio)}</td></tr>
          <tr><td class="mut">Plazo de pago</td><td>${c.plazoPagoDias ? `${c.plazoPagoDias} días (pactado)` : `${DB.parametro('plazo_pago_dias')} días naturales (general)`}</td></tr>
          <tr><td class="mut">Excepciones</td><td>${DB.donde('excepciones', e => e.suscripcionId === s.id && e.estado !== 'RECHAZADA').map(e => `${H(e.tipo.toLowerCase().replace('_', ' '))} (${e.estado.toLowerCase()})`).join(', ') || 'Ninguna'}</td></tr>
          ${DB.donde('pausas', p => p.suscripcionId === s.id && p.estado !== 'TERMINADA').map(p => `<tr><td class="mut">Pausa</td><td>${Util.fmtFecha(p.inicio)} – ${Util.fmtFecha(p.reactivacion)}<br><span class="sm mut">${H(p.motivo)}</span></td></tr>`).join('')}
          </table>
          <div class="fila" style="margin-top:10px">
            ${s.estado === 'ACTIVA' ? `<button class="btn s" onclick="Vistas.clientes.dialogoPausa(${c.id})">Pausar suscripción</button><button class="btn s" onclick="Vistas.clientes.dialogoExcepcion(${c.id})">Excepción comercial</button>` : ''}
            ${s.estado === 'PAUSADA' ? `<button class="btn s p" onclick="App.accion(()=>ServicioClientes.reactivarSuscripcion(DB.buscar('clientes',${c.id})),{ok:'Suscripción reactivada'})">Reactivar suscripción</button>` : ''}
            ${vigente && c.estado !== 'BAJA_SOLICITADA' ? `<button class="btn s d" onclick="Vistas.clientes.dialogoBaja(${c.id})">Solicitar baja</button>` : ''}
          </div>` : `<p class="mut">Este cliente no tiene ninguna suscripción en vigor.</p>
          ${c.estado !== 'INACTIVO' || true ? `<a class="btn p s" href="#/clientes/${c.id}/suscripcion">Crear suscripción</a>` : ''}`}
          ${c.estado === 'BAJA_SOLICITADA' ? `<div class="aviso wa" style="margin-top:10px">Baja solicitada con fecha efectiva ${Util.fmtFecha(DB.primero('bajas', b => b.clienteId === c.id && b.estado === 'SOLICITADA')?.fechaEfectiva)}. Las facturas pendientes se siguen reclamando.</div>` : ''}
        </div>
        <div class="tarjeta"><h3>Contactos</h3>${contactos.filter(x => x.vinculoActivo).map(x => this.contactoHtml(x, c)).join('') || '<div class="aviso er">⚠ Sin contactos activos</div>'}</div>
      </div>
      <div class="tarjeta" style="margin-top:14px"><h3>Últimas facturas</h3>${Vistas.facturas.tabla(facturas.slice(0, 5), false)}</div>`;
    }
    if (pestana === 'contactos') {
      cuerpo = `<div class="fila" style="margin-bottom:10px"><button class="btn p s" onclick="Vistas.clientes.dialogoContacto(${c.id})">+ Nuevo contacto</button><button class="btn s" onclick="Vistas.clientes.dialogoContacto(${c.id}, true)">🔍 Añadir contacto existente</button></div>
        <div class="tabla-marco"><table><tr><th>Nombre</th><th>Función</th><th>Email</th><th>Teléfono</th><th>Idioma</th><th>WhatsApp</th><th>Estado</th><th></th></tr>
        ${contactos.map(x => `<tr><td>${H(x.nombre)}</td><td>${FUNCION[x.funcion]}</td><td>${H(x.email || '—')}</td><td>${H(x.telefono || '—')}</td><td>${x.idioma}</td><td>${x.consentimientoWhatsapp ? '✓ Sí' : 'No'}</td>
          <td>${x.vinculoActivo ? '<span class="bdg ok">Activo</span>' : '<span class="bdg ne">Inactivo</span>'}</td>
          <td>${x.vinculoActivo ? `<button class="enlace sm" onclick="Vistas.clientes.inactivarContacto(${c.id}, ${x.id})">Inactivar</button>` : ''}</td></tr>`).join('')}</table></div>`;
    }
    if (pestana === 'facturas') cuerpo = Vistas.facturas.tabla(facturas, false);
    if (pestana === 'pagos') {
      const conc = DB.donde('conciliaciones', x => facturas.some(f => f.id === x.facturaId)).sort((a, b) => b.fecha.localeCompare(a.fecha));
      cuerpo = conc.length ? `<div class="tabla-marco"><table><tr><th>Fecha</th><th>Pago</th><th>Factura</th><th>Tipo</th><th class="n">Importe aplicado</th><th>Estado</th></tr>
        ${conc.map(x => { const p = DB.buscar('pagos', x.pagoId); const f = DB.buscar('facturas', x.facturaId);
          return `<tr><td>${Util.fmtFechaHora(x.fecha)}</td><td>${H(p.referenciaExterna)}</td><td><a href="#/facturas/${f.id}">${H(f.numero)}</a></td><td>${x.tipo.toLowerCase()}</td><td class="n">${Util.euros(x.importe)}</td>
          <td>${x.deshecha ? `<span class="bdg ne">Deshecha</span> <span class="sm mut">${H(x.motivoDeshacer || '')}</span>` : '<span class="bdg ok">Vigente</span>'}</td></tr>`; }).join('')}</table></div>` : '<p class="mut">Todavía no hay pagos.</p>';
    }
    if (pestana === 'incidencias') cuerpo = Vistas.cobros.tablaIncidencias(DB.donde('incidencias', i => i.clienteId === c.id));
    if (pestana === 'historial') cuerpo = this.historial(c, facturas);
    return `${cabecera(H(c.razonSocial), { ruta: `<a href="#/clientes">Clientes</a> › ${H(c.razonSocial)}`, acciones, estado: bdg('cliente', c.estado) })}
      <div class="rejilla g3" style="margin-bottom:14px">
        <div class="contador az" style="cursor:default"><div class="t">Total facturado</div><div class="v">${Util.euros(saldo.facturado)}</div></div>
        <div class="contador ve" style="cursor:default"><div class="t">Total cobrado</div><div class="v">${Util.euros(saldo.cobrado)}</div></div>
        <div class="contador ${saldo.pendiente ? 'ro' : 've'}" style="cursor:default"><div class="t">Pendiente de cobro</div><div class="v">${Util.euros(saldo.pendiente)}</div></div>
      </div>
      <div class="pestanas">${pestanas.map(([k, t]) => `<button class="${k === pestana ? 'activa' : ''}" onclick="Vistas.clientes.pestana(${c.id}, '${k}')">${t}</button>`).join('')}</div>
      ${cuerpo}`;
  },
  pestana(id, p) { App.estado.pestanaCliente = { ...App.estado.pestanaCliente, [id]: p }; App.render(); },
  contactoHtml(x, c) {
    const ultimo = DB.donde('envios', e => e.contactoId === x.id && e.canal === 'EMAIL').sort((a, b) => b.fechaEnvio.localeCompare(a.fechaEnvio))[0];
    return `<div style="padding:6px 0;border-bottom:1px solid #eef0f2"><b>${H(x.nombre)}</b> · ${FUNCION[x.funcion]}
      <div class="sm mut">${H(x.email || 'sin email')} · ${x.idioma} · WhatsApp ${x.consentimientoWhatsapp ? '✓' : '✗'}</div>
      ${ultimo?.resultado === 'FALLIDO' ? `<div class="msg-error">⚠ El último envío a este email rebotó · <button class="enlace sm" onclick="Vistas.clientes.dialogoEditarContacto(${c.id}, ${x.id})">Corregir</button></div>` : ''}</div>`;
  },
  historial(c, facturas) {
    const ev = [];
    ev.push([c.fechaAlta, 'Alta del cliente']);
    facturas.filter(f => f.numero).forEach(f => ev.push([f.fechaEmision, `Factura ${f.numero} (${TIPO_FACTURA[f.tipo].toLowerCase()}) por ${Util.euros(f.total)}`]));
    DB.donde('conciliaciones', x => !x.deshecha && facturas.some(f => f.id === x.facturaId)).forEach(x => ev.push([x.fecha.slice(0, 10), `Pago de ${Util.euros(x.importe)} aplicado a ${DB.buscar('facturas', x.facturaId).numero}`]));
    DB.donde('incidencias', i => i.clienteId === c.id).forEach(i => ev.push([i.fechaApertura, `Incidencia #${i.id} (${i.tipo.toLowerCase()}): ${i.motivo}`]));
    DB.donde('bajas', b => b.clienteId === c.id).forEach(b => ev.push([b.fechaSolicitud, `Baja solicitada (${b.origen === 'API' ? 'por la API' : 'manual'}) con fecha efectiva ${Util.fmtFecha(b.fechaEfectiva)}`]));
    DB.donde('revisiones', r => r.clienteId === c.id).forEach(r => ev.push([r.fechaDato || Util.hoy(), `Revisión de tarifa ${r.anio}: ${DB.buscar('rangos', r.rangoActualId).nombre} → ${DB.buscar('rangos', r.rangoPropuestoId).nombre} (${r.estado.toLowerCase().replace('_', ' ')})`]));
    DB.donde('auditoria', a => a.elemento.includes(c.razonSocial) && !a.accion.startsWith('Emitir')).forEach(a => ev.push([a.fecha.slice(0, 10), `${a.accion}${a.despues ? ': ' + a.despues : ''} · ${nombreUsuario(a.usuarioId)}`]));
    ev.sort((a, b) => b[0].localeCompare(a[0]));
    return `<div class="tabla-marco"><table><tr><th style="width:120px">Fecha</th><th>Qué pasó</th></tr>${ev.map(([f, t]) => `<tr><td>${Util.fmtFecha(f)}</td><td>${H(t)}</td></tr>`).join('')}</table></div>`;
  },

  /* ---------------- UI-06 ---------------- */
  formulario({ id }) {
    const c = id ? DB.buscar('clientes', id) : null;
    if (c) Sesion.exigirCliente(c.id);
    const d = c || { nombreComercial: '', razonSocial: '', idFiscal: '', direccion: '', pais: 'España', moneda: 'EUR', sector: '', responsableId: Sesion.usuario().id };
    if (!c && !App.estado.contactosNuevos) App.estado.contactosNuevos = [];
    const usuarios = DB.donde('usuarios', u => u.activo).map(u => [u.id, u.nombre]);
    const contactos = App.estado.contactosNuevos || [];
    return `${cabecera(c ? 'Editar cliente' : 'Nuevo cliente', { ruta: `<a href="#/clientes">Clientes</a> › ${c ? H(c.razonSocial) + ' › Editar' : 'Nuevo cliente'}` })}
      <div id="aviso-formulario"></div>
      <form onsubmit="Vistas.clientes.guardar(event, ${c ? c.id : 'null'})">
      <div class="${c ? '' : 'rejilla g2'}">
        <div class="tarjeta"><h3>Datos de la empresa</h3><div class="rejilla g2" style="gap:0 14px">
          ${campo('Nombre comercial', `<input type="text" name="nombreComercial" value="${H(d.nombreComercial)}">`, { obligatorio: true })}
          ${campo('Razón social', `<input type="text" name="razonSocial" value="${H(d.razonSocial)}">`, { obligatorio: true })}
          ${campo('Identificador fiscal', `<input type="text" name="idFiscal" value="${H(d.idFiscal)}" onblur="Vistas.clientes.comprobarDuplicado(this.value, ${c ? c.id : 'null'})">`, { obligatorio: true })}
          ${campo('País', `<input type="text" name="pais" value="${H(d.pais)}" list="paises">`, { obligatorio: true })}
          ${campo('Dirección fiscal', `<input type="text" name="direccion" value="${H(d.direccion)}">`, { obligatorio: true })}
          ${campo('Moneda', `<select name="moneda">${opciones([['EUR', 'EUR'], ['GBP', 'GBP'], ['USD', 'USD']], d.moneda)}</select>`, { obligatorio: true })}
          ${campo('Sector', `<input type="text" name="sector" value="${H(d.sector || '')}">`)}
          ${campo('Responsable interno', `<select name="responsableId">${opciones(usuarios, d.responsableId)}</select>`, { obligatorio: true })}
        </div><datalist id="paises"><option>España</option><option>Portugal</option><option>Francia</option><option>Reino Unido</option><option>Alemania</option></datalist></div>
        ${c ? '' : `<div class="tarjeta"><h3>Personas de contacto</h3>
          <div class="fila" style="margin-bottom:8px"><button type="button" class="btn s p" onclick="Vistas.clientes.dialogoContacto(null)">+ Nuevo contacto</button>
          <button type="button" class="btn s" onclick="Vistas.clientes.dialogoContacto(null, true)">🔍 Añadir contacto existente</button></div>
          ${contactos.length ? `<table><tr><th>Nombre</th><th>Función</th><th>Email / teléfono</th><th>Idioma</th><th>WhatsApp</th><th></th></tr>
            ${contactos.map((x, i) => `<tr><td>${H(x.nombre)}</td><td>${FUNCION[x.funcion]}</td><td>${H(x.email)}<br>${H(x.telefono || '')}</td><td>${x.idioma}</td><td>${x.consentimientoWhatsapp ? '✓ Sí' : 'No'}</td>
            <td><button type="button" class="enlace sm" onclick="Vistas.clientes.quitarContactoNuevo(${i})">Quitar</button></td></tr>`).join('')}</table>` : '<div class="aviso wa">Añade al menos un contacto de facturación: sin él no se pueden emitir facturas (RB-01).</div>'}
          <div class="ayuda">El consentimiento de WhatsApp lo marca el usuario cuando el contacto lo ha dado.</div></div>`}
      </div>
      <div class="pie-form"><a class="btn" href="${c ? `#/clientes/${c.id}` : '#/clientes'}" onclick="App.estado.contactosNuevos=null">Cancelar</a><button class="btn p">Guardar cliente</button></div>
      </form>`;
  },
  comprobarDuplicado(idFiscal, idActual) {
    const { existente } = ServicioClientes.validarCliente({ idFiscal }, idActual);
    App.marcarErrores({}, existente || null);
  },
  guardar(e, id) {
    e.preventDefault();
    const d = leerFormulario(e.target);
    if (id) {
      App.accion(() => ServicioClientes.actualizarCliente(DB.buscar('clientes', id), d), { ok: 'Cliente guardado', ir: `#/clientes/${id}` });
    } else {
      const contactos = App.estado.contactosNuevos || [];
      if (!contactos.some(x => x.funcion === 'FACTURACION') && !confirm('El cliente no tiene ningún contacto de facturación y no se le podrán emitir facturas. ¿Guardar igualmente?')) return;
      App.accion(() => ServicioClientes.crearCliente(d, contactos), { ok: 'Cliente guardado', ir: c => { App.estado.contactosNuevos = null; return `#/clientes/${c.id}`; } });
    }
  },
  reactivar(id) {
    App.accion(() => ServicioClientes.reactivar(DB.buscar('clientes', id)), { ok: 'Cliente reactivado: crea su nueva suscripción', ir: `#/clientes/${id}` });
  },
  dialogoContacto(clienteId, existente = false) {
    const formulario = existente
      ? campo('Contacto existente', `<select name="contactoId">${opciones(DB.donde('contactos', x => x.activo).map(x => [x.id, `${x.nombre} · ${x.email}`]), '', 'Elige un contacto')}</select>`, { obligatorio: true })
      : `<div class="rejilla g2" style="gap:0 12px">${campo('Nombre', '<input type="text" name="nombre">', { obligatorio: true })}${campo('Email', '<input type="email" name="email">', { obligatorio: true })}
         ${campo('Teléfono', '<input type="text" name="telefono" placeholder="+34 600 000 000">')}${campo('Idioma', `<select name="idioma">${opciones([['ES', 'Español'], ['EN', 'Inglés']], 'ES')}</select>`)}</div>
         <label class="check"><input type="checkbox" name="consentimientoWhatsapp"> El contacto ha dado su consentimiento para recibir WhatsApp</label>`;
    App.dialogo(`<h2>${existente ? 'Añadir contacto existente' : 'Nuevo contacto'}</h2><form onsubmit="Vistas.clientes.guardarContacto(event, ${clienteId})">
      ${formulario}${campo('Función en esta empresa', `<select name="funcion">${opciones(Object.entries(FUNCION), 'FACTURACION')}</select>`, { obligatorio: true })}
      <div class="pie-form"><button type="button" class="btn" onclick="App.cerrarDialogo()">Cancelar</button><button class="btn p">Añadir</button></div></form>`);
  },
  guardarContacto(e, clienteId) {
    e.preventDefault();
    const d = leerFormulario(e.target);
    if (d.contactoId) { const x = DB.buscar('contactos', d.contactoId); Object.assign(d, { nombre: x.nombre, email: x.email, telefono: x.telefono, idioma: x.idioma, consentimientoWhatsapp: x.consentimientoWhatsapp, contactoId: x.id }); }
    if (!d.nombre) return App.toast('Falta el nombre del contacto.', true);
    if (!Util.emailValido(d.email)) return App.toast('El email no es válido.', true);
    App.cerrarDialogo();
    if (clienteId === null) {
      const datos = leerFormulario(document.querySelector('form'));
      App.estado.contactosNuevos.push(d);
      App.render();
      Object.entries(datos).forEach(([k, v]) => { const el = document.querySelector(`[name="${k}"]`); if (el) el.value = v; });
    } else {
      App.accion(() => ServicioClientes.anadirContacto(DB.buscar('clientes', clienteId), d), { ok: 'Contacto añadido' });
    }
  },
  quitarContactoNuevo(i) {
    const datos = leerFormulario(document.querySelector('form'));
    App.estado.contactosNuevos.splice(i, 1);
    App.render();
    Object.entries(datos).forEach(([k, v]) => { const el = document.querySelector(`[name="${k}"]`); if (el) el.value = v; });
  },
  inactivarContacto(clienteId, contactoId) {
    const activosFact = ServicioClientes.contactosDe(clienteId).filter(x => x.vinculoActivo && x.funcion === 'FACTURACION');
    const este = ServicioClientes.contactosDe(clienteId).find(x => x.id === contactoId);
    if (este.funcion === 'FACTURACION' && activosFact.length === 1 && !confirm('Es el único contacto de facturación: el cliente no podrá recibir facturas. ¿Inactivarlo igualmente?')) return;
    App.accion(() => { este.cc.activo = false; Comun.auditar('Inactivar contacto', `${este.nombre} en ${nombreCliente(clienteId)}`); }, { ok: 'Contacto inactivado' });
  },
  dialogoEditarContacto(clienteId, contactoId) {
    const x = DB.buscar('contactos', contactoId);
    App.dialogo(`<h2>Corregir contacto · ${H(x.nombre)}</h2><form onsubmit="Vistas.clientes.guardarEdicionContacto(event, ${contactoId})">
      ${campo('Email', `<input type="email" name="email" value="${H(x.email)}">`, { obligatorio: true })}${campo('Teléfono', `<input type="text" name="telefono" value="${H(x.telefono || '')}">`)}
      <label class="check"><input type="checkbox" name="consentimientoWhatsapp" ${x.consentimientoWhatsapp ? 'checked' : ''}> Consentimiento para WhatsApp</label>
      <div class="pie-form"><button type="button" class="btn" onclick="App.cerrarDialogo()">Cancelar</button><button class="btn p">Guardar</button></div></form>`);
  },
  guardarEdicionContacto(e, contactoId) {
    e.preventDefault();
    const d = leerFormulario(e.target);
    if (!Util.emailValido(d.email)) return App.toast('El email no es válido.', true);
    App.cerrarDialogo();
    App.accion(() => { const x = DB.buscar('contactos', contactoId); const antes = x.email; Object.assign(x, d); Comun.auditar('Corregir contacto', x.nombre, antes, x.email); }, { ok: 'Contacto corregido. Ya puedes reenviar la factura.' });
  },

  /* ---------------- UI-07 ---------------- */
  importar() {
    const imp = App.estado.importacion || { paso: 1 };
    const pasos = ['1. Fichero', '2. Columnas', '3. Vista previa', '4. Resumen'];
    let cuerpo = '';
    if (imp.paso === 1) {
      cuerpo = `<div class="tarjeta" style="max-width:640px"><h3>Elige el fichero CSV</h3>
        <p class="mut sm">La primera fila debe tener los nombres de las columnas. Se aceptan ficheros separados por comas o por punto y coma.</p>
        <input type="file" accept=".csv,text/csv" onchange="Vistas.clientes.leerCSV(this.files[0])">
        <div class="ayuda" style="margin-top:10px">¿No tienes uno? <button class="enlace" onclick="Vistas.clientes.descargarEjemplo()">Descarga un CSV de ejemplo</button></div></div>`;
    }
    if (imp.paso === 2) {
      const campos = [['nombreComercial', 'Nombre comercial', true], ['razonSocial', 'Razón social', false], ['idFiscal', 'Identificador fiscal', true], ['pais', 'País', true],
        ['direccion', 'Dirección fiscal', true], ['sector', 'Sector', false], ['email', 'Email de facturación', true], ['telefono', 'Teléfono', false]];
      cuerpo = `<div class="tarjeta" style="max-width:700px"><h3>¿Qué columna del fichero corresponde a cada dato?</h3>
        <form onsubmit="Vistas.clientes.analizar(event)"><div class="rejilla g2" style="gap:0 14px">
        ${campos.map(([k, t, ob]) => campo(t, `<select name="${k}">${opciones(imp.cabecera.map((c, i) => [i, c]), imp.mapeo[k] ?? '', '— No está en el fichero —')}</select>`, { obligatorio: ob })).join('')}
        </div><div class="pie-form"><button type="button" class="btn" onclick="App.estado.importacion=null;App.render()">Cancelar importación</button><button class="btn p">Ver vista previa ›</button></div></form></div>`;
    }
    if (imp.paso === 3) {
      const filtro = imp.filtro || 'todas';
      const validas = imp.filas.filter(f => !f.error).length, errores = imp.filas.filter(f => f.error && !f.duplicado).length, dup = imp.filas.filter(f => f.duplicado).length;
      const mostrar = imp.filas.filter(f => filtro === 'todas' || (filtro === 'validas' && !f.error) || (filtro === 'errores' && f.error));
      cuerpo = `<div class="rejilla g4" style="margin-bottom:12px">
          <div class="contador az" style="cursor:default"><div class="t">Filas leídas</div><div class="v">${imp.filas.length}</div></div>
          <div class="contador ve" style="cursor:default"><div class="t">Válidas (se importarán)</div><div class="v">${validas}</div></div>
          <div class="contador ro" style="cursor:default"><div class="t">Con errores</div><div class="v">${errores}</div></div>
          <div class="contador am" style="cursor:default"><div class="t">Id. fiscal duplicado</div><div class="v">${dup}</div></div></div>
        <div class="fila" style="margin-bottom:6px"><b>${H(imp.nombre)}</b><span class="flex"></span>
          <select style="width:220px" onchange="App.estado.importacion.filtro=this.value;App.render()">${opciones([['todas', 'Mostrar: todas las filas'], ['validas', 'Solo válidas'], ['errores', 'Solo con problemas']], filtro)}</select></div>
        <div class="tabla-marco"><table><tr><th>Fila</th><th>Nombre comercial</th><th>Id. fiscal</th><th>País</th><th>Email</th><th>Resultado</th></tr>
        ${mostrar.map(f => `<tr class="${f.duplicado ? 'aviso' : f.error ? 'mal' : ''}"><td>${f.numero}</td><td>${H(f.nombreComercial)}</td><td>${H(f.idFiscal || '—')}</td><td>${H(f.pais)}</td><td>${H(f.email)}</td>
          <td>${f.duplicado ? `<span class="bdg wa">Duplicada</span> ${H(f.error)}` : f.error ? `<span class="bdg er">Error</span> ${H(f.error)}` : '<span class="bdg ok">Válida</span>'}</td></tr>`).join('')}</table></div>
        <div class="aviso in" style="margin-top:12px">ℹ Solo se importarán las filas válidas. Las filas con errores o duplicadas aparecerán en el resumen con su motivo para que puedas corregirlas.</div>
        <div class="pie-form"><button class="btn" onclick="App.estado.importacion.paso=2;App.render()">‹ Volver a columnas</button><button class="btn" onclick="App.estado.importacion=null;App.render()">Cancelar importación</button>
          <button class="btn p" ${validas ? '' : 'disabled'} onclick="Vistas.clientes.confirmarImportacion()">Importar ${validas} filas válidas</button></div>`;
    }
    if (imp.paso === 4) {
      const rechazadas = imp.filas.filter(f => f.error);
      cuerpo = `<div class="aviso ok">✓ Importación terminada: <b>${imp.filas.length - rechazadas.length}</b> clientes creados y <b>${rechazadas.length}</b> filas rechazadas.</div>
        ${rechazadas.length ? `<div class="tarjeta"><h3>Filas rechazadas</h3><table><tr><th>Fila</th><th>Nombre</th><th>Motivo</th></tr>${rechazadas.map(f => `<tr><td>${f.numero}</td><td>${H(f.nombreComercial)}</td><td>${H(f.error)}</td></tr>`).join('')}</table>
          <div class="pie-form"><button class="btn" onclick="Vistas.clientes.descargarRechazadas()">Descargar filas rechazadas</button></div></div>` : ''}
        <div class="pie-form"><button class="btn p" onclick="App.estado.importacion=null;App.ir('#/clientes')">Ir al listado de clientes</button></div>`;
    }
    return `${cabecera('Importar clientes desde CSV', { ruta: '<a href="#/clientes">Clientes</a> › Importar' })}
      <div class="pasos">${pasos.map((t, i) => `<span class="${i + 1 < imp.paso ? 'hecho' : i + 1 === imp.paso ? 'actual' : ''}">${t}${i + 1 < imp.paso ? ' ✓' : ''}</span>`).join('')}</div>${cuerpo}`;
  },
  leerCSV(fichero) {
    if (!fichero) return;
    const lector = new FileReader();
    lector.onload = () => {
      const texto = String(lector.result);
      const primera = texto.split(/\r?\n/)[0] || '';
      if (!primera.includes(';') && !primera.includes(',')) return App.toast('El fichero no es un CSV válido: no tiene columnas separadas por comas o por punto y coma.', true);
      const cabecera = primera.split(primera.includes(';') ? ';' : ',').map(s => s.trim());
      const busca = palabras => { const i = cabecera.findIndex(c => palabras.some(p => Util.normalizar(c).includes(p))); return i >= 0 ? String(i) : ''; };
      const mapeo = { nombreComercial: busca(['nombre', 'comercial']), razonSocial: busca(['razon']), idFiscal: busca(['nif', 'cif', 'fiscal', 'vat']), pais: busca(['pais', 'country']),
        direccion: busca(['direcc', 'address']), sector: busca(['sector']), email: busca(['email', 'correo']), telefono: busca(['tel', 'phone']) };
      App.estado.importacion = { paso: 2, nombre: fichero.name, texto, cabecera, mapeo };
      App.render();
    };
    lector.readAsText(fichero, 'utf-8');
  },
  analizar(e) {
    e.preventDefault();
    const imp = App.estado.importacion;
    imp.mapeo = leerFormulario(e.target);
    if (['nombreComercial', 'idFiscal', 'pais', 'direccion', 'email'].some(k => imp.mapeo[k] === '')) return App.toast('Relaciona todos los campos obligatorios (*).', true);
    imp.filas = ServicioClientes.analizarCSV(imp.texto, imp.mapeo).filas;
    imp.paso = 3;
    App.render();
  },
  confirmarImportacion() {
    const imp = App.estado.importacion;
    App.accion(() => { ServicioClientes.importarCSV(imp.nombre, imp.filas); imp.paso = 4; }, { ok: 'Importación terminada' });
  },
  descargarEjemplo() {
    Util.descargar('clientes_ejemplo.csv', 'Nombre comercial;Razón social;NIF;País;Dirección;Sector;Email;Teléfono\n'
      + 'Café Plaza;Café Plaza S.L.;B20202020;España;Plaza Mayor 1, 28012 Madrid;Hostelería;cafe@plaza.es;+34 633 111 222\n'
      + 'Óptica Visión;Óptica Visión S.L.;;España;C/ Sol 3, 41001 Sevilla;Comercio;info@opticavision.es;\n'
      + 'Talleres Norte;Talleres Norte S.L.;B12345678;España;C/ Mayor 12, 33001 Oviedo;Industria;facturacion@talleresnorte.es;\n'
      + 'Northwind;Northwind GmbH;DE811111111;Alemania;Hauptstraße 5, 10115 Berlin;Logística;billing@northwind;\n'
      + 'Librería Atenea;Librería Atenea S.L.;B30303030;España;C/ Real 22, 15003 A Coruña;Comercio;compras@libreriaatenea.es;+34 644 555 666\n');
  },
  descargarRechazadas() {
    const imp = App.estado.importacion;
    Util.descargar('filas_rechazadas.csv', 'Fila;Nombre;Id. fiscal;Motivo\n' + imp.filas.filter(f => f.error).map(f => [f.numero, f.nombreComercial, f.idFiscal, f.error].join(';')).join('\n'));
  },

  /* ---------------- UI-08 ---------------- */
  suscripcion({ id }) {
    const c = DB.buscar('clientes', id);
    Sesion.exigirCliente(c.id);
    const v = App.estado.altaSus?.clienteId === c.id ? App.estado.altaSus : { clienteId: c.id, fechaInicio: Util.hoy(), rangoId: 2, plazo: 'general', plazoDias: 30, excepcion: '' };
    App.estado.altaSus = v;
    const rango = DB.buscar('rangos', v.rangoId);
    const pr = ServicioClientes.calcularProrrateo(v.fechaInicio, rango.precio);
    const empiezaDia1 = v.fechaInicio.endsWith('-01');
    const iva = Math.round(pr.importe * 21 / 100);
    const faltan = ServicioClientes.datosFiscalesQueFaltan(c);
    return `${cabecera('Nueva suscripción', { ruta: `<a href="#/clientes">Clientes</a> › <a href="#/clientes/${c.id}">${H(c.razonSocial)}</a> › Suscripción`, estado: v.fechaInicio > Util.hoy() ? bdg('cliente', 'PENDIENTE_ACTIVACION') : '' })}
      <form onsubmit="Vistas.clientes.confirmarAlta(event, ${c.id})" oninput="Vistas.clientes.cambioAlta(this)">
      <div class="lado" style="grid-template-columns:1fr 380px">
        <div class="tarjeta"><h3>Condiciones</h3>
          <div class="rejilla g2" style="gap:0 14px">
            ${campo('Fecha de inicio', `<input type="date" name="fechaInicio" value="${v.fechaInicio}" min="${Util.hoy()}">`, { obligatorio: true })}
            ${campo('Rango de tarifa', `<select name="rangoId">${opciones(DB.tabla('rangos').map(r => [r.id, `${r.nombre} · ${Util.euros(r.precio)}/mes`]), v.rangoId)}</select>`, { obligatorio: true, ayuda: 'Según la facturación anual del cliente (RB-02).' })}
          </div>
          <div class="campo"><label>Condiciones de pago <i>*</i></label><div class="fila">
            <label class="check"><input type="radio" name="plazo" value="general" ${v.plazo === 'general' ? 'checked' : ''}> General: ${DB.parametro('plazo_pago_dias')} días naturales</label>
            <label class="check"><input type="radio" name="plazo" value="pactado" ${v.plazo === 'pactado' ? 'checked' : ''}> Pactadas con el cliente:</label>
            <input type="number" name="plazoDias" value="${v.plazoDias}" min="1" style="width:80px"> días</div>
            <div class="ayuda">Las condiciones pactadas se aplican a este cliente por encima de las generales.</div></div>
          <div class="campo"><label>Excepción comercial (opcional)</label><div class="fila">
            <select name="excepcion" style="width:220px">${opciones([['DESCUENTO', 'Descuento temporal (%)'], ['MESES_GRATIS', 'Meses gratuitos'], ['PRECIO_PACTADO', 'Precio pactado (€)']], v.excepcion, 'Ninguna')}</select>
            ${v.excepcion ? `<input type="text" name="valorExcepcion" placeholder="${v.excepcion === 'DESCUENTO' ? '% de descuento' : v.excepcion === 'PRECIO_PACTADO' ? 'Precio mensual' : '—'}" value="${H(v.valorExcepcion || '')}" style="width:130px" ${v.excepcion === 'MESES_GRATIS' ? 'disabled' : ''}>
              <input type="date" name="hastaExcepcion" value="${H(v.hastaExcepcion || '')}" style="width:160px" title="Hasta">` : ''}</div>
            <div class="ayuda">Necesita la aprobación de un administrador. Hasta entonces se factura la tarifa normal.</div></div>
          ${v.fechaInicio > Util.hoy() ? `<div class="aviso in">ℹ La fecha de inicio es futura. El cliente quedará <b>pendiente de activación</b> hasta el ${Util.fmtFecha(v.fechaInicio)} y no se generará ninguna factura antes de esa fecha.</div>` : ''}
          ${faltan.length ? `<div class="aviso er">⚠ No se puede activar la suscripción: al cliente le falta <b>${faltan.join(', ')}</b>. <a href="#/clientes/${c.id}/editar">Completar datos del cliente</a></div>`
            : '<div class="aviso ok">✓ El cliente tiene todos los datos fiscales obligatorios.</div>'}
        </div>
        <div class="tarjeta" style="background:#f7fbf7"><h3>Importe del primer mes ${empiezaDia1 ? '' : '(prorrateo)'}</h3>
          <table><tr><td class="mut">Tarifa mensual</td><td class="n">${Util.euros(rango.precio)}</td></tr>
          ${empiezaDia1 ? '<tr><td class="mut">Empieza el día 1: mes completo</td><td class="n"></td></tr>' : `<tr><td class="mut">Días facturados (del ${Number(v.fechaInicio.slice(8))} al ${pr.diasMes}, incluido el de alta)</td><td class="n">${pr.dias} de ${pr.diasMes}</td></tr>
          <tr><td class="mut">${Util.euros(rango.precio).replace(' €', '')} € × ${pr.dias} / ${pr.diasMes}</td><td class="n b">${Util.euros(pr.importe)}</td></tr>`}
          <tr><td class="mut">IVA 21 %</td><td class="n">${Util.euros(iva)}</td></tr>
          <tr><td class="b">Total ${empiezaDia1 ? 'primera factura' : 'factura proporcional'}</td><td class="n b">${Util.euros(pr.importe + iva)}</td></tr></table>
          <div class="ayuda" style="margin-top:8px">Se emitirá el ${Util.fmtFecha(v.fechaInicio)}. Desde el ${Util.fmtFecha(Util.primeroMesSiguiente(v.fechaInicio))} se emitirá la factura mensual completa cada día 1.</div>
        </div>
      </div>
      <div class="pie-form"><a class="btn" href="#/clientes/${c.id}" onclick="App.estado.altaSus=null">Cancelar</a><button class="btn p" ${faltan.length ? 'disabled' : ''}>Confirmar alta</button></div>
      </form>`;
  },
  cambioAlta(form) {
    const d = leerFormulario(form);
    const v = App.estado.altaSus;
    const antes = JSON.stringify([v.fechaInicio, v.rangoId, v.excepcion]);
    Object.assign(v, { fechaInicio: d.fechaInicio || v.fechaInicio, rangoId: Number(d.rangoId), plazo: d.plazo, plazoDias: d.plazoDias, excepcion: d.excepcion, valorExcepcion: d.valorExcepcion, hastaExcepcion: d.hastaExcepcion });
    if (antes !== JSON.stringify([v.fechaInicio, v.rangoId, v.excepcion])) { const foco = document.activeElement?.name; App.render(); if (foco) document.querySelector(`[name="${foco}"]`)?.focus(); }
  },
  confirmarAlta(e, id) {
    e.preventDefault();
    const v = App.estado.altaSus;
    let excepcion = null;
    if (v.excepcion) {
      const valor = v.excepcion === 'DESCUENTO' ? Number(v.valorExcepcion) : v.excepcion === 'PRECIO_PACTADO' ? Util.aCentimos(v.valorExcepcion) : 0;
      if (v.excepcion !== 'MESES_GRATIS' && !(valor > 0)) return App.toast('Indica el valor de la excepción comercial.', true);
      excepcion = { tipo: v.excepcion, valor, hasta: v.hastaExcepcion, motivo: 'Excepción comercial pactada en el alta' };
    }
    App.accion(() => ServicioClientes.confirmarAlta(DB.buscar('clientes', id), { fechaInicio: v.fechaInicio, rangoId: v.rangoId, plazoPactado: v.plazo === 'pactado' ? v.plazoDias : null, excepcion }),
      { ok: r => r.pendiente ? `Cliente pendiente de activación hasta el ${Util.fmtFecha(v.fechaInicio)}` : `Suscripción activada y factura ${r.factura.numero} emitida`, ir: () => { App.estado.altaSus = null; return `#/clientes/${id}`; } });
  },

  /* ---------------- UI-09, UI-10 y excepción comercial ---------------- */
  dialogoPausa(id) {
    const c = DB.buscar('clientes', id);
    App.dialogo(`<h2>Pausar suscripción · ${H(c.razonSocial)}</h2><form onsubmit="Vistas.clientes.pausar(event, ${id})">
      ${campo('Motivo', '<input type="text" name="motivo">', { obligatorio: true })}
      <div class="rejilla g2" style="gap:0 12px">${campo('Inicio de la pausa', `<input type="date" name="inicio" value="${Util.hoy()}">`, { obligatorio: true })}${campo('Reactivación prevista', '<input type="date" name="reactivacion">', { obligatorio: true })}</div>
      <div class="aviso in">ℹ Durante la pausa no se generan facturas nuevas. Las facturas ya emitidas siguen su proceso de cobro. El día de la reactivación prevista se avisará a ${H(nombreUsuario(c.responsableId))} para que la confirme.</div>
      <div class="pie-form"><button type="button" class="btn" onclick="App.cerrarDialogo()">Cancelar</button><button class="btn p">Pausar suscripción</button></div></form>`);
  },
  pausar(e, id) {
    e.preventDefault();
    const d = leerFormulario(e.target);
    try { ServicioClientes.pausarSuscripcion(DB.buscar('clientes', id), d); } catch (err) { return App.toast(err.message, true); }
    DB.guardar();
    App.cerrarDialogo();
    App.toast(`Suscripción pausada hasta el ${Util.fmtFecha(d.reactivacion)}`);
    App.render();
  },
  dialogoBaja(id) {
    const c = DB.buscar('clientes', id);
    const pend = ServicioClientes.facturasPendientes(c.id);
    const importe = pend.reduce((s, f) => s + ServicioFacturacion.pendiente(f), 0);
    App.dialogo(`<h2>Solicitar baja · ${H(c.razonSocial)}</h2><form onsubmit="Vistas.clientes.baja(event, ${id})">
      <div class="rejilla g2" style="gap:0 12px">${campo('Fecha efectiva de la baja', `<input type="date" name="fecha" min="${Util.hoy()}" value="${Util.finDeMes(Util.hoy())}">`, { obligatorio: true })}
      ${campo('Origen', '<select disabled><option>Manual (registrada por el usuario)</option></select>')}</div>
      ${pend.length ? `<div class="aviso wa"><b>El cliente tiene ${pend.length} factura${pend.length > 1 ? 's' : ''} pendiente${pend.length > 1 ? 's' : ''} de cobro (${Util.euros(importe)}).</b><br>La baja se registrará igualmente. Estas facturas se seguirán reclamando con sus recordatorios hasta que se paguen.</div>` : ''}
      <div class="tarjeta" style="background:#f7fbf7"><h3>Qué va a pasar</h3><div class="sm" style="line-height:1.7">• Hasta la fecha efectiva el cliente queda en estado <b>Baja solicitada</b>.<br>
        • Desde esa fecha se cierra la suscripción y no se generan más facturas recurrentes.<br>• La ficha, los contactos y el historial se conservan. No se borra ningún dato.<br>• Si vuelve, se podrá reactivar desde su misma ficha.</div></div>
      <div class="pie-form"><button type="button" class="btn" onclick="App.cerrarDialogo()">Cancelar</button><button class="btn dp">Confirmar baja</button></div></form>`);
  },
  baja(e, id) {
    e.preventDefault();
    const d = leerFormulario(e.target);
    try { ServicioClientes.solicitarBaja(DB.buscar('clientes', id), d.fecha); } catch (err) { return App.toast(err.message, true); }
    DB.guardar();
    App.cerrarDialogo();
    App.toast('Baja registrada');
    App.render();
  },
  dialogoExcepcion(id) {
    App.dialogo(`<h2>Pedir excepción comercial</h2><form onsubmit="Vistas.clientes.excepcion(event, ${id})">
      ${campo('Tipo', `<select name="tipo">${opciones([['DESCUENTO', 'Descuento temporal (%)'], ['MESES_GRATIS', 'Meses gratuitos'], ['PRECIO_PACTADO', 'Precio pactado (€)']], 'DESCUENTO')}</select>`, { obligatorio: true })}
      <div class="rejilla g3" style="gap:0 12px">${campo('Valor', '<input type="text" name="valor" placeholder="10">')}${campo('Desde', `<input type="date" name="desde" value="${Util.primeroMesSiguiente(Util.hoy())}">`, { obligatorio: true })}${campo('Hasta', '<input type="date" name="hasta">')}</div>
      ${campo('Motivo para el aprobador', '<input type="text" name="motivo">', { obligatorio: true })}
      <div class="aviso in">ℹ Se aplicará cuando la apruebe un administrador.</div>
      <div class="pie-form"><button type="button" class="btn" onclick="App.cerrarDialogo()">Cancelar</button><button class="btn p">Enviar a aprobación</button></div></form>`);
  },
  excepcion(e, id) {
    e.preventDefault();
    const d = leerFormulario(e.target);
    const valor = d.tipo === 'DESCUENTO' ? Number(d.valor) : d.tipo === 'PRECIO_PACTADO' ? Util.aCentimos(d.valor) : 0;
    if (d.tipo !== 'MESES_GRATIS' && !(valor > 0)) return App.toast('Indica el valor de la excepción.', true);
    if (!d.motivo) return App.toast('Escribe el motivo para el aprobador.', true);
    App.cerrarDialogo();
    App.accion(() => {
      const s = ServicioClientes.suscripcionVigente(Number(id));
      const ex = DB.insertar('excepciones', { suscripcionId: s.id, tipo: d.tipo, valor, desde: d.desde, hasta: d.hasta || null, estado: 'PENDIENTE' });
      ServicioAprobaciones.solicitar('EXCEPCION', 0, d.motivo, new AplicarExcepcion(ex.id));
    }, { ok: 'Excepción enviada a aprobación' });
  },
};
