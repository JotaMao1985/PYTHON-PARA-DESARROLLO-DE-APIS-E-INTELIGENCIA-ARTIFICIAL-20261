# Plan de mejora del contenido del capítulo 2 — borrador para aprobar

> Escrito el 2026-12-03 por la sesión maestra, sobre la línea base del vault (etiqueta `linea-base-c02`) y con
> **D10 decidida** (A′: caso conductor `trm-api`, TRM de datos.gov.co).
> Archivo: `2_Python_para_APIS_IA_HTTP.html` en la rama `claude/course-content-improvement-9d5a81`.
> **Nada de esto está hecho: es la propuesta que el docente aprueba, cambia o recorta.**

## Contexto

El capítulo 1 reescrito termina con una promesa: «En la semana 2 le harás su primera petición HTTP a una API de
datos, recibirás JSON y lo convertirás en objetos de Python». El capítulo 2 actual no la cumple. Enseña HTTP con un
cliente que apunta a un dominio de ejemplo (`api.empresa.com`) y muestra una salida inventada. Además gasta su
tiempo en dos adelantos, clases (del 3) y Pydantic (del 4), y cierra con la síntesis del capítulo 1 viejo.

| Medida (línea base, 2026-12-03) | Cifra |
|---|---|
| Afirmaciones inventariadas | 39: 23 citadas, 10 criterio, 2 derivadas, 2 ejecutadas, 2 ilustrativas |
| Contradichas por ejecución, por la fuente o por el propio curso | **16** |
| Dudosas o sin poder juzgar sin leer la fuente | 14 |
| Sostenidas | 9 |
| Bloques con salida mostrada | 3 ejecutables: **2** no coinciden; el cliente HTTP no se puede ejecutar (dominio ficticio) |
| Citas en el texto | 0 |
| Figuras | 1 gráfica (radar de minutos, con defectos) y 5 tablas sin fuente |
| Ejercicios | 14 preguntas de opción única; la correcta es la más larga en 13 y va en la posición 2 en 10; 4 distractores de broma; 0 con entregable |

**Los veredictos se sometieron a refutación.** Un verificador independiente (Opus 5.5, contexto limpio) intentó
refutar los 12 que dependen de una fuente. No refutó ninguno; cinco se sostienen con matiz. El más importante: GET
sí expone los datos en la URL (RFC 9110 §17.9), así que la corrección reconoce esa parte de razón y aclara que lo
que protege el cuerpo es TLS, no el método.

### Lo que se comprobó hoy sobre la fuente del caso
Todo ejecutado el 2026-12-03 con Python 3.14.4 y `requests` 2.34.2:

- **La fuente responde y sirve para enseñar.**
  - `GET https://www.datos.gov.co/resource/32sa-8pi3.json` devuelve 200, `application/json`, sin clave.
  - Tiene 8398 filas, del 1991-12-02 al 2026-12-03.
  - Licencia CC BY-SA 4.0. Publicador: Superintendencia Financiera de Colombia.
- **Los cuatro errores que el capítulo enseña se pueden provocar contra la API real:**
  - columna inexistente en `$where`: **400**;
  - `$limit=abc`: **400**;
  - conjunto inexistente: **404**;
  - `POST` al recurso: **403**, «authentication_required».
- **`valor` llega como texto** (`"3468.37"`), aunque los metadatos declaran la columna `number`. Las fechas llegan como
  `"2026-12-03T00:00:00.000"`.
- **Cada fila es un intervalo de vigencia.** Por ejemplo, la del 2026-11-28 vale hasta el 2026-11-30.
- **Cupo** (documentación de Socrata, `dev.socrata.com/docs/app-tokens`, leída hoy):
  - Sin token, las peticiones salen de un fondo compartido por IP y el límite es «mucho menor». No publican la cifra.
  - Con token de aplicación, hoy no limitan salvo abuso. El token va en el encabezado `X-App-Token`.
  - Si limitan, responden **429**.
  - La documentación pide proteger el token, porque quien lo copie gasta su cupo.

  Para clase basta sin token. Desde el capítulo 8, el token es un secreto real (D10).

### El puente con el capítulo 1 sale solo
El `match` del capítulo 1 clasifica registros como `{"precio": 102.9}`, con el patrón `int() | float()`. La API real
manda `{"valor": "3468.37", ...}`, y ese patrón lo clasificaría como inválido porque el número llega como texto. El
gancho del capítulo 2 es esa sorpresa: **la primera petición real rompe el supuesto de la semana 1**.

## Decisiones que necesita el docente

