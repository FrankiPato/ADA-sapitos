/* Utilidades comunes: dinero, fechas y formato.
 * Los importes se guardan siempre en CÉNTIMOS (números enteros) para no perder
 * céntimos con los decimales de JavaScript (RB-16). */
'use strict';

const Util = {
  // ---------- Dinero ----------
  /** "1.234,56" | "89.5" | 89.5 -> 123456 céntimos */
  aCentimos(valor) {
    if (valor === null || valor === undefined || valor === '') return 0;
    if (typeof valor === 'number') return Math.round(valor * 100);
    let s = String(valor).trim().replace(/\s|€/g, '');
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    const n = Number(s);
    return isNaN(n) ? NaN : Math.round(n * 100);
  },
  /** 123456 -> "1.234,56 €" */
  euros(cent) {
    cent = Math.round(cent || 0);
    const signo = cent < 0 ? '-' : '';
    cent = Math.abs(cent);
    const entero = Math.floor(cent / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${signo}${entero},${String(cent % 100).padStart(2, '0')} €`;
  },
  /** 123456 -> "1234,56" (para los campos de los formularios) */
  decimal(cent) {
    return (Math.round(cent || 0) / 100).toFixed(2).replace('.', ',');
  },
  numero(valor) {
    const n = Number(String(valor).replace(',', '.'));
    return isNaN(n) ? NaN : n;
  },

  // ---------- Fechas (cadenas ISO "AAAA-MM-DD") ----------
  hoy() {
    const simulada = DB.parametro('fecha_simulada');
    if (simulada) return simulada;
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },
  ahora() {
    const d = new Date();
    return `${Util.hoy()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  },
  fecha(iso) {
    const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
    return new Date(a, m - 1, d);
  },
  iso(fecha) {
    return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
  },
  sumarDias(iso, dias) {
    const f = Util.fecha(iso);
    f.setDate(f.getDate() + dias);
    return Util.iso(f);
  },
  diasEntre(desde, hasta) {
    return Math.round((Util.fecha(hasta) - Util.fecha(desde)) / 86400000);
  },
  diasDelMes(iso) {
    const f = Util.fecha(iso);
    return new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate();
  },
  primeroDeMes(iso) { return iso.slice(0, 8) + '01'; },
  primeroMesSiguiente(iso) {
    const f = Util.fecha(iso);
    return Util.iso(new Date(f.getFullYear(), f.getMonth() + 1, 1));
  },
  finDeMes(iso) {
    const f = Util.fecha(iso);
    return Util.iso(new Date(f.getFullYear(), f.getMonth() + 1, 0));
  },
  fmtFecha(iso) {
    if (!iso) return '—';
    const [a, m, d] = iso.slice(0, 10).split('-');
    return `${d}/${m}/${a}`;
  },
  fmtFechaHora(texto) {
    if (!texto) return '—';
    return Util.fmtFecha(texto) + (texto.length > 10 ? ' ' + texto.slice(11, 16) : '');
  },
  nombreMes(iso) {
    return ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre',
      'octubre', 'noviembre', 'diciembre'][Number(iso.slice(5, 7)) - 1] + ' ' + iso.slice(0, 4);
  },

  // ---------- Texto ----------
  esc(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
  normalizar(texto) {
    return String(texto ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  },
  emailValido(email) { return /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email || ''); },

  /** Descarga un texto como fichero (CSV de los informes) */
  descargar(nombre, contenido, tipo = 'text/csv;charset=utf-8') {
    const blob = new Blob(['﻿' + contenido], { type: tipo });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
};

/** Error que se enseña al usuario tal cual (NFR-03: mensajes comprensibles) */
class ErrorNegocio extends Error {}
