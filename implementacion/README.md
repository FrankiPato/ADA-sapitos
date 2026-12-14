# Turbine · Prototipo de facturación y cobros 🐸

Prototipo funcional del sistema de facturación de Turbine, hecho por el equipo **Sapitos** (ADA 2026–27, Grupo A) como implementación opcional de la Entrega 3. Está explicado en [`report/ImplementacionOpcional.md`](../report/ImplementacionOpcional.md).

## Cómo abrirlo

No hace falta instalar nada:

1. Descarga o clona el repositorio.
2. Abre la carpeta `implementacion/`.
3. Haz **doble clic en `index.html`**. Se abre en el navegador (Chrome, Edge o Firefox).

Los datos se guardan en el propio navegador (`localStorage`). La primera vez se cargan unos datos de prueba.

## Usuarios de prueba

Todos tienen la contraseña **`sapitos`**.

| Email | Rol | Para probar |
|---|---|---|
| lucia.romero@turbine.es | Usuario operativo | Pantalla de trabajo, clientes, facturas, pagos, incidencias |
| pablo.sanz@turbine.es | Usuario operativo | Solo ve sus clientes (Ferretería Luz) |
| javier.ortega@turbine.es | Administrador | Aprobaciones, tarifas, dashboard, usuarios |
| marta.gil@turbine.es | Superadministrador | Configuración, sistema, auditoría |
| raul.vega@turbine.es | Desactivado | Ver el mensaje de cuenta desactivada |

## Cosas que se pueden simular

- **Bandeja de mensajes** (menú *Simulación*): ahí llegan los emails y WhatsApp que "envía" el sistema, porque no se envían de verdad. Un email que acaba en `.invalid` o del dominio de rebote rebota.
- **Sistema** (Marta): ejecutar los procesos del día (facturación mensual, recordatorios, conciliación, bajas y pausas), cambiar la **fecha simulada** (por ejemplo al día 1 del mes que viene), apagar Stripe para ver un fallo y simular un pago recibido.
- **Restablecer datos de prueba**: en el menú del usuario (arriba a la derecha) se vuelve al estado inicial.

## Estructura

```
implementacion/
├── index.html              página única (SPA)
├── css/estilos.css         estilos (tema verde Sapitos)
├── js/
│   ├── util.js             fechas, importes en céntimos, utilidades
│   ├── datos.js            persistencia (tablas en localStorage)
│   ├── integracion.js      Adapter: Stripe, email y WhatsApp simulados
│   ├── servicios.js        lógica de negocio (reglas RB y FR)
│   ├── operaciones.js      Command: operaciones que necesitan aprobación
│   ├── procesos.js         Template Method: procesos automáticos + planificador
│   ├── semilla.js          datos de prueba
│   ├── app.js              rutas, estructura de pantalla, avisos
│   └── vistas/             una por área (acceso, trabajo, clientes, facturas, cobros, admin)
└── capturas/               capturas usadas en el informe
```
