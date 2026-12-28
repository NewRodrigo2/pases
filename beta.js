"use strict";
/*
 * beta.js - Control de la versión beta de ARCO.
 *
 * Responsabilidades:
 *  - Contener las fechas de inicio y fin de la prueba.
 *  - Calcular los días restantes con la fecha del dispositivo.
 *  - Mostrar el mensaje emergente MB antes del login, en cada apertura.
 *  - Bloquear la aplicación antes del inicio y después del vencimiento.
 *  - Borrar los datos de prueba (base de datos y almacenamiento local) al vencer.
 *
 * Este módulo no contiene lógica de incidencias. app.js solo llama a
 * window.ARCOS_BETA.gate() al iniciar y espera a que se resuelva.
 *
 * Para retirar la beta en la versión masiva, basta con quitar la línea
 * <script src="beta.js"> de index.html.
 */
(function () {
  // Periodo de prueba. Mes 0 = enero.
  const BETA = {
    inicio: [2027, 0, 11],    // 11 de enero de 2027
    ultimoDia: [2027, 0, 17], // 17 de enero de 2027 (incluido)
    baseDatos: "arcos_db"
  };

  const DIA_MS = 24 * 60 * 60 * 1000;
  const inicio = new Date(BETA.inicio[0], BETA.inicio[1], BETA.inicio[2]);
  // El acceso termina al inicio del día siguiente al último día permitido.
  const finExclusivo = new Date(BETA.ultimoDia[0], BETA.ultimoDia[1], BETA.ultimoDia[2] + 1);

  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  function fechaLarga(date) {
    return `${date.getDate()} de ${MESES[date.getMonth()]} de ${date.getFullYear()}`;
  }

  function estadoActual(ahora) {
    if (ahora < inicio) return "pendiente";
    if (ahora >= finExclusivo) return "vencida";
    return "activa";
  }

  // Días restantes redondeados hacia arriba. Mínimo 1 mientras la beta esté activa.
  function diasRestantes(ahora) {
    return Math.max(1, Math.ceil((finExclusivo - ahora) / DIA_MS));
  }

  function textoDias(n) {
    return n === 1 ? "1 día" : `${n} días`;
  }

  function pruebasAutomaticas() {
    return new URLSearchParams(window.location.search).has("pruebas");
  }

  function textoActiva(dias) {
    return `
      <p>Bienvenido a ARCO.</p>
      <p>Esta es una versión beta de prueba, disponible durante un periodo limitado de <b>7 días</b>.</p>
      <p><b>Tiempo restante: ${textoDias(dias)}</b></p>
      <p>El tiempo de prueba termina en ${textoDias(dias)}.</p>
      <p>Durante este periodo podrás explorar las funcionalidades de ARCO y registrar incidencias utilizando exclusivamente información ficticia.</p>
      <p><b>IMPORTANTE</b></p>
      <ul>
        <li>El acceso a ARCO quedará bloqueado.</li>
        <li>Todas las tarjetas, contraseñas y registros de prueba serán eliminados.</li>
        <li>Será necesario instalar la actualización correspondiente para continuar utilizando la aplicación.</li>
      </ul>
      <p><b>No introduzcas información personal ni datos que necesites conservar.</b></p>
    `;
  }

  function textoPendiente() {
    return `
      <p>Bienvenido a ARCO.</p>
      <p>La versión beta de ARCO inicia el <b>${fechaLarga(inicio)}</b>.</p>
      <p>Vuelva a abrir esta página a partir de esa fecha.</p>
    `;
  }

  function textoVencida() {
    return `
      <p>Bienvenido a ARCO.</p>
      <p>La versión beta de ARCO terminó el <b>${fechaLarga(new Date(finExclusivo.getFullYear(), finExclusivo.getMonth(), finExclusivo.getDate() - 1))}</b>.</p>
      <p>Las tarjetas, contraseñas y registros de prueba fueron eliminados de este equipo.</p>
      <p>Será necesario instalar la actualización correspondiente para continuar utilizando la aplicación.</p>
    `;
  }

  function mostrarMB(html, conBoton) {
    document.getElementById("authView").hidden = true;
    document.getElementById("betaBody").innerHTML = html;
    document.getElementById("betaAccept").hidden = !conBoton;
    document.getElementById("betaBackdrop").hidden = false;
  }

  function ocultarMB() {
    document.getElementById("betaBackdrop").hidden = true;
    document.getElementById("authView").hidden = false;
  }

  // Borra la base de datos de ARCO y el almacenamiento local del navegador.
  // Devuelve true solo si el borrado se completó.
  function borrarDatosDePrueba() {
    localStorage.clear();
    return new Promise((resolve) => {
      const request = indexedDB.deleteDatabase(BETA.baseDatos);
      request.onsuccess = () => resolve(true);
      request.onerror = () => resolve(false);
      request.onblocked = () => resolve(false);
    });
  }

  // Promesa que nunca se resuelve: bloquea el inicio normal de ARCO.
  function bloqueado() {
    return new Promise(() => {});
  }

  window.ARCOS_BETA = {
    gate() {
      if (pruebasAutomaticas()) return Promise.resolve();

      const ahora = new Date();
      const estado = estadoActual(ahora);

      if (estado === "pendiente") {
        mostrarMB(textoPendiente(), false);
        return bloqueado();
      }

      if (estado === "vencida") {
        // Se reintenta en cada apertura hasta completar el borrado.
        borrarDatosDePrueba().then((borrado) => {
          const aviso = borrado
            ? textoVencida()
            : textoVencida() + "<p><b>No fue posible borrar todos los datos. Cierre las demás ventanas de ARCO y vuelva a abrir esta página.</b></p>";
          mostrarMB(aviso, false);
        });
        return bloqueado();
      }

      // Activa: mostrar MB y esperar a que el usuario acepte.
      return new Promise((resolve) => {
        mostrarMB(textoActiva(diasRestantes(ahora)), true);
        document.getElementById("betaAccept").addEventListener("click", () => {
          ocultarMB();
          resolve();
        }, { once: true });
      });
    }
  };
})();