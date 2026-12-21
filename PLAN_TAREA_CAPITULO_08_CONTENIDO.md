# Plan de mejora del contenido del capítulo 8 — aprobado el 2026-12-11

> Escrito el 2026-12-11 por la sesión maestra. Se apoya en:
> - la línea base del vault (etiqueta `linea-base-c08`);
> - D10 decidida: el caso conductor es `trm-api`;
> - los capítulos 1 a 7 ya reescritos.
>
> Archivo: `8_Python_para_APIS_IA_DI_Configuracion.html`, en la rama `claude/course-content-improvement-9d5a81`.
> **Aprobado por el docente el 2026-12-11 con todas sus recomendaciones (C8-A a C8-K).**

## Contexto

### Qué le prometen los capítulos anteriores
- **El 5 y el 6:** la fuente de la TRM es una variable del módulo (`servicio.fuente`) que las pruebas cambian a mano; «en la semana 8 esto se hace mejor, con `Depends`».
- **El 7**, en su «Puente al capítulo 8»: el umbral de la revisión (0,10) y el nivel por defecto del VaR (0,95) quedaron escritos en el código. En el 8 pasan a una configuración que se lee al arrancar, y la fuente se inyecta con `Depends`.
- **`DISENO.md` de `trm-api`, `cap-08`:**
  - `Settings(BaseSettings)` con la URL, el token de Socrata (opcional), `lambda_ewma` y `nivel_var`;
  - `Depends(get_fuente)` con la `FuenteTRM` del 3, que sustituye a `servicio.fuente`;
  - `src/config.py` y `.env.example`;
  - pruebas con la fuente sustituida.

### Qué pide el syllabus
- **Contenido de la semana 8:** «De lo duro a lo flexible: variables de entorno. El patrón de inyección de dependencias. Reutilización: conexión a base de datos y carga de configuración».
- **Práctica:** «Escribir una dependencia de parámetros comunes y aplicarla a varias rutas. Configurar el entorno local».
- **Autónomo:** «Implementar la carga de settings del proyecto desde variables de entorno».
- **Stack:** «FastAPI Depends · python-dotenv».

### Qué evalúa ya el Taller del Corte II (publicado)
Tres de sus criterios citan el módulo 8:
- **B1** (M1 · M8): `.env.example` con valores con los que el servicio arranca, sin secretos versionados y un `.gitignore` que cubre `.env`.
- **B2** (M8): «la configuración se lee con BaseSettings desde .env; la función que la entrega lleva lru_cache y se inyecta con Depends; la app honra la variable DATABASE_URL».
- **B3** (M8 · M9): `get_db` es un generador con `yield` que cierra la sesión.

El capítulo reescrito tiene que dejar cubierto todo eso.

### Lo que hace el capítulo actual
| Medida (línea base, 2026-12-11) | Cifra |
|---|---|
| Afirmaciones inventariadas | 108: 53 ejecutadas, 34 de criterio, 14 citadas, 5 ilustrativas, 2 derivadas |
| Contradichas | **5** |
| Dudosas | 65 |
| Sostenidas | 38 |
| Caso | Un modelo de series en un notebook y una base de encuestas en PostgreSQL. **Cero menciones de la TRM o de `trm-api`** |
| Figuras | 4 SVG sin datos; una con las flechas falsas frente al propio código |
| Ejercicios | 4 quizzes con la correcta siempre en B (en 3 de 4, la más larga); 2 ejercicios de código y una actividad, ninguno con entregable |
| Evaluación publicada | 7 preguntas de sustentación sin respuestas; dos piden algo que el capítulo no enseña |
| Fuentes | 4 referencias sin URL, fecha ni versión, y ninguna cita en el texto |

**Cómo se hizo la línea base:**
- Dos lectores independientes (secciones 1–4 y 5–8). Cada uno ejecutó el código con Python 3.14.4, pydantic 2.14.4, pydantic-settings 2.16.4, python-dotenv 1.2.4, fastapi 0.165.2 y sqlalchemy 2.1.10, y leyó la documentación oficial.
- Un refutador (Opus 5.5, en contexto limpio) revisó 55 veredictos y cambió 12:
  - **8 dudosas subieron a sostenidas:** el lector juzgaba algo que el texto no dice;
  - **2 contradichas bajaron a dudosas;**
  - **2 se endurecieron.**

