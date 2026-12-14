/* PD-03 Command: operaciones que esperan una aprobación.
 *
 * OperacionAprobable (Command): ejecutar() al aprobar, descartar() al rechazar, describir() para la bandeja.
 * ServicioAprobaciones es el Invoker: solo llama a ejecutar() o descartar().
 * Como la aprobación puede llegar días después, la operación se reconstruye a partir de la
 * solicitud guardada (tipo + elemento afectado: factura, revisión o excepción). */
'use strict';

class OperacionAprobable {
  ejecutar() { throw new Error('No implementado'); }
  descartar() { throw new Error('No implementado'); }
  describir() { return 'Operación'; }
  /** Columnas de SOLICITUD_APROBACION que guardan el elemento afectado */
  referencia() { return {}; }
}

/** DESCUENTO, IMPORTE_ALTO, CAMBIO_IMPORTE -> emitir la factura puntual */
class EmitirFacturaPuntual extends OperacionAprobable {
  constructor(facturaId) { super(); this.facturaId = facturaId; }
  get factura() { return DB.buscar('facturas', this.facturaId); }
  ejecutar() { ServicioFacturacion.emitirFactura(this.factura); }
  descartar() { ServicioFacturacion.descartarBorrador(this.factura); }   // vuelve a borrador (CU-08 FE-3)
  describir() {
    const f = this.factura;
    return f ? `Factura puntual de ${DB.buscar('clientes', f.clienteId).razonSocial} por ${Util.euros(f.total)}` : 'Factura eliminada';
  }
  referencia() { return { facturaId: this.facturaId }; }
}

/** RECTIFICATIVA -> emitirla (marca la original y traslada los cobros) */
class EmitirRectificativa extends OperacionAprobable {
  constructor(facturaId) { super(); this.facturaId = facturaId; }
  get rectificativa() { return DB.buscar('facturas', this.facturaId); }
  ejecutar() { ServicioFacturacion.emitirFactura(this.rectificativa); }
  descartar() { ServicioFacturacion.descartarBorrador(this.rectificativa); }
  describir() {
    const r = this.rectificativa;
    return r ? `Rectificativa de ${DB.buscar('facturas', r.rectificadaId).numero} (${Util.euros(r.total)})` : 'Rectificativa descartada';
  }
  referencia() { return { facturaId: this.facturaId }; }
}

/** INCOBRABLE -> declarar la factura incobrable */
class DeclararIncobrable extends OperacionAprobable {
  constructor(facturaId) { super(); this.facturaId = facturaId; }
  ejecutar() { ServicioFacturacion.declararIncobrable(DB.buscar('facturas', this.facturaId)); }
  descartar() { /* la factura sigue su cobro normal */ }
  describir() { return `Declarar incobrable la factura ${DB.buscar('facturas', this.facturaId).numero}`; }
  referencia() { return { facturaId: this.facturaId }; }
}

/** CAMBIO_TARIFA -> aplicar el rango nuevo desde la fecha de efecto (RB-03) */
class AplicarCambioTarifa extends OperacionAprobable {
  constructor(revisionId) { super(); this.revisionId = revisionId; }
  get revision() { return DB.buscar('revisiones', this.revisionId); }
  ejecutar() {
    const r = this.revision;   // RevisionTarifa.aplicar()
    r.estado = 'APLICADA';
    const s = ServicioClientes.suscripcionVigente(r.clienteId);
    if (s) { s.rangoAnteriorId = s.rangoId; s.rangoId = r.rangoPropuestoId; s.cambioTarifaDesde = r.fechaEfecto; }
  }
  descartar() { this.revision.estado = 'RECHAZADA'; }
  describir() {
    const r = this.revision;
    return `Cambio de tarifa de ${DB.buscar('clientes', r.clienteId).razonSocial}: ${DB.buscar('rangos', r.rangoActualId).nombre} → ${DB.buscar('rangos', r.rangoPropuestoId).nombre}`;
  }
  referencia() { return { revisionId: this.revisionId }; }
}

/** EXCEPCION -> activar la excepción comercial */
class AplicarExcepcion extends OperacionAprobable {
  constructor(excepcionId) { super(); this.excepcionId = excepcionId; }
  get excepcion() { return DB.buscar('excepciones', this.excepcionId); }
  ejecutar() { this.excepcion.estado = 'ACTIVA'; }
  descartar() { this.excepcion.estado = 'RECHAZADA'; }
  describir() {
    const e = this.excepcion;
    const s = DB.buscar('suscripciones', e.suscripcionId);
    const valor = e.tipo === 'DESCUENTO' ? `${e.valor} %` : e.tipo === 'PRECIO_PACTADO' ? Util.euros(e.valor) : '';
    return `Excepción comercial (${e.tipo.toLowerCase().replace('_', ' ')} ${valor}) para ${DB.buscar('clientes', s.clienteId).razonSocial}`;
  }
  referencia() { return { excepcionId: this.excepcionId }; }
}

const Operaciones = {
  /** Reconstruye la operación guardada en una solicitud */
  desdeSolicitud(sol) {
    switch (sol.tipo) {
      case 'DESCUENTO': case 'IMPORTE_ALTO': case 'CAMBIO_IMPORTE': return new EmitirFacturaPuntual(sol.facturaId);
      case 'RECTIFICATIVA': return new EmitirRectificativa(sol.facturaId);
      case 'INCOBRABLE': return new DeclararIncobrable(sol.facturaId);
      case 'CAMBIO_TARIFA': return new AplicarCambioTarifa(sol.revisionId);
      case 'EXCEPCION': return new AplicarExcepcion(sol.excepcionId);
      default: throw new Error('Tipo de solicitud desconocido: ' + sol.tipo);
    }
  },
};
