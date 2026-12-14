# Plan de mejora del contenido del capítulo 10 — borrador para aprobación

> Escrito el 2026-12-14 por la sesión maestra. Se apoya en:
> - la línea base del vault (etiqueta `linea-base-c10`, carpeta `Capítulos/Línea base c10/`);
> - D10: el caso conductor es `trm-api`;
> - los capítulos 1 a 9 ya reescritos.
>
> Archivo: `10_Python_para_APIS_IA_Testing_y_Reproducibilidad.html`, en la rama `claude/course-content-improvement-9d5a81`.

## Contexto

### Qué le prometen los capítulos anteriores
- **El 9**, en su «Puente al capítulo 10»: `trm-api` ya tiene 108 pruebas y tres maneras de preparar una base para ellas. En el 10 «las pruebas se ordenan a fondo: fixtures que se comparten, una fuente falsa que cuenta sus pedidos, la cobertura y las pruebas que no deben tocar la red».
- **`DISENO.md` de `trm-api`, `cap-10`:** «pytest + `TestClient` a fondo (`dependency_overrides` llegó en el 8), fuente falsa, pruebas de propiedad», en `tests/`.
- **Lo que ya se enseñó:**
  - `TestClient` desde el 4 y el 5;
  - `dependency_overrides`, la fixture `sustituir` y `conftest.py` en el 8;
  - la base en memoria con `StaticPool`, la base migrada en `tmp_path` y `FuenteContada` en el 9.

  El 10 no puede presentar pytest como si fuera nuevo.

### Qué pide el syllabus
- **Resultado de aprendizaje:** «Automatizar la verificación del comportamiento de la API con pruebas unitarias y de integración».
- **Teoría:** «La pirámide de testing. pytest. TestClient de FastAPI. Fixtures. Qué significa que un resultado sea reproducible».
- **Práctica:** «Escribir pruebas para respuestas exitosas y para cada modo de fallo previsto».
- **Autónomo:** «Cubrir al menos tres endpoints del proyecto y documentar cómo clonarlo y ejecutarlo desde cero».
- **Stack:** «pytest · httpx · TestClient».

### Qué evalúa ya lo publicado
- **Taller del Corte II:**
  - **B8 (M10):** `tests/test_contrato.py` llega intacto y pasa; las pruebas propias sustituyen la sesión con `app.dependency_overrides` sobre una base temporal; pytest pasa dos veces seguidas; la base de la aplicación no cambia al correrlas.
  - **C6 (M10, 10 puntos):** lo mismo, como criterio.
  - **Parte D (C8, 10 puntos):** una batería de pruebas generada por IA, en verde, con tres defectos: pruebas que no pueden fallar, pruebas que no prueban lo que dicen y pruebas que unas veces pasan y otras no. Cada defecto se entrega con una mutación demostrada.
- **Proyecto integrador, criterio 12 (4 %):** cinco pruebas o más, unitarias y de integración con `TestClient`, fixtures con base en memoria sustituyendo `get_db`, y que pasen en local y en CI.

El capítulo actual no enseña nada de la Parte D: ni mutaciones, ni pruebas que no pueden fallar, ni pruebas inestables.

### Lo que hace el capítulo actual
| Medida (línea base, 2026-12-14) | Cifra |
|---|---|
| Afirmaciones inventariadas | 107: 38 ejecutadas, 30 de criterio, 29 citadas, 8 derivadas, 2 ilustrativas |
| Contradichas | **34** |
| Dudosas | 24 |
| Sostenidas | 49 |
| Caso | `encuestas-api`, una API nueva con un almacén en memoria. **Cero menciones de la TRM o de `trm-api`** |
| Figuras | 3 gráficas Plotly con datos y 1 SVG sin datos. La 5.1 no sale del código que dice su pie |
| Ejercicios | 9 abiertos, en impersonal, sin entregable ni quiz |
| Fuentes | 7 URL dentro de `<code>`, sin versión ni fecha de consulta, y ninguna cita en el texto |