### Lo más grave de la línea base
1. **No sigue al 7.** No cumple ninguna promesa del 5, el 6 ni el 7. El caso es otra API, de encuestas, sobre PostgreSQL.
2. **La afirmación central es falsa con su propio código.** Dice que la configuración se valida «antes de arrancar» y que con `"abc"` «la app no arranca». Con `@lru_cache` dentro de `Depends`, uvicorn imprime «Application startup complete.» y la primera petición da 500. Lo comprobaron un lector y el refutador. El error está en tres sitios: la sección 3, su recuadro y el quiz.
3. **Confunde las dos cachés.** El quiz y la figura 3.1 atribuyen a `lru_cache` la reutilización dentro de una petición, que hace FastAPI. Con `lru_cache`, el envoltorio se llama una vez por petición; con `use_cache=False`, dos.
4. **El «código final» no corre:**
   - no crea las tablas (`no such table: encuestas`);
   - `postgresql://` exige `psycopg` en SQLAlchemy 2.1;
   - `stddev` no existe en SQLite;
   - devuelve 0 como desviación con n = 1.

   Además adelanta el capítulo 9 con el estilo viejo (`Column`, `db.query`).
5. **Promete y no enseña:**
   - la dependencia de parámetros comunes (portada y syllabus);
   - `.env.example`;
   - `dependency_overrides` (pregunta 5);
   - el orden de las fuentes de configuración.
6. **Seguridad a medias:**
   - la contraseña es un `str` que sale en `repr`;
   - la URL se arma con un f-string, que se rompe con `@` o `/` en la clave;
   - «queda en el historial para siempre» calla lo primero que se hace: rotar la credencial.
7. **Estilo:** usted mezclado con tú, títulos con mayúscula en cada palabra, numeración triple, `endpoint` y `= Depends(...)` en lugar de `Annotated`.

### Lo que se conserva
Lo que aguantó la refutación:
- **el lema:** una contraseña escrita en el código no se borra con un commit (ejecutado con `git log -S`);
- **la conversión desde texto:** `int` y `bool` desde el `.env`, y el mensaje que dice qué falló;
- **los nombres sin distinguir mayúsculas;**
- **la composición de dependencias** y la limpieza con `try/finally` después del `yield`;
- **`lru_cache` para no releer el `.env`** y su costo: un cambio en el `.env` no se ve hasta reiniciar;
- **la analogía** de mezclar recolección, limpieza, análisis y presentación en un solo guion.

### Lo que se comprobó hoy para el plan
Prototipo sobre una copia de `trm-api` `cap-07`, sin tocar el repositorio. Python 3.14.4, pydantic 2.14.4, pydantic-settings 2.16.4 y fastapi 0.165.2. El diff y las salidas están en `Vault/Capítulos/Línea base c08/plan/`.

**1. `Settings` con prefijo.**
- **Campos:**
  - `url_fuente` (`HttpUrl`);
  - `token_socrata` (`SecretStr | None`);
  - `timeout_s`;
  - `dias_atras` (hoy, `DIAS_ATRAS = 15` en `servicio.py`);
  - `nivel_var` (el tipo `Nivel` del 7, 0,95 por defecto);
  - `umbral_salto` (0,10).
- **Lectura y prioridad:** con `env_prefix="TRM_"` se leen `TRM_NIVEL_VAR` y las demás. El orden comprobado es argumento > variable de entorno > `.env` > valor por defecto: el `.env` dice 0,99, el entorno 0,9 y el argumento 0,97.
- **Secreto oculto:** `repr(Settings())` muestra `token_socrata=SecretStr('**********')`.

**2. Una clave ajena en el `.env` impide arrancar, aun con prefijo.** Con `GEMINI_API_KEY` (la del constructor IA del 3) y `DB_PORT` en el `.env`, `Settings()` da dos `extra_forbidden`. Con `extra="ignore"` se ignoran.

**3. Validar al arrancar.** Con `get_settings()` dentro de un `lifespan`, `TRM_NIVEL_VAR=1.5` produce `Input should be less than 1` y «Application startup failed. Exiting.». El servicio no llega a atender. Sin `lifespan` arranca y falla en la primera petición.

**4. Una dependencia de parámetros comunes.** `serie_del_rango(rango: Annotated[RangoFechas, Query()], fuente: Fuente) -> SerieTRM` arma la serie del rango o responde 502.
- La usan cuatro rutas: `/trm`, `/trm/rendimientos`, `/trm/revision` y el VaR.
- `/openapi.json` publica `desde` y `hasta` una sola vez en cada ruta, aunque el VaR también declare el rango.
- La lógica del 502 sale de las rutas.

**5. Las pruebas con `dependency_overrides`.**
- `conftest.py` sustituye `get_settings`, `get_fuente` y `hoy`; ninguna prueba vuelve a tocar `servicio.fuente`.
- `Settings(_env_file=None)` evita que las pruebas lean el `.env` de quien las corre.
- De 88 pruebas, 86 pasan sin cambios en sus aserciones. Las 2 que fallan son consecuencias previstas: el doble de `pedir_trm` tiene la firma vieja, y la descripción del `nivel`, que ahora es opcional, cambió.
- mypy no da errores.

