---
modulo: ../../11_Python_para_APIS_IA_Contenedores_y_Docker.html
agenda: si
duracion: 90
---

<!--
  Semana 11 · Contenedores y Docker. Rehecha desde cero el 2026-12-21 sobre el capítulo reescrito
  (trm-api en la etiqueta cap-11). 90 minutos de exposición, decisión del docente; la práctica de
  las secciones 3 a 7 y el reto de la sección 6 van con el tiempo restante de la sesión.

  El arco:
  · La pregunta: mismo código y mismos paquetes, ¿por qué el contenedor respondió otra cifra?
    En general: ¿qué fija una imagen, qué no, y cómo se comprueba?
  · Lo que hace falta: qué es un contenedor y qué fija (2), escribir la receta (3), ordenar las
    capas y decidir qué entra (4), separar etapas y quitar privilegios (5), ponerlo en marcha y
    guardar los datos (6), comparar respuestas (7) y saber qué se puede repetir mañana (8).
  · La respuesta, en el cierre: la imagen fija los archivos; la hora, el procesador, el núcleo y
    los datos los pone la máquina. El contenedor vivía en UTC y ya era mañana; se arregla en el
    código y lo vigila una prueba.

  Quedan en el material: el guion buscar_en_capas.py (§4), los tres archivos de requisitos y la
  prueba del lock (§5), --env-file con comillas en detalle, Compose, solo lectura y capacidades
  (§6), el guion comparar.py completo (§7), las ordenaciones y emparejamientos interactivos y la
  lista de referencias.
-->

## Mismo código y mismos paquetes: ¿por qué el contenedor dio 3502,50 y el portátil 3507,07? {.gancho etiqueta="La pregunta de hoy" fuente="Capítulo 11, §1: las mismas peticiones a trm-api, el 14 de diciembre de 2026"}

Nueve peticiones a `trm-api`, en un portátil y en un contenedor dentro de él. Ocho coincidieron. Las 142 pruebas pasaban en los dos.

???
La cifra que difiere es la de `GET /trm/ultima`, en pesos. Leer la historia y pedir hipótesis rápidas: «la red», «la base», «los decimales», «otra versión». Anotarlas en el tablero; la sección 7 las pone a prueba y el cierre vuelve a ellas. No adelantar la respuesta.

Transición: antes de explicar la diferencia hay que saber qué es un contenedor y qué lleva dentro.

# Del entorno al contenedor {seccion=contenedor}

> El entorno virtual aísla los paquetes. ¿Y lo que hay debajo?

???
Unos 9 minutos.

Transición: mirarlo con un guion de quince líneas.

## Con el mismo `requirements.txt`, casi todo lo de debajo cambia {.denso fuente="Capítulo 11, §2: salida de entorno.py en el portátil y en la imagen de trm-api"}

| `entorno.py` | El portátil | El contenedor |
|---|---|---|
| Sistema | Darwin 27.2.0 | Linux 7.2.12-orbstack |
| Procesador | arm64 | aarch64 |
| Python | 3.14.4 | 3.14.10 |
| Biblioteca C | la de macOS | glibc 2.36 |
| SQLite | 3.53.0 | 3.40.1 |
| OpenSSL | 3.6.2 | 3.0.22 |
| Zona horaria | -05 | UTC |
| Proceso y usuario | 44169, 501 | 1, 1001 |

???
Tabla resumida de la salida: el nombre del núcleo del contenedor va recortado. `arm64` y `aarch64` son dos nombres del mismo tipo de procesador. Un entorno virtual se crea sobre una instalación de Python que ya existe y solo aísla los paquetes. En vivo: `docker run --rm -i trm-api:cap-11 python - < entorno.py`.

Transición: una de esas filas sirve para preguntar.

## Mismos paquetes, SQLite 3.53.0 aquí y 3.40.1 allá. ¿Qué le dice eso? {.pregunta tipo=E7 fuente="Capítulo 11, §2: salida de entorno.py"}

- Que requirements.txt tiene un error: le falta la línea sqlite3==3.53.0
- Que el contenedor instaló una versión vieja y hay que correr pip install --upgrade
- Que SQLite no es un paquete de pip: llega con el sistema o con Python
- Que las dos salidas no se pueden comparar, porque una es de macOS y la otra de Linux

::: respuesta
**Que SQLite no es un paquete de pip.** `sqlite3` usa la biblioteca que encontró el Python instalado. La imagen sí la fija.
:::

???
Pedir voto antes de revelar. La idea que hay que dejar: `requirements.txt` solo alcanza a los paquetes de Python.

Transición: entonces, ¿qué es esa cosa que trae su propio SQLite?

## Un contenedor es un proceso aislado; no arranca otro núcleo {fuente="Docker (s. f.-p), «What is a container?»; Linux man-pages project (s. f.-a) y (s. f.-b), «DESCRIPTION»"}

::: tarjetas {columnas=3}
### Imagen
Los archivos del sistema, Python, las dependencias, el código y el comando. Ya construida, no cambia. De una salen muchos contenedores.
### Contenedor
Un proceso corriente, con su sistema de archivos, sus procesos y su red. En Linux lo aíslan los *namespaces*; los *cgroups* limitan y miden cuánto usa.
### Máquina virtual
Arranca un sistema operativo completo, con su núcleo. Aísla más; el contenedor comparte el núcleo y arranca en más o menos un segundo.
:::