**Cómo se hizo la línea base:**
- La sesión maestra extrajo el capítulo por sección y armó `encuestas-api` tal como está publicada, un archivo por bloque. Ejecutó la suite con Python 3.14.4, pytest 9.2.0, fastapi 0.165.2, starlette 1.10.0, numpy 2.5.5 y pydantic 2.14.4, y repitió la corrida con orden aleatorio, con mutaciones y con cada comando de la sección 7.
- Dos lectores aparte (Sonnet) leyeron en la documentación oficial 38 hechos: pytest, FastAPI, Starlette, httpx2, coverage.py, Hypothesis, NumPy, el módulo `random`, pip, PyPI, los PEP, pyenv, uv, pydantic-settings y SQLAlchemy.
- Un refutador (Opus, en contexto limpio) revisó los 56 veredictos contradichos y dudosos con guiones propios:
  - **cambió 8**, entre ellos:
    - la banda de 4 errores estándar pasa de dudosa a contradicha (sobreviven 6 de 7 mutantes, incluido «media = 0»);
    - el fallo por el almacén global y «bit a bit» bajan a dudosas (el primero depende de cómo se reparten los bloques en archivos);
    - el 401 del ejercicio 4.1 sube a sostenida (con `APIKeyHeader` sale 401);
  - **matizó 13**, entre ellos:
    - con el `requirements.in` del propio capítulo, `TestClient` sí hereda de `httpx.Client`: solo es falso en el stack del curso;
    - la acción propuesta para el ejercicio 7.4 sería incorrecta (`create_savepoint` sobre SQLite deja las filas tras el rollback);
  - **agregó 5**, entre ellas la sugerencia del ejercicio 4.1, que vuelve imposible de fallar la prueba que pide, y «tolerancias acotadas» con `rtol=0, atol=0`.

### Lo más grave de la línea base
1. **La primera prueba del capítulo falla contra su propia función.** `test_media_y_ee_caso_canonico` espera un error estándar de 0,7071 (el que se obtiene dividiendo por n) y la función da 0,7559, porque divide por n − 1, como debe. Si se introduce el sesgo del ejercicio 7.7 (dividir por n), **toda la suite pasa**: la prueba protege el error y castiga lo correcto.
2. **La suite publicada no queda en verde de ninguna forma:**
   - `app/db.py` nunca se muestra, así que la recolección se interrumpe (`ModuleNotFoundError`);
   - con un archivo por bloque, sin ese módulo quedan 4 fallos:
     - el bloque que «reutiliza su import de pytest» no tiene ese import (`NameError`, si el bloque queda solo en su archivo);
     - la prueba de versión espera Python 3.11.9 y el `pyproject.toml` del capítulo exige 3.14.10;
     - `test_resumen_media_falla_con_pocas_observaciones` falla porque el almacén global trae lo que dejó otra prueba;
     - la prueba canónica.
   - Con orden aleatorio, entre 3 y 4 fallos según la semilla.
   - La prueba canónica y la de versión fallan con cualquier reparto de los bloques.
   - Si `db_sesion` va en `conftest.py`, como sugiere la estructura, no se recoge ninguna prueba.
3. **Pruebas que no pueden fallar, presentadas como ejemplo:**
   - tres pruebas con cuerpo `...`: dos pasan y la `xfail` da XPASS sin poner la suite en rojo;
   - la banda de «4 errores estándar»: sobreviven 6 de 7 mutantes, entre ellos el ÷ n y «media = 0»;
   - la sugerencia del ejercicio 4.1 (un verificador permisivo): la prueba da 201 con la cabecera correcta, con una incorrecta y sin cabecera;
   - las dos pruebas de «reproducibilidad numérica» siguen pasando con la semilla cambiada y hasta con otro modelo (y = β₀ + 2β₁x + ε). Comparan dos corridas del mismo proceso, así que no pueden ver el cambio de versión de NumPy que el texto dice que atrapan.
4. **La configuración recomendada no arranca.** `.env.example`, copiado a `.env`, tumba `Configuracion()` («app_log_level — Extra inputs are not permitted»). `DATABASE_URL` no cambia nada (usa `APP_BD_URL`). `requirements.in` no declara `pydantic-settings`.
5. **Versiones de otro curso.** `requirements.in` resuelve a fastapi 0.119.1, pytest 8.4.2 y numpy 1.26.4. numpy < 2.0 no tiene rueda para 3.14: pip la compila desde el código fuente, lo que exige un compilador. `TestClient` ya no es «una envoltura sobre `httpx.Client`»: en Starlette 1.10 hereda de `httpx2.Client`.
6. **Afirmaciones falsas sobre herramientas:**
   - `@pytest.mark.slow` «se ejecuta solo con `-m slow`» (corre siempre);
   - `-m integration` no selecciona nada: ninguna prueba lleva ese marcador;
   - los hashes protegen de «un paquete que se sobreescribe en PyPI» (PyPI no deja reutilizar un nombre de archivo);
   - scikit-learn y PyTorch recomiendan los `Generator` de NumPy (el `random_state` de scikit-learn no los acepta y PyTorch siembra el generador global);
   - las pruebas de reproducibilidad «comparan con tolerancias acotadas» y usan `rtol=0, atol=0`.

   Sin respaldo, aunque no refutadas:
   - los `Generator` de NumPy son «seguros frente a hilos»: ninguna página lo dice, y la guía usa uno por hilo;
   - la figura 5.1 «se reproduce bit a bit en cualquier máquina»: Python no garantiza `random.gauss` entre versiones. Además, la figura sale de `random.Random(2026).gauss`, no de la fábrica que dice su pie.
