# Plan de mejora del contenido del capítulo 7 — borrador para aprobar

> Escrito el 2026-12-08 por la sesión maestra. Se apoya en:
> - la línea base del vault (etiqueta `linea-base-c07`);
> - D10 decidida: el caso conductor es `trm-api`;
> - los capítulos 4, 5 y 6 ya reescritos.
>
> Archivo: `7_Python_para_APIS_IA_Data_Validation.html`, en la rama `claude/course-content-improvement-9d5a81`.
> **Nada de esto está hecho todavía. Es una propuesta: el docente la aprueba, la cambia o la recorta.**

## Contexto

### Qué le promete el capítulo 6
El capítulo 6 reescrito termina con un «Puente al capítulo 7». Ahí promete:
- **Validar con criterio estadístico:**
  - que el rango tenga observaciones suficientes para el nivel pedido;
  - que no haya huecos de más de unos días en la serie.
- **Anidar la respuesta del VaR:** rango, método y datos (`RespuestaVaR`).
- **Leer el 422 a fondo.**

Además, en su sección del VaR anuncia que la observación del viernes, que rige hasta el lunes, «vuelve en el capítulo 7».

El capítulo 4 también deja una promesa. Un «3.235» escrito sin coma entra como 3,235 pesos, y lo detecta «una regla de rango, que es el tema del capítulo 7».

### Qué pide el syllabus
- **Contenido de la semana 7:** validadores de campo; tipos complejos y anotaciones para datos estadísticos; modelos anidados; manejo integral del error 422.
- **Práctica:** «Construir un validador que rechace observaciones fuera de rango estadístico y justifique el rechazo».
- **Autónomo:** «Añadir validaciones de rango lógico y descripciones de campo a los esquemas del proyecto».

### Lo que hace el capítulo actual
- Es el más largo del curso: 638 kB, más del doble que el siguiente.
- No tiene ninguna ruta de `trm-api`.
- Repite buena parte del capítulo 4 reescrito.

| Medida (línea base, 2026-12-08) | Cifra |
|---|---|
| Afirmaciones inventariadas | 287: 150 ejecutadas, 53 de criterio, 44 citadas, 37 derivadas, 3 ilustrativas |
| Contradichas | **15** |
| Dudosas | 92 |
| Sostenidas | 180 |
| Casos | Encuestas, mtcars simulado, iris, un dinamómetro, hospitales, presión arterial. **Ninguno es la TRM** |
| Figuras | 5 diagramas sin datos: dos de ellos repiten el 4 y el que se desplaza en el móvil mide 720 px |
| Ejercicios | Sin la taxonomía E1–E8 y sin entregable. Tres preguntas donde la correcta es la opción más larga y cuatro donde empata con ella |
| Evaluación publicada | 15 preguntas de sustentación **con su guía de respuestas**, y una actividad con cuatro marcadores sin llenar |
| Fuentes | 24 referencias, 23 de ellas en Zotero (falta Likert, 1932). Tres no se citan en el texto. CONSORT 2010 está reemplazada por CONSORT 2025 |

**Cómo se hizo la línea base:**
- Cuatro lectores independientes, uno por cada grupo de secciones. Cada uno ejecutó todo el código y leyó la documentación oficial.
- Un refutador (Opus 5.5, en contexto limpio) revisó 82 veredictos:
  - **bajó 2 contradichas a dudosas:** la guía de FastAPI todavía dice «install httpx», y las referencias sin citar son 3, no 13;
  - **subió 8 dudosas a sostenidas;**
  - **matizó 3 contradichas:** son falsas solo frente al 4 reescrito, porque citan la versión heredada del 4, que es la que hoy está en `main`.

### Lo que se comprobó hoy para el plan
Prototipo sobre una copia de `trm-api` `cap-06`, sin tocar el repositorio. Versiones: Python 3.14.4, pydantic 2.14.4 y fastapi 0.165.2. El guion está en `Vault/Capítulos/Línea base c07/plan/`.

**1. `RespuestaVaR` anidada.** Con enero a noviembre de 2026, el VaR al 95 % da 5 787 846,92 COP, igual que en el 6. La respuesta lleva cuatro partes:
- `exposicion`, la `Exposicion` del 6;
- `muestra`: desde, hasta, número de observaciones y huecos;
- `metodo`: `Literal["historico"]`, el nivel y el número de rendimientos;
- `trm_cierre`, la `ObservacionTRM` del 4, que sale con `desde` y `hasta`.