???
La imagen es a un contenedor lo que una clase a sus objetos. Preguntar: ¿cómo corre un contenedor de Linux en un Mac? Dentro de una máquina virtual pequeña con Linux, que Docker Desktop administra en macOS y en Windows. El capítulo se ejecutó con OrbStack: por eso el sistema dice `orbstack`, y ese número de núcleo no lo pone la imagen.

Transición: resumido en una tabla, lo que fija cada herramienta.

## La imagen fija más que el entorno virtual, pero no todo {fuente="Capítulo 11, §2: criterio del docente, a partir de entorno.py y las ejecuciones"}

| Lo que puede cambiar | `requirements.txt` | Imagen |
|---|---|---|
| Los paquetes que usted nombra | Sí | Sí |
| Los que esos arrastran | No, salvo con bloqueo | Los de esa imagen; la próxima, solo con bloqueo |
| La versión de Python | No | Sí |
| SQLite, OpenSSL, biblioteca C | No | Sí |
| Núcleo y procesador | No | No: los pone la máquina |
| Reloj, datos y datos.gov.co | No | No |

???
La segunda columna es el entorno virtual con `requirements.txt`. Las dos últimas filas son el tema de las secciones 7 y 8. La documentación de Docker lo dice sobre el procesador: empaquetar resuelve solo una parte del «en mi máquina funciona», porque el contenedor comparte el núcleo del anfitrión.

Transición: para fijar algo hay que escribir la receta.

# El primer Dockerfile {seccion=primero}

> ¿Cuántas líneas hacen falta para correr la suite en una máquina sin Python?

???
Unos 7 minutos.

Transición: seis.

## Seis líneas bastan para correr la suite dentro de una imagen {columnas=3:2 fuente="Docker (s. f.-h), «RUN» y «CMD»; capítulo 11, §3: ejecución con trm-api"}

```dockerfile Dockerfile.primero
FROM python:3.14.10-slim-bookworm
WORKDIR /srv/trm-api
COPY requirements.txt requirements-dev.txt ./
RUN pip install --no-cache-dir -r requirements-dev.txt
COPY . .
CMD ["python", "-m", "pytest"]
```

|||

- `FROM`: de qué imagen se parte
- `WORKDIR`: crea la carpeta y se para en ella
- `COPY`: trae archivos de su carpeta
- `RUN`: ejecuta **al construir** y guarda una capa
- `CMD`: **no ejecuta nada al construir**; anota qué correrá el contenedor

???
Construir da una imagen y correrla da un contenedor: `docker build -f Dockerfile.primero -t trm-api:primero .` y `docker run --rm trm-api:primero`. Salieron 147 pruebas pasadas: las 142 del capítulo 10 y cinco de esta semana. `--rm` borra el contenedor al terminar.

Transición: ¿qué pasa si se le pide otra cosa?

## Usted corre `docker run --rm trm-api:primero python --version`. ¿Qué pasa? {.pregunta tipo=E2}

- Corre la suite y después imprime la versión de Python
- Imprime Python 3.14.10 y no corre la suite
- Falla, porque la imagen solo puede correr su CMD
- Imprime la versión de Python instalada en su máquina

::: respuesta
**Imprime Python 3.14.10 y no corre la suite.** Lo que va después del nombre de la imagen reemplaza el `CMD`. Sirve para mirar una imagen sin cambiarla.
:::

???
Ejemplo para probar en vivo: `docker run --rm trm-api:primero ls`. Solo vale el último `CMD`.

Transición: falta justificar la primera línea, la base.

## La base es `slim`: menos peso, a cambio de no traer con qué compilar {fuente="Docker (s. f.-m), «python:<version>-slim»; Debian (s. f.), «Debian Long Term Support»; capítulo 11, §3"}

- `3.14.10-slim-bookworm`: Python 3.14.10 sobre Debian 12
- `slim` trae solo lo mínimo para Python; con ella puede fallar `pip install` de un paquete que haya que compilar
- Los 26 paquetes del servicio tienen *rueda* para Linux arm64 y amd64: no hace falta compilador
- Debian 12 está en soporte de largo plazo desde el 11 de junio de 2026, hasta el 30 de junio de 2028

???
La documentación de la imagen recomienda la variante completa, salvo que el espacio sea una restricción y la máquina solo tenga esa imagen; el curso usa `slim` porque la imagen viaja a un servidor. Nombrar la versión de Debian ayuda si se instalan paquetes del sistema. Un proyecto que empiece en 2028 debería partir de otra base.

Transición: la receta funciona; ahora, cuánto se demora en repetirla.

# Capas, caché y contexto {seccion=capas}

> Cambió una línea de código. ¿Por qué habría que instalar otra vez todos los paquetes?

???
Unos 11 minutos.

Transición: porque depende del orden de las líneas.

## Copiar los requisitos antes que el código: 1,2 s en vez de 13,4 s {columnas=1:1 fuente="Docker (s. f.-a), «General rules»; capítulo 11, §4: ejecución del 2026-12-15"}

| Orden | Reconstruir tras cambiar `src/app.py` |
|---|---|
| Requisitos, `pip install` y después el código | 1,2 s |
| Todo el repositorio y después `pip install` | 13,4 s |

|||

- Cada instrucción intenta reusar su capa anterior
- `COPY` mira si cambió algún archivo; `RUN`, solo el texto del comando
- Cuando una capa no sirve, tampoco las que siguen

