# Plan de mejora del contenido del capítulo 9 — aprobado el 2026-12-13

> Escrito el 2026-12-13 por la sesión maestra. Se apoya en:
> - la línea base del vault (etiqueta `linea-base-c09`);
> - D10 decidida: el caso conductor es `trm-api`;
> - los capítulos 1 a 8 ya reescritos.
>
> Archivo: `9_Python_para_APIS_IA_SQLAlchemy_BD.html`, en la rama `claude/course-content-improvement-9d5a81`.
> **Aprobado por el docente el 2026-12-13 con todas sus recomendaciones (C9-A a C9-K).**

## Contexto

### Qué le prometen los capítulos anteriores
- **El 6:** las exposiciones viven en un diccionario y «lo que se pierde al reiniciar abre el capítulo 9».
- **El 8**, en su «Puente al capítulo 9»:
  - las exposiciones pasan a una base de datos;
  - `get_db` abre una sesión, la entrega con `yield` y la cierra en un `finally`, como `get_fuente` con su sesión HTTP;
  - la URL de la base entra a `Settings` con el alias de `DATABASE_URL`;
  - las pruebas cambian la base real por una de prueba con `dependency_overrides`.
- **`DISENO.md` de `trm-api`, `cap-09`:** SQLAlchemy 2.0 con `observacion_trm`, `exposicion` y `registro_prediccion` (vacía), caché transparente y Alembic, en `src/db/`.
- **Portada del 9 heredado:** «El histórico de predicciones que montes aquí es lo que la semana 13 va a rellenar».

### Qué pide el syllabus
- **Resultado de aprendizaje:** «Almacenar el histórico de predicciones y resultados en una base de datos relacional».
- **Teoría:** «ORM frente a SQL en crudo. SQLAlchemy Core y ORM. Modelado y migraciones con Alembic. SQLite para desarrollo local».
- **Práctica:** «Conectar la API a SQLite y registrar el histórico de peticiones recibidas».
- **Autónomo:** «Crear la tabla de registro de predicciones del proyecto y persistir cada entrada y salida».
- **Stack:** «SQLAlchemy · SQLite · Alembic».
- El proyecto integrador (bloque 1) pide «almacenamiento en SQLite mediante SQLAlchemy y caché transparente».

### Qué evalúa ya el Taller del Corte II (publicado)
Tres criterios citan el módulo 9, y un cuarto le da 15 puntos:
- **B3** (M8 · M9): `database.get_db` es un generador con `yield` que cierra la sesión; ninguna sesión a nivel de módulo; toda ruta que toca la base la recibe con `Depends(get_db)`.
- **B4** (M9): modelos con SQLAlchemy 2.0 (`DeclarativeBase`, `Mapped`, `mapped_column`, `relationship`), `PRAGMA foreign_keys` activo en SQLite y esquemas de salida con `from_attributes=True`.
- **B5** (M9): `alembic/` con al menos una revisión; `alembic/env.py` toma la URL de `DATABASE_URL`; `alembic upgrade head` sobre una base vacía crea el esquema; `create_all` desaparece del arranque.
- **C5** (15 puntos), persistencia e inyección (M8 · M9): sesión por petición, claves foráneas activas, Alembic aplica en limpio, `from_attributes`, responsabilidades claras.

El capítulo reescrito tiene que dejar cubierto todo eso. Hoy no enseña `env.py`, ni a leer `DATABASE_URL` desde la configuración, ni a quitar `create_all`.

### Lo que hace el capítulo actual
| Medida (línea base, 2026-12-13) | Cifra |
|---|---|
| Afirmaciones inventariadas | 105: 42 ejecutadas, 35 de criterio, 18 citadas, 8 derivadas, 2 ilustrativas |
| Contradichas | **29** |
| Dudosas | 31 |
| Sostenidas | 45 |
| Caso | Usuarios, productos, autores con artículos y tareas con categorías. **Cero menciones de la TRM o de `trm-api`** |
| Figuras | 2 SVG sin datos |
| Ejercicios | 3 quizzes de una pregunta, con la correcta siempre en b y siempre la más larga; un integrador sin pruebas |
| Evaluación publicada | Una guía de evaluación propia (taller en parejas, 6 dimensiones, escala 0–5) que el syllabus no tiene, y 7 preguntas de sustentación de usted |
| Fuentes | 6 recursos sin URL, año, versión ni fecha de consulta, y ninguna cita en el texto |

