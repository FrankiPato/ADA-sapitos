/* PD-04 Template Method: procesos automáticos del Planificador.
 *
 * ProcesoAutomatico.ejecutar(fecha) es el método plantilla y NO se redefine:
 *   1. busca o crea la EjecucionProceso de (tipo, periodo)   -> UNIQUE (proceso, periodo)
 *   2. obtenerElementos(); si falla, registra el fallo y termina
 *   3. procesar() cada elemento; si uno falla, lo registra y sigue (NFR-12)
 *   4. alTerminar(): por defecto avisa a los administradores si hubo fallos
 * Las subclases solo implementan obtenerElementos() y procesar() (y periodo() si hace falta). */
'use strict';

class ProcesoAutomatico {
  constructor(tipo) { this.tipo = tipo; }

  ejecutar(fecha) {   // método plantilla
    const periodo = this.periodo(fecha);
    let ejecucion = DB.primero('ejecuciones', e => e.proceso === this.tipo && e.periodo === periodo);
    if (!ejecucion) {
      ejecucion = DB.insertar('ejecuciones', { proceso: this.tipo, periodo, inicio: Util.ahora(), fin: null, procesados: 0, fallos: 0, detalle: [], correcta: false });
    } else {
      ejecucion.inicio = Util.ahora();   // se repite: lo ya hecho no se duplica (restricciones únicas)
    }
    let elementos;
    try {
      elementos = this.obtenerElementos(fecha, ejecucion);
    } catch (e) {
      this.registrarFallo(ejecucion, e.message);
      ejecucion.correcta = false;
      ejecucion.fin = Util.ahora();
      this.alTerminar(ejecucion);
      return ejecucion;
    }
    let fallosAntes = ejecucion.fallos;
    for (const elemento of elementos) {
      try {
        this.procesar(elemento, fecha, ejecucion);
        ejecucion.procesados += 1;   // EjecucionProceso.registrarProcesado()
      } catch (e) {
        this.registrarFallo(ejecucion, e.message);
      }
    }
    ejecucion.correcta = ejecucion.fallos === fallosAntes;
    ejecucion.fin = Util.ahora();
    this.alTerminar(ejecucion);
    return ejecucion;
  }

  /** EjecucionProceso.registrarFallo() */
  registrarFallo(ejecucion, motivo) {
    ejecucion.fallos += 1;
    ejecucion.detalle.push(motivo);
  }

  periodo(fecha) { return fecha; }
  obtenerElementos(fecha, ejecucion) { throw new Error('No implementado'); }
  procesar(elemento, fecha, ejecucion) { throw new Error('No implementado'); }
  alTerminar(ejecucion) {
    if (ejecucion.fallos && !ejecucion.correcta) {
      Comun.notificarAdmins('PROCESO_CON_FALLOS', `El proceso ${ejecucion.proceso} (${ejecucion.periodo}) ha tenido fallos: ${ejecucion.detalle.slice(-1)[0]}`, '#/sistema');
    }
  }
}

/** CU-09: facturas mensuales del día 1 (si el sistema estuvo parado, se recuperan después) */
class ProcesoFacturacionMensual extends ProcesoAutomatico {
  constructor() { super('FACTURACION_MENSUAL'); }
  periodo(fecha) { return fecha.slice(0, 7); }   // "2026-12"
  obtenerElementos(fecha) {
    const inicioMes = Util.primeroDeMes(fecha);
    return DB.donde('suscripciones', s => s.estado === 'ACTIVA' && s.fechaInicio <= inicioMes)
      .filter(s => !DB.primero('facturas', f => f.tipo === 'RECURRENTE' && f.suscripcionId === s.id && f.periodoDesde === inicioMes));
  }
  procesar(suscripcion, fecha) {
    ServicioFacturacion.generarFacturaRecurrente(suscripcion, this.periodo(fecha));
  }
}