???
La regla: de lo que menos cambia a lo que más cambia. Consecuencia menos cómoda: si no cambian ni el texto de un `RUN` ni nada anterior, la capa se reusa aunque haya versiones nuevas en internet. Para empezar de cero: `docker build --no-cache`.

Transición: probar la regla antes de seguir.

## Todo está en caché. ¿Desde qué línea se repite la construcción en cada cambio? {.pregunta tipo=E1 columnas=3:2}

```dockerfile
FROM python:3.14.10-slim-bookworm
WORKDIR /srv/trm-api
COPY requirements.txt requirements-dev.txt ./
RUN pip install --no-cache-dir -r requirements-dev.txt
COPY . .
CMD ["python", "-m", "pytest"]
```

|||

- **A.** Cambia la versión de numpy en `requirements.txt`
- **B.** Sale una versión nueva de `idna` en PyPI

::: respuesta
**A, desde la línea 3; B, no repite nada.** `COPY` mira los archivos que copia; `RUN`, solo su texto. Ninguna mira PyPI.
:::

???
Si sobra tiempo, los otros casos de la traza del material: cambiar `src/app.py` (línea 5), la etiqueta de `FROM` (línea 1) o quitar `--no-cache-dir` (línea 4).

Transición: el orden decide cuánto se espera; falta decidir qué entra.

## El `.dockerignore` de `trm-api` excluye todo y nombra lo que entra {columnas=1:1 fuente="Docker (s. f.-b), «Negating matches»; capítulo 11, §4: ejecución del 2026-12-15"}

```text .dockerignore
*
!requirements.txt
!requirements-dev.txt
!requirements.lock
!pyproject.toml
!alembic.ini
!.env.example
!migraciones
!src
!tests
**/__pycache__
**/*.db
```

|||

| `COPY . .` | Contexto enviado |
|---|---|
| Sin `.dockerignore` | 193,24 MB |
| Con él | 1,07 MB |

193,24 MB: una copia de `trm-api` con su entorno virtual adentro. Sin él, entran el `.env`, `trm.db`, `.git` y un entorno de otro sistema.

???
El *contexto* es el punto de `docker build .`: lo que el constructor puede pedir. Las cifras son de una copia de `trm-api` con el entorno virtual adentro. Con esta lista, lo que se olvida queda afuera y la construcción o la suite lo avisan. Le pasó a `trm-api`: sin `!.env.example`, una prueba pasaba sin comprobar nada; ahora exige que el archivo exista. Se quitó el comentario inicial del archivo.

Transición: ¿y si el `.env` alcanza a entrar y se borra después?

## Borrar el `.env` en la línea siguiente no lo saca de la imagen {fuente="Docker (s. f.-c), «Build secrets»; capítulo 11, §4: ejecución"}

```shell {resaltar=4,10}
$ cat Dockerfile
FROM python:3.14.10-slim-bookworm
COPY .env .
RUN rm .env
$ docker build -t secreto .
$ docker run --rm secreto ls .env
ls: cannot access '.env': No such file or directory
$ docker save secreto -o secreto.tar
$ python3 buscar_en_capas.py secreto.tar .env
capa e5dd6c12f579 → TRM_TOKEN_SOCRATA=un-token-de-mentira
```

???
Antes de avanzar, pedir que predigan qué encuentra el guion. `RUN rm` agrega una capa que marca el archivo como borrado; la capa de `COPY` sigue debajo. `ARG` y `ENV` tampoco sirven: persisten en la imagen final. Para un secreto que haga falta al construir están los *secret mounts*. `trm-api` no necesita ninguno: su configuración llega al arrancar. El guion está en el material.

Transición: la imagen todavía lleva cosas que sobran.

# Varias etapas, sin privilegios {seccion=etapas}

> ¿Para atender peticiones hacen falta pytest, mypy y la suite?

???
Unos 14 minutos. `trm-api:primero` ocupa 419 MB y lleva las herramientas.

Transición: separar construir, probar y entregar.

## Un solo Dockerfile con varios `FROM`: cada uno empieza una etapa {fuente="Docker (s. f.-k), «Use multi-stage builds» y «Stop at a specific build stage»"}

```dockerfile Dockerfile (recortado) {resaltar=1,6,12-13}
FROM base AS constructor
RUN python -m venv /opt/venv
COPY requirements.lock .
RUN pip install --no-cache-dir --require-hashes -r requirements.lock

FROM constructor AS pruebas
COPY requirements.txt requirements-dev.txt ./
RUN pip install --no-cache-dir -r requirements-dev.txt
COPY . .
CMD ["python", "-m", "pytest", "-p", "no:cacheprovider"]

FROM base AS servicio
COPY --from=constructor /opt/venv /opt/venv
```

???
`base` es la etapa común, que va antes de estas tres: la imagen `slim` con su digest, las variables de entorno y el directorio. De `servicio` faltan el usuario, el código, el sondeo y el `CMD`. `docker build` construye la última etapa; con `--target pruebas` se detiene antes: `docker build --target pruebas -t trm-api:pruebas .`, donde pasan las 147 pruebas. `pip freeze` mostró que los 26 paquetes del servicio tienen la misma versión en las dos.

Transición: ya hay tres tamaños para comparar.

