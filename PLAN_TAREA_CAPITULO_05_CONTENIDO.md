# Plan de mejora del contenido del capítulo 5 — borrador para aprobar

> Escrito el 2026-12-08 por la sesión maestra, sobre la línea base del vault (etiqueta `linea-base-c05`) y con
> D10 decidida (caso conductor `trm-api`).
> Archivo: `5_Python_para_APIS_Del_Modelo_al_Servicio_Web.html` en la rama `claude/course-content-improvement-9d5a81`.
> **Nada de esto está hecho: es la propuesta que el docente aprueba, cambia o recorta.**

## Contexto

El capítulo 4 reescrito termina así: «En la semana 5, `trm-api` tiene su primer servicio web (`GET /trm/ultima`,
`GET /trm?desde&hasta`), y cada respuesta sale de un `ObservacionTRM`». El capítulo 5 actual no lo recibe. Abre con
una regresión logística de riesgo crediticio en dólares y reparte el tema entre edades, «datasets» de 1500 filas y un
servicio de encuestas. La práctica que promete la tabla y el syllabus, «exponer la limpieza de datos de la semana 1
como endpoint», no aparece en ninguna sección.

La sección 4, «La aplicación: qué es y cómo se levanta» (escrita a mano en la T6 del módulo 5), coincide con la
ejecución y se conserva.

| Medida (línea base, 2026-12-08) | Cifra |
|---|---|
| Afirmaciones inventariadas | 53: 19 citadas, 17 ejecutadas, 17 criterio |
| Contradichas | **12** |
| Dudosas | 22 |
| Sostenidas | 19 |
| Bloques de código | 15 (9 de Python, 5 de terminal, 1 de salida); el `/predict` necesita un `modelo_credito.pkl` que nadie entrena; ninguna salida mostrada salvo la de uvicorn |
| Citas en el texto | 0; cinco referencias sin año ni URL |
| Figuras | 3 (flujo en producción, de `main.py` a `:8000`, diagramas de tiempo), sin `<Fuente>`; los diagramas de tiempo se pintan en una sola línea |
| Ejercicios | 3 preguntas de opción múltiple (la correcta es la más larga en las 3), 4 ejercicios abiertos sin respuesta ni entregable, 8 preguntas de sustentación sin criterio |

**Los veredictos se sometieron a refutación.** Un lector independiente (Opus 5.5, contexto limpio) repitió las
ejecuciones y leyó PEP 333 y 3333, RFC 9110, la especificación ASGI y la documentación de FastAPI, uvicorn, Flask,
Starlette y asyncio. Respaldó 29 de 36, matizó 6 y **refutó uno**. La línea base había tachado de error el `async def`
del `/predict`, pero lo había medido con una espera bloqueante simulada. `predict_proba` de una regresión logística tarda
unos 38 µs, y para un cómputo así FastAPI recomienda `async def`, que además resultó más rápido que `def`.

### Lo que se comprobó hoy para el plan
Ejecutado con Python 3.14.4, fastapi 0.165.2, uvicorn 0.56.0 y Flask 3.1.3, sobre `trm-api` `cap-04` y la muestra de
noviembre de 2026:
- **El primer servicio funciona sin tocar el modelo.** `GET /trm?desde&hasta` devuelve una lista de `ObservacionTRM`, y
  FastAPI publica su esquema en `/openapi.json`. La respuesta sale con los nombres del modelo (`desde`, `hasta`), no con
  los de la API, porque el alias del capítulo 4 es solo de entrada.
- **`desde ≤ hasta` con el validador del capítulo 4.** Un modelo de Pydantic usado como conjunto de parámetros de
  consulta (`Annotated[Rango, Query()]`) da un 422 `value_error` con el mismo formato que el capítulo 4. No hace falta un
  `HTTPException` a mano.
- **El contraste con Flask, con la misma ruta.** `request.args.get("desde", type=date.fromisoformat)` devuelve `None` en
  silencio ante `14/11/2026` y responde 200. FastAPI responde 422 `date_from_datetime_parsing`. Es el «fallo
  silencioso» del capítulo 2.
- **«Exponer la limpieza» tiene forma.** `GET /trm/rendimientos?desde&hasta&log=` expone la `SerieTRM` del capítulo 3.
  Con una sola observación devuelve `[]` sin avisar: es una pregunta de diseño para el reto.