7. **Promesas sin cumplir:**
   - el reparto anuncia «Cobertura y sus límites» y la pone como material de consulta, y no la hay;
   - «documentar cómo clonar y ejecutar desde cero» va en la práctica guiada sin ningún material;
   - el ejercicio 7.7 parte de «un commit en el que la suite pase», que con las pruebas del capítulo no existe;
   - el cierre dice que la unidad siguiente es integración continua (es Docker; la CI llega en el 12);
   - el comentario «se delega al ejercicio 7.2» apunta a un ejercicio que trata otra cosa.
8. **Cifras sin fuente:** «~80 % · ~15 % · ~5 %» (Fowler y Vocke no dan proporciones; el Google Testing Blog sugiere 70/20/10), «3 a 10 E2E», «< 10 ms», «el framework más usado».
9. **Estilo:** un `/* TODO revisar lang */` publicado, la numeración de subsecciones y figuras corrida una unidad (2.x en la sección 3), referencias cruzadas que apuntan a la sección equivocada y ejercicios en impersonal.

### Lo que se conserva
Lo que se comprobó al ejecutar o al leer la documentación:
- **el lema:** «Una prueba que nunca ha fallado no ha demostrado nada todavía». La línea base lo confirma con la prueba canónica;
- **el ejercicio 7.7** (introducir el sesgo n frente a n − 1 y ver qué prueba lo detecta). Es la lección central y se vuelve la sección de mutaciones;
- **el aviso del estado compartido**, que ocurre exactamente como dice;
- **`dependency_overrides` con `try/finally`**, la composición de fixtures, la fábrica con `random.Random(semilla)`, la parametrización con `ids` y la de fixtures;
- **la pirámide atribuida a Mike Cohn** (Fowler y Vocke lo confirman);
- **`pip-compile --generate-hashes`**, `pip freeze --exclude-editable` y la exigencia de hashes en pip;
- **la figura 6.1**, que sí sale de `simular_regresion` con NumPy 2.5.5;
- **el recuadro final**: sin contenedor, las diferencias entre sistemas aparecen en los últimos bits y una tolerancia las absorbe.

### Lo que se comprobó hoy para el plan
Sobre `trm-api` `cap-09`, en un clon limpio, con Python 3.14.4, pytest 9.2.0, coverage 7.18.0 y Hypothesis 6.173.3. Las salidas y el prototipo están en `Vault/Capítulos/Línea base c10/` (`ejecuciones/e5*`, `e6/` y `plan/`).

**1. La suite actual.**
- 108 pruebas en 0,83 s: 42 unitarias, 60 de integración con `TestClient`, 6 sobre una base migrada y ninguna E2E. La pirámide de `trm-api` es más ancha en el medio, y aun así tarda menos de un segundo.
- Pasa en orden aleatorio, con un bloqueo de sockets que hace fallar cualquier salida a la red, y dos veces seguidas sin tocar un `trm.db` puesto como centinela. Ya cumple B8 y C6.

**2. La cobertura no basta.**
- Cubre el 99 % de las líneas y las ramas (479 sentencias, 6 sin cubrir).
- Aun así, de 15 mutaciones hechas a mano **sobreviven 5**:
  - el VaR redondeado a pesos enteros: `pytest.approx` tolera por defecto una parte en un millón, 1,39 pesos aquí;
  - la volatilidad con `pstdev` en vez de `stdev`: el mismo sesgo n frente a n − 1 del capítulo heredado; `test_volatilidad` solo mira la longitud y el signo;
  - tres cambios en la caché.