## `pruebas` pesa 423 MB y `servicio`, 305. ¿Qué la adelgaza? {.pregunta tipo=E7 fuente="Capítulo 11, §5: docker history sobre las imágenes de trm-api, arm64"}

La imagen de una sola etapa ocupaba 419 MB.

- Tener varias etapas: cada FROM comprime las capas de la anterior
- Partir de slim: las otras dos imágenes parten de la variante completa
- Borrar el compilador de C con el que se instaló NumPy en constructor
- No llevar las herramientas: pytest, mypy, Hypothesis y las demás

::: respuesta
**No llevar las herramientas.** Su capa pesa 116 MB: casi toda la diferencia. Las etapas no adelgazan por sí solas; permiten elegir qué no copiar.
:::

???
Si `servicio` partiera de `pruebas`, pesaría más que ella.

Transición: en el diagrama se ve de dónde sale cada etapa.

## `servicio` parte de `base`, no de `constructor`: las herramientas se quedan atrás {.plena fuente="Capítulo 11, figura 1: docker history, arm64"}

![Las etapas del Dockerfile de trm-api](recursos/m11/etapas-1.svg){alto=490}

???
Recorrer las flechas: de `base` salen `constructor` y `servicio`; `pruebas` sale de `constructor`. La única flecha punteada es el `COPY --from`.

Transición: y de los 305 MB, ¿qué es qué?

## Cuatro quintas partes de la imagen son el entorno virtual y Debian {fuente="Capítulo 11, figura 2: docker history sobre trm-api:cap-11, arm64"}

![Capas de la imagen del servicio, con su tamaño y cuándo cambian](recursos/m11/etapas-2.svg){alto=430}

???
Arriba está lo que cambia más a menudo: el código, 119 kB. `docker images` muestra otras cifras para la misma imagen: 390 MB de uso en disco, que son las capas más su copia comprimida, y 84 MB de contenido, más o menos lo que se descarga. Si alguien pide «una imagen de menos de tantos megas», preguntar cuál de las tres se mide.

Transición: el entorno virtual trae más paquetes de los que se nombraron.

## `requirements.txt` nombra 9 paquetes y llegan 26: el archivo de bloqueo los fija {.dato cifra="9 → 26" fuente="The pip developers (s. f.-b), «Forcing Hash-checking mode»; capítulo 11, §5"}

Los mismos requisitos, resueltos el 8 y el 15 de diciembre de 2026, dieron `idna` 3.21 y 3.22. `requirements.lock` fija los 26, con los hashes de sus archivos.

???
`--require-hashes` obliga a pip a comprobarlos. El lock lo genera `uv pip compile` con `--universal`, que intenta que un solo archivo sirva en todos los sistemas y arquitecturas; para instalarlo basta pip. `pip lock` es experimental y solo garantiza servir en la versión de Python y la plataforma donde se hizo: el de arm64 no se pudo instalar en amd64. Una prueba nueva avisa si se cambia `requirements.txt` y no se regenera el lock.

Transición: queda quién ejecuta todo esto.

## Sin decir nada, el servicio correría como root; `trm-api` usa el usuario 1001 {columnas=3:2 fuente="Docker (s. f.-d), «USER», y (s. f.-i), «Isolate containers with a user namespace»; Docker (s. f.-h), «USER»; capítulo 11, §5"}

```shell
$ docker run --rm trm-api:primero id
uid=0(root)
$ docker run --rm trm-api:cap-11 id
uid=1001(trm) gid=1001(trm) groups=1001(trm)
$ docker run --rm trm-api:cap-11 touch src/app.py
touch: cannot touch 'src/app.py': Permission denied
```

|||

- Por defecto, el 0 de adentro es el 0 de afuera
- `COPY` deja el código a nombre de root: el servicio lo lee y no lo reescribe
- En el proyecto, `trm` solo escribe en `/datos`

???
La línea `0 0 4294967295` de `/proc/self/uid_map` lo muestra: para el núcleo es el mismo usuario 0, aunque Docker le quite parte de sus poderes. El identificador va escrito porque el automático es el siguiente libre. Para comprobar lo que no está: en la imagen no hay `.env`, bases, pruebas ni pytest; es parte de lo que revisa el criterio C9 del Taller del Corte II. La primera salida va recortada a lo que cita el capítulo.

Transición: la imagen está lista; ahora, en marcha.

# El contenedor en marcha {seccion=marcha}

> El contenedor arranca. ¿Se puede llamar, se detiene bien y conserva lo que escribe?

???
Unos 18 minutos. Se llama con `docker run -d --name trm -p 127.0.0.1:8000:8000 trm-api:cap-11`.

Transición: en ese arranque pasan cuatro cosas.

## Al arrancar se publica el puerto, se migra, se sondea y se registra {fuente="Docker (s. f.-h) y (s. f.-l), «Publishing ports»; Ramírez (s. f.), «Previous Steps Before Starting and Containers»"}

::: flujo
1. **Puerto** — `-p 127.0.0.1:8000:8000` lo publica; `EXPOSE` solo documenta. Sin `127.0.0.1`, queda abierto a la red
2. **Migraciones** — El `CMD` corre `alembic upgrade head` antes de uvicorn
3. **Sondeo** — `HEALTHCHECK` pregunta a `/health`: de `starting` a `healthy`
4. **Registro** — Lo que el servicio imprime sale por `docker logs`
:::

