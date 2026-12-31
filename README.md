# ARCO 2.0 · Agenda de incidencias laborales

Aplicación web instalable para registrar incidencias laborales y dar seguimiento a su comprobación ante RH. Los perfiles y registros permanecen en IndexedDB del navegador; no se envían a un servidor. Los respaldos exportados se cifran con una contraseña independiente.

## Ejecutar

Se necesita Node.js 22 o posterior para las pruebas de reglas y Python 3 para servir la aplicación localmente.

```powershell
node --test tests/rules.test.mjs
python -m http.server 8080
```

Con el servidor activo, abre `http://localhost:8080/` para la aplicación o `http://localhost:8080/tests/` para la prueba de interfaz. Detén el servidor con Ctrl+C. No abras los archivos con `file://`, porque la aplicación usa módulos ES e IndexedDB.

## Instalar y actualizar

En producción sirve todos los archivos desde el mismo origen usando HTTPS. Conserva el origen, el perfil y el navegador para mantener el historial. Al publicar recursos nuevos, incrementa la versión de caché en `sw.js` y sube juntos los archivos referenciados allí.

En teléfono, abre la página una vez con conexión e instala desde el menú del navegador. Comprueba después que cargue sin red.

## Estructura

La entrada web y el service worker permanecen en la ra�z para conservar el alcance de instalaci�n. El c�digo JavaScript est� en `src/`, los estilos e iconos en `assets/`, las pruebas en `tests/` y la documentaci�n adicional en `docs/`.

## Historial y respaldo

No borres los datos del navegador. Antes de cambiar de equipo, exporta un respaldo desde Ajustes y guárdalo fuera del dispositivo. Para recuperar, crea un perfil con la misma tarjeta y restaura el archivo. La restauración reemplaza el horario y todos los registros de esa tarjeta; conserva el PIN del perfil de destino.

El PIN limita el acceso en pantalla. IndexedDB no está cifrada. Los archivos de respaldo sí usan AES-GCM y requieren una contraseña de al menos diez caracteres. La contraseña perdida no se puede recuperar.
