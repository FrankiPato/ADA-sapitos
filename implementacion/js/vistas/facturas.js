/* UI-11 Listado, UI-12 Editor, UI-13 Vista previa y emisión, UI-14 Detalle, UI-15 Rectificativa,
 * UI-18 Incobrable y la factura imprimible (CU-07, CU-08, CU-10, CU-12, CU-16, CU-24) */
'use strict';

Vistas.facturas = {
  tabla(facturas, conCliente = true) {
    if (!facturas.length) return '<p class="mut">No hay facturas.</p>';
    return `<div class="tabla-marco"><table><tr><th>Número</th>${conCliente ? '<th>Cliente</th>' : ''}<th>Tipo</th><th>Emisión</th><th>Vencimiento</th><th>Estado</th><th class="n">Total</th><th class="n">Pendiente</th></tr>
      ${facturas.map(f => `<tr class="clic" onclick="App.ir('#/facturas/${f.id}${f.estado === 'BORRADOR' ? '/editar' : ''}')"><td><b>${H(f.numero || '— (borrador)')}</b></td>
        ${conCliente ? `<td>${H(nombreCliente(f.clienteId))}</td>` : ''}<td>${TIPO_FACTURA[f.tipo]}</td><td>${Util.fmtFecha(f.fechaEmision)}</td><td>${Util.fmtFecha(f.fechaVencimiento)}</td>
        <td>${bdg('factura', f.estado)}${f.recordatoriosPausados && ServicioFacturacion.pendiente(f) > 0 ? ' <span title="Recordatorios pausados">⏸</span>' : ''}</td><td class="n">${Util.euros(f.total)}</td><td class="n">${Util.euros(Math.max(0, ServicioFacturacion.pendiente(f)))}</td></tr>`).join('')}
    </table></div>`;
  },

  /* ---------------- UI-11 ---------------- */
  listado() {
    const f = App.estado.filtrosFacturas || { texto: '', estado: '', tipo: '', cliente: '', desde: '', hasta: '' };
    const lista = DB.donde('facturas', x => Sesion.puedeGestionar(x.clienteId)
      && (!f.texto || Util.normalizar(`${x.numero} ${nombreCliente(x.clienteId)}`).includes(Util.normalizar(f.texto)))
      && (!f.estado || x.estado === f.estado || (f.estado === 'PENDIENTES' && ESTADOS_PENDIENTES.includes(x.estado)))
      && (!f.tipo || x.tipo === f.tipo) && (!f.cliente || x.clienteId === Number(f.cliente))
      && (!f.desde || (x.fechaEmision || '9') >= f.desde) && (!f.hasta || (x.fechaEmision || '0') <= f.hasta))
      .sort((a, b) => (b.fechaEmision || '9999' + b.fechaCreacion).localeCompare(a.fechaEmision || '9999' + a.fechaCreacion));
    const pagina = Math.min(App.estado.paginaFacturas || 1, Math.max(1, Math.ceil(lista.length / 25)));
    return `${cabecera('Facturas', { acciones: `<button class="btn" onclick="Vistas.facturas.exportar()">Exportar CSV</button><a class="btn p" href="#/facturas/nueva">+ Factura puntual</a>` })}
      <div class="fila" style="margin-bottom:12px">
        <input type="search" style="width:230px" placeholder="Nº de factura o cliente" value="${H(f.texto)}" onchange="Vistas.facturas.filtrar('texto', this.value)">
        <select style="width:190px" onchange="Vistas.facturas.filtrar('estado', this.value)">${opciones([['PENDIENTES', 'Pendientes de cobro'], ...Object.entries(ESTADOS.factura).map(([k, v]) => [k, v[0]])], f.estado, 'Estado: todos')}</select>
        <select style="width:150px" onchange="Vistas.facturas.filtrar('tipo', this.value)">${opciones(Object.entries(TIPO_FACTURA), f.tipo, 'Tipo: todos')}</select>
        <select style="width:200px" onchange="Vistas.facturas.filtrar('cliente', this.value)">${opciones(Sesion.clientesVisibles().map(c => [c.id, c.razonSocial]), f.cliente, 'Cliente: todos')}</select>
        <input type="date" style="width:150px" value="${f.desde}" title="Emitidas desde" onchange="Vistas.facturas.filtrar('desde', this.value)">
        <input type="date" style="width:150px" value="${f.hasta}" title="Emitidas hasta" onchange="Vistas.facturas.filtrar('hasta', this.value)">
        <button class="enlace sm" onclick="App.estado.filtrosFacturas=null;App.render()">Limpiar filtros</button>
      </div>
      ${lista.length ? this.tabla(lista.slice((pagina - 1) * 25, pagina * 25)) + `<div class="paginacion"><span>${lista.length} facturas</span><span>
        ${pagina > 1 ? `<button class="enlace" onclick="App.estado.paginaFacturas=${pagina - 1};App.render()">‹ Anterior</button>` : ''} Página ${pagina}
        ${pagina * 25 < lista.length ? `<button class="enlace" onclick="App.estado.paginaFacturas=${pagina + 1};App.render()">Siguiente ›</button>` : ''}</span></div>`
      : '<div class="aviso in">ℹ Ninguna factura coincide con el filtro.</div>'}`;
  },
  filtrar(clave, valor) {
    App.estado.filtrosFacturas = { texto: '', estado: '', tipo: '', cliente: '', desde: '', hasta: '', ...App.estado.filtrosFacturas, [clave]: valor };
    App.estado.paginaFacturas = 1;
    App.render();
  },
  exportar() {
    const filas = DB.donde('facturas', f => f.numero && Sesion.puedeGestionar(f.clienteId));
    Util.descargar(`facturas_${Util.hoy()}.csv`, 'Número;Cliente;Tipo;Emisión;Vencimiento;Estado;Base;Impuestos;Total;Pendiente\n'
      + filas.map(f => [f.numero, nombreCliente(f.clienteId), TIPO_FACTURA[f.tipo], Util.fmtFecha(f.fechaEmision), Util.fmtFecha(f.fechaVencimiento), ESTADOS.factura[f.estado][0],
        Util.decimal(f.base), Util.decimal(f.impuestos), Util.decimal(f.total), Util.decimal(Math.max(0, ServicioFacturacion.pendiente(f)))].join(';')).join('\n'));
  },

  /* ---------------- UI-12 ---------------- */
  editor({ id, cliente }) {
    const f = id ? DB.buscar('facturas', id) : null;
    if (f) { Sesion.exigirCliente(f.clienteId); if (f.estado !== 'BORRADOR') { setTimeout(() => App.ir(`#/facturas/${f.id}`)); return ''; } }
    const clave = f ? `f${f.id}` : `n${cliente || ''}`;
    if (App.estado.editor?.clave !== clave) {
      App.estado.editor = { clave, clienteId: f ? f.clienteId : Number(cliente) || '', serieId: f ? f.serieId : 2,
        lineas: f ? DB.donde('lineas', l => l.facturaId === f.id).map(l => ({ concepto: l.concepto, cantidad: l.cantidad, precio: l.precio, descuento: l.descuento, iva: l.iva }))
          : [{ concepto: '', cantidad: 1, precio: 0, descuento: 0, iva: 21 }] };
    }
    const ed = App.estado.editor;
    const clientes = Sesion.clientesVisibles().filter(c => c.estado === 'ACTIVO' || c.id === ed.clienteId).map(c => [c.id, `${c.razonSocial} (${c.idFiscal})`]);
    const impuestos = DB.tabla('impuestos').map(i => [i.porcentaje, i.nombre]);
    return `${cabecera('Factura puntual (borrador)', { ruta: `<a href="#/facturas">Facturas</a> › ${f ? 'Borrador' : 'Nueva factura puntual'}`, estado: bdg('factura', 'BORRADOR') })}
      <div class="fila" style="margin-bottom:12px">
        <div style="width:360px">${campo('Cliente', `<select id="ed-cliente">${opciones(clientes, ed.clienteId, 'Elige un cliente')}</select>`, { obligatorio: true })}</div>
        <div style="width:220px">${campo('Serie', `<select id="ed-serie">${opciones(DB.tabla('series').filter(s => s.codigo !== 'R').map(s => [s.id, `${s.codigo} · ${s.descripcion}`]), ed.serieId)}</select>`, { obligatorio: true })}</div>
      </div>
      <div class="tabla-marco"><table id="lineas"><tr><th style="width:34%">Concepto</th><th class="n">Cantidad</th><th class="n">Precio (€)</th><th class="n">Descuento (%)</th><th>Impuesto</th><th class="n">Importe</th><th></th></tr>
        ${ed.lineas.map((l, i) => `<tr data-i="${i}"><td><input type="text" data-c="concepto" data-linea="${i}" value="${H(l.concepto)}" list="catalogo"></td>
          <td><input type="text" data-c="cantidad" value="${H(String(l.cantidad).replace('.', ','))}" style="text-align:right"></td>
          <td><input type="text" data-c="precio" value="${Util.decimal(l.precio)}" style="text-align:right"></td>
          <td><input type="text" data-c="descuento" value="${H(String(l.descuento).replace('.', ','))}" style="text-align:right"></td>
          <td><select data-c="iva">${opciones(impuestos, l.iva)}</select></td><td class="n importe">—</td>
          <td><button class="enlace" title="Quitar línea" onclick="Vistas.facturas.quitarLinea(${i})">🗑</button></td></tr>`).join('')}
      </table></div>
      <datalist id="catalogo">${DB.tabla('conceptos').map(c => `<option value="${H(c.nombre)}">`).join('')}</datalist>
      <div class="fila" style="margin-top:8px"><button class="btn s" onclick="Vistas.facturas.anadirLinea()">+ Añadir línea</button><button class="btn s" onclick="Vistas.facturas.dialogoCatalogo()">+ Concepto del catálogo</button></div>
      <div class="fila" style="margin-top:14px;align-items:flex-start">
        <div class="flex" id="aviso-aprobacion"></div>
        <div class="tarjeta" style="width:320px"><table><tr><td class="mut">Base imponible</td><td class="n" id="t-base"></td></tr><tr><td class="mut">Impuestos</td><td class="n" id="t-iva"></td></tr>
          <tr><td class="b">Total</td><td class="n b" id="t-total"></td></tr></table><div class="ayuda">Cada línea se redondea al céntimo (RB-16).</div></div>
      </div>
      <div class="pie-form">${f ? `<button class="btn d" onclick="Vistas.facturas.eliminarBorrador(${f.id})">Eliminar borrador</button>` : ''}
        <a class="btn" href="#/facturas" onclick="App.estado.editor=null">Cancelar</a><button class="btn" onclick="Vistas.facturas.guardarBorrador(${f ? f.id : 'null'}, false)">Guardar borrador</button>
        <button class="btn p" id="btn-revisar" onclick="Vistas.facturas.guardarBorrador(${f ? f.id : 'null'}, true)">Revisar y emitir ›</button></div>`;
  },
  despues(funcion) {
    if (funcion === 'editor' && document.getElementById('lineas')) {
      document.getElementById('lineas').addEventListener('input', () => this.recalcular());
      document.getElementById('lineas').addEventListener('change', e => {
        if (e.target.dataset.c === 'concepto') {   // concepto del catálogo: rellena precio e impuesto
          const c = DB.primero('conceptos', x => x.nombre === e.target.value);
          if (c) { const tr = e.target.closest('tr'); tr.querySelector('[data-c=precio]').value = Util.decimal(c.precio); tr.querySelector('[data-c=iva]').value = c.iva; this.recalcular(); }
        }
      });
      this.recalcular();
    }
  },
  leerLineas() {
    return [...document.querySelectorAll('#lineas tr[data-i]')].map(tr => {
      const v = c => tr.querySelector(`[data-c=${c}]`).value;
      return { concepto: v('concepto'), cantidad: Util.numero(v('cantidad')), precio: Util.aCentimos(v('precio')), descuento: Util.numero(v('descuento') || 0), iva: Number(v('iva')) };
    });
  },
  guardarEstadoEditor() {
    const ed = App.estado.editor;
    ed.lineas = this.leerLineas();
    ed.clienteId = Number(document.getElementById('ed-cliente').value) || '';
    ed.serieId = Number(document.getElementById('ed-serie').value);
  },
  recalcular() {
    const lineas = this.leerLineas();
    const errores = ServicioFacturacion.validarLineas(lineas);
    let base = 0, iva = 0, descuento = false;
    document.querySelectorAll('#lineas tr[data-i]').forEach((tr, i) => {
      tr.querySelectorAll('.msg-error').forEach(x => x.remove());
      tr.querySelectorAll('input').forEach(x => x.classList.remove('error'));
      if (errores[i]) {
        const campoMal = errores[i].includes('cantidad') ? 'cantidad' : errores[i].includes('precio') ? 'precio' : errores[i].includes('descuento') ? 'descuento' : 'concepto';
        const input = tr.querySelector(`[data-c=${campoMal}]`);
        if (campoMal !== 'concepto' || lineas[i].concepto !== '' || lineas.length > 1) { input.classList.add('error'); input.insertAdjacentHTML('afterend', `<div class="msg-error">⚠ ${errores[i]}</div>`); }
        tr.querySelector('.importe').textContent = '—';
        return;
      }
      const l = ServicioFacturacion.calcularLinea(lineas[i]);
      base += l.importe; iva += l.cuotaIva; if (l.descuento > 0) descuento = true;
      tr.querySelector('.importe').textContent = Util.euros(l.importe);
    });
    document.getElementById('t-base').textContent = Util.euros(base);
    document.getElementById('t-iva').textContent = Util.euros(iva);
    document.getElementById('t-total').textContent = Util.euros(base + iva);
    const motivos = [descuento && 'tiene un descuento', base + iva > DB.parametroNum('umbral_aprobacion') && `su importe supera ${Util.euros(DB.parametroNum('umbral_aprobacion'))}`].filter(Boolean);
    const nErrores = Object.keys(errores).length;
    document.getElementById('aviso-aprobacion').innerHTML = (motivos.length ? `<div class="aviso wa">⚠ Esta factura necesitará aprobación antes de emitirse: ${motivos.join(' y ')}.</div>` : '')
      + (nErrores ? `<div class="aviso er">⚠ Corrige ${nErrores === 1 ? 'la línea marcada' : 'las líneas marcadas'} para poder continuar.</div>` : '');
    document.getElementById('btn-revisar').disabled = nErrores > 0;
  },
  anadirLinea(datos = { concepto: '', cantidad: 1, precio: 0, descuento: 0, iva: 21 }) {
    this.guardarEstadoEditor();
    App.estado.editor.lineas.push(datos);
    App.render();
  },
  quitarLinea(i) {
    this.guardarEstadoEditor();
    App.estado.editor.lineas.splice(i, 1);
    if (!App.estado.editor.lineas.length) App.estado.editor.lineas.push({ concepto: '', cantidad: 1, precio: 0, descuento: 0, iva: 21 });
    App.render();
  },
  dialogoCatalogo() {
    this.guardarEstadoEditor();
    App.dialogo(`<h2>Concepto del catálogo</h2><table><tr><th>Concepto</th><th class="n">Precio</th><th></th></tr>
      ${DB.tabla('conceptos').map(c => `<tr><td>${H(c.nombre)}</td><td class="n">${Util.euros(c.precio)}</td><td><button class="btn s p" onclick="App.cerrarDialogo();Vistas.facturas.anadirDesdeCatalogo(${c.id})">Añadir</button></td></tr>`).join('')}</table>
      <div class="pie-form"><button class="btn" onclick="App.cerrarDialogo()">Cerrar</button></div>`);
  },
  anadirDesdeCatalogo(id) {
    const c = DB.buscar('conceptos', id);
    const ed = App.estado.editor;
    if (ed.lineas.length === 1 && !ed.lineas[0].concepto) ed.lineas = [];
    ed.lineas.push({ concepto: c.nombre, cantidad: 1, precio: c.precio, descuento: 0, iva: c.iva });
    App.render();
  },
  guardarBorrador(id, revisar) {
    this.guardarEstadoEditor();
    const ed = App.estado.editor;
    if (!ed.clienteId) return App.toast('Elige el cliente.', true);
    App.accion(() => {
      if (id) { ServicioFacturacion.actualizarBorrador(DB.buscar('facturas', id), ed.serieId, ed.lineas); return DB.buscar('facturas', id); }
      return ServicioFacturacion.crearFacturaPuntual(ed.clienteId, ed.serieId, ed.lineas);
    }, { ok: revisar ? null : 'Borrador guardado', ir: f => { App.estado.editor = null; return revisar ? `#/facturas/${f.id}/previa` : '#/facturas'; } });
  },
  eliminarBorrador(id) {
    if (!confirm('El borrador se eliminará y no se puede deshacer. ¿Continuar?')) return;
    App.accion(() => ServicioFacturacion.eliminarBorrador(DB.buscar('facturas', id)), { ok: 'Borrador eliminado', ir: () => { App.estado.editor = null; return '#/facturas'; } });
  },

  /* ---------------- Documento de la factura (vista previa e imprimible) ---------------- */
  documento(f) {
    const df = f.datosFiscales || (c => ({ razonSocial: c.razonSocial, idFiscal: c.idFiscal, direccion: c.direccion, pais: c.pais }))(DB.buscar('clientes', f.clienteId));
    const lineas = DB.donde('lineas', l => l.facturaId === f.id);
    const original = f.rectificadaId ? DB.buscar('facturas', f.rectificadaId) : null;
    return `<div class="papel">
      <div class="cab"><div><div style="font-size:20px;font-weight:800;color:var(--verde)">🐸 TURBINE</div><div class="sm">${H(DB.parametro('empresa_razon_social'))} · ${H(DB.parametro('empresa_id_fiscal'))}<br>${H(DB.parametro('empresa_direccion'))}</div></div>
        <div style="text-align:right"><div class="b" style="font-size:16px">${f.tipo === 'RECTIFICATIVA' ? 'FACTURA RECTIFICATIVA' : 'FACTURA'}</div>Nº: ${f.numero ? `<b>${H(f.numero)}</b>` : '<i>se asignará al emitir</i>'}<br>
          Fecha: ${f.fechaEmision ? Util.fmtFecha(f.fechaEmision) : 'al emitir'}${f.periodoDesde ? `<br>Periodo: ${Util.fmtFecha(f.periodoDesde)} – ${Util.fmtFecha(f.periodoHasta)}` : ''}</div></div>
      <div class="rejilla g2" style="margin-bottom:16px"><div><b>Cliente</b><br>${H(df.razonSocial)}<br>${H(df.idFiscal)}<br>${H(df.direccion)}<br>${H(df.pais)}</div>
        ${original ? `<div><b>Rectifica a</b><br>Factura ${H(original.numero)} del ${Util.fmtFecha(original.fechaEmision)}<br><span class="sm">Motivo: ${H(f.motivo)}</span></div>` : ''}</div>
      <table><tr><th>Concepto</th><th class="n">Cant.</th><th class="n">Precio</th><th class="n">Dto.</th><th class="n">IVA</th><th class="n">Importe</th></tr>
        ${lineas.map(l => `<tr><td>${H(l.concepto)}</td><td class="n">${String(l.cantidad).replace('.', ',')}</td><td class="n">${Util.euros(l.precio)}</td><td class="n">${l.descuento} %</td><td class="n">${l.iva} %</td><td class="n">${Util.euros(l.importe)}</td></tr>`).join('')}</table>
      <div style="text-align:right;margin-top:12px">Base imponible ${Util.euros(f.base)} · Impuestos ${Util.euros(f.impuestos)}<br><span style="font-size:17px" class="b">Total ${Util.euros(f.total)}</span></div>
      <div class="sm mut" style="margin-top:22px">Vencimiento: ${f.fechaVencimiento ? Util.fmtFecha(f.fechaVencimiento) : `${ServicioFacturacion.plazoPago(DB.buscar('clientes', f.clienteId))} días naturales desde la emisión`} · Soporte: ${H(DB.parametro('empresa_soporte'))}</div>
    </div>`;
  },
  imprimir({ id }) {
    const f = DB.buscar('facturas', id);
    Sesion.exigirCliente(f.clienteId);
    return `<div class="fila no-imprimir" style="margin-bottom:12px"><a class="btn" href="#/facturas/${f.id}">‹ Volver</a><button class="btn p" onclick="window.print()">Imprimir / Guardar como PDF</button>
      <span class="mut sm">En el diálogo de impresión elige «Guardar como PDF».</span></div>${this.documento(f)}`;
  },

  /* ---------------- UI-13 ---------------- */
  previa({ id }) {
    const f = DB.buscar('facturas', id);
    Sesion.exigirCliente(f.clienteId);
    if (!['BORRADOR'].includes(f.estado)) { setTimeout(() => App.ir(`#/facturas/${f.id}`)); return ''; }
    const motivos = ServicioFacturacion.motivosAprobacion(f);
    const problemas = ServicioFacturacion.comprobarEmision(f);
    const c = DB.buscar('clientes', f.clienteId);
    const contacto = ServicioEnvios.contactos(f.clienteId, ['FACTURACION'])[0];
    const ultimaRechazada = DB.donde('solicitudes', s => s.facturaId === f.id && s.estado === 'RECHAZADA').pop();
    return `${cabecera('Vista previa antes de emitir', { ruta: `<a href="#/facturas">Facturas</a> › Borrador de ${H(c.razonSocial)}`, estado: bdg('factura', f.estado) })}
      ${ultimaRechazada ? `<div class="aviso er">⚠ Esta factura fue rechazada por ${H(nombreUsuario(ultimaRechazada.aprobadorId))}: «${H(ultimaRechazada.comentario)}». Corrígela y vuelve a enviarla.</div>` : ''}
      <div class="lado" style="grid-template-columns:1fr 380px">${this.documento(f)}
        <div><div class="tarjeta" style="margin-bottom:12px"><h3>Comprobaciones</h3><div class="sm" style="line-height:1.9">
          ${ServicioClientes.datosFiscalesQueFaltan(c).length ? '⚠ Faltan datos fiscales del cliente' : '✓ Datos fiscales del cliente completos'}<br>
          ${contacto ? `✓ Contacto de facturación activo (${H(contacto.nombre)})` : '⚠ No hay contacto de facturación activo'}<br>
          ${motivos.length ? `⚠ Necesita aprobación: ${motivos.map(m => m === 'DESCUENTO' ? 'descuento' : `importe &gt; ${Util.euros(DB.parametroNum('umbral_aprobacion'))}`).join(' e ')}` : '✓ No necesita aprobación'}</div></div>
          ${problemas.length ? `<div class="aviso er">⚠ No se puede emitir: ${H(problemas.join('. '))}. La factura sigue en borrador. <a href="#/clientes/${c.id}/editar">Completar datos</a></div>` : ''}
          ${motivos.length ? `<div class="tarjeta"><h3>Solicitar aprobación</h3>${campo('Motivo para el aprobador', '<textarea id="motivo-aprobador"></textarea>', { obligatorio: true })}
            <div class="ayuda">${f.total > DB.parametroNum('umbral_separacion') ? `Supera ${Util.euros(DB.parametroNum('umbral_separacion'))}: tendrá que aprobarla un administrador distinto de quien la pide.` : `Importe inferior a ${Util.euros(DB.parametroNum('umbral_separacion'))}: puede aprobarla cualquier administrador.`}</div></div>
            <div class="aviso in" style="margin-top:12px">ℹ Al enviarla, la factura queda <b>Pendiente de aprobación</b>. Cuando se apruebe se emitirá: se le asignará número, se generará la factura y se enviará al cliente. Si se rechaza, vuelve a borrador con el comentario del aprobador.</div>` : ''}
        </div></div>
      <div class="pie-form"><a class="btn" href="#/facturas/${f.id}/editar">‹ Volver a editar</a>
        <button class="btn p" id="btn-emitir" ${problemas.length ? 'disabled' : ''} onclick="Vistas.facturas.emitir(${f.id})">${motivos.length ? 'Enviar a aprobación' : 'Emitir factura'}</button></div>`;
  },
  emitir(id) {
    document.getElementById('btn-emitir').disabled = true;   // evita la doble pulsación (CU-08 FE-2)
    const motivo = document.getElementById('motivo-aprobador')?.value;
    App.accion(() => ServicioFacturacion.emitirOSolicitar(DB.buscar('facturas', id), motivo), {
      ok: r => r.emitida ? `Factura ${r.emitida.numero} emitida y enviada` : 'Factura enviada a aprobación',
      ir: () => `#/facturas/${id}` });
    const b = document.getElementById('btn-emitir'); if (b) b.disabled = false;
  },

  /* ---------------- UI-14 ---------------- */
  detalle({ id }) {
    const f = DB.buscar('facturas', id);
    if (!f) throw new ErrorNegocio('La factura no existe.');
    Sesion.exigirCliente(f.clienteId);
    const c = DB.buscar('clientes', f.clienteId);
    const pend = ServicioFacturacion.pendiente(f);
    const pestana = App.estado.pestanaFactura || 'envios';
    const envios = DB.donde('envios', e => e.facturaId === f.id).sort((a, b) => a.fechaEnvio.localeCompare(b.fechaEnvio));
    const fallido = f.estado === 'ENVIO_FALLIDO';
    const cobrable = ESTADOS_PENDIENTES.includes(f.estado);
    const rect = DB.donde('facturas', r => r.rectificadaId === f.id);
    const acciones = [
      f.numero ? `<a class="btn" href="#/facturas/${f.id}/imprimir">Descargar PDF</a>` : '',
      cobrable ? `<button class="btn" onclick="Vistas.cobros.dialogoIncidencia(${c.id}, 'INCIDENCIA', ${f.id})">Abrir incidencia</button>` : '',
      cobrable && f.estado !== 'EN_DISPUTA' ? `<button class="btn" onclick="Vistas.cobros.dialogoIncidencia(${c.id}, 'DISPUTA', ${f.id})">Marcar en disputa</button>` : '',
      cobrable ? `<button class="btn" onclick="Vistas.cobros.dialogoIncidencia(${c.id}, 'APLAZAMIENTO', ${f.id})">Aplazamiento</button>` : '',
      (cobrable || f.estado === 'PAGADA') && f.tipo !== 'RECTIFICATIVA' ? `<a class="btn" href="#/facturas/${f.id}/rectificar">Rectificar</a>` : '',
      cobrable && Sesion.esAdmin() ? `<button class="btn d" onclick="Vistas.facturas.dialogoIncobrable(${f.id})">Declarar incobrable</button>` : '',
    ].join('');
    let cuerpo = '';
    if (pestana === 'envios') {
      const proximo = this.proximoRecordatorio(f);
      cuerpo = `${fallido ? `<div class="aviso er">⚠ El envío de la factura no ha llegado (${H(envios.filter(e => e.resultado === 'FALLIDO').map(e => `${e.destino}: ${e.motivo}`).pop() || '')}). La factura no se considera notificada. Corrige el contacto y reenvíala: se mantiene el mismo número.</div>` : ''}
        ${envios.length ? `<div class="tabla-marco"><table><tr><th>Fecha</th><th>Tipo</th><th>Canal</th><th>Destinatario</th><th>Resultado</th><th>Motivo</th></tr>
          ${envios.map(e => `<tr><td>${Util.fmtFechaHora(e.fechaEnvio)}</td><td>${TIPO_ENVIO[e.tipo]}</td><td>${e.canal === 'EMAIL' ? 'Email' : 'WhatsApp'}</td><td>${H(e.destino)}</td><td>${bdg('envio', e.resultado)}</td><td>${H(e.motivo || '—')}</td></tr>`).join('')}</table></div>` : '<p class="mut">Todavía no se ha enviado.</p>'}
        ${f.numero && cobrable ? `<div class="fila" style="margin-top:10px">${fallido ? `<button class="btn" onclick="Vistas.clientes.dialogoEditarContacto(${c.id}, ${ServicioEnvios.contactos(c.id, ['FACTURACION'])[0]?.id})">Corregir contacto</button>` : ''}
          <button class="btn ${fallido ? 'p' : ''}" onclick="Vistas.facturas.reenviar(${f.id})">Reenviar factura</button><span class="flex"></span>
          <span class="mut sm">${f.recordatoriosPausados ? '⏸ Recordatorios pausados' + this.motivoPausa(f) : proximo ? `Próximo recordatorio: ${Util.fmtFecha(proximo)} · cada ${DB.parametro('recordatorio_cada_dias')} días hasta que se pague` : ''}</span></div>` : ''}`;
    }
    if (pestana === 'lineas') cuerpo = this.documento(f);
    if (pestana === 'pagos') {
      const conc = DB.donde('conciliaciones', x => x.facturaId === f.id);
      cuerpo = conc.length ? `<div class="tabla-marco"><table><tr><th>Fecha</th><th>Pago</th><th>Ordenante</th><th>Tipo</th><th class="n">Aplicado</th><th>Estado</th></tr>
        ${conc.map(x => { const p = DB.buscar('pagos', x.pagoId); return `<tr><td>${Util.fmtFechaHora(x.fecha)}</td><td>${H(p.referenciaExterna)}</td><td>${H(p.ordenante)}</td><td>${x.tipo.toLowerCase()}${x.motivo ? `<div class="sm mut">${H(x.motivo)}</div>` : ''}</td>
          <td class="n">${Util.euros(x.importe)}</td><td>${x.deshecha ? `<span class="bdg ne">Deshecha</span> <span class="sm mut">${H(x.motivoDeshacer || '')}</span>` : '<span class="bdg ok">Vigente</span>'}</td></tr>`; }).join('')}</table></div>
        <p class="sm mut">Cada factura pagada tiene el pago que la justifica (NFR-20).</p>` : '<p class="mut">No hay pagos aplicados a esta factura.</p>';
    }
    if (pestana === 'incidencias') cuerpo = Vistas.cobros.tablaIncidencias(DB.donde('incidencias', i => DB.primero('incidenciaFacturas', x => x.incidenciaId === i.id && x.facturaId === f.id)));
    if (pestana === 'historial') {
      const ev = DB.donde('auditoria', a => f.numero && a.elemento.includes(f.numero) || a.elemento.includes(`borrador ${f.id})`)).map(a => [a.fecha, `${a.accion}${a.despues ? ': ' + a.despues : ''}`, nombreUsuario(a.usuarioId)]);
      DB.donde('solicitudes', s => s.facturaId === f.id).forEach(s => { ev.push([s.fechaSolicitud, `Solicitud de aprobación (${TIPO_SOLICITUD[s.tipo]}): ${s.motivo}`, nombreUsuario(s.solicitanteId)]); if (s.fechaResolucion) ev.push([s.fechaResolucion, `Solicitud ${s.estado.toLowerCase()}: ${s.comentario}`, nombreUsuario(s.aprobadorId)]); });
      ev.sort((a, b) => b[0].localeCompare(a[0]));
      cuerpo = ev.length ? `<div class="tabla-marco"><table><tr><th>Fecha</th><th>Qué pasó</th><th>Quién</th></tr>${ev.map(x => `<tr><td>${Util.fmtFechaHora(x[0])}</td><td>${H(x[1])}</td><td>${H(x[2])}</td></tr>`).join('')}</table></div>` : '<p class="mut">Sin movimientos registrados.</p>';
    }
    return `${cabecera(f.numero ? `Factura ${H(f.numero)}` : 'Factura pendiente de aprobación', { ruta: `<a href="#/facturas">Facturas</a> › ${H(f.numero || 'Borrador')}`, acciones, estado: bdg('factura', f.estado) })}
      ${f.estado === 'PENDIENTE_APROBACION' ? `<div class="aviso in">ℹ Esta factura está esperando la aprobación de un administrador. Puedes ver el estado en <a href="#/aprobaciones/mias">Aprobaciones › Mis solicitudes</a>.</div>` : ''}
      ${f.estado === 'RECTIFICADA' ? `<div class="aviso wa">Esta factura está rectificada por ${rect.filter(r => r.numero).map(r => `<a href="#/facturas/${r.id}">${H(r.numero)}</a>`).join(', ')} y ya no se reclama.</div>` : ''}
      ${f.rectificadaId ? `<div class="aviso in">ℹ Rectifica a la factura <a href="#/facturas/${f.rectificadaId}">${H(DB.buscar('facturas', f.rectificadaId).numero)}</a>. Motivo: ${H(f.motivo)}</div>` : ''}
      <div class="rejilla g4" style="margin-bottom:14px">
        <div class="contador" style="cursor:default"><div class="t">Cliente</div><div class="b"><a href="#/clientes/${c.id}">${H(c.razonSocial)}</a></div></div>
        <div class="contador" style="cursor:default"><div class="t">Tipo · Serie</div><div class="b">${TIPO_FACTURA[f.tipo]} · ${DB.buscar('series', f.serieId).codigo}</div></div>
        <div class="contador" style="cursor:default"><div class="t">Emisión · Vencimiento</div><div class="b">${Util.fmtFecha(f.fechaEmision)} · ${Util.fmtFecha(f.fechaVencimiento)}</div></div>
        <div class="contador ${pend > 0 ? 'ro' : 've'}" style="cursor:default"><div class="t">Total · Pendiente</div><div class="b">${Util.euros(f.total)} · ${Util.euros(pend)}</div></div></div>
      <div class="pestanas">${[['envios', 'Envíos y recordatorios'], ['lineas', 'Líneas'], ['pagos', 'Pagos'], ['incidencias', 'Incidencias'], ['historial', 'Historial']]
        .map(([k, t]) => `<button class="${k === pestana ? 'activa' : ''}" onclick="App.estado.pestanaFactura='${k}';App.render()">${t}</button>`).join('')}</div>${cuerpo}`;
  },
  proximoRecordatorio(f) {
    if (!ESTADOS_PENDIENTES.includes(f.estado) || f.recordatoriosPausados) return null;
    const hoy = Util.hoy(), cada = DB.parametroNum('recordatorio_cada_dias');
    const dia3 = Util.sumarDias(f.fechaEmision, DB.parametroNum('recordatorio_primero_dias'));
    if (dia3 > hoy && dia3 < f.fechaVencimiento) return dia3;
    if (f.fechaVencimiento > hoy) return f.fechaVencimiento;
    const pasados = Util.diasEntre(f.fechaVencimiento, hoy);
    return Util.sumarDias(f.fechaVencimiento, (Math.floor(pasados / cada) + 1) * cada);
  },
  motivoPausa(f) {
    const inc = DB.donde('incidencias', i => i.estado === 'ABIERTA' && DB.primero('incidenciaFacturas', x => x.incidenciaId === i.id && x.facturaId === f.id)).pop();
    if (!inc) return '';
    return inc.tipo === 'APLAZAMIENTO' ? ` hasta el ${Util.fmtFecha(inc.fechaReanudacion)} (aplazamiento)` : ` (${inc.tipo.toLowerCase()}, revisión el ${Util.fmtFecha(inc.fechaRevision)})`;
  },
  reenviar(id) {
    App.accion(() => ServicioEnvios.enviarFactura(DB.buscar('facturas', id), true), {
      ok: r => r.length ? (r.every(x => x.resultado === 'ENTREGADO') ? 'Factura reenviada: se mantiene el mismo número' : 'Se ha reenviado, pero algún envío ha vuelto a fallar') : 'No hay contactos de facturación a los que enviar' });
  },

  /* ---------------- UI-15 ---------------- */
  rectificar({ id }) {
    const o = DB.buscar('facturas', id);
    Sesion.exigirCliente(o.clienteId);
    const lineasO = DB.donde('lineas', l => l.facturaId === o.id);
    if (App.estado.rect?.id !== o.id) App.estado.rect = { id: o.id, total: false, lineas: lineasO.map(l => ({ concepto: l.concepto, cantidad: l.cantidad, precio: l.precio, descuento: l.descuento, iva: l.iva })) };
    const r = App.estado.rect;
    const calc = r.lineas.map(l => ServicioFacturacion.calcularLinea(l));
    const base = r.total ? 0 : calc.reduce((s, l) => s + l.importe, 0), iva = r.total ? 0 : calc.reduce((s, l) => s + l.cuotaIva, 0);
    const cobrado = ServicioFacturacion.aplicado(o);
    const diferencia = base + iva - cobrado;
    return `${cabecera(`Rectificar factura ${H(o.numero)}`, { ruta: `<a href="#/facturas">Facturas</a> › <a href="#/facturas/${o.id}">${H(o.numero)}</a> › Rectificar` })}
      <div class="rejilla g2">
        <div class="tarjeta" style="background:#f7fbf7"><h3>Factura original (no se modifica)</h3><table><tr><th>Concepto</th><th class="n">Cant.</th><th class="n">Precio</th><th class="n">Importe</th></tr>
          ${lineasO.map(l => `<tr><td>${H(l.concepto)}</td><td class="n">${String(l.cantidad).replace('.', ',')}</td><td class="n">${Util.euros(l.precio)}</td><td class="n">${Util.euros(l.importe)}</td></tr>`).join('')}</table>
          <div style="text-align:right;margin-top:6px">Base ${Util.euros(o.base)} · IVA ${Util.euros(o.impuestos)} · <b>Total ${Util.euros(o.total)}</b></div>
          <div class="sm mut" style="margin-top:6px">Cobrado: ${Util.euros(cobrado)} · Estado: ${bdg('factura', o.estado)}</div></div>
        <div class="tarjeta"><h3>Factura rectificativa</h3>
          <div class="campo"><label>Tipo de rectificación <i>*</i></label><div class="fila">
            <label class="check"><input type="radio" name="tipoR" ${!r.total ? 'checked' : ''} onchange="Vistas.facturas.guardarRect();App.estado.rect.total=false;App.render()"> Parcial (corregir datos o importes)</label>
            <label class="check"><input type="radio" name="tipoR" ${r.total ? 'checked' : ''} onchange="Vistas.facturas.guardarRect();App.estado.rect.total=true;App.render()"> Total (anula la factura)</label></div></div>
          ${campo('Motivo', `<input type="text" id="motivo-rect" value="${H(r.motivo || '')}">`, { obligatorio: true })}
          ${r.total ? '<div class="aviso wa">La rectificativa dejará la factura a 0,00 €.</div>' : `<table id="lineas-rect"><tr><th>Concepto</th><th class="n">Cant.</th><th class="n">Precio (€)</th><th class="n">Importe</th></tr>
            ${r.lineas.map((l, i) => `<tr data-i="${i}"><td><input type="text" data-c="concepto" value="${H(l.concepto)}"></td><td><input type="text" data-c="cantidad" value="${String(l.cantidad).replace('.', ',')}" style="width:70px;text-align:right"></td>
              <td><input type="text" data-c="precio" value="${Util.decimal(l.precio)}" style="width:100px;text-align:right"></td><td class="n">${Util.euros(calc[i].importe)}</td></tr>`).join('')}</table>
            <button class="btn s" style="margin-top:6px" onclick="Vistas.facturas.guardarRect();App.render()">Recalcular</button>`}
          <div style="text-align:right;margin-top:6px">Base ${Util.euros(base)} · IVA ${Util.euros(iva)} · <b>Total ${Util.euros(base + iva)}</b></div></div></div>
      <div class="tarjeta" style="margin-top:14px"><h3>Cómo queda el saldo cuando se apruebe</h3><div class="sm">La original pasa a <b>Rectificada</b> y deja de reclamarse.
        Los ${Util.euros(cobrado)} ya cobrados se aplican a la rectificativa (${Util.euros(base + iva)}). Resultado:
        <b>${diferencia > 0 ? `el cliente debe ${Util.euros(diferencia)}` : diferencia < 0 ? `${Util.euros(-diferencia)} a favor del cliente, que queda pendiente de revisión` : 'queda saldada'}</b>.</div></div>
      <div class="aviso in" style="margin-top:12px">ℹ Las rectificativas siempre necesitan aprobación. Mientras tanto, la factura original no cambia.</div>
      <div class="pie-form"><a class="btn" href="#/facturas/${o.id}" onclick="App.estado.rect=null">Cancelar</a><button class="btn p" onclick="Vistas.facturas.enviarRect(${o.id})">Enviar a aprobación</button></div>`;
  },
  guardarRect() {
    const r = App.estado.rect;
    r.motivo = document.getElementById('motivo-rect')?.value || r.motivo;
    document.querySelectorAll('#lineas-rect tr[data-i]').forEach(tr => {
      const l = r.lineas[tr.dataset.i];
      l.concepto = tr.querySelector('[data-c=concepto]').value;
      l.cantidad = Util.numero(tr.querySelector('[data-c=cantidad]').value);
      l.precio = Util.aCentimos(tr.querySelector('[data-c=precio]').value);
    });
  },
  enviarRect(id) {
    this.guardarRect();
    const r = App.estado.rect;
    App.accion(() => ServicioFacturacion.crearRectificativa(DB.buscar('facturas', id), r.total, r.motivo, r.lineas),
      { ok: 'Rectificativa pendiente de aprobación', ir: () => { App.estado.rect = null; return `#/facturas/${id}`; } });
  },

  /* ---------------- UI-18 ---------------- */
  dialogoIncobrable(id) {
    const f = DB.buscar('facturas', id);
    App.dialogo(`<h2>Declarar incobrable · ${H(f.numero)}</h2>
      <div class="sm" style="margin-bottom:10px">${H(nombreCliente(f.clienteId))} · Pendiente: ${Util.euros(ServicioFacturacion.pendiente(f))} · Vencimiento ${Util.fmtFecha(f.fechaVencimiento)}</div>
      ${campo('Motivo', '<textarea id="motivo-incobrable" oninput="document.getElementById(\'btn-incobrable\').disabled=!this.value.trim()"></textarea>', { obligatorio: true })}
      <div class="aviso wa">La factura <b>no</b> se marcará como pagada. Quedará como <b>Incobrable</b> y se detendrán sus recordatorios cuando se apruebe. Hasta entonces sigue su cobro normal.</div>
      <div class="pie-form"><button class="btn" onclick="App.cerrarDialogo()">Cancelar</button><button class="btn p" id="btn-incobrable" disabled onclick="Vistas.facturas.incobrable(${id})">Enviar a aprobación</button></div>`);
  },
  incobrable(id) {
    const motivo = document.getElementById('motivo-incobrable').value;
    App.cerrarDialogo();
    App.accion(() => {
      const f = DB.buscar('facturas', id);
      if (DB.primero('solicitudes', s => s.facturaId === id && s.tipo === 'INCOBRABLE' && s.estado === 'PENDIENTE')) throw new ErrorNegocio('Ya hay una solicitud pendiente para esta factura.');
      ServicioAprobaciones.solicitar('INCOBRABLE', ServicioFacturacion.pendiente(f), motivo, new DeclararIncobrable(id));
    }, { ok: 'Solicitud enviada: la factura sigue su cobro hasta que se apruebe' });
  },
};
