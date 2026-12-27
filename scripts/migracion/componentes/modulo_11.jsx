/* ============================================================
   CAPÍTULO 11 — secciones propias, reescritas a mano (2026-12-15)

   Salen del plan PLAN_TAREA_CAPITULO_11_CONTENIDO.md (C11-A a C11-M, aprobado
   por el docente el 2026-12-15) y de la línea base del vault. Reglas:
    · Toda salida que se muestra salió de ejecutar el comando el 2026-12-14 o el
      2026-12-15, con Docker 29.8.2 (OrbStack) en un Mac arm64, sobre trm-api
      (etiqueta cap-11) y la imagen python:3.14.10-slim-bookworm. Las salidas van
      congeladas en salidas/: los tiempos y los identificadores cambian en cada
      corrida.
    · Toda afirmación sobre el mundo lleva <Cita> con su pasaje en
      Vault/Afirmaciones y su fila en _fuentes/afirmaciones/11.yaml.
    · El registro de imágenes, la CI y el despliegue llegan en el 12.
    · Tuteo (C1-H). Una sola numeración: la de la barra lateral.
   ============================================================ */

const DATOS = {"primero": 419.213312, "pruebas": 422.526976, "servicio": 305.266688, "capas": {"debian": 107970560, "sistema": 10272768, "python": 45305856, "usuario": 53248, "venv": 141545472, "codigo": 118784}, "cache": ["1.2 s", "13.4 s"], "contexto": [["con", ". .", "1.07MB"], ["sin", ". .", "193.24MB"], ["sin", "src", "45.29kB"]]};

const CODIGO_ENTORNO = `"""¿Qué hay debajo de tu código? Corre igual en tu máquina y en el contenedor."""
import os
import platform
import sqlite3
import ssl
import time

print("sistema      ", platform.system(), platform.release())
print("procesador   ", platform.machine())
print("Python       ", platform.python_version())
print("biblioteca C ", " ".join(platform.libc_ver()).strip() or "la de macOS")
print("SQLite       ", sqlite3.sqlite_version)
print("OpenSSL      ", ssl.OPENSSL_VERSION)
print("zona horaria ", time.tzname[0])
print("proceso, uid ", os.getpid(), os.getuid())`;

const SALIDA_ENTORNO = `$ python entorno.py
sistema       Darwin 27.2.0
procesador    arm64
Python        3.14.4
biblioteca C  la de macOS
SQLite        3.53.0
OpenSSL       OpenSSL 3.6.2 7 Apr 2026
zona horaria  -05
proceso, uid  44169 501

$ docker run --rm -i trm-api:cap-11 python - < entorno.py
sistema       Linux 7.2.12-orbstack-00394-gbecdd6130068
procesador    aarch64
Python        3.14.10
biblioteca C  glibc 2.36
SQLite        3.40.1
OpenSSL       OpenSSL 3.0.22 25 Aug 2026
zona horaria  UTC
proceso, uid  1 1001`;

const CODIGO_PRIMERO = `FROM python:3.14.10-slim-bookworm
WORKDIR /srv/trm-api
COPY requirements.txt requirements-dev.txt ./
RUN pip install --no-cache-dir -r requirements-dev.txt
COPY . .
CMD ["python", "-m", "pytest"]`;

const SALIDA_PRIMERO = `$ docker build -f Dockerfile.primero -t trm-api:primero .
$ docker run --rm trm-api:primero
…
============================= 147 passed in 1.48s ==============================`;

const SALIDA_CACHE = `$ docker build --progress plain -f Dockerfile.primero .
#5 [1/5] FROM docker.io/library/python:3.14.10-slim-bookworm@sha256:3fe1a0b6c2d6b2ebb572906cdabeca75aeb558c0c17db5ffefbcf8094871c32b
#5 DONE 0.0s
#6 [2/5] WORKDIR /srv/trm-api
#6 CACHED
#7 [3/5] COPY requirements.txt requirements-dev.txt ./
#7 CACHED
#8 [4/5] RUN pip install --no-cache-dir -r requirements-dev.txt
#8 CACHED
#9 [5/5] COPY . .
#9 DONE 0.2s`;

const CODIGO_DOCKERIGNORE = `# Todo fuera, salvo lo que alguna etapa necesita: lo que se olvida nombrar no entra (.env, *.db, .venv, .git).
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
**/*.db`;

const SALIDA_SECRETO = `$ cat Dockerfile
FROM python:3.14.10-slim-bookworm
COPY .env .
RUN rm .env
$ docker build -t secreto .
$ docker run --rm secreto ls .env
ls: cannot access '.env': No such file or directory
$ docker save secreto -o secreto.tar
$ python3 buscar_en_capas.py secreto.tar .env
capa e5dd6c12f579 → TRM_TOKEN_SOCRATA=un-token-de-mentira`;

const CODIGO_BUSCAR = `"""Busca un archivo en cada capa de una imagen guardada con docker save."""
import io
import sys
import tarfile

imagen, buscado = tarfile.open(sys.argv[1]), sys.argv[2]
for blob in imagen.getmembers():
    if not blob.isfile() or not blob.name.startswith("blobs/"):
        continue
    contenido = io.BytesIO(imagen.extractfile(blob).read())
    try:
        capa = tarfile.open(fileobj=contenido)
    except tarfile.ReadError:
        continue  # los manifiestos y la configuración son JSON, no capas
    for archivo in capa.getmembers():
        if archivo.name == buscado:
            print("capa", blob.name[-64:][:12], "→", capa.extractfile(archivo).read().decode().strip())`;

const CODIGO_DOCKERFILE = `# syntax=docker/dockerfile:1
# La etiqueta dice qué es; el digest, cuál exactamente. No recibe parches hasta que alguien cambie esta línea.
FROM python:3.14.10-slim-bookworm@sha256:e60ad028afdcdd14772a3d46decf0eaf616720f9102aeb4397a2045ff6718c3d AS base
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PATH=/opt/venv/bin:$PATH
WORKDIR /srv/trm-api

# 1. constructor: el entorno virtual con lo que el servicio necesita, y nada más
FROM base AS constructor
RUN python -m venv /opt/venv
COPY requirements.lock .
RUN pip install --no-cache-dir --require-hashes -r requirements.lock

# 2. pruebas: agrega las herramientas y la suite. docker build --target pruebas -t trm-api:pruebas .
FROM constructor AS pruebas
COPY requirements.txt requirements-dev.txt ./
RUN pip install --no-cache-dir -r requirements-dev.txt
COPY . .
CMD ["python", "-m", "pytest", "-p", "no:cacheprovider"]

# 3. servicio: la última, la que se entrega
FROM base AS servicio
RUN useradd --uid 1001 --create-home trm && mkdir /datos && chown trm:trm /datos
COPY --from=constructor /opt/venv /opt/venv
COPY alembic.ini ./
COPY migraciones ./migraciones
COPY src ./src
# Sin el prefijo TRM_: es el nombre corriente para la URL de una base. Donde se despliegue, se define ahí
ENV DATABASE_URL=sqlite:////datos/trm.db
USER trm
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \\
    CMD ["python", "-c", "import os, urllib.request as u; u.urlopen(f\\"http://127.0.0.1:{os.environ.get('PORT', '8000')}/health\\", timeout=3)"]
CMD ["sh", "-c", "alembic upgrade head && exec uvicorn app:app --app-dir src --host 0.0.0.0 --port \${PORT:-8000}"]`;

const CODIGO_REQUISITOS = `# Lo que el servicio necesita para funcionar. Las herramientas están en requirements-dev.txt, y las versiones de
# todo lo demás (lo que estos paquetes arrastran), en requirements.lock, que se genera a partir de este archivo.
requests==2.34.2
pydantic==2.14.4
pydantic-settings==2.16.4
numpy==2.5.5
fastapi==0.165.2
uvicorn==0.56.0
sqlalchemy==2.1.10
alembic==1.20.1
tzdata==2026.6`;

const CODIGO_REQUISITOS_DEV = `# Para desarrollar y probar: lo del servicio y las herramientas. pip install -r requirements-dev.txt
-r requirements.txt
pytest==9.2.0
httpx2==2.18.1
hypothesis==6.173.3
pytest-cov==7.1.0
coverage==7.18.0
mypy==2.4.1
types-requests==2.33.0.20261030`;

const CODIGO_LOCK = `# This file was autogenerated by uv via the following command:
#    uv pip compile --python-version 3.14 --universal --generate-hashes requirements.txt -o requirements.lock
alembic==1.20.1 \\
    --hash=sha256:83490def1f723413db5096591f7609ac52544805be93849170088ed04f5a2e0b \\
    --hash=sha256:9970712cfb81ea26c8658d378aaa5b8f6ff9146e5bb111d70497c164016cf598
    # via -r requirements.txt
…
idna==3.22 \\
    --hash=sha256:136575f565152762663bf6bd8c7f11b78fc2e31c9b7bc2305c5a7bc61b7788ed \\
    --hash=sha256:31a31af1332d71003834bba75d6ace36b5c68932a27e803d745d3fb0e78988e4
    # via
…`;

const CODIGO_TEST_LOCK = `def test_el_lock_se_regenero():
    """Quien cambia requirements.txt y olvida regenerar requirements.lock instala otra cosa en la imagen."""
    assert SERVICIO.items() <= fijados("requirements.lock").items()`;

const SALIDA_PRUEBAS = `$ docker build --target pruebas -t trm-api:pruebas .
$ docker run --rm trm-api:pruebas
============================= test session starts ==============================
platform linux -- Python 3.14.10, pytest-9.2.0, pluggy-1.7.0
rootdir: /srv/trm-api
configfile: pyproject.toml
testpaths: tests
plugins: hypothesis-6.173.3, cov-7.1.0, anyio-4.16.0
collected 147 items

tests/test_config.py ........                                            [  5%]
tests/test_contrato.py ...............                                   [ 15%]
tests/test_entorno.py ..................                                 [ 27%]
…
tests/test_var.py ..........                                             [ 97%]
tests/test_zona_horaria.py ...                                           [100%]

============================= 147 passed in 1.47s ==============================`;

const SALIDA_ADENTRO = `$ docker run --rm trm-api:cap-11 find / -xdev -name '.env*' -not -path '/proc/*' -not -path '/sys/*' 2>/dev/null
$ docker run --rm trm-api:cap-11 ls -A
alembic.ini
migraciones
src
$ docker run --rm trm-api:cap-11 python -m pytest
/opt/venv/bin/python: No module named pytest`;

const SALIDA_USUARIO = `$ docker run --rm trm-api:cap-11 id
uid=1001(trm) gid=1001(trm) groups=1001(trm)
$ docker run --rm trm-api:cap-11 cat /proc/self/uid_map
         0          0 4294967295
$ docker run --rm -u root trm-api:cap-11 id
uid=0(root) gid=0(root) groups=0(root)
$ docker run --rm trm-api:cap-11 touch src/app.py
touch: cannot touch 'src/app.py': Permission denied
$ docker run --rm trm-api:cap-11 sh -c 'touch /datos/prueba && echo escribe en /datos'
escribe en /datos`;

const SALIDA_ARRANCAR = `$ docker run -d --name trm -p 127.0.0.1:8000:8000 trm-api:cap-11
53049c97dcc906c14fdc2eb0eba59017ee1a58db214d82dbd3cc1f662dd633c0
$ curl -s http://127.0.0.1:8000/health
{"status":"ok"}
$ docker logs trm
INFO  [alembic.runtime.migration] Context impl SQLiteImpl.
INFO  [alembic.runtime.migration] Will assume non-transactional DDL.
INFO  [alembic.runtime.migration] Running upgrade  -> 7dfe91e534bd, tablas del capítulo 9: exposicion, observacion_trm y registro_prediccion
INFO  [alembic.runtime.migration] Running upgrade 7dfe91e534bd -> 3674525e25b4, historial del VaR (calculo_var) y rangos ya consultados a la fuente (consulta_fuente)
INFO:     Started server process [1]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
INFO:     192.168.215.1:51072 - "GET /health HTTP/1.1" 200 OK
$ docker ps --format '{{.Names}}  {{.Status}}  {{.Ports}}'
trm  Up 33 seconds (healthy)  127.0.0.1:8000->8000/tcp`;

const SALIDA_HOST = `$ docker run -d --name trm -p 127.0.0.1:8000:8000 trm-api:cap-11 sh -c 'alembic upgrade head && exec uvicorn app:app --app-dir src'
$ docker logs trm
…
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
$ curl -sS http://127.0.0.1:8000/health
curl: (52) Empty reply from server
$ docker exec trm python -c "import urllib.request as u; print(u.urlopen('http://127.0.0.1:8000/health').read())"
b'{"status":"ok"}'`;