**2. Observaciones suficientes para el nivel.** El cuantil 1 − nivel necesita al menos un rendimiento en la cola, es decir n(1 − nivel) ≥ 1. Al 95 % eso pide 20 rendimientos; al 99 %, 100.
- Con noviembre (16 rendimientos), el VaR al 95 % responde **422 `pocas_observaciones`**.
- Al 90 % sí responde: 1 386 704,03 COP.

Es la respuesta del servicio a la pregunta E8 del 6, que se queda sin cambios en ese capítulo: allí se calculó y se preguntó si 16 rendimientos alcanzan; aquí el servicio se niega.

**3. Huecos.** En las dos muestras y en la historia completa, cada vigencia empieza el día siguiente a la anterior: no hay ningún hueco. Si se quita una fila de noviembre, el VaR responde **422 `hueco_en_la_serie`** («faltan observaciones entre 2026-11-09 y 2026-11-11»).

**4. El horizonte.** De los 213 rendimientos de enero a noviembre, 163 cubren un día. Los otros 50 cruzan un fin de semana o un festivo: 2 cubren 2 días, 28 cubren 3, 19 cubren 4 y 1 cubre 5. Es lo que el 6 anunció.

**5. Rango estadístico contra 35 años.** La historia completa de datos.gov.co, consultada el 2026-12-08, tiene 8401 observaciones desde 1991. El mayor salto diario es un log-rendimiento de 5,93 %, el 2020-03-10.
- Un «3.235» sin coma entra como 3,235 pesos: su log-rendimiento frente al anterior es −6,99.
- Ninguna regla de rango lógico lo para (es positivo), pero una regla de rango estadístico sí.

**6. Rechazar al recoger sesga el VaR.** Si se tiran los rendimientos «raros» de la muestra de enero a noviembre, el VaR al 95 % cae:

| Rendimientos que se conservan | Cuántos quedan | VaR al 95 % (COP) |
|---|---|---|
| Todos | 213 | 5 787 846,92 |
| Los de \|r\| ≤ 2 % | 207 | 5 459 391,35 |
| Los de \|r\| ≤ 1,5 % | 197 | 4 457 136,09 |
| Los de \|r\| ≤ 1 % | 168 | 3 469 667,17 |

Es el sesgo por selección del valor, sobre el caso del curso y sin iris.

**7. El 422 propio y `/docs`.** Un manejador de `RequestValidationError` que devuelve `{"rechazos": [{campo, valor, regla, motivo}]}`, declarado con `responses={422: {"model": Rechazos}}`, queda publicado en `/openapi.json`. Sin esa declaración, `/docs` sigue anunciando `HTTPValidationError`.
- Una regla que depende de los datos no se puede comprobar en la entrada. Se valida dentro de la ruta y el `ValidationError` se relanza como `RequestValidationError`; así responde 422 con el mismo formato, y no 500.

**8. Una trampa de `PydanticCustomError`.** El mensaje solo sustituye `{nombre}`: `{cola:.0%}` sale literal. Las cifras van ya formateadas en el contexto (`ctx`).

**9. Un defecto del capítulo 4 reescrito, que ya está en la PR #14.** En su última pregunta, la opción marcada falsa, «Porque gt=0 ya no deja pasar ningún NaN», es verdadera: `gt=0` rechaza `"nan"` con `greater_than`. Lo que `gt=0` sí deja pasar es `+inf`. Ver la Fase 0.

### Lo más grave de la línea base
1. **No sigue al 6 ni al 4.** No usa `trm-api` y, de las promesas, solo cumple leer el 422 a fondo, y sobre encuestas.
2. **Repite el 4:**
   - el modo laxo y el estricto;
   - before y after con su traza;
   - `model_validator` (dice que el 4 lo «dejó pendiente»);
   - `allow_inf_nan`;
   - el prefijo «Value error, »;
   - la anatomía del 422 y `json_invalid`.
3. **Seis afirmaciones son falsas al ejecutarlas:**
   - `mean()` no «salta» el NaN;
   - un límite por variable no detecta todos los errores de unidad;
   - ninguna versicolor mide 2,4 cm;
   - el intercepto verdadero no es 0;
   - `isdigit()` acepta '²²²²²';
   - la regla sobre la lista no va en `@model_validator`, como dice el texto, sino en `@field_validator`, como hace el código.