???
El sondeo usa Python porque `slim` no trae `curl`. Docker solo lo informa: con `--restart always`, un contenedor `unhealthy` siguió corriendo y no se reinició. Con varios contenedores iguales, la guía de FastAPI sugiere que las migraciones las haga uno aparte. En vivo: `docker logs trm` y `docker ps`.

Transición: un Dockerfile ajeno que arranca y no contesta.

## Arranca, pero `curl` responde `Empty reply`. ¿Qué línea lo causa? {.pregunta tipo=E3 columnas=3:2 .denso fuente="Christie (s. f.), «Socket Binding»"}

```dockerfile
FROM python:3.14.10-slim-bookworm
WORKDIR /srv/polizas-api
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY src ./src
RUN useradd --uid 1001 polizas
USER polizas
EXPOSE 8000
CMD ["uvicorn", "app:app", "--app-dir", "src", "--port", "8000"]
```

|||

Se levantó con `-p 127.0.0.1:8000:8000`.

- Error de dirección: uvicorn escucha solo en 127.0.0.1, el del contenedor
- Error de puerto: EXPOSE abre el 8000 dentro y falta abrirlo afuera
- Error de permisos: un usuario sin privilegios no puede abrir el puerto 8000
- Error de orden: CMD va antes de EXPOSE para que el puerto exista al arrancar

::: respuesta
**La línea 9: dirección.** Falta `--host 0.0.0.0`.
:::

???
El contenedor se levantó con `-p 127.0.0.1:8000:8000`. El contenedor tiene su propia red y su `127.0.0.1` es él mismo; lo que llega por el puerto publicado entra por otra interfaz, donde nadie escucha. Un `curl` dentro del contenedor no detecta este error: por eso el criterio B9 del Taller pide que `/health` responda desde el anfitrión.

Transición: la misma imagen, con otra configuración.

## La configuración entra al arrancar, sin reconstruir, y se sigue validando {columnas=3:2 fuente="Docker (s. f.-f), «Set environment variables»; Render (s. f.), «Port binding»; capítulo 11, §6"}

```shell
$ docker run --name trm -e TRM_NIVEL_VAR=1.5 \
    trm-api:cap-11
…
$ docker inspect trm --format \
    '{{.State.Status}}, salió con {{.State.ExitCode}}'
exited, salió con 1
```

|||

- El error es de `Settings`: el nivel debe ser menor que 1
- `DATABASE_URL` y `PORT` van sin el prefijo `TRM_`
- Con `--env-file`, las comillas quedan **dentro** del valor

???
Los comandos se partieron con `\` y se omitió el mensaje de Pydantic. La trampa de las comillas: `TRM_NIVEL_VAR="0.99"` falla con `--env-file` y funciona como `.env` leído por pydantic-settings. En un archivo que lean los dos, sin comillas. Render recomienda escuchar en `PORT`, que por defecto es 10000; se usa en el capítulo 12.

Transición: arrancar es la mitad; falta detener.

## Sin `exec`, `docker stop` tarda 10 segundos y el contenedor sale con 137 {columnas=1:1 .arriba fuente="Docker (s. f.-g), «Description»; Ramírez (s. f.), «Use CMD - Exec Form»; capítulo 11, §6"}

```shell Con exec
$ time docker stop trm
trm
real 0.44 s
$ docker inspect trm \
    --format 'salió con {{.State.ExitCode}}'
salió con 0
```

|||

```shell Sin exec
$ time docker stop trm
trm
real 10.14 s
$ docker inspect trm \
    --format 'salió con {{.State.ExitCode}}'
salió con 137
```

> El proceso 1 debe ser uvicorn: así recibe `SIGTERM` y cierra en orden.

???
`docker stop` envía `SIGTERM` al proceso principal y, pasado un plazo, `SIGKILL`. Sin `exec`, el proceso 1 es `sh`, que no le pasó la señal a uvicorn. El `CMD` de `trm-api` es una lista que empieza con `sh -c`, porque hacen falta dos comandos y una variable; por eso el `exec` va adentro: `alembic upgrade head && exec uvicorn …`.

Transición: detener no es borrar. ¿Qué pasa con los datos?

## Crea una póliza, borra el contenedor y levanta otro sin volumen. ¿Qué devuelve la lista? {.pregunta tipo=E2}

- La póliza: la base quedó guardada en la imagen al crearla
- Un error 500, porque la base quedó bloqueada por el otro contenedor
- Una lista vacía: la póliza estaba en la capa del contenedor borrado
- La póliza, pero solo si antes corrió docker restart

::: respuesta
**Una lista vacía.** Lo que el servicio escribe va a la capa de ese contenedor y se borra con él. La imagen no cambia.
:::

???
Es la pregunta de la demo del Taller del Corte II. `docker restart` detiene y arranca el mismo contenedor, con su capa: la póliza seguiría.

Transición: para que sobreviva, hay que sacarla del contenedor.

## Con `-v trm-datos:/datos`, la exposición sobrevive al contenedor {columnas=3:2 fuente="Docker (s. f.-n), «Volume mounts»; (s. f.-o), «Mounting a volume over existing data»; capítulo 11, §6"}

```shell {resaltar=2,9}
$ docker run -d --name trm -p 127.0.0.1:8000:8000 \
    -v trm-datos:/datos trm-api:cap-11
