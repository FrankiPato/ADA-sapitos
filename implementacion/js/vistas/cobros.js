/* UI-16 Pagos pendientes de asociar (CU-14) y UI-17 Incidencias, disputas y aplazamientos (CU-15) */
'use strict';

Vistas.cobros = {
  /* ---------------- UI-16 ---------------- */
  pagos() {
    const visibles = p => Sesion.esAdmin() || !p.referenciaCliente || !!DB.primero('facturas', f => f.numero === p.referenciaCliente && Sesion.puedeGestionar(f.clienteId));
    const pendientes = DB.donde('pagos', p => p.estado !== 'ASOCIADO' && visibles(p)).sort((a, b) => b.fechaPago.localeCompare(a.fechaPago));
    const selId = App.estado.pagoSel && pendientes.some(p => p.id === App.estado.pagoSel) ? App.estado.pagoSel : pendientes[0]?.id;
    const p = selId ? DB.buscar('pagos', selId) : null;
    const recientes = DB.donde('conciliaciones', c => !c.deshecha && c.tipo !== 'TRASLADO' && Sesion.puedeGestionar(DB.buscar('facturas', c.facturaId).clienteId))
      .sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 6);
    let detalle = '<div class="aviso ok">✓ No hay pagos pendientes de asociar.</div>';
    if (p) {
      const restante = p.importe - ServicioCobros.aplicadoDelPago(p);
      const candidatas = ServicioCobros.candidatas(p).slice(0, 8);
      const aplicado = DB.donde('conciliaciones', c => c.pagoId === p.id && !c.deshecha);
      detalle = `<div class="tarjeta"><h3>Pago ${H(p.referenciaExterna)} · ${Util.euros(p.importe)} · recibido el ${Util.fmtFecha(p.fechaPago)}</h3>
        <div class="sm mut" style="margin-bottom:8px">Ordenante: ${H(p.ordenante || '—')} · Concepto: «${H(p.concepto || '—')}» · ${p.referenciaCliente ? `Referencia: ${H(p.referenciaCliente)}` : 'Sin referencia de factura'}</div>
        ${aplicado.length ? `<div class="aviso wa">Ya aplicado ${Util.euros(p.importe - restante)} a ${aplicado.map(c => H(DB.buscar('facturas', c.facturaId).numero)).join(', ')}. Queda por aplicar ${Util.euros(restante)}.</div>` : ''}
        ${restante > 0 ? `<b class="sm">Facturas candidatas</b>
        ${candidatas.length ? `<div class="tabla-marco" style="margin-top:6px"><table><tr><th></th><th>Factura</th><th>Cliente</th><th>Vencimiento</th><th class="n">Pendiente</th><th>Coincidencia</th></tr>
          ${candidatas.map((x, i) => `<tr><td><input type="radio" name="candidata" value="${x.f.id}" ${i === 0 ? 'checked' : ''}></td><td><a href="#/facturas/${x.f.id}">${H(x.f.numero)}</a></td><td>${H(x.cliente.razonSocial)}</td>
            <td>${Util.fmtFecha(x.f.fechaVencimiento)}</td><td class="n">${Util.euros(x.pendiente)}</td><td>${x.coincidencia}</td></tr>`).join('')}</table></div>` : '<p class="mut">No hay facturas pendientes de tus clientes.</p>'}
        <div style="margin-top:10px">${campo('Motivo de la asociación', '<input type="text" id="motivo-asociar" placeholder="Por ejemplo: el cliente confirma por email que es el pago de este mes">', { obligatorio: true })}</div>
        <div class="aviso in">ℹ Al asociar, la factura pasa a Pagada si el pago cubre todo lo pendiente. Si no lo cubre, queda con diferencia de importe.</div>
        <div class="pie-form"><button class="btn" onclick="App.toast('El pago sigue pendiente')">Dejar pendiente</button><button class="btn p" ${candidatas.length ? '' : 'disabled'} onclick="Vistas.cobros.asociar(${p.id})">Asociar a la factura elegida</button></div>` : ''}
      </div>`;
    }
    return `${cabecera('Pagos pendientes', { ruta: 'Pagos pendientes de asociar y diferencias de importe' })}
      <div class="lado" style="grid-template-columns:440px 1fr">
        <div>${pendientes.length ? `<div class="tabla-marco"><table><tr><th>Fecha</th><th>Ordenante / ref.</th><th class="n">Importe</th><th>Estado</th></tr>
          ${pendientes.map(x => `<tr class="clic ${x.id === selId ? 'sel' : ''}" onclick="App.estado.pagoSel=${x.id};App.render()"><td>${Util.fmtFecha(x.fechaPago)}</td>
            <td>${H(x.ordenante || '—')}<div class="sm mut">${H(x.referenciaCliente || x.referenciaExterna)}</div></td><td class="n">${Util.euros(x.importe)}</td><td>${bdg('pago', x.estado)}</td></tr>`).join('')}</table></div>` : ''}
          <div class="tarjeta" style="margin-top:14px"><h3>Asociaciones recientes</h3>
            ${recientes.length ? `<table>${recientes.map(c => `<tr><td class="sm">${H(DB.buscar('facturas', c.facturaId).numero)} ← ${H(DB.buscar('pagos', c.pagoId).referenciaExterna.slice(0, 10))}…<div class="mut">${c.tipo === 'MANUAL' ? 'manual' : 'automática'} · ${Util.fmtFechaHora(c.fecha)}</div></td>
              <td class="n">${Util.euros(c.importe)}</td><td><button class="enlace sm" onclick="Vistas.cobros.dialogoDeshacer(${c.id})">Deshacer</button></td></tr>`).join('')}</table>` : '<p class="mut sm">Ninguna.</p>'}
            <div class="ayuda">Deshacer pide un motivo y no borra nada: queda registrado quién y por qué.</div></div></div>
        ${detalle}
      </div>`;
  },
  asociar(pagoId) {
    const facturaId = Number(document.querySelector('input[name=candidata]:checked')?.value);
    const motivo = document.getElementById('motivo-asociar').value;
    if (!facturaId) return App.toast('Elige una factura.', true);
    App.accion(() => ServicioCobros.asociarPago(DB.buscar('pagos', pagoId), DB.buscar('facturas', facturaId), motivo),
      { ok: () => { const f = DB.buscar('facturas', facturaId); return f.estado === 'PAGADA' ? `Pago asociado: ${f.numero} queda pagada` : `Pago asociado: ${f.numero} queda con diferencia de importe`; } });
  },
  dialogoDeshacer(id) {
    App.dialogo(`<h2>Deshacer asociación</h2>${campo('Motivo', '<input type="text" id="motivo-deshacer">', { obligatorio: true })}
      <div class="aviso in">ℹ El pago volverá a quedar pendiente y la factura recuperará su importe pendiente.</div>
      <div class="pie-form"><button class="btn" onclick="App.cerrarDialogo()">Cancelar</button><button class="btn p" onclick="Vistas.cobros.deshacer(${id})">Deshacer</button></div>`);
  },
  deshacer(id) {
    const motivo = document.getElementById('motivo-deshacer').value;
    if (!motivo.trim()) return App.toast('Escribe el motivo.', true);
    App.cerrarDialogo();
    App.accion(() => ServicioCobros.deshacerAsociacion(DB.buscar('conciliaciones', id), motivo), { ok: 'Asociación deshecha' });
  },

  /* ---------------- UI-17 ---------------- */
  tablaIncidencias(lista) {
    if (!lista.length) return '<p class="mut">No hay incidencias.</p>';
    return `<div class="tabla-marco"><table><tr><th>#</th><th>Cliente</th><th>Tipo</th><th>Motivo</th><th>Facturas</th><th>Revisión / reanudación</th><th>Estado</th></tr>
      ${lista.sort((a, b) => b.id - a.id).map(i => `<tr class="clic" onclick="App.ir('#/incidencias/${i.id}')"><td>${i.id}</td><td>${H(nombreCliente(i.clienteId))}</td><td>${i.tipo.charAt(0) + i.tipo.slice(1).toLowerCase()}</td>
        <td class="sm">${H(i.motivo)}</td><td class="sm">${DB.donde('incidenciaFacturas', x => x.incidenciaId === i.id).map(x => H(DB.buscar('facturas', x.facturaId).numero)).join(', ') || '—'}</td>
        <td>${Util.fmtFecha(i.fechaReanudacion || i.fechaRevision)}</td><td>${bdg('incidencia', i.estado)}</td></tr>`).join('')}</table></div>`;
  },
  incidencias() {
    const solo = App.estado.incAbiertas !== false;
    const lista = DB.donde('incidencias', i => Sesion.puedeGestionar(i.clienteId) && (!solo || i.estado === 'ABIERTA'));
    return `${cabecera('Incidencias', { acciones: '<button class="btn p" onclick="Vistas.cobros.dialogoIncidencia(null)">+ Nueva incidencia</button>' })}
      <div class="fila" style="margin-bottom:10px"><label class="check"><input type="checkbox" ${solo ? 'checked' : ''} onchange="App.estado.incAbiertas=this.checked;App.render()"> Mostrar solo las abiertas</label></div>
      ${this.tablaIncidencias(lista)}`;
  },
  incidencia({ id }) {
    const i = DB.buscar('incidencias', id);
    Sesion.exigirCliente(i.clienteId);
    const facturas = DB.donde('incidenciaFacturas', x => x.incidenciaId === i.id).map(x => DB.buscar('facturas', x.facturaId));
    const comentarios = DB.donde('comentarios', c => c.incidenciaId === i.id);
    const abierta = i.estado === 'ABIERTA';
    return `${cabecera(`Incidencia #${i.id} · ${i.tipo.charAt(0) + i.tipo.slice(1).toLowerCase()}`, { ruta: '<a href="#/incidencias">Incidencias</a> › #' + i.id, estado: bdg('incidencia', i.estado),
        acciones: abierta ? `<button class="btn" onclick="Vistas.cobros.dialogoReasignar(${i.id})">Reasignar</button>` : '' })}
      <div class="lado" style="grid-template-columns:1fr 380px">
        <div><div class="tarjeta" style="margin-bottom:12px"><table>
          <tr><td class="mut">Cliente</td><td><a href="#/clientes/${i.clienteId}">${H(nombreCliente(i.clienteId))}</a></td></tr>
          <tr><td class="mut">Facturas</td><td>${facturas.map(f => `<a href="#/facturas/${f.id}">${H(f.numero)}</a> ${bdg('factura', f.estado)}`).join('<br>') || '—'}</td></tr>
          <tr><td class="mut">Motivo</td><td>${H(i.motivo)}</td></tr><tr><td class="mut">Responsable</td><td>${H(nombreUsuario(i.responsableId))}</td></tr>
          <tr><td class="mut">Recordatorios</td><td>${i.tipo === 'INCIDENCIA' ? 'No se pausan' : abierta ? `⏸ Pausados · ${i.tipo === 'APLAZAMIENTO' ? `se reanudan el ${Util.fmtFecha(i.fechaReanudacion)}` : `revisión el ${Util.fmtFecha(i.fechaRevision)}`}` : 'Reanudados'}</td></tr>
          ${i.resolucion ? `<tr><td class="mut">Resolución</td><td>${H(i.resolucion)}</td></tr>` : ''}</table></div>
          <div class="tarjeta"><h3>Comentarios internos</h3>
            ${comentarios.map(c => `<div style="padding:7px 0;border-bottom:1px solid #eef0f2"><b>${H(nombreUsuario(c.usuarioId))}</b> <span class="mut sm">${Util.fmtFechaHora(c.fecha)}</span><br>${H(c.texto)}</div>`).join('') || '<p class="mut sm">Todavía no hay comentarios.</p>'}
            ${abierta ? `<textarea id="nuevo-comentario" placeholder="Escribe un comentario…" style="margin-top:8px"></textarea><div class="pie-form" style="margin-top:6px"><button class="btn s p" onclick="Vistas.cobros.comentar(${i.id})">Añadir comentario</button></div>` : ''}</div></div>
        ${abierta ? `<div class="tarjeta"><h3>Cerrar incidencia</h3>${campo('Resolución', '<textarea id="resolucion"></textarea>', { obligatorio: true })}
          ${i.tipo !== 'INCIDENCIA' ? '<label class="check"><input type="checkbox" id="reanudar" checked> Reanudar los recordatorios de la factura</label>' : ''}
          <div class="pie-form"><button class="btn p" onclick="Vistas.cobros.cerrar(${i.id})">Cerrar incidencia</button></div>
          ${facturas.length && i.tipo === 'DISPUTA' ? `<div class="aviso in" style="margin-top:10px">ℹ Si el cliente tiene razón, corrige la factura con una <a href="#/facturas/${facturas[0].id}/rectificar">rectificativa</a>.</div>` : ''}</div>` : '<div></div>'}
      </div>`;
  },
  comentar(id) {
    App.accion(() => ServicioCobros.comentar(DB.buscar('incidencias', id), document.getElementById('nuevo-comentario').value), { ok: 'Comentario añadido' });
  },
  cerrar(id) {
    const resolucion = document.getElementById('resolucion').value;
    const reanudar = document.getElementById('reanudar')?.checked ?? false;
    App.accion(() => ServicioCobros.cerrarIncidencia(DB.buscar('incidencias', id), resolucion, reanudar), { ok: 'Incidencia cerrada' });
  },
  dialogoReasignar(id) {
    App.dialogo(`<h2>Reasignar incidencia</h2>${campo('Nuevo responsable', `<select id="nuevo-resp">${opciones(DB.donde('usuarios', u => u.activo).map(u => [u.id, u.nombre]), DB.buscar('incidencias', id).responsableId)}</select>`)}
      <div class="pie-form"><button class="btn" onclick="App.cerrarDialogo()">Cancelar</button><button class="btn p" onclick="Vistas.cobros.reasignar(${id})">Guardar</button></div>`);
  },
  reasignar(id) {
    const u = Number(document.getElementById('nuevo-resp').value);
    App.cerrarDialogo();
    App.accion(() => { const i = DB.buscar('incidencias', id); i.responsableId = u; Comun.notificar(u, 'INCIDENCIA', `Te han asignado la incidencia #${id}`, `#/incidencias/${id}`); Comun.auditar('Reasignar incidencia', `Incidencia #${id}`, null, nombreUsuario(u)); }, { ok: 'Incidencia reasignada' });
  },
  /** Abrir incidencia / Marcar en disputa / Aplazamiento */
  dialogoIncidencia(clienteId, tipo = 'INCIDENCIA', facturaId = null) {
    const clientes = Sesion.clientesVisibles().filter(c => c.estado !== 'INACTIVO');
    const cid = clienteId || clientes[0]?.id;
    const pendientes = cid ? ServicioClientes.facturasPendientes(cid) : [];
    const titulos = { INCIDENCIA: 'Abrir incidencia', DISPUTA: 'Marcar en disputa', APLAZAMIENTO: 'Registrar aplazamiento' };
    App.dialogo(`<h2>${titulos[tipo]}</h2><form onsubmit="Vistas.cobros.guardarIncidencia(event)">
      ${clienteId ? `<input type="hidden" name="clienteId" value="${cid}"><p class="mut">${H(nombreCliente(cid))}</p>` : campo('Cliente', `<select name="clienteId" onchange="Vistas.cobros.dialogoIncidencia(Number(this.value), '${tipo}')">${opciones(clientes.map(c => [c.id, c.razonSocial]), cid)}</select>`)}
      ${campo('Tipo', `<select name="tipo" onchange="Vistas.cobros.dialogoIncidencia(${cid}, this.value, ${facturaId})">${opciones([['INCIDENCIA', 'Incidencia'], ['DISPUTA', 'Disputa (el cliente no está de acuerdo)'], ['APLAZAMIENTO', 'Aplazamiento negociado']], tipo)}</select>`, { obligatorio: true })}
      <div class="campo"><label>Facturas afectadas ${tipo !== 'INCIDENCIA' ? '<i>*</i>' : ''}</label>${pendientes.length ? pendientes.map(f => `<label class="check" style="display:flex"><input type="checkbox" name="f_${f.id}" ${f.id === facturaId ? 'checked' : ''}> ${H(f.numero)} · ${Util.euros(ServicioFacturacion.pendiente(f))} · ${bdg('factura', f.estado)}</label>`).join('') : '<div class="mut sm">El cliente no tiene facturas pendientes.</div>'}</div>
      ${campo('Motivo', '<textarea name="motivo"></textarea>', { obligatorio: true })}
      ${tipo === 'DISPUTA' ? campo('Fecha de revisión', `<input type="date" name="fechaRevision" value="${Util.sumarDias(Util.hoy(), 7)}">`, { obligatorio: true }) : ''}
      ${tipo === 'APLAZAMIENTO' ? campo('Reanudar recordatorios el', `<input type="date" name="fechaReanudacion" value="${Util.sumarDias(Util.hoy(), 30)}">`, { obligatorio: true }) : ''}
      ${tipo !== 'INCIDENCIA' ? `<div class="aviso in">ℹ Los recordatorios de las facturas elegidas se pausan${tipo === 'APLAZAMIENTO' ? ' hasta esa fecha. Las facturas siguen como no cobradas y su vencimiento no cambia' : ''}.</div>` : ''}
      <div class="pie-form"><button type="button" class="btn" onclick="App.cerrarDialogo()">Cancelar</button><button class="btn p">Guardar</button></div></form>`);
  },
  guardarIncidencia(e) {
    e.preventDefault();
    const d = leerFormulario(e.target);
    const facturas = Object.keys(d).filter(k => k.startsWith('f_') && d[k]).map(k => Number(k.slice(2)));
    try {
      const inc = ServicioCobros.abrirIncidencia(Number(d.clienteId), { tipo: d.tipo, motivo: d.motivo, facturas, fechaRevision: d.fechaRevision, fechaReanudacion: d.fechaReanudacion });
      DB.guardar();
      App.cerrarDialogo();
      App.toast(d.tipo === 'APLAZAMIENTO' ? `Aplazamiento registrado: recordatorios pausados hasta el ${Util.fmtFecha(d.fechaReanudacion)}` : 'Incidencia abierta');
      App.ir(`#/incidencias/${inc.id}`);
    } catch (err) { App.toast(err.message, true); }
  },
};
