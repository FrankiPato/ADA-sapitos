/* UI-19 Aprobaciones, UI-20 Tarifas, UI-21 Dashboard, UI-22 Usuarios, UI-23 Configuración,
 * UI-24 Auditoría y estado, y la bandeja de mensajes simulada (CU-03, CU-20, CU-21, CU-22, CU-25, CU-26, CU-27) */
'use strict';

Vistas.admin = {
  /* ---------------- UI-19 ---------------- */
  aprobaciones({ pestana }) {
    const u = Sesion.usuario();
    const admin = Sesion.esAdmin();
    pestana = pestana || (admin ? 'pendientes' : 'mias');
    if (!admin && pestana === 'pendientes') pestana = 'mias';
    const filtros = {
      pendientes: s => s.estado === 'PENDIENTE',
      mias: s => s.solicitanteId === u.id,
      resueltas: s => s.estado !== 'PENDIENTE' && (admin || s.solicitanteId === u.id),
    };
    const lista = DB.donde('solicitudes', filtros[pestana]).sort((a, b) => b.fechaSolicitud.localeCompare(a.fechaSolicitud));
    const selId = lista.some(s => s.id === App.estado.solSel) ? App.estado.solSel : lista[0]?.id;
    const s = selId ? DB.buscar('solicitudes', selId) : null;
    let detalle = `<div class="aviso ok">✓ ${pestana === 'pendientes' ? 'No hay solicitudes pendientes.' : 'No hay solicitudes.'}</div>`;
    if (s) {
      const op = Operaciones.desdeSolicitud(s);
      const f = s.facturaId ? DB.buscar('facturas', s.facturaId) : null;
      const puede = ServicioAprobaciones.puedeResolver(s, u);
      detalle = `<div class="tarjeta"><h3>${H(TIPO_SOLICITUD[s.tipo])} · ${H(op.describir())}</h3>
        <div class="sm" style="margin-bottom:10px">Solicitada por <b>${H(nombreUsuario(s.solicitanteId))}</b> el ${Util.fmtFechaHora(s.fechaSolicitud)} · Motivo: «${H(s.motivo)}»</div>
        ${f ? `<table><tr><th>Concepto</th><th class="n">Cant.</th><th class="n">Dto.</th><th class="n">Importe</th></tr>${DB.donde('lineas', l => l.facturaId === f.id).map(l => `<tr><td>${H(l.concepto)}</td><td class="n">${String(l.cantidad).replace('.', ',')}</td><td class="n">${l.descuento} %</td><td class="n">${Util.euros(l.importe)}</td></tr>`).join('')}
          <tr><td colspan="3" class="b">Total</td><td class="n b">${Util.euros(f.total)}</td></tr></table>${f.rectificadaId ? `<p class="sm">Rectifica a <a href="#/facturas/${f.rectificadaId}">${H(DB.buscar('facturas', f.rectificadaId).numero)}</a>. Motivo: ${H(f.motivo)}</p>` : ''}` : ''}
        ${s.revisionId ? (r => `<p class="sm">Facturación anual: ${Util.euros(r.facturacion)} (${H(r.fuente)}, ${Util.fmtFecha(r.fechaDato)}) · Fecha de efecto: ${Util.fmtFecha(r.fechaEfecto)}</p>`)(DB.buscar('revisiones', s.revisionId)) : ''}
        ${s.estado === 'PENDIENTE' && admin ? `<div style="margin-top:10px">${campo('Comentario', '<input type="text" id="comentario-aprob">', { obligatorio: true })}</div>
          ${puede ? '' : `<div class="aviso wa">⚠ Debe aprobarla otro administrador: la solicitud es tuya y supera ${Util.euros(DB.parametroNum('umbral_separacion'))}. Los botones aparecen desactivados.</div>`}
          <div class="pie-form"><button class="btn d" ${puede ? '' : 'disabled'} onclick="Vistas.admin.resolver(${s.id}, false)">Rechazar</button><button class="btn p" ${puede ? '' : 'disabled'} onclick="Vistas.admin.resolver(${s.id}, true)">Aprobar</button></div>`
        : `<div class="aviso ${s.estado === 'PENDIENTE' ? 'in' : s.estado === 'APROBADA' ? 'ok' : 'er'}">${bdg('solicitud', s.estado)} ${s.estado === 'PENDIENTE' ? 'Esperando a que la revise un administrador.' : `por ${H(nombreUsuario(s.aprobadorId))} el ${Util.fmtFechaHora(s.fechaResolucion)}: «${H(s.comentario)}»`}</div>`}
      </div>`;
    }
    const tabs = [admin && ['pendientes', `Pendientes de aprobar (${DB.donde('solicitudes', filtros.pendientes).length})`], ['mias', 'Mis solicitudes'], ['resueltas', 'Resueltas']].filter(Boolean);
    return `${cabecera('Aprobaciones')}
      <div class="pestanas">${tabs.map(([k, t]) => `<button class="${k === pestana ? 'activa' : ''}" onclick="App.ir('#/aprobaciones/${k}')">${t}</button>`).join('')}</div>
      <div class="lado" style="grid-template-columns:480px 1fr">
        <div>${lista.length ? `<div class="tabla-marco"><table><tr><th>Tipo</th><th>Cliente</th><th>Solicitante</th><th class="n">Importe</th><th>Estado</th></tr>
          ${lista.map(x => { const op = Operaciones.desdeSolicitud(x); const cl = x.facturaId ? DB.buscar('facturas', x.facturaId)?.clienteId : x.revisionId ? DB.buscar('revisiones', x.revisionId).clienteId : DB.buscar('suscripciones', DB.buscar('excepciones', x.excepcionId).suscripcionId).clienteId;
            return `<tr class="clic ${x.id === selId ? 'sel' : ''}" onclick="App.estado.solSel=${x.id};App.render()"><td>${TIPO_SOLICITUD[x.tipo]}</td><td>${H(nombreCliente(cl))}</td><td>${H(nombreUsuario(x.solicitanteId))}</td>
            <td class="n">${x.importe ? Util.euros(x.importe) : '—'}</td><td>${bdg('solicitud', x.estado)}</td></tr>`; }).join('')}</table></div>` : ''}</div>
        ${detalle}
      </div>`;
  },
  resolver(id, aprobada) {
    const comentario = document.getElementById('comentario-aprob').value;
    App.accion(() => ServicioAprobaciones.resolver(DB.buscar('solicitudes', id), aprobada, comentario), { ok: aprobada ? 'Solicitud aprobada: se ha aplicado la operación' : 'Solicitud rechazada' });
  },

  /* ---------------- UI-20 ---------------- */
  tarifas() {
    const anio = Number(Util.hoy().slice(0, 4)) + 1;
    const clientes = DB.donde('clientes', c => ['ACTIVO', 'PAUSADO', 'PENDIENTE_ACTIVACION'].includes(c.estado));
    const revisados = clientes.filter(c => DB.primero('revisiones', r => r.clienteId === c.id && r.anio === anio)).length;
    return `${cabecera(`Revisión anual de tarifas ${anio}`, { ruta: 'Administración › Revisión de tarifas' })}
      <div class="aviso in">ℹ ${revisados} de ${clientes.length} clientes revisados. Los cambios se aplican desde la fecha de efecto y nunca modifican facturas anteriores (RB-03).</div>
      <div class="tabla-marco"><table><tr><th>Cliente</th><th>Rango actual</th><th class="n">Facturación anual</th><th>Fuente y fecha del dato</th><th>Rango propuesto</th><th>Estado</th><th></th></tr>
      ${clientes.map(c => {
        const s = ServicioClientes.suscripcionVigente(c.id);
        const r = DB.donde('revisiones', x => x.clienteId === c.id && x.anio === anio).pop();
        const actual = s ? DB.buscar('rangos', s.rangoId) : null;
        const estado = r ? { SIN_CAMBIO: ['Sin cambio', 'ok'], PENDIENTE_APROBACION: ['Pendiente de aprobación', 'in'], APLICADA: ['Aplicada', 'ok'], RECHAZADA: ['Rechazada', 'er'] }[r.estado] : ['Pendiente de dato', 'ne'];
        return `<tr><td>${H(c.razonSocial)}</td><td>${actual ? `${actual.nombre} · ${Util.euros(actual.precio)}` : '—'}</td><td class="n">${r ? Util.euros(r.facturacion) : '<span class="mut">sin dato</span>'}</td>
          <td>${r ? `${H(r.fuente)} · ${Util.fmtFecha(r.fechaDato)}` : '—'}</td><td>${r ? `<b>${DB.buscar('rangos', r.rangoPropuestoId).nombre} · ${Util.euros(DB.buscar('rangos', r.rangoPropuestoId).precio)}</b>` : '—'}</td>
          <td><span class="bdg ${estado[1]}">${estado[0]}</span></td><td>${!r || r.estado === 'RECHAZADA' ? (s ? `<button class="btn s" onclick="Vistas.admin.dialogoRevision(${c.id})">Introducir dato</button>` : '') : ''}</td></tr>`; }).join('')}
      </table></div>`;
  },
  dialogoRevision(clienteId) {
    App.dialogo(`<h2>Revisión de tarifa · ${H(nombreCliente(clienteId))}</h2><form onsubmit="Vistas.admin.guardarRevision(event, ${clienteId})">
      ${campo('Facturación anual del cliente (€)', '<input type="text" name="facturacion" placeholder="1.350.000" oninput="Vistas.admin.previewRango(this.value)">', { obligatorio: true })}
      <div id="rango-propuesto" class="aviso in">Escribe la facturación para ver el rango que le corresponde.</div>
      <div class="rejilla g2" style="gap:0 12px">${campo('Fuente del dato', '<input type="text" name="fuente" placeholder="Cuentas anuales">', { obligatorio: true })}${campo('Fecha del dato', `<input type="date" name="fechaDato" value="${Util.hoy()}">`, { obligatorio: true })}</div>
      ${campo('Fecha de efecto del nuevo precio', `<input type="date" name="fechaEfecto" value="${Util.primeroMesSiguiente(Util.hoy())}">`, { obligatorio: true, ayuda: 'Si el rango cambia, se crea una solicitud de aprobación. Si se rechaza, se mantiene la tarifa anterior.' })}
      <div class="pie-form"><button type="button" class="btn" onclick="App.cerrarDialogo()">Cancelar</button><button class="btn p">Proponer cambio</button></div></form>`);
  },
  previewRango(valor) {
    const r = ServicioClientes.rangoParaFacturacion(Util.aCentimos(valor));
    document.getElementById('rango-propuesto').innerHTML = r ? `Rango propuesto: <b>${r.nombre} · ${Util.euros(r.precio)}/mes</b>` : 'Importe no válido.';
  },
  guardarRevision(e, clienteId) {
    e.preventDefault();
    const d = leerFormulario(e.target);
    const fact = Util.aCentimos(d.facturacion);
    if (!(fact >= 0) || !d.fuente || !d.fechaDato || !d.fechaEfecto) return App.toast('Rellena todos los campos.', true);
    App.cerrarDialogo();
    App.accion(() => {
      const s = ServicioClientes.suscripcionVigente(clienteId);
      const propuesto = ServicioClientes.rangoParaFacturacion(fact);
      const r = DB.insertar('revisiones', { clienteId, anio: Number(Util.hoy().slice(0, 4)) + 1, facturacion: fact, fuente: d.fuente, fechaDato: d.fechaDato, rangoActualId: s.rangoId, rangoPropuestoId: propuesto.id, fechaEfecto: d.fechaEfecto,
        estado: propuesto.id === s.rangoId ? 'SIN_CAMBIO' : 'PENDIENTE_APROBACION' });
      Comun.auditar('Revisión de tarifa', `Cliente ${nombreCliente(clienteId)}`, DB.buscar('rangos', s.rangoId).nombre, propuesto.nombre);   // RevisionTarifa.proponerRango()
      if (r.estado === 'PENDIENTE_APROBACION') ServicioAprobaciones.solicitar('CAMBIO_TARIFA', propuesto.precio, `Revisión anual: facturación de ${Util.euros(fact)}`, new AplicarCambioTarifa(r.id));
      return r;
    }, { ok: r => r.estado === 'SIN_CAMBIO' ? 'El rango no cambia: revisión registrada' : 'Cambio de tarifa enviado a aprobación' });
  },

  /* ---------------- UI-21 ---------------- */
  dashboard() {
    const periodo = App.estado.periodoDash || 'mes';
    const hoy = Util.hoy();
    const inicio = { semana: Util.sumarDias(hoy, -6), mes: Util.primeroDeMes(hoy), trimestre: Util.iso(new Date(Util.fecha(hoy).getFullYear(), Math.floor(Util.fecha(hoy).getMonth() / 3) * 3, 1)), anio: hoy.slice(0, 4) + '-01-01' }[periodo];
    const emitidas = DB.donde('facturas', f => f.numero && !['RECTIFICADA', 'ANULADA'].includes(f.estado));
    const enPeriodo = emitidas.filter(f => f.fechaEmision >= inicio && f.fechaEmision <= hoy);
    const facturado = enPeriodo.reduce((s, f) => s + f.total, 0);
    const conc = DB.donde('conciliaciones', c => !c.deshecha && c.tipo !== 'TRASLADO' && c.fecha.slice(0, 10) >= inicio && c.fecha.slice(0, 10) <= hoy);
    const cobrado = conc.reduce((s, c) => s + c.importe, 0);
    const pendiente = emitidas.reduce((s, f) => s + Math.max(0, ServicioFacturacion.pendiente(f)), 0);
    const vencido = emitidas.filter(f => f.estado === 'VENCIDA').reduce((s, f) => s + ServicioFacturacion.pendiente(f), 0);
    const pagadas = emitidas.filter(f => f.estado === 'PAGADA');
    const tiempos = pagadas.map(f => { const c = DB.donde('conciliaciones', x => x.facturaId === f.id && !x.deshecha).pop(); return c ? Util.diasEntre(f.fechaEmision, c.fecha.slice(0, 10)) : null; }).filter(x => x !== null);
    const medio = tiempos.length ? (tiempos.reduce((a, b) => a + b, 0) / tiempos.length).toFixed(1).replace('.', ',') : '—';
    const meses = [-5, -4, -3, -2, -1, 0].map(k => { const f = Util.fecha(hoy); return Util.iso(new Date(f.getFullYear(), f.getMonth() + k, 1)); });
    const datosMes = meses.map(m => {
      const fin = Util.finDeMes(m);
      const fact = emitidas.filter(f => f.fechaEmision >= m && f.fechaEmision <= fin);
      return { m, fact: fact.reduce((s, f) => s + f.total, 0), cob: DB.donde('conciliaciones', c => !c.deshecha && c.tipo !== 'TRASLADO' && c.fecha.slice(0, 10) >= m && c.fecha.slice(0, 10) <= fin).reduce((s, c) => s + c.importe, 0),
        ven: fact.filter(f => f.estado === 'VENCIDA').reduce((s, f) => s + ServicioFacturacion.pendiente(f), 0) };
    });
    const max = Math.max(1, ...datosMes.flatMap(d => [d.fact, d.cob]));
    const deudores = DB.tabla('clientes').map(c => [c, ServicioClientes.saldo(c.id).pendiente]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const prevision = DB.donde('suscripciones', s => s.estado === 'ACTIVA' || (s.estado === 'PENDIENTE')).reduce((s, x) => s + Math.round(ServicioClientes.precioVigente(x, Util.primeroMesSiguiente(hoy)) * 1.21), 0);
    const cifra = (t, v, clase, filtro) => `<button class="contador ${clase}" onclick="App.estado.filtrosFacturas=${H(JSON.stringify(filtro))};App.ir('#/facturas')"><div class="t">${t}</div><div class="v">${v}</div><div class="sm" style="color:var(--verde)">Ver facturas ›</div></button>`;
    return `${cabecera('Dashboard', { ruta: 'Administración › Dashboard e informes', acciones: '<button class="btn" onclick="Vistas.admin.dialogoGestoria()">Paquete para la gestoría</button><button class="btn p" onclick="document.getElementById(\'informe\').scrollIntoView()">Generar informe</button>' })}
      <div class="fila" style="margin-bottom:12px">${[['semana', 'Semana'], ['mes', 'Mes'], ['trimestre', 'Trimestre'], ['anio', 'Año']].map(([k, t]) => `<button class="btn s ${k === periodo ? 'p' : ''}" onclick="App.estado.periodoDash='${k}';App.render()">${t}</button>`).join('')}
        <span class="mut sm">Desde el ${Util.fmtFecha(inicio)} hasta hoy</span></div>
      <div class="rejilla g5" style="margin-bottom:14px">
        ${cifra('Facturado', Util.euros(facturado), 'az', { desde: inicio, hasta: hoy })}${cifra('Cobrado', Util.euros(cobrado), 've', { estado: 'PAGADA', desde: inicio })}
        ${cifra('Pendiente (total)', Util.euros(pendiente), 'am', { estado: 'PENDIENTES' })}${cifra('Vencido', Util.euros(vencido), 'ro', { estado: 'VENCIDA' })}
        <div class="contador" style="cursor:default"><div class="t">Tiempo medio de cobro</div><div class="v">${medio} días</div></div></div>
      <div class="lado">
        <div class="tarjeta"><h3>Facturado, cobrado y vencido por mes</h3>
          <div class="barras">${datosMes.map(d => `<div class="grupo-barra" title="${Util.nombreMes(d.m)}: facturado ${Util.euros(d.fact)}, cobrado ${Util.euros(d.cob)}, vencido ${Util.euros(d.ven)}">
            <i style="height:${d.fact / max * 100}%;background:var(--verde)"></i><i style="height:${d.cob / max * 100}%;background:var(--verde-medio)"></i><i style="height:${d.ven / max * 100}%;background:#c62828"></i></div>`).join('')}</div>
          <div class="fila sm mut" style="justify-content:space-around">${datosMes.map(d => `<span>${Util.nombreMes(d.m).slice(0, 3)}</span>`).join('')}</div>
          <div class="leyenda"><span style="--c:var(--verde)">Facturado</span><span style="--c:var(--verde-medio)">Cobrado</span><span style="--c:#c62828">Vencido</span></div>
          <div class="sm" style="margin-top:8px">Previsión de ingresos recurrentes del mes que viene: <b>${Util.euros(prevision)}</b> (IVA incluido)</div></div>
        <div class="tarjeta"><h3>Clientes con mayor deuda</h3><table>${deudores.map(([c, v]) => `<tr class="clic" onclick="App.ir('#/clientes/${c.id}')"><td>${H(c.razonSocial)}</td><td class="n">${Util.euros(v)}</td></tr>`).join('') || '<tr><td class="mut">Ningún cliente debe nada.</td></tr>'}</table></div>
      </div>
      <div class="tarjeta" id="informe" style="margin-top:14px"><h3>Generar informe</h3><form onsubmit="Vistas.admin.informe(event)"><div class="fila">
        <input type="date" name="desde" value="${inicio}" style="width:150px"><input type="date" name="hasta" value="${hoy}" style="width:150px">
        <select name="cliente" style="width:180px">${opciones(DB.tabla('clientes').map(c => [c.id, c.razonSocial]), '', 'Cliente: todos')}</select>
        <select name="responsable" style="width:160px">${opciones(DB.tabla('usuarios').map(u => [u.id, u.nombre]), '', 'Responsable: todos')}</select>
        <select name="pais" style="width:130px">${opciones([...new Set(DB.tabla('clientes').map(c => c.pais))].map(p => [p, p]), '', 'País: todos')}</select>
        <select name="estado" style="width:170px">${opciones(Object.entries(ESTADOS.factura).map(([k, v]) => [k, v[0]]), '', 'Estado: todos')}</select>
        <select name="tipo" style="width:140px">${opciones(Object.entries(TIPO_FACTURA), '', 'Tipo: todos')}</select>
        <button class="btn" name="formato" value="csv">Exportar CSV</button><button class="btn" name="formato" value="pdf">Exportar PDF</button></div></form>
        <div class="ayuda">Si no hay datos en el periodo, se avisa en lugar de descargar un fichero vacío.</div></div>`;
  },
  filasInforme(d) {
    return DB.donde('facturas', f => {
      const c = DB.buscar('clientes', f.clienteId);
      return f.numero && f.fechaEmision >= d.desde && f.fechaEmision <= d.hasta && (!d.cliente || f.clienteId === Number(d.cliente))
        && (!d.responsable || c.responsableId === Number(d.responsable)) && (!d.pais || c.pais === d.pais) && (!d.estado || f.estado === d.estado) && (!d.tipo || f.tipo === d.tipo);
    }).sort((a, b) => a.fechaEmision.localeCompare(b.fechaEmision));
  },
  informe(e) {
    e.preventDefault();
    const formato = e.submitter?.value || 'csv';
    const d = leerFormulario(e.target);
    const filas = this.filasInforme(d);
    if (!filas.length) return App.toast('No hay datos para este periodo con esos filtros.', true);
    Comun.auditar('Generar informe', `Informe ${formato.toUpperCase()} ${Util.fmtFecha(d.desde)}–${Util.fmtFecha(d.hasta)}`);
    DB.guardar();
    if (formato === 'csv') {
      Util.descargar(`informe_${d.desde}_${d.hasta}.csv`, 'Número;Cliente;País;Tipo;Emisión;Estado;Base;Impuestos;Total;Cobrado;Pendiente\n' + filas.map(f => {
        const c = DB.buscar('clientes', f.clienteId);
        return [f.numero, c.razonSocial, c.pais, TIPO_FACTURA[f.tipo], Util.fmtFecha(f.fechaEmision), ESTADOS.factura[f.estado][0], Util.decimal(f.base), Util.decimal(f.impuestos), Util.decimal(f.total), Util.decimal(ServicioFacturacion.aplicado(f)), Util.decimal(Math.max(0, ServicioFacturacion.pendiente(f)))].join(';');
      }).join('\n'));
      return;
    }
    const total = filas.reduce((s, f) => s + f.total, 0);
    const v = window.open('', '_blank');
    v.document.write(`<html><head><title>Informe ${d.desde} ${d.hasta}</title><link rel="stylesheet" href="css/estilos.css"></head><body style="padding:24px;background:#fff">
      <h1>🐸 Turbine · Informe de facturación</h1><p class="mut">Del ${Util.fmtFecha(d.desde)} al ${Util.fmtFecha(d.hasta)} · Generado el ${Util.ahora()} por ${H(Sesion.usuario().nombre)}</p>
      <table><tr><th>Número</th><th>Cliente</th><th>Tipo</th><th>Emisión</th><th>Estado</th><th class="n">Total</th></tr>${filas.map(f => `<tr><td>${H(f.numero)}</td><td>${H(nombreCliente(f.clienteId))}</td><td>${TIPO_FACTURA[f.tipo]}</td><td>${Util.fmtFecha(f.fechaEmision)}</td><td>${ESTADOS.factura[f.estado][0]}</td><td class="n">${Util.euros(f.total)}</td></tr>`).join('')}
      <tr><td colspan="5" class="b">Total (${filas.length} facturas)</td><td class="n b">${Util.euros(total)}</td></tr></table><script>setTimeout(()=>print(),300)<\/script></body></html>`);
    v.document.close();
  },
  dialogoGestoria() {
    const hoy = Util.hoy();
    App.dialogo(`<h2>Paquete para la gestoría</h2><p class="sm mut">Descarga en un CSV todas las facturas emitidas del periodo con sus importes, impuestos y cobros.</p>
      <form onsubmit="Vistas.admin.gestoria(event)">${campo('Periodo', `<select name="periodo">${opciones([['mes', `Mes anterior (${Util.nombreMes(Util.sumarDias(Util.primeroDeMes(hoy), -1))})`], ['trimestre', 'Trimestre anterior']], 'mes')}</select>`)}
      <div class="pie-form"><button type="button" class="btn" onclick="App.cerrarDialogo()">Cancelar</button><button class="btn p">Descargar</button></div></form>`);
  },
  gestoria(e) {
    e.preventDefault();
    const hoy = Util.fecha(Util.hoy());
    const tri = leerFormulario(e.target).periodo === 'trimestre';
    const ini = tri ? new Date(hoy.getFullYear(), Math.floor(hoy.getMonth() / 3) * 3 - 3, 1) : new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
    const fin = tri ? new Date(ini.getFullYear(), ini.getMonth() + 3, 0) : new Date(ini.getFullYear(), ini.getMonth() + 1, 0);
    const filas = this.filasInforme({ desde: Util.iso(ini), hasta: Util.iso(fin) });
    App.cerrarDialogo();
    if (!filas.length) return App.toast('No hay facturas en ese periodo.', true);
    Util.descargar(`gestoria_${Util.iso(ini)}_${Util.iso(fin)}.csv`, 'Número;Fecha;Cliente;NIF;País;Base;IVA;Total;Estado\n' + filas.map(f => [f.numero, Util.fmtFecha(f.fechaEmision), f.datosFiscales.razonSocial, f.datosFiscales.idFiscal, f.datosFiscales.pais, Util.decimal(f.base), Util.decimal(f.impuestos), Util.decimal(f.total), ESTADOS.factura[f.estado][0]].join(';')).join('\n'));
    Comun.auditar('Paquete para la gestoría', `${Util.fmtFecha(Util.iso(ini))}–${Util.fmtFecha(Util.iso(fin))}`);
    DB.guardar();
  },

  /* ---------------- UI-22 ---------------- */
  usuarios() {
    const sel = App.estado.usuarioSel ? DB.buscar('usuarios', App.estado.usuarioSel) : null;
    const nuevo = App.estado.usuarioSel === 'nuevo';
    const asignaciones = sel ? DB.donde('asignaciones', a => a.usuarioId === sel.id) : [];
    const roles = Object.entries(NOMBRE_ROL).filter(([k]) => Sesion.esSuper() || k !== 'SUPERADMINISTRADOR');
    const formulario = (sel || nuevo) ? `<div class="tarjeta"><h3>${nuevo ? 'Nuevo usuario' : `Editar usuario · ${H(sel.nombre)}`}</h3>
      <form onsubmit="Vistas.admin.guardarUsuario(event, ${sel ? sel.id : 'null'})">
        ${campo('Nombre', `<input type="text" name="nombre" value="${H(sel?.nombre || '')}">`, { obligatorio: true })}
        ${campo('Email corporativo', `<input type="email" name="email" value="${H(sel?.email || '')}">`, { obligatorio: true })}
        ${campo('Rol', `<select name="rol">${opciones(roles, sel?.rol || 'OPERATIVO')}</select>`, { obligatorio: true })}
        ${nuevo ? '<div class="ayuda">Contraseña inicial de prueba: sapitos (en la versión real se envía un enlace para crearla).</div>' : ''}
        <div class="pie-form">${sel && sel.activo && sel.id !== Sesion.usuario().id ? `<button type="button" class="btn d" onclick="Vistas.admin.desactivar(${sel.id})">Desactivar usuario</button>` : ''}
          <button type="button" class="btn" onclick="App.estado.usuarioSel=null;App.render()">Cancelar</button><button class="btn p">Guardar</button></div></form>
      ${sel && sel.rol === 'OPERATIVO' ? `<h3 style="margin-top:14px">Clientes asignados (${asignaciones.length})</h3>
        <table>${asignaciones.map(a => `<tr><td>${H(nombreCliente(a.clienteId))}</td><td class="sm">${a.tipo === 'HABITUAL' ? 'Permanente' : `Sustitución · ${Util.fmtFecha(a.desde)} – ${Util.fmtFecha(a.hasta)}`}</td>
          <td><button class="enlace sm" onclick="Vistas.admin.quitarAsignacion(${a.id})">Quitar</button></td></tr>`).join('')}</table>
        <form class="fila" style="margin-top:8px" onsubmit="Vistas.admin.asignar(event, ${sel.id})"><select name="clienteId" style="flex:1">${opciones(DB.donde('clientes', c => c.estado !== 'INACTIVO' && !asignaciones.some(a => a.clienteId === c.id)).map(c => [c.id, c.razonSocial]), '', 'Elige un cliente')}</select>
          <select name="tipo" style="width:140px" onchange="this.form.querySelectorAll('[type=date]').forEach(x=>x.classList.toggle('oculto', this.value==='HABITUAL'))">${opciones([['HABITUAL', 'Permanente'], ['SUSTITUCION', 'Sustitución']], 'HABITUAL')}</select>
          <input type="date" name="desde" class="oculto" style="width:140px"><input type="date" name="hasta" class="oculto" style="width:140px"><button class="btn s p">+ Asignar</button></form>` : ''}
    </div>` : '<div class="tarjeta mut">Elige un usuario para editarlo.</div>';
    return `${cabecera('Usuarios', { ruta: 'Administración › Usuarios', acciones: '<button class="btn p" onclick="App.estado.usuarioSel=\'nuevo\';App.render()">+ Nuevo usuario</button>' })}
      <div class="lado" style="grid-template-columns:1fr 440px">
        <div class="tabla-marco"><table><tr><th>Nombre</th><th>Email</th><th>Rol</th><th class="n">Clientes</th><th>Estado</th></tr>
          ${DB.tabla('usuarios').map(u => `<tr class="clic ${sel?.id === u.id ? 'sel' : ''}" onclick="App.estado.usuarioSel=${u.id};App.render()"><td>${H(u.nombre)}</td><td>${H(u.email)}</td><td>${NOMBRE_ROL[u.rol]}</td>
            <td class="n">${u.rol === 'OPERATIVO' ? DB.donde('asignaciones', a => a.usuarioId === u.id).length : 'todos'}</td><td>${u.activo ? '<span class="bdg ok">Activo</span>' : '<span class="bdg ne">Desactivado</span>'}</td></tr>`).join('')}</table></div>
        ${formulario}</div>`;
  },
  guardarUsuario(e, id) {
    e.preventDefault();
    App.accion(() => ServicioUsuarios.guardar(leerFormulario(e.target), id), { ok: 'Usuario guardado', ir: u => { App.estado.usuarioSel = u.id; return '#/usuarios'; } });
  },
  desactivar(id) {
    if (!confirm('El usuario no podrá entrar y se cerrarán sus sesiones. Lo que hizo queda registrado. ¿Desactivarlo?')) return;
    App.accion(() => ServicioUsuarios.desactivar(DB.buscar('usuarios', id)), { ok: 'Usuario desactivado. Sus sesiones se han cerrado' });
  },
  asignar(e, usuarioId) {
    e.preventDefault();
    const d = leerFormulario(e.target);
    App.accion(() => ServicioUsuarios.asignar(usuarioId, d.clienteId, d.tipo, d.desde, d.hasta), { ok: 'Cliente asignado' });
  },
  quitarAsignacion(id) {
    App.accion(() => { const a = DB.buscar('asignaciones', id); DB.borrar('asignaciones', x => x.id === id); Comun.auditar('Quitar asignación', `Usuario ${DB.buscar('usuarios', a.usuarioId).email}`, nombreCliente(a.clienteId), null); }, { ok: 'Asignación quitada' });
  },

  /* ---------------- UI-23 ---------------- */
  configuracion() {
    const params = Object.entries(DB.datos.parametros).filter(([, p]) => p.tipo !== 'oculto');
    const secciones = [...new Set(params.map(([, p]) => p.seccion))];
    const seccion = App.estado.seccionConfig || secciones[0];
    return `${cabecera('Configuración', { ruta: 'Sistema › Configuración' })}
      <div class="lado" style="grid-template-columns:240px 1fr">
        <div class="tarjeta" style="padding:8px">${secciones.map(s => `<button class="btn ${s === seccion ? 'p' : ''}" style="display:block;width:100%;text-align:left;margin-bottom:4px;border:0" onclick="App.estado.seccionConfig='${s}';App.render()">${s}</button>`).join('')}
          <div class="ayuda" style="padding:6px">Series, impuestos, rangos y plantillas se cargan con los datos de prueba.</div></div>
        <div class="tarjeta"><h3>${H(seccion)}</h3><form onsubmit="Vistas.admin.guardarConfig(event)"><div class="rejilla g2" style="gap:0 16px">
          ${params.filter(([, p]) => p.seccion === seccion).map(([k, p]) => campo(H(p.descripcion), `<input type="text" name="${k}" value="${H(p.tipo === 'importe' ? Util.decimal(p.valor) : p.valor)}">`, { obligatorio: true })).join('')}</div>
          <div class="aviso in">ℹ Los cambios solo afectan a las facturas nuevas. Las facturas ya emitidas no cambian. El cambio queda registrado en la auditoría.</div>
          <div class="pie-form"><button type="button" class="btn" onclick="App.render()">Descartar cambios</button><button class="btn p">Guardar</button></div></form></div></div>`;
  },
  guardarConfig(e) {
    e.preventDefault();
    App.accion(() => ServicioConfiguracion.guardar(leerFormulario(e.target)), { ok: 'Configuración guardada' });
  },

  /* ---------------- UI-24 ---------------- */
  sistema() {
    const pestana = App.estado.pestanaSistema || 'estado';
    let cuerpo;
    if (pestana === 'estado') {
      const ej = DB.tabla('ejecuciones').slice().sort((a, b) => b.inicio.localeCompare(a.inicio));
      const ultimaFact = ej.find(e => e.proceso === 'FACTURACION_MENSUAL');
      const errores7 = ej.filter(e => e.fallos && e.inicio.slice(0, 10) >= Util.sumarDias(Util.hoy(), -7)).length;
      cuerpo = `<div class="rejilla g4" style="margin-bottom:14px">
        <div class="contador ${ultimaFact?.fallos ? 'am' : 've'}" style="cursor:default"><div class="t">Última generación de facturas</div><div class="b">${ultimaFact ? `${Util.fmtFechaHora(ultimaFact.inicio)} · ${ultimaFact.procesados} facturas` : '—'}</div>${ultimaFact?.fallos ? `<div class="msg-error">${ultimaFact.fallos} fallo(s)</div>` : ''}</div>
        <div class="contador az" style="cursor:default"><div class="t">Mensajes enviados hoy</div><div class="v">${DB.donde('bandejaMensajes', m => m.fecha.startsWith(Util.hoy())).length}</div></div>
        <div class="contador ${errores7 ? 'ro' : 've'}" style="cursor:default"><div class="t">Ejecuciones con errores (7 días)</div><div class="v">${errores7}</div></div>
        <div class="contador ve" style="cursor:default"><div class="t">Copia de seguridad</div><div class="b">Datos guardados en el navegador ✓</div></div></div>
        <div class="tarjeta" style="margin-bottom:14px"><h3>Herramientas de simulación (prototipo)</h3>
          <div class="fila"><button class="btn p" onclick="Vistas.admin.ejecutarProcesos()">▶ Ejecutar los procesos del día</button>
            <label class="sm">Fecha del sistema: <input type="date" value="${Util.hoy()}" style="width:160px" onchange="Vistas.admin.simularFecha(this.value)"></label>
            ${DB.parametro('fecha_simulada') ? '<button class="enlace sm" onclick="Vistas.admin.simularFecha(\'\')">Volver a la fecha real</button>' : ''}
            <label class="check sm"><input type="checkbox" ${DB.parametro('stripe_disponible') === 'SI' ? 'checked' : ''} onchange="DB.fijarParametro('stripe_disponible', this.checked?'SI':'NO');DB.guardar();App.toast(this.checked?'Stripe simulado responde':'Stripe simulado deja de responder')"> Stripe simulado disponible</label>
            <button class="btn" onclick="Vistas.admin.dialogoPagoStripe()">+ Simular pago recibido en Stripe</button></div>
          <div class="ayuda">En la versión real el Planificador se lanza solo cada día. Aquí se lanza al abrir la aplicación por primera vez cada día, o con este botón. Cambiar la fecha permite probar el día 1, los vencimientos o los recordatorios.</div></div>
        <div class="tabla-marco"><table><tr><th>Proceso</th><th>Periodo</th><th>Inicio</th><th class="n">Procesados</th><th class="n">Fallos</th><th>Resultado</th></tr>
          ${ej.slice(0, 25).map(e => `<tr class="${e.correcta ? '' : 'mal'}"><td>${e.proceso.replace(/_/g, ' ').toLowerCase()}</td><td>${H(e.periodo)}</td><td>${Util.fmtFechaHora(e.inicio)}</td><td class="n">${e.procesados}</td><td class="n">${e.fallos}</td>
            <td>${e.correcta ? '<span class="bdg ok">Correcto</span>' : `<span class="bdg er">Con fallos</span> <span class="sm">${H(e.detalle.slice(-1)[0] || '')}</span>`}</td></tr>`).join('')}</table></div>`;
    } else {
      const f = App.estado.filtroAud || {};
      const lista = DB.tabla('auditoria').filter(a => (!f.usuario || a.usuarioId === Number(f.usuario)) && (!f.texto || Util.normalizar(`${a.accion} ${a.elemento}`).includes(Util.normalizar(f.texto)))
        && (!f.desde || a.fecha >= f.desde)).slice().sort((a, b) => b.fecha.localeCompare(a.fecha));
      cuerpo = `<div class="fila" style="margin-bottom:8px"><select style="width:200px" onchange="App.estado.filtroAud={...App.estado.filtroAud,usuario:this.value};App.render()">${opciones(DB.tabla('usuarios').map(u => [u.id, u.nombre]), f.usuario || '', 'Usuario: todos')}</select>
        <input type="search" style="width:260px" placeholder="Acción o cliente" value="${H(f.texto || '')}" onchange="App.estado.filtroAud={...App.estado.filtroAud,texto:this.value};App.render()">
        <input type="date" style="width:160px" value="${H(f.desde || '')}" onchange="App.estado.filtroAud={...App.estado.filtroAud,desde:this.value};App.render()"><span class="mut sm">Solo lectura: no se puede modificar ni borrar (NFR-21).</span></div>
        <div class="tabla-marco"><table><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Elemento</th><th>Antes → Después</th></tr>
          ${lista.slice(0, 150).map(a => `<tr><td>${Util.fmtFechaHora(a.fecha)}</td><td>${H(nombreUsuario(a.usuarioId))}</td><td>${H(a.accion)}</td><td>${H(a.elemento)}</td><td class="sm">${a.antes !== null || a.despues !== null ? `${H(a.antes ?? '—')} → ${H(a.despues ?? '—')}` : '—'}</td></tr>`).join('')}</table></div>
        <div class="paginacion"><span>${lista.length} registros</span></div>`;
    }
    return `${cabecera('Auditoría y estado del sistema', { ruta: 'Sistema › Auditoría y estado' })}
      <div class="pestanas">${[['estado', 'Estado del sistema'], ['auditoria', 'Auditoría']].map(([k, t]) => `<button class="${k === pestana ? 'activa' : ''}" onclick="App.estado.pestanaSistema='${k}';App.render()">${t}</button>`).join('')}</div>${cuerpo}`;
  },
  ejecutarProcesos() {
    App.accion(() => Planificador.ejecutarTareasDelDia(Util.hoy()), { ok: r => `Procesos ejecutados: ${r.map(e => `${e.proceso.toLowerCase().replace(/_/g, ' ')} ${e.correcta ? '✓' : '✗'}`).join(' · ')}` });
  },
  simularFecha(fecha) {
    DB.fijarParametro('fecha_simulada', fecha);
    DB.guardar();
    App.toast(fecha ? `Fecha del sistema: ${Util.fmtFecha(fecha)}. Se lanzan los procesos de ese día.` : 'Se vuelve a la fecha real');
    App.render();
  },
  dialogoPagoStripe() {
    const pendientes = DB.donde('facturas', f => ESTADOS_PENDIENTES.includes(f.estado));
    App.dialogo(`<h2>Simular pago recibido en Stripe</h2><p class="sm mut">Crea un pago en el Stripe simulado. Llegará a la aplicación en la siguiente conciliación (botón «Ejecutar los procesos del día»).</p>
      <form onsubmit="Vistas.admin.crearPagoStripe(event)">
      ${campo('Factura que paga (referencia)', `<select name="factura" onchange="this.form.importe.value=this.selectedOptions[0].dataset.importe||''">${'<option value="" data-importe="">Sin referencia</option>' + pendientes.map(f => `<option value="${f.numero}" data-importe="${Util.decimal(ServicioFacturacion.pendiente(f))}">${H(f.numero)} · ${H(nombreCliente(f.clienteId))} · ${Util.euros(ServicioFacturacion.pendiente(f))}</option>`).join('')}</select>`)}
      <div class="rejilla g2" style="gap:0 12px">${campo('Importe (€)', '<input type="text" name="importe">', { obligatorio: true })}${campo('Ordenante', '<input type="text" name="ordenante" placeholder="NOMBRE DEL CLIENTE">')}</div>
      <div class="pie-form"><button type="button" class="btn" onclick="App.cerrarDialogo()">Cancelar</button><button class="btn p">Crear pago</button></div></form>`);
  },
  crearPagoStripe(e) {
    e.preventDefault();
    const d = leerFormulario(e.target);
    const importe = Util.aCentimos(d.importe);
    if (!(importe > 0)) return App.toast('Importe no válido.', true);
    const f = d.factura ? DB.primero('facturas', x => x.numero === d.factura) : null;
    DB.insertar('stripePaymentIntents', { id: 'pi_' + Math.random().toString(36).slice(2, 14), amount: importe, currency: 'eur', created: Math.floor(Date.now() / 1000),
      metadata: d.factura ? { factura: d.factura } : {}, billing_details: { name: d.ordenante || (f ? nombreCliente(f.clienteId).toUpperCase() : 'DESCONOCIDO') }, description: 'Pago simulado' });
    DB.guardar();
    App.cerrarDialogo();
    App.toast('Pago creado en Stripe simulado. Ejecuta los procesos del día para conciliarlo.');
  },

  /* ---------------- Bandeja de mensajes simulada ---------------- */
  bandeja() {
    const msgs = DB.tabla('bandejaMensajes').slice().reverse();
    const dentro = !!Sesion.usuario();
    const tabla = `${cabecera('Bandeja de mensajes (simulada)', { ruta: 'Lo que «envían» el servicio de email y el de WhatsApp simulados' })}
      ${msgs.length ? `<div class="tabla-marco"><table><tr><th>Fecha</th><th>Canal</th><th>Destinatario</th><th>Asunto / plantilla</th><th>Mensaje</th><th>Estado</th></tr>
        ${msgs.slice(0, 100).map(m => `<tr><td>${Util.fmtFechaHora(m.fecha)}</td><td>${m.canal === 'EMAIL' ? '✉ Email' : '💬 WhatsApp'}</td><td>${H(m.destinatario)}</td><td>${H(m.asunto)}</td>
          <td class="sm">${m.canal === 'EMAIL' ? m.texto.replace(/(#\/nueva-contrasena\/\w+)/, '<a href="$1">$1</a>') : H(m.texto)}${m.adjunto ? `<div class="mut">📎 ${H(m.adjunto)}</div>` : ''}</td>
          <td><span class="bdg ${['SENT', 'DELIVERED'].includes(m.estado) ? 'ok' : 'er'}">${{ SENT: 'Enviado', DELIVERED: 'Entregado', BOUNCED: 'Rebotado', ERROR: 'Error' }[m.estado]}</span></td></tr>`).join('')}</table></div>`
      : '<p class="mut">Todavía no se ha enviado ningún mensaje desde que se cargaron los datos.</p>'}`;
    return dentro ? tabla : `<div style="padding:24px">${tabla}<p><a href="#/login">‹ Volver al inicio de sesión</a></p></div>`;
  },
};