$ curl -s http://127.0.0.1:8000/exposiciones \
    -H 'Content-Type: application/json' \
    -d '{"nombre": "café", "monto_usd": 50000}'
{"nombre":"café","monto_usd":50000.0,"id":1}
$ docker rm -f trm
$ docker run -d --name trm -p 127.0.0.1:8000:8000 \
    -v trm-datos:/datos trm-api:cap-11
$ curl -s http://127.0.0.1:8000/exposiciones
[{"nombre":"café","monto_usd":50000.0,"id":1}]
```

|||

- El volumen lo administra Docker
- Un volumen vacío recibe una copia de `/datos` de la imagen
- Si ya tenía archivos de root, el servicio lee y no puede escribir

???
Comandos partidos con `\`. El error de un volumen con archivos de root: `attempt to write a readonly database`; se arregla con `chown -R trm:trm /datos`, ejecutado como root (`-u root`), y reiniciando el contenedor. Compose escribe lo mismo en un YAML; el proyecto integrador lo pide. Para consultar: `--read-only` y `--cap-drop ALL`.

Transición: dejarlo en una frase.

## Lo que el servicio escribe se borra con su contenedor; lo que deba durar va en un volumen {.idea icono=fa-database}

???
Pedir que la repitan con las palabras *capa* y *volumen*: así se explica en el reto, no con «se borró».

Transición: todo esto se entrega con evidencia.

## El reto: su propio Dockerfile para `trm-api`, con evidencia {fuente="Capítulo 11, §6: el reto"}

- En una rama de su copia (`cap-10`), sin copiar el del capítulo: multietapa, base fijada, sin privilegios, `HEALTHCHECK` y `.dockerignore`
- Comprobar usuario, lo que no está en la imagen, respuesta desde su máquina, datos en los tres casos (con una frase por resultado) y detención
- Quitar `exec` o `--host` a propósito, mostrar la falla y decir cómo la reconocería en un proyecto ajeno

**Entregas:** la rama, con `Dockerfile`, `.dockerignore` y `CONTENEDOR.md`.

???
Cómo saber que está bien: `id` no dice `uid=0`; la búsqueda no encuentra `.env` ni `.db`; `/health` responde y `docker ps` dice `healthy`; los datos se explican con *capa* o *volumen*; `docker stop` tarda menos de dos segundos y sale con 0. Se hace con el tiempo restante.

Transición: corre y se detiene bien. ¿Pero responde igual?

# ¿Se comporta igual? {seccion=igual}

> Las 147 pruebas pasan dentro de la imagen. ¿Eso dice que responde igual?

???
Unos 14 minutos. No: las pruebas usan datos congelados y un «hoy» fijo. Para saberlo se le hacen las mismas peticiones a los dos y se comparan.

Transición: volver a la comparación del principio.

## Lunes 14 de diciembre, 11:43 p. m. en Bogotá. ¿Cuál de las nueve respuestas sale distinta? {.pregunta tipo=E2 fuente="Capítulo 11, §7: scripts/comparar.py"}

El servicio todavía usa la función `hoy()` del capítulo 10. Las nueve: `/health`, dos altas, dos VaR, rendimientos, un rango al revés, un 404 y `/trm/ultima`.

- La del VaR, porque Linux y macOS redondean distinto los decimales
- La del POST repetido, porque las dos bases de datos son distintas
- Ninguna: el código y las versiones de los paquetes son los mismos en los dos
- La de /trm/ultima, porque el contenedor ya está en el día 15

::: respuesta
**La de `/trm/ultima`.** El contenedor corre en UTC, donde ya es 15: pide la TRM de mañana, que a esa hora está publicada.
:::

???
Aquí el servicio todavía tenía la función `hoy()` del capítulo 10. Comparar con las hipótesis del tablero. El guion es `scripts/comparar.py`: las dos bases empiezan vacías, hay éxitos y errores, una petición escribe y los cálculos usan un rango fijo.

Transición: la salida.

## Nada falló: no hay un 500, y aun así una respuesta es de otro día {fuente="Capítulo 11, §7: scripts/comparar.py, 14 de diciembre de 2026"}

```shell python scripts/comparar.py … {resaltar=4-6}
igual    200 200 GET /health
igual    422 422 GET /trm?desde=2026-11-07&hasta=2026-11-03
…
DISTINTA 200 200 GET /trm/ultima
    a: {'valor': 3507.07, 'desde': '2026-12-12', 'hasta': '2026-12-14'}
    b: {'valor': 3502.5, 'desde': '2026-12-15', 'hasta': '2026-12-15'}
