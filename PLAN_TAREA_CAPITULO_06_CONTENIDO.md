# Plan de mejora del contenido del capítulo 6 — borrador para aprobar

> Escrito el 2026-12-08 por la sesión maestra, sobre la línea base del vault (etiqueta `linea-base-c06`), con
> D10 decidida (caso conductor `trm-api`) y con el capítulo 5 ya reescrito.
> Archivo: `6_Python_para_APIS_IA_Fast_API.html` en la rama `claude/course-content-improvement-9d5a81`.
> **Nada de esto está hecho: es la propuesta que el docente aprueba, cambia o recorta.**

## Contexto

El capítulo 5 reescrito termina así: «Tu servicio responde, pero todo vive en un archivo, y el contrato que escribiste
en el README todavía no está en el código: los 502 y los 404 no aparecen en `/docs`. En la semana 6, `trm-api` organiza
sus rutas en routers, declara qué devuelve cada una y con qué códigos, y recorre la documentación que FastAPI genera».
El syllabus de la semana 6 dice lo mismo desde el 2026-12-08: «Routers y organización modular. El type hinting como
contrato ejecutable. OpenAPI, Swagger UI y Redoc».

El capítulo 6 actual no hace nada de eso:
- No menciona `APIRouter` ni `include_router`, aunque el 9 y el 12 ya los usan.
- No enseña `responses=`, así que los errores no quedan documentados.
- Deja Redoc para la semana 7, aunque `/redoc` ya responde sin configurar nada.
- En cuatro de sus nueve secciones repite lo que el 5 reescrito ya cubre con mediciones: WSGI y ASGI, Flask frente a
  FastAPI, y `def` o `async def`.
- Su caso es un ensayo de Bernoulli, un «registro de experimentos» y una actividad de dominio libre. No hay ninguna ruta
  de `trm-api`.

| Medida (línea base, 2026-12-08) | Cifra |
|---|---|
| Afirmaciones inventariadas | 78: 35 citadas, 21 ejecutadas, 21 criterio, 1 ilustrativa |
| Contradichas | **22** |
| Dudosas | 26 |
| Sostenidas | 30 |
| Bloques de código | 22 (15 de Python, 5 de terminal). Los de Python se ejecutaron, salvo dos que no pueden correr: `api.clima.example` y el diagrama con funciones sin definir. Ninguno muestra su salida |
| Citas en el texto | 0. Cinco referencias: tres de blogs (Deepnote, GeeksforGeeks, DEV.to) y una cita entrecomillada atribuida a la documentación de FastAPI que no está en ella |
| Figuras | 4 (flujo en producción, línea de tiempo WSGI/ASGI, anatomía de una ruta, dos stacks): tres repiten el 5 y dos son ASCII |
| Ejercicios | 8 preguntas de opción múltiple con opciones de largo parejo (se conserva el criterio), tres de ellas sobre concurrencia; una actividad aplicada con rúbrica, de dominio libre |

**Los veredictos se sometieron a refutación.** Un lector independiente (Opus 5.5, contexto limpio) repitió las
ejecuciones con su propio guion y leyó RFC 9110, la documentación de FastAPI, Flask, Starlette, uvicorn y Gunicorn, PyPI
y la API de GitHub. Revisó 27 veredictos:
- **refutó 4:**
  - el 409 del PUT sí lo respalda RFC 9110 §9.3.4;
  - el capítulo 7 sí trata Redoc;
  - «miles de peticiones por segundo» no es falso, le faltan las condiciones (midió 8547 por segundo en un endpoint
    mínimo);
- **bajó 2;**
- **encontró 4 que faltaban:**
  - «`--reload` mata la tarea en segundo plano» es falso: uvicorn la espera;
  - Gunicorn trae su propio worker ASGI desde la 24.0;
  - el repositorio de TechEmpower está archivado;
  - «FastAPI no existía en 2019» es falso.

