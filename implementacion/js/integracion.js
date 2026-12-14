/* Capa de integración: adaptadores de los sistemas externos simulados.
 *
 * PD-01 Adapter (pagos):   PasarelaPagos (Target) <- AdaptadorStripe (Adapter) -> StripeSimulado (Adaptee)
 * PD-02 Adapter (mensajes): CanalMensajeria (Target) <- AdaptadorEmail / AdaptadorWhatsApp -> CorreoSimulado / WhatsAppSimulado
 */
'use strict';

class PasarelaNoDisponible extends Error {}

/* ===================== PD-01: pagos ===================== */

/** Pago en NUESTRO formato */
class PagoExterno {
  constructor({ referenciaExterna, referenciaCliente, ordenante, concepto, importe, moneda, fechaPago }) {
    Object.assign(this, { referenciaExterna, referenciaCliente, ordenante, concepto, importe, moneda, fechaPago });
  }
}

/** Target: interfaz propia que usa ProcesoConciliacion */
class PasarelaPagos {
  /** @returns {PagoExterno[]} */
  obtenerPagos(desdeIso) { throw new Error('No implementado'); }
}

/** Adaptee: imita la API de Stripe (importes en céntimos y fechas Unix en segundos) */
class StripeSimulado {
  listarPaymentIntents(creadoDesde) {
    if (DB.parametro('stripe_disponible') !== 'SI') throw new Error('timeout: Stripe no responde');
    return DB.donde('stripePaymentIntents', pi => pi.created >= creadoDesde)
      .sort((a, b) => a.created - b.created)
      .map(pi => ({ ...pi }));
  }
}

/** Adapter */
class AdaptadorStripe extends PasarelaPagos {
  constructor(api = new StripeSimulado(), reintentos = 3) {
    super();
    this.api = api;
    this.reintentos = reintentos;
  }
  obtenerPagos(desdeIso) {
    const desdeUnix = Math.floor(new Date(desdeIso.replace(' ', 'T')).getTime() / 1000);
    let ultimoError;
    for (let i = 0; i < this.reintentos; i++) {
      try {
        return this.api.listarPaymentIntents(desdeUnix).map(pi => this.convertir(pi));
      } catch (e) { ultimoError = e; }
    }
    throw new PasarelaNoDisponible(`pasarela no disponible (${ultimoError.message})`);
  }
  convertir(pi) {
    const fecha = new Date(pi.created * 1000);
    return new PagoExterno({
      referenciaExterna: pi.id,
      referenciaCliente: pi.metadata?.factura || '',
      ordenante: pi.billing_details?.name || '',
      concepto: pi.description || '',
      importe: pi.amount,                // Stripe ya trabaja en céntimos: nosotros también
      moneda: pi.currency.toUpperCase(), // "eur" -> "EUR"
      fechaPago: `${Util.iso(fecha)} ${String(fecha.getHours()).padStart(2, '0')}:${String(fecha.getMinutes()).padStart(2, '0')}`,
    });
  }
}

/* ===================== PD-02: mensajería ===================== */

/** Adaptee: servicio de email simulado */
class CorreoSimulado {
  sendMail(to, subject, html, attachments) {
    const rebota = !Util.emailValido(to) || /\.invalid$/i.test(to) || DB.parametro('dominio_rebote') && to.endsWith(DB.parametro('dominio_rebote'));
    DB.insertar('bandejaMensajes', { canal: 'EMAIL', destinatario: to, asunto: subject, texto: html, adjunto: attachments.join(', '), estado: rebota ? 'BOUNCED' : 'SENT', fecha: Util.ahora() });
    return rebota ? { status: 'bounced', reason: 'mailbox not found' } : { status: 'sent', id: 'msg_' + Date.now() };
  }
}

/** Adaptee: WhatsApp simulado */
class WhatsAppSimulado {
  sendTemplate(phoneE164, template, params, documentUrl) {
    const ok = /^\+\d{9,15}$/.test(phoneE164);
    DB.insertar('bandejaMensajes', { canal: 'WHATSAPP', destinatario: phoneE164, asunto: template, texto: params.join(' | '), adjunto: documentUrl, estado: ok ? 'DELIVERED' : 'ERROR', fecha: Util.ahora() });
    return ok ? 200 : 400;
  }
}

/** Target: una sola operación para todos los canales */
class CanalMensajeria {
  /** @returns {{resultado: 'ENTREGADO'|'FALLIDO', motivo: string|null}} */
  enviar(destinatario, asunto, texto, pdf) { throw new Error('No implementado'); }
}

class AdaptadorEmail extends CanalMensajeria {
  constructor(servidor = new CorreoSimulado()) { super(); this.servidor = servidor; }
  enviar(destinatario, asunto, texto, pdf) {
    const html = '<p>' + Util.esc(texto).replace(/\n/g, '<br>') + '</p>';
    const r = this.servidor.sendMail(destinatario, asunto, html, pdf ? [pdf] : []);
    return r.status === 'sent' ? { resultado: 'ENTREGADO', motivo: null } : { resultado: 'FALLIDO', motivo: 'Buzón inexistente (rebote)' };
  }
}

class AdaptadorWhatsApp extends CanalMensajeria {
  constructor(api = new WhatsAppSimulado()) { super(); this.api = api; }
  static e164(telefono) {
    let t = String(telefono || '').replace(/[\s\-()]/g, '');
    if (t && !t.startsWith('+')) t = '+34' + t;
    return t;
  }
  enviar(destinatario, asunto, texto, pdf) {
    const codigo = this.api.sendTemplate(AdaptadorWhatsApp.e164(destinatario), 'factura_turbine', [asunto, texto.slice(0, 80)], pdf);
    return codigo === 200 ? { resultado: 'ENTREGADO', motivo: null } : { resultado: 'FALLIDO', motivo: 'Número de teléfono no válido' };
  }
}

/** Único sitio donde se eligen las implementaciones (cambiar de proveedor = cambiar aquí) */
const Integracion = {
  pasarela: () => new AdaptadorStripe(),
  canales: () => ({ EMAIL: new AdaptadorEmail(), WHATSAPP: new AdaptadorWhatsApp() }),
};