1 distintas de 9
```

El contenedor contestó bien **otra** pregunta.

???
Salida recortada: se ven dos de las ocho iguales. `a` es el portátil, en el puerto 8001; `b`, el contenedor, en el 8000. La misma comparación a las 9:57 de la mañana da cero diferencias: de día no se nota.

Transición: ¿por qué de noche sí?

## Desde las 7 p. m. de Colombia, para el contenedor ya es mañana {fuente="Capítulo 11, figura 3: la hora de la comparación"}

![Colombia y un contenedor en UTC, del 14 al 15 de diciembre](recursos/m11/igual-1.svg){alto=420}

???
`date.today()` da el día local de la máquina, y el de un contenedor es UTC si nadie dice otra cosa. Cinco horas al día las dos máquinas están en fechas distintas. Afecta además la caché del capítulo 9, que no guarda un rango que llega hasta hoy: con el día equivocado daba por terminado un día que en Colombia seguía.

Transición: hay dos arreglos posibles.

## Sin Docker, en un servidor en UTC, ¿qué pasa con cada arreglo? {.pregunta tipo=E4}

- **A, en la imagen:** `ENV TZ=America/Bogota`, y `hoy()` sigue usando `date.today()`
- **B, en el código:** `hoy()` devuelve `datetime.now(COLOMBIA).date()`

**¿Cuál es cierta?**

- El A responde mal desde las 7 p. m. y el B responde bien a toda hora
- Los dos responden bien: la zona horaria queda guardada en la base
- El B falla, porque zoneinfo solo funciona dentro de un contenedor
- Los dos responden mal, porque un servidor en UTC no conoce otras zonas horarias

::: respuesta
**A depende de `TZ` en cada sitio; B no.**
:::

???
`COLOMBIA` es `ZoneInfo("America/Bogota")`; el código de las dos versiones está en el comparador del material. `trm-api` usa B: la TRM rige por días de Colombia, es una regla del dominio y va en el código. `zoneinfo` toma las zonas del sistema y, si no las hay, del paquete `tzdata`: la línea nueva de `requirements.txt`.

Transición: la comparación encontró el error porque se hizo de noche.

## Una prueba detiene el reloj en tres instantes, sin esperar la noche {fuente="Capítulo 11, §7: tests/test_zona_horaria.py en la imagen de pruebas"}

```python tests/test_zona_horaria.py (recortado) {resaltar=4-5}
@pytest.mark.parametrize("instante, en_colombia", [
    (datetime(2026, 12, 14, 23, 59, tzinfo=UTC),
     date(2026, 12, 14)),  # 6:59 p. m. en Colombia: el mismo día en los dos
    (datetime(2026, 12, 15, 4, 43, tzinfo=UTC),
     date(2026, 12, 14)),  # 11:43 p. m.: en UTC ya es mañana
    (datetime(2026, 12, 15, 5, 0, tzinfo=UTC),
     date(2026, 12, 15)),  # medianoche en Colombia
])
def test_hoy_es_el_dia_de_colombia(monkeypatch, instante, en_colombia):
    …
    monkeypatch.setattr(dependencias, "datetime", RelojFijo)
    assert dependencias.hoy() == en_colombia
