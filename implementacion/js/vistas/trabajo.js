/* UI-03 Pantalla de trabajo diario (CU-23) */
'use strict';

Vistas.trabajo = {
  /** Lo que hay que resolver hoy, ordenado por urgencia (FR-63) */
  elementos() {
    const u = Sesion.usuario();
    if (!u) return [];
    const hoy = Util.hoy();
    const lista = [];
    DB.donde('facturas', f => f.numero && Sesion.puedeGestionar(f.clienteId)).forEach(f => {
      const pend = ServicioFacturacion.pendiente(f);
      if (f.estado === 'ENVIO_FALLIDO') lista.push({ tipo: 'fallido', orden: 1, etiqueta: ['Envío fallido', 'er'], f, detalle: 'El envío de la factura no ha llegado', importe: f.total, enlace: `#/facturas/${f.id}`, boton: 'Resolver' });
      else if (f.estado === 'DIFERENCIA_IMPORTE') lista.push({ tipo: 'diferencia', orden: 3, etiqueta: ['Diferencia de importe', 'wa'], f, detalle: `Pagado ${Util.euros(ServicioFacturacion.aplicado(f))} de ${Util.euros(f.total)}`, importe: pend, enlace: '#/pagos', boton: 'Resolver' });
      else if (f.estado === 'VENCIDA') lista.push({ tipo: 'vencida', orden: 4, etiqueta: ['Vencida', 'er'], f, detalle: `Vencida hace ${Util.diasEntre(f.fechaVencimiento, hoy)} días${f.recordatoriosPausados ? ' · recordatorios pausados' : ''}`, importe: pend, enlace: `#/facturas/${f.id}`, boton: 'Abrir' });
      else if (['EMITIDA', 'ENVIADA'].includes(f.estado) && f.fechaVencimiento >= hoy && Util.diasEntre(hoy, f.fechaVencimiento) <= 3) lista.push({ tipo: 'pronto', orden: 5, etiqueta: ['Vence pronto', 'wa'], f, detalle: `Vence el ${Util.fmtFecha(f.fechaVencimiento)}`, importe: pend, enlace: `#/facturas/${f.id}`, boton: 'Abrir' });
    });
    DB.donde('pagos', p => p.estado === 'PENDIENTE_ASOCIAR').forEach(p =>
      lista.push({ tipo: 'pago', orden: 2, etiqueta: ['Pago sin asociar', 'in'], f: null, detalle: `${p.ordenante || 'Ordenante desconocido'} · ${p.referenciaExterna} sin referencia`, importe: p.importe, enlace: '#/pagos', boton: 'Resolver' }));
    DB.donde('solicitudes', s => s.estado === 'PENDIENTE' && (s.solicitanteId === u.id || ServicioAprobaciones.puedeResolver(s, u))).forEach(s =>
      lista.push({ tipo: 'aprobacion', orden: 6, etiqueta: [s.solicitanteId === u.id ? 'Mi solicitud' : 'Aprobación', 'ne'], f: s.facturaId ? DB.buscar('facturas', s.facturaId) : null,
        detalle: `${TIPO_SOLICITUD[s.tipo]} · ${Operaciones.desdeSolicitud(s).describir()}`, importe: s.importe, enlace: s.solicitanteId === u.id ? '#/aprobaciones/mias' : '#/aprobaciones', boton: 'Ver' }));
    return lista.sort((a, b) => a.orden - b.orden);
  },

  pantalla() {
    const u = Sesion.usuario();
    const todos = this.elementos();
    const filtro = App.estado.filtroTrabajo || null;
    const lista = filtro ? todos.filter(x => x.tipo === filtro) : todos;
    const cuenta = t => todos.filter(x => x.tipo === t).length;
    const contador = (tipo, clase, texto) => `<button class="contador ${clase} ${filtro === tipo ? 'sel' : ''}" onclick="Vistas.trabajo.filtrar('${tipo}')"><div class="v">${cuenta(tipo)}</div><div class="t">${texto}</div></button>`;
    const notifs = DB.donde('notificaciones', n => n.usuarioId === u.id && !n.resuelta).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const asignados = Sesion.esAdmin() ? 'todos los clientes' : `${Sesion.clientesVisibles().length} clientes asignados`;
    return `${cabecera('Pantalla de trabajo', { ruta: `Hoy, ${Util.fmtFecha(Util.hoy())} · ${asignados}` })}
      <div class="rejilla g5" style="margin-bottom:16px">
        ${contador('pronto', 'am', 'Facturas que vencen en los próximos 3 días')}${contador('vencida', 'ro', 'Facturas vencidas')}
        ${contador('pago', 'az', 'Pagos pendientes de asociar')}${contador('fallido', 'ro', 'Envíos fallidos')}
        ${contador('aprobacion', 've', Sesion.esAdmin() ? 'Solicitudes de aprobación' : 'Mis solicitudes pendientes de aprobación')}
      </div>
      <div class="lado">
        <div class="tarjeta"><div class="fila" style="margin-bottom:8px"><h3 style="margin:0">Para resolver hoy</h3><span class="flex"></span>${filtro ? '<button class="enlace sm" onclick="Vistas.trabajo.filtrar(null)">Ver todos</button>' : ''}</div>
          ${lista.length ? `<div class="tabla-marco"><table><tr><th>Tipo</th><th>Cliente</th><th>Factura</th><th>Detalle</th><th class="n">Importe</th><th></th></tr>
          ${lista.map(x => `<tr><td><span class="bdg ${x.etiqueta[1]}">${x.etiqueta[0]}</span></td><td>${x.f ? H(nombreCliente(x.f.clienteId)) : '—'}</td>
            <td>${x.f ? H(x.f.numero || '— (borrador)') : '—'}</td><td class="sm">${H(x.detalle)}</td><td class="n">${Util.euros(x.importe)}</td>
            <td><a class="btn s" href="${x.enlace}">${x.boton}</a></td></tr>`).join('')}</table></div>`
          : '<div class="aviso ok">✓ No tienes tareas pendientes para hoy.</div>'}
        </div>
        <div class="tarjeta"><div class="fila" style="margin-bottom:6px"><h3 style="margin:0">Notificaciones</h3><span class="flex"></span>
          ${notifs.some(n => !n.leida) ? '<button class="enlace sm" onclick="Vistas.trabajo.todasLeidas()">Marcar todas como leídas</button>' : ''}</div>
          ${notifs.length ? notifs.slice(0, 12).map(n => `<div class="notif ${n.leida ? 'leida' : ''}">
            ${n.enlace ? `<a href="${n.enlace}" onclick="Vistas.trabajo.marcar(${n.id},'leida')" style="color:inherit;text-decoration:none">${H(n.mensaje)}</a>` : H(n.mensaje)}
            <div class="acc"><span class="mut">${Util.fmtFechaHora(n.fecha)}</span><span class="flex"></span>
            ${n.leida ? '<span class="mut">(leída)</span>' : `<button class="enlace" onclick="Vistas.trabajo.marcar(${n.id},'leida')">Leída</button>`}
            <button class="enlace" onclick="Vistas.trabajo.marcar(${n.id},'resuelta')">Resuelta</button></div></div>`).join('')
          : '<div class="mut sm">No tienes notificaciones.</div>'}
        </div>
      </div>`;
  },
  filtrar(tipo) { App.estado.filtroTrabajo = App.estado.filtroTrabajo === tipo ? null : tipo; App.render(); },
  /** Notificacion.marcarLeida() / marcarResuelta() */
  marcar(id, que) {
    const n = DB.buscar('notificaciones', id);
    n.leida = true;
    if (que === 'resuelta') n.resuelta = true;
    DB.guardar();
    if (que === 'resuelta') App.render();
  },
  todasLeidas() {
    DB.donde('notificaciones', n => n.usuarioId === Sesion.usuario().id).forEach(n => { n.leida = true; });
    DB.guardar();
    App.render();
  },
};