**3. Cuatro pruebas nuevas matan 4 de los 5:**
- el VaR comparado al centavo (`abs=0.005`);
- la volatilidad calculada a mano con tres valores;
- una fuente que anota cada pedido, para comprobar que lo que llegó a hoy se vuelve a pedir al día siguiente;
- la misma fuente, para comprobar que un rango que solo se solapa con uno guardado no sale de la caché.

Quedan **14 de 15 muertos**. El que vive es un **mutante equivalente**: la caché nunca guarda un rango que llegue a hoy, así que servirlo «hasta hoy inclusive» no cambia nada observable. Es la lección de que no todo mutante vivo es una prueba que falta.

**4. Propiedades con Hypothesis.** Tres propiedades de `SerieTRM` pasan con 100 ejemplos cada una en 0,17 s:
- hay un rendimiento menos que observaciones;
- los rendimientos encadenados dan el cambio total;
- un corte no inventa observaciones.

**5. El 401 frente al 422.** Con la cabecera obligatoria, sin ella FastAPI responde 422; el 401 del ejercicio 4.1 exige declararla opcional. Importa para los modos de fallo de la práctica.

## Decisiones que necesita el docente

### C10-A (D10) · ¿Con qué caso?
- **Recomendado:** `trm-api` `cap-10`, sobre las 108 pruebas que ya existen, como prometen el 9 y `DISENO.md`.
- **Alternativa:** `encuestas-api`, corregida. Rompe el hilo y obliga a enseñar desde cero lo que el 4 al 9 ya enseñaron.

### C10-B · ¿Cuál es el eje del capítulo?
- **Recomendado:** «¿cómo sé que mis pruebas detectan errores?». El recorrido:
  1. la pirámide medida sobre la suite real;
  2. ordenar la configuración y las fixtures;
  3. los modos de fallo de cada ruta;
  4. la cobertura, con el 99 % que deja vivos 5 mutantes;
  5. las mutaciones a mano;
  6. las pruebas de propiedad;
  7. qué es un resultado reproducible.

  Cubre el syllabus y la Parte D del Taller.
- **Alternativa:** el temario del heredado (pirámide, pytest, `TestClient`, fixtures, reproducibilidad) sobre `trm-api`, sin mutaciones. Deja la Parte D sin dónde aprenderse.

### C10-C · ¿Las tres clases de defecto de la Parte D?
- **Recomendado:** una sección que enseña a reconocer y demostrar cada una con ejemplos reales:
  - **no pueden fallar:** cuerpos `...`, una `xfail` que da XPASS y la «reproducibilidad» que compara dos corridas;
  - **no prueban lo que dicen:** `test_volatilidad`, que solo mira longitud y signo, y un `approx` demasiado ancho;
  - **inestables:** el almacén global que depende del orden.

  La herramienta es la misma que pide el Taller: una mutación demostrada.
- **Alternativa:** dejarlo para la sesión del Taller.

### C10-D · ¿Mutaciones con qué herramienta?
- **Recomendado:** a mano, con un guion corto como el de la línea base (cambia una línea, corre la suite con `-x`, restaura). Es lo que pide la Parte D y no agrega dependencias.
- **Alternativa:** mutmut. Otra herramienta que instalar y configurar, y su salida oculta el razonamiento.

### C10-E · ¿Hypothesis?
- **Recomendado:** sí, en `requirements.txt`. `DISENO.md` promete pruebas de propiedad. Va en una sección sobre funciones puras (`SerieTRM`), sin fixtures de base, para no tropezar con el aviso de Hypothesis sobre fixtures de alcance `function`, y con `.hypothesis/` en `.gitignore`.
- **Alternativa:** propiedades a mano con `parametrize` y `random.Random(semilla)`. Sin dependencia nueva, pero sin búsqueda ni reducción del caso que falla.

### C10-F · ¿Cobertura?
- **Recomendado:** `pytest-cov` en `requirements.txt`; `--cov --cov-branch` en el capítulo, sin umbral. El umbral (`--cov-fail-under`) llega con la CI en el 12. La sección muestra el límite con los mutantes que sobreviven al 99 %.
- **Alternativa:** coverage.py solo, sin plugin.

### C10-G · ¿Pruebas sin red?
- **Recomendado:** una fixture `autouse` en `conftest.py` que hace fallar cualquier conexión hacia fuera de la máquina (con `monkeypatch`, sin dependencias). Las 108 pruebas pasan con ella, y la promesa «las pruebas no usan la red» del README pasa a comprobarse sola.
- **Alternativa:** el plugin pytest-socket.

