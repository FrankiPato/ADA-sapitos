/* UI-01 Inicio de sesión y UI-02 Recuperar contraseña (CU-01, CU-02) */
'use strict';

Vistas.acceso = {
  marca() {
    return `<div class="marca"><span class="rana">🐸</span><div><div class="b" style="font-size:22px">TURBINE</div><div class="mut">Facturación y cobros</div></div></div>`;
  },

  login() {
    if (Sesion.usuario()) { setTimeout(() => App.ir('#/')); return ''; }
    const aviso = App.estado.aviso;
    App.estado.aviso = null;
    return `<div class="acceso"><div class="tarjeta">
      ${this.marca()}
      ${aviso ? `<div class="aviso in">ℹ ${H(aviso)}</div>` : ''}
      <div id="error-login"></div>
      <form onsubmit="Vistas.acceso.entrar(event)">
        ${campo('Email corporativo', '<input type="email" name="email" autocomplete="username" required placeholder="nombre@turbine.es">', { obligatorio: true })}
        ${campo('Contraseña', '<input type="password" name="contrasena" autocomplete="current-password" required>', { obligatorio: true })}
        <button class="btn p" style="width:100%;padding:11px">Entrar</button>
      </form>
      <div style="text-align:center;margin-top:12px"><a href="#/recuperar">He olvidado mi contraseña</a></div>
      <div class="demo"><b>Usuarios de prueba</b> (contraseña: <code>sapitos</code>)<br>
        lucia.romero@turbine.es · Usuario operativo<br>javier.ortega@turbine.es · Administrador<br>marta.gil@turbine.es · Superadministrador</div>
    </div></div>`;
  },
  entrar(e) {
    e.preventDefault();
    const d = leerFormulario(e.target);
    try {
      Sesion.iniciarSesion(d.email, d.contrasena);
      App.ir('#/');
    } catch (err) {
      if (!(err instanceof ErrorNegocio)) throw err;
      document.getElementById('error-login').innerHTML = `<div class="aviso er">⚠ ${H(err.message)}</div>`;
    }
  },

  recuperar() {
    return `<div class="acceso"><div class="tarjeta">
      ${this.marca()}
      <div class="mut sm">Paso 1 · Pedir el enlace</div><h2 style="margin:4px 0 12px">Recuperar contraseña</h2>
      <div id="resultado-recuperar"></div>
      <form onsubmit="Vistas.acceso.enviarEnlace(event)">
        ${campo('Email corporativo', '<input type="email" name="email" required>', { obligatorio: true })}
        <div class="fila"><a href="#/login">Volver al inicio de sesión</a><span class="flex"></span><button class="btn p">Enviar enlace</button></div>
      </form>
    </div></div>`;
  },
  enviarEnlace(e) {
    e.preventDefault();
    Sesion.recuperarContrasena(leerFormulario(e.target).email);
    document.getElementById('resultado-recuperar').innerHTML = `<div class="aviso ok">✓ Si el email corresponde a una cuenta activa, recibirás un enlace para crear una contraseña nueva. El enlace caduca pasado un tiempo.
      <div class="sm mut" style="margin-top:6px">Prototipo: el email no sale de verdad, puedes verlo en la <a href="#/bandeja">bandeja de mensajes simulada</a>.</div></div>`;
  },

  nueva({ token }) {
    return `<div class="acceso"><div class="tarjeta">
      ${this.marca()}
      <div class="mut sm">Paso 2 · Desde el enlace recibido</div><h2 style="margin:4px 0 12px">Nueva contraseña</h2>
      <div id="error-nueva"></div>
      <form onsubmit="Vistas.acceso.guardarNueva(event, '${H(token)}')">
        ${campo('Nueva contraseña', '<input type="password" name="p1" required>', { obligatorio: true })}
        ${campo('Repite la contraseña', '<input type="password" name="p2" required>', { obligatorio: true })}
        <div class="fila"><span class="flex"></span><button class="btn p">Guardar contraseña</button></div>
      </form>
    </div></div>`;
  },
  guardarNueva(e, token) {
    e.preventDefault();
    const d = leerFormulario(e.target);
    try {
      Sesion.nuevaContrasena(token, d.p1, d.p2);
      App.estado.aviso = 'Contraseña cambiada. Ya puedes entrar con la nueva.';
      App.ir('#/login');
    } catch (err) {
      document.getElementById('error-nueva').innerHTML = `<div class="aviso er">⚠ ${H(err.message)} ${err.message.includes('caducado') ? '<a href="#/recuperar">Pedir un enlace nuevo</a>' : ''}</div>`;
    }
  },
};
