# Pruebas de ARCO

Las pruebas reflejan la implementación actual. No dependen de variables internas de `app.js`.

## Reglas y seguridad

Desde la raíz del proyecto, ejecuta:

```powershell
node --test tests/rules.test.mjs
```

La suite usa el ejecutor incorporado de Node y cubre jornadas, fechas, límites de registros, pases diurnos y nocturnos, PIN y respaldo cifrado.

## Interfaz

En una terminal, desde la raíz:

```powershell
python -m http.server 8080
```

Abre `http://localhost:8080/tests.html` en Chrome o Chromium. La página registra un perfil temporal, crea un permiso económico, revisa el filtrado mensual y comprueba la separación entre pendientes del mes actual y de meses anteriores. El perfil y sus incidencias de prueba se eliminan al terminar, incluso cuando una comprobación falla.

La prueba necesita IndexedDB y un origen servido por HTTP; `file://` no es compatible. Detén el servidor con Ctrl+C.

## Alcance actual

- La suite de reglas comprueba límites y casos representativos, pero no sustituye una auditoría exhaustiva de combinaciones de fechas y horarios.
- La prueba de interfaz cubre registro, inicio de sesión, permiso económico, navegación mensual y acceso a pendientes.
- La instalación sin conexión debe comprobarse por separado en los navegadores y teléfonos de destino.