| | Pregunta | Recomendación |
|---|---|---|
| **C2-A** (D10-b) | ¿Cómo se construye el repositorio de referencia `trm-api`? | **Diseño completo y código por tandas.** Ahora: un documento con los 13 estados (qué archivos y qué funciones tiene cada etiqueta), más el código de `cap-01` y `cap-02` con sus pruebas, sin red. Cada tanda posterior escribe sus etiquetas. La propuesta D10 pedía el repositorio entero antes de escribir; eso aplaza el capítulo 2 varias semanas, y el diseño ya protege contra la deriva. **Crear el repositorio público en GitHub es su decisión**: hasta su visto bueno, vive en local. |
| **C2-B** | ¿Clases en el capítulo 2? | **No: funciones.** `fuente.py` con `obtener_trm(desde, hasta)` y `a_registro(fila)`. La clase `SerieTRM` es el ejemplo del capítulo 3, que así hereda algo y no empieza de cero. Sale el `APIClient`. |
| **C2-C** | ¿Qué pasa con los 40 min de Pydantic? | **Un recuadro de adelanto, sin código.** La práctica del syllabus pide validar **a mano** («parsear un JSON, validarlo y responder con un diccionario»). Convertir `"3468.37"` y la fecha a mano, con sus casos de error, es el dolor que el capítulo 4 resuelve con Pydantic. La idea de «`None` frente a 0» se conserva, ahora con la TRM: un fin de semana no es una TRM de 0. |
| **C2-D** | ¿Y el bonus de funciones? | **Se conserva como material de consulta**, corregido y más corto. Ahora el capítulo vive de funciones, así que el repaso le sirve a quien llegue flojo. |
| **C2-E** | ¿Cuánto HTTP? | **Lo que el curso usa hasta el 13:** <ul><li>la anatomía de la petición y la respuesta;</li><li>los métodos GET, POST, PUT, PATCH y DELETE con su semántica (segura, idempotente) según RFC 9110 §9;</li><li>los códigos por familias, con los cuatro provocados contra la API real;</li><li>los encabezados `Accept`, `Content-Type`, `User-Agent` y `X-App-Token`;</li><li>el tiempo de espera (`timeout`).</li></ul> La autenticación va en un recuadro: Basic con RFC 7617, una clave en un encabezado propio de cada API (RFC 6648 sobre el prefijo `X-`) y Bearer con RFC 6750. Los secretos de verdad llegan en el 8. |
| **C2-F** | ¿Cómo se muestran salidas de una API que cambia cada día? | **Consultas con rango de fechas fijo** (p. ej. noviembre de 2026). El histórico no cambia, así que la salida se ejecuta y se pega como cualquier otra. Lo que depende de «hoy» (`$order DESC`) se muestra con su fecha de captura. Para clase sin conexión: `datos/trm_muestra.json`, una muestra congelada con la atribución CC BY-SA. |
| **C2-G** | ¿Trabajo autónomo de la semana 2? | Hoy dice «Redactar los esquemas de entrada y salida del **dataset elegido**», que ya no existe (C1-C). Propuesta: **«Probar la conexión a la fuente de datos de tu proyecto: una petición, la respuesta guardada en JSON y una tabla de sus campos con el tipo con que llegan.»** Cambia la fila de la semana 2 del syllabus. Las semanas 3 y 4, que también dicen «dataset elegido», se corrigen con sus capítulos. |
| **C2-H** | ¿Qué ejercicios? | Los 14 quizzes se sustituyen por la taxonomía **E1–E8** (Fase 6). Se añade **un reto con entregable** para la práctica guiada: `fuente_trm.py` en el repositorio del proyecto, con una función que pide un rango, valida a mano y devuelve registros limpios, una prueba sin red con la muestra congelada y `requests` fijado en `requirements.txt`. La TRM le sirve al proyecto (su capa macro pide USD/COP) sin tocar los 60 puntos de «Riesgo». |
| **C2-I** | ¿Qué fuentes faltan? | **Tanda 03** a Zotero (lista abajo). |

### Fuentes para la tanda 03 (C2-I)
Todas de acceso abierto, con el circuito de F2: metadatos verificados, RIS, comprobación por la API y vista previa.

- **HTTP:**
  - RFC 6585 (429);
  - RFC 6648 (prefijo `X-`);
  - RFC 6749 (OAuth 2.0);
  - RFC 6750 (Bearer);
  - RFC 7617 (Basic).

  RFC 9110 y RFC 8259 ya están en Zotero.
- **Python:**
  - documentación de `json` (tabla de conversión) y de `pickle` (aviso de seguridad, «What can be pickled», protocolos);
  - PEP 668 (entornos gestionados externamente).
