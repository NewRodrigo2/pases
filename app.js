"use strict";

const DB_NAME = "arcos_db";
const DB_VERSION = 1;
let db;
let currentUser = null;
let selectedDate = new Date();
selectedDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);

const $ = (selector) => document.querySelector(selector);

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains("usuarios")) {
        database.createObjectStore("usuarios", { keyPath: "tarjeta" });
      }
      if (!database.objectStoreNames.contains("incidencias")) {
        const store = database.createObjectStore("incidencias", { keyPath: "id", autoIncrement: true });
        store.createIndex("tarjeta", "tarjeta", { unique: false });
        store.createIndex("tipo", "tipo", { unique: false });
        store.createIndex("mesAnio", "mesAnio", { unique: false });
        store.createIndex("comprobado", "comprobado", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transaction(storeNames, mode = "readonly") {
  return db.transaction(storeNames, mode);
}

function requestValue(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function hashPin(pin) {
  const encoded = new TextEncoder().encode(pin);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function todayISO() {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function monthKey(date) {
  const value = typeof date === "string" ? new Date(`${date}T12:00:00`) : date;
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}`;
}

function formatDate(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  return date.toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });
}

function formatMonth(date) {
  return date.toLocaleDateString("es-MX", { month: "long", year: "numeric" });
}

function parseTime(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function roundToHalfHour(minutes) {
  return Math.max(0, Math.ceil(minutes / 30) * 30);
}

function minutesToFraction(minutes) {
  const rounded = roundToHalfHour(minutes);
  const fraction = rounded / 60;
  if (fraction <= 0) return 0;
  return Math.min(2, Math.round(fraction * 2) / 2);
}

function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("visible");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => element.classList.remove("visible"), 2600);
}

async function getUser(tarjeta) {
  return requestValue(transaction("usuarios").objectStore("usuarios").get(tarjeta));
}

async function getUserRecords() {
  const index = transaction("incidencias").objectStore("incidencias").index("tarjeta");
  const records = await requestValue(index.getAll(currentUser.tarjeta));
  return records;
}

async function putRecord(record) {
  return requestValue(transaction("incidencias", "readwrite").objectStore("incidencias").put(record));
}

async function addRecord(record) {
  return requestValue(transaction("incidencias", "readwrite").objectStore("incidencias").add(record));
}

async function deleteRecord(id) {
  return requestValue(transaction("incidencias", "readwrite").objectStore("incidencias").delete(id));
}

async function registerUser(event) {
  event.preventDefault();
  const tarjeta = $("#registerTarjeta").value.trim();
  const pin = $("#registerPin").value;
  const jornada = $("#jornada").value;
  const horaEntrada = $("#horaEntrada").value;
  const horaSalida = $("#horaSalida").value;
  const error = $("#registerError");
  error.textContent = "";

  if (!/^\d+$/.test(tarjeta)) {
    error.textContent = "La tarjeta debe contener únicamente números.";
    return;
  }
  if (!/^\d{4}$/.test(pin)) {
    error.textContent = "El PIN debe tener exactamente 4 dígitos.";
    return;
  }
  if (pin === tarjeta) {
    error.textContent = "El PIN no debe ser igual al número de tarjeta.";
    return;
  }
  if (!horaEntrada || !horaSalida) {
    error.textContent = "Capture las horas de entrada y salida.";
    return;
  }
  if (await getUser(tarjeta)) {
    error.textContent = "Ya existe un perfil con esa tarjeta.";
    return;
  }

  const user = {
    tarjeta,
    pinHash: await hashPin(pin),
    jornada,
    horaEntrada,
    horaSalida,
    fechaCreacion: new Date().toISOString()
  };
  await requestValue(transaction("usuarios", "readwrite").objectStore("usuarios").add(user));
  $("#registerForm").reset();
  showLogin();
  toast("Perfil creado. Ya puede iniciar sesión.");
}

async function login(event) {
  event.preventDefault();
  const tarjeta = $("#loginTarjeta").value.trim();
  const pin = $("#loginPin").value;
  const error = $("#loginError");
  error.textContent = "";
  if (!/^\d{4}$/.test(pin)) {
    error.textContent = "Capture el PIN de 4 dígitos.";
    return;
  }
  const user = await getUser(tarjeta);
  if (!user || user.pinHash !== await hashPin(pin)) {
    error.textContent = "Tarjeta o PIN incorrectos.";
    return;
  }
  currentUser = user;
  $("#authView").hidden = true;
  $("#appView").hidden = false;
  $("#welcomeTitle").textContent = `Tarjeta ${user.tarjeta}`;
  $("#loginForm").reset();
  await refresh();
  showReminderIfNeeded();
}

function showLogin() {
  $("#registerPanel").hidden = true;
  $("#loginPanel").hidden = false;
  $("#loginTarjeta").focus();
}

function showRegister() {
  $("#loginPanel").hidden = true;
  $("#registerPanel").hidden = false;
  $("#registerTarjeta").focus();
}

async function refresh() {
  if (!currentUser) return;
  const records = await getUserRecords();
  renderSummary(records);
  renderLists(records);
  $("#monthLabel").textContent = formatMonth(selectedDate);
  updateRegistrationButtons();
}

function recordsForSelectedMonth(records) {
  const key = monthKey(selectedDate);
  return records.filter((record) => record.mesAnio === key);
}

function isViewingCurrentMonth() {
  return monthKey(selectedDate) === monthKey(new Date());
}

function updateRegistrationButtons() {
  const enabled = isViewingCurrentMonth();
  $("#addRetardo").disabled = !enabled;
  $("#removeRetardo").disabled = !enabled;
  document.querySelectorAll("[data-open-modal]").forEach((button) => {
    button.disabled = !enabled;
  });
}

function currentMonthBounds() {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const iso = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return { min: iso(first), max: iso(last) };
}

function renderSummary(records) {
  const monthly = recordsForSelectedMonth(records);
  const retardos = monthly.filter((record) => record.tipo === "R").length;
  const pases = monthly.filter((record) => record.tipo === "PS").reduce((total, record) => total + Number(record.horasCalculadas || 0), 0);
  const ausencias = monthly.filter((record) => record.tipo === "A").length;
  const hoy = todayISO();
  const pasesHoy = records
    .filter((record) => record.tipo === "PS" && record.fecha === hoy)
    .reduce((total, record) => total + Number(record.horasCalculadas || 0), 0);
  const peMes = monthly.filter((record) => record.tipo === "PE").length;
  const peAnio = records.filter((record) => record.tipo === "PE" && record.fecha.startsWith(String(selectedDate.getFullYear()))).length;
  $("#retardosTotal").textContent = `${retardos} / 5`;
  $("#pasesTotal").textContent = `${pases.toFixed(1)} / 6 h`;
  $("#pasesHoy").textContent = `Hoy: ${pasesHoy.toFixed(1)} / 2 h`;
  $("#pasesHoy").hidden = !isViewingCurrentMonth();
  $("#peTotal").textContent = `${peMes} / 2`;
  $("#peAnio").textContent = `${peAnio} / 12 este año`;
  $("#peAnio").hidden = !isViewingCurrentMonth();
  $("#ausenciasTotal").textContent = String(ausencias);
}

function emptyState(container) {
  container.innerHTML = '<p class="empty-state">No hay registros este mes</p>';
}

function renderLists(records) {
  const monthly = recordsForSelectedMonth(records);
  renderRecordList($("#pasesList"), monthly.filter((record) => record.tipo === "PS"), (record) => {
    const mode = record.subtipo === "final" ? "Al final" : "Intermedio";
    return `${formatDate(record.fecha)} · ${mode} · ${Number(record.horasCalculadas).toFixed(1)} h`;
  });
  renderRecordList($("#peList"), monthly.filter((record) => record.tipo === "PE"), (record) => formatDate(record.fecha));
  renderRecordList($("#ausenciasList"), monthly.filter((record) => record.tipo === "A"), (record) => formatDate(record.fecha));
  renderDailyHours($("#horasDiaList"), monthly.filter((record) => record.tipo === "PS"));
}

function renderDailyHours(container, records) {
  container.innerHTML = "";
  if (!records.length) {
    emptyState(container);
    return;
  }
  const byDay = new Map();
  for (const record of records) {
    byDay.set(record.fecha, (byDay.get(record.fecha) || 0) + Number(record.horasCalculadas));
  }
  for (const fecha of [...byDay.keys()].sort((a, b) => b.localeCompare(a))) {
    const row = document.createElement("div");
    row.className = "record-row";
    row.innerHTML = `<div class="record-info"><strong>${formatDate(fecha)}</strong></div><strong>${byDay.get(fecha).toFixed(1)} h</strong>`;
    container.appendChild(row);
  }
}

function renderRecordList(container, records, description) {
  container.innerHTML = "";
  if (!records.length) {
    emptyState(container);
    return;
  }
  records.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
  for (const record of records) {
    const row = document.createElement("div");
    row.className = "record-row";
    const info = document.createElement("div");
    info.className = "record-info";
    info.innerHTML = `<strong>${description(record)}</strong>`;
    const check = document.createElement("button");
    check.type = "button";
    check.className = `check-button ${record.comprobado ? "checked" : "pending"}`;
    check.textContent = record.comprobado ? "Sí Comprobado" : "No Comprobado";
    check.title = record.comprobado ? "Comprobado ante Recursos Humanos" : "Pendiente de comprobar";
    check.addEventListener("click", () => toggleCheck(record.id));

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-button";
    remove.textContent = "Eliminar";
    remove.addEventListener("click", () => removeRecord(record.id));
    row.append(info, check, remove);
    container.appendChild(row);
  }
}

async function toggleCheck(id) {
  const transactionContext = transaction("incidencias", "readwrite");
  const store = transactionContext.objectStore("incidencias");
  const record = await requestValue(store.get(id));
  record.comprobado = !record.comprobado;
  await requestValue(store.put(record));
  await refresh();
  if (record.comprobado) toast("Incidencia marcada como comprobada.");
  else showReminderIfNeeded();
}

async function removeRecord(id) {
  await deleteRecord(id);
  await refresh();
  toast("Registro eliminado.");
  showReminderIfNeeded();
}

async function addRetardo() {
  const today = new Date();
  const records = await getUserRecords();
  const monthly = records.filter((record) => record.tipo === "R" && record.mesAnio === monthKey(today));
  if (monthly.length >= 5) {
    toast("Ya alcanzó el máximo de 5 retardos este mes.");
    return;
  }
  await addRecord({
    tarjeta: currentUser.tarjeta,
    tipo: "R",
    fecha: todayISO(),
    mesAnio: monthKey(today),
    comprobado: false
  });
  await refresh();
  toast("Retardo registrado.");
}

async function removeRetardo() {
  const today = new Date();
  const records = await getUserRecords();
  const retardos = records
    .filter((record) => record.tipo === "R" && record.mesAnio === monthKey(today))
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
  if (!retardos.length) {
    toast("No hay retardos para restar.");
    return;
  }
  await deleteRecord(retardos[0].id);
  await refresh();
  toast("Retardo restado.");
}

function openModal(type) {
  const title = $("#modalTitle");
  const form = $("#incidenceForm");
  form.dataset.type = type;

  if (type === "ps") {
    title.textContent = "Registrar pase de salida";
    form.innerHTML = `
      <label>Tipo de pase
        <select id="psMode" required>
          <option value="intermedio">Intermedio (dentro de la jornada)</option>
          <option value="final">Al final de la jornada</option>
        </select>
      </label>
      <div id="intermedioFields">
        <div class="two-columns">
          <label>Hora de salida
            <input id="psSalida" type="time" value="12:00" required>
          </label>
          <label>Hora de regreso
            <input id="psRegreso" type="time" value="12:00" required>
          </label>
        </div>
      </div>
      <div id="finalFields" hidden>
        <label>Hora de salida
          <input id="psSalidaFinal" type="time" value="12:00">
        </label>
      </div>
      <p class="privacy">Las horas se registran en bloques permitidos de 0.5, 1.0, 1.5 o 2.0 horas.</p>
      <p id="modalError" class="form-error" role="alert"></p>
      <button class="primary" type="submit">Guardar pase</button>
    `;
    $("#psMode").addEventListener("change", () => {
      const finalMode = $("#psMode").value === "final";
      $("#intermedioFields").hidden = finalMode;
      $("#finalFields").hidden = !finalMode;
      $("#psSalida").required = !finalMode;
      $("#psRegreso").required = !finalMode;
      $("#psSalidaFinal").required = finalMode;
    });
  } else if (type === "pe") {
    title.textContent = "Registrar permiso económico";
    form.innerHTML = `
      <label>Fecha del permiso
        <input id="peFecha" type="date" value="${todayISO()}" min="${currentMonthBounds().min}" max="${currentMonthBounds().max}" required>
      </label>
      <p id="modalError" class="form-error" role="alert"></p>
      <button class="primary" type="submit">Guardar permiso</button>
    `;
  } else {
    title.textContent = "Registrar ausencia";
    form.innerHTML = `
      <label>Fecha de la ausencia
        <input id="aFecha" type="date" value="${todayISO()}" min="${currentMonthBounds().min}" max="${currentMonthBounds().max}" required>
      </label>
      <p id="modalError" class="form-error" role="alert"></p>
      <button class="primary" type="submit">Guardar ausencia</button>
    `;
  }
  $("#modalBackdrop").hidden = false;
  form.elements[0]?.focus();
}

function closeModal() {
  $("#modalBackdrop").hidden = true;
  $("#incidenceForm").reset();
}

async function submitIncidence(event) {
  event.preventDefault();
  const type = event.currentTarget.dataset.type;
  if (type === "ps") await submitPasse();
  if (type === "pe") await submitEconomicPermission();
  if (type === "a") await submitAbsence();
}

async function submitPasse() {
  const mode = $("#psMode").value;
  const date = todayISO();
  let minutes = 0;

  if (mode === "intermedio") {
    const salida = $("#psSalida").value;
    const regreso = $("#psRegreso").value;
    if (!salida || !regreso) {
      $("#modalError").textContent = "Capture la salida y el regreso.";
      return;
    }
    let exitMinutes = parseTime(salida);
    let returnMinutes = parseTime(regreso);
    if (returnMinutes === exitMinutes) {
      $("#modalError").textContent = "La hora de regreso debe ser distinta a la de salida.";
      return;
    }
    if (returnMinutes < exitMinutes) returnMinutes += 1440;
    minutes = returnMinutes - exitMinutes;
  } else {
    const salida = $("#psSalidaFinal").value;
    if (!salida) {
      $("#modalError").textContent = "Capture la hora de salida.";
      return;
    }
    let actual = parseTime(salida);
    let habitual = parseTime(currentUser.horaSalida);
    if (habitual < parseTime(currentUser.horaEntrada)) habitual += 1440;
    if (actual < parseTime(currentUser.horaEntrada)) actual += 1440;
    minutes = habitual - actual;
  }

  const hours = minutesToFraction(minutes);
  const excedente = roundToHalfHour(minutes) / 60 > 2;
  if (hours <= 0) {
    $("#modalError").textContent = "El pase no genera horas válidas.";
    return;
  }

  const records = await getUserRecords();
  const monthlyKey = monthKey(date);
  const monthly = records.filter((record) => record.tipo === "PS" && record.mesAnio === monthlyKey);
  const currentTotal = monthly.reduce((total, record) => total + Number(record.horasCalculadas), 0);
  const dailyTotal = monthly
    .filter((record) => record.fecha === date)
    .reduce((total, record) => total + Number(record.horasCalculadas), 0);

  if (dailyTotal + hours > 2) {
    $("#modalError").textContent = "El máximo diario es de 2.0 horas.";
    return;
  }
  if (currentTotal + hours > 6) {
    $("#modalError").textContent = "El máximo mensual es de 6.0 horas.";
    return;
  }

  await addRecord({
    tarjeta: currentUser.tarjeta,
    tipo: "PS",
    subtipo: mode,
    fecha: date,
    mesAnio: monthlyKey,
    horaSalida: mode === "intermedio" ? $("#psSalida").value : $("#psSalidaFinal").value,
    horaRegreso: mode === "intermedio" ? $("#psRegreso").value : "",
    horasCalculadas: hours,
    comprobado: false
  });
  closeModal();
  await refresh();
  toast(excedente
    ? `Pase registrado en ${hours.toFixed(1)} h (máximo). Se recortó el excedente.`
    : `Pase registrado: ${hours.toFixed(1)} h.`);
}

async function submitEconomicPermission() {
  const date = $("#peFecha").value;
  if (!date) return;
  const records = await getUserRecords();
  const peRecords = records.filter((record) => record.tipo === "PE");
  if (peRecords.some((record) => record.fecha === date)) {
    $("#modalError").textContent = "Ya existe un permiso económico en esa fecha.";
    return;
  }
  const dateObject = new Date(`${date}T12:00:00`);
  const key = monthKey(date);
  const monthlyCount = peRecords.filter((record) => record.mesAnio === key).length;
  const yearCount = peRecords.filter((record) => record.fecha.startsWith(String(dateObject.getFullYear()))).length;
  if (monthlyCount >= 2) {
    $("#modalError").textContent = "El máximo es de 2 permisos económicos por mes.";
    return;
  }
  if (yearCount >= 12) {
    $("#modalError").textContent = "El máximo es de 12 permisos económicos al año.";
    return;
  }
  await addRecord({
    tarjeta: currentUser.tarjeta,
    tipo: "PE",
    fecha: date,
    mesAnio: key,
    comprobado: false
  });
  closeModal();
  selectedDate = new Date(dateObject.getFullYear(), dateObject.getMonth(), 1);
  await refresh();
  toast("Permiso económico registrado.");
}

const JORNADA_DIAS = {
  "Lunes a Viernes": [1, 2, 3, 4, 5],
  "Fin de Semana": [0, 6],
  "Nocturno A": [1, 3, 5],
  "Nocturno B": [2, 4, 6]
};

function dateMatchesJornada(dateString) {
  const day = new Date(`${dateString}T12:00:00`).getDay();
  return (JORNADA_DIAS[currentUser.jornada] || []).includes(day);
}

async function submitAbsence() {
  const date = $("#aFecha").value;
  if (!date) return;
  if (!dateMatchesJornada(date)) {
    $("#modalError").textContent = "La fecha no corresponde a su jornada laboral.";
    return;
  }
  const records = await getUserRecords();
  if (records.some((record) => record.tipo === "A" && record.fecha === date)) {
    $("#modalError").textContent = "Ya existe una ausencia en esa fecha.";
    return;
  }
  const dateObject = new Date(`${date}T12:00:00`);
  await addRecord({
    tarjeta: currentUser.tarjeta,
    tipo: "A",
    fecha: date,
    mesAnio: monthKey(date),
    comprobado: false
  });
  closeModal();
  selectedDate = new Date(dateObject.getFullYear(), dateObject.getMonth(), 1);
  await refresh();
  toast("Ausencia registrada.");
}

async function showReminderIfNeeded() {
  if (!currentUser) return;
  const records = await getUserRecords();
  const pending = records.filter((record) => record.tipo !== "R" && record.comprobado === false);
  const current = monthKey(new Date());
  const pendingCurrent = pending.some((record) => record.mesAnio === current);
  const pendingPrevious = pending.some((record) => record.mesAnio < current);
  $("#reminderCurrent").hidden = !pendingCurrent;
  $("#reminderPrevious").hidden = !pendingPrevious;
  $("#reminderBackdrop").hidden = !(pendingCurrent || pendingPrevious);
}

function logout() {
  currentUser = null;
  $("#appView").hidden = true;
  $("#authView").hidden = false;
  $("#reminderBackdrop").hidden = true;
  showLogin();
}

async function initialize() {
  if (window.ARCOS_BETA) await window.ARCOS_BETA.gate();
  db = await openDatabase();
  $("#registerForm").addEventListener("submit", registerUser);
  $("#loginForm").addEventListener("submit", login);
  $("#showRegister").addEventListener("click", showRegister);
  $("#showLogin").addEventListener("click", showLogin);
  $("#logoutButton").addEventListener("click", logout);
  $("#addRetardo").addEventListener("click", addRetardo);
  $("#removeRetardo").addEventListener("click", removeRetardo);
  $("#incidenceForm").addEventListener("submit", submitIncidence);
  $("#closeModal").addEventListener("click", closeModal);
  $("#modalBackdrop").addEventListener("click", (event) => {
    if (event.target === event.currentTarget) closeModal();
  });
  $("#reminderBackdrop").addEventListener("click", () => {
    $("#reminderBackdrop").hidden = true;
  });
  $("#previousMonth").addEventListener("click", () => {
    selectedDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth() - 1, 1);
    refresh();
  });
  $("#nextMonth").addEventListener("click", () => {
    selectedDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 1);
    refresh();
  });
  document.querySelectorAll("[data-open-modal]").forEach((button) => {
    button.addEventListener("click", () => openModal(button.dataset.openModal));
  });
}

initialize().catch((error) => {
  console.error(error);
  document.body.innerHTML = `<p style="padding:20px">No fue posible iniciar IndexedDB en este navegador.</p>`;
});