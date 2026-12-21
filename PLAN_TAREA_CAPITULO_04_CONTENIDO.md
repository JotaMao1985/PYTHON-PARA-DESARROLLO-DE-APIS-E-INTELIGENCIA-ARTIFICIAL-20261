# Plan de mejora del contenido del capítulo 4 — borrador para aprobar

> Escrito el 2026-12-07 por la sesión maestra, sobre la línea base del vault (etiqueta `linea-base-c04`) y con
> D10 decidida (caso conductor `trm-api`).
> Archivo: `4_Python_para_APIS_IA_Pydantic.html` en la rama `claude/course-content-improvement-9d5a81`.
> **Nada de esto está hecho: es la propuesta que el docente aprueba, cambia o recorta.**

## Contexto

El capítulo 3 reescrito termina así: «Tu `ObservacionTRM` aceptó `valor="tres mil"` sin protestar […]. En la
semana 4 la observación pasa a ser un modelo de Pydantic […]. `a_registro` desaparece». El capítulo 4 actual no la
recibe. Abre con «edad: int», reparte el tema entre ocho clases de otros dominios y afirma cinco cosas que resultan
falsas al ejecutarlas.

Es la única semana sin sesión: el syllabus la declara «módulo de estudio autónomo». Eso no cambia. Se lee solo, así
que tiene que corregirse solo: ejercicios que se autocalifican y un reto con criterios de entrega claros.

| Medida (línea base, 2026-12-07) | Cifra |
|---|---|
| Afirmaciones inventariadas | 45: 15 citadas, 15 criterio, 14 ejecutadas, 1 ilustrativa |
| Contradichas | **13** |
| Dudosas | 14 |
| Sostenidas | 18 |
| Bloques de código | 9; los 8 ejecutables corren con Pydantic 2.14.4, pero ninguno muestra la salida fuera de comentarios |
| Citas en el texto | 0; tres artículos de Towards Data Science; dominio viejo `docs.pydantic.dev` |
| Figuras | 2 (flujo al 422, sesgo por cero), sin `<Fuente>`; la primera repite el error del 400 |
| Ejercicios | un cuestionario de 5 preguntas; la correcta es la más larga en las 5; sin reto |

**Los veredictos se sometieron a refutación.** Un lector independiente (Opus 5.5, contexto limpio) repitió las
ejecuciones en su propio entorno y leyó la documentación de Pydantic 2.14.4, FastAPI, pandas 3.1.2 y RFC 9110. No
refutó ninguno de los 23 veredictos; once se sostienen con matiz.

### Lo que se comprobó hoy para el plan
Ejecutado con Pydantic 2.14.4:
- **La fila cruda de la TRM entra directo en el modelo.** Con `validation_alias`, `vigenciadesde` pasa a `desde`;
  `"3182.99"` se convierte en `float` y `"2026-10-31T00:00:00.000"` en `date`. Esto sustituye a `a_registro`.
- **`model_validator(mode="after")`** rechaza la vigencia invertida con `value_error`.
- **`model_dump(mode="json")`** devuelve las fechas como texto ISO. Sustituye a `serializar` del capítulo 2.
- **El modo estricto rechaza los datos de la propia API** (`float_type`, `date_type`). Es la mejor demostración de
  para qué sirve el modo laxo.
- **`model_validate_json` con un JSON roto** da `json_invalid`.

### Lo más grave de la línea base
1. **Cinco afirmaciones falsas al ejecutarlas:**
   - la asignación no se valida por defecto (`validate_assignment`);
   - `multiple_of=5` rechaza el 99 que el código promete;
   - «precio con 2 decimales» no se impone con un `float`;
   - un JSON roto en FastAPI da **422 `json_invalid`**, no 400 (lo dicen el texto y la figura 1);
   - el mensaje del `ValueError` llega con el prefijo «Value error, ».
2. **Syllabus incumplido.** Promete serialización y deserialización y el capítulo solo nombra `model_dump`. Tampoco
   enseña el modo estricto ni `model_validator`.
3. **Hilo roto.** No hay TRM. Pide «los esquemas de tu dataset» y practicar con Kaggle, contra D10.
4. **Numeración corrida en uno** en todas las referencias cruzadas.
5. **La forma que enseña como propia, `Field(...)`, es la que la documentación desaconseja.**

Lo que se conserva:
- la idea de 0 frente a `None`;
- el ejemplo del correo que pasa como `str` (un tipo no valida el contenido);
- el bloque del 422 armado sin FastAPI, corregido;
- la advertencia sobre `iterrows`, con su cifra fechada.