### C10-H · ¿Qué es un resultado reproducible en `trm-api`?
- **Recomendado:** cuatro capas, cada una con su prueba:
  - **entorno:** `requirements.txt` fijado con `==`, Python del curso, `pyproject.toml` con `requires-python = ">=3.14"`;
  - **datos:** muestras congeladas en `tests/datos/`;
  - **cálculo:** un VaR del historial se recalcula y da el mismo valor al centavo, comparado contra un valor guardado y no contra otra corrida;
  - **orden y estado:** dos corridas seguidas, el archivo de pruebas solo y la suite entera, y la base de la aplicación intacta (B8).

  Las semillas aparecen con Hypothesis (su base de ejemplos y `derandomize`). La política de NumPy y la de `random` dicen por qué «bit a bit en cualquier máquina» no se promete. Docker queda para el 11.
- **Alternativa:** conservar la sección del heredado (semillas, `requirements.in`, pip-tools) corregida.

### C10-I · ¿Cómo se documenta «desde cero»?
- **Recomendado:** una sección «Desde cero» en el README de `trm-api` `cap-10`: clonar, `git checkout cap-10`, crear el venv, instalar, correr pytest, `alembic upgrade head` y uvicorn. Se comprueba en un clon limpio. El autónomo pide lo mismo para el proyecto.
- **Alternativa:** solo describirlo en el capítulo.

### C10-J · ¿Y lo asíncrono, pytest-asyncio y pip-tools?
- **Recomendado:**
  - pytest-asyncio sale: la guía oficial usa `anyio`, que ya viene con Starlette, y `trm-api` solo tiene una ruta `async def` (`/health`), que `TestClient` prueba igual. Va un recuadro con el ejemplo de la guía, escrito con `httpx2`, que es lo que `trm-api` ya instala. Probado sobre `/health`: pasa con `@pytest.mark.anyio`;
  - pip-tools se cambia por un recuadro sobre `pip-compile --generate-hashes` o `uv pip compile --generate-hashes`, como alternativa al `requirements.txt` fijado a mano que el curso usa desde el 1.
- **Alternativa:** conservar las dos secciones, corregidas.

### C10-K · ¿Evaluación y ejercicios?
- **Recomendado:**
  - E1–E8 con entregable sobre `trm-api` y un `Reto`, el de la Parte D en miniatura: tres pruebas defectuosas, cada una con su mutación demostrada;
  - un quiz de 5. Ninguna respuesta correcta es la única opción más larga, y se comprueba con `opcion_larga.py`;
  - 7 preguntas de sustentación al vault, tuteadas;
  - el autónomo del syllabus sobre el proyecto, insumo de B8, C6 y el criterio 12, sin fecha ni peso en el HTML.
- **Alternativa:** conservar los siete ejercicios del heredado, tuteados.

### C10-L · ¿Qué fuentes? (tanda 11 en Zotero)
Todas se dan de alta con identificador verificado; nada de memoria:
- **pytest 9.2:** las secciones de aserciones (`approx` y la reescritura de `assert`), fixtures, parametrización, marcadores y `xfail`, `monkeypatch`, `tmp_path` y configuración (`[tool.pytest.ini_options]`, la opción `strict`);
- **FastAPI:** «Async Tests» y «Testing Lifespan Dependencies»;
- **Starlette:** «Test Client» (httpx2);
- **coverage.py y pytest-cov;**
- **Hypothesis:** la documentación y, si tiene acceso abierto, su artículo en JOSS;
- **pip:** «Secure installs»;
- **PyPI:** la política de nombres de archivo;
- **Python:** el módulo `random` («Notes on Reproducibility»);
- **NumPy:** «Random Generator» y la política de compatibilidad;
- **martinfowler.com:** «TestPyramid» de Fowler y «The Practical Test Pyramid» de Vocke;
- **Google Testing Blog:** «Just Say No to More End-to-End Tests».

Ya están en Zotero: `pytest-doc`, `pytest-software`, `fastapi-doc-testing`, `fastapi-doc-testing-dependencies`, `fastapi-doc-lifespan`, `starlette-doc`, `httpx-software`, `pip-doc-freeze`, `pip-doc-repeatable`, `pydantic-settings-doc`, `pep0517`, `pep0621` y `python-doc-venv`.

