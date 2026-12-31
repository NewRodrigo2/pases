# Borrador histórico · Requisitos iniciales de ARCO

Este documento conserva requisitos de una etapa anterior y puede contener reglas o controles que ya cambiaron. La especificación vigente está en `../DOC-001-MAESTRO.md`.

---

DOC-001-MAESTRO: Agenda Web de Control de Incidencias



NOTA: son sinonimos es este documento colega, usuario, trabajador

las horas en PS se suman en fracciones de 0.5 1.0 1.5 2.0 

el PIN/contraseña de 4 dígitos es un bloqueo local rápido

La fecha se captura por el usuario en PE y A, se registra automatica en R y PS



1\. Descripción del Proyecto, Nombre del proyecto: 

Agenda para el registro, control y seguimiento de incidencias laborales. "ARCOS"

Alcance de usuarios: Herramienta de uso interno exclusivo para el titular y sus colegas. 

No está dirigida al público en general ni tiene fines comerciales o de producción masiva.

Privacidad y aislamiento de datos: Cada trabajador gestiona su propia información de forma independiente; ningún usuario puede visualizar ni modificar los registros de otras personas.

No se solicitan datos personales.

No se guardan datos en el servidor, toda informacion en su telefono o computadora con IndexedDB.



Principio de diseño: La simplicidad prima sobre la cantidad de funciones; el registro de cualquier incidencia debe completarse en pocos clics.



2\. Objetivo y Problema a ResolverProblema actual: 

Los trabajadores olvidan comprobar sus incidencias ante Recursos Humanos en tiempo y forma, lo que provoca descuentos directos en su nómina.



Objetivo: Permitir que cada trabajador monitoree sus propias incidencias acumuladas y dé seguimiento puntual a su comprobación ante Recursos Humanos.



3\. Arquitectura y TecnologíaPlataforma: Portal web responsive accesible desde navegador web (computadora y dispositivos móviles).

Enfoque de desarrollo: Producto Mínimo Viable (MVP) pequeño, funcional y con captura manual de datos.



4\. Criterios y Reglas de NegocioDerechos y límites por trabajadorRetardos: 

Máximo 5 retardos al mes (R).

Horas de permiso de salida (PS): Máximo 6 horas al mes, utilizables durante la jornada laboral o al final de la misma, con un límite máximo de 2 horas por día.

Permisos Económicos (PE): Máximo 12 días al año, con un tope de 2 días por mes.

Ausencias (Faltas) (A): El trabajador puede ausentarse en días de su jornada laboral, pero debe comprobar la causa ante Recursos Humanos.

Reglas de cálculo automático en los pases de salida al final de la jornada, el sistema debe calcular automáticamente las horas tomadas comparando la hora de salida registrada contra la hora de salida normal configurada en el horario de trabajo del usuario.

En los pases de salida intermedios, el sistema calcula la duración entre la hora de salida y la hora de regreso.

Las horas de pase de salida intermedio de jornada y de al final de jornada se suman en el total del mes.



5\. Requerimientos Funcionales (Acciones de Registro):

5.1 El usuario ingresa con login y contrasena que debera ser de 4 numero, que no deben ser iguales a su tarjeta de checar.

5.2 El sistema debe permitir al usuario: Registrar retardos mediante un botón directo de "Sumar retardo" y "boton restar retardo"

5.3 Registrar pase de salida intermedio (dentro de la jornada), capturando hora de salida y hora de regreso, fecha del sistema.

5.4 Registrar pase de salida al final de la jornada, capturando  hora de salida (calculando el tiempo respecto a su horario normal). fecha del sistema.

5.5 Registrar permisos económicos, capturando la fecha correspondiente.

5.6 Registrar ausencias en cualquier día correspondiente a su jornada laboral, capturando la fecha.

5.7 Marcar el estado de comprobación ante Recursos Humanos para cada incidencia.



6\. Datos Mínimos del Trabajador y de los RegistrosPerfil del trabajadorNúmero de tarjeta de checar.

Contrasena para el login.

Jornada de trabajo (opciones: Lunes a Viernes, Fin de Semana, Nocturno A, Nocturno B).

Horario de trabajo: Hora de entrada y hora de salida habitual.

Indicador de comprobación en registrosEtiqueta Verde: Incidencia ya comprobada ante Recursos Humanos (Sí).Etiqueta Roja: Incidencia pendiente de comprobar ante Recursos Humanos (No).



7\. Visión de la Interfaz (Vista Principal en Una Sola Página)

La pantalla principal mostrara un un recordatorio automatico en pantalla emergente de "tienes incidencias por comprobar" en caso de etiqueta roja, 

mensaje automatico se se cierra con un clic en cualquier parte de la pantalla.

concentrará el resumen mensual y el detalle operativo de cada usuario:

Contador de retardos acumulados en el mes.

Contador del total de horas de permiso tomadas en el mes.

Contador de ausencias acumuladas en el mes.

Listado de días con pase de salida, mostrando las horas tomadas en cada día (calculadas contra el horario normal cuando aplique) y su etiqueta de comprobación (Verde = Sí / Roja = No).

Listado detallado de horas tomadas en el mes (desglosado por día y cantidad de horas).

Listado de días de Permiso Económico (PE) tomados en el mes, con su indicador de comprobación.

Listado de fechas de ausencias registradas en el mes, con su indicador de comprobación.



8\. Exclusiones (Fuera del Alcance del MVP)El sistema NO incluye:Inteligencia Artificial (IA).Conectividad Bluetooth.Chat interno.Videollamadas.Generación automática de archivos PDF.



9\. Registro del usuario:

9.1 registro con captura jornada, 

9.2 captura numero de tarjeta de chacar, 

9.3 captura horario de trabajo habitual, 

9.4 crea contrasena

9.5 mensaje de "No se solicitan datos personales.No se guardan datos en el servidor, toda informacion en su telefono o computadora".

9.6 login solicita numero de tarjeta de checar y contrasena





10\. Decisiones Clave del ProyectoLos datos se registrarán de forma manual por cada usuario.

El acceso se realizará exclusivamente mediante navegador web.

Se priorizará la facilidad de uso y rapidez sobre funciones complejas.

Se iniciará con un MVP pequeño y funcional, garantizando la privacidad individual de cada cuenta.



11\. Pregunatas a la IA. 

11.1 que pasaria con la informacion de los usuarios si se actualiza la pagina con una nueva funcion



