## Decisiones que necesita el docente

| | Pregunta | Recomendación |
|---|---|---|
| **C4-A** (D10) | ¿Con qué caso? | **`ObservacionTRM` como modelo de Pydantic** (`trm-api`, etiqueta `cap-04`, `src/modelos.py`). La fila cruda de la API entra con `ObservacionTRM.model_validate(fila)`; `a_registro` y la validación a mano del capítulo 2 desaparecen. Salen Persona, Experimento, VariableEstadistica, Paciente, RegistroPaciente, MedicionLab, Encuestado y Transaccion; dos o tres pasan a ejercicios de transferencia. |
| **C4-B** | ¿Qué estilo de `Field`? | **`Annotated[...]` como forma principal**: la documentación enumera sus ventajas y desaconseja la elipsis `...`. `= Field(...)` se muestra una vez, como lo que vas a leer en código ajeno. |
| **C4-C** | ¿Qué serialización? | La que el syllabus promete. **De ida:** `model_validate` y `model_validate_json`. **De vuelta:** `model_dump`, `model_dump(mode="json")` y `model_dump_json`. **El contrato:** `model_json_schema()`, que es lo que FastAPI publica en la semana 6. Con la TRM, ida y vuelta, en lugar de `serializar`/`deserializar` del capítulo 2. |
| **C4-D** | ¿Laxo y estricto? | **Sí, con la TRM.** En modo estricto el modelo rechaza la respuesta de la API, porque los números llegan como texto (capítulo 2). Por eso el curso usa el laxo, y conviene saber qué convierte. |
| **C4-E** | ¿Qué validadores? | `field_validator(mode="before")` para el formato colombiano `1.234,56`, que el ejemplo actual rompe. `model_validator(mode="after")` para `desde ≤ hasta`. `model_config` con `frozen=True` (la observación sigue siendo inmutable, como en el 3) y `validate_assignment` explicado tal como es. |
| **C4-F** | ¿Qué se dice del 422? | Lo que se ejecuta. `ValidationError` reúne todos los errores, con `loc`, `msg`, `type`, `input` y, a veces, `ctx`; `msg` lleva el prefijo «Value error, ». Un JSON roto da `json_invalid`, en Pydantic y en FastAPI; el 400 es la semántica general de RFC 9110, no lo que devuelve FastAPI. Se corrige la figura 1. |
| **C4-G** | ¿Y la figura del sesgo por cero? | **Rehecha con la TRM:** los días sin fila rellenos con 0 bajan la media de noviembre de 3355,76 a 1794,98 (ejecutado en el capítulo 2). Así el 2 y el 4 cuentan la misma historia con el mismo dato. |
| **C4-H** | ¿Y los DataFrames? | **Material de consulta.** `to_dict("records")` frente a `iterrows`, con la cifra medida, su fecha y sus versiones (6–7× con pandas 3.1.2). `TypeAdapter(list[ObservacionTRM])` para validar la lista entera. Pandera, como enlace para practicar. |
| **C4-I** | ¿Qué ejercicios? | La taxonomía **E1–E8**, con autocalificación porque no hay sesión, y **un reto con entregable**. Es la práctica del syllabus: los modelos de entrada y salida del proyecto, provocando a propósito cada tipo de error, con pruebas. |
| **C4-J** | ¿Fuentes? | **Tanda 05** a Zotero (lista abajo). Los tres artículos de TDS pasan a una lista «para practicar», como permite la política, sin respaldar nada. |

### Fuentes para la tanda 05 (C4-J)
Ya están en Zotero: la documentación de Pydantic (inicio, campos, tipos, validadores, errores, modo estricto),
«Handling errors» de FastAPI, RFC 9110 y PEP 484.

Faltan:
- **Pydantic:**
  - «Models» (`__init__` por defecto, `model_validate`);
  - «Serialization»;
  - «JSON» (`model_validate_json`);
  - «Configuration» (`validate_assignment`, `frozen`);
  - «Aliases»;
  - «Type Adapter»;
  - «Validation errors» (`json_invalid`, `value_error`);
  - «JSON Schema».
- **pandas 3.1.2:** «Working with missing data» y «Essential basic functionality», sección *Iteration*.
- **Python 3.14:** `math.nan`.

## Fases

### Fase 0 · Preparación
- **El capítulo 4 pasa a secciones propias.** Las dos figuras de `componentes/modulo_4.jsx` se rehacen. Es de la familia
  `curriculum`, así que antes de `montar.py` corre `convertir_react.py`. Se monta con la plantilla `f09f7b1`.