- **`def` o `async def` con el caso real.** `FuenteMuestra` lee un archivo y `FuenteDatosGov` usa `requests`; las dos
  bloquean, así que la ruta va con `def`. Con `httpx.AsyncClient` iría con `async def`. Medido: una espera bloqueante de
  0,3 s dentro de `async def` atiende 10 peticiones en 3,05 s, y con `def` en 0,31 s.

### Lo más grave de la línea base
1. **Hilo roto.** No hay TRM ni primer servicio de `trm-api`. La práctica no tiene enunciado.
2. **El 5 y el 6 se pisan.** El syllabus de la semana 6 dice «reescribir el servicio de la semana 5 en FastAPI», pero el 5
   ya está en FastAPI, y los dos enseñan async/await.
3. **Afirmaciones de concurrencia falsas o sin fuente:**
   - «una aplicación WSGI atiende una petición tras otra»: el servidor de desarrollo de Flask atendió 10 a la vez;
   - «2x-3x más peticiones por segundo», sin fuente (medido: 5,04 s, 1,51 s o 0,31 s según los procesos);
   - «en paralelo» por concurrente;
   - «Pydantic detecta errores en el editor»;
   - «`--reload` desactiva optimizaciones».
4. **La regla de `def` y `async def`, incompleta.** Solo cubre la E/S, y la lista de errores condena el caso que el
   propio `/predict` usa bien.
5. **Dos numeraciones** (1.1–5.5 en los títulos, 1–11 en la barra) y referencias cruzadas que apuntan mal.

Lo que se conserva:
- la sección 4 entera (la aplicación, el comando, la salida de uvicorn, los mensajes del primer arranque y sus dos
  ejercicios);
- la aplicación WSGI más simple, con su salida;
- el reparto Starlette y Pydantic frente a Werkzeug y Jinja2 (en presente, y con Click);
- la comparación de 0,5 s frente a 0,3 s con `asyncio.gather`, ahora con la medición pegada.

## Decisiones que necesita el docente

| | Pregunta | Recomendación |
|---|---|---|
| **C5-A** (D10) | ¿Con qué caso? | **El primer servicio de `trm-api`** (etiqueta `cap-05`, `src/app.py`): `GET /health`, `GET /trm/ultima`, `GET /trm?desde&hasta` y `GET /trm/rendimientos`. La última es la práctica del syllabus: expone la limpieza y la serie de las semanas 1 a 3. La fuente es una variable del módulo (`FuenteMuestra` en clase y en las pruebas); la inyección con `Depends` llega en la semana 8. Salen el crédito, las edades, los datasets y las encuestas. |
| **C5-B** | ¿Cómo se reparten el 5 y el 6? | **El 5 levanta el primer servicio**: servidor, WSGI y ASGI, la aplicación, rutas y parámetros, y `def` o `async def`. **El 6 lo organiza**: routers, `response_model`, códigos de estado, OpenAPI y Redoc, y el CRUD de exposiciones (DISENO `cap-06`). En el syllabus de la semana 6, la práctica pasa a «Organizar en routers el servicio de la semana 5 y recorrer la documentación generada», y async/await sale de su teoría. **Cambia el syllabus.** |
| **C5-C** | ¿Qué papel tiene Flask? | **Comparación, con la misma ruta.** `/trm` en Flask y en FastAPI, una al lado de la otra: Flask convierte a mano y, si no puede, devuelve `None` en silencio; FastAPI responde 422. El syllabus pide «Flask frente a los frameworks modernos» y se cumple sin instalar Flask en el entorno del proyecto: el ejemplo de Flask es material de consulta, con su salida pegada. |
| **C5-D** | ¿Qué se enseña de concurrencia? | **La regla completa, con tres casos**: E/S con una librería asíncrona → `async def`; librería bloqueante (`requests`, `open`, la muestra) → `def`, que FastAPI corre en un hilo; cómputo trivial que no espera → `async def`. El cómputo pesado va a un pool de procesos, con código y la cita de asyncio. Concurrencia frente a paralelismo, con su nombre. Sale la cifra «2x-3x»; entra un **cronograma medido** de 10 peticiones (gunicorn con 1 y con 4 workers, uvicorn con un proceso), fechado y con el orden de magnitud. |
| **C5-E** | ¿Qué se dice del servidor en producción? | **Lo que el curso despliega.** `uvicorn app.main:app --host 0.0.0.0 --port 8000`, la misma línea del `CMD` del capítulo 11. `--workers` es opcional y excluyente con `--reload`. `gunicorn -k uvicorn.workers.UvicornWorker` se menciona como lo que vas a leer: el módulo está obsoleto (paquete `uvicorn-worker`), no roto. La figura de Nginx se rehace con el proxy de Render (semana 12). |
| **C5-F** | ¿Cómo se declaran los parámetros? | **Con `Annotated`**, como enseña el capítulo 4; FastAPI llama «old» a `Query(default=…)`. `desde ≤ hasta` con un modelo de Pydantic como parámetros de consulta, que reutiliza el `model_validator` del capítulo 4. |
| **C5-G** | ¿Qué ejercicios? | La taxonomía **E1–E8** con opciones de largo parejo, más **un reto con entregable**: `trm-api` `cap-05` con sus cuatro rutas y pruebas con `TestClient`, sin red. El trabajo autónomo del syllabus (el contrato de la API del proyecto) lleva un ejemplo: el contrato de `trm-api`, con rutas, parámetros, respuestas y códigos. |
| **C5-H** | ¿Y las preguntas de sustentación? | **Decisión del docente.** Son ocho preguntas abiertas sin criterio. Si son instrumento de evaluación, salen del material publicado (la política no versiona instrumentos con respuestas). Si no, pasan a «Preguntas para pensar», sin respuestas. Recomendación: retirarlas del HTML y guardarlas en el vault. |
| **C5-I** | ¿Fuentes? | **Tanda 06** a Zotero (lista abajo). Real Python sale: responde 403 a la lectura y su autoría parece haber cambiado. La sustituye la documentación de asyncio. |