4. **Se contradice:**
   - 4.3 rechaza por plausibilidad al recoger datos, lo que 4.5 desaconseja;
   - llama imposibles una edad de 120 (Calment vivió 122) y el estrato 9 (es un código de la ECV).
5. **Evaluación publicada:** las respuestas de la sustentación y cuatro marcadores sin llenar.
6. **Estilo:** unos 70 «sólo», «ése» y «éste» con tilde; `Optional` y `List` mezclados con `| None` y `list`; «Pydantic 2.13».

### Lo que se conserva
Es lo nuevo frente al 4, y aguantó la refutación:
- **el orden de varios validadores del mismo modo:** los before en orden inverso, los after en orden de definición;
- **`PydanticCustomError` con `type` propio y `ctx`,** sin el prefijo;
- **los tres caminos al 500:**
  - un `TypeError` dentro de un before;
  - un `NaN` en el cuerpo JSON;
  - un manejador que devuelve `exc.errors()` sin codificar;
- **los errores con la ruta completa** en un modelo anidado, y que el contenedor no se construye si falla un hijo;
- **rango lógico frente a rango estadístico:** al servir se rechaza y al recoger se marca;
- **la bitácora de rechazos con sus dos conteos:** registros rechazados frente a errores por regla;
- **el alias reutilizable con `Annotated`** y `description`, que llega a `/docs`.

## Decisiones que necesita el docente

### C7-A (D10) · ¿Con qué caso?
**Recomendación:** `trm-api` `cap-07`, como dice `DISENO.md`.
- **`RespuestaVaR`**, con tres modelos anidados:
  - `Muestra`: desde, hasta, observaciones, huecos y días por rendimiento;
  - `Metodo`: `Literal["historico"]`, nivel y rendimientos;
  - `ObservacionTRM` de cierre.
- **Las reglas del puente del 6:** observaciones suficientes para el nivel, y huecos.
- **La regla de rango estadístico** para la ingesta de la TRM.
- **El manejador del 422.**

Salen los casos ajenos:
- la encuesta y el municipio;
- mtcars simulado;
- iris;
- el dinamómetro;
- el hospital;
- la presión arterial.

### C7-B · ¿Qué pasa con lo que repite el 4?
**Recomendación:** sale. En su lugar va un recuadro de tres líneas con enlace a las secciones 3, 5 y 7 del 4:
- laxo y estricto;
- before y after;
- `model_validator` de dos campos;
- `allow_inf_nan`;
- el prefijo;
- la anatomía del 422;
- `json_invalid`.

El 7 empieza donde el 4 termina.

Salen también:
- **el `wrap` y el `plain`:** el capítulo dice que no los usa;
- **el recuadro de bootstrap y MCMC:** no ayuda a validar;
- **«Pydantic 2.13».**

### C7-C · ¿Qué «tipos complejos para datos estadísticos»? (lo pide el syllabus)
**Recomendación:** sobre `trm-api`:
- `Literal` para el método;
- un alias `Nivel = Annotated[float, Field(gt=0.5, lt=1, description=…)]`, que se reutiliza en la consulta y en `Metodo`;
- `description` en cada campo, para que llegue a `/docs` (es el autónomo);
- `date` y `float | None` con la sintaxis de 3.10;
- el patrón `^[0-9]{6}$` frente a `^\d{6}$`, como recuadro sobre el motor `rust-regex`, que es Unicode.

Las escalas de Stevens quedan como recuadro corto **solo si hay un texto que las respalde con PDF o en acceso abierto** (D04). Si no, salen con Likert.

### C7-D · ¿Cómo se trata el rango estadístico?
**Recomendación:** dos usos y dos políticas.

**Al recoger, se marca y no se rechaza.** Es la ingesta de la TRM:
- una observación cuyo log-rendimiento frente a la anterior pasa de un umbral se acepta;
- pero queda marcada (`sospechosas` en `/trm`) y va a la bitácora.

**Al servir el VaR, se rechaza.** Las reglas de C7-E responden 422.

**La referencia del umbral:**
- el máximo histórico, 5,93 % el 2020-03-10, sobre 8401 observaciones;
- un umbral redondo por encima, del **10 %**;
- con la cuenta de la tabla de arriba, que muestra lo que se pierde si al recoger se rechaza.

**Pregunta: ¿se congela la historia completa como tercera muestra?** Pesa unos 0,9 MB y es CC BY-SA. La recomendación es **sí**, para que la referencia sea reproducible sin red. Su `LEEME.md` lleva la fecha de consulta.