- **`trm-api`, etiqueta `cap-04`:**
  - `src/modelos.py` con `ObservacionTRM(BaseModel)`;
  - `fuentes.construir_serie` valida con `model_validate`, y `a_registro` se retira;
  - pruebas sin red, incluidos los errores provocados;
  - se actualiza `DISENO.md`.
- Tanda 05 a Zotero.

### Fase 1 · Fuentes
Leer cada fuente y copiar el pasaje en su nota. Las afirmaciones `citada` pasan a `leida` o se reescriben.

### Fase 2 · Exactitud
- Las 13 contradichas y las dudosas que el verificador matizó.
- Todo el código, ejecutado con Pydantic 2.14.4 y con la salida pegada en un `Accordion`.
- Las referencias cruzadas, renumeradas.

### Fase 3 · Del texto al modelo
- **Gancho:** la `ObservacionTRM` del capítulo 3 aceptó «tres mil».
- **El modelo con `Annotated`**, alias y coerción, sobre la fila cruda.
- **Figura «de texto a modelo»:** la fila en texto, `ObservacionTRM` validada y `model_dump(mode="json")`.
- **Modo laxo frente a estricto** con la TRM (C4-D).
- **0 frente a `None`**, con la figura rehecha (C4-G).

### Fase 4 · Validadores, serialización y errores
- `field_validator` para el formato `1.234,56`; `model_validator` para `desde ≤ hasta`; `model_config` (C4-E).
- Serialización de ida y vuelta, y `model_json_schema()` como anticipo de la documentación de FastAPI (C4-C).
- **El 422:** `ValidationError`, sus campos y el prefijo «Value error, ». La figura 1, corregida (C4-F).

### Fase 5 · Portada, consulta, síntesis y evaluación
- **Portada:** `Motivacion` con el puente desde el 3. La tabla dice «módulo de estudio autónomo», como el syllabus.
- **DataFrames y `TypeAdapter`**, como material de consulta (C4-H).
- **Ejercicios E1–E8:**
  - E2 Predice: qué convierte el modo laxo y qué no;
  - E3 Diagnóstico: el validador de la coma decimal que rompe con el punto de miles;
  - E1 Traza: el orden de los validadores `before`, `after` y `model_validator`;
  - E6 Emparejar: tipos de error con su causa;
  - E5 Ordena: de la fila cruda a `model_dump_json`;
  - E7 Interpretación: qué dice cada campo de un error;
  - E8 Criterio: ¿laxo o estricto para esta fuente?
- **Reto con entregable** (C4-I).
- **Síntesis y puente al capítulo 5:** el modelo ya sabe validar; falta un servicio que reciba peticiones.
- **Bibliografía:** desde Zotero; los artículos de TDS, en «para practicar».
- **Syllabus, semana 4:** la práctica todavía dice «del dataset»; pasa a ser «de la fuente de datos del proyecto».

### Fase 6 · Cierre
- `verificar_fuentes.py --con-pandoc` y las 24 pruebas de fuentes.
- Los bloques compilan (`extraer_codigo.py` y `ast.parse`) y se ejecutan contra `cap-04`.
- Recorrido en el navegador: consola limpia y 375 px.
- Lectura independiente de cada pareja cita–pasaje, en todas sus apariciones.
- `estampar_referencias.py` después de montar.

## Fuera de este capítulo
- **Capítulo 5:** recibe el modelo para su primer servicio (DISENO `cap-05`).
- **Capítulo 6:** el 422 de FastAPI se muestra de verdad, con `TestClient`. Aquí se anticipa sin FastAPI.
- **Capítulo 7:** la política de huecos (el paso de tiempo) sigue pendiente; el 4 solo la anuncia.

## Modelos y agentes
| Trabajo | Quién |
|---|---|
| Redacción, `trm-api`, integración y cada punto de control | Sesión maestra (Opus 5.5) |
| Verificar cada pareja afirmación–pasaje en contexto limpio | Opus 5.5, esfuerzo alto (D07) |
| Metadatos de la tanda 05 | Sonnet 5.5 |

## Verificación
- Ninguna salida mostrada sin ejecución; versiones fijadas.
- Cada `<Cita>` con su fila en el registro y su pasaje leído; la lectura independiente no deja ningún
  «no-respalda».
- Las 45 afirmaciones en un estado final.
- Las pruebas de `trm-api` en `cap-04`, en verde y sin red.
- El reto, resuelto de punta a punta siguiendo solo el texto (es un módulo autónomo).
- Los ejercicios, contestados con la estrategia de la opción más larga, no deben aprobarse.