- **requests:** Quickstart (`params`, `json()`, `raise_for_status`, `timeout`) y Advanced Usage (Session Objects).
- **Socrata:** App Tokens, Response Codes y la referencia de SoQL (`$where`, `$order`, `$limit`, `$select`).
- **Datos:**
  - el conjunto TRM en datos.gov.co, como ítem de tipo *dataset*, con su identificador `32sa-8pi3`;
  - la licencia CC BY-SA 4.0.
- **scikit-learn:** «Model persistence», para la fragilidad de pickle entre versiones.

## Fases

Mismo orden que el capítulo 1: fuentes antes de la prosa, exactitud antes de la ampliación y el capítulo entero
antes de la coherencia hacia afuera.

### Fase 0 · Preparación
- **El capítulo 2 pasa a secciones propias** (`"propia": true` en `modulo_2.jsx`), como el 1. Su montado no se
  reproduce con ninguna revisión de `lp-base`, así que escribirlo como componentes propios lo libera del heredado.
  Se monta con `LP_BASE=f09f7b1`, la plantilla del 1.
- **Repositorio de referencia `trm-api`** (C2-A), en local:
  - el diseño de los 13 estados;
  - las etiquetas `cap-01` (repositorio, entorno, `requirements.txt`, `.gitignore`, el decorador del capítulo 1) y
    `cap-02` (`fuente.py`, la muestra congelada y las pruebas sin red);
  - Python 3.14.10 y versiones fijadas.
- Tanda 03 a Zotero y `referencias.json` exportado de nuevo.

### Fase 1 · Fuentes
- Leer cada fuente y copiar el pasaje, con su sección, en la nota de la afirmación.
- Las 23 afirmaciones `citada` pasan a `leida` o se reescriben como criterio, derivada o ilustrativa.
- Las 14 dudosas o sin juzgar se resuelven una por una, con la decisión escrita. Las que no se pueden respaldar
  («JSON más lento», «extremadamente rápido») se miden o salen.

### Fase 2 · Exactitud
- Las 16 contradichas, entre ellas:
  - «seguro» según RFC 9110 §9.2.1;
  - «422 Unprocessable Content»;
  - el contenido en un GET (§9.3.1);
  - el límite del cuerpo (413);
  - qué guarda pickle;
  - el protocolo 5;
  - `predict` que devolvía 0.0, que sale con el cliente ficticio.
- Todo el código **ejecutado** en 3.14.10, con la salida pegada de la ejecución.
- Commit propio.

### Fase 3 · Sección HTTP (el centro del capítulo)
- **Gancho:** el registro del capítulo 1 frente a la fila real de la TRM.
- **Primera petición** con `curl` y con `requests`, contra el rango fijo (C2-F). Se ve la URL que construye `params`,
  el estado, los encabezados y el cuerpo.
- **Figura: anatomía de la petición y la respuesta**, con esa petición real: línea de petición, encabezados y
  contenido; línea de estado, encabezados y contenido.
- **Métodos con su semántica**: una tabla que sustituye a «GET frente a POST», con RFC 9110 §9.
- **Códigos de estado:**
  - una figura de las familias 1xx–5xx (RFC 9110 §15);
  - los cuatro errores provocados contra la API real (400, 400, 404, 403);
  - el 429 de Socrata (RFC 6585);
  - el 403 frente al 401, como pregunta de criterio (E8). La interpretación se verifica con RFC 9110 §15.5.2 y
    §15.5.4 antes de escribirla.
- **`fuente.py`** como funciones (C2-B):
  - `timeout` obligatorio;
  - `raise_for_status`;
  - un error que se ve, sin el 0.0 silencioso;
  - `Session` solo si se justifica.
- **Recuadro de autenticación** (C2-E). No poner tokens en la URL (RFC 6750 §5.3); el matiz de §17.9 sobre GET y
  la URL.

### Fase 4 · Serialización
- **Figura: el viaje de un dato serializado** con la TRM: el texto JSON que llega, el `dict` de Python, el `float`
  y la `date` que se construyen a mano, y lo que se pierde de vuelta (la tupla se vuelve lista, la fecha se vuelve
  texto).
- **JSON frente a pickle**, con la tabla de conversión de `json` y la documentación de pickle:
  - qué guarda pickle (referencias por nombre, sin lambdas);
  - el aviso de seguridad;
  - el protocolo 5 ejecutado;
  - pickle no viaja entre lenguajes ni entre versiones de una librería (scikit-learn).