/** CU-11: recordatorios (día 3, día del vencimiento y cada N días después) */
class ProcesoRecordatorios extends ProcesoAutomatico {
  constructor() { super('RECORDATORIOS'); }
  obtenerElementos(fecha) {
    // Antes: reanudar los aplazamientos que terminan hoy y avisar de las disputas que se revisan hoy
    DB.donde('incidencias', i => i.estado === 'ABIERTA').forEach(i => {
      if (i.tipo === 'APLAZAMIENTO' && i.fechaReanudacion <= fecha) {
        DB.donde('incidenciaFacturas', x => x.incidenciaId === i.id).forEach(x => { DB.buscar('facturas', x.facturaId).recordatoriosPausados = false; });
        i.estado = 'CERRADA';
        i.resolucion = 'Fin del aplazamiento: se reanudan los recordatorios';
        ServicioEnvios.notificarResponsable(i.clienteId, 'APLAZAMIENTO_FIN', `Termina el aplazamiento de ${DB.buscar('clientes', i.clienteId).razonSocial}: se reanudan los recordatorios`, `#/incidencias/${i.id}`);
      }
      if (i.tipo === 'DISPUTA' && i.fechaRevision === fecha) {
        ServicioEnvios.notificarResponsable(i.clienteId, 'REVISION_DISPUTA', `Hoy toca revisar la disputa #${i.id}`, `#/incidencias/${i.id}`);
      }
    });
    const cada = DB.parametroNum('recordatorio_cada_dias');
    const dia3 = DB.parametroNum('recordatorio_primero_dias');
    const elementos = [];
    DB.donde('facturas', f => ['EMITIDA', 'ENVIADA', 'VENCIDA', 'DIFERENCIA_IMPORTE'].includes(f.estado) && !f.recordatoriosPausados).forEach(f => {
      if (f.fechaVencimiento < fecha && f.estado !== 'DIFERENCIA_IMPORTE') f.estado = 'VENCIDA';
      if (fecha === Util.sumarDias(f.fechaEmision, dia3) && fecha < f.fechaVencimiento) elementos.push([f, 'RECORDATORIO_DIA3']);
      else if (fecha === f.fechaVencimiento) elementos.push([f, 'RECORDATORIO_VENCIMIENTO']);
      else if (fecha > f.fechaVencimiento && Util.diasEntre(f.fechaVencimiento, fecha) % cada === 0) elementos.push([f, 'RECORDATORIO_PERIODICO']);
    });
    return elementos;
  }
  procesar([factura, tipo], fecha) {
    ServicioEnvios.enviarRecordatorio(factura, tipo, fecha);
  }
}

/** CU-13: conciliación de pagos. Los pagos llegan por PasarelaPagos (PD-01) */
class ProcesoConciliacion extends ProcesoAutomatico {
  constructor(pasarela = Integracion.pasarela()) { super('CONCILIACION'); this.pasarela = pasarela; }
  obtenerElementos() {
    const correctas = DB.donde('ejecuciones', e => e.proceso === 'CONCILIACION' && e.correcta).sort((a, b) => a.inicio.localeCompare(b.inicio));
    const desde = correctas.length ? correctas[correctas.length - 1].inicio : '2000-01-01 00:00';
    return this.pasarela.obtenerPagos(desde);   // si Stripe no responde, lanza PasarelaNoDisponible (FE-2)
  }
  procesar(pagoExterno) {
    ServicioCobros.conciliarPago(pagoExterno);
  }
}

/** CU-17 y CU-06: bajas, pausas y activaciones que tocan hoy */
class ProcesoBajasYPausas extends ProcesoAutomatico {
  constructor() { super('BAJAS_Y_PAUSAS'); }
  obtenerElementos(fecha) {
    return [
      ...DB.donde('suscripciones', s => s.estado === 'PENDIENTE' && s.fechaInicio <= fecha).map(s => ({ tipo: 'ACTIVACION', s })),
      ...DB.donde('bajas', b => b.estado === 'SOLICITADA' && b.fechaEfectiva <= fecha).map(b => ({ tipo: 'BAJA', b })),
      ...DB.donde('pausas', p => p.estado === 'PROGRAMADA' && p.inicio <= fecha).map(p => ({ tipo: 'INICIO_PAUSA', p })),
      ...DB.donde('pausas', p => p.estado === 'EN_CURSO' && p.reactivacion === fecha).map(p => ({ tipo: 'FIN_PAUSA', p })),
    ];
  }
  procesar(elemento, fecha) {
    ServicioClientes.procesarBajaOPausa(elemento, fecha);
  }
}

/** Planificador: recibe la señal del "Planificador del sistema" (el paso del tiempo) y lanza los procesos */
const Planificador = {
  procesos() {
    return [new ProcesoBajasYPausas(), new ProcesoFacturacionMensual(), new ProcesoConciliacion(), new ProcesoRecordatorios()];
  },
  ejecutarTareasDelDia(fecha = Util.hoy()) {
    const resultado = this.procesos().map(p => p.ejecutar(fecha));
    DB.fijarParametro('ultima_ejecucion_planificador', fecha);
    DB.guardar();
    return resultado;
  },
  /** En el prototipo no hay un servidor encendido: el planificador se lanza al abrir la aplicación cada día */
  comprobarPendiente() {
    if (DB.parametro('ultima_ejecucion_planificador') !== Util.hoy()) this.ejecutarTareasDelDia(Util.hoy());
  },
};