const SALIDA_INVALIDA = `$ docker run --name trm -e TRM_NIVEL_VAR=1.5 trm-api:cap-11
…
pydantic_core._pydantic_core.ValidationError: 1 validation error for Settings
nivel_var
  Input should be less than 1 [type=less_than, input_value='1.5', input_type=str]
    For further information visit https://errors.pydantic.dev/2.14/v/less_than
$ docker inspect trm --format '{{.State.Status}}, salió con {{.State.ExitCode}}'
exited, salió con 1`;

const SALIDA_COMILLAS = `$ cat comillas.env
TRM_NIVEL_VAR="0.99"
$ docker run --rm --env-file comillas.env trm-api:cap-11
…
pydantic_core._pydantic_core.ValidationError: 1 validation error for Settings
nivel_var
  Input should be a valid number, unable to parse string as a number [type=float_parsing, input_value='"0.99"', input_type=str]
    For further information visit https://errors.pydantic.dev/2.14/v/float_parsing`;

const SALIDA_PARAR = `$ docker run -d --name trm -p 127.0.0.1:8000:8000 trm-api:cap-11
$ docker exec trm cat /proc/1/cmdline
/opt/venv/bin/python /opt/venv/bin/uvicorn app:app --app-dir src --host 0.0.0.0 --port 8000 
$ time docker stop trm
trm
real 0.44 s
$ docker logs trm
…
INFO:     Shutting down
INFO:     Waiting for application shutdown.
INFO:     Application shutdown complete.
INFO:     Finished server process [1]
$ docker inspect trm --format 'salió con {{.State.ExitCode}}'
salió con 0`;

const SALIDA_PARAR_SIN = `$ docker run -d --name trm -p 127.0.0.1:8000:8000 trm-api:cap-11 sh -c 'alembic upgrade head && uvicorn app:app --app-dir src --host 0.0.0.0'
$ docker exec trm cat /proc/1/cmdline
sh -c alembic upgrade head && uvicorn app:app --app-dir src --host 0.0.0.0 
$ time docker stop trm
trm
real 10.14 s
$ docker logs trm
…
INFO:     192.168.215.1:37540 - "GET /health HTTP/1.1" 200 OK
INFO:     127.0.0.1:36176 - "GET /health HTTP/1.1" 200 OK
$ docker inspect trm --format 'salió con {{.State.ExitCode}}'
salió con 137`;

const SALIDA_SIN_VOLUMEN = `$ docker run -d --name trm -p 127.0.0.1:8000:8000 trm-api:cap-11
$ curl -s http://127.0.0.1:8000/exposiciones -H 'Content-Type: application/json' -d '{"nombre": "café", "monto_usd": 50000}'
{"nombre":"café","monto_usd":50000.0,"id":1}
$ docker restart trm
$ curl -s http://127.0.0.1:8000/exposiciones
[{"nombre":"café","monto_usd":50000.0,"id":1}]
$ docker rm -f trm
$ docker run -d --name trm -p 127.0.0.1:8000:8000 trm-api:cap-11
$ curl -s http://127.0.0.1:8000/exposiciones
[]`;

const SALIDA_CON_VOLUMEN = `$ docker run -d --name trm -p 127.0.0.1:8000:8000 -v trm-datos:/datos trm-api:cap-11
$ curl -s http://127.0.0.1:8000/exposiciones -H 'Content-Type: application/json' -d '{"nombre": "café", "monto_usd": 50000}'
{"nombre":"café","monto_usd":50000.0,"id":1}
$ docker rm -f trm
$ docker run -d --name trm -p 127.0.0.1:8000:8000 -v trm-datos:/datos trm-api:cap-11
$ curl -s http://127.0.0.1:8000/exposiciones
[{"nombre":"café","monto_usd":50000.0,"id":1}]`;

const SALIDA_ROOT = `$ docker run --rm -u root -v trm-datos:/datos trm-api:cap-11 alembic upgrade head
…
INFO  [alembic.runtime.migration] Running upgrade 7dfe91e534bd -> 3674525e25b4, historial del VaR (calculo_var) y rangos ya consultados a la fuente (consulta_fuente)
$ docker run --rm -v trm-datos:/datos trm-api:cap-11 ls -l /datos
total 44
-rw-r--r-- 1 root root 45056 Dec 15 14:50 trm.db
$ docker run -d --name trm -p 127.0.0.1:8000:8000 -v trm-datos:/datos trm-api:cap-11
$ curl -s http://127.0.0.1:8000/exposiciones -H 'Content-Type: application/json' -d '{"nombre": "café", "monto_usd": 50000}'
Internal Server Error
$ docker logs trm 2>&1 | grep OperationalError
…
sqlalchemy.exc.OperationalError: (sqlite3.OperationalError) attempt to write a readonly database
$ docker run --rm -u root -v trm-datos:/datos trm-api:cap-11 chown -R trm:trm /datos
$ docker restart trm
$ curl -s http://127.0.0.1:8000/exposiciones -H 'Content-Type: application/json' -d '{"nombre": "café", "monto_usd": 50000}'
{"nombre":"café","monto_usd":50000.0,"id":1}`;

const SALIDA_SOLO_LECTURA = `$ docker run -d --name trm -p 127.0.0.1:8000:8000 -v trm-datos:/datos --read-only --cap-drop ALL trm-api:cap-11
$ curl -s http://127.0.0.1:8000/health
{"status":"ok"}
$ docker exec trm touch /tmp/x
touch: cannot touch '/tmp/x': Read-only file system
$ curl -s http://127.0.0.1:8000/exposiciones -H 'Content-Type: application/json' -d '{"nombre": "café", "monto_usd": 50000}'
{"nombre":"café","monto_usd":50000.0,"id":1}`;

const CODIGO_COMPOSE = `# El mismo docker build y docker run, escritos: docker compose up --build
services:
  api:
    build: .
    image: trm-api:cap-11
    ports: ["127.0.0.1:8000:8000"]
    volumes: ["datos:/datos"]
volumes:
  datos:`;

const CODIGO_COMPARAR = `"""¿Responden igual dos servicios? (capítulo 11). Las mismas peticiones contra los dos, y qué difiere.

Los dos deben empezar con la base vacía: la segunda petición crea una exposición, y las siguientes la usan.
Uso, desde la raíz:  python scripts/comparar.py http://127.0.0.1:8001 http://127.0.0.1:8000
"""
import json
import sys
import urllib.error
import urllib.request

CAFE = {"nombre": "café", "monto_usd": 50000}
PETICIONES = [
    ("GET", "/health", None),
    ("POST", "/exposiciones", CAFE),
    ("POST", "/exposiciones", CAFE),  # el nombre repetido: 409 en los dos
    ("GET", "/exposiciones/1/var?desde=2026-01-05&hasta=2026-11-27", None),
    ("GET", "/exposiciones/1/var?desde=2026-11-03&hasta=2026-11-27", None),  # pocas observaciones: 422
    ("GET", "/trm/rendimientos?desde=2026-11-03&hasta=2026-11-27", None),
    ("GET", "/trm?desde=2026-11-07&hasta=2026-11-03", None),  # el rango al revés: 422
    ("GET", "/exposiciones/99", None),
    ("GET", "/trm/ultima", None),  # la única que depende del día
]


def pedir(base: str, metodo: str, ruta: str, cuerpo: dict | None) -> tuple[int, object]:
    """El código y el cuerpo de la respuesta: un 4xx también es una respuesta que se compara."""
    datos = json.dumps(cuerpo).encode() if cuerpo is not None else None
    peticion = urllib.request.Request(base + ruta, data=datos, method=metodo, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(peticion, timeout=30) as r:
            return r.status, json.load(r)
    except urllib.error.HTTPError as e:
        return e.code, json.load(e)


if __name__ == "__main__":
    a, b = sys.argv[1:3]
    distintas = 0
    for metodo, ruta, cuerpo in PETICIONES:
        en_a, en_b = pedir(a, metodo, ruta, cuerpo), pedir(b, metodo, ruta, cuerpo)
        distintas += en_a != en_b
        print("igual   " if en_a == en_b else "DISTINTA", en_a[0], en_b[0], metodo, ruta)
        if en_a != en_b:
            print("    a:", str(en_a[1])[:200])
            print("    b:", str(en_b[1])[:200])
    print(distintas, "distintas de", len(PETICIONES))
    sys.exit(1 if distintas else 0)`;

const SALIDA_COMPARAR = `$ date
Mon Dec 14 23:43 -05 2026
$ python scripts/comparar.py http://127.0.0.1:8001 http://127.0.0.1:8000
igual    200 200 GET /health
igual    201 201 POST /exposiciones
igual    409 409 POST /exposiciones
igual    200 200 GET /exposiciones/1/var?desde=2026-01-05&hasta=2026-11-27
igual    422 422 GET /exposiciones/1/var?desde=2026-11-03&hasta=2026-11-27
igual    200 200 GET /trm/rendimientos?desde=2026-11-03&hasta=2026-11-27
igual    422 422 GET /trm?desde=2026-11-07&hasta=2026-11-03
igual    404 404 GET /exposiciones/99
DISTINTA 200 200 GET /trm/ultima
    a: {'valor': 3507.07, 'desde': '2026-12-12', 'hasta': '2026-12-14'}
    b: {'valor': 3502.5, 'desde': '2026-12-15', 'hasta': '2026-12-15'}
1 distintas de 9`;

const CODIGO_HOY_AHORA = `from datetime import date, datetime
from zoneinfo import ZoneInfo

COLOMBIA = ZoneInfo("America/Bogota")


def hoy() -> date:
    """El día que corre en Colombia, que es el de la TRM (capítulo 11). date.today() daría el del servidor: en un
    contenedor, que vive en UTC, ya es mañana desde las 7 p. m. de Colombia."""
    return datetime.now(COLOMBIA).date()`;

const CODIGO_TZ = `FROM base AS servicio
ENV TZ=America/Bogota
# … el resto, igual; y hoy() sigue usando date.today()`;

const CODIGO_TEST_ZONA = `"""El día de la TRM es el de Colombia, corra donde corra el servicio (capítulo 11)."""
from datetime import UTC, date, datetime

import pytest

import dependencias


@pytest.mark.parametrize("instante, en_colombia", [
    (datetime(2026, 12, 14, 23, 59, tzinfo=UTC), date(2026, 12, 14)),  # 6:59 p. m. en Colombia: el mismo día en los dos
    (datetime(2026, 12, 15, 4, 43, tzinfo=UTC), date(2026, 12, 14)),  # 11:43 p. m.: en UTC ya es mañana
    (datetime(2026, 12, 15, 5, 0, tzinfo=UTC), date(2026, 12, 15)),  # medianoche en Colombia
])
def test_hoy_es_el_dia_de_colombia(monkeypatch, instante, en_colombia):
    class RelojFijo(datetime):
        """datetime con la hora detenida. Sin zona, da la de un servidor en UTC, como el contenedor."""

        @classmethod
        def now(cls, tz=None):
            return instante.astimezone(tz or UTC)

    monkeypatch.setattr(dependencias, "datetime", RelojFijo)
    assert dependencias.hoy() == en_colombia`;

const SALIDA_MUTANTE = `$ docker run --rm trm-api:pruebas sh -c "sed -i 's/datetime.now(COLOMBIA)/datetime.now()/' src/dependencias.py; python -m pytest -q -p no:cacheprovider"
…
E       assert datetime.date(2026, 12, 15) == datetime.date(2026, 12, 14)
…
FAILED tests/test_zona_horaria.py::test_hoy_es_el_dia_de_colombia[instante1-en_colombia1]
1 failed, 146 passed in 1.48s`;

const SALIDA_ETIQUETA = `$ docker image inspect python:3.14.10-slim-bookworm --format '{{index .RepoDigests 0}}'
python@sha256:3fe1a0b6c2d6b2ebb572906cdabeca75aeb558c0c17db5ffefbcf8094871c32b
$ docker buildx imagetools inspect python:3.14.10-slim-bookworm
Name:      docker.io/library/python:3.14.10-slim-bookworm
MediaType: application/vnd.oci.image.index.v1+json
Digest:    sha256:e60ad028afdcdd14772a3d46decf0eaf616720f9102aeb4397a2045ff6718c3d
…`;

const SALIDA_NUMEROS = `Darwin-arm64 8394 rendimientos
  cuantil 5 %   -0.010044348409071356
  desviación    0.006764413615432253
  x·x           0.38446434030686194
  suma de logs  1.6932804514656274
Linux-aarch64 8394 rendimientos
  cuantil 5 %   -0.010044348409071356
  desviación    0.006764413615432253
  x·x           0.3844643403068621
  suma de logs  1.6932804514656277
Linux-x86_64 8394 rendimientos
  cuantil 5 %   -0.010044348409071356
  desviación    0.006764413615432253
  x·x           0.38446434030686183
  suma de logs  1.6932804514656277
mac arm64 simples distintos: 0 de 8394 dif. relativa máxima: 0
mac arm64 logs distintos: 4 de 8394 dif. relativa máxima: 2.049039645829783e-16
mac amd64 simples distintos: 0 de 8394 dif. relativa máxima: 0
mac amd64 logs distintos: 4 de 8394 dif. relativa máxima: 2.049039645829783e-16
arm64 amd64 simples distintos: 0 de 8394 dif. relativa máxima: 0
arm64 amd64 logs distintos: 0 de 8394 dif. relativa máxima: 0`;