- **Estadística del capítulo:**
  - una muestra con `$select=count(*), min(vigenciadesde), max(vigenciadesde)`;
  - por qué un fin de semana es un intervalo y no un 0: el lema «`None` frente a 0», trasladado a la TRM;
  - la decisión del paso de tiempo queda anunciada para el capítulo 7.

### Fase 5 · Validación a mano y dependencias
- **Validar a mano** (C2-C), que es la práctica del syllabus:
  - convertir `valor` y las fechas;
  - rechazar con un mensaje claro la fila sin valor, el valor no numérico y el desde posterior al hasta;
  - devolver un diccionario limpio.
- El recuadro de Pydantic anuncia que el capítulo 4 hace esto en tres líneas.
- **`requirements.txt`:** se hereda el del capítulo 1 y se añade `requests` con su versión fija. Sin repetir el
  flujo del 1. Se corrige «garantía de que funcionará igual». La advertencia del `pip` global se actualiza con
  PEP 668.

### Fase 6 · Portada, síntesis y evaluación
- **Portada:** la tabla de la sesión alineada con lo que el capítulo enseña. El trabajo autónomo, según C2-G.
- **Síntesis propia:** HTTP, serialización, validación a mano y dependencias. Sale el radar; sale el checklist de
  «verificar supuestos» (D12).
- **Puente al capítulo 3:** las funciones de `fuente.py` piden a gritos una estructura que guarde la serie y sepa
  calcular sus rendimientos. Eso es `SerieTRM`, la primera clase.
- **Lecturas** desde Zotero: RFC 9110 (§9 y §15), RFC 8259, la documentación de `requests` y de `json`.
- **Ejercicios E1–E8 (C2-H):**
  - E2 Predice la salida: qué URL construye `params`;
  - E3 Diagnóstico: el `predict` que devolvía 0.0, o el `match` del capítulo 1 ante `"3468.37"`;
  - E1 Traza: el viaje de un dato por `json.dumps` y `json.loads`;
  - E6 Emparejar: los códigos con lo que los provoca;
  - E5 Ordena los pasos: petición → estado → JSON → validación → registro;
  - E8 Criterio: ¿JSON o pickle para este caso? ¿403 o 401?;
  - E7 Interpretación: qué dice el conteo de filas sobre la frecuencia de la serie.
- **Reto con entregable** (C2-H).
- Opciones sin la correcta como la más larga y sin distractores de broma.
- Tuteo (C1-H).
- **Syllabus:** la fila de la semana 2 (autónomo, C2-G).

### Fase 7 · Cierre
- Remontar y comprobar:
  - `auditar.py 2` sin pérdidas;
  - `verificar_fuentes.py --con-pandoc` en verde;
  - las 24 pruebas de fuentes;
  - los bloques ejecutados contra la etiqueta `cap-02` de `trm-api`.
- Recorrido en el navegador:
  - las secciones;
  - las citas;
  - «Referencias»;
  - consola limpia;
  - 375 px.
- Lectura independiente (Opus, contexto limpio) de cada pareja cita–pasaje.
- Las notas del vault en su estado final.

## Fuera de este capítulo (no se toca aquí)
- **Capítulo 1:** su puente puede nombrar `trm-api` cuando el repositorio sea público. Es un retoque de una frase.
- **Especificación del proyecto (D10-e):** `yfinance` y la TRM en `/macro`, en la pasada de cierre, acordado con
  Teoría del Riesgo.
- **El cronograma de Teoría del Riesgo** (el VaR en la semana 6) se confirma antes de la tanda 3, no ahora.

## Modelos y agentes
| Trabajo | Quién |
|---|---|
| Redacción, `trm-api`, integración y cada punto de control | Sesión maestra (Opus 5.5) |
| Verificar cada pareja afirmación–pasaje en contexto limpio | Opus 5.5, esfuerzo alto (D07) |
| Metadatos de la tanda 03 | Sonnet 5.5 |
| Ejecución del código, peticiones reales y recorrido en el navegador | Sesión maestra |

## Verificación
- Ninguna salida mostrada sin ejecución, sin fecha de captura o sin marca de ilustrativa.
- Cada `<Cita>` con su fila en el registro y su pasaje leído. La lectura independiente no deja ningún «no-respalda».
- Las 39 afirmaciones en un estado final (`resuelta`, `verificada`, `leida` o `eliminar`).
- Las pruebas de `trm-api` en `cap-02` en verde **sin red**.
- El reto resuelto de punta a punta en una máquina limpia, siguiendo solo el texto del capítulo.
- Los quizzes, contestados con la estrategia de la opción más larga, no deben aprobarse.