**Cómo se hizo la línea base:**
- La sesión maestra leyó el capítulo entero y ejecutó cada bloque con Python 3.14.4, SQLAlchemy 2.1.10, Alembic 1.20.1, SQLite 3.53.0, pydantic 2.14.4 y fastapi 0.165.2. Armó la aplicación del capítulo tal como está publicada y corrió los comandos de Alembic.
- Un lector aparte (Sonnet) leyó en la documentación oficial los 22 hechos de la web (SQLAlchemy, Alembic, FastAPI, Pydantic, sqlite.org, Python, aiosqlite, Ruff).
- Un refutador (Opus, en contexto limpio) revisó 54 veredictos con guiones propios, también contra PostgreSQL 16.2 (psycopg 3 y psycopg2):
  - **cambió 3:** el `DROP TABLE` baja de contradicha a dudosa (en PostgreSQL sí ocurre); el autocompletado de Core y la inserción masiva suben a sostenidas;
  - **matizó 13**, entre ellas que el 500 por `publicado` no se alcanza desde la API mostrada (ninguna ruta crea artículos) y que `selectinload` hace 2 consultas solo hasta 500 padres;
  - **agregó 5**, entre ellas la pregunta de sustentación que presupone `check_same_thread=False`.

### Lo más grave de la línea base
1. **No sigue al 8.** No cumple ninguna promesa del 6 ni del 8. El caso son otras cuatro APIs de juguete, y el «histórico de predicciones» que promete la portada no aparece.
2. **El proyecto armado tal cual no funciona:**
   - hay dos clases `Base` distintas (en `models.py` y en `database.py`). Si el estudiante sigue la tabla de responsabilidades del capítulo («`database.py` ← `Base`»), `create_all` no crea nada (`POST /autores/` da 500 «no such table: autores») y `--autogenerate` produce una migración vacía;
   - el mismo correo dos veces responde 500 (`IntegrityError`), aunque la rúbrica del capítulo pide manejar los duplicados;
   - `ArticuloResponse` exige `publicado`, que el modelo no tiene: en cuanto exista un artículo, `GET /autores/1` da 500. Ninguna ruta crea artículos (`ArticuloCreate` se define y no se usa);
   - `database.py` dice conectar con python-dotenv, pero usa `os.getenv` sin cargar el `.env`: con un `.env` que dice otra cosa, la URL sigue siendo `app.db`;
   - `main.py` y `crud.py` aparecen en la estructura pero nunca se muestran.
3. **Alembic, tal como lo enseña, falla.** Después de `alembic init`, el `--autogenerate` termina en `NoSuchModuleError`: `alembic.ini` trae `driver://user:pass@localhost/dbname` y `env.py` trae `target_metadata = None`. El capítulo no dice que haya que editarlos, ni cómo tomar `DATABASE_URL` (B5).
4. **Seguridad dicha al revés:**
   - «el ORM y `text()` protegen escapando valores peligrosos»: SQLAlchemy liga los parámetros (`?`), no escapa nada;
   - el comentario «esto ejecutaría `DROP TABLE`» es falso en SQLite («You can only execute one statement at a time») y verdadero en PostgreSQL, donde la tabla desaparece; en los dos, `x' OR '1'='1` devuelve todas las filas;
   - la tabla dice que Core exige protección «manual (requiere `text()`)», cuando `select()` e `insert()` de Core también ligan los parámetros.
5. **Cosas que ya no son así:**
   - `check_same_thread=False` «es necesario»: con una base en archivo SQLAlchemy 2.x ya lo pone (y la restricción es del módulo `sqlite3`, no de SQLite);
   - la guía oficial de FastAPI que cita usa SQLModel y `get_session`, no SQLAlchemy y `get_db`;
   - «SQLite no soporta la mayoría de las operaciones ALTER TABLE»: hoy hace RENAME, ADD y DROP COLUMN, y SET NOT NULL desde 3.53.0 (el CPython de uv trae 3.50.4, donde falla: lo que se enseñe no puede depender de la versión);
   - «no recomendado para producción»: sqlite.org lo recomienda para la mayoría de los sitios de tráfico bajo y medio.
6. **Cifras sin fuente:** «~2x» más lento el ORM en inserción masiva (medido: ~2 veces con el `insert()` del ORM y ~20 con `add_all`, que es lo que enseña el capítulo, porque emite un INSERT por fila), «el 90 % del tiempo», «la biblioteca más popular», «3–5 minutos».
7. **El segundo guion no imprime nada:** consulta productos de más de 100 en una tabla vacía.
8. **Estilo:** dos marcadores `/* TODO revisar lang */` publicados, numeración de subsecciones corrida (1.x en la sección 4, sin 2.1), títulos con mayúscula en cada palabra, números en formato inglés (1,000; 4.15) y preguntas de usted.