const CODIGO_README_DOCKER = `### Con Docker

En una máquina con Docker y git, sin Python (desde \`cap-11\`):

\`\`\`bash
docker build --target pruebas -t trm-api:pruebas .
docker run --rm trm-api:pruebas
docker build -t trm-api:cap-11 .
docker run -d --name trm -p 127.0.0.1:8000:8000 -v trm-datos:/datos trm-api:cap-11
\`\`\`

Las dos primeras corren la suite dentro de la imagen; las otras construyen la del servicio y lo levantan con sus datos
en un volumen. \`docker compose up --build\` hace lo mismo que estas dos, con lo que dice \`compose.yaml\`.`;

const CODIGO_DOCKERFILE_MALO = [
    'FROM python:3.14.10-slim-bookworm',
    'WORKDIR /srv/polizas-api',
    'COPY requirements.txt .',
    'RUN pip install --no-cache-dir -r requirements.txt',
    'COPY src ./src',
    'RUN useradd --uid 1001 polizas',
    'USER polizas',
    'EXPOSE 8000',
    'CMD ["uvicorn", "app:app", "--app-dir", "src", "--port", "8000"]',
];

/* ------------------------------------------------------------ Figuras */

const coma = (n, d = 0) => n.toFixed(d).replace('.', ',');

/* Las etapas del Dockerfile de cap-11 y lo que ocupa cada imagen (docker history, salida congelada). */
const EtapasDelDockerfile = () => {
    const caja = (x, y, w, titulo, lineas, borde, fondo) => (
        <g>
            <rect x={x} y={y} width={w} height={33 + 15 * lineas.length} rx="8" fill={fondo} stroke={borde} strokeWidth="1.5" />
            <text x={x + 12} y={y + 19} fontSize="13" fontWeight="700" fontFamily="monospace" fill={borde}>{titulo}</text>
            {lineas.map((l, i) => <text key={l} x={x + 12} y={y + 36 + 15 * i} fontSize="11" fill="#374151">{l}</text>)}
        </g>
    );
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 660 286" className="w-full h-auto" style={{ minWidth: 560 }} role="img"
                aria-label={`Las etapas del Dockerfile de trm-api. base: Debian 12 y Python 3.14.10, sin herramientas. De base sale constructor, que crea el entorno virtual con requirements.lock. De constructor sale pruebas, que agrega las herramientas y el repositorio: ${coma(DATOS.pruebas)} MB. servicio sale de base, no de constructor, y copia de constructor solo el entorno virtual: ${coma(DATOS.servicio)} MB. La imagen de una sola etapa ocupa ${coma(DATOS.primero)} MB.`}>
                <defs><marker id="punta-etapas" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#6B7280" /></marker></defs>
                {caja(16, 110, 150, 'base', ['Debian 12 (slim)', 'Python 3.14.10'], '#6B7280', '#F3F4F6')}
                {caja(236, 16, 180, 'constructor', ['+ /opt/venv, con lo que', 'dice requirements.lock'], '#B45309', '#FEF3C7')}
                {caja(486, 16, 160, 'pruebas', ['+ pytest, mypy, …', '+ tests/ y src/', `${coma(DATOS.pruebas)} MB`], '#0F766E', '#CCFBF1')}
                {caja(236, 196, 410, 'servicio', ['+ el usuario trm y /datos', '+ /opt/venv, copiado de constructor; alembic.ini, migraciones/ y src/', `${coma(DATOS.servicio)} MB: la que se entrega`], '#3D008D', '#EDE9FE')}
                <path d="M166 124 C200 110 200 60 232 48" fill="none" stroke="#6B7280" strokeWidth="1.5" markerEnd="url(#punta-etapas)" />
                <path d="M166 152 C200 168 200 220 232 226" fill="none" stroke="#6B7280" strokeWidth="1.5" markerEnd="url(#punta-etapas)" />
                <path d="M416 44 L482 44" fill="none" stroke="#6B7280" strokeWidth="1.5" markerEnd="url(#punta-etapas)" />
                <path d="M326 79 L326 192" fill="none" stroke="#ED1E79" strokeWidth="1.5" strokeDasharray="5 4" markerEnd="url(#punta-etapas)" />
                <text x="336" y="138" fontSize="11.5" fontFamily="monospace" fill="#BE185D">COPY --from=constructor</text>
                <text x="449" y="36" fontSize="11" textAnchor="middle" fill="#6B7280">FROM</text>
                <text x="186" y="78" fontSize="11" textAnchor="end" fill="#6B7280">FROM</text>
                <text x="186" y="206" fontSize="11" textAnchor="end" fill="#6B7280">FROM</text>
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 1. Las etapas del <code>Dockerfile</code> de <code>trm-api</code>. <code>servicio</code> parte de <code>base</code> y solo copia el entorno virtual de <code>constructor</code>; las herramientas se quedan en <code>pruebas</code>. La imagen de una sola etapa ocupa {coma(DATOS.primero)} MB.</figcaption>
            <Fuente propia>a partir de <code>docker history</code> sobre las imágenes de <code>trm-api</code> (<code>cap-11</code>, arm64)</Fuente>
        </figure>
    );
};

/* Las capas de la imagen del servicio, de abajo arriba (docker history, salida congelada). */
const CapasDelServicio = () => {
    const mb = (b) => b / 1e6;
    const c = DATOS.capas;
    const capas = [
        { n: 'alembic.ini, migraciones/ y src/', de: 'trm-api', v: mb(c.codigo), borde: '#ED1E79', fondo: '#FCE7F3', cambia: 'en cada commit' },
        { n: '/opt/venv, con los 26 paquetes', de: 'trm-api', v: mb(c.venv), borde: '#B45309', fondo: '#FEF3C7', cambia: 'al cambiar el lock' },
        { n: 'el usuario trm y /datos', de: 'trm-api', v: mb(c.usuario), borde: '#3D008D', fondo: '#EDE9FE', cambia: 'casi nunca' },
        { n: 'Python 3.14.10', de: 'imagen base', v: mb(c.python), borde: '#6B7280', fondo: '#F3F4F6', cambia: 'al subir la base' },
        { n: 'certificados, zonas horarias', de: 'imagen base', v: mb(c.sistema), borde: '#6B7280', fondo: '#F3F4F6', cambia: 'al subir la base' },
        { n: 'Debian 12', de: 'imagen base', v: mb(c.debian), borde: '#6B7280', fondo: '#E5E7EB', cambia: 'al subir la base' },
    ];
    const alto = (v) => Math.max(26, 0.62 * v);
    const texto = (v) => (v < 1 ? `${coma(1000 * v)} kB` : `${coma(v)} MB`);
    let y = 34;
    const filas = capas.map((k) => { const f = { ...k, y, h: alto(k.v) }; y += f.h + 4; return f; });
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox={`0 0 600 ${y + 10}`} className="w-full h-auto block mx-auto" style={{ minWidth: 520, maxWidth: 660 }} role="img"
                aria-label={'Capas de la imagen del servicio, de arriba abajo: ' + capas.map((k) => `${k.n} (${k.de}), ${texto(k.v)}, cambia ${k.cambia}`).join('; ') + '.'}>
                <text x="165" y="20" fontSize="11.5" textAnchor="middle" fill="#6B7280" fontWeight="700">CAPA</text>
                <text x="365" y="20" fontSize="11.5" textAnchor="middle" fill="#6B7280" fontWeight="700">TAMAÑO</text>
                <text x="500" y="20" fontSize="11.5" textAnchor="middle" fill="#6B7280" fontWeight="700">CUÁNDO CAMBIA</text>
                {filas.map((f) => (
                    <g key={f.n}>
                        <rect x="20" y={f.y} width="290" height={f.h} rx="5" fill={f.fondo} stroke={f.borde} />
                        <text x="165" y={f.y + f.h / 2 + 4} fontSize="12" textAnchor="middle" fontWeight="600">{f.n}</text>
                        <text x="365" y={f.y + f.h / 2 + 4} fontSize="12" textAnchor="middle" fontFamily="monospace">{texto(f.v)}</text>
                        <text x="500" y={f.y + f.h / 2 + 4} fontSize="11.5" textAnchor="middle" fill="#374151">{f.cambia}</text>
                    </g>
                ))}
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 2. Las capas de la imagen del servicio, con lo que cambia más a menudo arriba. El código y el usuario casi no pesan; cuatro quintas partes son el entorno virtual y Debian.</figcaption>
            <Fuente propia>a partir de <code>docker history</code> sobre <code>trm-api:cap-11</code> (arm64)</Fuente>
        </figure>
    );
};

/* Las cinco horas en que Colombia (UTC-5) y un contenedor en UTC no están en el mismo día. */
const VentanaDeCincoHoras = () => {
    const x = (h) => 120 + 20 * h; /* h: horas desde el mediodía del 14 en Colombia */
    const marca = 11 + 43 / 60;
    const horas = [0, 4, 7, 12, 16, 20, 24];
    const colombia = ['12 m.', '4 p. m.', '7 p. m.', '12 a. m.', '4 a. m.', '8 a. m.', '12 m.'];
    const utc = ['17:00', '21:00', '00:00', '05:00', '09:00', '13:00', '17:00'];
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 640 196" className="w-full h-auto" style={{ minWidth: 560 }} role="img"
                aria-label="Línea de tiempo del mediodía del 14 de diciembre al mediodía del 15, hora de Colombia. En Colombia el día 15 empieza a medianoche; en un contenedor en UTC empieza a las 7 p. m. de Colombia. Entre las 7 p. m. y la medianoche, Colombia está en el 14 y el contenedor en el 15. La comparación se hizo a las 11:43 p. m., dentro de esa ventana.">
                <rect x={x(7)} y="34" width={x(12) - x(7)} height="130" fill="#FEE2E2" />
                <text x={(x(7) + x(12)) / 2} y="26" fontSize="11.5" textAnchor="middle" fill="#B91C1C" fontWeight="700">cinco horas en días distintos</text>
                <text x="110" y="72" fontSize="12" textAnchor="end" fontWeight="700">Colombia</text>
                <rect x={x(0)} y="52" width={x(12) - x(0)} height="32" fill="#EDE9FE" stroke="#3D008D" />
                <rect x={x(12)} y="52" width={x(24) - x(12)} height="32" fill="#3D008D" stroke="#3D008D" />
                <text x={x(4)} y="72" fontSize="12" textAnchor="middle">14 de diciembre</text>
                <text x={x(18)} y="72" fontSize="12" textAnchor="middle" fill="#FFFFFF">15 de diciembre</text>
                <text x="110" y="136" fontSize="12" textAnchor="end" fontWeight="700">Contenedor</text>
                <rect x={x(0)} y="116" width={x(7) - x(0)} height="32" fill="#EDE9FE" stroke="#3D008D" />
                <rect x={x(7)} y="116" width={x(24) - x(7)} height="32" fill="#3D008D" stroke="#3D008D" />
                <text x={x(3.5)} y="136" fontSize="12" textAnchor="middle">14 de diciembre</text>
                <text x={x(18)} y="136" fontSize="12" textAnchor="middle" fill="#FFFFFF">15 de diciembre</text>
                {horas.map((h, i) => (
                    <g key={h}>
                        <text x={x(h)} y="100" fontSize="10" textAnchor="middle" fill="#374151">{colombia[i]}</text>
                        <text x={x(h)} y="162" fontSize="10" textAnchor="middle" fill="#374151">{utc[i]}</text>
                    </g>
                ))}
                {[[44, 88], [110, 151], [167, 176]].map(([a, b]) => <line key={a} x1={x(marca)} y1={a} x2={x(marca)} y2={b} stroke="#ED1E79" strokeWidth="2.5" />)}
                <text x={x(marca)} y="188" fontSize="11" textAnchor="middle" fill="#BE185D" fontWeight="700">la comparación: 11:43 p. m.</text>
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 3. Colombia está cinco horas detrás de UTC: desde las 7 p. m., para el contenedor ya es mañana.</figcaption>
            <Fuente propia>con la hora de la comparación de esta sección</Fuente>
        </figure>
    );
};

/* ------------------------------------------------------------ 1. Antes de empezar */

