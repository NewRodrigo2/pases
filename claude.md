# ARCO

Aplicación web responsive para registrar y dar seguimiento a incidencias laborales de manera privada y local.

## Ejecutar

1. Abra una terminal en la carpeta del proyecto.
2. Ejecute `python -m http.server 8080`.
3. Abra `http://localhost:8080`.

La aplicación usa IndexedDB (`arcos_db`) y no envía información a un servidor. Todos los datos quedan en el navegador del usuario.

## Archivos

- `index.html`: estructura de la página (acceso, resumen, registro y listados).
- `styles.css`: diseño responsive y estilos de tarjetas, modales y recordatorio.
- `app.js`: lógica de registro, validaciones, cálculos de horas y acceso a IndexedDB.
- `DOC-001-MAESTRO.md`: especificación funcional y reglas de negocio.

## Funciones actuales

- Registro e inicio de sesión con número de tarjeta y PIN local de 4 dígitos. El PIN se guarda con SHA-256 y no puede ser igual al número de tarjeta.
- Retardos mensuales con máximo de 5, con botones para sumar y restar.
- Pases de salida intermedios y al final de jornada. Las horas se calculan contra el horario del usuario y se redondean siempre hacia arriba a fracciones de 0.5 h.
- Límite diario de 2.0 h y mensual de 6.0 h para pases de salida.
- Permisos económicos con máximo de 2 por mes y 12 por año.
- Ausencias validadas contra la jornada del usuario.
- Marcado de comprobación ante Recursos Humanos: verde (Sí) o rojo (No).
- Navegación por mes y recordatorio de incidencias pendientes al iniciar sesión.

## Reglas de negocio

| Concepto | Límite |
|---|---|
| Retardos (R) | 5 por mes |
| Pases de salida (PS) | 2.0 h por día y 6.0 h por mes |
| Permisos económicos (PE) | 2 por mes y 12 por año |
| Ausencias (A) | Solo en días de la jornada del usuario |

## Propuestas pendientes

Estado de las propuestas de revisión. Se implementarán cuando se confirmen.

| # | Propuesta | Estado |
|---|---|---|
| 1 | Excluir los retardos del recordatorio, ya que no requieren comprobación | Implementada |
| 2 | Cerrar el recordatorio al tocar cualquier parte de la pantalla | Implementada |
| 3 | Rechazar pase intermedio con salida igual a regreso | Implementada |
| 4 | Avisar cuando el pase final excede 2 h, en lugar de recortarlo | Implementada |
| 5 | Confirmar antes de eliminar registros y restar retardos | Descartada |
| 6 | Conservar el mes visible al sumar o restar retardos | Implementada |
| 7 | Mostrar contadores de PE y total diario de pases | Implementada |
| 8 | Listado detallado de horas por día (sección 7 del MAESTRO) | Implementada |
| 9 | Áreas de toque de 44 px y revisión de contraste | Implementada |

## Decisiones confirmadas

- **Redondeo de pases:** siempre hacia arriba, en fracciones de 0.5 h.
- **Retardos:** no requieren comprobación ante Recursos Humanos. No aparecen en el recordatorio.

## Jornadas

- **Lunes a Viernes:** lunes a viernes.
- **Fin de Semana:** sábado y domingo.
- **Nocturno A:** lunes, miércoles y viernes.
- **Nocturno B:** martes, jueves y sábado.

## Reglas de registro por mes

- Los botones de registro (Sumar y Restar retardo, Pase de salida, Permiso económico y Ausencia) solo están disponibles en el mes corriente.
- En meses anteriores y posteriores, el resumen y los listados muestran solo los datos de ese mes.
- Las fechas de permisos económicos y ausencias solo pueden elegirse dentro del mes corriente.
- El recordatorio distingue entre incidencias pendientes de este mes e incidencias pendientes de meses anteriores.

## Versión beta

- **Periodo:** del 11 al 17 de enero de 2027, inclusive. Fuera de esas fechas la aplicación no permite el acceso.
- **Mensaje MB:** aparece en cada apertura, antes del login. Muestra los días restantes calculados con la fecha del equipo, redondeados hacia arriba.
- **Tarjeta de prueba:** `0`. Al entrar por primera vez, la aplicación pide crear el PIN, la jornada y el horario.
- **Al vencer:** en la primera apertura posterior al 17 de enero se borran la base de datos `arcos_db` y el almacenamiento local del navegador. La aplicación queda bloqueada.
- **Archivos de control:** `beta.js` contiene las fechas y la lógica del periodo. `app.js` solo espera a `window.ARCOS_BETA.gate()` al iniciar. Para la versión masiva basta con quitar `beta.js` de `index.html`.
- **Pruebas automáticas:** `tests.html` abre la aplicación con `?pruebas`, que omite el control beta.

Limitaciones de la beta:

- El control depende del reloj y del almacenamiento del equipo. Cambiar la fecha del equipo o borrar los datos del navegador puede saltarse el bloqueo. Es aceptable para un grupo pequeño de prueba.
- El borrado ocurre solo al abrir la página después del vencimiento. Si nadie la abre, los datos permanecen en el equipo.

## Privacidad

No se solicitan datos personales. No se envía información a ningún servidor. Cada usuario solo ve sus propios registros.