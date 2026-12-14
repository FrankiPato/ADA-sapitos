/* Capa de presentación: arranque, rutas (#/...), estructura común de las pantallas y utilidades de la interfaz. */
'use strict';

const H = Util.esc;
const Vistas = {};

const ESTADOS = {
  factura: { BORRADOR: ['Borrador', 'ne'], PENDIENTE_APROBACION: ['Pendiente de aprobación', 'in'], EMITIDA: ['Emitida', 'in'], ENVIADA: ['Enviada', 'in'],
    ENVIO_FALLIDO: ['Envío fallido', 'er'], VENCIDA: ['Vencida', 'er'], PAGADA: ['Pagada', 'ok'], EN_DISPUTA: ['En disputa', 'wa'],
    DIFERENCIA_IMPORTE: ['Diferencia de importe', 'wa'], RECTIFICADA: ['Rectificada', 'ne'], ANULADA: ['Anulada', 'ne'], INCOBRABLE: ['Incobrable', 'er'] },
  cliente: { PENDIENTE_ACTIVACION: ['Pendiente de activación', 'in'], ACTIVO: ['Activo', 'ok'], PAUSADO: ['Pausado', 'wa'], BAJA_SOLICITADA: ['Baja solicitada', 'er'], INACTIVO: ['Inactivo', 'ne'] },
  suscripcion: { PENDIENTE: ['Pendiente', 'in'], ACTIVA: ['Activa', 'ok'], PAUSADA: ['Pausada', 'wa'], FINALIZADA: ['Finalizada', 'ne'] },
  pago: { ASOCIADO: ['Asociado', 'ok'], PENDIENTE_ASOCIAR: ['Pendiente de asociar', 'in'], CON_DIFERENCIA: ['Con diferencia', 'wa'] },
  solicitud: { PENDIENTE: ['Pendiente', 'in'], APROBADA: ['Aprobada', 'ok'], RECHAZADA: ['Rechazada', 'er'] },
  envio: { ENTREGADO: ['Entregado', 'ok'], FALLIDO: ['Fallido', 'er'], PENDIENTE: ['Pendiente', 'in'] },
  incidencia: { ABIERTA: ['Abierta', 'wa'], CERRADA: ['Cerrada', 'ok'] },
};
const TIPO_FACTURA = { PUNTUAL: 'Puntual', RECURRENTE: 'Recurrente', PROPORCIONAL: 'Proporcional', RECTIFICATIVA: 'Rectificativa' };
const TIPO_SOLICITUD = { DESCUENTO: 'Descuento', IMPORTE_ALTO: 'Importe alto', CAMBIO_IMPORTE: 'Cambio de importe', RECTIFICATIVA: 'Rectificativa', INCOBRABLE: 'Incobrable', CAMBIO_TARIFA: 'Cambio de tarifa', EXCEPCION: 'Excepción comercial' };
const TIPO_ENVIO = { FACTURA: 'Factura', REENVIO: 'Reenvío', RECORDATORIO_DIA3: 'Recordatorio (día 3)', RECORDATORIO_VENCIMIENTO: 'Recordatorio (vencimiento)', RECORDATORIO_PERIODICO: 'Recordatorio periódico' };
const FUNCION = { FACTURACION: 'Facturación', IMPAGOS: 'Impagos', OTRO: 'Otro' };

function bdg(tipo, estado) {
  const [texto, clase] = ESTADOS[tipo][estado] || [estado, 'ne'];
  return `<span class="bdg ${clase}">${H(texto)}</span>`;
}
function campo(etiqueta, html, { obligatorio = false, error = '', ayuda = '' } = {}) {
  return `<div class="campo ${error ? 'error' : ''}"><label>${etiqueta}${obligatorio ? ' <i>*</i>' : ''}</label>${html}${error ? `<div class="msg-error">⚠ ${H(error)}</div>` : ''}${ayuda ? `<div class="ayuda">${ayuda}</div>` : ''}</div>`;
}
function opciones(lista, seleccionado, vacio = null) {
  return (vacio !== null ? `<option value="">${H(vacio)}</option>` : '') + lista.map(([v, t]) => `<option value="${H(v)}" ${String(v) === String(seleccionado) ? 'selected' : ''}>${H(t)}</option>`).join('');
}
function cabecera(titulo, { ruta = '', acciones = '', estado = '' } = {}) {
  return `${ruta ? `<div class="ruta">${ruta}</div>` : ''}<div class="cabecera"><h1>${titulo}</h1>${estado}<div class="acciones">${acciones}</div></div>`;
}
function leerFormulario(form) {
  const datos = {};
  new FormData(form).forEach((v, k) => { datos[k] = typeof v === 'string' ? v.trim() : v; });
  form.querySelectorAll('input[type=checkbox]').forEach(c => { if (c.name) datos[c.name] = c.checked; });
  return datos;
}
const nombreUsuario = id => DB.buscar('usuarios', id)?.nombre ?? 'Sistema';
const nombreCliente = id => DB.buscar('clientes', id)?.razonSocial ?? '—';