const AperturaSection = () => (
    <div className="prose-lp">
        <Motivacion gancho="¿Responde lo mismo en otra máquina?">
            <p>El 14 de diciembre de 2026, a las 11:43 de la noche, se le hicieron las mismas nueve peticiones a <code>trm-api</code> en dos sitios: un portátil en Bogotá y un contenedor de Docker dentro de ese mismo portátil. El código era el mismo, con los mismos paquetes. Ocho respuestas coincidieron. La novena, <code>GET /trm/ultima</code>, dio 3507,07 pesos en el portátil y 3502,50 en el contenedor. Las 142 pruebas del capítulo 10 pasaban en los dos.</p>
            <p>Esta semana metes <code>trm-api</code> en una imagen, corres su suite adentro, la dejas lista para entregar y compruebas si se comporta igual. En el camino respondes una pregunta más útil que «¿corre?»: <strong>qué fija la imagen y qué no</strong>. La hora de esas dos respuestas es una de las cosas que no fija.</p>
        </Motivacion>

        <h3>Cómo se usa este material</h3>
        <p>Semana 11 · sesión de 4 horas. Lleva Docker instalado y funcionando (<code>docker run --rm hello-world</code>), el repositorio de tu proyecto y el de <code>trm-api</code> en la etiqueta <code>cap-11</code>.</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Momento</th><th>Qué se hace</th></tr></thead>
                <tbody>
                    <tr><td>Teoría</td><td><ul>
                        <li>Del entorno virtual al contenedor, y contenedores frente a máquinas virtuales (sección 2)</li>
                        <li>La imagen base y la estructura del Dockerfile (secciones 3 y 4)</li>
                        <li>La construcción multietapa (sección 5)</li>
                    </ul></td></tr>
                    <tr><td>Práctica</td><td><ul>
                        <li>Escribir el Dockerfile y construir la imagen (secciones 3 a 5)</li>
                        <li>Ponerla en marcha: puerto, configuración, datos (sección 6)</li>
                        <li>Comprobar que la API se comporta igual dentro del contenedor (sección 7)</li>
                        <li>El reto: los datos de tu proyecto, con evidencia (sección 6)</li>
                    </ul></td></tr>
                    <tr><td>Trabajo autónomo</td><td><ul>
                        <li>Contenerizar tu proyecto y verificar la equivalencia con el entorno local (sección 9)</li>
                    </ul></td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>según el syllabus del curso (semana 11)</Fuente>

        <Box type="info" label="Lo que ya viste">
            <p className="mb-0">El entorno virtual y <code>requirements.txt</code> (capítulo 1); <code>--host 0.0.0.0</code> (capítulo 5); <code>Settings</code>, que no deja arrancar con una configuración inválida (capítulo 8); las migraciones de Alembic y el servicio que no arranca sin ellas (capítulo 9), y la suite con <code>test_entorno.py</code> (capítulo 10). Aquí se usan sin volver a explicarlos.</p>
        </Box>

        <Box type="info" label="Lo que entregas esta semana">
            <p className="mb-0">Dos cosas, en el repositorio de siempre. El <strong>reto</strong> de la sección 6, sobre <code>trm-api</code>. Y el <strong>trabajo autónomo</strong> de la sección 9, sobre tu proyecto. <code>trm-api</code> en <code>cap-11</code> agrega <code>Dockerfile</code>, <code>.dockerignore</code>, <code>compose.yaml</code>, <code>requirements-dev.txt</code>, <code>requirements.lock</code> y <code>scripts/comparar.py</code>; y en <code>src/</code> cambia una sola función, <code>hoy()</code>, que es la de la novena respuesta.</p>
        </Box>

        <Box type="tip" label="Con qué se ejecutó lo que vas a leer">
            <p className="mb-0">Docker 29.8.2 en un Mac con procesador arm64, el 14 y el 15 de diciembre de 2026. Los tamaños y los tiempos son de esa máquina: en la tuya cambian, y con otro procesador cambian también los tamaños. Los identificadores (<code>sha256:…</code>, el de cada contenedor) son distintos en cada corrida.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 2. Del entorno al contenedor */

const ContenedorSection = () => (
    <div className="prose-lp">
        <h3>Qué hay debajo de tu código</h3>
        <p>Un entorno virtual se crea sobre una instalación de Python que ya existe, su Python base <Cita k='python-doc-venv' loc='«venv — Creation of virtual environments»' />. Aísla los paquetes; lo que está debajo lo pone la máquina. Este guion pregunta qué hay ahí:</p>
        <CodeBlock title="entorno.py" lang="python" code={CODIGO_ENTORNO} />
        <p>Corrido en el portátil y dentro de la imagen de <code>trm-api</code> que vas a construir:</p>
        <CodeBlock lang="shell" code={SALIDA_ENTORNO} />
        <p>Ninguna línea coincide, aunque <code>arm64</code> y <code>aarch64</code> son dos nombres del mismo tipo de procesador. Los paquetes de <code>requirements.txt</code> son los mismos en los dos sitios y, aun así, cambian el sistema, la versión de Python, la de SQLite y la de OpenSSL, la zona horaria y el usuario. Casi todo eso lo puede fijar una imagen.</p>

        <h3>Qué es un contenedor</h3>
        <p>Un contenedor es un proceso corriente de tu computador que corre aislado: ve su propio sistema de archivos, sus propios procesos y su propia red, y se le puede poner un tope de memoria y de CPU <Cita k='docker-doc-what-is-a-container' loc='«What a container is»' />. En Linux ese aislamiento lo da el núcleo del sistema: los <em>namespaces</em> hacen que un proceso vea como propio un recurso global, como la lista de procesos o la red <Cita k='man7-namespaces' loc='«DESCRIPTION»' />, y los <em>cgroups</em> limitan y miden cuánto usa <Cita k='man7-cgroups' loc='«DESCRIPTION»' />.</p>
        <p>Los archivos que ve salen de una <strong>imagen</strong>: un paquete con los archivos del sistema operativo, Python, las dependencias, el código y ajustes como qué comando correr. Una imagen ya construida no cambia: para cambiarla se construye otra <Cita k='docker-doc-what-is-a-container' loc='«What an image is»' />. La imagen es a un contenedor lo que una clase a sus objetos: de una salen muchos.</p>

        <h3>Contenedor o máquina virtual</h3>
        <p>Una máquina virtual arranca un sistema operativo completo, con su propio núcleo. Un contenedor no: todos los de una máquina comparten el núcleo de esa máquina. Por eso arranca en más o menos un segundo, y por eso el aislamiento de la máquina virtual es más fuerte <Cita k='docker-doc-what-is-a-container' loc='«Containers versus virtual machines»' />.</p>
        <p>Entonces, ¿cómo corre un contenedor de Linux en un Mac? Dentro de una máquina virtual pequeña con Linux, que Docker Desktop administra por ti en macOS y en Windows <Cita k='docker-doc-what-is-a-container' loc='«Containers versus virtual machines»' />. En la salida de arriba se ve: el portátil es <code>Darwin</code>, y el contenedor dice <code>Linux 7.2.12-orbstack</code>, que es el núcleo de la máquina virtual de OrbStack, el programa con el que se ejecutó. Ese número no lo pone la imagen.</p>

        <h3>Qué fija cada herramienta</h3>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Lo que puede cambiar</th><th>Entorno virtual y <code>requirements.txt</code></th><th>Imagen</th></tr></thead>
                <tbody>
                    <tr><td>Los paquetes de Python que nombras</td><td>Sí</td><td>Sí</td></tr>
                    <tr><td>Los paquetes que esos arrastran</td><td>No, salvo con un archivo de bloqueo (sección 5)</td><td>Los de esa imagen, sí; los de la próxima construcción, solo con el archivo de bloqueo</td></tr>
                    <tr><td>La versión de Python</td><td>No: usa la instalada</td><td>Sí</td></tr>
                    <tr><td>SQLite, OpenSSL, la biblioteca C</td><td>No</td><td>Sí</td></tr>
                    <tr><td>El núcleo del sistema y el procesador</td><td>No</td><td>No: los pone la máquina</td></tr>
                    <tr><td>El reloj, los datos y lo que responde datos.gov.co</td><td>No</td><td>No</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>con criterio del docente, a partir de la salida de <code>entorno.py</code> y de las ejecuciones de este capítulo</Fuente>
        <p>Las dos últimas filas son el tema de las secciones 7 y 8. Del núcleo y del procesador lo dice la propia documentación de Docker: empaquetar en contenedores resuelve solo una parte del «en mi máquina funciona», porque un contenedor comparte el núcleo del anfitrión y su código tiene que ser compatible con esa arquitectura <Cita k='docker-doc-multi-platform' loc='«Why multi-platform builds?»' />.</p>

        <Ejercicio tipo="E7"><MCQ
            pregunta={<>En la salida de <code>entorno.py</code>, el portátil tiene SQLite 3.53.0 y el contenedor, 3.40.1. Los dos entornos se instalaron con las mismas versiones de paquetes. ¿Qué te dice?</>}
            opciones={[
                { texto: 'Que requirements.txt tiene un error: le falta la línea sqlite3==3.53.0', correcta: false },
                { texto: 'Que SQLite no es un paquete de pip: llega con el sistema o con Python', correcta: true, justificacion: 'El módulo sqlite3 es de la biblioteca estándar y usa la biblioteca SQLite que encontró el Python instalado. requirements.txt no la puede fijar. La imagen sí, porque trae esa biblioteca como un archivo más.' },
                { texto: 'Que el contenedor instaló una versión vieja y hay que correr pip install --upgrade', correcta: false },
                { texto: 'Que las dos salidas no se pueden comparar, porque una es de macOS y la otra de Linux', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 3. El primer Dockerfile */

const PrimeroSection = () => (
    <div className="prose-lp">
        <h3>Seis líneas</h3>
        <p>Un <code>Dockerfile</code> es la receta de una imagen. Este es el más corto que sirve para algo: deja adentro el repositorio y las herramientas, y corre la suite.</p>
        <CodeBlock title="Dockerfile.primero" lang="dockerfile" code={CODIGO_PRIMERO} />
        <ul>
            <li><strong><code>FROM</code></strong> dice de qué imagen se parte. La parte <code>3.14.10-slim-bookworm</code> es la etiqueta: Python 3.14.10 sobre Debian 12, cuyo nombre clave es <em>bookworm</em>.</li>
            <li><strong><code>WORKDIR</code></strong> crea la carpeta y se para en ella: las instrucciones que siguen, y el contenedor, trabajan ahí.</li>
            <li><strong><code>COPY</code></strong> trae archivos de tu carpeta a la imagen.</li>
            <li><strong><code>RUN</code></strong> ejecuta un comando mientras se construye, y guarda el resultado en una capa nueva <Cita k='docker-doc-dockerfile' loc='«RUN»' />.</li>
            <li><strong><code>CMD</code></strong> no ejecuta nada al construir: anota el comando que correrá el contenedor. Solo vale el último, y lo que escribas al final de <code>docker run</code> lo reemplaza <Cita k='docker-doc-dockerfile' loc='«CMD»' />.</li>
        </ul>
        <p>Construir da una imagen; correr esa imagen da un contenedor:</p>
        <CodeBlock lang="shell" code={SALIDA_PRIMERO} />
        <p>Son las 142 pruebas del capítulo 10 y cinco de esta semana, en Linux y con Python 3.14.10, en una máquina que no tiene que tener Python. <code>test_entorno.py</code> corre con las demás: los paquetes que nombra el proyecto están en la versión fijada. Con <code>--rm</code>, el contenedor se borra al terminar.</p>

        <h3>La imagen base</h3>
        <p><code>python</code> es una imagen oficial de Docker Hub. Su variante <code>slim</code> no trae los paquetes corrientes de Debian, solo los mínimos para correr Python. La misma página recomienda la variante completa, salvo que el espacio sea una restricción y la máquina solo tenga esa imagen, y avisa que con <code>slim</code> puede fallar <code>pip install</code> de un paquete que haya que compilar <Cita k='docker-hub-python' loc='«python:&lt;version&gt;-slim»' />. El curso usa <code>slim</code> porque la imagen va a viajar a un servidor, y porque ninguno de los paquetes de <code>trm-api</code> se compila al instalar: en PyPI, los 26 que usa el servicio tienen una <em>rueda</em>, un archivo listo para instalar, que sirve en Linux con arm64 y con amd64. Por eso el <code>Dockerfile</code> no instala un compilador.</p>
        <p>La misma página aconseja nombrar la versión de Debian, como aquí <code>bookworm</code>, si vas a instalar paquetes del sistema: así se rompe menos cuando sale una versión nueva <Cita k='docker-hub-python' loc='«python:&lt;version&gt;»' />. Debian 12 ya no recibe el soporte normal: desde el 11 de junio de 2026 está en soporte de largo plazo, hasta el 30 de junio de 2028 <Cita k='debian-doc-lts' loc='«Debian Long Term Support»' />. Le sirve a este semestre; un proyecto que empiece en 2028 debería partir de otra.</p>

        <Ejercicio tipo="E2"><MCQ
            pregunta={<>Corres la imagen así: <code>docker run --rm trm-api:primero python --version</code>. ¿Qué pasa?</>}
            opciones={[
                { texto: 'Corre la suite y después imprime la versión de Python', correcta: false },
                { texto: 'Imprime Python 3.14.10 y no corre la suite', correcta: true, justificacion: 'Lo que va después del nombre de la imagen reemplaza el CMD. Es lo que permite entrar a mirar una imagen sin cambiarla: docker run --rm trm-api:primero ls, por ejemplo.' },
                { texto: 'Falla, porque la imagen solo puede correr su CMD', correcta: false },
                { texto: 'Imprime la versión de Python instalada en tu máquina', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 4. Capas, caché y contexto */

const CapasSection = () => (
    <div className="prose-lp">
        <h3>El orden decide cuánto esperas</h3>
        <p>Una imagen es una pila de capas, y cada capa es un conjunto de cambios en archivos <Cita k='docker-doc-what-is-a-container' loc='«What an image is»' />. Al construir, Docker recorre las instrucciones en orden y se pregunta, en cada una, si puede reusar la capa de la vez anterior. Para <code>COPY</code> mira si cambió alguno de los archivos; para <code>RUN</code>, solo el texto del comando. Y cuando una capa no sirve, tampoco sirven las que siguen <Cita k='docker-doc-cache-invalidation' loc='«General rules»' />.</p>
        <p>Por eso <code>Dockerfile.primero</code> copia los requisitos, instala y solo después copia el resto. Tras cambiar una línea de <code>src/app.py</code>:</p>
        <CodeBlock lang="shell" code={SALIDA_CACHE} />
        <p>La instalación sale de la caché (<code>CACHED</code>) y solo se repite la última copia. Si <code>COPY . .</code> va antes de <code>pip install</code>, el mismo cambio obliga a instalar todo otra vez:</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Orden</th><th>Reconstruir tras cambiar <code>src/app.py</code></th></tr></thead>
                <tbody>
                    <tr><td>Los requisitos, <code>pip install</code> y después el código</td><td>1,2 s</td></tr>
                    <tr><td>Todo el repositorio y después <code>pip install</code></td><td>13,4 s</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>a partir de la ejecución del 2026-12-15 con <code>trm-api</code> (<code>cap-11</code>)</Fuente>
        <p>La regla es de la documentación: de lo que menos cambia a lo que más cambia <Cita k='docker-doc-cache-invalidation' loc='«General rules»' />. Tiene una consecuencia menos cómoda: si no cambian ni el texto de un <code>RUN</code> ni nada de lo anterior, la capa se reusa aunque haya versiones nuevas en internet, y reconstruir una semana después trae los mismos paquetes <Cita k='docker-doc-cache-invalidation' loc='«RUN instructions»' />. Para empezar de cero está <code>docker build --no-cache</code>.</p>

        <TablaTraza
            titulo="Traza: ¿qué se repite?"
            enunciado={<>Construiste <code>Dockerfile.primero</code> y todo quedó en la caché. Para cada cambio, di desde qué línea se vuelve a ejecutar la construcción, de la 1 (<code>FROM</code>) a la 6 (<code>CMD</code>), o 0 si no se repite nada. Cada fila parte de la misma caché.</>}
            codigo={CODIGO_PRIMERO}
            lang="dockerfile"
            columnas={[
                { clave: 'cambio', titulo: 'Lo que cambias' },
                { clave: 'desde', titulo: 'Se repite desde la línea' },
            ]}
            ocultas={['desde']}
            filas={[
                { cambio: 'una línea de src/app.py', desde: '5' },
                { cambio: 'la versión de numpy en requirements.txt', desde: '3' },
                { cambio: 'la etiqueta de FROM', desde: '1' },
                { cambio: 'quitas --no-cache-dir de pip install', desde: '4' },
                { cambio: 'nada, pero salió una versión nueva de idna en PyPI', desde: '0' },
            ]}
            pista="COPY mira los archivos que copia; RUN, solo su texto. Ninguna de las dos mira lo que hay en PyPI."
        />

        <h3>El contexto: lo que el constructor puede ver</h3>
        <p>El punto final de <code>docker build .</code> es el <em>contexto</em>: el conjunto de archivos a los que la construcción tiene acceso <Cita k='docker-doc-context' loc='«What is a build context?»' />. No se envía entero por anticipado. El constructor va pidiendo los archivos que necesita <Cita k='docker-doc-context' loc='«Local context»' />, y con <code>COPY . .</code> los necesita todos. En una copia de <code>trm-api</code> con su entorno virtual adentro:</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Qué copia el Dockerfile</th><th><code>.dockerignore</code></th><th>Contexto transferido</th></tr></thead>
                <tbody>
                    <tr><td><code>COPY . .</code></td><td>No</td><td>193,24 MB</td></tr>
                    <tr><td><code>COPY . .</code></td><td>Sí</td><td>1,07 MB</td></tr>
                    <tr><td><code>COPY src ./src</code></td><td>No</td><td>45 kB</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>a partir de la ejecución del 2026-12-15, con <code>docker build --progress plain</code></Fuente>
        <p>El tamaño es lo de menos. Sin <code>.dockerignore</code>, <code>COPY . .</code> mete en la imagen el <code>.env</code>, la base <code>trm.db</code>, la carpeta <code>.git</code> y un entorno virtual de otro sistema. <code>trm-api</code> lo resuelve al revés de lo usual: excluye todo y nombra lo que entra.</p>
        <CodeBlock title=".dockerignore" lang="text" code={CODIGO_DOCKERIGNORE} />
        <p>Una línea que empieza con <code>!</code> es una excepción, y gana la última que coincide con el archivo <Cita k='docker-doc-context' loc='«Negating matches»' />. La ventaja es qué pasa con un olvido: en una lista de exclusiones, lo que olvidas entra; en esta, lo que olvidas se queda afuera, que es el error menos grave, pero no siempre avisa. Le pasó a <code>trm-api</code>: sin <code>!.env.example</code>, la prueba que revisa ese archivo no lo encontraba en la imagen y pasaba sin comprobar nada. Ahora exige que el archivo exista, y un olvido así rompe la suite.</p>

        <h3>Un secreto no se borra</h3>
        <p>¿Y si el <code>.env</code> entra y lo borras en la línea siguiente? Antes de abrir la salida, piensa qué es una capa:</p>
        <Accordion items={[
            { titulo: 'Ver salida', contenido: (<CodeBlock lang="shell" code={SALIDA_SECRETO} />) },
            { titulo: 'El guion que busca en las capas (buscar_en_capas.py)', contenido: (<CodeBlock title="buscar_en_capas.py" lang="python" code={CODIGO_BUSCAR} />) },
        ]} />
        <p>El contenedor no ve el archivo, pero la imagen lo lleva. <code>RUN rm</code> agrega una capa que lo marca como borrado; la capa de <code>COPY</code> sigue debajo, y quien tenga la imagen la puede leer. Tampoco sirve pasarlo con <code>ARG</code> o con <code>ENV</code>: los dos persisten en la imagen final, y para un secreto que haga falta al construir están los <em>secret mounts</em> <Cita k='docker-doc-secrets' loc='«Build secrets»' />. <code>trm-api</code> no necesita ninguno al construir: su configuración llega al arrancar (sección 6).</p>

        <OrdenaPasos
            titulo="Un Dockerfile que aprovecha la caché"
            enunciado={<>Ordena estas instrucciones para que cambiar una línea de <code>src/</code> no vuelva a instalar los paquetes.</>}
            lang="dockerfile"
            pasos={[
                'FROM python:3.14.10-slim-bookworm',
                'WORKDIR /srv/mi-proyecto',
                'COPY requirements.lock .',
                'RUN pip install --no-cache-dir --require-hashes -r requirements.lock',
                'COPY src ./src',
                'CMD ["uvicorn", "app:app", "--app-dir", "src", "--host", "0.0.0.0"]',
            ]}
            pista="Lo que menos cambia va primero. RUN necesita el archivo que lee, y CMD queda al final: es lo que hará el contenedor."
        />
    </div>
);

/* ------------------------------------------------------------ 5. Varias etapas, sin privilegios */

const EtapasSection = () => (
    <div className="prose-lp">
        <h3>Lo que sobra en producción</h3>
        <p><code>trm-api:primero</code> ocupa 419 MB y lleva pytest, mypy, Hypothesis y la suite. Sirven para comprobar, no para atender peticiones. Con varias etapas, un mismo <code>Dockerfile</code> tiene varios <code>FROM</code>: cada uno empieza una etapa, y con <code>COPY --from</code> se trae de otra solo lo que se elige; lo demás se queda atrás <Cita k='docker-doc-multi-stage' loc='«Use multi-stage builds»' />. Este es el de <code>cap-11</code>:</p>
        <CodeBlock title="Dockerfile" lang="dockerfile" code={CODIGO_DOCKERFILE} />
        <EtapasDelDockerfile />
        <p><code>docker build</code> construye la última etapa, <code>servicio</code>. Con <code>--target</code> se detiene en otra. Uno de los usos que sugiere la documentación es una etapa de depuración con todas las herramientas y otra de producción, ligera <Cita k='docker-doc-multi-stage' loc='«Stop at a specific build stage»' />. Aquí las herramientas son las de probar:</p>
        <CodeBlock lang="shell" code={SALIDA_PRUEBAS} />
        <p><code>pruebas</code> parte del entorno virtual de <code>constructor</code> y le agrega las herramientas. Probar una imagen dice algo de la otra si lo que comparten es igual, y se comprobó con <code>pip freeze</code>: los 26 paquetes del servicio tienen la misma versión en las dos, y el código es el mismo; lo que agrega <code>servicio</code>, como el usuario, el sondeo y el <code>CMD</code>, se prueba arrancándola, en la sección 6.</p>

        <Ejercicio tipo="E7"><MCQ
            pregunta={<>La etapa <code>pruebas</code> ocupa 423 MB y la imagen de una sola etapa, 419. ¿Qué adelgaza entonces la de <code>servicio</code>, que ocupa 305?</>}
            opciones={[
                { texto: 'Tener varias etapas: cada FROM comprime las capas de la anterior', correcta: false },
                { texto: 'No llevar las herramientas: pytest, mypy, Hypothesis y las demás', correcta: true, justificacion: 'La capa de las herramientas pesa 116 MB, y esa es casi toda la diferencia. Las etapas no adelgazan por sí solas: permiten elegir qué no copiar. Si servicio partiera de pruebas, pesaría más que ella.' },
                { texto: 'Partir de slim: las otras dos imágenes parten de la variante completa', correcta: false },
                { texto: 'Borrar el compilador de C con el que se instaló NumPy en constructor', correcta: false },
            ]}
        /></Ejercicio>

        <h3>Qué pesa en lo que queda</h3>
        <CapasDelServicio />
        <p>Docker muestra otras cifras para la misma imagen. En la instalación con la que se hizo el capítulo, <code>docker images</code> dice 390 MB de uso en disco, que son las capas más su copia comprimida, y 84 MB de contenido, que es esa copia: más o menos lo que se descarga. Cuando alguien te pida «una imagen de menos de tantos megas», pregunta cuál de las tres se mide.</p>

        <h3>Tres archivos de requisitos</h3>
        <p>Para dejar fuera las herramientas hay que poder nombrarlas aparte. <code>cap-11</code> parte en dos el <code>requirements.txt</code> del capítulo 10 y agrega un tercero:</p>
        <CodeBlock title="requirements.txt" lang="text" code={CODIGO_REQUISITOS} />
        <CodeBlock title="requirements-dev.txt" lang="text" code={CODIGO_REQUISITOS_DEV} />
        <CodeBlock title="requirements.lock (unas líneas)" lang="text" code={CODIGO_LOCK} />
        <p>El tercero es un <em>archivo de bloqueo</em>, y cierra la pregunta que dejó abierta el capítulo 10. <code>requirements.txt</code> nombra 9 paquetes, y al instalarlos llegan otros 17 cuya versión no fija. No es un problema teórico: los mismos requisitos, resueltos el 8 y el 15 de diciembre de 2026, dieron dos versiones de <code>idna</code>, la 3.21 y la 3.22. <code>requirements.lock</code> fija los 26, cada uno con los hashes de sus archivos, y <code>--require-hashes</code> obliga a pip a comprobarlos <Cita k='pip-doc-secure-installs' loc='«Forcing Hash-checking mode»' />.</p>
        <p>Lo genera <code>uv</code>, una herramienta que instalas solo para esto; para instalar lo que dice el archivo basta pip. La opción <code>--universal</code> intenta que un solo archivo sirva en todos los sistemas y arquitecturas <Cita k='uv-doc-cli' loc='«uv pip compile»' />. pip tiene su propio comando, <code>pip lock</code>, todavía experimental, pero su archivo solo garantiza servir en la versión de Python y la plataforma donde se hizo <Cita k='pip-doc-lock' loc='«Description»' />. Se comprobó: el que se hizo en arm64 no se pudo instalar en amd64, porque no tenía anotada ninguna rueda de <code>charset-normalizer</code> que sirviera ahí.</p>
        <p>Tres archivos se pueden contradecir. <code>tests/test_entorno.py</code> ahora lee los tres y tiene una prueba nueva para el olvido más probable:</p>
        <CodeBlock title="tests/test_entorno.py (la prueba nueva)" lang="python" code={CODIGO_TEST_LOCK} />

        <h3>Un usuario sin privilegios</h3>
        <p><code>docker run --rm trm-api:primero id</code> responde <code>uid=0(root)</code>: si nadie dice otra cosa, el servicio correría como root. <code>USER</code> fija el usuario para las instrucciones que siguen en la etapa y para el <code>CMD</code> <Cita k='docker-doc-dockerfile' loc='«USER»' />. El de <code>trm-api</code> es <code>trm</code>, con el identificador 1001 escrito, porque el que se asigna solo es el siguiente que esté libre, y nada garantiza que sea siempre el mismo <Cita k='docker-doc-best-practices' loc='«USER»' />.</p>
        <CodeBlock lang="shell" code={SALIDA_USUARIO} />
        <p>La segunda orden explica por qué importa. La línea <code>0 0 4294967295</code> dice que, dentro del contenedor, el usuario 0 es el usuario 0 de afuera: con la configuración por defecto, root adentro es el mismo usuario 0 para el núcleo, aunque Docker le quite parte de sus poderes. Docker puede traducir los identificadores, pero hay que activarlo; y la mejor manera de prevenir que alguien escale privilegios desde un contenedor es que la aplicación corra sin ellos <Cita k='docker-doc-userns' loc='«Isolate containers with a user namespace»' />.</p>
        <p>Lo demás sale de quién es dueño de qué. <code>COPY</code> deja los archivos a nombre de root, y el servicio los lee pero no los puede cambiar: si alguien logra ejecutar código a través de la API, no puede reescribirla. De las carpetas del proyecto, la única donde <code>trm</code> puede escribir es <code>/datos</code>, la de la base.</p>

        <Emparejamiento
            titulo="¿Qué pasaría sin esta línea?"
            enunciado="Relaciona cada línea del Dockerfile de trm-api con lo que pasaría si la quitaras."
            lang="dockerfile"
            etiquetaIzq="La línea"
            etiquetaDer="Sin ella"
            izquierda={[
                'USER trm',
                'COPY --from=constructor /opt/venv /opt/venv',
                'RUN … mkdir /datos && chown trm:trm /datos',
                'HEALTHCHECK …',
                'COPY migraciones ./migraciones',
            ]}
            derecha={[
                'alembic upgrade head no encuentra qué aplicar, y el contenedor se detiene',
                'El servicio corre como root',
                'Docker no sabe si el servicio responde: solo si el proceso vive',
                'No hay uvicorn ni alembic en la imagen',
                'El servicio no puede crear su base de datos',
            ]}
            solucion={[1, 3, 4, 2, 0]}
        />

        <p>Para comprobar lo que no está, se entra a mirar:</p>
        <CodeBlock lang="shell" code={SALIDA_ADENTRO} />
        <p>Ningún <code>.env</code>, ninguna base, ninguna prueba y ningún pytest. Son parte de lo que revisa el criterio C9 del Taller del Corte II.</p>
    </div>
);

/* ------------------------------------------------------------ 6. El contenedor en marcha */

const MarchaSection = () => (
    <div className="prose-lp">
        <h3>Arrancar y mirar</h3>
        <CodeBlock lang="shell" code={SALIDA_ARRANCAR} />
        <p>En pocas líneas pasaron cuatro cosas:</p>
        <ul>
            <li><strong>El puerto.</strong> <code>-p 127.0.0.1:8000:8000</code> conecta el 8000 de tu máquina con el 8000 del contenedor. <code>EXPOSE</code> no publica nada: solo documenta qué puerto se piensa publicar <Cita k='docker-doc-dockerfile' loc='«EXPOSE»' />. El <code>127.0.0.1</code> importa: sin él, el puerto queda abierto también para el resto de la red, porque publicar un puerto es inseguro por defecto <Cita k='docker-doc-port-publishing' loc='«Publishing ports»' />.</li>
            <li><strong>Las migraciones.</strong> El <code>CMD</code> las corre antes de levantar uvicorn, y por eso una base vacía queda lista. La guía de FastAPI propone lo mismo para un contenedor solo: los pasos previos, en el mismo contenedor, justo antes de la aplicación. Si hay varios contenedores iguales a la vez, sugiere que los haga uno aparte <Cita k='fastapi-doc-docker' loc='«Previous Steps Before Starting and Containers»' />.</li>
            <li><strong>El sondeo.</strong> <code>HEALTHCHECK</code> le dice a Docker cómo comprobar que el contenedor funciona, y así detecta un servidor que sigue vivo pero ya no atiende <Cita k='docker-doc-dockerfile' loc='«HEALTHCHECK»' />. El estado pasa de <code>starting</code> a <code>healthy</code>. Usa Python porque <code>slim</code> no trae <code>curl</code>, y lee <code>PORT</code> porque el servicio también lo lee. Docker solo lo informa: con <code>--restart always</code>, un contenedor <code>unhealthy</code> siguió corriendo y no se reinició ninguna vez.</li>
            <li><strong>El registro.</strong> Lo que el servicio imprime sale por <code>docker logs</code>.</li>
        </ul>

        <h3>Configurar sin reconstruir</h3>
        <p>La configuración de <code>trm-api</code> son variables de entorno (capítulo 8), y <code>docker run -e</code> las define o reemplaza las que puso <code>ENV</code> <Cita k='docker-doc-run' loc='«Set environment variables (-e, --env, --env-file)»' />. La misma imagen sirve con otra configuración, y una configuración inválida sigue sin arrancar:</p>
        <CodeBlock lang="shell" code={SALIDA_INVALIDA} />
        <p>La base está en <code>DATABASE_URL</code>, sin el prefijo <code>TRM_</code>, y el puerto en <code>PORT</code>, porque son nombres corrientes: una plataforma que ya los use configura la imagen sin cambiarla. Render, por ejemplo, recomienda escuchar en el puerto que diga <code>PORT</code>, que por defecto es el 10000 <Cita k='render-doc-web-services' loc='«Port binding»' />. Con <code>-e PORT=10000</code>, <code>trm-api</code> escucha ahí y queda <code>healthy</code>. Eso se usa en el capítulo 12.</p>
        <p>Para pasar varias variables está <code>--env-file</code>, con una trampa: no lee el archivo como lo lee Pydantic.</p>
        <Accordion items={[{ titulo: 'Ver la trampa de las comillas', contenido: (<CodeBlock lang="shell" code={SALIDA_COMILLAS} />) }]} />
        <p>El mismo archivo, como <code>.env</code> y leído por <code>pydantic-settings</code>, da <code>0.99</code>. Docker deja las comillas como parte del valor. En un archivo que vayan a leer los dos, los valores van sin comillas.</p>

        <h3>Detener bien</h3>
        <p><code>docker stop</code> le envía <code>SIGTERM</code> al proceso principal y, si no termina en un plazo, <code>SIGKILL</code> <Cita k='docker-doc-stop' loc='«Description»' />. La primera señal deja cerrar conexiones; la segunda no deja hacer nada. Con el <code>CMD</code> de <code>trm-api</code>:</p>
        <CodeBlock lang="shell" code={SALIDA_PARAR} />
        <p>Y con el mismo comando sin la palabra <code>exec</code>:</p>
        <CodeBlock lang="shell" code={SALIDA_PARAR_SIN} />
        <p>La diferencia está en quién es el proceso 1. Sin <code>exec</code> es <code>sh</code>, que no le pasó la señal a uvicorn (en el registro no aparece su cierre): Docker espera diez segundos, mata todo y el contenedor sale con 137. Con <code>exec</code>, uvicorn reemplaza a <code>sh</code>, recibe la señal y cierra en orden. La guía de FastAPI recomienda por la misma razón la forma <em>exec</em> de <code>CMD</code>, la de la lista entre corchetes <Cita k='fastapi-doc-docker' loc='«Use CMD - Exec Form»' />. Aquí la lista empieza con <code>sh -c</code>, porque hacen falta dos comandos y una variable, y la forma de lista no reemplaza variables por sí sola <Cita k='docker-doc-dockerfile' loc='«Variable substitution»' />; por eso el <code>exec</code> va adentro.</p>

        <DetectaError
            titulo="Arranca y nadie lo alcanza"
            enunciado={<>Este <code>Dockerfile</code> construye, y <code>docker logs</code> dice que uvicorn está corriendo. Pero <code>curl http://127.0.0.1:8000/health</code>, desde la máquina, responde <code>Empty reply from server</code>, aunque el contenedor se levantó con <code>-p 127.0.0.1:8000:8000</code>. <strong>¿Qué línea causa el problema?</strong></>}
            lang="dockerfile"
            lineas={CODIGO_DOCKERFILE_MALO}
            lineaCorrecta={9}
            tipos={[
                'Error de dirección: uvicorn escucha solo en 127.0.0.1, el del contenedor.',
                'Error de puerto: EXPOSE abre el 8000 dentro y falta abrirlo afuera.',
                'Error de permisos: un usuario sin privilegios no puede abrir el puerto 8000.',
                'Error de orden: CMD va antes de EXPOSE para que el puerto exista al arrancar.',
            ]}
            tipoCorrecto={0}
            consecuencias={[
                'El contenedor se detiene apenas termina de arrancar.',
                'El servicio responde dentro del contenedor, y desde afuera no.',
                'El servicio responde desde afuera, pero solo la primera petición.',
                'La imagen no se construye en una máquina con otro procesador.',
            ]}
            consecuenciaCorrecta={1}
            explicacion={<>El contenedor tiene su propia red, y su <code>127.0.0.1</code> es él mismo. uvicorn escucha ahí si no se le dice otra cosa <Cita k='uvicorn-doc-settings' loc='«Socket Binding»' />. Lo que llega por el puerto publicado entra por otra interfaz del contenedor, y ahí no escucha nadie.</>}
            impacto={<>El arreglo es <code>--host 0.0.0.0</code>. Es la razón por la que el criterio B9 del Taller pide que <code>/health</code> responda desde el anfitrión: un <code>curl</code> dentro del contenedor no detecta este error.</>}
        />
        <Accordion items={[{ titulo: 'La misma falla, con trm-api', contenido: (<CodeBlock lang="shell" code={SALIDA_HOST} />) }]} />

        <h3>¿Dónde quedan los datos?</h3>
        <p>Es la pregunta de la demo del Taller del Corte II. Cada contenedor tiene, encima de las capas de la imagen, una capa delgada donde escribe <Cita k='docker-doc-what-is-a-container' loc='«What an image is»' />. Crea una exposición, reinicia, borra el contenedor y levanta otro:</p>
        <CodeBlock lang="shell" code={SALIDA_SIN_VOLUMEN} />
        <p><code>docker restart</code> detiene y arranca el mismo contenedor, con su capa: la exposición sigue. <code>docker rm</code> lo borra con todo lo que escribió, y el contenedor nuevo parte de la imagen, que no tiene datos. Para que sobrevivan hay que guardarlos fuera, en un <strong>volumen</strong>: lo administra Docker y conserva su contenido aunque se borre el contenedor que lo usaba <Cita k='docker-doc-storage' loc='«Volume mounts»' />.</p>
        <CodeBlock lang="shell" code={SALIDA_CON_VOLUMEN} />
        <p>El volumen se monta en <code>/datos</code>, que es donde <code>DATABASE_URL</code> pone la base. La primera vez, un volumen vacío recibe una copia de lo que la imagen tenía en esa carpeta <Cita k='docker-doc-volumes' loc='«Mounting a volume over existing data»' />. En un volumen nuevo, <code>ls -ld /datos</code> muestra además que quedó a nombre de <code>trm</code>, como en la imagen.</p>
        <Accordion items={[{ titulo: 'El error que vas a ver: un volumen con archivos de root', contenido: (<>
            <p>Si el volumen ya tenía archivos, se quedan como estaban. Aquí alguien corrió una migración como root:</p>
            <CodeBlock lang="shell" code={SALIDA_ROOT} />
            <p>El servicio arranca y lee, pero no puede escribir. Se arregla cambiando el dueño y reiniciando: el contenedor que ya estaba corriendo tenía la base abierta en solo lectura, y solo con el <code>chown</code> siguió respondiendo 500.</p>
        </>) }]} />

        <Box type="tip" label="Para consultar: lo mismo, escrito, con Compose">
            <p>El <code>docker run</code> de arriba ya es largo, y hay que recordarlo. Compose describe servicios, redes y volúmenes en un archivo YAML, y los levanta con un comando <Cita k='docker-doc-compose' loc='«Docker Compose»' />. El proyecto integrador lo pide. El de <code>trm-api</code>:</p>
            <CodeBlock title="compose.yaml" lang="yaml" code={CODIGO_COMPOSE} />
            <p className="mb-0"><code>docker compose up --build -d</code> construye y levanta; <code>docker compose down</code> detiene y borra el contenedor, y conserva el volumen. Con <code>down --volumes</code> también borra los datos.</p>
        </Box>

        <Box type="tip" label="Para consultar: quitar lo que no se usa">
            <p>Un servicio que solo escribe en <code>/datos</code> puede correr con el resto del sistema de archivos en solo lectura, y sin las <em>capacidades</em>, los poderes de root que Linux reparte por separado; Docker ya entrega solo una parte por defecto. Son dos recomendaciones de la guía de OWASP <Cita k='owasp-docker' loc='«RULE #3», «RULE #8»' />:</p>
            <CodeBlock lang="shell" code={SALIDA_SOLO_LECTURA} />
            <p className="mb-0">La misma guía recomienda pasar la imagen por un escáner, que busca vulnerabilidades conocidas, secretos y errores de configuración <Cita k='owasp-docker' loc='«RULE #9»' />.</p>
        </Box>

        <h3>El reto</h3>
        <Ejercicio tipo="E8"><Reto
            titulo="Tu imagen, con evidencia"
            solucion={<Box type="tip" label="Cómo saber que está bien">
                <ol className="list-decimal ml-5 space-y-1 mb-0">
                    <li><code>docker run --rm &lt;imagen&gt; id</code> no dice <code>uid=0</code>.</li>
                    <li>La búsqueda dentro de la imagen no encuentra <code>.env</code> ni archivos <code>.db</code>, y tampoco <code>buscar_en_capas.py</code> en sus capas. El guion pide la ruta completa y sin la barra inicial, como <code>srv/trm-api/.env</code>.</li>
                    <li><code>/health</code> responde desde la máquina, y <code>docker ps</code> dice <code>healthy</code>.</li>
                    <li>La lista de exposiciones sigue igual tras el reinicio, sale vacía tras borrar el contenedor y, con el volumen, sobrevive a los dos. Cada resultado está explicado con la palabra <em>capa</em> o la palabra <em>volumen</em>, y no con «se borró».</li>
                    <li><code>docker stop</code> tarda menos de dos segundos y el contenedor sale con 0.</li>
                </ol>
            </Box>}>
            <ol className="list-decimal ml-5 space-y-2">
                <li>En una rama de tu copia de <code>trm-api</code> (<code>cap-10</code>), escribe tu propio <code>Dockerfile</code>, sin copiar el de este capítulo: multietapa, con la base fijada, usuario sin privilegios, <code>HEALTHCHECK</code> y <code>.dockerignore</code>.</li>
                <li>Comprueba las cinco cosas de la lista: el usuario, lo que no está en la imagen, la respuesta desde tu máquina, los datos en los tres casos (reinicio, contenedor nuevo, contenedor nuevo con volumen) y la detención.</li>
                <li>Guarda los comandos con su salida en <code>CONTENEDOR.md</code>, y explica en una frase cada resultado de los datos.</li>
                <li>Quita <code>exec</code> o <code>--host</code> a propósito, muestra la falla y di cómo la reconocerías en un proyecto ajeno.</li>
            </ol>
            <p className="mb-0"><strong>Entregas:</strong> el enlace a la rama, con el <code>Dockerfile</code>, el <code>.dockerignore</code> y <code>CONTENEDOR.md</code>.</p>
        </Reto></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 7. ¿Se comporta igual? */

const IgualSection = () => (
    <div className="prose-lp">
        <h3>Comparar, no suponer</h3>
        <p>La suite pasa dentro de la imagen. Eso dice que el código funciona allá con datos congelados y un «hoy» fijo, que es como están escritas las pruebas. Para saber si el servicio <em>responde igual</em>, se le preguntan las mismas cosas a los dos y se comparan las respuestas:</p>
        <CodeBlock title="scripts/comparar.py" lang="python" code={CODIGO_COMPARAR} />
        <p>Las peticiones no son al azar: hay éxitos y errores, una que escribe, cálculos con un rango fijo y una que depende del día. Con <code>trm-api</code> en el portátil (puerto 8001) y en el contenedor (puerto 8000), las dos bases vacías, y todavía con la función <code>hoy()</code> del capítulo 10:</p>
        <Ejercicio tipo="E2"><MCQ
            pregunta={<>Antes de abrir la salida: es lunes 14 de diciembre, 11:43 p. m. en Bogotá. ¿Cuál de las nueve respuestas sale distinta?</>}
            opciones={[
                { texto: 'La del VaR, porque Linux y macOS redondean distinto los decimales', correcta: false },
                { texto: 'La del POST repetido, porque las dos bases de datos son distintas', correcta: false },
                { texto: 'La de /trm/ultima, porque el contenedor ya está en el día 15', correcta: true, justificacion: 'El contenedor corre en UTC, donde son las 4:43 a. m. del 15. date.today() da el día siguiente, y el servicio pide la TRM de mañana, que a esa hora ya está publicada.' },
                { texto: 'Ninguna: el código y las versiones de los paquetes son los mismos en los dos', correcta: false },
            ]}
        /></Ejercicio>
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="shell" code={SALIDA_COMPARAR} />) }]} />
        <VentanaDeCincoHoras />
        <p>Nada falló: no hay un 500 ni una excepción, y las dos respuestas tienen la forma correcta. El servicio del contenedor contestó bien otra pregunta. Y de día no se nota: la misma comparación, con el mismo código y a las 9:57 de la mañana, da cero diferencias.</p>

        <h3>Dónde se arregla</h3>
        <p><code>date.today()</code> da el día local de la máquina, y el de un contenedor es UTC si nadie dice otra cosa. Hay dos arreglos posibles. El de la izquierda se probó esa misma noche y dejó la comparación en cero diferencias; el de la derecha se comprueba más abajo, con el reloj detenido:</p>
        <Comparador
            titulo="¿En la imagen o en el código?"
            enunciado={<>Los dos hacen que <code>GET /trm/ultima</code> responda con el día de Colombia dentro de este contenedor.</>}
            lang="python"
            a={{ etiqueta: 'En la imagen', codigo: CODIGO_TZ }}
            b={{ etiqueta: 'En el código', codigo: CODIGO_HOY_AHORA }}
            pregunta={<>¿Qué pasa cuando el servicio corre sin Docker, en un servidor en UTC?</>}
            opciones={[
                { texto: 'Los dos responden bien: la zona horaria queda guardada en la base', correcta: false },
                { texto: 'El A responde mal desde las 7 p. m. y el B responde bien a toda hora', correcta: true, justificacion: 'El A depende de que alguien ponga la variable TZ en cada sitio donde corra. El B pregunta por el día de Colombia de forma explícita, y no le importa la zona de la máquina.' },
                { texto: 'El B falla, porque zoneinfo solo funciona dentro de un contenedor', correcta: false },
                { texto: 'Los dos responden mal, porque un servidor en UTC no conoce otras zonas horarias', correcta: false },
            ]}
        />
        <p><code>trm-api</code> usa el segundo. La TRM rige por días de Colombia: es una regla del dominio, no un ajuste del servidor, y las reglas del dominio van en el código. <code>zoneinfo</code> toma las zonas horarias del sistema; si no las hay, como suele pasar en Windows, las toma del paquete <code>tzdata</code>, y por eso la documentación recomienda declararlo si el proyecto debe correr en varias plataformas <Cita k='python-doc-zoneinfo' loc='«Data sources»' />. Es la línea nueva de <code>requirements.txt</code>.</p>
        <p>Esa función decide además qué guarda la caché del capítulo 9, que no conserva un rango que llega hasta hoy. Con el día equivocado, entre las 7 p. m. y la medianoche daba por terminado un día que en Colombia seguía corriendo.</p>

        <h3>Que no vuelva</h3>
        <p>La comparación encontró el error porque se hizo de noche. Una prueba no puede depender de eso, así que detiene el reloj en tres instantes:</p>
        <CodeBlock title="tests/test_zona_horaria.py" lang="python" code={CODIGO_TEST_ZONA} />
        <p>El capítulo 10 enseñó a desconfiar de una prueba que nunca ha fallado. Con el día del servidor en vez del de Colombia, en la imagen de pruebas:</p>
        <CodeBlock lang="shell" code={SALIDA_MUTANTE} />
        <p>Falla el caso de las 11:43 p. m. y ningún otro. Las 142 pruebas anteriores no podían ver este error, porque la fixture <code>cliente</code> reemplaza <code>hoy()</code> por una fecha fija: aislar el reloj hizo reproducible la suite, y dejó sin probar la función aislada.</p>
    </div>
);

/* ------------------------------------------------------------ 8. ¿Es reproducible? */

const ReproducibleSection = () => (
    <div className="prose-lp">
        <p>El syllabus pide «una imagen reproducible». La palabra promete dos cosas distintas: que <em>esta</em> imagen haga lo mismo mañana, y que <em>el mismo <code>Dockerfile</code></em> dé mañana la misma imagen. La primera casi se cumple sola; la segunda, no.</p>

        <h3>La etiqueta se mueve</h3>
        <p>Una etiqueta es un nombre que quien publica puede apuntar a otra imagen <Cita k='docker-doc-best-practices' loc='«Pin base image versions»' />. Suena a algo que le pasa a <code>latest</code>. Le pasó también a la etiqueta completa, con parche y todo:</p>
        <CodeBlock lang="shell" code={SALIDA_ETIQUETA} />
        <p>El primer comando dice qué imagen tiene el portátil bajo ese nombre; el segundo, a cuál apunta hoy Docker Hub. Mismo nombre, dos imágenes. Nüst y sus coautores lo advierten en sus reglas para <code>Dockerfile</code>s de ciencia de datos: una etiqueta con versión congela el programa, pero no la imagen, que puede cambiar, por ejemplo, para actualizar una biblioteca del sistema <Cita k='nust2020dockerfiles' loc='«Use version-specific tags»' />.</p>
        <p>El <strong>digest</strong> sí identifica una imagen exacta: con él se obtiene siempre la misma, aunque la etiqueta se mueva. Tiene un costo: renuncias a los arreglos de seguridad que habrían llegado solos, y alguien tiene que subirlo, a mano o con una herramienta que lo proponga, como Dependabot <Cita k='docker-doc-best-practices' loc='«Pin base image versions»' />. El <code>FROM</code> de <code>trm-api</code> lleva los dos, la etiqueta para las personas y el digest para Docker.</p>
        <p>Quedarse en la etiqueta tampoco garantiza arreglos. Cuando sale un parche nuevo, la etiqueta del anterior suele quedar disponible, pero ya no se reconstruye <Cita k='docker-library-faq' loc='«What do you mean by &quot;Supported&quot;?»' />. Docker Hub ya ofrece la 3.14.11, así que la etiqueta <code>3.14.10-slim-bookworm</code> no debería recibir más. El curso se queda en la 3.14.10 para que todos tengan lo mismo; un servicio en producción debería subir, y volver a correr la suite.</p>

        <h3>Construir dos veces lo mismo</h3>
        <p>Con la base por digest y los paquetes por hash, ¿dos construcciones dan la misma imagen? Se construyó dos veces sin caché, en la misma máquina y el mismo día:</p>
        <ul>
            <li>Los dos digest son distintos.</li>
            <li>Los archivos son los mismos, salvo los <code>.pyc</code>, el código compilado que pip escribe al instalar.</li>
            <li>Los 26 paquetes instalados son, uno por uno, los de <code>requirements.lock</code>.</li>
        </ul>
        <Fuente propia>a partir de la ejecución del 2026-12-15, con <code>docker build --no-cache</code> y el hash de cada archivo de la imagen</Fuente>
        <p>No son idénticas bit a bit, y para este curso no hace falta. Ya en 2015 Carl Boettiger, al recomendar Docker para la investigación, aclaraba que no todas las construcciones de un <code>Dockerfile</code> son idénticas bit a bit, y proponía archivar la imagen misma para conservar las versiones exactas <Cita k='boettiger2015docker' loc='«Docker images: resolving ‘Dependency Hell’», «Dockerfiles: Resolving imprecise documentation», «Tackling code-rot with image versions»' />. Nüst y sus coautores coinciden: con el tiempo, es muy poco probable recrear una imagen exacta a partir de su <code>Dockerfile</code> <Cita k='nust2020dockerfiles' loc='«Rule 10»' />. El <code>Dockerfile</code> explica cómo se hizo; la imagen guardada es lo que se hizo. En el capítulo 12 se guarda en un registro.</p>

        <h3>Los últimos decimales</h3>
        <p>Queda lo que pone la máquina: el procesador. La misma cuenta, con los 8394 rendimientos de la historia completa de la TRM, en tres sitios:</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Cálculo</th><th>Mac, arm64</th><th>Contenedor, arm64</th><th>Contenedor, amd64 (emulado)</th></tr></thead>
                <tbody>
                    <tr><td>Cuantil 5 % (el del VaR)</td><td className="font-mono">−0.010044348409071356</td><td>igual</td><td>igual</td></tr>
                    <tr><td>Desviación estándar</td><td className="font-mono">0.006764413615432253</td><td>igual</td><td>igual</td></tr>
                    <tr><td>Suma de cuadrados, con <code>x @ x</code></td><td className="font-mono">0.38446434030686<strong>194</strong></td><td className="font-mono">0.38446434030686<strong>21</strong></td><td className="font-mono">0.38446434030686<strong>183</strong></td></tr>
                    <tr><td>Rendimientos logarítmicos</td><td>referencia</td><td>4 de 8394 distintos</td><td>los mismos 4</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>a partir de la ejecución del 2026-12-15, con NumPy 2.5.5 en los tres sitios</Fuente>
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_NUMEROS} />) }]} />
        <p>La diferencia más grande entre dos logaritmos es de 2 partes en 10¹⁶: no se ve en un VaR al centavo. Los logaritmos salen iguales en los dos contenedores y distintos en el Mac, así que ahí no cuenta el procesador sino la biblioteca: el módulo <code>math</code> de Python, que los calcula, es en su mayor parte una envoltura delgada sobre la biblioteca matemática de C de la plataforma <Cita k='python-doc-math' loc='«Constants»' />, y la de macOS no es la de Debian.</p>
        <p>El producto <code>x @ x</code>, en cambio, sale distinto en los tres. Lo hace una biblioteca de álgebra lineal, y <code>numpy.show_config()</code> dice cuál: Accelerate en el Mac y OpenBLAS en los contenedores, donde además el resultado cambia con el procesador. En las funciones propias de NumPy también cuenta el procesador: al importarse elige, entre las versiones que tiene de una, la más apropiada para el procesador <Cita k='numpy-doc-simd' loc='«CPU/SIMD optimizations»' />. Cada rutina puede sumar en otro orden, y el orden cambia el redondeo: en Python, <code>(0.1 + 0.2) + 0.3</code> no es igual a <code>0.1 + (0.2 + 0.3)</code>.</p>
        <p>La consecuencia es la del capítulo 10: un resultado numérico se compara con una tolerancia elegida, como <code>abs=0.005</code> para un VaR en pesos. Una prueba que exija igualdad exacta puede pasar en tu máquina y fallar en la CI.</p>

        <h3>La imagen no viaja a cualquier procesador</h3>
        <p>La imagen construida en un Mac con procesador arm64 es para arm64, y el código de un contenedor tiene que ser compatible con el procesador de la máquina: una imagen amd64 no corre en una máquina arm64 sin emulación <Cita k='docker-doc-multi-platform' loc='«Why multi-platform builds?»' />. Para un servidor amd64, <code>docker build --platform linux/amd64</code> construye la que hace falta; en el Mac, emulando ese procesador. Se hizo con <code>trm-api</code>, y las 147 pruebas pasan también en amd64. El mismo <code>Dockerfile</code> sirve para los dos porque el digest de la base apunta a una lista con una imagen por arquitectura, y porque <code>requirements.lock</code> tiene los hashes de todas.</p>

        <Ejercicio tipo="E8"><MCQ
            pregunta={<>Tu compañero entrega un modelo con esta nota: «Es reproducible: aquí está el <code>Dockerfile</code>, que parte de <code>python:3.14-slim</code> e instala <code>numpy</code> y <code>scikit-learn</code>». En dos años hay que repetir sus resultados. ¿Qué le pides?</>}
            opciones={[
                { texto: 'Nada más: el Dockerfile es la receta completa y siempre da la misma imagen', correcta: false },
                { texto: 'La imagen guardada, la base por digest y los paquetes en un archivo de bloqueo', correcta: true, justificacion: 'La etiqueta 3.14-slim apuntará a otra imagen y los paquetes sin versión serán otros. La imagen guardada repite lo que se hizo; el digest y el archivo de bloqueo permiten reconstruir algo equivalente y saber qué cambió.' },
                { texto: 'Que cambie la base por python:latest, para que dentro de dos años siga existiendo', correcta: false },
                { texto: 'Que fije una semilla, porque la imagen ya se encarga de que las versiones no cambien', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 9. El trabajo autónomo */

const AutonomoSection = () => (
    <div className="prose-lp">
        <p>El syllabus pide para esta semana contenerizar tu proyecto y verificar la equivalencia con el entorno local. Es lo que <code>trm-api</code> hizo en <code>cap-11</code>, ahora con tu dominio.</p>
        <h3>Qué haces</h3>
        <ol className="list-decimal ml-5 space-y-2">
            <li>Un <code>Dockerfile</code> multietapa con la base fijada, un usuario sin privilegios, <code>HEALTHCHECK</code> y un <code>CMD</code> con <code>--host 0.0.0.0</code>, sin <code>--reload</code> y en el que <code>docker stop</code> termine con 0.</li>
            <li>Un <code>.dockerignore</code>, y la comprobación de que la imagen no lleva <code>.env</code> ni la base de datos.</li>
            <li>Las herramientas fuera de la imagen que entregas, y tu suite corriendo en una etapa de pruebas.</li>
            <li>Los datos en un volumen, y la explicación de qué pasa con ellos al reiniciar y al borrar el contenedor.</li>
            <li>La equivalencia: las mismas peticiones contra tu servicio local y el del contenedor, con <code>comparar.py</code> adaptado a tus rutas. Incluye un error y todo lo que dependa de la hora, de un archivo o de un servicio externo. Si algo difiere, explica por qué y arréglalo donde corresponda.</li>
            <li>En el README, los comandos para construir y levantar, comprobados en una carpeta nueva, como en el de <code>trm-api</code>:</li>
        </ol>
        <CodeBlock title="README.md (Con Docker)" lang="text" code={CODIGO_README_DOCKER} />
        <p>Este trabajo es insumo de los criterios B9 y C9 del Taller del Corte II, de la demo en vivo, que pregunta por los datos, y del criterio 13 del proyecto integrador. Aquí no tiene puntaje propio.</p>
        <Box type="warn" label="Condición de entrada: trabajo propio">
            <p className="mb-0">Un trabajo cuyo dominio o cuyo código coincida con <code>trm-api</code> o con el de otro estudiante no se califica y se remite al procedimiento de integridad académica. No es un criterio con puntaje: es el umbral para que el trabajo entre a calificación. Lo mismo vale para el código generado con IA sin declarar, según la política de uso del curso.</p>
        </Box>
        <p><strong>Entregas:</strong> el enlace al repositorio de tu proyecto, con la salida de la comparación. La fecha de la entrega la fija el docente en la plataforma del curso.</p>
        <p>En la sustentación, el docente puede pedirte que expliques cualquiera de tus decisiones: por qué una línea del <code>Dockerfile</code> va antes que otra, qué pasaría sin el volumen y qué parte de tu servicio no fija la imagen.</p>
    </div>
);

/* ------------------------------------------------------------ 10. Síntesis */

const SintesisSection = () => (
    <div className="prose-lp">
        <h3>De la carpeta al contenedor</h3>
        <Pipeline steps={[
            { num: 1, title: 'Empezar', desc: 'Un Dockerfile corto, con la suite corriendo adentro' },
            { num: 2, title: 'Ordenar', desc: 'Lo que menos cambia, primero; y .dockerignore que nombra lo que entra' },
            { num: 3, title: 'Separar', desc: 'Una etapa construye, otra prueba y otra se entrega' },
            { num: 4, title: 'Proteger', desc: 'Usuario sin privilegios, código de solo lectura, ningún secreto en las capas' },
            { num: 5, title: 'Operar', desc: 'Puerto, migraciones, sondeo, detención y datos en un volumen' },
            { num: 6, title: 'Comparar', desc: 'Las mismas peticiones aquí y allá, y explicar cada diferencia' },
            { num: 7, title: 'Fijar', desc: 'Base por digest, paquetes por hash y la imagen guardada' },
        ]} />
        <p>La imagen fija el sistema, Python, las bibliotecas y los paquetes. No fija el núcleo, el procesador, el reloj ni los datos. Lo que tu servicio necesite de esa segunda lista lo tiene que pedir el código de forma explícita, o comprobarlo una prueba.</p>

        <h3>Puente al capítulo 12</h3>
        <p>La imagen está en tu máquina, y la construiste y la probaste a mano. En el capítulo 12, cada <code>push</code> corre la suite en una máquina que no es la tuya, y <code>trm-api</code> se despliega en un servidor. Ahí vuelven dos cosas de este capítulo: la variable <code>PORT</code> y la pregunta de dónde quedan los datos.</p>

        <Quiz titulo="Comprueba lo que entendiste" preguntas={[
            {
                pregunta: 'Cambias una línea de src/app.py y la construcción vuelve a instalar todos los paquetes. ¿Qué revisas primero?',
                opciones: [
                    { texto: 'Si falta --no-cache-dir en la línea de pip install', correcta: false },
                    { texto: 'Si COPY . . está antes de RUN pip install', correcta: true },
                    { texto: 'Si la imagen base es slim o la variante completa', correcta: false },
                    { texto: 'Si .dockerignore excluye la carpeta src/ del contexto', correcta: false },
                ],
                justificacion: 'Cuando una capa cambia, se repiten las que siguen. Si el código se copia antes de instalar, cualquier cambio en el código invalida la instalación.',
            },
            {
                pregunta: 'La demo: creas una póliza, borras el contenedor y levantas otro de la misma imagen, sin volumen. ¿Qué devuelve la lista?',
                opciones: [
                    { texto: 'La póliza: la base quedó guardada en la imagen al crearla', correcta: false },
                    { texto: 'Un error 500, porque la base quedó bloqueada por el otro contenedor', correcta: false },
                    { texto: 'Una lista vacía: la póliza estaba en la capa del contenedor borrado', correcta: true },
                    { texto: 'La póliza, pero solo si antes corriste docker restart', correcta: false },
                ],
                justificacion: 'Lo que el servicio escribe va a la capa de ese contenedor, y se borra con él. La imagen no cambia nunca. Con un volumen, la póliza sobrevive.',
            },
            {
                pregunta: 'docker stop tarda diez segundos y el contenedor sale con 137. ¿Qué pasó?',
                opciones: [
                    { texto: 'Docker lo mató: el proceso 1 no atendió SIGTERM', correcta: true },
                    { texto: 'El HEALTHCHECK falló tres veces seguidas y Docker lo reinició', correcta: false },
                    { texto: 'El servicio terminó bien: 137 es el código de uvicorn', correcta: false },
                    { texto: 'Se acabó la memoria mientras se cerraban las conexiones', correcta: false },
                ],
                justificacion: 'Docker envía SIGTERM, espera y envía SIGKILL. Si el proceso 1 es un sh que no pasa la señal, uvicorn nunca se entera. La solución es exec.',
            },
            {
                pregunta: 'La suite pasa en el contenedor y, aun así, una ruta responde distinto que en tu portátil. ¿Cómo es posible?',
                opciones: [
                    { texto: 'No es posible: si la suite pasa, las respuestas son iguales', correcta: false },
                    { texto: 'La imagen es vieja, y hay que reconstruirla con --no-cache', correcta: false },
                    { texto: 'Las pruebas reemplazan con dobles lo que cambió: el reloj', correcta: true },
                    { texto: 'pytest corre fuera del contenedor, aunque lo llames con docker run', correcta: false },
                ],
                justificacion: 'La fixture cliente fija el día de hoy, así que ninguna prueba ejecutaba la función hoy() de verdad. Comparar los dos servicios en marcha la ejecuta.',
            },
            {
                pregunta: 'FROM python:3.14.10-slim-bookworm, sin digest. ¿Qué garantiza?',
                opciones: [
                    { texto: 'La misma imagen siempre: la etiqueta tiene la versión completa', correcta: false },
                    { texto: 'Python 3.14.10, pero no que sea siempre la misma imagen', correcta: true },
                    { texto: 'Los últimos parches de Python 3.14 cada vez que se construye', correcta: false },
                    { texto: 'Nada: una etiqueta es solo un comentario para quien la lee', correcta: false },
                ],
                justificacion: 'La etiqueta dice qué versión de Python trae, y quien la publica la puede apuntar a otra imagen. En este capítulo, la misma etiqueta corresponde a dos imágenes. Solo el digest identifica una.',
            },
        ]} />

        <h3>Para practicar</h3>
        <p>Lugares para practicar; las fuentes del capítulo están en la lista de referencias:</p>
        <ul>
            <li><a href="https://docs.docker.com/build/building/best-practices/" target="_blank" rel="noopener">«Building best practices»</a>, de la documentación de Docker: léela con tu <code>Dockerfile</code> al lado y anota qué recomendaciones no sigues, y por qué.</li>
            <li><a href="https://docs.docker.com/engine/storage/volumes/" target="_blank" rel="noopener">«Volumes»</a>, de la misma documentación: cómo hacer una copia de seguridad de un volumen y restaurarla.</li>
        </ul>

        <Referencias />
    </div>
);
