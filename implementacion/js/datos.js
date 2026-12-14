/* Capa de persistencia ("Repositorios" de la arquitectura).
 * En este prototipo los datos se guardan en el navegador (localStorage) con las mismas
 * tablas que el modelo físico de la Entrega 2. En la versión real serían tablas SQL. */
'use strict';

const CLAVE_ALMACEN = 'turbine_sapitos_v1';

const TABLAS = [
  'usuarios', 'clientes', 'asignaciones', 'contactos', 'clienteContactos', 'rangos', 'suscripciones',
  'pausas', 'bajas', 'excepciones', 'revisiones', 'series', 'impuestos', 'conceptos', 'facturas',
  'lineas', 'pagos', 'conciliaciones', 'plantillas', 'envios', 'incidencias', 'incidenciaFacturas',
  'comentarios', 'solicitudes', 'notificaciones', 'auditoria', 'ejecuciones', 'importaciones',
  // Sistemas externos simulados (no son parte de nuestro modelo de datos)
  'stripePaymentIntents', 'bandejaMensajes',
];

const DB = {
  datos: null,

  cargar() {
    const texto = localStorage.getItem(CLAVE_ALMACEN);
    if (texto) {
      try { this.datos = JSON.parse(texto); return true; } catch (e) { /* datos corruptos: se regeneran */ }
    }
    return false;
  },
  guardar() {
    localStorage.setItem(CLAVE_ALMACEN, JSON.stringify(this.datos));
  },
  vaciar() {
    this.datos = { secuencias: {}, parametros: {} };
    TABLAS.forEach(t => { this.datos[t] = []; });
  },
  restablecer() {
    localStorage.removeItem(CLAVE_ALMACEN);
    this.vaciar();
    Semilla.cargar();
    this.guardar();
  },

  tabla(nombre) { return this.datos[nombre]; },
  insertar(tabla, fila) {
    const id = (this.datos.secuencias[tabla] || 0) + 1;
    this.datos.secuencias[tabla] = id;
    const nueva = { id, ...fila };
    this.datos[tabla].push(nueva);
    return nueva;
  },
  buscar(tabla, id) { return this.datos[tabla].find(f => f.id === Number(id)); },
  donde(tabla, condicion) { return this.datos[tabla].filter(condicion); },
  primero(tabla, condicion) { return this.datos[tabla].find(condicion); },
  borrar(tabla, condicion) { this.datos[tabla] = this.datos[tabla].filter(f => !condicion(f)); },

  parametro(clave) { return this.datos ? this.datos.parametros[clave]?.valor : undefined; },
  parametroNum(clave) { return Number(this.parametro(clave)); },
  fijarParametro(clave, valor) { this.datos.parametros[clave].valor = valor; },
};