### C7-E · ¿Qué reglas dependen de los datos?
**Recomendación:** dos, las dos con `PydanticCustomError` y `ctx`.
- **`pocas_observaciones`:** se exige n(1 − nivel) ≥ 1. Es una cuenta derivada en el capítulo, no citada.
- **`hueco_en_la_serie`:** falta una fila entre dos vigencias.

Las dos se validan dentro de la ruta y se relanzan como `RequestValidationError`, para que respondan 422 y no 500.

**Consecuencia para `trm-api`:** en `cap-07`, el VaR de noviembre al 95 % pasa de 200 a 422. Se dice en el texto y la prueba del 6 cambia.

### C7-F · ¿El horizonte del fin de semana?
**Recomendación:**
- `Muestra` informa cuántos rendimientos cubren 1, 2, 3, 4 y 5 días (163, 2, 28, 19 y 1);
- el texto explica que el VaR «diario» mezcla horizontes;
- **no se corrige** el horizonte. Escalar con la raíz del tiempo es un supuesto que el curso no ha presentado. Queda como pregunta E8.

### C7-G · ¿Qué forma tiene el 422?
**Recomendación:** el manejador propio con `{"rechazos": [{campo, valor, regla, motivo}]}`, que es la idea del capítulo actual, llevada a `trm-api`.
- Se declara en `responses={422: …}` en el router, para que `/docs` lo publique.
- Los 422 de `HTTPException` del 6 se unifican con ese formato.
- **RFC 9457 (Problem Details)** queda como recuadro: el estándar para cuando la API la consumen terceros. Ya está en Zotero.

**Alternativa:** adoptar RFC 9457 del todo, con `application/problem+json`. Es más correcto, pero cambia el `Error {detail}` del 6.

### C7-H · ¿Y la evaluación publicada?
**Recomendación:**
- **Las 15 preguntas con su guía salen al vault** (precedente C5-H). El capítulo dice que el docente elige algunas en la sustentación.
- **La actividad de la sección 8 pasa a ser el autónomo del proyecto integrador,** como en C6-G. El syllabus ya dice «a los esquemas del proyecto», así que **no cambia**. La actividad queda así:
  - pide rangos lógicos con `Field`, una regla de rango estadístico con su referencia, `description` en cada campo y el 422 propio declarado en `/docs`;
  - las pruebas con `TestClient` reemplazan las capturas de pantalla.
- **Los cuatro marcadores salen,** y el docente fija la fecha y el peso en la plataforma.

**Pregunta: ¿se evalúa aparte o como insumo del criterio C4 del Taller del Corte II?** El Taller ya evalúa contratos HTTP y validación (M6 y M7). La recomendación es **insumo de C4**, para no evaluar lo mismo dos veces.

### C7-I · ¿Qué ejercicios?
**Recomendación:**
- la taxonomía **E1–E8**, con opciones de largo parejo, sobre lo nuevo;
- **un reto con entregable:** `trm-api` `cap-07`, con pruebas `TestClient` sin red de las tres reglas y del 422 publicado.

### C7-J · ¿Qué fuentes?
**Recomendación:** la **tanda 08** a Zotero (la lista va abajo).
- **Salen las del caso ajeno:**
  - Fisher (1936), Henderson y Velleman (1981) y Likert (1932);
  - Gelman (2006), Gelman y Hill (2007) y Maas y Hox (2005);
  - Efron (1979);
  - CONSORT y STROBE.
- **Se quedan:**
  - RFC 9110 y RFC 4918, por el nombre del 422;
  - RiskMetrics, para el VaR;
  - Rubin (1976), solo si el sesgo de rechazar al recoger se nombra como selección. Con D04, Rubin necesita un PDF o acceso abierto; si no lo hay, el argumento queda como cuenta ejecutada y no como cita.
- **Las URL de Pydantic** se actualizan a `pydantic.dev/docs/validation/latest/…`, con versión y fecha de consulta.

### Fuentes para la tanda 08 (C7-J)
**Ya están en Zotero, y bastan para casi todo el capítulo:**
- **Pydantic:**
  - «Validators», que incluye «Raising validation errors» y `PydanticCustomError` como sección;
  - «Fields», «Strict mode», «Types», «Models» y «Configuration», donde está `regex_engine`;
  - «Validation errors», «Error handling» y «JSON Schema».
- **FastAPI:**
  - «Handling errors», con «Override request validation exceptions» como sección;
  - «Body – Nested models» y «Testing»;
  - «Additional Responses in OpenAPI» y «Response Model».
