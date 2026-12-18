# Plan de mejora del contenido del capítulo 11 — borrador para aprobación

> Escrito el 2026-12-15 por la sesión maestra. Se apoya en:
> - la línea base del vault (etiqueta `linea-base-c11`, carpeta `Capítulos/Línea base c11/`);
> - D10: el caso conductor es `trm-api`;
> - los capítulos 1 a 10 ya reescritos.
>
> Archivo: `11_Python_para_APIS_IA_Contenedores_y_Docker.html`, en la rama `claude/course-content-improvement-9d5a81`.

## Contexto

### Qué le prometen los capítulos anteriores
- **El 10**, en su «Puente al capítulo 11»: `trm-api` entra en un contenedor, «que fija el sistema, Python y cada paquete instalado. La suite de este capítulo, con `test_entorno.py` incluido, corre adentro».
- **El 1** solo da el criterio de cuándo un entorno no basta, y deja presentado el *digest*.
- **El 5** explicó `--host 0.0.0.0` y `--workers`. Reproduce el `CMD` de la semana 11 con `app.main:app`, que no es el de `trm-api`.
- **El 8 y el 9:** el servicio no arranca con una configuración inválida ni con la base sin migrar.
- **`DISENO.md`, `cap-11`:** «Dockerfile multietapa, usuario no root, `HEALTHCHECK`»; prueba: «la imagen arranca».

### Qué pide el syllabus
- **Resultado de aprendizaje:** «Empaquetar la aplicación y sus dependencias en una imagen reproducible».
- **Teoría:** «Del entorno virtual al contenedor. Contenedores frente a máquinas virtuales. Estructura del Dockerfile. Imagen base python:3.14.10-slim-bookworm. Construcción multietapa».
- **Práctica:** «Escribir el Dockerfile, construir la imagen y comprobar que la API se comporta igual dentro del contenedor».
- **Autónomo:** «Contenerizar el proyecto y verificar la equivalencia con el entorno local».

### Qué evalúa ya lo publicado
- **Taller del Corte II, B9 y C9 (9 puntos):** multietapa con la base fijada, `.dockerignore`, usuario no root, `HEALTHCHECK`, `CMD` con `--host 0.0.0.0` y sin `--reload`, imagen sin `.env` ni base de datos, y que responda desde el anfitrión.
- **La demo del Taller:** `GET /polizas` tras `docker restart` y tras borrar el contenedor y levantar otro. «Lo que pase con los datos en cada caso, tienen que poder explicarlo».
- **Proyecto integrador, criterio 13 (7 %):** Docker, despliegue y CI; pide también `docker-compose.yml`.

### Lo que se conserva
El capítulo se revisó con Docker real en septiembre, y se nota: casi toda su mecánica se sostuvo al volver a ejecutarla. Se conserva, sobre `trm-api`:
- la forma exec frente a la forma shell (`docker stop`: 0,32 s frente a 10,1 s) y el `CMD` con `sh -c "… && exec …"`;
- el código propiedad de root y de solo lectura para el usuario del servicio;
- los patrones de `.dockerignore` anclados a la raíz y la auditoría del contexto;
- el secreto que sobrevive en una capa aunque se borre;
- que el multietapa no adelgaza por sí solo;
- la diferencia entre guardar una imagen y reconstruirla;
- las comillas de `--env-file`, el volumen para SQLite y el sondeo que tiene que leer `PORT`.

## Lo que encontró la línea base

| Medida | Valor |
|---|---|
| Secciones / figuras / ejercicios | 12 / 5 / 8 |
| Menciones de `trm-api` o la TRM | 0 |
| Afirmaciones inventariadas | 139 |
| Contradichas / dudosas / sostenidas | 23 / 34 / 82 |
| Citas con fuente y fecha | 0 (once enlaces al final) |

El ejemplo se construyó y se ejecutó tal como está publicado, y funciona. Un refutador independiente revisó las 70 críticas con comprobaciones propias: cambió 31, casi todas a favor del capítulo, y encontró 8 problemas nuevos.

