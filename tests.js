(async function () {
  const frame = document.getElementById("app");
  const list = document.getElementById("results");
  const summary = document.getElementById("summary");

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  // Esperar a que index.html y app.js carguen en el iframe.
  await new Promise((resolve) => {
    if (frame.contentDocument && frame.contentDocument.readyState === "complete") resolve();
    else frame.addEventListener("load", resolve, { once: true });
  });

  const w = frame.contentWindow;
  const doc = w.document;

  // Esperar a que app.js abra IndexedDB.
  const dbReady = () => w.eval("typeof db !== 'undefined' && db !== null");
  for (let i = 0; i < 100 && !dbReady(); i++) await wait(50);

  function eq(actual, expected, label = "") {
    const a = JSON.stringify(actual);
    const e = JSON.stringify(expected);
    if (a !== e) throw new Error(`${label} esperado ${e}, obtenido ${a}`);
  }

  function setUser(jornada) {
    const user = { tarjeta: "TEST-ARCOS", jornada, horaEntrada: "12:00", horaSalida: "12:00" };
    w.eval(`currentUser = ${JSON.stringify(user)}`);
  }

  // Envía el formulario de pase y devuelve el mensaje de error mostrado.
  async function enviarPase({ mode, salida = "", regreso = "", salidaFinal = "" }) {
    w.openModal("ps");
    doc.querySelector("#psMode").value = mode;
    doc.querySelector("#psMode").dispatchEvent(new w.Event("change"));
    if (mode === "intermedio") {
      doc.querySelector("#psSalida").value = salida;
      doc.querySelector("#psRegreso").value = regreso;
    } else {
      doc.querySelector("#psSalidaFinal").value = salidaFinal;
    }
    doc.querySelector("#incidenceForm").dispatchEvent(new w.Event("submit", { cancelable: true }));
    await wait(50);
    return doc.querySelector("#modalError").textContent;
  }

  const tests = [];
  const test = (name, fn) => tests.push({ name, fn });

  // ---------- Reglas de cálculo ----------

  test("roundToHalfHour redondea siempre hacia arriba a 30 min", () => {
    eq(w.roundToHalfHour(0), 0, "0 min");
    eq(w.roundToHalfHour(1), 30, "1 min");
    eq(w.roundToHalfHour(30), 30, "30 min");
    eq(w.roundToHalfHour(31), 60, "31 min");
    eq(w.roundToHalfHour(45), 60, "45 min");
    eq(w.roundToHalfHour(61), 90, "61 min");
  });

  test("minutesToFraction convierte minutos a bloques de 0.5 h con tope de 2 h", () => {
    eq(w.minutesToFraction(0), 0, "0 min");
    eq(w.minutesToFraction(1), 0.5, "1 min");
    eq(w.minutesToFraction(10), 0.5, "10 min");
    eq(w.minutesToFraction(30), 0.5, "30 min");
    eq(w.minutesToFraction(31), 1, "31 min");
    eq(w.minutesToFraction(45), 1, "45 min");
    eq(w.minutesToFraction(61), 1.5, "61 min");
    eq(w.minutesToFraction(120), 2, "120 min");
    eq(w.minutesToFraction(150), 2, "150 min (tope)");
    eq(w.minutesToFraction(600), 2, "600 min (tope)");
  });

  test("parseTime convierte HH:MM a minutos desde medianoche", () => {
    eq(w.parseTime("00:00"), 0, "00:00");
    eq(w.parseTime("09:30"), 570, "09:30");
    eq(w.parseTime("23:59"), 1439, "23:59");
  });

  test("monthKey genera la clave AAAA-MM", () => {
    eq(w.monthKey("2026-12-13"), "2026-12", "diciembre");
    eq(w.monthKey("2027-01-05"), "2027-01", "enero");
  });

  test("hashPin genera SHA-256 del PIN", async () => {
    eq(
      await w.hashPin("1234"),
      "03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4",
      "hash de 1234"
    );
  });

  // ---------- Jornadas ----------
  // 2026-12-13 es domingo, 2026-12-14 lunes, 2026-12-19 sábado.

  test("Lunes a Viernes solo admite días de semana", () => {
    setUser("Lunes a Viernes");
    eq(w.dateMatchesJornada("2026-12-14"), true, "lunes");
    eq(w.dateMatchesJornada("2026-12-13"), false, "domingo");
    eq(w.dateMatchesJornada("2026-12-19"), false, "sábado");
  });

  test("Fin de Semana solo admite sábado y domingo", () => {
    setUser("Fin de Semana");
    eq(w.dateMatchesJornada("2026-12-13"), true, "domingo");
    eq(w.dateMatchesJornada("2026-12-14"), false, "lunes");
  });

  test("Nocturno A solo admite días de semana", () => {
    setUser("Nocturno A");
    eq(w.dateMatchesJornada("2026-12-14"), true, "lunes");
    eq(w.dateMatchesJornada("2026-12-19"), false, "sábado");
  });

  test("Nocturno B admite cualquier día (pendiente de definir por RH)", () => {
    setUser("Nocturno B");
    eq(w.dateMatchesJornada("2026-12-13"), true, "domingo");
    eq(w.dateMatchesJornada("2026-12-14"), true, "lunes");
  });

  // ---------- Validaciones de formulario (sin escribir en la base) ----------

  test("Pase intermedio con salida igual a regreso se rechaza", async () => {
    setUser("Lunes a Viernes");
    const error = await enviarPase({ mode: "intermedio", salida: "10:00", regreso: "10:00" });
    eq(error, "La hora de regreso debe ser distinta a la de salida.", "mensaje");
  });

  test("Pase intermedio sin horas muestra error de captura", async () => {
    setUser("Lunes a Viernes");
    const error = await enviarPase({ mode: "intermedio", salida: "", regreso: "" });
    eq(error, "Capture la salida y el regreso.", "mensaje");
  });

  test("Pase al final sin hora de salida muestra error de captura", async () => {
    setUser("Lunes a Viernes");
    const error = await enviarPase({ mode: "final", salidaFinal: "" });
    eq(error, "Capture la hora de salida.", "mensaje");
  });

  // ---------- Base de datos (usuario de prueba, se borra al final) ----------

  test("IndexedDB: alta, lectura y borrado de un registro", async () => {
    w.eval(`currentUser = ${JSON.stringify({ tarjeta: "TEST-ARCOS", jornada: "Lunes a Viernes", horaEntrada: "12:00", horaSalida: "12:00" })}`);
    const id = await w.addRecord({
      tarjeta: "TEST-ARCOS",
      tipo: "PE",
      fecha: "2026-12-01",
      mesAnio: "2026-12",
      comprobado: false
    });
    try {
      const records = await w.getUserRecords();
      eq(records.length, 1, "cantidad de registros");
      eq(records[0].tipo, "PE", "tipo");
    } finally {
      await w.deleteRecord(id);
      w.eval("currentUser = null");
    }
    const after = await w.requestValue(
      w.transaction("incidencias").objectStore("incidencias").get(id)
    );
    eq(after, undefined, "registro borrado");
  });

  // ---------- Ejecución ----------

if (!dbReady()) {
    summary.textContent = "No se pudo abrir IndexedDB. Ejecute la página desde un servidor local, no con file://.";
    return;
  }

  let ok = 0;
  let fail = 0;
  for (const { name, fn } of tests) {
    const li = document.createElement("li");
    try {
      await fn();
      ok++;
      li.className = "ok";
      li.textContent = `✔ ${name}`;
    } catch (error) {
      fail++;
      li.className = "fail";
      li.textContent = `✘ ${name}: ${error.message}`;
    }
    list.appendChild(li);
  }

  w.eval("currentUser = null");
  summary.textContent = `${ok} aprobadas, ${fail} fallidas de ${tests.length}.`;
})();