### Fuentes para la tanda 06 (C5-I)
Ya están en Zotero: PEP 3333, la portada de FastAPI, «Request body» y «Handling errors» de FastAPI, uvicorn (software) y
RFC 9110.

Faltan:
- **PEP 333** (2003), por la historia de WSGI.
- **ASGI:** la especificación (introducción y «What's wrong with WSGI?»).
- **FastAPI:**
  - «Concurrency and async / await»;
  - «Query Parameters and String Validations»;
  - «Query Parameter Models»;
  - «First Steps» (`/docs` y `/redoc`).
- **uvicorn:** «Settings» (`--reload`, `--workers`) y «Deployment» (*Built-in* y el aviso de Gunicorn).
- **Flask:** «Welcome» (dependencias), «Development Server», «Using async and await» y el changelog (0.1, 2.0).
- **Starlette:** la portada.
- **Python 3.14, asyncio:** «Coroutines and Tasks» (`gather`) y «Event Loop» (`run_in_executor`, pools).

## Fases

### Fase 0 · Preparación
- **El capítulo 5 pasa a secciones propias.** La sección 4 se conserva tal cual (ya es propia). Antes de `montar.py` corre
  el conversor de su familia; se monta con la plantilla `f09f7b1`.
- **`trm-api`, etiqueta `cap-05`:**
  - `src/app.py` con las cuatro rutas;
  - `fastapi` y `uvicorn` con versión en `requirements.txt`;
  - `tests/test_app.py` con `TestClient` y la muestra, sin red (incluidos los 422);
  - se actualiza `DISENO.md`.
- Tanda 06 a Zotero.

### Fase 1 · Fuentes
Leer cada fuente y copiar el pasaje en su nota. Las afirmaciones `citada` pasan a `leida` o se reescriben.

### Fase 2 · Exactitud
- Las 12 contradichas y las 22 dudosas, con los seis matices del verificador.
- Todo el código, ejecutado y con la salida pegada en un `Accordion`; versiones fechadas.
- Una sola numeración, la de la barra; referencias cruzadas corregidas; tildes en la prosa y en los comentarios.

### Fase 3 · Del servidor a la aplicación
- **Gancho:** el modelo del capítulo 4 sabe validar, pero nadie le manda datos.
- **El servidor web, WSGI y ASGI**, con la historia correcta (PEP 333 de 2003, PEP 3333 de 2010) y sin «una petición
  tras otra».
- **La sección 4** (la aplicación y cómo se levanta), con `trm-api` en lugar de `estadisticas`.
- **Producción** como en el capítulo 11 (C5-E).

### Fase 4 · Rutas, parámetros y el contraste con Flask
- **Las cuatro rutas de `trm-api`**, con `Annotated` y el modelo de parámetros (C5-F).
- **Figura «el camino de una petición»:** uvicorn → `app` → validación de los parámetros → `FuenteTRM` → `SerieTRM` →
  `ObservacionTRM` → JSON.
- **`/trm` en Flask**, con el `None` silencioso (C5-C).

### Fase 5 · Síncrono y asíncrono
- La regla de tres casos y el pool de procesos (C5-D).
- **Figura: cronograma medido** de 10 peticiones, que sustituye a los diagramas de texto.
- **`async def` con una llamada bloqueante frente a `def`** (3,05 s frente a 0,31 s), junto al caso del cómputo trivial.
- `asyncio.gather`: 0,5 s frente a 0,3 s, medido.

### Fase 6 · Portada, síntesis y evaluación
- **Portada:** puente desde el 4; la tabla de la sesión con la numeración nueva y la práctica escrita.
- **Ejercicios E1–E8:**
  - E2 Predice: qué responde `/trm` ante `desde=14/11/2026`, en Flask y en FastAPI;
  - E3 Diagnóstico: un `async def` que llama a `requests` y deja la API lenta para todos;
  - E1 Traza: qué pasa entre el Enter de `uvicorn` y la primera respuesta;
  - E5 Ordena: del `main.py` vacío a la respuesta de `/health`;
  - E6 Emparejar: cada ruta con su caso de `def` o `async def`;
  - E7 Interpretación: leer el cronograma medido;
  - E8 Criterio: ¿lista vacía o 422 cuando el rango tiene una sola observación?
- **Reto con entregable** (C5-G) y el contrato de la API como trabajo autónomo, con el de `trm-api` de ejemplo.
- **Síntesis y puente al capítulo 6:** el servicio responde; falta organizarlo en routers y documentarlo bien.
- **Bibliografía:** desde Zotero.
- **Syllabus:** semana 6, según C5-B.

### Fase 7 · Cierre
- `verificar_fuentes.py --con-pandoc` y las 24 pruebas de fuentes.
- Los bloques compilan (`extraer_codigo.py` y `ast.parse`) y se ejecutan contra `cap-05`.
- Recorrido en el navegador: consola limpia y 375 px.
- Lectura independiente de cada pareja cita–pasaje, en todas sus apariciones.
- `estampar_referencias.py` después de montar.

## Fuera de este capítulo
- **Capítulo 6:** routers, `response_model`, códigos de estado y el CRUD de exposiciones; el ajuste del syllabus de
  C5-B se aplica allí cuando se reescriba.
- **Capítulo 8:** la fuente pasa de variable del módulo a `Depends(get_fuente)`.
- **Capítulo 10:** con fastapi 0.165.2 y starlette 1.10.0, importar `TestClient` avisa que httpx está obsoleto para
  Starlette (pide `httpx2`). El reto de este capítulo usa `TestClient`: se fija la versión que no avisa o se documenta el
  aviso, y se revisa en la línea base del 10.
- **Capítulo 11:** su `CMD` ya es el que el 5 adopta; no cambia.

## Modelos y agentes
| Trabajo | Quién |
|---|---|
| Redacción, `trm-api`, integración y cada punto de control | Sesión maestra (Opus 5.5) |
| Verificar cada pareja afirmación–pasaje en contexto limpio | Opus 5.5, esfuerzo alto (D07) |
| Metadatos de la tanda 06 | Sonnet 5.5 |

## Verificación
- Ninguna salida mostrada sin ejecución; versiones fijadas y fechadas; las cifras de carga, con su orden de magnitud.
- Cada `<Cita>` con su fila en el registro y su pasaje leído; la lectura independiente no deja ningún «no-respalda».
- Las 53 afirmaciones en un estado final.
- Las pruebas de `trm-api` en `cap-05`, en verde y sin red.
- El servicio se levanta con el comando del texto y responde en las cuatro rutas.
- Los ejercicios, contestados con la estrategia de la opción más larga, no deben aprobarse.