```

Con el día del servidor, `1 failed, 146 passed`: falla el de las 11:43 p. m.

???
Se omitió la clase `RelojFijo`, que detiene la hora y, sin zona, responde como un servidor en UTC. Las 142 pruebas anteriores no podían ver el error: la fixture `cliente` reemplaza `hoy()` por una fecha fija. Aislar el reloj hizo reproducible la suite y dejó sin probar la función aislada.

Transición: la regla que deja el caso.

## Si su servicio necesita algo que la imagen no fija, pídalo en el código o compruébelo con una prueba {.idea icono=fa-clock}

???
La imagen fija sistema, Python, bibliotecas y paquetes; no el núcleo, el procesador, el reloj ni los datos. Pedir al grupo un ejemplo de su proyecto que caiga en la segunda lista.

Transición: queda una promesa del syllabus, la imagen reproducible.

# ¿Es reproducible? {seccion=reproducible}

> ¿Que esta imagen haga lo mismo mañana, o que el mismo Dockerfile dé mañana la misma imagen?

???
Unos 12 minutos. La primera casi se cumple sola; la segunda, no.

Transición: empezar por la línea `FROM`.

## La misma etiqueta, con parche y todo, ya nombra dos imágenes {fuente="Docker (s. f.-d), «Pin base image versions»; Nüst et al. (2020), «Use version-specific tags»; capítulo 11, §8"}

| `python:3.14.10-slim-bookworm` | Digest |
|---|---|
| La que tiene el portátil | `sha256:3fe1a0b6…` |
| A la que apunta hoy Docker Hub | `sha256:e60ad028…` |

- El **digest** identifica una imagen exacta; la etiqueta se puede mover
- Fijarlo renuncia a los arreglos de seguridad automáticos: alguien tiene que subirlo

???
Digests recortados. Nüst y sus coautores: la etiqueta con versión congela el programa, pero no la imagen. El `FROM` de `trm-api` lleva los dos: la etiqueta para las personas y el digest para Docker. Quedarse en la etiqueta tampoco garantiza parches: cuando sale uno nuevo, la anterior suele dejar de reconstruirse. Una herramienta como Dependabot puede proponer la subida.

Transición: con base por digest y paquetes por hash, ¿ya son idénticas?

## Dos construcciones sin caché dan los mismos paquetes, pero no el mismo digest {fuente="Capítulo 11, §8: docker build --no-cache, 2026-12-15; Boettiger (2015); Nüst et al. (2020), «Rule 10»"}

- Los dos digest son distintos
- Los archivos son los mismos, salvo los `.pyc` que pip escribe al instalar
- Los 26 paquetes son, uno por uno, los de `requirements.lock`

???
Se construyó dos veces en la misma máquina y el mismo día. El `Dockerfile` explica cómo se hizo; la imagen guardada es lo que se hizo. Para este curso no hace falta que sean idénticas bit a bit. Boettiger ya proponía en 2015 archivar la imagen para conservar las versiones exactas; Nüst y sus coautores ven muy poco probable, con el tiempo, recrear una imagen exacta a partir de su `Dockerfile`. En el capítulo 12 se guarda en un registro.

Transición: con los mismos paquetes, ¿los mismos números?

## Con los mismos datos y el mismo NumPy, el último decimal puede cambiar {.denso fuente="Capítulo 11, §8: 8394 rendimientos de la TRM, NumPy 2.5.5, 2026-12-15"}

| Cálculo | Mac, arm64 | Contenedor, arm64 | Contenedor, amd64 (emulado) |
|---|---|---|---|
| Cuantil 5 % | −0.010044348409071356 | igual | igual |
| Desviación estándar | 0.006764413615432253 | igual | igual |
| `x @ x` | 0.38446434030686**194** | 0.38446434030686**21** | 0.38446434030686**183** |
| Rendimientos logarítmicos | referencia | 4 de 8394 distintos | los mismos 4 |

> Los resultados numéricos se comparan con una tolerancia elegida.

???
La diferencia mayor entre dos logaritmos es de 2 partes en 10¹⁶. Los logaritmos cambian con la biblioteca matemática de C, que no es la misma en macOS y en Debian. `x @ x` lo hace una biblioteca de álgebra lineal: Accelerate en el Mac y OpenBLAS en los contenedores, donde además cambia con el procesador. El capítulo 10 ya lo pedía: `abs=0.005` para un VaR en pesos.

Transición: el procesador pone otro límite.

## La imagen es de una arquitectura: para un servidor amd64 se construye otra {fuente="Docker (s. f.-j), «Why multi-platform builds?»; capítulo 11, §8"}

- En un Mac con procesador arm64 se construye, sin decir más, para arm64
- `docker build --platform linux/amd64` construye la de amd64, emulando
- Con `trm-api`, las 147 pruebas pasan también en amd64
- Sirve el mismo `Dockerfile`: el digest de la base apunta a una imagen por arquitectura, y el lock tiene los hashes de todas

???
Sin emulación, el código de un contenedor tiene que ser compatible con el procesador de la máquina.

Transición: juntar lo de la sección en un caso.

## Hay que repetir estos resultados en dos años. ¿Qué le pide a su compañero? {.pregunta tipo=E8}

Su nota: «Es reproducible: aquí está el `Dockerfile`, que parte de `python:3.14-slim` e instala `numpy` y `scikit-learn`».

- Nada más: el Dockerfile es la receta completa y siempre da la misma imagen
- La imagen guardada, la base por digest y los paquetes en un archivo de bloqueo
- Que cambie la base por python:latest, para que dentro de dos años siga existiendo
- Que fije una semilla, porque la imagen ya se encarga de que las versiones no cambien

::: respuesta
**La imagen guardada, el digest y el bloqueo.** Permiten repetir lo que se hizo y saber qué cambió.
:::

???
La etiqueta `3.14-slim` apuntará a otra imagen y los paquetes sin versión serán otros. La imagen guardada repite lo que se hizo; el digest y el archivo de bloqueo permiten reconstruir algo equivalente.

Transición: ahora, todo esto en el proyecto de cada uno.

# El trabajo autónomo {seccion=autonomo}

> ¿Su servicio responde igual dentro y fuera del contenedor?

???
Unos 5 minutos.

Transición: la lista.

## El trabajo autónomo: su proyecto en una imagen, comparado con el local {fuente="Capítulo 11, §9"}

| Qué | Cómo debe quedar |
|---|---|
| `Dockerfile` | Multietapa, base fijada, sin privilegios, `HEALTHCHECK`, `--host 0.0.0.0` sin `--reload`, y `docker stop` con 0 |
| `.dockerignore` | No entran `.env` ni la base |
| Pruebas | Herramientas fuera de lo que entrega; la suite, en su etapa |
| Datos | En un volumen, explicando reinicio y borrado |
| Equivalencia | `comparar.py` con sus rutas: un error y lo que dependa de la hora, de un archivo o de fuera; si algo difiere, explíquelo y arréglelo |
| README | Comandos comprobados en una carpeta nueva |

**Entregas:** el repositorio, con la salida de la comparación.

???
La fecha la fija el docente en la plataforma. Es insumo de los criterios B9 y C9 del Taller del Corte II, de la demo en vivo y del criterio 13 del proyecto integrador; no tiene puntaje propio. Condición de entrada: trabajo propio; un dominio o un código que coincida con `trm-api` o con el de otro estudiante no se califica, y lo mismo vale para código generado con IA sin declarar. El docente puede pedir que se explique cualquier decisión.

Transición: volver a la pregunta del principio.

## Lo que se lleva hoy {.cierre}

- El contenedor dio otra cifra porque vive en UTC: para él ya era el 15
- La imagen fija sistema, Python y paquetes; no el núcleo, el procesador, el reloj ni los datos
- Ordenar las capas, separar etapas y correr sin privilegios se escribe en el `Dockerfile`
- Lo que deba sobrevivir va en un volumen
- Que la suite pase no basta: compare las respuestas, y fije digest y hashes, y guarde la imagen

???
Volver a las hipótesis del tablero: no era la red, ni la base, ni los decimales, ni los paquetes. Era la hora, algo que la imagen no fija. En el capítulo 12 cada `push` corre la suite en otra máquina y `trm-api` se despliega: vuelven `PORT` y la pregunta de dónde quedan los datos. Tarea: el reto y el trabajo autónomo.