### Lo más grave
1. **El caso no es el del curso.** El capítulo empieza `regresion-api`, con coeficientes inventados. No menciona la TRM ni `trm-api`, y no cumple la promesa del 10: dice que las pruebas no corren en la imagen.
2. **Su comprobación no tiene qué encontrar.** La práctica de la semana es «comprobar que la API se comporta igual», y el ejemplo no tiene reloj, ni base, ni fuente externa: solo saldría distinto con una imagen vieja. Con `trm-api`, el mismo método encuentra un error real (punto 1 de «Lo que se comprobó»).
3. **Promete más de lo que la imagen da.** «La imagen es la máquina», «reproducir exactamente», «indistinguible en producción». Lo contradicen las ejecuciones y, en parte, el propio capítulo.
4. **Versiones de otro curso:** fastapi 0.111.0 (mayo de 2024), uvicorn 0.30.1, pydantic 2.13.5 y un ejemplo con numpy 1.26.4, que no tiene wheel para Python 3.14.
5. **Cifras de otra imagen.** El ejemplo se midió con Python 3.11.9 y no se volvió a medir al pasar a la 3.14.10: 246 MB, no 260; 232 sin compilador, no 235; 1669 archivos `.pyc`, no 2000. La figura central (1400, 750, 420 y 450 MB) es una estimación que acierta en las tres barras comprobadas, pero de un proyecto que el capítulo no muestra.
6. **Instala un compilador que no usa.** El Dockerfile recomendado lleva `build-essential` y un comentario que dice que no hace falta.
7. **Datos falsos puntuales:**
   - el cliente no envía toda la carpeta: el constructor pide solo lo que se copia (191 MB con `COPY . .`, 814 bytes con `COPY src`);
   - `slim` y los venv de Python 3.14 no traen `setuptools`;
   - el BLAS de NumPy viaja en su wheel, no lo fija la imagen;
   - con las opciones por defecto, el contenedor comparte los usuarios con el anfitrión: root adentro es root para el núcleo. Es la mejor razón para usar `USER`, y el capítulo da por hecho que cada contenedor tiene los suyos;
   - el 12 no publica imágenes desde la CI, como anuncia el cierre.
8. **Evaluación:** ocho ejercicios en impersonal, sin entregable ni quiz, y once enlaces sin versión ni fecha que ninguna frase cita.

### Lo que se comprobó para el plan
Con un prototipo de `trm-api` `cap-11`, Docker 29.8.2 en un Mac arm64, el 14 y el 15 de diciembre de 2026. Las salidas están en `Vault/Capítulos/Línea base c11/ejecuciones/e2/`.

**1. El contenedor vive en otro día.** A las 11:43 p. m. de Colombia, `GET /trm/ultima` dio:

| Dónde | TRM | Vigencia |
|---|---|---|
| En el portátil | 3507,07 | 12 al 14 de diciembre |
| En el contenedor | 3502,50 | 15 de diciembre |

El contenedor corre en UTC y `hoy()` usa `date.today()`: desde las 7 p. m. de Colombia, para él ya es mañana. También afecta a la caché del 9, que decide con «antes de hoy». De nueve peticiones comparadas, esa fue la única distinta; con `TZ=America/Bogota`, ninguna.

**2. La suite corre adentro.** Las 142 pruebas pasan en la imagen, en arm64 y en amd64 (emulado).

**3. Tamaños medidos** (suma de `docker history`):

| Imagen | Tamaño |
|---|---|
| Una etapa, con todo `requirements.txt` | 418 MB |
| Etapa de pruebas | 419 MB |
| Etapa del servicio | 303 MB (84 MB comprimida) |

Lo que adelgaza no es quitar un compilador, sino no llevar pytest, mypy ni Hypothesis.

**4. La etiqueta completa también se mueve.** `python:3.14.10-slim-bookworm` pasó del digest `3fe1a0b6…` al `e60ad028…` el 24 de noviembre, con los mismos 99 paquetes de Debian. Desde que salió la 3.14.11 pasa lo contrario: según las preguntas frecuentes de `docker-library`, una versión de parche reemplazada ya no se vuelve a construir, así que esa etiqueta no recibirá más arreglos.

