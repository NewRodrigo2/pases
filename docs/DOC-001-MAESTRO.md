# DOC-001 · Especificación vigente de ARCO 2.0

## Propósito y datos

ARCO registra incidencias laborales por tarjeta y permite consultar su comprobación ante RH. Es una aplicación estática de uso individual: guarda perfiles e incidencias en IndexedDB del dispositivo y no usa un servidor de datos.

## Reglas de registro

- Solo se registran incidencias en el mes local actual. El historial se consulta por mes y muestra únicamente los registros del mes elegido.
- Retardos: máximo cinco al mes.
- Pases de salida: máximo dos horas al día y seis al mes. Se redondea cada duración hacia arriba a medias horas. El pase intermedio termina al regresar; el pase final termina al concluir el turno.
- Permisos económicos: máximo dos al mes y doce al año.
- Ausencias: solo en días de jornada. En una fecha no puede coexistir una ausencia y un permiso económico.
- Jornadas: lunes a viernes, fin de semana, Nocturno A (lunes, miércoles y viernes) y Nocturno B (martes, jueves y sábado).
- Cada incidencia conserva el turno vigente al registrarse. Cambiar el horario afecta solo a registros nuevos.

## Consulta y seguimiento

La navegación muestra mes y año. Las tarjetas resumen el mes seleccionado y el indicador de permisos económicos muestra el acumulado del año de ese mes. Al iniciar sesión se agrupan los pendientes del mes actual y los pendientes de meses anteriores; elegir uno abre su mes con el filtro de pendientes.

## Acceso y respaldo

El acceso usa PIN local de seis cifras, con migración de PIN anterior de cuatro cifras. La sesión se cierra tras quince minutos de inactividad. IndexedDB no está cifrada. El respaldo individual usa AES-GCM y una contraseña de al menos diez caracteres. La restauración comprueba formato e identidad de tarjeta y reemplaza el horario y los registros de esa tarjeta.

## Archivos de verificación

- `tests/rules.test.mjs`: reglas y seguridad con Node.js.
- `tests/index.html` y `tests/browser.js`: prueba de interfaz en navegador servido por HTTP.
- `PRUEBAS.md`: instrucciones y alcance de las suites.