- **RFC:** 9110, 4918 y 9457.
- **Riesgo y datos:**
  - RiskMetrics (`jpmorgan1996`);
  - `numpy.quantile`;
  - el conjunto 32sa-8pi3.
- **typing** (3.14).

**Faltan:**
- **Rust `regex`:** la documentación del crate, por las clases Unicode de `\d`, para el recuadro de C7-C. Solo hace falta si el recuadro se queda.
- **La historia completa de la TRM:** se cita con el mismo conjunto 32sa-8pi3 y la fecha de consulta. No hace falta otra entrada.

La tanda 08 es corta: el docente decide si el recuadro del `\d` se queda.

## Fases

### Fase 0 · Preparación
**El capítulo 7 pasa a secciones propias,** como los capítulos 1 a 6:
- se monta con la plantilla `f09f7b1`;
- la receta pasa de la familia `<article id>` a `"propia": true`;
- el cuestionario de la plantilla sustituye a los radios convertidos.

**`trm-api`, etiqueta `cap-07`:**
- `modelos.py` con `Nivel`, `Metodo`, `Muestra` y `RespuestaVaR`;
- la regla de ingesta (`sospechosas`);
- las dos reglas del VaR;
- el manejador del 422 en `app.py`, y `responses={422: …}`;
- la tercera muestra (la historia completa), si se aprueba C7-D;
- pruebas por regla, sin red;
- `DISENO.md` actualizado.

**Arreglo del capítulo 4, en la misma rama:** la última pregunta del quiz.
- La correcta pasa a ser «Para que el infinito no entre: `gt=0` ya rechaza el NaN, pero no `+inf`».
- El párrafo de la línea 662 se matiza: la razón de `allow_inf_nan=False` es el infinito, más que el texto «nan».
- Se vuelve a montar el 4 y se pasa una lectura sobre esa cita.

**Tanda 08 a Zotero.**

### Fase 1 · Fuentes
Leer cada fuente y copiar el pasaje en su nota. Las afirmaciones `citada` que se conservan pasan a `leida` o se reescriben.

### Fase 2 · Exactitud
- **Las 15 contradichas y las 92 dudosas se resuelven.** La mayoría desaparecen porque su sección sale (C7-A y C7-B); las demás se corrigen con los matices del refutador.
- **Todo el código se ejecuta,** y su salida va en un `Accordion` con las versiones fechadas.
- **Estilo:** «solo», «ese» y «este» sin tilde; `| None` y `list[...]`; números en español.
- **Largo:** la meta es un capítulo del tamaño del 6, no del doble.

### Fase 3 · Rango lógico y rango estadístico, sobre la TRM
- **Gancho:** el «3.235» que el 4 dejó pasar. Es positivo, así que `gt=0` no lo para.
- **Rango lógico:** lo imposible, que ya se escribe con `Field`.
- **Rango estadístico:** lo improbable frente a una referencia. La referencia son 35 años de TRM: un salto máximo de 5,93 % frente a −6,99 del «3.235».
- **Al recoger, se marca; al servir, se rechaza.** La tabla del VaR que cae al tirar los rendimientos raros (5,79 M, 4,46 M y 3,47 M COP).
- **Figura 1 · Rango lógico y rango estadístico:** los log-rendimientos de 1991 a 2026, con el umbral y el punto del «3.235» fuera de escala.

### Fase 4 · Validadores que explican el rechazo
- `PydanticCustomError` con `type` propio y `ctx`, sin el prefijo, y la trampa del formato.
- El orden de varios validadores del mismo modo.
- Los tres caminos al 500 y cómo se evitan.
- Los tipos para datos estadísticos (C7-C): `Literal`, el alias `Nivel` y `description` hasta `/docs`.

### Fase 5 · Reglas que dependen de los datos
- **`pocas_observaciones`:** la cuenta n(1 − nivel) ≥ 1 y lo que significa para el estadístico. Noviembre al 95 % ya no responde; al 90 %, sí.
- **`hueco_en_la_serie`,** con la fila quitada.
- **Validar dentro de la ruta y relanzar como `RequestValidationError`,** con el 500 que sale si no se hace.
- **El horizonte (C7-F):** cuántos rendimientos cruzan un fin de semana.