### Lo que se comprobó hoy para el plan
Prototipo sobre una copia de `trm-api` `cap-05`, sin tocar el repositorio. Ejecutado con Python 3.14.4,
fastapi 0.165.2 y la muestra de noviembre de 2026 (guion y salida en `Vault/Capítulos/Línea base c06/`):
- **Tres routers.**
  - `salud` (`/health`);
  - `trm` (`prefix="/trm"`, con `/trm` y `/trm/ultima`);
  - `exposiciones` (`prefix="/exposiciones"`).
  - Se unen en `app.py` con `include_router`. `/openapi.json` los agrupa por `tags`, y las respuestas no cambian.
- **Los errores quedan documentados.** Con `responses={404: {"model": Error, …}}` en la ruta y
  `responses={502: …}` en el router, el esquema lista 404 y 502 junto a 200 y 422. Sin eso, solo lista 200 y 422.
  Las respuestas de `/redoc` (200) y la versión de `/openapi.json` (3.1.0) salen sin configurar nada.
- **Al pasar a routers, la fuente tiene que vivir en un módulo propio.** Las pruebas del 5 cambian `app.fuente` por la
  muestra. Cuando las rutas viven en `routers/trm.py`, ese cambio ya no les llega. Un módulo `servicio.py` con la
  `fuente`, `hoy()` y `serie_o_502` resuelve el problema: los routers lo leen como `servicio.fuente`, y las pruebas lo
  cambian ahí. Es el puente natural a `Depends` (semana 8).
- **El CRUD de exposiciones.**
  - `ExposicionNueva` (sin `id`) para la entrada y `Exposicion` (con `id`) para la salida.
  - `POST` responde 201 con `Location: /exposiciones/1`, y `monto_usd=0` da 422.
  - `GET` de un `id` que no existe da 404; `PUT` reemplaza; `DELETE` responde 204 y, la segunda vez, 404.
  - Con el `id` asignado por el servidor desaparece el problema del `id` del cuerpo distinto del de la ruta.
- **El VaR histórico se puede calcular, pero la muestra es corta.** `GET /exposiciones/1/var?desde&hasta&nivel=0.95`
  da 5 229 287,13 COP para 120 000 USD, y `nivel=1.2` da 422. Pero la muestra de noviembre tiene 17 observaciones, es
  decir 16 rendimientos: el cuantil del 5 % sale casi del peor día.
- **Un defecto de `trm-api` que no es de este capítulo.** La regla `datos/` de `.gitignore` (de `cap-01`) excluye
  `tests/datos/trm_2026_11.json` y su `LEEME.md`. Un clon limpio no tiene la muestra, y sus pruebas fallan desde
  `cap-02`. El `LEEME.md` ya tiene la atribución CC BY-SA, lista para versionarse.

### Lo más grave de la línea base
1. **No enseña lo que el syllabus y el 5 le piden:** routers, documentación de errores, Redoc y el esquema.
2. **Repite el 5:** WSGI y ASGI, el flujo en producción, Flask frente a FastAPI, async y concurrencia. La tabla de la
   sesión aún dice «Reescribir en FastAPI el servicio de la semana 5».
3. **Cifras mal fechadas o falsas:**
   - «FastAPI 25 % en 2023» (fue 29 %);
   - «no existía en 2019»;
   - estrellas de GitHub de hace meses;
   - «casi todos los proyectos nuevos»;
   - la cita inventada;
   - «semanas 7 a 10».
4. **Caso ajeno a `trm-api`,** y una actividad de dominio libre con CRUD en memoria que no conversa con el caso
   conductor. Integra «las 3 semanas del módulo», pone los decoradores en la semana 5 y usa `venv` en vez de `.venv`.
5. **Estilo:** todo de usted, títulos en Title Case, «10,000 requests».

Lo que se conserva:
- **Los códigos del CRUD** y su razón: 201 hay que declararlo, 204 sin cuerpo, 404 con `HTTPException` y 409 con
  RFC 9110 (§9.3.4 y §15.5.10).
- **Los parámetros de ruta y de consulta con su 422.**
- **El criterio de opciones de largo parejo** del cuestionario.
- **La estructura de la rúbrica**: criterios con logrado, en proceso y no logrado, y la condición de entrada de trabajo
  propio.
- **La idea de la anatomía de una ruta**, redibujada sobre `@router.get`.

## Decisiones que necesita el docente

