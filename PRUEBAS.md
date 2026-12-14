# Guía para agregar pruebas en ARCOS

Esta guía explica cómo está organizada la página de pruebas y cómo agregar nuevas pruebas sin romper las existentes.

## Archivos de prueba

- `tests.html`: página que carga `index.html` dentro de un `iframe` oculto y muestra los resultados.
- `tests.js`: contiene las pruebas y el código que las ejecuta.

Las pruebas usan `app.js` tal como está. No se modifica la aplicación para probarla, salvo que una prueba revele un error real.

## Cómo ejecutarlas

1. Desde la carpeta del proyecto, ejecute `python -m http.server 8080`.
2. Abra `http://localhost:8080/tests.html`.
3. Al terminar, aparece un resumen como "13 aprobadas, 0 fallidas de 13", seguido de la lista de pruebas.

No abra la página con doble clic (`file://`). IndexedDB no funciona en ese modo.

## Estructura de una prueba

Cada prueba se registra con la función `test(nombre, función)`:

```javascript
test("descripción clara de lo que se verifica", () => {
  setUser("Lunes a Viernes");
  eq(w.minutesToFraction(30), 0.5, "30 min");
});
```

- El **nombre** debe describir el comportamiento esperado, no la función. Por ejemplo, "Pase intermedio con salida igual a regreso se rechaza", no "probar enviarPase".
- La función puede ser normal o `async`. Use `async` si la prueba espera IndexedDB o la validación de un formulario.
- Si la función lanza un error, la prueba falla y se muestra el mensaje en la lista.

## Herramientas disponibles

Estas son las funciones auxiliares que ya existen en `tests.js`:

| Nombre | Qué hace |
|---|---|
| `eq(actual, esperado, etiqueta)` | Compara dos valores con `JSON.stringify`. Si no coinciden, lanza un error con ambos valores. |
| `setUser(jornada)` | Asigna un usuario de prueba `TEST-ARCOS` con horario de 09:00 a 18:00. |
| `enviarPase({ mode, salida, regreso, salidaFinal })` | Abre el modal de pase, llena los campos, envía el formulario y devuelve el texto de error. |
| `wait(ms)` | Espera un número de milisegundos. |
| `w` | Ventana de `index.html`. Permite llamar funciones y leer variables de `app.js`. |
| `w.eval("...")` | Ejecuta código dentro de `app.js`. Úselo para asignar `currentUser` o leer `db`. |

Las funciones de `app.js` que se pueden llamar directamente desde `w` incluyen `roundToHalfHour`, `minutesToFraction`, `parseTime`, `monthKey`, `hashPin`, `dateMatchesJornada`, `addRecord`, `getUserRecords`, `deleteRecord`, `requestValue` y `transaction`.

Las variables de `app.js` declaradas con `let` (como `db` y `currentUser`) no aparecen como propiedades de `w`. Léalas o asígnelas con `w.eval`.

## Reglas para escribir pruebas

1. **Use el usuario de prueba.** Siempre llame a `setUser(...)` antes de probar algo que dependa de la jornada o del horario. Así la prueba no depende del estado anterior.
2. **Limpie los datos que cree.** Si una prueba escribe en IndexedDB, borre el registro en un bloque `finally` (como en la prueba de IndexedDB). Así no queda basura si la prueba falla a la mitad.
3. **No dependa de la fecha de hoy.** Use fechas fijas, por ejemplo `2026-12-14` (lunes) o `2026-12-19` (sábado). Si usa `todayISO()`, la prueba cambiará cada día.
4. **Pruebe una sola cosa.** Si una prueba verifica varias reglas, cuando falle no sabrá cuál. Separe las pruebas por regla.
5. **Pruebe el valor límite.** Para cada límite, pruebe el valor justo antes, el justo en el límite y el justo después. Por ejemplo, para el máximo diario de 2 h: 120 min, 121 min y 150 min.
6. **No cambie la aplicación para que pase la prueba.** Si la prueba falla, primero confirme si la regla esperada es correcta. Si lo es, corrija `app.js`.