El libro de Cohn no se cita: no tiene acceso abierto (D04). Se cita a Fowler, que lo atribuye.

## Fases

### Fase 0 · Preparación
- El kit de la línea base ya está en el vault. El de la reescritura se copia apenas monte.

### Fase 1 · Fuentes
- Tanda 11 (C10-L), con el verificador de metadatos antes de importar.

### Fase 2 · `trm-api` `cap-10`
- `conftest.py` ordenado: fixtures compartidas con su docstring y la fixture sin red `autouse`.
- `FuenteContada` pasa a `conftest.py`: anota los rangos pedidos y la usan la persistencia, la precarga y las pruebas nuevas.
- Las cuatro pruebas que matan mutantes, las propiedades con Hypothesis y la prueba de reproducibilidad contra un valor guardado.
- La configuración de pytest en `pyproject.toml`:
  - `strict`, para marcadores y `xfail` estrictos;
  - `-ra`;
  - un marcador `migraciones` para las 6 pruebas sobre base migrada.
- `requirements.txt` con hypothesis y pytest-cov; `.gitignore` con `.hypothesis/` y `.coverage`.
- `scripts/mutantes.py`, con el guion de mutaciones a mano.
- El README con «Desde cero», y `DISENO.md` al día.
- Todas las pruebas sin red, en orden aleatorio y en un clon limpio, y mypy limpio. Etiqueta `cap-10`.

### Fase 3 · La pirámide medida y el modo de fallo
- La suite real por nivel y por tiempo (`--durations`).
- Cada ruta con su camino feliz y sus fallos (422, 404, 409, 502), como pide la práctica.
- El 401 frente al 422.

### Fase 4 · pytest ordenado
- Configuración, marcadores estrictos, `parametrize` con `ids`, `approx` y su tolerancia por defecto.
- Fixtures: alcances (con `package`), composición, `conftest.py`, `tmp_path`, `monkeypatch`, la fixture sin red.

### Fase 5 · ¿Detectan errores mis pruebas?
- Cobertura con `pytest-cov` y su límite.
- Mutaciones a mano: los 5 mutantes que sobreviven, las 4 pruebas que los matan y el mutante equivalente.
- Las tres clases de defecto de la Parte D.

### Fase 6 · Propiedades
- Hypothesis sobre `SerieTRM`: estrategias, `@given`, la reducción del caso que falla y la reproducibilidad (`.hypothesis/`, `derandomize`).

### Fase 7 · Reproducible
- Las cuatro capas de C10-H, con lo que dicen NumPy, `random`, pip y PyPI.
- «Desde cero» en un clon limpio.

### Fase 8 · Portada, síntesis y evaluación
- Tres figuras con datos de `trm-api`:
  - la suite por nivel y tiempo;
  - cobertura frente a mutantes muertos;
  - el camino de una petición en la prueba, con los dobles (fuente contada, base en memoria, hoy fijo).
- E1–E8, el reto, el quiz y las preguntas al vault.

### Fase 9 · Cierre
- Las citas pasan por la cadena del 9: notas, verificador Opus, segunda lectura, registro y verificadores.
- El navegador a 375 px.
- Los commits.

## Fuera de este capítulo
- La CI, el umbral de cobertura y la batería en GitHub Actions (capítulo 12).
- El contenedor (capítulo 11).
- Las pruebas del modelo de ML (capítulo 13).
- E2E contra el servicio desplegado (capítulo 12, si se decide entonces).

## Modelos y agentes
- Prototipos y redacción: la sesión maestra.
- Verificación de citas: Opus en contexto limpio, dos lecturas.
- Revisión de metadatos de la tanda 11: un verificador independiente antes de importar.

## Verificación
- **Salidas:** ninguna se muestra sin haberla ejecutado; las versiones van fijadas y fechadas.
- **Citas:** cada `<Cita>` tiene su fila en el registro y su pasaje leído, y la lectura independiente no deja ningún «no-respalda».
- **Afirmaciones:** las de la línea base quedan en un estado final.
- **Pruebas:** las de `trm-api` en `cap-10` pasan sin red, en orden aleatorio y en un clon limpio; el guion de mutantes da 14 de 15 muertos y explica el equivalente.
- **Taller del Corte II:** B8, C6 y la Parte D tienen dónde aprenderse en el capítulo.
- **Ejercicios:** contestados con la estrategia de la opción más larga, no deben aprobarse.