### Lo que se conserva
Lo que se comprobó al ejecutar:
- **el lema:** «Un resultado que no quedó guardado no se puede volver a defender»;
- **el N+1:** 50 autores, 51 consultas con carga perezosa y 2 con `selectinload` (hasta 500 padres; con 501 son 3, porque trocea el `IN`);
- **los tipos:** `Mapped[int]` es `INTEGER NOT NULL`, `Mapped[Optional[str]]` es nulable, y `VARCHAR(50)` en SQLite guarda 1000 caracteres;
- **las claves foráneas desactivadas por defecto** y el listener que las activa;
- **autogenerate no detecta renombrados** (lo ve como borrar y crear);
- **la consulta parametrizada** del glosario, que es la formulación correcta;
- **la analogía de los dos pisos** (Core abajo, ORM arriba);
- **`get_db` con `yield`** y el alias `Annotated[Session, Depends(get_db)]`.

### Lo que se comprobó hoy para el plan
Prototipo sobre una copia de `trm-api` `cap-08`, sin tocar el repositorio. Python 3.14.4, SQLAlchemy 2.1.10, Alembic 1.20.1, pydantic 2.14.4 y fastapi 0.165.2. El diff y las salidas están en `Vault/Capítulos/Línea base c09/plan/`. **104 pruebas pasan sin red, también en un clon limpio, y mypy no da errores.**

**1. Las tablas, en `src/db/tablas.py`, con una sola `Base`:**
- `exposicion`: lo que vivía en el diccionario, con `nombre` único y una restricción `monto_usd > 0`;
- `calculo_var`: cada VaR calculado (rango, nivel, rendimientos, resultado), con clave foránea a la exposición y `cascade="all, delete-orphan"`;
- `observacion_trm` y `consulta_fuente`: la caché de la fuente;
- `registro_prediccion`: vacía, con `entrada` y `salida` en JSON, para el 13.

**2. La sesión por petición.** `get_db` vive en `dependencias.py`, junto a `get_fuente`, y abre una `Session` sobre el motor de la URL de `Settings`; el motor se crea una vez por URL (`lru_cache`). `database_url` honra `TRM_DATABASE_URL` y `DATABASE_URL` con `AliasChoices`. Con `Field("sqlite:///trm.db", validation_alias=…)` mypy da `Missing named argument`; con `Field(default=…)` queda limpio.

**3. Un id borrado se reusaba.** La prueba del 6 «un id borrado no se reusa» falló al pasar a SQLite: sin `AUTOINCREMENT`, una fila nueva recibe el id más alto + 1, así que borrar la última libera su id. Con `__table_args__ = {"sqlite_autoincrement": True}` vuelve a pasar. PostgreSQL no reusa ids.

**4. Alembic.**
- `env.py` toma la URL de `Settings()`, así que `DATABASE_URL` vale para el servicio y para las migraciones (B5), y lleva `render_as_batch=True`.
- **`--autogenerate` no escribe las restricciones CHECK:** la base creada por Alembic aceptaba un monto negativo, mientras la de las pruebas (`create_all`) lo rechazaba. La CHECK va a mano en la migración, y una prueba la comprueba sobre la base migrada; `compare_metadata` no la habría visto.
- **`fileConfig` de `env.py` apaga los loggers existentes:** al correr las migraciones dentro de la suite, la bitácora de rechazos del 7 dejó de registrar. Se arregla con `disable_existing_loggers=False`.
- Las pruebas usan `create_all` sobre SQLite en memoria (`StaticPool`); el servicio, `alembic upgrade head`.

**5. Arrancar o no arrancar, otra vez.** Con una base sin migrar, uvicorn arranca y la primera petición da 500 (`no such table: exposicion`). Con una comprobación en el `lifespan` (la revisión actual frente a la última), el servicio no arranca y dice qué hacer: «corre alembic upgrade head». El `lifespan` llama a `get_settings()` directamente, así que `dependency_overrides` no lo alcanza: la prueba cambia `DATABASE_URL` y vacía la caché.

**6. La caché transparente.** `FuenteConCache` envuelve a cualquier `FuenteTRM`. Un rango que terminó antes de hoy y que ya se pidió sale de la base, sin red; uno que llega a hoy se vuelve a pedir. **Primera versión con un error:** guardaba las filas antes de validarlas, y un `valor` «tres mil» daba 500 en vez de 502. Ahora valida con `ObservacionTRM` antes de guardar, como pide el 7.