## Cómo agregar una prueba nueva

1. Abra `tests.js`.
2. Busque el comentario que corresponde a su tipo de prueba: `// ---------- Reglas de cálculo ----------`, `// ---------- Jornadas ----------`, `// ---------- Validaciones de formulario ----------` o `// ---------- Base de datos ----------`.
3. Agregue la prueba debajo de ese comentario, antes del siguiente.
4. Guarde el archivo y recargue `tests.html` con **Ctrl+F5** para evitar la caché del navegador.

Si la prueba no tiene un grupo adecuado, cree un comentario nuevo con el mismo formato.

## Ejemplos

### Probar una regla de cálculo

```javascript
test("minutesToFraction no devuelve horas negativas", () => {
  eq(w.minutesToFraction(-30), 0, "minutos negativos");
});
```

### Probar un mensaje de error de formulario

```javascript
test("Pase final que excede 2 h se acepta con el tope", async () => {
  setUser("Lunes a Viernes");
  const error = await enviarPase({ mode: "final", salidaFinal: "06:00" });
  eq(error, "", "sin error");
});
```

Nota: esta prueba escribe en IndexedDB si el pase es válido. Para no dejar datos, agregue la limpieza correspondiente (ver la sección siguiente).

### Probar una escritura en IndexedDB

```javascript
test("PE se guarda con el mes correcto", async () => {
  setUser("Lunes a Viernes");
  const id = await w.addRecord({
    tarjeta: "TEST-ARCOS",
    tipo: "PE",
    fecha: "2026-12-14",
    mesAnio: "2026-12",
    comprobado: false
  });
  try {
    const records = await w.getUserRecords();
    eq(records.find((r) => r.id === id).mesAnio, "2026-12", "mes");
  } finally {
    await w.deleteRecord(id);
  }
});
```

## Limpieza de datos de prueba

Todas las pruebas que escriben usan la tarjeta `TEST-ARCOS`. Si una prueba se interrumpe y deja registros, puede borrarlos desde la consola del navegador (F12, pestaña Console) en la página `tests.html`:

```javascript
const tx = db.transaction("incidencias", "readwrite");
const store = tx.objectStore("incidencias");
store.index("tarjeta").openCursor("TEST-ARCOS").onsuccess = (e) => {
  const cursor = e.target.result;
  if (cursor) { cursor.delete(); cursor.continue(); }
};
```

Para borrar también el usuario de prueba, use `db.transaction("usuarios", "readwrite").objectStore("usuarios").delete("TEST-ARCOS")`.

## Qué todavía no se prueba

Estas áreas no tienen pruebas automáticas:

- **Registro e inicio de sesión desde la interfaz.** Las pruebas actuales no llenan los formularios de la página principal.
- **Recordatorio de incidencias.** No se verifica que aparezca ni que se cierre al tocar la pantalla.
- **Botones de retardo.** No se prueba que "Sumar" y "Restar" respeten el máximo de 5 ni que mantengan el mes visible.
- **Botón de comprobación Sí/No.** No se prueba que cambie el estado del registro.
- **Navegación por mes.** No se prueba el cambio de mes ni el listado correspondiente.
- **Nocturno B.** La regla está pendiente de definir por Recursos Humanos.

Para cubrir estas áreas hace falta una herramienta que maneje el navegador real, como Playwright. Esa parte requiere instalar Node.js y no está incluida en esta guía.

## Cuándo considerar que una prueba falló

- Si el mensaje dice "esperado X, obtenido Y", revise primero si la regla esperada sigue vigente. Después revise `app.js`.
- Si el mensaje dice "No se pudo abrir IndexedDB", el problema es el servidor o la forma de abrir la página, no la prueba.
- Si el resumen no aparece, abra la consola del navegador (F12) y busque errores en rojo.

## Historial de cambios de pruebas

| Fecha | Cambio |
|---|---|
| 13/12/2026 | Primera versión: 13 pruebas de cálculo, jornadas, formularios de pase e IndexedDB. |