| | Pregunta | Recomendación |
|---|---|---|
| **C6-A** (D10) | ¿Con qué caso? | **`trm-api` `cap-06`**, como dice `DISENO.md`. **Tres routers:** `salud`, `trm` y `exposiciones`. **Un módulo `servicio.py`** con la fuente compartida, para que las pruebas la sigan cambiando. **El CRUD de `Exposicion`**: una posición en dólares, con `nombre` y `monto_usd`. **El VaR histórico de una exposición** (C6-F). Salen el Bernoulli, el registro de experimentos, `/predict` con `age` e `income`, y `/stats`. |
| **C6-B** | ¿Qué pasa con lo que repite el 5? | **Sale.** WSGI y ASGI, el flujo con Nginx, Flask frente a FastAPI (con la encuesta y las estrellas), la regla de `async def` y los cuatro casos de `api.clima.example` quedan en un recuadro de dos líneas con enlace al 5. También salen `BackgroundTasks` y las colas, que el syllabus no pide: se anotan en el vault como candidatos para el capítulo 13. |
| **C6-C** | ¿Qué estructura de carpetas? | **`src/app.py`, `src/servicio.py` y `src/routers/{salud,trm,exposiciones}.py`**, levantado con `uvicorn app:app --app-dir src` como en el 5. Es la estructura que heredan el 8 (`Depends`) y el 9 (base de datos). El 9 (`app/routers/`) y el 12 (`app/api/`) se alinean cuando se reescriban; aquí solo se deja el hilo. |
| **C6-D** | ¿Cómo se documenta? | **El contrato en la firma.** El tipo de retorno hace de `response_model` (el 5 ya lo usa). Se declaran `status_code` y `responses=` con un modelo `Error`, en la ruta y en el router. La descripción sale de la docstring. Se añaden `tags` y los metadatos de la app. Se recorren las tres vistas del mismo esquema: `/openapi.json`, Swagger UI y **Redoc**. Se dice que la documentación de FastAPI usa hoy `fastapi dev`, pero el curso sigue con `uvicorn`, como el 5 y el 11. |
| **C6-E** | ¿Cómo es el CRUD? | **Entrada y salida separadas** (`ExposicionNueva` sin `id`, `Exposicion` con `id`) e `id` asignado por el servidor. Los códigos: **201 con `Location`**; 404; **409 si ya hay una exposición con ese nombre**, el choque con el estado del recurso según RFC 9110 §15.5.10; **204**. Se enlaza con «seguro e idempotente» del capítulo 2. El almacenamiento es un diccionario en memoria y se dice que se pierde al reiniciar: es el gancho del capítulo 9. |
| **C6-F** | ¿El VaR va en el capítulo, y con qué datos? | **Sí, como el reto con entregable.** El VaR histórico es el cuantil empírico de los rendimientos, por el monto y por la última TRM. `nivel` se declara con `Query(gt=0.5, lt=1)`. **Con una muestra más larga:** se congela una segunda respuesta de datos.gov.co, de enero a noviembre de 2026 (unas 230 observaciones), con su `LEEME.md`. Se conserva la de noviembre, y se compara qué pasa con 16 rendimientos (E8). La definición necesita una fuente de riesgo con identificador verificado, que todavía no está en Zotero: **el docente elige el texto** (C6-I). |
| **C6-G** | ¿Y la actividad aplicada de dominio libre? | **Se convierte en el trabajo autónomo del proyecto integrador.** Organizar la API del proyecto en routers y documentar en `/docs` los códigos de error de cada ruta, con la misma rúbrica adaptada. Las capturas de pantalla se sustituyen por pruebas con `TestClient`. El syllabus cambia el autónomo de la semana 6, que hoy dice «Migrar el proyecto a FastAPI con validación estricta», cuando el proyecto ya es FastAPI desde la 5. **Cambia el syllabus.** Los campos `[FECHA]` y `[X %]` salen del HTML y los fija el docente en la plataforma. |
| **C6-H** | ¿Qué ejercicios? | La taxonomía **E1–E8**, con opciones de largo parejo y sobre lo nuevo: routers, contrato, esquema y CRUD. Se suma **un reto con entregable**: `trm-api` `cap-06` con el VaR y pruebas con `TestClient`, sin red. |
| **C6-I** | ¿Fuentes? | **Tanda 07** a Zotero (lista abajo). Salen Deepnote, GeeksforGeeks y DEV.to. La cita inventada se quita. **El docente propone el texto de riesgo** para el VaR histórico (lo agrego por su ISBN o DOI, nunca de memoria). |

