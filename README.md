# ARCO 2.0 · Agenda para el control de incidencias

## Instalar y actualizar

1. Conserva la estructura de archivos. En una copia de prueba ejecuta `python -m http.server 8000` y abre http://localhost:8000/. Abrir index.html directamente no carga los módulos.
2. Para producción sirve por HTTPS desde la misma dirección de la versión anterior. El servidor debe servir .mjs como JavaScript. No publiques respaldos. Solo se descargan archivos estáticos.
3. En el teléfono abre la página con conexión y elige Instalar aplicación en Chrome o Compartir y Agregar a inicio en Safari. Comprueba que vuelva a abrir sin red. La opción depende del navegador.
4. En cada publicación cambia la versión en sw.js, sube todos los recursos juntos y recarga al terminar cualquier captura.

## Conservar el historial

Usa el mismo dispositivo, navegador, perfil y origen (protocolo, dominio y puerto). No borres los datos de navegación. Antes de actualizar conserva una copia del perfil del navegador. Al iniciar con el PIN de cuatro cifras se solicita uno nuevo de seis. Una versión antigua no reconocerá el PIN migrado. Los registros previos sin horario se asocian al perfil anterior al primer cambio de jornada.

En Ajustes exporta una copia individual con contraseña de al menos diez caracteres. Guárdala fuera del teléfono. Para recuperar en otro dispositivo crea una cuenta con la misma tarjeta, entra y elige Restaurar respaldo. Comprueba la cantidad de registros antes de aceptar. La restauración sustituye el horario y TODOS los registros de esa tarjeta, conserva el PIN de destino y no afecta a otros perfiles. El archivo no incluye el PIN. La contraseña perdida no se recupera. El PIN limita el acceso en pantalla. IndexedDB no está cifrada. Evita equipos compartidos sin perfiles separados.

## Verificación

Desde la raíz con Node 22 o posterior ejecuta `node tests/rules.test.mjs`. Con Python, Playwright y Chromium ejecuta `python tests/browser.py`. Define CHROMIUM si el ejecutable no está en /usr/bin/chromium. Usa un perfil temporal. Prueba también la instalación en los teléfonos de destino antes de publicar.