**5. `requirements.txt` no fija todo.** Nombra 8 paquetes de ejecución y se instalan 25. Resuelto el 8 y el 15 de diciembre, cambió uno (`idna`, de 3.21 a 3.22).

**6. Un lock tiene que servir en las dos arquitecturas.**
- El `pylock.toml` que hace `pip lock` en arm64 no se instala en amd64.
- El `requirements.lock` de `uv pip compile --universal --generate-hashes`, sí.

**7. Los números.** Con la historia completa de la TRM, el Mac, el contenedor arm64 y el contenedor amd64 dan los mismos rendimientos, el mismo cuantil y la misma desviación. Un producto punto difiere en los últimos bits. El VaR al centavo no cambia.

**8. Caché y contexto.**
- Tras cambiar un archivo de `src/`, reconstruir tarda 1,2 s con el orden correcto y 11,2 s con `COPY . .` antes de instalar.
- El contexto pasa de 191 MB a 1 MB con `.dockerignore`.

## Decisiones que necesita el docente

### C11-A (D10) · ¿Con qué caso?
- **Recomendado:** `trm-api` `cap-11`, como prometen el 10 y `DISENO.md`.
- **Alternativa:** `regresion-api`, con las versiones al día. Deja la práctica sin nada que encontrar.

### C11-B · ¿Cuál es el eje?
- **Recomendado:** «¿qué fija la imagen y qué no?». El recorrido:
  1. del entorno al contenedor, y qué queda fuera (el núcleo);
  2. el primer Dockerfile y la suite adentro;
  3. capas, caché y contexto;
  4. multietapa y usuario sin privilegios;
  5. arrancar, sondear, detener, y dónde quedan los datos;
  6. ¿se comporta igual?: la comparación que encuentra la zona horaria;
  7. ¿es reproducible?: etiqueta, digest, lock, arquitectura.

  Se quita la historia (namespaces, jails, 2013): es correcta, pero no ayuda a ninguna decisión.
- **Alternativa:** el temario del heredado, corregido.

### C11-C · ¿Cómo queda el Dockerfile?
- **Recomendado:** tres etapas sobre la misma base, sin compilador: `constructor` (el venv), `pruebas` (agrega las herramientas y la suite) y `servicio` (la última, la que se entrega). `docker build --target pruebas` y `docker run` corren las 142 pruebas.
- **Alternativa:** dos etapas, y la suite solo en local. No cumple la promesa del 10.

### C11-D · ¿Cómo se fijan las dependencias?
- **Recomendado:**
  - `requirements.txt` con lo que el servicio necesita;
  - `requirements-dev.txt` con `-r requirements.txt` y las herramientas. `test_entorno.py` lee los dos;
  - `requirements.lock`, con las transitivas y sus hashes, que es lo que instala la imagen. Se genera con `uv`; para instalarlo basta `pip`.

  Consecuencia: «Desde cero» y la CI del 12 pasan a instalar `requirements-dev.txt`.
- **Alternativa:** un solo `requirements.txt`, como hasta hoy: 115 MB más en la imagen y las transitivas sueltas.

### C11-E · ¿Dónde se arregla la zona horaria?
- **Recomendado:** en el código. `hoy()` pregunta la fecha en `America/Bogota` con `zoneinfo`, y una prueba lo comprueba con la hora fija. La fecha de la TRM es la de Colombia, corra donde corra. En Windows `zoneinfo` necesita el paquete `tzdata`, que entra en `requirements.txt`.
- **Alternativa:** `ENV TZ=America/Bogota` en el Dockerfile. Una línea, pero el error vuelve en cualquier servidor sin esa variable.

  El capítulo muestra las dos, y por qué queda la primera.