**7. Persistencia de verdad.** Con la base migrada: crear una exposición, reiniciar uvicorn y listarla. Sigue ahí.

## Decisiones que necesita el docente

### C9-A (D10) · ¿Con qué caso?
- **Recomendado:** `trm-api` `cap-09`, que cumple lo que prometen el 6 y el 8.
- **Alternativa:** conservar autores y artículos, corregidos. Seguiría sin hilo con el resto del curso.

### C9-B · ¿Qué tablas?
- **Recomendado:** las cinco del prototipo. `exposicion` y `calculo_var` enseñan la relación uno a muchos y las claves foráneas; `observacion_trm` y `consulta_fuente`, la caché; `registro_prediccion` queda creada y vacía, con su migración, para el 13.
- **Alternativa:** sin `registro_prediccion` hasta el 13. El autónomo del syllabus la pide en la 9.

### C9-C · ¿Qué es el «histórico de peticiones recibidas» de la práctica?
- **Recomendado:** `calculo_var`, el histórico de resultados: cada VaR que el servicio calcula, con lo necesario para repetirlo, y `GET /exposiciones/{id}/var/historial`. Es lo que pide el resultado de aprendizaje («histórico de predicciones y resultados») y ensaya el `registro_prediccion` del 13. La práctica del syllabus pasaría a decir «Conectar la API a SQLite y registrar el histórico de resultados que entrega».
- **Alternativa:** un middleware que guarde cada petición (método, ruta, código, duración). Es genérico y no toca el dominio.

### C9-D · ¿Cómo se enseñan Core y SQL en crudo?
- **Recomendado:** el ORM para el CRUD de exposiciones; Core para cargar la historia completa de la TRM (8401 observaciones, `tests/datos/trm_historia.json`) en `observacion_trm`, medido contra el ORM con objetos y con `insert()`; `text()` con parámetros para una consulta de resumen. La inyección se muestra con `x' OR '1'='1`, que sí ocurre en SQLite.
- **Alternativa:** los guiones de juguete del capítulo, corregidos.

### C9-E · ¿Cómo se crea el esquema?
- **Recomendado:** Alembic desde el primer día, con `env.py` que lee `Settings`, `render_as_batch=True` (porque lo que SQLite hace sin batch depende de su versión), la CHECK a mano y `test_migraciones.py`. `create_all` solo en las pruebas. El `lifespan` no deja arrancar con la base sin migrar.
- **Alternativa:** `create_all` al arrancar y Alembic después. B5 del taller lo prohíbe.

### C9-F · ¿La caché transparente va en el 9?
- **Recomendado:** sí, como en `DISENO.md` y el bloque 1 del proyecto integrador. Es la sección donde se ve por qué validar antes de guardar.
- **Alternativa:** dejarla para el 12 o para el proyecto.

### C9-G · ¿Cuánto de PostgreSQL?
- **Recomendado:** SQLite en todo el capítulo, y un recuadro con lo que cambia en PostgreSQL (el driver, la longitud de `VARCHAR` que sí se hace cumplir, los ids que no se reusan, la zona horaria, el `DROP TABLE` inyectado que sí corre), con las salidas que el refutador obtuvo en PostgreSQL 16.2. El cambio real llega con Render en el 12.
- **Alternativa:** probar también contra PostgreSQL en el 9.

### C9-H · ¿Y las relaciones y la carga diferida?
- **Recomendado:** el N+1 sobre `trm-api`: listar exposiciones con su historial, contando consultas con y sin `selectinload`. Queda como material de consulta, como en el reparto actual.

### C9-I · ¿Y la evaluación publicada?
- **Recomendado:**
  - la guía de evaluación propia sale del HTML: el syllabus no la tiene, y lo que califica M9 es el Taller del Corte II (B3–B5, C5);
  - las 7 preguntas de sustentación pasan al vault, reescritas y tuteadas;
  - el autónomo es el del syllabus sobre el proyecto (`registro_prediccion` del proyecto con su migración) y es insumo de B3–B5 y C5, sin fecha ni peso en el HTML.

### C9-J · ¿Qué ejercicios?
E1–E8 con entregable, un `Reto` y un quiz de 5. Ninguna correcta es la única opción más larga, y se comprueba con `opcion_larga.py`.