**6. Una trampa con mypy.** `timeout_s: float = Field(10.0, gt=0)` da `Missing named argument "timeout_s" for "Settings"` sin el plugin de Pydantic. Con `Annotated[float, Field(gt=0)] = 10.0` mypy queda limpio. Es la misma forma con `Annotated` del 4 al 7.

## Decisiones que necesita el docente

### C8-A (D10) · ¿Con qué caso?
- **Recomendado:** `trm-api` `cap-08`, que cumple lo que prometen el 5, el 6 y el 7.
- **Alternativa:** conservar la API de encuestas, corregida. Seguiría sin hilo con el resto del curso.

### C8-B · ¿Qué hace el `yield` si el 8 no tiene base de datos?
La base de datos llega en el 9. B3 del taller pide `get_db` con `yield` (M8 · M9), y el syllabus habla de «reutilización: conexión a base de datos».
- **Recomendado:** sacar del 8 el proyecto de SQLAlchemy y enseñar el `yield` con un recurso real de `trm-api`. `get_fuente` abre una `requests.Session`, la entrega y la cierra al terminar la petición (con `try/finally`). Es el mismo patrón que el `get_db` del 9.
  - Mostrar ejecutado cuándo corre la limpieza: con éxito, después de enviar la respuesta; con un 500 o un 404, antes.
  - En el syllabus, la teoría de la semana 8 pasaría a decir «Reutilización: conexión a la fuente de datos y carga de configuración».
- **Alternativa:** una base SQLite en memoria solo para mostrar `get_db`. Adelanta el 9 y duplica su contenido.

### C8-C · ¿Dónde se valida la configuración?
- **Recomendado:** en un `lifespan` que llama a `get_settings()`, con la salida del arranque fallido. El `lifespan` vuelve en el 13 para cargar el modelo.
- **Alternativa:** `settings = get_settings()` al importar `app.py`. Es más simple, pero cualquier `import app` exige configuración válida.

### C8-D · ¿Qué va en `Settings`?
- **Recomendado:**
  - los seis campos del prototipo, con `env_prefix="TRM_"` y `extra="ignore"`;
  - **sin `lambda_ewma`:** el curso no usa EWMA antes del 13 y el modelo del 13 aún no está decidido (D10-c); se corrige `DISENO.md`;
  - **`DATABASE_URL`**, que B2 del taller pide y que Render inyecta (capítulo 12), en un recuadro: cómo un campo honra una variable sin prefijo con `validation_alias=AliasChoices(...)`; el campo mismo llega con la base de datos del 9.
- **Alternativa:** incluir ya `database_url` en `cap-08`, sin uso hasta el 9.

### C8-E · ¿Y python-dotenv, que está en el syllabus?
pydantic-settings 2.16.4 instala python-dotenv como dependencia y lo usa para leer el `.env`.
- **Recomendado:**
  - enseñar pydantic-settings;
  - añadir un recuadro con `load_dotenv`: no pisa variables ya definidas (`override=False`) y exporta a `os.environ`, cosa que pydantic-settings no hace. Se enlaza con el constructor IA del 3, que guarda la clave de Gemini con python-dotenv;
  - cambiar el stack del syllabus a «FastAPI Depends · pydantic-settings (python-dotenv)».
- **Alternativa:** dejar el syllabus como está.

### C8-F · ¿Cuál es la «dependencia de parámetros comunes»?
- **Recomendado:** `serie_del_rango` (punto 4 del prototipo). Recibe el rango y la fuente y devuelve la serie o un 502, y la usan cuatro rutas. Es la práctica del syllabus, y además saca lógica de las rutas, que es el resultado de aprendizaje de la semana.

### C8-G · ¿Cuánto de pruebas en el 8?
`DISENO.md` pone `dependency_overrides` en el 10.
- **Recomendado:** que el 8 lo introduzca en `conftest.py`, porque eso es lo que prometieron el 5 y el 6, y que el 10 lo profundice: la fuente falsa, las pruebas de propiedad y `cache_clear()`. Se corrige `DISENO.md`.

### C8-H · ¿Cuánto de secretos?
- **Recomendado:**
  - `token_socrata: SecretStr | None`;
  - `.env.example` versionado y `.env` en `.gitignore`;
  - qué hacer si un secreto ya se subió: rotarlo primero, citando la documentación de GitHub;
  - por qué una clave ajena rompe `extra="forbid"`.

  La cabecera `X-App-Token` de Socrata se comprueba en su documentación en la Fase 1; si no se respalda, el token sale del capítulo.