### C11-F · ¿Quién migra la base?
- **Recomendado:** el `CMD`: `alembic upgrade head && exec uvicorn …`, con `${PORT:-8000}`. El mismo Dockerfile serviría en Render, que define `PORT`. Se avisa, como criterio del docente, que con varias instancias a la vez la migración va aparte: la documentación de Alembic no dice nada de ese caso.
- **Alternativa:** un `docker run … alembic upgrade head` antes de cada despliegue.

### C11-G · ¿Y los datos?
- **Recomendado:** la demo del Taller con una exposición: sobrevive a `docker restart`, se pierde con `docker rm`, y con un volumen en `/datos` se conserva. Se incluye el error de un volumen que ya tenía archivos de root.
- **Alternativa:** solo mencionarlo, como hoy.

### C11-H · ¿Etiqueta o digest?
- **Recomendado:** las dos: `python:3.14.10-slim-bookworm@sha256:e60ad028…`, que es el índice de todas las arquitecturas. Con su costo dicho: no recibe parches hasta que alguien lo suba. Sigue 3.14.10 (D11), aunque ya existe la 3.14.11. Debian 12 está en soporte de largo plazo hasta el 30 de junio de 2028.
- **Alternativa:** solo la etiqueta, y el digest como recuadro.

### C11-I · ¿Compose?
- **Recomendado:** un recuadro con un `compose.yaml` mínimo de `trm-api` (imagen, puerto, volumen), porque el proyecto integrador lo pide. Probado.
- **Alternativa:** dejarlo fuera.

### C11-J · ¿Seguridad?
- **Recomendado:** lo que se puede demostrar aquí: usuario sin privilegios, secretos fuera de las capas, y `--read-only --cap-drop ALL` (probado con `trm-api`). El escaneo de vulnerabilidades, en una frase con su fuente.
- **Alternativa:** la lista de buenas prácticas del heredado.

### C11-K · ¿Evaluación y ejercicios?
- **Recomendado:**
  - E1–E8 con entregable sobre `trm-api`, y un reto: C9 y la demo de los datos en miniatura, con las salidas como evidencia;
  - un quiz de 5. Ninguna respuesta correcta es la única opción más larga, y se comprueba con `opcion_larga.py`;
  - 7 preguntas de sustentación al vault, tuteadas;
  - el autónomo del syllabus, como insumo de B9, C9 y el criterio 13, sin fecha ni peso en el HTML.
- **Alternativa:** los ocho ejercicios actuales, tuteados.

### C11-L · ¿Qué fuentes? (tanda 12 en Zotero)
Todas con identificador verificado; nada de memoria:
- **Docker Docs:** referencia del Dockerfile, buenas prácticas, contexto, caché, multietapa, secretos, multiplataforma, volúmenes, límites de recursos, `docker container stop`, Compose (`env_file`);
- **Debian:** versión y soporte de bookworm;
- **Python:** `zoneinfo` y `datetime.date.today`;
- **uv:** `uv pip compile`;
- **pip:** `pip lock`;
- **FastAPI:** «FastAPI in Containers - Docker»;
- **Render:** Docker y la variable `PORT`;
- **man7.org:** namespaces y cgroups;
- **docker-library:** README de `official-images` y preguntas frecuentes (cuándo se reconstruye una etiqueta);
- **Artículos de acceso abierto:** Nüst et al. (2020), «Ten simple rules for writing Dockerfiles for reproducible data science», y Boettiger (2015), en su versión de arXiv. Las dos se leyeron en abierto.

Ya están en Zotero: `docker-doc-overview`, `docker-doc-pull`, `docker-hub-python`, `docker-what-container`, `owasp-docker`, `python-doc-venv`, `uvicorn-doc-settings`, `pip-doc-repeatable` y `pip-doc-secure-installs`.

### C11-M · ¿Entra aquí el arreglo de las cabeceras de código?
- **Recomendado:** sí. Fusionar en esta rama `refs/heads/claude/happy-colden-445614` (commit `16ab6b9`) antes de montar el 11. Arregla los botones «Mostrar» que quedan fuera de la pantalla a 375 px, y `montar.py` lo aplicará en adelante. Repetí la fusión de prueba y no tiene conflictos. Después de fusionar volvería a revisar los capítulos 1, 9 y 10 a 375 px.
- **Alternativa:** dejarlo en su propia PR y montar el 11 sin el arreglo.