### Fase 6 · La respuesta anidada
- **`RespuestaVaR` con sus tres modelos.** El `loc` de un error en un modelo anidado y que el contenedor no se construye.
- **La validación de la respuesta:** qué pasa si la ruta devuelve algo que no cumple el modelo. Se ejecuta antes de escribirlo.
- **Figura 2 · `RespuestaVaR`:** el árbol de `muestra`, `metodo` y `trm_cierre`, con el `loc` de un error real.

### Fase 7 · El 422 a fondo
- **El cuerpo por defecto,** campo por campo, en un recuadro que remite al 4.
- **El manejador propio y cuándo registrarlo.** `responses={422: …}` para que `/docs` lo diga.
- **RFC 9457** en un recuadro (C7-G).
- **La bitácora de rechazos** con sus dos conteos.
- **Figura 3 · El mismo error en dos formatos:** el 422 por defecto, el propio, y lo que publica `/docs` de cada uno.

### Fase 8 · Portada, síntesis y evaluación
**Portada:**
- puente desde el 6, con la pregunta de su E8: ¿16 rendimientos alcanzan para un VaR al 95 %?
- la tabla de la sesión, según el syllabus.

**Ejercicios E1–E8:**
- **E1 Traza:** el orden en que corren los validadores de `Metodo`.
- **E2 Predice:** qué responde `/exposiciones/1/var` con noviembre al 95 % y al 90 %.
- **E3 Diagnóstico:** una regla de datos lanzada como `ValueError` dentro de la ruta da 500.
- **E4 Completa:** el validador de huecos.
- **E5 Ordena:** del JSON al 422 propio.
- **E6 Emparejar:** cada caso con su política: rechazar, marcar o 502.
- **E7 Interpretación:** un `{"rechazos": […]}` real.
- **E8 Criterio:** el VaR «diario» que mezcla horizontes de 1 a 5 días.

**Reto con entregable** (C7-I) y **el autónomo del proyecto** (C7-H).

**Síntesis y puente al capítulo 8:** el umbral y el nivel por defecto están escritos en el código. En el 8 pasan a `Settings`, y la fuente se inyecta con `Depends`.

**Bibliografía** desde Zotero.

### Fase 9 · Cierre
- `verificar_fuentes.py --con-pandoc` y las 24 pruebas de fuentes.
- Los bloques `CODIGO_*` compilan con `ast.parse` y se ejecutan contra `cap-07`.
- Las pruebas de `trm-api` pasan en un clon limpio, y mypy no da errores.
- Recorrido en el navegador: consola limpia y nada se desborda a 375 px.
- Dos lecturas independientes de cada pareja cita–pasaje.
- `estampar_referencias.py` después de montar.

## Fuera de este capítulo
- **Capítulo 6:**
  - el texto y la prueba del VaR de noviembre al 95 % siguen siendo verdad en `cap-06`;
  - solo `cap-07` responde 422;
  - **no se toca.**
- **Capítulo 8:**
  - recibe el umbral y el nivel por defecto como configuración;
  - recibe `Depends(get_fuente)`.
- **Capítulo 10:**
  - la línea base revisa `TestClient`, `httpx` y `httpx2`;
  - la guía de FastAPI todavía pide `httpx`.
- **`encuestas-api`:**
  - la actividad del 7 era su origen;
  - si sale, el 10 y el 11 pierden el repositorio que dan por construido;
  - se decide en sus líneas base (hilo en el vault).
- **CONSORT 2025:** solo si algún capítulo vuelve a tratar diagramas de flujo.

## Modelos y agentes
| Trabajo | Quién |
|---|---|
| Redacción, `trm-api`, integración y cada punto de control | Sesión maestra (Opus 5.5) |
| Verificar cada pareja afirmación–pasaje en contexto limpio | Opus 5.5, esfuerzo alto (D07) |
| Metadatos de la tanda 08 | Sonnet 5.5 |

## Verificación
- **Salidas:** ninguna se muestra sin haberla ejecutado; las versiones van fijadas y fechadas.
- **Citas:** cada `<Cita>` tiene su fila en el registro y su pasaje leído, y la lectura independiente no deja ningún «no-respalda».
- **Afirmaciones:** las 287 quedan en un estado final.
- **Pruebas:** las de `trm-api` en `cap-07` pasan sin red y en un clon limpio.
- **Esquema:** `/openapi.json` publica el 422 propio en las rutas que lo declaran.
- **Ejercicios:** contestados con la estrategia de la opción más larga, no deben aprobarse.
- **Capítulo 4:** después del arreglo, la pregunta del NaN tiene una sola respuesta correcta, ejecutada.