### C8-I · ¿Y la evaluación publicada?
- **Recomendado:**
  - Las 7 preguntas de sustentación pasan al vault, como en el 5 y el 7, reescritas para lo que el capítulo enseña.
  - La actividad de la sección 6 se vuelve el autónomo del syllabus sobre el proyecto integrador: `Settings` desde variables de entorno, `.env.example` y una prueba con `dependency_overrides`. Es insumo de B1 y B2 del Taller del Corte II, sin fecha ni peso en el HTML.

### C8-J · ¿Qué ejercicios?
E1–E8 con entregable, un `Reto` y un quiz de 5. Ninguna correcta es la única opción más larga, y se comprueba con el mismo script del 7.

### C8-K · ¿Qué fuentes? (tanda 09 en Zotero)
Todas se dan de alta con identificador verificado; nada de memoria:
- **FastAPI**, seis páginas: Dependencies, Sub-dependencies, Dependencies with yield, Testing Dependencies with Overrides, Settings and Environment Variables y Lifespan Events;
- **pydantic-settings**, la página «Settings Management»;
- **python-dotenv**, la referencia de `load_dotenv`;
- **la documentación de Socrata** sobre los app tokens;
- **GitHub Docs**, «Removing sensitive data from a repository».

Ya están en Zotero: `wiggins-twelvefactor` (factor III) y `python-doc-functools`.

## Fases

### Fase 0 · Preparación
- Kit del capítulo copiado al vault apenas monte, por la lección del 11 de diciembre.

### Fase 1 · Fuentes
- Tanda 09 (C8-K), con el verificador de metadatos antes de importar.

### Fase 2 · `trm-api` `cap-08`
- `src/config.py`, `src/dependencias.py`, `.env.example`, el `lifespan` y los routers con `Annotated`.
- `conftest.py` con `dependency_overrides`; arreglar las 2 pruebas previstas y añadir:
  - una prueba del arranque fallido;
  - una del orden de fuentes;
  - una de `extra="ignore"`.
- Todas las pruebas sin red, también en un clon limpio, y mypy limpio. Etiqueta `cap-08`.

### Fase 3 · Variables de entorno y `Settings`
- El antipatrón, sobre `trm-api`: 0,95 y 0,10 en el código.
- `Settings`, el orden de las fuentes, `.env` y `.env.example`, `SecretStr`, `extra`, el directorio de trabajo y el recuadro de python-dotenv.

### Fase 4 · `Depends`
- `get_settings` con `lru_cache`, `get_fuente` con `yield` y `serie_del_rango`.
- Las dos cachés, con `cache_info()` y `use_cache`.
- El momento de la limpieza.

### Fase 5 · Arrancar o no arrancar
- El `lifespan` y la salida del arranque fallido.
- Un `lru_cache` no guarda las excepciones.
- Una configuración por proceso (workers).

### Fase 6 · Pruebas con dependencias sustituidas
- `dependency_overrides` frente a `monkeypatch` de `servicio.fuente`.

### Fase 7 · Portada, síntesis y evaluación
- Tres figuras con datos de `trm-api`:
  - el árbol de dependencias de la ruta del VaR, con el orden ejecutado;
  - las dos cachés;
  - el arranque con y sin `lifespan`.
- E1–E8, el reto, el quiz y las preguntas al vault; el syllabus (C8-B, C8-E).

### Fase 8 · Cierre
- Las citas pasan por la cadena del 7: notas, verificador Opus, segunda lectura, registro y verificadores.
- El navegador a 375 px.
- Los commits.

## Fuera de este capítulo
- `get_db` con SQLAlchemy, `create_all` y Alembic (capítulo 9).
- Las pruebas de propiedad y la fuente falsa a fondo (capítulo 10).
- Las variables en el contenedor y en Render (capítulos 11 y 12).
- `lifespan` para el modelo (capítulo 13).

## Modelos y agentes
- Prototipos y redacción: la sesión maestra.
- Verificación de citas: Opus en contexto limpio, dos lecturas.
- Revisión de metadatos de la tanda 09: un verificador independiente antes de importar.

## Verificación
- **Salidas:** ninguna se muestra sin haberla ejecutado; las versiones van fijadas y fechadas.
- **Citas:** cada `<Cita>` tiene su fila en el registro y su pasaje leído, y la lectura independiente no deja ningún «no-respalda».
- **Afirmaciones:** las 108 de la línea base quedan en un estado final.
- **Pruebas:** las de `trm-api` en `cap-08` pasan sin red y en un clon limpio.
- **Taller del Corte II:** B1, B2 y la parte M8 de B3 tienen dónde aprenderse en el capítulo.
- **Ejercicios:** contestados con la estrategia de la opción más larga, no deben aprobarse.