## Fases

### Fase 0 · Preparación
- La fusión de C11-M, si se aprueba.
- El kit de la reescritura se copia al vault apenas monte.

### Fase 1 · Fuentes
- Tanda 12 (C11-L), con un verificador de metadatos antes de importar.

### Fase 2 · `trm-api` `cap-11`
- `Dockerfile`, `.dockerignore` (todo fuera salvo lo que se nombra), `compose.yaml`.
- `requirements.txt`, `requirements-dev.txt` y `requirements.lock`; `test_entorno.py` al día.
- `hoy()` en la fecha de Colombia, con su prueba.
- `scripts/comparar.py`: las mismas peticiones contra dos direcciones, y qué difiere.
- README («Desde cero», y con Docker) y `DISENO.md` al día.
- La suite, en local y en la imagen, en arm64 y amd64. Etiqueta `cap-11`.

### Fase 3 · Del entorno al contenedor
- Qué fija cada herramienta (retoma la figura del 1) y contenedor frente a máquina virtual, sin cifras inventadas.

### Fase 4 · El Dockerfile
- El primero, de una etapa, con la suite adentro. Instrucciones, capas, caché y contexto, medidos.
- Multietapa, usuario y sondeo.

### Fase 5 · El contenedor en marcha
- Puerto, migraciones, configuración inválida, `docker stop`, datos y volumen.

### Fase 6 · ¿Igual y reproducible?
- La comparación, la zona horaria y su arreglo.
- Etiqueta, digest, lock, arquitectura y últimos bits.

### Fase 7 · Portada, síntesis y evaluación
- Tres figuras con datos de `trm-api`:
  - las tres etapas y sus tamaños;
  - las capas de la imagen del servicio;
  - la ventana de cinco horas en que el contenedor y Colombia no están en el mismo día.
- E1–E8, el reto, el quiz y las preguntas al vault.

### Fase 8 · Ajustes en otros capítulos
- El 5: el `CMD` que muestra como «semana 11» pasa a ser el de `trm-api`.
- El 10: «Desde cero» y el recuadro sobre `requirements.txt`, si se aprueba C11-D.

### Fase 9 · Cierre
- Las citas pasan por la cadena del 10: notas, verificador Opus, segunda lectura, registro y verificadores.
- El navegador a 375 px. Los commits.

## Fuera de este capítulo
- La CI, el registro de imágenes y el despliegue (capítulo 12). En el plan gratis de Render no hay disco persistente y una base SQLite se pierde en cada despliegue o reinicio: qué se hace con eso se decide en el 12.
- La presentación del 11 (`diapositivas/`), que sigue al capítulo publicado: habrá que rehacerla después.
- **La rúbrica del proyecto pide «Imagen final < 200 MB».** La imagen de `trm-api`, sin ML, mide 303 MB en disco y 84 MB comprimida. Propongo aclarar en el proyecto que se mide la descarga comprimida; es un cambio de la evaluación y lo decide el docente.

## Modelos y agentes
- Prototipos y redacción: la sesión maestra.
- Verificación de citas: Opus en contexto limpio, dos lecturas.
- Revisión de metadatos de la tanda 12: un verificador independiente antes de importar.

## Verificación
- **Salidas:** ninguna se muestra sin haberla ejecutado; las versiones van fijadas y fechadas, y los tiempos y tamaños, congelados en archivos.
- **Docker:** nombres propios de la sesión, y al terminar se borran solo las imágenes, los contenedores y los volúmenes creados aquí.
- **Citas:** cada `<Cita>` tiene su fila en el registro y su pasaje leído, y la lectura independiente no deja ningún «no-respalda».
- **Afirmaciones:** las de la línea base quedan en un estado final.
- **Taller del Corte II:** B9, C9 y la demo de los datos tienen dónde aprenderse en el capítulo.
- **Ejercicios:** contestados con la estrategia de la opción más larga, no deben aprobarse.