### C9-K · ¿Qué fuentes? (tanda 10 en Zotero)
Todas se dan de alta con identificador verificado; nada de memoria:
- **SQLAlchemy 2.1:** Session Basics, Relationship Loading Techniques, el dialecto SQLite (pooling e hilos), «Working with Transactions and the DBAPI» (parámetros ligados), Declarative Mapping Styles y Table Configuration;
- **Alembic 1.20:** el tutorial, «Auto Generating Migrations» y «Batch Migrations»;
- **sqlite.org:** Datatypes, Foreign Key Support, Autoincrement, ALTER TABLE y Appropriate Uses;
- **Python:** el módulo `sqlite3`;
- **Pydantic:** la guía de migración (`orm_mode` → `from_attributes`);
- **FastAPI:** «SQL (Relational) Databases».

Ya están en Zotero: `sqlalchemy-doc-quickstart`, `sqlalchemy-doc-mapping-api`, `sqlalchemy-software`, `alembic-software`, `pydantic-doc-models` y `fastapi-doc-lifespan`.

## Fases

### Fase 0 · Preparación
- Kit del capítulo copiado al vault apenas monte.

### Fase 1 · Fuentes
- Tanda 10 (C9-K), con el verificador de metadatos antes de importar. Leer la página de `AUTOINCREMENT` de sqlite.org antes de escribir el hallazgo 3.

### Fase 2 · `trm-api` `cap-09`
- Lo del prototipo: `src/db/`, `get_db`, `database_url`, las dos migraciones, el `lifespan`, la caché, el historial y las pruebas nuevas.
- Actualizar `DISENO.md` (las cinco tablas) y el `README.md` (`alembic upgrade head` antes de levantar el servicio).
- Todas las pruebas sin red, también en un clon limpio, y mypy limpio. Etiqueta `cap-09`.

### Fase 3 · Por qué una base, y SQL frente al ORM
- Lo que se pierde al reiniciar; SQL, el ORM y Core sobre `trm-api`; la inyección ejecutada; la carga masiva medida.

### Fase 4 · Modelar
- `DeclarativeBase`, `Mapped`, `mapped_column`, la relación con su cascada, la CHECK, `AUTOINCREMENT` y los tipos en SQLite.

### Fase 5 · La sesión por petición
- `get_db` frente a `get_fuente`, `from_attributes`, el 409 por nombre repetido, las claves foráneas.

### Fase 6 · Migraciones
- `alembic init`, `env.py`, `--autogenerate`, lo que no detecta (renombrados y CHECK), `render_as_batch`, `upgrade head`, el arranque que se niega.

### Fase 7 · La caché y el historial
- `FuenteConCache`, validar antes de guardar, el historial del VaR, el N+1 (material de consulta).

### Fase 8 · Portada, síntesis y evaluación
- Tres figuras con datos de `trm-api`:
  - el esquema de las tablas con sus relaciones;
  - el camino de una petición con la sesión y la caché;
  - las dos formas de crear el esquema (pruebas y servicio).
- E1–E8, el reto, el quiz y las preguntas al vault; el syllabus (C9-C).

### Fase 9 · Cierre
- Las citas pasan por la cadena del 8: notas, verificador Opus, segunda lectura, registro y verificadores.
- El navegador a 375 px.
- Los commits.

## Fuera de este capítulo
- Las pruebas a fondo: fuente falsa, pruebas de propiedad, cobertura (capítulo 10).
- La base en el contenedor (capítulo 11).
- PostgreSQL en Render, `DATABASE_URL` real y la migración al desplegar (capítulo 12).
- Llenar `registro_prediccion` con cada predicción (capítulo 13).
- Los capítulos 10 y 12 heredados usan `encuestas.db` y `obtener_sesion`: se alinean cuando les toque.

## Modelos y agentes
- Prototipos y redacción: la sesión maestra.
- Verificación de citas: Opus en contexto limpio, dos lecturas.
- Revisión de metadatos de la tanda 10: un verificador independiente antes de importar.

## Verificación
- **Salidas:** ninguna se muestra sin haberla ejecutado; las versiones van fijadas y fechadas.
- **Citas:** cada `<Cita>` tiene su fila en el registro y su pasaje leído, y la lectura independiente no deja ningún «no-respalda».
- **Afirmaciones:** las 105 de la línea base quedan en un estado final.
- **Pruebas:** las de `trm-api` en `cap-09` pasan sin red y en un clon limpio.
- **Taller del Corte II:** B3, B4, B5 y C5 tienen dónde aprenderse en el capítulo.
- **Ejercicios:** contestados con la estrategia de la opción más larga, no deben aprobarse.
