# Cambios entre las dos versiones del informe de la Entrega 2

Los cambios salen de comparar dos versiones del informe: **A** (`informe.md`) y **B** (`informe_1.md`). Los archivos no indican cuál es posterior, así que cada fila describe qué hace cada una. Los motivos se deducen del contenido.

## Cambios entre versiones

| Elemento | Cambio | Motivo | Impacto en Entrega 2 | Validación / pendiente |
| --- | --- | --- | --- | --- |
| Patrones de diseño | A incorpora Template Method, Adapter y Command; B no los incluye | A recoge la Entrega 3 | A añade 17 clases e interfaces y la Vista 4 | A coincide con los diagramas del repositorio |
| Procesos automáticos | A usa subclases de `ProcesoAutomatico`; B usa operaciones de los servicios y un `Ejecutor de tareas` | Aplicación del patrón en A; control de ejecuciones en B | Cambian clases, arquitectura y trazabilidad | El `Ejecutor de tareas` no está en los diagramas |
| Facturas rectificativas | A traslada lo cobrado a la rectificativa; B mantiene los cobros en la original | Resolver el saldo tras rectificar | Cambian CU-12, los invariantes y la conciliación | Por decidir. B no explica cómo cobrar lo pendiente de una original rectificada sin pagar |
| Modelo de datos | B añade `estado`, `intentos`, `fecha_fin` y `consultado_hasta` en `EJECUCION_PROCESO` | Recuperación ante fallos | Cambia el modelo ER | Faltan en los diagramas |
| Invariantes | A tiene IN-01 a IN-08; B, IN-01 a IN-12 con su responsable | Precisar qué garantiza cada parte | Cambia la numeración: la IN-03 de A es la IN-07 de B | Revisar las referencias cruzadas |
| Operaciones tras una baja | B añade la consulta SQL de pendientes y las operaciones permitidas y prohibidas | Detallar RB-14 | Amplía el apartado de modelo de datos | Incorporar a la versión final |
| Estados | A relaciona los estados entre modelos; B detalla transiciones y reglas | Precisar el ciclo de vida | Cambia el apartado de clases | Adaptar los nombres si se traslada a A |
| CU-12 | A usa Command y `trasladarCobros`; B comprueba `puedeRectificarse()` y emite en una transacción | Patrón en A; consistencia en B | Dos secuencias distintas | Depende del modelo de rectificativas |
| CU-13 | A consulta `existePago`; B registra primero, confía en la restricción única y reintenta hasta 3 veces | Evitar pagos duplicados y tratar fallos | Cambia la secuencia y B añade una tabla de errores | El diagrama del repositorio sigue a A |
| CU-17 | B impide dos bajas con `admiteBaja()` y detalla los estados | Cubrir la solicitud repetida | Amplía la secuencia | Incorporar a la versión final |
| Secuencias, apoyo | B añade la frontera con los servicios simulados y los mensajes a `BaseDatos` | Aclarar la notación | Sin cambios de diseño | Incorporar a la versión final |
| Propiedades de calidad | B las enlaza con sus NFR, explica los reintentos y separa operaciones síncronas y asíncronas | Justificar la arquitectura | Amplía el apartado de arquitectura | Incorporar a la versión final |
| Informe Scrum | B añade la leyenda de Trello y relaciona capturas, sprints y reuniones | Facilitar la lectura | Ninguno en el diseño | Corregir «Ortigosa»; la portada dice «Ortegosa» |

## Respuestas a las preguntas del cliente

| Pregunta | Dónde se responde |
| --- | --- |
| ¿Cómo se reflejan las pausas de los avisos en el CU-11? | En ambas versiones: CU-11 (FA-2), CU-15 (FA-3) y RB-22 |
| ¿Cuál es la secuencia exacta para generar una factura rectificativa? | `CU-12.puml`. El del repositorio sigue a A; B describe una secuencia distinta |
| ¿Cómo se evitan las notificaciones duplicadas? | En ambas versiones: RB-23 y la restricción UNIQUE de la tabla ENVIO |

## Pendiente de confirmar con el cliente

| Elemento | Hipótesis actual | Pendiente |
| --- | --- | --- |
| Q-01 | Un cliente con deuda puede darse de baja y se le sigue reclamando. B analiza además rechazar o aplazar la baja | Confirmar con el cliente |
| Q-17 | Los 5 días de plazo de pago son naturales | Confirmar con el cliente |
| Q-10 | Los rangos de tarifa son configurables | Pedir la tabla de tarifas actual |
| Q-11, Q-13 | Conservación de datos y datos fiscales de clientes extranjeros | Confirmar con la gestoría |
| Q-12 | Campos del PDF de la factura | Recibir la factura de ejemplo |
| Q-14 | Umbrales de aprobación de 2.000 € y 10.000 € | Confirmar los importes |
| Q-04 (A) / H-1 (B) | Qué ocurre con los cobros y el saldo al rectificar | Preguntar al cliente |
| H-2 (B) | Un cliente dado de baja puede seguir recibiendo facturas puntuales | Preguntar al cliente |