const App = {
  estado: {},   // estado temporal de las pantallas (filtros, errores...)

  iniciar() {
    if (!DB.cargar()) DB.restablecer();
    window.addEventListener('hashchange', () => this.render());
    document.addEventListener('click', e => {
      if (!e.target.closest('.usuario')) document.querySelector('.menu-usuario')?.remove();
      if (!e.target.closest('.buscador')) document.querySelector('.resultados')?.remove();
    });
    this.render();
  },

  ir(hash) {
    if (location.hash === hash) this.render(); else location.hash = hash;
  },

  rutas: [
    ['#/login', 'acceso.login', null], ['#/recuperar', 'acceso.recuperar', null], ['#/nueva-contrasena/:token', 'acceso.nueva', null],
    ['#/', 'trabajo.pantalla', 'OPERATIVO'],
    ['#/clientes', 'clientes.listado', 'OPERATIVO'], ['#/clientes/nuevo', 'clientes.formulario', 'OPERATIVO'], ['#/clientes/importar', 'clientes.importar', 'OPERATIVO'],
    ['#/clientes/:id', 'clientes.ficha', 'OPERATIVO'], ['#/clientes/:id/editar', 'clientes.formulario', 'OPERATIVO'], ['#/clientes/:id/suscripcion', 'clientes.suscripcion', 'OPERATIVO'],
    ['#/facturas', 'facturas.listado', 'OPERATIVO'], ['#/facturas/nueva/:cliente', 'facturas.editor', 'OPERATIVO'], ['#/facturas/nueva', 'facturas.editor', 'OPERATIVO'],
    ['#/facturas/:id', 'facturas.detalle', 'OPERATIVO'], ['#/facturas/:id/editar', 'facturas.editor', 'OPERATIVO'], ['#/facturas/:id/previa', 'facturas.previa', 'OPERATIVO'],
    ['#/facturas/:id/rectificar', 'facturas.rectificar', 'OPERATIVO'], ['#/facturas/:id/imprimir', 'facturas.imprimir', 'OPERATIVO'],
    ['#/pagos', 'cobros.pagos', 'OPERATIVO'], ['#/incidencias', 'cobros.incidencias', 'OPERATIVO'], ['#/incidencias/:id', 'cobros.incidencia', 'OPERATIVO'],
    ['#/aprobaciones', 'admin.aprobaciones', 'OPERATIVO'], ['#/aprobaciones/:pestana', 'admin.aprobaciones', 'OPERATIVO'],
    ['#/tarifas', 'admin.tarifas', 'ADMINISTRADOR'], ['#/dashboard', 'admin.dashboard', 'ADMINISTRADOR'], ['#/usuarios', 'admin.usuarios', 'ADMINISTRADOR'],
    ['#/configuracion', 'admin.configuracion', 'SUPERADMINISTRADOR'], ['#/sistema', 'admin.sistema', 'SUPERADMINISTRADOR'], ['#/bandeja', 'admin.bandeja', null],
  ],

  buscarRuta(hash) {
    const partes = hash.split('?')[0].split('/');
    for (const [patron, vista, rol] of this.rutas) {
      const p = patron.split('/');
      if (p.length !== partes.length) continue;
      const params = {};
      if (p.every((x, i) => x.startsWith(':') ? (params[x.slice(1)] = decodeURIComponent(partes[i]), true) : x === partes[i])) return { vista, rol, params };
    }
    return null;
  },

  render() {
    const hash = location.hash || '#/';
    if (Sesion.comprobarInactividad()) { this.estado.aviso = 'Tu sesión se cerró por inactividad. Vuelve a entrar.'; location.hash = '#/login'; return; }
    const ruta = this.buscarRuta(hash);
    const u = Sesion.usuario();
    const app = document.getElementById('app');
    if (!ruta) { location.hash = '#/'; return; }
    if (ruta.rol && !u) { location.hash = '#/login'; return; }
    if (u) Planificador.comprobarPendiente();
    const [modulo, funcion] = ruta.vista.split('.');
    let contenido;
    try {
      if (ruta.rol && NIVEL_ROL[u.rol] < NIVEL_ROL[ruta.rol]) throw new ErrorNegocio('PERMISO');
      contenido = Vistas[modulo][funcion](ruta.params);
    } catch (e) {
      if (!(e instanceof ErrorNegocio)) { console.error(e); }
      contenido = `<div class="tarjeta" style="max-width:560px;margin:40px auto;text-align:center"><div style="font-size:40px">🐸</div><h2>No tienes permiso para ver esta página</h2>
        <p class="mut">${e.message === 'PERMISO' || e.message.startsWith('No tienes permiso') ? 'Esta pantalla es de otro perfil o el cliente no está asignado a ti.' : H(e.message)}</p><a class="btn p" href="#/">Volver a la pantalla de trabajo</a></div>`;
    }
    const conEstructura = ruta.rol || (u && ruta.vista === 'admin.bandeja');
    app.innerHTML = conEstructura ? this.estructura(contenido, hash) : contenido;
    window.scrollTo(0, 0);
    Vistas[modulo].despues?.(funcion, ruta.params);
  },

  /** Barra superior + menú lateral (iguales en todas las pantallas internas, NFR-04) */
  estructura(contenido, hash) {
    const u = Sesion.usuario();
    const pendientesPagos = DB.donde('pagos', p => p.estado !== 'ASOCIADO').length;
    const pendientesAprob = Sesion.esAdmin() ? DB.donde('solicitudes', s => s.estado === 'PENDIENTE').length : DB.donde('solicitudes', s => s.estado === 'PENDIENTE' && s.solicitanteId === u.id).length;
    const noLeidas = DB.donde('notificaciones', n => n.usuarioId === u.id && !n.leida).length;
    const trabajo = Vistas.trabajo.elementos().length;
    const item = (ruta, texto, n = 0) => `<a href="${ruta}" class="${(hash === ruta || (ruta !== '#/' && hash.startsWith(ruta))) ? 'activo' : ''}">${texto}${n ? `<span class="n">${n}</span>` : ''}</a>`;
    const fechaSim = DB.parametro('fecha_simulada');
    return `
      <div class="top">
        <button class="hamburguesa" onclick="document.querySelector('.lateral').classList.toggle('abierto')">☰</button>
        <div class="logo" onclick="App.ir('#/')"><span class="rana">🐸</span>TURBINE <small>Facturación</small></div>
        <div class="buscador"><input type="search" id="busqueda" placeholder="Buscar cliente, NIF, contacto, email o nº de factura…" oninput="App.buscar(this.value)" autocomplete="off"></div>
        <div class="sp"></div>
        ${fechaSim ? `<span class="bdg wa" title="Fecha simulada para pruebas">📅 ${Util.fmtFecha(fechaSim)}</span>` : ''}
        <button class="campana" title="Notificaciones" onclick="App.ir('#/')">🔔${noLeidas ? `<b>${noLeidas}</b>` : ''}</button>
        <div class="usuario" onclick="App.menuUsuario(event)">👤 <span>${H(u.nombre)} · ${NOMBRE_ROL[u.rol]}</span> ▾</div>
      </div>
      <div class="cuerpo">
        <nav class="lateral">
          ${item('#/', 'Pantalla de trabajo', trabajo)}${item('#/clientes', 'Clientes')}${item('#/facturas', 'Facturas')}
          ${item('#/pagos', 'Pagos pendientes', pendientesPagos)}${item('#/incidencias', 'Incidencias')}${item('#/aprobaciones', 'Aprobaciones', pendientesAprob)}
          ${Sesion.esAdmin() ? `<div class="grupo">Administración</div>${item('#/dashboard', 'Dashboard e informes')}${item('#/tarifas', 'Revisión de tarifas')}${item('#/usuarios', 'Usuarios')}` : ''}
          ${Sesion.esSuper() ? `<div class="grupo">Sistema</div>${item('#/configuracion', 'Configuración')}${item('#/sistema', 'Auditoría y estado')}` : ''}
          <div class="grupo">Simulación</div>${item('#/bandeja', 'Bandeja de mensajes')}
          <div class="pie">🐸 Prototipo del equipo Sapitos<br>ADA 2026–27</div>
        </nav>
        <main class="principal">${contenido}</main>
      </div>`;
  },

  menuUsuario(e) {
    e.stopPropagation();
    const caja = document.querySelector('.usuario');
    if (caja.querySelector('.menu-usuario')) { caja.querySelector('.menu-usuario').remove(); return; }
    caja.insertAdjacentHTML('beforeend', `<div class="menu-usuario"><a href="#" onclick="App.salir();return false">Cerrar sesión</a>
      <a href="#" onclick="App.restablecer();return false">Restablecer datos de prueba</a></div>`);
  },
  salir() {
    Comun.auditar('Cierre de sesión', `Usuario ${Sesion.usuario().email}`);
    DB.guardar();
    Sesion.cerrarSesion();
    location.hash = '#/login';
  },
  restablecer() {
    if (!confirm('Se borrarán todos los cambios y se volverán a cargar los datos de prueba. ¿Continuar?')) return;
    DB.restablecer();
    Sesion.cerrarSesion();
    location.hash = '#/login';
    this.render();
  },

  /** Búsqueda global (CU-24, FR-69) */
  buscar(texto) {
    document.querySelector('.resultados')?.remove();
    const q = Util.normalizar(texto);
    if (q.length < 2) return;
    const clientes = Sesion.clientesVisibles().filter(c => {
      const contactos = ServicioClientes.contactosDe(c.id).map(ct => `${ct.nombre} ${ct.email}`).join(' ');
      return Util.normalizar(`${c.nombreComercial} ${c.razonSocial} ${c.idFiscal} ${contactos}`).includes(q);
    }).slice(0, 6);
    const facturas = DB.donde('facturas', f => f.numero && Util.normalizar(f.numero).includes(q) && Sesion.puedeGestionar(f.clienteId)).slice(0, 6);
    const html = [...clientes.map(c => `<a href="#/clientes/${c.id}">👥 <b>${H(c.razonSocial)}</b> <span class="mut sm">${H(c.idFiscal)}</span></a>`),
      ...facturas.map(f => `<a href="#/facturas/${f.id}">🧾 <b>${H(f.numero)}</b> <span class="mut sm">${H(nombreCliente(f.clienteId))} · ${Util.euros(f.total)}</span></a>`)].join('')
      || '<a class="mut">Sin resultados</a>';
    document.querySelector('.buscador').insertAdjacentHTML('beforeend', `<div class="resultados" onclick="document.getElementById('busqueda').value=''">${html}</div>`);
  },

  /** Ejecuta una acción del usuario: guarda, avisa y vuelve a pintar. Los ErrorNegocio se muestran tal cual. */
  accion(fn, { ok = null, ir = null } = {}) {
    try {
      const r = fn();
      DB.guardar();
      if (ok) this.toast(typeof ok === 'function' ? ok(r) : ok);
      if (ir) this.ir(typeof ir === 'function' ? ir(r) : ir); else this.render();
      return r;
    } catch (e) {
      if (e instanceof ErrorNegocio) {
        if (e.errores || e.existente) this.marcarErrores(e.errores || {}, e.existente);
        this.toast(e.message, true);
      } else {
        console.error(e);
        this.toast('Ha ocurrido un error inesperado: ' + e.message, true);
      }
      return null;
    }
  },

  toast(texto, error = false) {
    document.querySelector('.toast')?.remove();
    document.body.insertAdjacentHTML('beforeend', `<div class="toast ${error ? 'error' : ''}">${error ? '⚠ ' : '✓ '}${H(texto)}</div>`);
    setTimeout(() => document.querySelector('.toast')?.remove(), error ? 6000 : 3500);
  },

  dialogo(html) {
    this.cerrarDialogo();
    document.body.insertAdjacentHTML('beforeend', `<div class="capa" onclick="if(event.target===this)App.cerrarDialogo()"><div class="dialogo">${html}</div></div>`);
    document.querySelector('.dialogo input, .dialogo textarea, .dialogo select')?.focus();
  },
  cerrarDialogo() { document.querySelector('.capa')?.remove(); },
  /** Marca en el formulario los campos con error, sin perder lo que ha escrito el usuario (NFR-03) */
  marcarErrores(errores, existente = null) {
    document.querySelectorAll('.msg-error.dinamico').forEach(x => x.remove());
    document.querySelectorAll('.campo.error, input.error').forEach(x => x.classList.remove('error'));
    Object.entries(errores).forEach(([clave, mensaje]) => {
      const el = document.querySelector(`[name="${clave}"]`) || document.querySelector(`[data-linea="${clave}"]`);
      if (!el) return;
      const contenedor = el.closest('.campo') || el.closest('td') || el.parentElement;
      contenedor.classList.add('error');
      el.classList.add('error');
      contenedor.insertAdjacentHTML('beforeend', `<div class="msg-error dinamico">⚠ ${H(mensaje)}</div>`);
    });
    const caja = document.getElementById('aviso-formulario');
    if (caja) caja.innerHTML = existente ? `<div class="aviso er">⚠ Ya existe un cliente con el identificador fiscal <b>${H(existente.idFiscal)}</b>: <b>${H(existente.razonSocial)}</b>.
      ${existente.estado === 'INACTIVO' ? `Este cliente ya existió. <button class="btn s p" type="button" onclick="Vistas.clientes.reactivar(${existente.id})">Reactivar</button>` : `<a href="#/clientes/${existente.id}">Abrir su ficha</a>`}</div>` : '';
  },
};

document.addEventListener('keydown', e => { if (e.key === 'Escape') App.cerrarDialogo(); });
window.addEventListener('DOMContentLoaded', () => App.iniciar());