### Fuentes para la tanda 07 (C6-I)
Ya están en Zotero:
- la portada de FastAPI, «First Steps» y «Handling errors»;
- Starlette;
- OpenAPI 3.1.0 y 3.2.1;
- RFC 9110 (se citan además §9.3.4, §10.2.2 `Location`, §15.3.2, §15.3.5 y §15.5.10);
- Fielding (2000).

Faltan:
- **FastAPI:**
  - «Bigger Applications – Multiple Files» (`APIRouter`, `include_router`);
  - «Response Model – Return Type»;
  - «Response Status Code»;
  - «Additional Responses in OpenAPI» (`responses=`);
  - «Path Operation Configuration» (`tags`, `summary` y la docstring);
  - «Metadata and Docs URLs» (`/openapi.json`, `/docs`, `/redoc`);
  - «Path Parameters».
- **Redoc:** el proyecto (qué es y que lee OpenAPI).
- **Riesgo:** un texto con la definición de VaR y el método histórico, a elección del docente.

## Fases

### Fase 0 · Preparación
- **El capítulo 6 pasa a secciones propias,** como los capítulos 1 a 5, y se monta con la plantilla `f09f7b1`.
  - Se conserva el arreglo del desborde a 375 px que hoy solo existe en el montado: las reglas `min-width: 0` y los
    `min-w-0`. Se comprueba en el navegador.
  - El cuestionario de la plantilla sustituye al `InteractiveQuiz`, y los componentes propios (`ComparisonDiagram`,
    `Tooltip`) salen.
- **`trm-api`, etiqueta `cap-06`:**
  - `src/servicio.py` y `src/routers/`;
  - `Exposicion` y `ExposicionNueva` en `modelos.py`;
  - el VaR;
  - `tests/test_app.py` repartido por router y sin red;
  - la segunda muestra congelada;
  - `.gitignore` con la excepción `!tests/datos/`, para que la muestra y su `LEEME.md` se versionen;
  - `DISENO.md` actualizado.
- Tanda 07 a Zotero.

### Fase 1 · Fuentes
Leer cada fuente y copiar el pasaje en su nota. Las afirmaciones `citada` pasan a `leida` o se reescriben.

### Fase 2 · Exactitud
- Las 22 contradichas y las 26 dudosas se resuelven, la mayoría porque su sección sale (C6-B). Las demás se corrigen
  con los matices del verificador.
- Todo el código se ejecuta y su salida va pegada en un `Accordion`, con versiones fechadas.
- Tuteo, títulos con mayúscula solo inicial y números en español.

### Fase 3 · De un archivo a un paquete
- **Gancho:** el `app.py` del 5 tiene cuatro rutas, y la semana que viene tendrá diez.
- **`APIRouter`, `prefix`, `tags` e `include_router`,** con `trm-api`.
- **Por qué la fuente pasa a `servicio.py`:** la prueba del 5 deja de funcionar si no se mueve. El error se provoca en
  clase.
- **Figura 1 · De un archivo a un paquete:** el árbol de `src/` y qué importa a qué.
- **La anatomía de una ruta,** redibujada sobre `@router.get` con el `prefix`.

### Fase 4 · El contrato en la firma y la documentación generada
- **El tipo de retorno como `response_model`, `status_code` y `responses=`,** con el modelo `Error`.
- **Figura 2 · De la firma al esquema:** una ruta de `trm-api`, su entrada en `/openapi.json` y cómo la muestran
  Swagger UI y Redoc.
- **Figura 3 · Lo que `/docs` documenta solo y lo que tienes que declarar:** 200 y 422 frente a 404 y 502.

### Fase 5 · Exposiciones: el CRUD
- Entrada y salida separadas; 201 con `Location`, 404, 409 y 204 (C6-E).
- Seguro e idempotente, con el capítulo 2.
- Lo que se pierde al reiniciar: la pregunta que abre el capítulo 9.

### Fase 6 · El VaR histórico (el reto)
- La definición con su fuente; el cuantil empírico; `nivel` con sus límites.
- La pregunta del estadístico: qué significa un VaR al 95 % calculado con 16 rendimientos, frente a uno con unos 230.

### Fase 7 · Portada, síntesis y evaluación
- **Portada:** puente desde el 5, y la tabla de la sesión según el syllabus nuevo.
- **Ejercicios E1–E8:**
  - E1 Traza: qué módulo atiende `GET /trm/ultima` y qué importa;
  - E2 Predice: qué lista `/openapi.json` para una ruta que lanza un 404 sin `responses=`;
  - E3 Diagnóstico: después de mover las rutas a `routers/`, la prueba sigue usando la red;
  - E4 Completa: el `APIRouter` de exposiciones;
  - E5 Ordena: del `POST` al 201 con `Location`;
  - E6 Emparejar: cada situación con su código (201, 204, 404, 409, 422, 502);
  - E7 Interpretación: leer una entrada de `/openapi.json`;
  - E8 Criterio: el VaR con 16 rendimientos frente a 230.
- **Reto con entregable** (C6-F) y el trabajo autónomo del proyecto (C6-G).
- **Síntesis y puente al capítulo 7:**
  - el `nivel` del VaR y el monto ya rechazan lo absurdo;
  - falta validar rangos con sentido estadístico;
  - falta anidar la respuesta (`RespuestaVaR`);
  - falta leer el 422 a fondo.
- **Bibliografía** desde Zotero.
- **Syllabus:** el autónomo de la semana 6, según C6-G.

### Fase 8 · Cierre
- `verificar_fuentes.py --con-pandoc` y las 24 pruebas de fuentes.
- Los bloques compilan (con `ast.parse` sobre los `CODIGO_*` del HTML, porque `extraer_codigo.py` corta algunos) y se
  ejecutan contra `cap-06`.
- Las pruebas de `trm-api` pasan en un clon limpio, con la muestra versionada.
- Recorrido en el navegador: consola limpia y 375 px.
- Dos lecturas independientes de cada pareja cita–pasaje, como en los capítulos 4 y 5.
- `estampar_referencias.py` después de montar.

## Fuera de este capítulo
- **`trm-api`, etiquetas `cap-02` a `cap-05`:** no tienen la muestra versionada. Si el repositorio se publica, decidir
  entre mover esas etiquetas o decir en el README que la muestra llega en `cap-06`.
- **Capítulo 7:**
  - recibe `RespuestaVaR` (modelo anidado) y los validadores de rango;
  - da Redoc por sabido.
- **Capítulo 8:** `servicio.fuente` pasa a `Depends(get_fuente)`.
- **Capítulos 9 y 12:** alinear `app/routers/` y `app/api/` con `src/routers/`.
- **Capítulo 13:** candidato para `BackgroundTasks` (reentrenar después de responder) y para el worker ASGI de
  Gunicorn.

## Modelos y agentes
| Trabajo | Quién |
|---|---|
| Redacción, `trm-api`, integración y cada punto de control | Sesión maestra (Opus 5.5) |
| Verificar cada pareja afirmación–pasaje en contexto limpio | Opus 5.5, esfuerzo alto (D07) |
| Metadatos de la tanda 07 | Sonnet 5.5 |

## Verificación
- **Salidas:** ninguna se muestra sin haberla ejecutado, y las versiones van fijadas y fechadas.
- **Citas:** cada `<Cita>` tiene su fila en el registro y su pasaje leído, y la lectura independiente no deja ningún
  «no-respalda».
- **Afirmaciones:** las 78 quedan en un estado final.
- **Pruebas:** las de `trm-api` en `cap-06` pasan en verde, sin red y en un clon limpio.
- **Esquema:** `/openapi.json` lista 404 y 502 donde corresponde.
- **Ejercicios:** contestados con la estrategia de la opción más larga, no deben aprobarse.
