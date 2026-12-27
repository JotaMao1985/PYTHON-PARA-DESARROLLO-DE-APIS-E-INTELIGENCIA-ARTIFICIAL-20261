/* ============================================================
   CAPÍTULO 10 — secciones propias, reescritas a mano (2026-12-14)

   Salen del plan PLAN_TAREA_CAPITULO_10_CONTENIDO.md (C10-A a C10-L, aprobado
   por el docente el 2026-12-14) y de la línea base del vault. Reglas:
    · Toda salida que se muestra salió de ejecutar el bloque con Python 3.14.4
      (pytest 9.2.0, coverage 7.18.0, pytest-cov 7.1.0, Hypothesis 6.173.3,
      fastapi 0.165.2, starlette 1.10.0, httpx2 2.18.1, numpy 2.5.5) el
      2026-12-14, sobre trm-api (etiquetas cap-09 y cap-10), sin red. Las
      salidas van congeladas en kit/salidas/: los tiempos cambian en cada
      corrida, las cuentas no.
    · Toda afirmación sobre el mundo lleva <Cita> con su pasaje en
      Vault/Afirmaciones y su fila en _fuentes/afirmaciones/10.yaml.
    · Docker llega en el 11; la CI y el umbral de cobertura, en el 12.
    · Tuteo (C1-H). Una sola numeración: la de la barra lateral.
   ============================================================ */

const DATOS = {"niveles": [{"nivel": "integración, app en el proceso", "n": 73, "s": 0.42}, {"nivel": "unitaria", "n": 63, "s": 0.16}, {"nivel": "integración, base migrada", "n": 6, "s": 0.09}], "total": 142, "versiones": [{"etiqueta": "cap-09", "cobertura": 99, "muertos": 10, "mutantes": 15, "equivalentes": 1, "vivos": 4, "declaradas": 34, "sin_provocar": 10}, {"etiqueta": "cap-10", "cobertura": 99, "muertos": 14, "mutantes": 15, "equivalentes": 1, "vivos": 0, "declaradas": 34, "sin_provocar": 0}]};

const CODIGO_COMUN = `"""Lo que comparten los guiones del capítulo 10: una copia nueva de trm-api para cada demostración, y correr
pytest o un comando mostrando lo que se escribiría en la terminal."""
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile

AQUI = pathlib.Path(__file__).parent


def copia(etiqueta: str) -> pathlib.Path:
    """trm10 es trm-api en cap-10; trm9, en cap-09. Cada guion trabaja sobre su propia copia."""
    destino = pathlib.Path(tempfile.mkdtemp()) / "trm-api"
    shutil.copytree(AQUI / etiqueta, destino)
    return destino


def correr(comando: list[str], cwd: pathlib.Path, mostrar: str, ultimas: int | None = None, filtro=None,
           env: dict | None = None) -> subprocess.CompletedProcess:
    print(f"$ {mostrar}")
    r = subprocess.run(comando, cwd=cwd, capture_output=True, text=True, env={**os.environ, **(env or {})}, timeout=900)
    lineas = (r.stdout + r.stderr).replace(str(cwd), ".").rstrip("\\n").splitlines()
    if filtro:
        lineas = [l for l in lineas if filtro(l)]
    if ultimas and len(lineas) > ultimas:
        lineas = ["…"] + lineas[-ultimas:]
    if lineas:
        print("\\n".join(lineas))
    return r


def pytest(args: list[str], cwd: pathlib.Path, **kw) -> subprocess.CompletedProcess:
    return correr([sys.executable, "-m", "pytest", *args], cwd, "python -m pytest " + " ".join(args), **kw)`;

const CODIGO_NIVELES = `"""Plugin de pytest: clasifica cada prueba de trm-api por nivel y suma lo que tarda cada nivel.

python -m pytest -p niveles   (con esta carpeta en PYTHONPATH)
"""
import collections
import json
import os

NIVEL: dict[str, str] = {}
CUENTA: collections.Counter = collections.Counter()
TIEMPO: collections.Counter = collections.Counter()


def nivel_de(item) -> str:
    fixtures = set(item.fixturenames)
    if "base_migrada" in fixtures:
        return "integración, base migrada"
    if "cliente" in fixtures or item.get_closest_marker("anyio"):
        return "integración, app en el proceso"
    return "unitaria"


def pytest_collection_modifyitems(items):
    for item in items:
        NIVEL[item.nodeid] = nivel_de(item)
        CUENTA[NIVEL[item.nodeid]] += 1


def pytest_runtest_logreport(report):
    TIEMPO[NIVEL.get(report.nodeid, "?")] += report.duration  # preparación, prueba y limpieza


def pytest_terminal_summary(terminalreporter):
    terminalreporter.write_line("pruebas por nivel (y lo que tardan en total):")
    for nivel, n in CUENTA.most_common():
        terminalreporter.write_line(f"  {nivel:32} {n:4}   {TIEMPO[nivel]:5.2f} s")
    if os.environ.get("NIVELES_JSON"):
        with open(os.environ["NIVELES_JSON"], "w") as f:
            json.dump({k: {"n": CUENTA[k], "s": round(TIEMPO[k], 3)} for k in CUENTA}, f)`;

const CODIGO_SUITE = `"""La suite de trm-api (cap-10) por nivel, y las cinco pruebas más lentas."""
from comun import AQUI, copia, pytest

repo = copia("trm10")
pytest(["-q", "--durations=5", "-p", "niveles"], repo, env={"PYTHONPATH": str(AQUI), "NIVELES_JSON": str(AQUI / "niveles.json")},
       filtro=lambda l: not set(l) <= set(".[]% 0123456789"))`;

const SALIDA_SUITE = `$ python -m pytest -q --durations=5 -p niveles
pruebas por nivel (y lo que tardan en total):
  integración, app en el proceso     73    0.42 s
  unitaria                           63    0.16 s
  integración, base migrada           6    0.09 s
============================= slowest 5 durations ==============================
0.05s call     tests/test_propiedades.py::test_hay_un_rendimiento_menos_que_observaciones
0.04s call     tests/test_precarga.py::test_un_rango_precargado_no_toca_la_fuente
0.04s call     tests/test_propiedades.py::test_un_corte_no_inventa_observaciones
0.04s call     tests/test_propiedades.py::test_los_rendimientos_encadenados_dan_el_cambio_total
0.03s call     tests/test_precarga.py::test_precarga_la_historia_entera
142 passed in 0.84s`;

const CODIGO_PYPROJECT = `[tool.pytest.ini_options]
pythonpath = ["src"]
testpaths = ["tests"]
# strict: un marcador sin declarar es un error, y una xfail que pasa pone la suite en rojo (pytest 9)
strict = true
addopts = ["-ra"]
markers = [
    "migraciones: pruebas sobre una base migrada con Alembic en un archivo temporal",
]`;

const CODIGO_STRICT = `"""Lo que hace strict = true (pytest 9) y cómo se usa un marcador declarado."""
from comun import copia, pytest

repo = copia("trm10")
(repo / "tests" / "test_zz_strict.py").write_text('''import pytest


@pytest.mark.lento  # no está en la lista de markers
def test_con_un_marcador_sin_declarar():
    assert True
''', encoding="utf-8")
pytest(["-q", "tests/test_zz_strict.py"], repo, ultimas=4)
print()
(repo / "tests" / "test_zz_strict.py").write_text('''import pytest


@pytest.mark.xfail(reason="se espera que falle")
def test_que_ya_no_falla():
    assert 2 + 2 == 4
''', encoding="utf-8")
pytest(["-q", "tests/test_zz_strict.py"], repo, ultimas=3)
(repo / "tests" / "test_zz_strict.py").unlink()
print()
import sys
from comun import correr
correr([sys.executable, "-m", "pytest", "-q", "-m", "not migraciones"], repo, 'python -m pytest -q -m "not migraciones"', ultimas=1)`;

const SALIDA_STRICT = `$ python -m pytest -q tests/test_zz_strict.py
…
=========================== short test summary info ============================
ERROR tests/test_zz_strict.py - Failed: 'lento' not found in \`markers\` config...
!!!!!!!!!!!!!!!!!!!! Interrupted: 1 error during collection !!!!!!!!!!!!!!!!!!!!
1 error in 0.10s

$ python -m pytest -q tests/test_zz_strict.py
…
=========================== short test summary info ============================
FAILED tests/test_zz_strict.py::test_que_ya_no_falla - [XPASS(strict)] se esp...
1 failed in 0.05s

$ python -m pytest -q -m "not migraciones"
…
136 passed, 6 deselected in 0.73s`;

const CODIGO_IDS = `"""Los nombres que pytest les da a los casos de una prueba parametrizada."""
from comun import copia, pytest

repo = copia("trm10")
pytest(["-v", "tests/test_var.py", "-k", "fuera_de_rango"], repo, filtro=lambda l: "::" in l)
pytest(["--collect-only", "-q", "tests/test_entorno.py"], repo, filtro=lambda l: "::" in l)`;

const SALIDA_IDS = `$ python -m pytest -v tests/test_var.py -k fuera_de_rango
tests/test_var.py::test_nivel_fuera_de_rango_da_422[0.5] PASSED          [ 25%]
tests/test_var.py::test_nivel_fuera_de_rango_da_422[1] PASSED            [ 50%]
tests/test_var.py::test_nivel_fuera_de_rango_da_422[1.2] PASSED          [ 75%]
tests/test_var.py::test_nivel_fuera_de_rango_da_422[alto] PASSED         [100%]
$ python -m pytest --collect-only -q tests/test_entorno.py
tests/test_entorno.py::test_python_del_curso
tests/test_entorno.py::test_lo_instalado_es_lo_fijado[requests]
tests/test_entorno.py::test_lo_instalado_es_lo_fijado[pydantic]
tests/test_entorno.py::test_lo_instalado_es_lo_fijado[pydantic-settings]
tests/test_entorno.py::test_lo_instalado_es_lo_fijado[numpy]
tests/test_entorno.py::test_lo_instalado_es_lo_fijado[fastapi]
tests/test_entorno.py::test_lo_instalado_es_lo_fijado[uvicorn]
tests/test_entorno.py::test_lo_instalado_es_lo_fijado[pytest]
tests/test_entorno.py::test_lo_instalado_es_lo_fijado[httpx2]
tests/test_entorno.py::test_lo_instalado_es_lo_fijado[hypothesis]
tests/test_entorno.py::test_lo_instalado_es_lo_fijado[pytest-cov]
tests/test_entorno.py::test_lo_instalado_es_lo_fijado[coverage]
tests/test_entorno.py::test_lo_instalado_es_lo_fijado[mypy]
tests/test_entorno.py::test_lo_instalado_es_lo_fijado[types-requests]
tests/test_entorno.py::test_lo_instalado_es_lo_fijado[sqlalchemy]
tests/test_entorno.py::test_lo_instalado_es_lo_fijado[alembic]`;

const CODIGO_APPROX = `"""Cuánto tolera pytest.approx por defecto, con el VaR de noviembre al 90 % (1 386 704,03 pesos)."""
from pytest import approx

print(repr(approx(1386704.03)))                       # rel=1e-6 por defecto: una parte en un millón
print(1386704 == approx(1386704.03))                   # el VaR redondeado a pesos pasa
print(1386703 == approx(1386704.03))                   # y también uno que se equivoca en un peso
print(repr(approx(1386704.03, abs=0.005)))            # al centavo
print(1386704 == approx(1386704.03, abs=0.005))
print(1386704.03 == approx(1386704.03, abs=0.005))`;

const SALIDA_APPROX = `1386704.03 ± 1.3867
True
True
1386704.03 ± 0.005
False
True`;

const CODIGO_VAR_CENTAVO = `def test_noviembre_al_90(cliente):
    cliente.post("/exposiciones", json=EXPORTACION)
    r = cliente.get("/exposiciones/1/var", params={**NOVIEMBRE, "nivel": 0.9})
    assert r.status_code == 200
    assert r.json()["metodo"] == {"nombre": "historico", "nivel": 0.9, "n_rendimientos": 16}
    assert r.json()["var_cop"] == pytest.approx(1386704.03, abs=0.005)  # al centavo, como lo redondea la ruta`;

const CODIGO_CONFTEST = `"""Lo que comparten las pruebas (capítulos 6, 8, 9 y 10).

Desde el capítulo 8 la configuración, la fuente y el día de hoy son dependencias: las pruebas las cambian con
app.dependency_overrides, sin tocar ningún módulo. Desde el capítulo 9 la base también: cada prueba tiene la suya,
vacía y en memoria, y las pruebas de las migraciones usan una en archivo, creada por Alembic. Desde el capítulo 10,
una fuente que anota lo que se le pide, otra que siempre falla, y ninguna prueba puede salir a la red.
"""
import pathlib
import socket
from datetime import date

import pytest
import requests
from alembic import command
from alembic.config import Config as ConfigAlembic
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

import app as modulo
from config import Settings
from db.sesion import crear_motor
from db.tablas import Base
from dependencias import get_db, get_fuente, get_settings, hoy
from fuentes import FuenteMuestra, FuenteTRM

RAIZ = pathlib.Path(__file__).parent.parent
DATOS = pathlib.Path(__file__).parent / "datos"
NOVIEMBRE = DATOS / "trm_2026_11.json"
ENERO_A_NOVIEMBRE = DATOS / "trm_2026.json"
LOCALES = {"127.0.0.1", "::1", "localhost"}


@pytest.fixture(autouse=True)
def sin_red(monkeypatch):
    """En todas las pruebas, sin pedirla: buscar o abrir una conexión fuera de la máquina es un error.
    TestClient no usa la red (llama a la app en el mismo proceso), así que esto solo atrapa los descuidos."""
    buscar, conectar = socket.getaddrinfo, socket.socket.connect

    def buscar_solo_local(host, *args, **kwargs):
        if host not in LOCALES:
            raise RuntimeError(f"una prueba intentó salir a la red: {host}")
        return buscar(host, *args, **kwargs)

    def conectar_solo_local(self, direccion, *args, **kwargs):
        if isinstance(direccion, tuple) and direccion[0] not in LOCALES:
            raise RuntimeError(f"una prueba intentó salir a la red: {direccion[0]}")
        return conectar(self, direccion, *args, **kwargs)

    monkeypatch.setattr(socket, "getaddrinfo", buscar_solo_local)
    monkeypatch.setattr(socket.socket, "connect", conectar_solo_local)


class FuenteContada(FuenteMuestra):
    """La muestra de noviembre, anotando cada rango que se le pide."""

    def __init__(self, ruta):
        super().__init__(ruta)
        self.pedidos: list[tuple[date, date]] = []

    def pedir(self, desde, hasta):
        self.pedidos.append((desde, hasta))
        return super().pedir(desde, hasta)


@pytest.fixture
def sustituir():
    """Cambia una dependencia por otra en esta prueba; al terminar, todo vuelve a como estaba."""
    def poner(dependencia, valor):
        modulo.app.dependency_overrides[dependencia] = lambda: valor
    yield poner
    modulo.app.dependency_overrides.clear()


@pytest.fixture
def motor_de_prueba() -> Engine:
    """Una base en memoria, vacía, para una prueba. Con sqlite:// cada conexión sería una base distinta:
    StaticPool hace que todas usen la misma, y check_same_thread=False, que TestClient la use desde su hilo.
    Aquí create_all basta; el servicio crea el esquema con Alembic."""
    motor = crear_motor("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    Base.metadata.create_all(motor)
    return motor


@pytest.fixture
def cliente(sustituir, motor_de_prueba):
    sustituir(get_settings, Settings(_env_file=None))  # las pruebas no leen el .env de quien las corre
    sustituir(get_fuente, FuenteMuestra(NOVIEMBRE))
    sustituir(hoy, date(2026, 11, 30))

    def db_de_prueba():
        with Session(motor_de_prueba) as sesion:
            yield sesion

    modulo.app.dependency_overrides[get_db] = db_de_prueba
    return TestClient(modulo.app)  # sin «with»: no corre el lifespan, que exigiría una base migrada


@pytest.fixture
def fuente_contada(cliente, sustituir):
    """Pide «cliente» para crearse después: si no, cliente volvería a poner la muestra sin contar."""
    fuente = FuenteContada(NOVIEMBRE)
    sustituir(get_fuente, fuente)
    return fuente


class FuenteCaida(FuenteTRM):
    """La fuente cuando datos.gov.co no responde."""

    def pedir(self, desde, hasta):
        raise requests.ConnectionError("sin red")


@pytest.fixture
def fuente_caida(cliente, sustituir):
    """Como fuente_contada: se crea después de cliente para que su sustitución sea la que queda."""
    sustituir(get_fuente, FuenteCaida())


@pytest.fixture
def base_migrada(tmp_path, monkeypatch):
    """Una base vacía en un archivo temporal, llevada a la última revisión con DATABASE_URL, como en Render."""
    url = f"sqlite:///{tmp_path / 'migrada.db'}"
    monkeypatch.setenv("DATABASE_URL", url)  # gana a cualquier .env que haya en la raíz
    monkeypatch.chdir(RAIZ)
    command.upgrade(ConfigAlembic(str(RAIZ / "alembic.ini")), "head")
    motor = create_engine(url)
    yield motor
    motor.dispose()`;

const CODIGO_FUENTE_CONTADA = `class FuenteContada(FuenteMuestra):
    """La muestra de noviembre, anotando cada rango que se le pide."""

    def __init__(self, ruta):
        super().__init__(ruta)
        self.pedidos: list[tuple[date, date]] = []

    def pedir(self, desde, hasta):
        self.pedidos.append((desde, hasta))
        return super().pedir(desde, hasta)


@pytest.fixture
def cliente(sustituir, motor_de_prueba):
    sustituir(get_settings, Settings(_env_file=None))  # las pruebas no leen el .env de quien las corre
    sustituir(get_fuente, FuenteMuestra(NOVIEMBRE))
    sustituir(hoy, date(2026, 11, 30))

    def db_de_prueba():
        with Session(motor_de_prueba) as sesion:
            yield sesion

    modulo.app.dependency_overrides[get_db] = db_de_prueba
    return TestClient(modulo.app)  # sin «with»: no corre el lifespan, que exigiría una base migrada


@pytest.fixture
def fuente_contada(cliente, sustituir):
    """Pide «cliente» para crearse después: si no, cliente volvería a poner la muestra sin contar."""
    fuente = FuenteContada(NOVIEMBRE)
    sustituir(get_fuente, fuente)
    return fuente`;

const CODIGO_ORDEN = `"""El orden en que se crean las fixtures importa: dos fixtures que sustituyen la misma dependencia."""
from comun import copia, pytest

repo = copia("trm10")
(repo / "tests" / "test_zz_orden.py").write_text('''import pytest

from conftest import NOVIEMBRE, FuenteContada
from dependencias import get_fuente

RANGO = {"desde": "2026-11-01", "hasta": "2026-11-20"}


@pytest.fixture
def fuente_suelta(sustituir):
    """Como fuente_contada, pero sin pedir «cliente»."""
    fuente = FuenteContada(NOVIEMBRE)
    sustituir(get_fuente, fuente)
    return fuente


def test_primero_la_fuente(fuente_suelta, cliente):
    cliente.get("/trm", params=RANGO)
    print("primero la fuente, después cliente:", fuente_suelta.pedidos)


def test_primero_el_cliente(cliente, fuente_suelta):
    cliente.get("/trm", params=RANGO)
    print("primero cliente, después la fuente:", fuente_suelta.pedidos)
''', encoding="utf-8")
pytest(["-q", "-s", "tests/test_zz_orden.py"], repo, filtro=lambda l: "primero" in l or "passed" in l)`;

const SALIDA_ORDEN = `$ python -m pytest -q -s tests/test_zz_orden.py
primero la fuente, después cliente: []
.primero cliente, después la fuente: [(datetime.date(2026, 11, 1), datetime.date(2026, 11, 20))]
2 passed in 0.08s`;

const CODIGO_BASE_MIGRADA = `@pytest.fixture
def base_migrada(tmp_path, monkeypatch):
    """Una base vacía en un archivo temporal, llevada a la última revisión con DATABASE_URL, como en Render."""
    url = f"sqlite:///{tmp_path / 'migrada.db'}"
    monkeypatch.setenv("DATABASE_URL", url)  # gana a cualquier .env que haya en la raíz
    monkeypatch.chdir(RAIZ)
    command.upgrade(ConfigAlembic(str(RAIZ / "alembic.ini")), "head")
    motor = create_engine(url)
    yield motor
    motor.dispose()`;

const CODIGO_SIN_RED = `LOCALES = {"127.0.0.1", "::1", "localhost"}


@pytest.fixture(autouse=True)
def sin_red(monkeypatch):
    """En todas las pruebas, sin pedirla: buscar o abrir una conexión fuera de la máquina es un error.
    TestClient no usa la red (llama a la app en el mismo proceso), así que esto solo atrapa los descuidos."""
    buscar, conectar = socket.getaddrinfo, socket.socket.connect

    def buscar_solo_local(host, *args, **kwargs):
        if host not in LOCALES:
            raise RuntimeError(f"una prueba intentó salir a la red: {host}")
        return buscar(host, *args, **kwargs)

    def conectar_solo_local(self, direccion, *args, **kwargs):
        if isinstance(direccion, tuple) and direccion[0] not in LOCALES:
            raise RuntimeError(f"una prueba intentó salir a la red: {direccion[0]}")
        return conectar(self, direccion, *args, **kwargs)

    monkeypatch.setattr(socket, "getaddrinfo", buscar_solo_local)
    monkeypatch.setattr(socket.socket, "connect", conectar_solo_local)`;

const CODIGO_DEMO_SIN_RED = `"""La guarda sin_red: una prueba que intenta salir a la red falla, y dice por qué."""
from comun import copia, pytest

repo = copia("trm10")
(repo / "tests" / "test_zz_red.py").write_text('''import requests


def test_pide_la_trm_de_verdad():
    requests.get("https://www.datos.gov.co/resource/32sa-8pi3.json", timeout=5)
''', encoding="utf-8")
pytest(["-q", "tests/test_zz_red.py"], repo, filtro=lambda l: l.startswith(("E ", "FAILED", "1 failed")))`;

const SALIDA_SIN_RED = `$ python -m pytest -q tests/test_zz_red.py
E           RuntimeError: una prueba intentó salir a la red: www.datos.gov.co
FAILED tests/test_zz_red.py::test_pide_la_trm_de_verdad - RuntimeError: una p...
1 failed in 0.10s`;

const CODIGO_TEST_SIN_RED = `"""La guarda sin_red de conftest.py funciona (capítulo 10): la fuente real no llega a salir de la máquina."""
from datetime import date

import pytest

from fuentes import FuenteDatosGov


def test_la_fuente_real_no_sale_de_la_maquina():
    with pytest.raises(RuntimeError, match="salir a la red"):
        FuenteDatosGov().pedir(date(2026, 11, 1), date(2026, 11, 30))`;

const CODIGO_ASINCRONA = `@pytest.mark.anyio
async def test_health_asincrono():
    """La guía de FastAPI («Async Tests»), con httpx2. Hace falta solo si la prueba misma tiene que esperar algo;
    para probar una ruta async def basta TestClient, como en test_health."""
    async with AsyncClient(transport=ASGITransport(app=modulo.app), base_url="http://prueba") as ac:
        r = await ac.get("/health")
    assert r.status_code == 200 and r.json() == {"status": "ok"}`;

const CODIGO_MODOS_PLUGIN = `"""Plugin de pytest: anota qué código de estado sale de cada ruta durante la suite.

python -m pytest -p modos   (con esta carpeta en PYTHONPATH); deja modos.json en la carpeta de trm-api.
"""
import collections
import json
import re

from starlette.testclient import TestClient

VISTOS: collections.defaultdict = collections.defaultdict(set)


def plantilla(app, metodo, camino):
    """La ruta de la OpenAPI que corresponde a un camino: /exposiciones/3 es /exposiciones/{exposicion_id}."""
    for ruta, ops in app.openapi()["paths"].items():
        if metodo.lower() in ops and re.fullmatch(re.sub(r"\\{[^}]+\\}", "[^/]+", ruta), camino):
            return ruta
    return None


def pytest_configure(config):
    original = TestClient.request

    def request(self, method, url, *args, **kwargs):
        respuesta = original(self, method, url, *args, **kwargs)
        ruta = plantilla(self.app, method, respuesta.request.url.path)
        if ruta:
            VISTOS[f"{method.upper()} {ruta}"].add(respuesta.status_code)
        return respuesta

    TestClient.request = request


def pytest_unconfigure(config):
    with open("modos.json", "w") as f:
        json.dump({k: sorted(v) for k, v in VISTOS.items()}, f)`;

const CODIGO_MODOS = `"""Ruta por ruta: los códigos que la API declara en su OpenAPI y los que la suite de verdad provoca, en cap-09 y en cap-10."""
import json
import subprocess
import sys

from comun import AQUI, copia

for etiqueta, nombre in (("trm9", "cap-09"), ("trm10", "cap-10")):
    print(f"# las pruebas de {nombre}")
    repo = copia(etiqueta)
    subprocess.run([sys.executable, "-m", "pytest", "-q", "-p", "modos"], cwd=repo, capture_output=True,
                   env={"PYTHONPATH": str(AQUI)}, check=True)
    vistos = json.loads((repo / "modos.json").read_text())
    declarados = json.loads(subprocess.run(
        [sys.executable, "-c", "import json, app; print(json.dumps(app.app.openapi()['paths']))"],
        cwd=repo / "src", capture_output=True, text=True, check=True).stdout)

    filas, total, sin = [], 0, 0
    for camino, metodos in declarados.items():
        for metodo, op in metodos.items():
            clave = f"{metodo.upper()} {camino}"
            decl = sorted(int(c) for c in op["responses"])
            vis = vistos.get(clave, [])
            falta = [c for c in decl if c not in vis]
            total, sin = total + len(decl), sin + len(falta)
            filas.append(f"{clave.replace('{exposicion_id}', '{id}'):45} {' '.join(map(str, decl)):16} {' '.join(map(str, vis)) or '—':17} {' '.join(map(str, falta)) or '—'}")
    if sin:
        print(f"{'ruta':45} {'declara':16} {'la suite provoca':17} sin probar")
        print("\\n".join(filas))
    print(f"respuestas declaradas: {total}; sin provocar en ninguna prueba: {sin}")
    print()`;

const SALIDA_MODOS = `# las pruebas de cap-09
ruta                                          declara          la suite provoca  sin probar
GET /health                                   200              200               —
GET /trm                                      200 422 502      200 422 502       —
GET /trm/ultima                               200 404 502      200 404           502
GET /trm/rendimientos                         200 422 502      200 422           502
GET /trm/revision                             200 422 502      200               422 502
GET /exposiciones                             200              200               —
POST /exposiciones                            201 409 422      201 409 422       —
GET /exposiciones/{id}                        200 404 422      200 404           422
PUT /exposiciones/{id}                        200 404 409 422  200 409           404 422
DELETE /exposiciones/{id}                     204 404 422      204 404           422
GET /exposiciones/{id}/var                    200 404 422 502  200 404 422       502
GET /exposiciones/{id}/var/historial          200 404 422      200 404           422
respuestas declaradas: 34; sin provocar en ninguna prueba: 10

# las pruebas de cap-10
respuestas declaradas: 34; sin provocar en ninguna prueba: 0`;

const CODIGO_PRUEBAS_MODOS = `"""Cada respuesta que una ruta declara en la OpenAPI, provocada al menos una vez (capítulo 10).

Las demás pruebas ya cubrían el camino feliz y casi todos los fallos; estas son las que faltaban:
el 502 de las rutas que piden a la fuente, el 422 de un id que no es un entero y el 404 de PUT.
"""
import pytest

EXPOSICION = {"nombre": "exportación de café", "monto_usd": 120000}
NOVIEMBRE = {"desde": "2026-11-01", "hasta": "2026-11-30"}


@pytest.mark.parametrize(("ruta", "params"), [
    ("/trm/ultima", {}),
    ("/trm/rendimientos", NOVIEMBRE),
    ("/trm/revision", NOVIEMBRE),
    ("/exposiciones/1/var", NOVIEMBRE | {"nivel": 0.9}),
], ids=["ultima", "rendimientos", "revision", "var"])
def test_si_la_fuente_no_responde_es_502(cliente, fuente_caida, ruta, params):
    cliente.post("/exposiciones", json=EXPOSICION)
    assert cliente.get(ruta, params=params).status_code == 502


def test_revision_sin_hasta_da_422(cliente):
    assert cliente.get("/trm/revision", params={"desde": "2026-11-01"}).status_code == 422


@pytest.mark.parametrize(("metodo", "ruta"), [
    ("GET", "/exposiciones/uno"),
    ("PUT", "/exposiciones/uno"),
    ("DELETE", "/exposiciones/uno"),
    ("GET", "/exposiciones/uno/var/historial"),
], ids=["get", "put", "delete", "historial"])
def test_un_id_que_no_es_entero_da_422(cliente, metodo, ruta):
    assert cliente.request(metodo, ruta, json=EXPOSICION).status_code == 422


def test_cambiar_lo_que_no_existe_da_404(cliente):
    assert cliente.put("/exposiciones/99", json=EXPOSICION).status_code == 404`;

const CODIGO_FUENTE_CAIDA = `class FuenteCaida(FuenteTRM):
    """La fuente cuando datos.gov.co no responde."""

    def pedir(self, desde, hasta):
        raise requests.ConnectionError("sin red")


@pytest.fixture
def fuente_caida(cliente, sustituir):
    """Como fuente_contada: se crea después de cliente para que su sustitución sea la que queda."""
    sustituir(get_fuente, FuenteCaida())`;

const CODIGO_CABECERA = `"""¿Qué responde FastAPI cuando falta la cabecera de la clave? Depende de cómo se declare."""
from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.testclient import TestClient


def obligatoria(x_api_token: Annotated[str, Header()]):
    if x_api_token != "secreto":
        raise HTTPException(401)


def opcional(x_api_token: Annotated[str | None, Header()] = None):
    if x_api_token != "secreto":
        raise HTTPException(401)


app = FastAPI()


@app.post("/a", status_code=201, dependencies=[Depends(obligatoria)])
def a():
    return {}


@app.post("/b", status_code=201, dependencies=[Depends(opcional)])
def b():
    return {}


cliente = TestClient(app)
for ruta in ("/a", "/b"):
    sin = cliente.post(ruta).status_code
    mala = cliente.post(ruta, headers={"X-API-Token": "otra"}).status_code
    buena = cliente.post(ruta, headers={"X-API-Token": "secreto"}).status_code
    print(f"{ruta}  sin cabecera: {sin} · con otra clave: {mala} · con la correcta: {buena}")`;

const SALIDA_CABECERA = `/a  sin cabecera: 422 · con otra clave: 401 · con la correcta: 201
/b  sin cabecera: 401 · con otra clave: 401 · con la correcta: 201`;

const CODIGO_COBERTURA = `"""La cobertura de líneas y ramas, en cap-09 y en cap-10."""
from comun import copia, pytest

for etiqueta, nombre in (("trm9", "cap-09"), ("trm10", "cap-10")):
    print(f"# {nombre}")
    repo = copia(etiqueta)
    pytest(["-q", "--cov=src", "--cov-branch", "--cov-report=term-missing"], repo,
           filtro=lambda l: l.startswith(("Name", "src", "TOTAL", "---")) and "100%" not in l or l.startswith("TOTAL"))
    print()`;

const SALIDA_COBERTURA = `# cap-09
$ python -m pytest -q --cov=src --cov-branch --cov-report=term-missing
Name                          Stmts   Miss Branch BrPart  Cover   Missing
-------------------------------------------------------------------------
src/db/precarga.py               21      5      4      1    76%   30-35
src/db/sesion.py                 12      0      2      1    93%   10->14
src/dependencias.py              45      1      0      0    98%   48
-------------------------------------------------------------------------
TOTAL                           479      6     56      2    99%

# cap-10
$ python -m pytest -q --cov=src --cov-branch --cov-report=term-missing
Name                          Stmts   Miss Branch BrPart  Cover   Missing
-------------------------------------------------------------------------
src/db/precarga.py               21      5      4      1    76%   30-35
src/db/sesion.py                 12      0      2      1    93%   10->14
src/dependencias.py              45      1      0      0    98%   48
-------------------------------------------------------------------------
TOTAL                           479      6     56      2    99%`;

const CODIGO_MUTANTES = `"""Mutaciones a mano (capítulo 10): ¿detectan errores las pruebas?

Cada mutación cambia una sola línea del código, como lo haría un error real; si la suite sigue en verde, el mutante
«vive» y ninguna prueba mira eso. Después de cada corrida el archivo vuelve a como estaba, aunque algo falle.

Uso, desde la raíz:  python scripts/mutantes.py
"""
import pathlib
import subprocess
import sys

RAIZ = pathlib.Path(__file__).parent.parent

# (archivo, texto original, texto mutado, qué error imita)
MUTANTES = [
    ("src/routers/exposiciones.py", "np.quantile(serie.rendimientos(), 1 - nivel)",
     "np.quantile(serie.rendimientos(), nivel)", "el cuantil del otro lado"),
    ("src/routers/exposiciones.py", "round(-cuantil * exposicion", "round(cuantil * exposicion", "el signo del VaR"),
    ("src/routers/exposiciones.py", "trm.valor, 2)", "trm.valor, 0)", "el VaR redondeado a pesos"),
    ("src/routers/exposiciones.py", "trm = observaciones[-1]", "trm = observaciones[0]", "la TRM de apertura en vez de la de cierre"),
    ("src/routers/exposiciones.py", '"n_rendimientos": max(len(observaciones) - 1, 0)',
     '"n_rendimientos": len(observaciones)', "un rendimiento de más"),
    ("src/serie.py", "return [b / a - 1 for a, b in zip(v, v[1:])]",
     "return [a / b - 1 for a, b in zip(v, v[1:])]", "el rendimiento invertido"),
    ("src/serie.py", "if (b.desde - a.hasta).days != 1]", "if (b.desde - a.hasta).days > 2]", "los huecos de un día pasan"),
    ("src/serie.py", "statistics.stdev(r[i - ventana:i])", "statistics.pstdev(r[i - ventana:i])",
     "la desviación poblacional (n en vez de n - 1)"),
    ("src/serie.py", "dias = (a.hasta - a.desde).days + 1", "dias = (a.hasta - a.desde).days", "los días por rendimiento, uno menos"),
    ("src/serie.py", "(desde is None or o.hasta >= desde)", "(desde is None or o.hasta > desde)", "el corte deja fuera el borde"),
    ("src/modelos.py", "minimo = math.ceil(round(1 / (1 - self.nivel), 9))",
     "minimo = math.floor(round(1 / (1 - self.nivel), 9)) - 1", "el mínimo de la cola, uno por debajo"),
    ("src/db/cache.py", "if hasta < self.hoy and self._cubierto(desde, hasta):",
     "if hasta <= self.hoy and self._cubierto(desde, hasta):", "la caché sirve el día de hoy"),
    ("src/db/cache.py", "        if hasta < self.hoy:\\n            self._guardar", "        if True:\\n            self._guardar",
     "la caché guarda también lo que llega a hoy"),
    ("src/db/cache.py", "ConsultaFuente.desde <= desde, ConsultaFuente.hasta >= hasta",
     "ConsultaFuente.desde <= hasta, ConsultaFuente.hasta >= desde", "un rango que solo se solapa cuenta como cubierto"),
    ("src/db/cache.py", "        except pydantic.ValidationError:\\n            return",
     "        except pydantic.ValidationError:\\n            pass", "la caché guarda filas que no validan"),
]

# Un mutante equivalente no cambia nada que se pueda observar: ninguna prueba puede matarlo, y no falta ninguna.
# La caché nunca guarda un rango que llegue a hoy, así que servir «hasta hoy inclusive» da lo mismo.
EQUIVALENTES = {"la caché sirve el día de hoy"}


def correr_suite() -> subprocess.CompletedProcess:
    """-x: basta la primera prueba que falle para matar al mutante; -p no:cacheprovider: sin rastro en .pytest_cache."""
    return subprocess.run([sys.executable, "-m", "pytest", "-x", "-q", "-p", "no:cacheprovider"],
                          cwd=RAIZ, capture_output=True, text=True, timeout=600)


def main() -> int:
    vivos, equivalentes = [], []
    for archivo, original, mutado, que in MUTANTES:
        ruta = RAIZ / archivo
        texto = ruta.read_text(encoding="utf-8")
        if texto.count(original) != 1:
            raise SystemExit(f"{archivo}: el texto a mutar no aparece exactamente una vez: {original!r}")
        ruta.write_text(texto.replace(original, mutado), encoding="utf-8")
        try:
            r = correr_suite()
        finally:
            ruta.write_text(texto, encoding="utf-8")
        if r.returncode == 0 and que in EQUIVALENTES:
            equivalentes.append(que)
            print(f"vive   {que}  (equivalente)")
        elif r.returncode == 0:
            vivos.append(que)
            print(f"VIVE   {que}")
        else:
            prueba = next((linea.split(" - ")[0].removeprefix("FAILED ") for linea in r.stdout.splitlines()
                           if linea.startswith(("FAILED", "ERROR"))), "?")
            print(f"muere  {que}  ← {prueba}")
    muertos = len(MUTANTES) - len(vivos) - len(equivalentes)
    print(f"{muertos} de {len(MUTANTES)} mutantes mueren; {len(equivalentes)} equivalente; {len(vivos)} vivos")
    return 1 if vivos else 0


if __name__ == "__main__":
    sys.exit(main())`;

const CODIGO_DEMO_MUTANTES = `"""scripts/mutantes.py de cap-10, corrido sobre las pruebas de cap-09 y sobre las de cap-10."""
import shutil
import sys

from comun import AQUI, copia, correr

for etiqueta, nombre in (("trm9", "cap-09"), ("trm10", "cap-10")):
    print(f"# las pruebas de {nombre}")
    repo = copia(etiqueta)
    (repo / "scripts").mkdir(exist_ok=True)
    shutil.copy(AQUI / "trm10" / "scripts" / "mutantes.py", repo / "scripts" / "mutantes.py")
    correr([sys.executable, "scripts/mutantes.py"], repo, "python scripts/mutantes.py")
    print()`;

const SALIDA_MUTANTES = `# las pruebas de cap-09
$ python scripts/mutantes.py
muere  el cuantil del otro lado  ← tests/test_persistencia.py::test_cada_var_queda_en_el_historial
muere  el signo del VaR  ← tests/test_persistencia.py::test_cada_var_queda_en_el_historial
VIVE   el VaR redondeado a pesos
muere  la TRM de apertura en vez de la de cierre  ← tests/test_var.py::test_noviembre_al_90
muere  un rendimiento de más  ← tests/test_var.py::test_noviembre_no_alcanza_para_el_95
muere  el rendimiento invertido  ← tests/test_serie.py::test_rendimientos
muere  los huecos de un día pasan  ← tests/test_validacion.py::test_un_hueco_impide_el_var
VIVE   la desviación poblacional (n en vez de n - 1)
muere  los días por rendimiento, uno menos  ← tests/test_validacion.py::test_la_respuesta_cuenta_los_dias_de_cada_rendimiento
muere  el corte deja fuera el borde  ← tests/test_serie.py::test_metodos_especiales
muere  el mínimo de la cola, uno por debajo  ← tests/test_validacion.py::test_el_minimo_crece_con_el_nivel[0.9-10]
vive   la caché sirve el día de hoy  (equivalente)
VIVE   la caché guarda también lo que llega a hoy
VIVE   un rango que solo se solapa cuenta como cubierto
muere  la caché guarda filas que no validan  ← tests/test_trm.py::test_si_falla_la_fuente_es_502[origen1]
10 de 15 mutantes mueren; 1 equivalente; 4 vivos

# las pruebas de cap-10
$ python scripts/mutantes.py
muere  el cuantil del otro lado  ← tests/test_persistencia.py::test_cada_var_queda_en_el_historial
muere  el signo del VaR  ← tests/test_persistencia.py::test_cada_var_queda_en_el_historial
muere  el VaR redondeado a pesos  ← tests/test_var.py::test_noviembre_al_90
muere  la TRM de apertura en vez de la de cierre  ← tests/test_var.py::test_noviembre_al_90
muere  un rendimiento de más  ← tests/test_var.py::test_noviembre_no_alcanza_para_el_95
muere  el rendimiento invertido  ← tests/test_propiedades.py::test_los_rendimientos_encadenados_dan_el_cambio_total
muere  los huecos de un día pasan  ← tests/test_validacion.py::test_un_hueco_impide_el_var
muere  la desviación poblacional (n en vez de n - 1)  ← tests/test_serie.py::test_la_volatilidad_es_la_desviacion_muestral
muere  los días por rendimiento, uno menos  ← tests/test_validacion.py::test_la_respuesta_cuenta_los_dias_de_cada_rendimiento
muere  el corte deja fuera el borde  ← tests/test_serie.py::test_metodos_especiales
muere  el mínimo de la cola, uno por debajo  ← tests/test_validacion.py::test_el_minimo_crece_con_el_nivel[0.9-10]
vive   la caché sirve el día de hoy  (equivalente)
muere  la caché guarda también lo que llega a hoy  ← tests/test_persistencia.py::test_lo_que_llego_a_hoy_se_vuelve_a_pedir_al_dia_siguiente
muere  un rango que solo se solapa cuenta como cubierto  ← tests/test_persistencia.py::test_un_rango_que_solo_se_solapa_no_sale_de_la_cache
muere  la caché guarda filas que no validan  ← tests/test_trm.py::test_si_falla_la_fuente_es_502[origen1]
14 de 15 mutantes mueren; 1 equivalente; 0 vivos`;

const CODIGO_PRUEBAS_CACHE = `def test_un_rango_pasado_no_se_vuelve_a_pedir(cliente, fuente_contada):
    primera = cliente.get("/trm", params=RANGO).json()
    segunda = cliente.get("/trm", params=RANGO).json()
    assert fuente_contada.pedidos == [(date(2026, 11, 1), date(2026, 11, 20))]
    assert segunda == primera


def test_lo_que_llego_a_hoy_se_vuelve_a_pedir_al_dia_siguiente(cliente, fuente_contada, sustituir):
    """Capítulo 10: mata al mutante que guarda también los rangos que llegan a hoy."""
    sustituir(hoy, date(2026, 11, 20))
    cliente.get("/trm", params=RANGO)
    sustituir(hoy, date(2026, 11, 21))  # al otro día la TRM del 20 ya es definitiva, pero no se guardó
    cliente.get("/trm", params=RANGO)
    assert len(fuente_contada.pedidos) == 2


def test_un_rango_que_solo_se_solapa_no_sale_de_la_cache(cliente, fuente_contada):
    """Capítulo 10: mata al mutante que da por cubierto un rango que solo se solapa con uno guardado."""
    cliente.get("/trm", params={"desde": "2026-11-01", "hasta": "2026-11-10"})
    r = cliente.get("/trm", params={"desde": "2026-11-05", "hasta": "2026-11-20"})
    assert len(fuente_contada.pedidos) == 2
    assert r.json()[-1]["hasta"] >= "2026-11-20"`;

const CODIGO_VOL_VIEJA = `def test_volatilidad(noviembre):
    v = noviembre.volatilidad(5)
    assert len(v) == 12
    assert all(x > 0 for x in v)
    with pytest.raises(ValueError):
        noviembre.volatilidad(1)`;

const CODIGO_VOL_NUEVA = `def test_la_volatilidad_es_la_desviacion_muestral():
    """Capítulo 10: tres valores, dos rendimientos y la desviación con n - 1, calculada aparte.
    test_volatilidad solo mira la longitud y el signo: con la poblacional (n) también pasa."""
    filas = [{"valor": v, "vigenciadesde": f"2026-11-0{d}T00:00:00.000", "vigenciahasta": f"2026-11-0{d}T00:00:00.000"}
             for d, v in ((2, "4000"), (3, "4040"), (4, "3999.6"))]
    serie = SerieTRM([ObservacionTRM.model_validate(f) for f in filas])
    r = serie.rendimientos(logaritmicos=True)
    assert serie.volatilidad(2) == [pytest.approx(statistics.stdev(r))]
    assert serie.volatilidad(2) != [pytest.approx(statistics.pstdev(r))]`;

const CODIGO_DEFECTOS = `"""Tres pruebas con defecto, en verde, y las mutaciones que las delatan (las tres clases de la Parte D del Taller)."""
from comun import copia, pytest

repo = copia("trm10")
(repo / "tests" / "test_zz_defectos.py").write_text('''EXPORTACION = {"nombre": "exportación de café", "monto_usd": 120000}
NOVIEMBRE_AL_90 = {"desde": "2026-11-01", "hasta": "2026-11-30", "nivel": 0.9}
CALCULADOS = []


def test_el_var_es_reproducible(cliente):
    """Dos cálculos del mismo VaR dan lo mismo."""
    cliente.post("/exposiciones", json=EXPORTACION)
    primero = cliente.get("/exposiciones/1/var", params=NOVIEMBRE_AL_90).json()["var_cop"]
    segundo = cliente.get("/exposiciones/1/var", params=NOVIEMBRE_AL_90).json()["var_cop"]
    assert primero == segundo


def test_el_var_usa_la_trm_de_cierre(cliente):
    """El VaR en pesos usa la TRM del último día de la muestra."""
    cliente.post("/exposiciones", json=EXPORTACION)
    assert cliente.get("/exposiciones/1/var", params=NOVIEMBRE_AL_90).json()["var_cop"] > 0


def test_calcula_el_var(cliente):
    cliente.post("/exposiciones", json=EXPORTACION)
    CALCULADOS.append(cliente.get("/exposiciones/1/var", params=NOVIEMBRE_AL_90).json()["var_cop"])


def test_hay_un_calculo():
    assert len(CALCULADOS) == 1
''', encoding="utf-8")
ruta = repo / "src" / "routers" / "exposiciones.py"
original = ruta.read_text(encoding="utf-8")

print("# las cuatro, sobre el código correcto")
pytest(["-q", "tests/test_zz_defectos.py"], repo, ultimas=1)
print("\\n# la última, sola")
pytest(["-q", "tests/test_zz_defectos.py::test_hay_un_calculo"], repo, filtro=lambda l: l.startswith(("E ", "FAILED", "1 failed")))
for que, viejo, nuevo in (("la TRM de apertura en vez de la de cierre", "trm = observaciones[-1]", "trm = observaciones[0]"),
                          ("el cuantil del otro lado", "np.quantile(serie.rendimientos(), 1 - nivel)", "np.quantile(serie.rendimientos(), nivel)")):
    ruta.write_text(original.replace(viejo, nuevo), encoding="utf-8")
    print(f"\\n# mutante: {que}")
    pytest(["-q", "tests/test_zz_defectos.py", "tests/test_var.py"], repo, filtro=lambda l: l.startswith("FAILED") or " passed" in l or " failed" in l)
    ruta.write_text(original, encoding="utf-8")`;

const SALIDA_DEFECTOS = `# las cuatro, sobre el código correcto
$ python -m pytest -q tests/test_zz_defectos.py
…
4 passed in 0.10s

# la última, sola
$ python -m pytest -q tests/test_zz_defectos.py::test_hay_un_calculo
E       assert 0 == 1
E        +  where 0 = len([])
FAILED tests/test_zz_defectos.py::test_hay_un_calculo - assert 0 == 1
1 failed in 0.07s

# mutante: la TRM de apertura en vez de la de cierre
$ python -m pytest -q tests/test_zz_defectos.py tests/test_var.py
E         comparison failed
FAILED tests/test_var.py::test_noviembre_al_90 - assert 1261659.44 == 1386704...
FAILED tests/test_var.py::test_var_con_enero_a_noviembre - AssertionError: as...
2 failed, 12 passed in 0.17s

# mutante: el cuantil del otro lado
$ python -m pytest -q tests/test_zz_defectos.py tests/test_var.py
E         comparison failed
E         comparison failed
FAILED tests/test_zz_defectos.py::test_el_var_usa_la_trm_de_cierre - assert -...
FAILED tests/test_var.py::test_noviembre_al_90 - assert -8624401.34 == 138670...
FAILED tests/test_var.py::test_var_con_enero_a_noviembre - assert -5407484.99...
FAILED tests/test_var.py::test_var_crece_con_el_nivel - assert -10080377.34 >...
4 failed, 10 passed in 0.18s`;

const CODIGO_PROPIEDADES = `"""Propiedades de SerieTRM con Hypothesis (capítulo 10).

Una prueba con ejemplos dice «con estos datos sale esto». Una propiedad dice «con cualquier serie, esto se cumple»,
y Hypothesis busca la serie que la rompa. Son funciones puras: no piden fixtures ni base.
"""
import math
from datetime import date, timedelta

from hypothesis import given, strategies as st

from modelos import ObservacionTRM
from serie import SerieTRM

INICIO = date(2026, 1, 1)
# entre 2 y 60 valores de TRM, con dos decimales, como los publica la Superintendencia
valores = st.lists(st.decimals(min_value="1000", max_value="9999.99", places=2), min_size=2, max_size=60)


def serie_de(vals) -> SerieTRM:
    """Una observación por día, sin huecos, desde el 1 de enero."""
    return SerieTRM([ObservacionTRM(valor=float(v), desde=INICIO + timedelta(i), hasta=INICIO + timedelta(i))
                     for i, v in enumerate(vals)])


@given(valores)
def test_hay_un_rendimiento_menos_que_observaciones(vals):
    assert len(serie_de(vals).rendimientos()) == len(vals) - 1


@given(valores)
def test_los_rendimientos_encadenados_dan_el_cambio_total(vals):
    s = serie_de(vals)
    assert math.isclose(math.prod(1 + r for r in s.rendimientos()), float(vals[-1]) / float(vals[0]), rel_tol=1e-9)


@given(valores, st.integers(0, 59), st.integers(0, 59))
def test_un_corte_no_inventa_observaciones(vals, a, b):
    s = serie_de(vals)
    corte = s[INICIO + timedelta(min(a, b)):INICIO + timedelta(max(a, b))]
    assert {o.desde for o in corte} <= {o.desde for o in s}`;

const CODIGO_HYPOTHESIS = `"""Una propiedad falsa: Hypothesis busca la serie que la rompe y la reduce al caso más simple."""
from comun import copia, pytest

repo = copia("trm10")
(repo / "tests" / "test_zz_propiedad_falsa.py").write_text('''from hypothesis import given, strategies as st

from test_propiedades import serie_de

tres_o_mas = st.lists(st.decimals(min_value="1000", max_value="9999.99", places=2), min_size=3, max_size=60)


@given(tres_o_mas)
def test_la_volatilidad_siempre_es_positiva(vals):
    assert all(v > 0 for v in serie_de(vals).volatilidad(2))
''', encoding="utf-8")
pytest(["-q", "tests/test_zz_propiedad_falsa.py", "--hypothesis-seed=0"], repo,
       filtro=lambda l: (l.startswith(("E ", "FAILED", "1 failed")) or "vals=" in l) and "generator object" not in l)
print()
pytest(["-q", "tests/test_propiedades.py", "--hypothesis-show-statistics"], repo,
       filtro=lambda l: "::" in l or "Stopped" in l or " passed" in l)`;

const SALIDA_HYPOTHESIS = `$ python -m pytest -q tests/test_zz_propiedad_falsa.py --hypothesis-seed=0
E       assert False
E       Failing test case: test_la_volatilidad_siempre_es_positiva(
E           vals=[Decimal('1000.00'), Decimal('1000.00'), Decimal('1000.00')],
E       )
FAILED tests/test_zz_propiedad_falsa.py::test_la_volatilidad_siempre_es_positiva
1 failed in 0.13s

$ python -m pytest -q tests/test_propiedades.py --hypothesis-show-statistics
tests/test_propiedades.py::test_hay_un_rendimiento_menos_que_observaciones:
  - Stopped because settings.max_examples=100
tests/test_propiedades.py::test_los_rendimientos_encadenados_dan_el_cambio_total:
  - Stopped because settings.max_examples=100
tests/test_propiedades.py::test_un_corte_no_inventa_observaciones:
  - Stopped because settings.max_examples=100
3 passed in 0.15s`;

const CODIGO_ENTORNO = `"""La primera capa de la reproducibilidad (capítulo 10): lo instalado es lo que fija requirements.txt.

Si alguien actualiza un paquete en su entorno, estas pruebas lo dicen antes de que aparezca una diferencia rara.
"""
import pathlib
import sys
from importlib.metadata import version

import pytest

REQUISITOS = pathlib.Path(__file__).parent.parent / "requirements.txt"
FIJADOS = [linea.split("==") for linea in REQUISITOS.read_text(encoding="utf-8").split() if "==" in linea]


def test_python_del_curso():
    assert sys.version_info[:2] == (3, 14)


@pytest.mark.parametrize(("paquete", "fijada"), FIJADOS, ids=[p for p, _ in FIJADOS])
def test_lo_instalado_es_lo_fijado(paquete, fijada):
    assert version(paquete) == fijada`;

const CODIGO_REPRODUCIBLE = `"""Orden y estado: dos corridas seguidas, un archivo solo, y la base de la aplicación sin tocar (criterio B8).
Y la capa del entorno: test_entorno.py falla si lo instalado no es lo fijado."""
import hashlib
import sys

from comun import copia, correr, pytest

repo = copia("trm10")
correr([sys.executable, "-m", "alembic", "upgrade", "head"], repo, "alembic upgrade head", filtro=lambda l: False)
huella = lambda: hashlib.sha256((repo / "trm.db").read_bytes()).hexdigest()[:16]
antes = huella()
print(f"trm.db antes:   {antes}")
pytest(["-q"], repo, ultimas=1)
pytest(["-q"], repo, ultimas=1)
pytest(["-q", "tests/test_persistencia.py"], repo, ultimas=1)
print(f"trm.db después: {huella()}  ({'igual' if huella() == antes else 'CAMBIÓ'})")

print("\\n# requirements.txt dice numpy==2.5.4, y está instalada la 2.5.5")
req = repo / "requirements.txt"
req.write_text(req.read_text(encoding="utf-8").replace("numpy==2.5.5", "numpy==2.5.4"), encoding="utf-8")
pytest(["-q", "tests/test_entorno.py"], repo, filtro=lambda l: l.startswith(("FAILED", "E       AssertionError")) or " failed" in l)`;

const SALIDA_REPRODUCIBLE = `$ alembic upgrade head
trm.db antes:   d14cbfec87365e24
$ python -m pytest -q
…
142 passed in 0.82s
$ python -m pytest -q
…
142 passed in 0.79s
$ python -m pytest -q tests/test_persistencia.py
…
7 passed in 0.14s
trm.db después: d14cbfec87365e24  (igual)

# requirements.txt dice numpy==2.5.4, y está instalada la 2.5.5
$ python -m pytest -q tests/test_entorno.py
E       AssertionError: assert '2.5.5' == '2.5.4'
FAILED tests/test_entorno.py::test_lo_instalado_es_lo_fijado[numpy] - Asserti...
1 failed, 15 passed in 0.08s`;

const SALIDA_PIP_COMPILE = `$ pip-compile --generate-hashes --strip-extras -o requirements.lock requirements.txt
# requirements.lock: 43 paquetes fijados (requirements.txt nombra 15) y 1101 hashes
starlette==1.10.0 \\
    --hash=sha256:478c0ab3b4ced6e82719849c118fa406f0278a3499c1a898cd15cd31bdc38ce4 \\
    --hash=sha256:b8399098d4c1e3522734f7235dc79b1fc967f96cf139c81e0fa30479e0685f9b
    # via fastapi
…
# los que requirements.txt no nombra:
annotated-doc==0.0.7, annotated-types==0.8.0, anyio==4.16.0, ast-serialize==0.13.1, certifi==2026.11.20, charset-normalizer==3.5.3, click==8.5.1, h11==0.16.0, httpcore2==2.18.1, idna==3.22, iniconfig==2.3.1, librt==0.17.0, mako==1.4.3, markupsafe==3.0.4, mypy-extensions==1.2.0, opentelemetry-api==1.46.1, packaging==26.4, pathspec==1.1.1, pluggy==1.7.0, pydantic-core==2.50.5, pygments==2.21.0, python-dotenv==1.2.4, sortedcontainers==2.4.0, starlette==1.10.0, truststore==0.10.5, typing-extensions==4.16.0, typing-inspection==0.4.5, urllib3==2.8.0`;

const CODIGO_README_DESDE_CERO = `## Desde cero

En una máquina con Python 3.14 y git, sin nada más instalado (en Windows, \`.venv\\Scripts\\activate\`):

\`\`\`bash
git clone <dirección del repositorio> trm-api
cd trm-api
git checkout cap-10
python3.14 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m pytest
\`\`\`

Las pruebas **no usan la red**: desde \`cap-10\`, una que lo intente falla. Para levantar el servicio sobre una base
nueva:

\`\`\`bash
alembic upgrade head
uvicorn app:app --app-dir src
\`\`\`

Para otra etiqueta, se cambia \`cap-10\` por la que se quiera; cada una trae su \`requirements.txt\`.`;

const CODIGO_DESDE_CERO = `"""«Desde cero», como lo dice el README de trm-api (cap-10): clonar, crear el venv, instalar, probar, migrar y levantar.

    python3.14 desde_cero.py <ruta o dirección del repositorio>

Todo pasa en una carpeta temporal nueva. Lo que se muestra es lo que se escribiría en la terminal.
"""
import pathlib
import subprocess
import sys
import tempfile
import time
import urllib.request

ORIGEN = sys.argv[1]
base = pathlib.Path(tempfile.mkdtemp())
repo = base / "trm-api"


def correr(comando, mostrar, cwd=base, ultimas=None, env=None):
    print(f"$ {mostrar}")
    r = subprocess.run(comando, cwd=cwd, capture_output=True, text=True, env=env, timeout=900)
    if r.returncode:
        raise SystemExit(r.stdout + r.stderr)
    lineas = (r.stdout + r.stderr).replace(str(base), ".").rstrip("\\n").splitlines()
    if ultimas is not None:
        lineas = lineas[-ultimas:] if ultimas else []
    if lineas:
        print("\\n".join(lineas))


correr(["git", "clone", "-q", ORIGEN, "trm-api"], "git clone <dirección del repositorio> trm-api", ultimas=0)
correr(["git", "checkout", "-q", "cap-10"], "git checkout cap-10", cwd=repo, ultimas=0)
correr(["python3.14", "-m", "venv", ".venv"], "python3.14 -m venv .venv", cwd=repo, ultimas=0)
py = str(repo / ".venv" / "bin" / "python")
correr([py, "--version"], "python --version", cwd=repo)
inicio = time.monotonic()
correr([py, "-m", "pip", "install", "-q", "-r", "requirements.txt"], "pip install -r requirements.txt", cwd=repo, ultimas=0)
print(f"(instalado en {time.monotonic() - inicio:.0f} s, con la caché de pip del computador)")
correr([py, "-m", "pytest", "-q", "-p", "no:cacheprovider"], "python -m pytest", cwd=repo, ultimas=1)
correr([py, "-m", "alembic", "upgrade", "head"], "alembic upgrade head", cwd=repo)
servidor = subprocess.Popen([py, "-m", "uvicorn", "app:app", "--app-dir", "src", "--port", "8710"], cwd=repo,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    print("$ uvicorn app:app --app-dir src --port 8710")
    for _ in range(50):
        try:
            with urllib.request.urlopen("http://127.0.0.1:8710/health", timeout=1) as r:
                print("$ curl http://127.0.0.1:8710/health")
                print(r.read().decode())
                break
        except OSError:
            time.sleep(0.2)
    else:
        raise SystemExit("uvicorn no respondió")
finally:
    servidor.terminate()
    servidor.wait(timeout=10)`;

const SALIDA_DESDE_CERO = `$ git clone <dirección del repositorio> trm-api
$ git checkout cap-10
$ python3.14 -m venv .venv
$ python --version
Python 3.14.4
$ pip install -r requirements.txt
(instalado en 6 s, con la caché de pip del computador)
$ python -m pytest
142 passed in 3.33s
$ alembic upgrade head
INFO  [alembic.runtime.migration] Context impl SQLiteImpl.
INFO  [alembic.runtime.migration] Will assume non-transactional DDL.
INFO  [alembic.runtime.migration] Running upgrade  -> 7dfe91e534bd, tablas del capítulo 9: exposicion, observacion_trm y registro_prediccion
INFO  [alembic.runtime.migration] Running upgrade 7dfe91e534bd -> 3674525e25b4, historial del VaR (calculo_var) y rangos ya consultados a la fuente (consulta_fuente)
$ uvicorn app:app --app-dir src --port 8710
$ curl http://127.0.0.1:8710/health
{"status":"ok"}`;

const CODIGO_ESTADO_COMPARTIDO = [
    'CALCULADOS = []',
    '',
    'def test_calcula_el_var(cliente):',
    '    cliente.post("/exposiciones", json=EXPORTACION)',
    '    var = cliente.get("/exposiciones/1/var", params=NOVIEMBRE_AL_90)',
    '    CALCULADOS.append(var.json()["var_cop"])',
    '',
    'def test_hay_un_calculo():',
    '    assert len(CALCULADOS) == 1',
];

/* ------------------------------------------------------------ Figuras */

const COLOR_NIVEL = {
    'unitaria': ['#0F766E', '#CCFBF1'],
    'integración, app en el proceso': ['#3D008D', '#EDE9FE'],
    'integración, base migrada': ['#ED1E79', '#FCE7F3'],
};

/* La suite de trm-api (cap-10) por nivel, con los números de demo_suite.py (salida congelada). */
const SuitePorNivel = () => {
    const orden = ['integración, base migrada', 'integración, app en el proceso', 'unitaria'];
    const filas = orden.map((nombre) => DATOS.niveles.find((n) => n.nivel === nombre));
    const mayor = Math.max(...filas.map((f) => f.n));
    const ancho = (n) => 40 + 380 * n / mayor;
    const pct = (n) => Math.round(100 * n / DATOS.total);
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 640 250" className="w-full h-auto" style={{ minWidth: 520 }} role="img"
                aria-label={`Las ${DATOS.total} pruebas de trm-api en cap-10, por nivel. ` + filas.map((f) => `${f.nivel}: ${f.n} pruebas (${pct(f.n)} %), ${f.s.toFixed(2)} segundos en total`).join('; ') + '. Ninguna prueba de punta a punta.'}>
                <text x="250" y="18" fontSize="11.5" textAnchor="middle" fill="#6B7280" fontWeight="700">PRUEBAS POR NIVEL</text>
                <text x="565" y="18" fontSize="11.5" textAnchor="middle" fill="#6B7280" fontWeight="700">TIEMPO</text>
                <rect x="70" y="32" width="360" height="34" rx="6" fill="#FFFFFF" stroke="#9CA3AF" strokeDasharray="5 4" />
                <text x="250" y="54" fontSize="11.5" textAnchor="middle" fill="#6B7280">de punta a punta: 0 (llegan con el despliegue)</text>
                {filas.map((f, i) => {
                    const [borde, fondo] = COLOR_NIVEL[f.nivel];
                    const y = 78 + 52 * i;
                    const w = ancho(f.n);
                    const fuera = w < 200; /* el rótulo no cabe en la barra: va a su derecha */
                    const tx = fuera ? 250 + w / 2 + 10 : 250;
                    const ancla = fuera ? 'start' : 'middle';
                    return (
                        <g key={f.nivel}>
                            <rect x={250 - w / 2} y={y} width={w} height="42" rx="6" fill={fondo} stroke={borde} />
                            <text x={tx} y={y + 18} fontSize="12" textAnchor={ancla} fontWeight="700">{f.nivel}</text>
                            <text x={tx} y={y + 34} fontSize="11.5" textAnchor={ancla} fill="#374151">{f.n} pruebas · {pct(f.n)} %</text>
                            <text x="565" y={y + 26} fontSize="12" textAnchor="middle" fontFamily="monospace">{f.s.toFixed(2)} s</text>
                        </g>
                    );
                })}
                <text x="20" y="242" fontSize="10.5" fill="#374151">El tiempo es el de preparar, correr y limpiar cada prueba, sumado por nivel; cambia un poco en cada corrida.</text>
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 1. Las {DATOS.total} pruebas de <code>trm-api</code> en <code>cap-10</code>, por nivel. El medio es más ancho que la base, y aun así la suite entera tarda menos de un segundo.</figcaption>
            <Fuente propia>a partir de la ejecución de <code>demo_suite.py</code> con el plugin <code>niveles.py</code> sobre <code>trm-api</code> (<code>cap-10</code>)</Fuente>
        </figure>
    );
};

/* Cobertura, mutantes muertos y respuestas declaradas provocadas, en cap-09 y cap-10. */
const CoberturaFrenteAMutantes = () => {
    const medidas = (v) => [
        { nombre: 'líneas y ramas cubiertas', valor: v.cobertura, texto: `${v.cobertura} %` },
        { nombre: 'mutantes muertos (sin el equivalente)', valor: Math.round(100 * v.muertos / (v.mutantes - v.equivalentes)), texto: `${v.muertos} de ${v.mutantes - v.equivalentes}` },
        { nombre: 'respuestas declaradas que se provocan', valor: Math.round(100 * (v.declaradas - v.sin_provocar) / v.declaradas), texto: `${v.declaradas - v.sin_provocar} de ${v.declaradas}` },
    ];
    const colores = ['#9CA3AF', '#ED1E79', '#3D008D'];
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 430 272" className="w-full h-auto block mx-auto" style={{ maxWidth: 560 }} role="img"
                aria-label={DATOS.versiones.map((v) => `${v.etiqueta}: ` + medidas(v).map((m) => `${m.nombre}, ${m.texto}`).join('; ')).join('. ') + '.'}>
                {DATOS.versiones.map((v, j) => (
                    <g key={v.etiqueta}>
                        <text x={114 + 214 * j} y="20" fontSize="13" textAnchor="middle" fontWeight="700" fontFamily="monospace">{v.etiqueta}</text>
                        {medidas(v).map((m, i) => {
                            const x = 26 + 214 * j + 64 * i;
                            const h = 1.6 * m.valor;
                            return (
                                <g key={m.nombre}>
                                    <rect x={x} y={200 - h} width="48" height={h} rx="4" fill={colores[i]} />
                                    <text x={x + 24} y={194 - h} fontSize="10.5" textAnchor="middle" fontWeight="700">{m.texto}</text>
                                </g>
                            );
                        })}
                        <line x1={16 + 214 * j} y1="200" x2={212 + 214 * j} y2="200" stroke="#6B7280" />
                    </g>
                ))}
                {['cobertura de líneas y ramas', 'mutantes muertos, sin el equivalente', 'respuestas declaradas que alguna prueba provoca'].map((nombre, i) => (
                    <g key={nombre}>
                        <rect x="30" y={216 + 17 * i} width="12" height="12" rx="2" fill={colores[i]} />
                        <text x="50" y={226 + 17 * i} fontSize="11" fill="#374151">{nombre}</text>
                    </g>
                ))}
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 2. De <code>cap-09</code> a <code>cap-10</code>, la cobertura no se movió; lo que cambió fue cuántos errores detectan las pruebas y cuántas respuestas de la API provocan.</figcaption>
            <Fuente propia>a partir de la ejecución de <code>demo_cobertura.py</code>, <code>demo_mutantes.py</code> y <code>demo_modos.py</code> sobre <code>trm-api</code> (<code>cap-09</code> y <code>cap-10</code>)</Fuente>
        </figure>
    );
};

/* Lo que cambia la fixture cliente, con lo que dice tests/conftest.py de cap-10. */
const DoblesDeLaPrueba = () => (
    <figure className="my-8">
        <div className="overflow-x-auto">
            {/* fuente-ok: es la figura 3; su <Fuente> va al pie, después del figcaption */}
            <table className="text-sm" style={{ minWidth: 560 }}>
                <thead><tr><th>Por donde pasa la petición</th><th>En el servicio</th><th>En la prueba (fixture <code>cliente</code>)</th></tr></thead>
                <tbody>
                    <tr><td>Quién la manda</td><td>Un cliente HTTP, por la red, a uvicorn</td><td><code>TestClient</code>: la app corre en el mismo proceso, sin red</td></tr>
                    <tr><td>La configuración</td><td><code>Settings()</code>, con el <code>.env</code> y las variables de entorno</td><td><code>Settings(_env_file=None)</code>: el <code>.env</code> de quien corre las pruebas no cuenta</td></tr>
                    <tr><td>La fuente</td><td><code>FuenteDatosGov</code>, que le pide la TRM a datos.gov.co</td><td><code>FuenteMuestra</code> con la muestra de noviembre; o <code>FuenteContada</code>, que anota cada pedido, o <code>FuenteCaida</code>, que siempre falla</td></tr>
                    <tr><td>El día de hoy</td><td><code>date.today()</code></td><td>El 30 de noviembre de 2026, siempre</td></tr>
                    <tr><td>La base</td><td><code>trm.db</code>, migrada con Alembic</td><td>Una base en memoria por prueba, con <code>create_all</code> y <code>StaticPool</code></td></tr>
                    <tr><td>La red</td><td>Abierta</td><td><code>sin_red</code>: cualquier conexión fuera de la máquina es un error</td></tr>
                </tbody>
            </table>
        </div>
        <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 3. Lo que cambia una prueba que pide <code>cliente</code>: las rutas y los cálculos son los del servicio; lo que viene de afuera es un doble que la prueba controla.</figcaption>
        <Fuente propia>a partir de <code>tests/conftest.py</code> (<code>trm-api</code>, <code>cap-10</code>)</Fuente>
    </figure>
);

/* ------------------------------------------------------------ 1. Antes de empezar */

const AperturaSection = () => (
    <div className="prose-lp">
        <Motivacion gancho="¿Tus pruebas detectarían un error?">
            <p><code>trm-api</code> llegó al capítulo 9 con 108 pruebas en verde, y esas pruebas ejecutan el 99 % de sus líneas. Ahora imagina que alguien cambia una línea y el VaR sale redondeado a pesos, o que la volatilidad se calcula dividiendo por <em>n</em> en vez de <em>n</em> − 1. Con las pruebas de <code>cap-09</code>, la suite sigue en verde con esos dos errores y con dos más de la caché: nadie se entera. Que las pruebas pasen no dice si detectan algo.</p>
            <p>Esta semana pones a prueba las pruebas. Las ordenas, les quitas la red, les cambias el código a propósito para ver si lo notan, les pides que busquen solas los casos que rompen una propiedad y defines qué quiere decir que un resultado de <code>trm-api</code> sea reproducible.</p>
        </Motivacion>

        <h3>Cómo se usa este material</h3>
        <p>Semana 10 · sesión de 4 horas. Lleva el repositorio de tu proyecto y el de <code>trm-api</code> en la etiqueta <code>cap-10</code>.</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Momento</th><th>Qué se hace</th></tr></thead>
                <tbody>
                    <tr><td>Teoría</td><td><ul>
                        <li>La pirámide de testing, medida sobre la suite de <code>trm-api</code> (sección 2)</li>
                        <li>pytest y su configuración (sección 3)</li>
                        <li><code>TestClient</code> de FastAPI y las fixtures (sección 4)</li>
                        <li>Qué significa que un resultado sea reproducible (sección 9)</li>
                    </ul></td></tr>
                    <tr><td>Práctica</td><td><ul>
                        <li>Pruebas para las respuestas exitosas y para cada modo de fallo previsto (sección 5)</li>
                        <li>Si tus pruebas detectan errores: cobertura y mutaciones (sección 6)</li>
                        <li>El reto: tres pruebas con defecto y la mutación que delata a cada una (sección 7)</li>
                    </ul></td></tr>
                    <tr><td>Trabajo autónomo</td><td><ul>
                        <li>Cubrir al menos tres endpoints de tu proyecto y documentar cómo clonarlo y ejecutarlo desde cero (sección 10)</li>
                    </ul></td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>según el syllabus del curso (semana 10)</Fuente>

        <Box type="info" label="Lo que ya viste">
            <p className="mb-0"><code>TestClient</code> (capítulos 4 y 5); <code>dependency_overrides</code>, la fixture <code>sustituir</code> y <code>conftest.py</code> (capítulo 8); la base en memoria con <code>StaticPool</code>, la base migrada en un archivo temporal y la fuente que cuenta sus pedidos (capítulo 9). Aquí se usan sin volver a explicarlos, y se ordenan.</p>
        </Box>

        <Box type="info" label="Lo que entregas esta semana">
            <p className="mb-0">Dos cosas, en el repositorio de siempre. El <strong>reto</strong> de la sección 7, sobre <code>trm-api</code>. Y el <strong>trabajo autónomo</strong> de la sección 10, sobre tu proyecto. <code>trm-api</code> en <code>cap-10</code> agrega tres dependencias, <code>hypothesis==6.173.3</code>, <code>pytest-cov==7.1.0</code> y <code>coverage==7.18.0</code>; 34 pruebas nuevas, para un total de 142; el guion <code>scripts/mutantes.py</code>, y una sección «Desde cero» en el README. El código de <code>src/</code> no cambia: esta semana solo cambian las pruebas.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 2. La suite que ya tienes */

const SuiteSection = () => (
    <div className="prose-lp">
        <h3>La pirámide</h3>
        <p>La pirámide de testing es una manera de repartir las pruebas automáticas. Su punto esencial, en palabras de Martin Fowler, es que conviene tener muchas más pruebas unitarias, de bajo nivel, que pruebas amplias que recorren la aplicación desde la interfaz <Cita k='fowler2012testpyramid' loc='«Test Pyramid»' />. La mayoría la conoce por Mike Cohn, que la describió en su libro <em>Succeeding with Agile</em>, de 2009 <Cita k='fowler2012testpyramid' loc='«Etymology»' />. Ham Vocke resume lo que conviene recordar de ella: escribir pruebas de distinta granularidad, y menos pruebas cuanto más alto es el nivel <Cita k='vocke2018practical' loc='«The Test Pyramid»' />. En el Google Testing Blog, Mike Wacker cuenta que Google suele sugerir, como primera aproximación, un reparto de 70 % unitarias, 20 % de integración y 10 % de punta a punta, y aclara que la mezcla exacta cambia en cada equipo, aunque en general conserva la forma de pirámide <Cita k='wacker2015e2e' loc='«Testing Pyramid»' />.</p>
        <p>La pirámide descansa en un supuesto: que las pruebas amplias son costosas, lentas y frágiles comparadas con las unitarias. Fowler admite excepciones: si las pruebas de alto nivel son rápidas, confiables y baratas de cambiar, las de bajo nivel no hacen falta <Cita k='fowler2012testpyramid' loc='«Test Pyramid»' />. Así que la pregunta no es si tu suite tiene forma de pirámide, sino cuánto cuesta cada nivel.</p>

        <h3>La suite de <code>trm-api</code>, medida</h3>
        <p>Este guion corre la suite de <code>cap-10</code> con un plugin que clasifica cada prueba por lo que pide: una prueba que pide <code>base_migrada</code> trabaja sobre una base creada por Alembic; una que pide <code>cliente</code>, sobre la app entera en el mismo proceso; las demás son unitarias. <code>--durations=5</code> pide además las cinco duraciones más largas, de preparar o correr una prueba <Cita k='pytest-doc-reference' loc='«--durations»' />.</p>
        <Accordion items={[
            { titulo: 'Lo que comparten los guiones (comun.py)', contenido: (<CodeBlock title="comun.py" lang="python" code={CODIGO_COMUN} />) },
            { titulo: 'El plugin que clasifica (niveles.py)', contenido: (<CodeBlock title="niveles.py" lang="python" code={CODIGO_NIVELES} />) },
        ]} />
        <CodeBlock title="demo_suite.py" lang="python" code={CODIGO_SUITE} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_SUITE} />) }]} />

        <SuitePorNivel />

        <p>La suite de <code>trm-api</code> no tiene forma de pirámide: hay más pruebas de integración que unitarias, y ninguna de punta a punta. Pero el supuesto de la pirámide no se cumple aquí. Las pruebas de integración no usan la red ni un servidor: <code>TestClient</code> llama a la app en el mismo proceso, con una base en memoria, y cada una tarda unos milisegundos. De las cinco más lentas, tres son las de propiedad de la sección 8, que son unitarias pero corren cien casos cada una; las otras dos son de la precarga. Las de punta a punta, contra el servicio desplegado, tendrán sentido cuando haya un servicio desplegado (capítulo 12).</p>

        <Ejercicio tipo="E7"><MCQ
            pregunta={<>Un compañero mira la figura 1 y propone convertir 40 pruebas de integración en unitarias, «para que la suite tenga forma de pirámide». ¿Qué le respondes?</>}
            opciones={[
                { texto: 'Que sí: el reparto 70/20/10 es la forma correcta de cualquier suite', correcta: false },
                { texto: 'Que la forma no es la meta: estas pruebas de integración son rápidas y estables', correcta: true, justificacion: 'La pirámide se apoya en que las pruebas amplias son lentas y frágiles. Aquí no lo son: las 79 de integración, contando las 6 que migran una base, tardan medio segundo en total y no dependen de la red. Wacker presenta el 70/20/10 como una primera aproximación que cambia en cada equipo.' },
                { texto: 'Que no se puede: una prueba con TestClient no se puede escribir como unitaria', correcta: false },
                { texto: 'Que sí, porque las pruebas de integración son las que vuelven inestable una suite', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 3. pytest en orden */

const OrdenSection = () => (
    <div className="prose-lp">
        <h3>La configuración, en un solo lugar</h3>
        <p>Desde el capítulo 1, <code>trm-api</code> configura pytest en <code>pyproject.toml</code>. En <code>cap-10</code> la sección queda así:</p>
        <CodeBlock title="pyproject.toml (pytest)" lang="toml" code={CODIGO_PYPROJECT} />
        <p><code>[tool.pytest.ini_options]</code> es la forma de configurar pytest en <code>pyproject.toml</code> con la sintaxis de los archivos INI, y existe desde pytest 6.0; desde pytest 9.0 también se puede usar <code>[tool.pytest]</code>, con los tipos de TOML <Cita k='pytest-doc-customize' loc='«pyproject.toml»' />. <code>testpaths</code> le dice dónde buscar las pruebas cuando se corre pytest desde la raíz del proyecto sin darle rutas <Cita k='pytest-doc-reference' loc='«testpaths»' />, y <code>pythonpath</code>, que <code>src/</code> entra a la ruta de importación <Cita k='pytest-doc-reference' loc='«pythonpath»' />: por eso las pruebas escriben <code>import app</code> y no <code>import src.app</code>.</p>

        <h3><code>strict</code>: que pytest no perdone</h3>
        <p><code>strict = true</code> llegó con pytest 9.0. Enciende de una vez cuatro opciones que vienen apagadas: <code>strict_config</code>, <code>strict_markers</code>, <code>strict_parametrization_ids</code> y <code>strict_xfail</code> <Cita k='pytest-doc-reference' loc='«strict»' />. La guía de buenas prácticas de pytest recomienda encenderlo, con una condición: como las opciones estrictas que se agreguen después también quedan encendidas, conviene usarlo solo con una versión de pytest fijada, o si se quieren adoptar las opciones nuevas apenas lleguen <Cita k='pytest-doc-goodpractices' loc='«Using pytest’s strict mode»' />. <code>trm-api</code> fija <code>pytest==9.2.0</code>. Lo que cambia, con dos archivos de prueba hechos para fallar:</p>
        <CodeBlock title="demo_strict.py" lang="python" code={CODIGO_STRICT} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_STRICT} />) }]} />
        <ul>
            <li><strong>Un marcador sin declarar es un error.</strong> Sin <code>strict</code>, pytest solo lo advierte <Cita k='pytest-doc-mark' loc='«Raising errors on unknown marks»' />, y una advertencia se pasa por alto fácil: la suite sigue en verde con un <code>@pytest.mark.lento</code> mal escrito. Con <code>strict</code>, también es un error un nombre mal escrito en <code>-m</code> <Cita k='pytest-doc-reference' loc='«strict_markers»' />.</li>
            <li><strong>Una <code>xfail</code> que pasa pone la suite en rojo.</strong> Sin <code>strict</code>, ni XFAIL ni XPASS hacen fallar la suite <Cita k='pytest-doc-skipping' loc='«strict parameter»' />. Con él, una prueba marcada «se espera que falle» que empieza a pasar avisa: o se arregló algo y hay que quitar la marca, o la prueba ya no prueba nada.</li>
            <li><strong>Los marcadores declarados sirven para elegir.</strong> <code>migraciones</code> marca las seis pruebas que crean una base con Alembic; <code>-m "not migraciones"</code> corre las demás. Un marcador registrado aparece en la ayuda de pytest y no produce advertencias <Cita k='pytest-doc-mark' loc='«Registering marks»' />.</li>
        </ul>
        <p><code>addopts = ["-ra"]</code> agrega a cada corrida el resumen corto del final. Por defecto, ese resumen solo lista fallos y errores; con <code>-ra</code> lista todo menos lo que pasó: también lo saltado y las <code>xfail</code> <Cita k='pytest-doc-output' loc='«Producing a detailed summary report»' />.</p>

        <h3>Un nombre para cada caso</h3>
        <p>Una prueba con <code>@pytest.mark.parametrize</code> corre una vez por cada caso, y cada caso lleva su nombre entre corchetes:</p>
        <CodeBlock title="demo_ids.py" lang="python" code={CODIGO_IDS} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_IDS} />) }]} />
        <p>En <code>test_var.py</code>, pytest arma los nombres con los valores: <code>[0.5]</code>, <code>[alto]</code>. En <code>test_entorno.py</code> (sección 9), cada caso es un par paquete y versión, y la prueba pasa <code>ids</code> con el nombre del paquete: cuando falla, el nombre dice cuál. <code>ids</code> recibe una lista que se empareja, en orden, con los casos <Cita k='pytest-doc-reference' loc='«Metafunc.parametrize»' />.</p>

        <h3>¿Qué tan aproximado es <code>approx</code>?</h3>
        <p>Los números de punto flotante se comparan con <code>pytest.approx</code>. El VaR de noviembre al 90 % es 1 386 704,03 pesos.</p>
        <Ejercicio tipo="E2"><MCQ
            pregunta={<>Antes de abrir la salida: con <code>approx</code> sin argumentos, ¿pasa <code>1386703 == pytest.approx(1386704.03)</code>, un VaR que se equivoca en un peso?</>}
            opciones={[
                { texto: 'No: approx solo perdona los errores de redondeo en el último decimal del número', correcta: false },
                { texto: 'Sí: por defecto tolera una parte en un millón, cerca de 1,39 pesos aquí', correcta: true, justificacion: 'La tolerancia relativa por defecto es 1e-6 del valor esperado: 1 386 704,03 × 0,000001 ≈ 1,39. Un peso de diferencia queda dentro, y también el VaR redondeado a pesos enteros.' },
                { texto: 'No: approx tolera 1e-12 en valor absoluto y nada más', correcta: false },
                { texto: 'Depende de la máquina: approx usa el épsilon del procesador', correcta: false },
            ]}
        /></Ejercicio>
        <CodeBlock title="demo_approx.py" lang="python" code={CODIGO_APPROX} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_APPROX} />) }]} />
        <p>Por defecto, <code>approx</code> da por iguales los números que difieren del esperado en menos de una parte en un millón, o en menos de 1e-12 en valor absoluto: basta con una de las dos <Cita k='pytest-doc-reference' loc='«pytest.approx»' />. Para un número cercano a 1 es muy poco; para 1,4 millones de pesos es más de un peso. Si se pasa solo <code>abs</code>, la tolerancia relativa deja de contar <Cita k='pytest-doc-reference' loc='«pytest.approx»' />. La ruta redondea el VaR al centavo, así que desde <code>cap-10</code> la prueba lo compara al centavo:</p>
        <CodeBlock title="tests/test_var.py (noviembre al 90 %)" lang="python" code={CODIGO_VAR_CENTAVO} />
        <p>En la sección 6 verás qué error dejaba pasar el <code>approx</code> de <code>cap-09</code>.</p>
    </div>
);

/* ------------------------------------------------------------ 4. Fixtures y dobles */

const FixturesSection = () => (
    <div className="prose-lp">
        <h3>Lo que ya hace <code>conftest.py</code></h3>
        <p>Una fixture es una función que prepara algo para una prueba; la prueba la pide nombrándola entre sus parámetros. Una fixture puede pedir otras <Cita k='pytest-doc-fixtures' loc='«Fixtures can request other fixtures»' />, y si dos la piden en la misma prueba, corre una sola vez y las dos reciben lo mismo <Cita k='pytest-doc-fixtures' loc='«Fixtures can be requested more than once per test (return values are cached)»' />. Las que están en <code>conftest.py</code> las pueden usar todos los archivos de prueba de la carpeta <Cita k='pytest-doc-fixtures' loc='«Scope: sharing fixtures across classes, modules, packages or session»' />. El de <code>trm-api</code> en <code>cap-10</code>, completo:</p>
        <Accordion items={[{ titulo: 'tests/conftest.py', contenido: (<CodeBlock title="tests/conftest.py" lang="python" code={CODIGO_CONFTEST} />) }]} />
        <p>Todas sus fixtures tienen el alcance por defecto, <code>function</code>: se crean cuando una prueba las pide y se destruyen cuando la prueba termina. Hay otros alcances, <code>class</code>, <code>module</code>, <code>package</code> y <code>session</code>, que reparten la misma instancia entre varias pruebas <Cita k='pytest-doc-fixtures' loc='«Fixture scopes»' />. Una base de alcance <code>session</code> ahorraría crear una base en memoria por prueba, pero lo que una prueba guardara lo vería la siguiente. Con la suite entera en menos de un segundo, no hay nada que ahorrar.</p>

        <h3>Una fuente que cuenta</h3>
        <p>En el capítulo 9, <code>FuenteContada</code> vivía dentro de <code>test_persistencia.py</code>. En <code>cap-10</code> pasa a <code>conftest.py</code>, con su fixture:</p>
        <CodeBlock title="tests/conftest.py (cliente y la fuente que cuenta)" lang="python" code={CODIGO_FUENTE_CONTADA} />
        <p><code>fuente_contada</code> pide <code>cliente</code> aunque no lo use. ¿Por qué? Las dos sustituyen <code>get_fuente</code>, y la que corra de última gana. Este guion define una fixture igual, pero sin pedir <code>cliente</code>, y la usa en dos pruebas que solo cambian el orden de los parámetros:</p>
        <CodeBlock title="demo_orden.py" lang="python" code={CODIGO_ORDEN} />
        <Ejercicio tipo="E2"><MCQ
            pregunta={<>Antes de abrir la salida: ¿qué imprime cada prueba en <code>fuente_suelta.pedidos</code>?</>}
            opciones={[
                { texto: 'El rango pedido en las dos, porque las dos piden la misma fuente', correcta: false },
                { texto: 'Una lista vacía en las dos: TestClient nunca usa una fuente sustituida', correcta: false },
                { texto: 'Vacía la primera, con el rango la segunda: cliente sustituyó la fuente después', correcta: true, justificacion: 'En test_primero_la_fuente, fuente_suelta se crea primero y cliente, al crearse después, vuelve a poner FuenteMuestra en get_fuente. La ruta usa esa, y la fuente que cuenta no recibe ningún pedido. En la segunda prueba el orden es el inverso.' },
                { texto: 'Un error de pytest: dos fixtures no pueden sustituir la misma dependencia en una prueba', correcta: false },
            ]}
        /></Ejercicio>
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_ORDEN} />) }]} />
        <p>Con el orden de los parámetros cambia el orden en que se crean las fixtures, y con él, cuál sustitución queda. Las dos pruebas pasan: ninguna mira lo que cuenta la fuente. Si una lo mirara, el resultado dependería de cómo alguien escribió los parámetros. Que <code>fuente_contada</code> pida <code>cliente</code> fija el orden por dependencia, que es lo que pytest siempre respeta: una fixture se crea después de las que pide.</p>

        <h3>Un archivo temporal para cada prueba</h3>
        <CodeBlock title="tests/conftest.py (la base migrada)" lang="python" code={CODIGO_BASE_MIGRADA} />
        <p><code>tmp_path</code> le da a cada prueba un directorio temporal propio, como un <code>pathlib.Path</code> <Cita k='pytest-doc-tmp-path' loc='«The tmp_path fixture»' />: la base migrada de una prueba nunca es la de otra, y no queda en el repositorio. <code>monkeypatch</code> cambia la variable de entorno y el directorio de trabajo solo durante la prueba; al terminar, los deja como estaban <Cita k='pytest-doc-monkeypatch' loc='«How to monkeypatch/mock modules and environments»' />.</p>

        <h3>Sin red, sin pedirlo</h3>
        <p>El README de <code>trm-api</code> promete desde el capítulo 1 que las pruebas no usan la red. Hasta <code>cap-09</code> era una promesa; en <code>cap-10</code> se comprueba sola:</p>
        <CodeBlock title="tests/conftest.py (sin red)" lang="python" code={CODIGO_SIN_RED} />
        <p><code>autouse=True</code> hace que todas las pruebas pidan la fixture sin nombrarla <Cita k='pytest-doc-fixtures' loc='«Autouse fixtures (fixtures you don’t have to request)»' />. La documentación de pytest muestra la misma idea con <code>requests</code>: una fixture <code>autouse</code> en <code>conftest.py</code> que le quita a <code>requests</code> el método que manda las peticiones, para que ninguna prueba pueda hacerlas <Cita k='pytest-doc-monkeypatch' loc='«Global patch example: preventing “requests” from remote operations»' />. <code>sin_red</code> va un piso más abajo, al módulo <code>socket</code>, así que atrapa a <code>requests</code>, a <code>httpx2</code> y a cualquier biblioteca que resuelva nombres con <code>socket.getaddrinfo</code> o se conecte con <code>socket.socket.connect</code>. Lo que no pase por esas dos funciones se le escapa: <code>connect_ex</code>, por ejemplo, o una biblioteca que abra la conexión desde C. La misma página advierte que cambiar funciones de la biblioteca estándar puede romper a pytest, y recomienda parchear la referencia que usa tu código o limitar el cambio con <code>monkeypatch.context()</code> <Cita k='pytest-doc-monkeypatch' loc='«Global patch example: preventing “requests” from remote operations»' />. <code>sin_red</code> se aparta de ese consejo a propósito, porque quiere atrapar cualquier conexión; para reducir el riesgo deja pasar las direcciones de la propia máquina, y toda la suite corre con ella.</p>
        <CodeBlock title="demo_sin_red.py" lang="python" code={CODIGO_DEMO_SIN_RED} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_SIN_RED} />) }]} />
        <p>La prueba falla con un mensaje que dice adónde quiso ir. Y una prueba comprueba que la guarda funciona con la fuente real:</p>
        <CodeBlock title="tests/test_sin_red.py" lang="python" code={CODIGO_TEST_SIN_RED} />

        <DoblesDeLaPrueba />

        <Emparejamiento
            titulo="¿Qué reemplaza cada doble?"
            enunciado="Relaciona cada cosa que pone conftest.py con lo que reemplaza en el servicio, según la figura 3."
            lang="python"
            etiquetaIzq="En la prueba"
            etiquetaDer="En el servicio"
            izquierda={[
                'FuenteMuestra(NOVIEMBRE)',
                'sustituir(hoy, date(2026, 11, 30))',
                'motor_de_prueba, con sqlite:// y StaticPool',
                'Settings(_env_file=None)',
                'TestClient(modulo.app)',
            ]}
            derecha={[
                'trm.db, migrada con Alembic',
                'uvicorn y un cliente que llega por la red',
                'Los pedidos a datos.gov.co',
                'El .env de quien corre el servicio',
                'date.today()',
            ]}
            solucion={[2, 4, 0, 3, 1]}
        />

        <Box type="tip" label="Para consultar: pruebas asíncronas">
            <p><code>TestClient</code> llama a la app asíncrona de FastAPI desde pruebas escritas con <code>def</code>. Dentro de una prueba <code>async def</code> eso ya no funciona <Cita k='fastapi-doc-async-tests' loc='«HTTPX»' />, y la guía de FastAPI usa un <code>AsyncClient</code> con <code>ASGITransport</code> <Cita k='fastapi-doc-async-tests' loc='«Example»' /> y el marcador <code>@pytest.mark.anyio</code>, que viene del plugin de AnyIO <Cita k='fastapi-doc-async-tests' loc='«pytest.mark.anyio»' />. La guía importa de <code>httpx</code>; el <code>TestClient</code> de Starlette está construido sobre <code>httpx2</code> <Cita k='starlette-doc-testclient' loc='«Test Client»' />, que es lo que instala <code>trm-api</code> con Starlette 1.10.0; <code>httpx</code> a secas todavía funciona, pero está en desuso <Cita k='starlette-doc-testclient' loc='«Test Client»' />. La prueba de <code>/health</code>, escrita así:</p>
            <CodeBlock title="tests/test_salud.py (la versión asíncrona)" lang="python" code={CODIGO_ASINCRONA} />
            <p className="mb-0">Hace falta solo cuando la prueba misma tiene que esperar algo. Una ruta <code>async def</code> se prueba igual con <code>TestClient</code>, como <code>test_health</code>, porque <code>TestClient</code> llama a la app asíncrona desde pruebas con <code>def</code> <Cita k='fastapi-doc-async-tests' loc='«HTTPX»' />. Y si la app tiene <code>lifespan</code>, las peticiones van dentro de <code>with TestClient(app) as client</code>: al entrar corre el arranque y al salir, el cierre <Cita k='fastapi-doc-testing-lifespan' loc='«Testing Lifespan Dependencies»' />. La fixture <code>cliente</code> no usa <code>with</code> a propósito, desde el capítulo 9: sin él, el arranque no corre <Cita k='starlette-doc-testclient' loc='«Test Client»' />, y el arranque exigiría una base migrada.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 5. Cada modo de fallo */

const ModosSection = () => (
    <div className="prose-lp">
        <h3>Lo que la API promete</h3>
        <p>La práctica de esta semana pide pruebas para las respuestas exitosas y para cada modo de fallo previsto. En <code>trm-api</code>, lo previsto está escrito: desde el capítulo 6, cada ruta declara en su firma lo que puede responder, con <code>status_code</code> y <code>responses=</code>, y eso llega a <code>/openapi.json</code>. <code>test_contrato.py</code> comprueba que el esquema lo publique. Pero ¿alguna prueba provoca cada una de esas respuestas?</p>
        <p>Este guion corre la suite con un plugin que anota, ruta por ruta, el código de cada respuesta que recibe <code>TestClient</code>, y lo cruza con lo que declara el esquema:</p>
        <Accordion items={[{ titulo: 'El plugin que anota (modos.py)', contenido: (<CodeBlock title="modos.py" lang="python" code={CODIGO_MODOS_PLUGIN} />) }]} />
        <CodeBlock title="demo_modos.py" lang="python" code={CODIGO_MODOS} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_MODOS} />) }]} />
        <p>Con las pruebas de <code>cap-09</code>, 10 de las 34 respuestas declaradas no las provoca ninguna prueba. Son de tres clases:</p>
        <ul>
            <li><strong>El 502 de cuatro rutas.</strong> Solo <code>GET /trm</code> probaba qué pasa si la fuente falla. Las otras tres rutas de la TRM y el VaR piden a la misma fuente, y nadie comprobaba que respondieran 502 y no 500.</li>
            <li><strong>El 422 de un id que no es un entero.</strong> <code>/exposiciones/uno</code> nunca se había pedido. FastAPI lo rechaza antes de llegar a la ruta, pero que lo haga es parte del contrato.</li>
            <li><strong>Dos fallos sueltos:</strong> el 422 de <code>/trm/revision</code> sin <code>hasta</code>, y el 404 de cambiar con PUT una exposición que no existe.</li>
        </ul>
        <p><code>cap-10</code> agrega una fuente que siempre falla, con su fixture, y un archivo con las pruebas que faltaban:</p>
        <CodeBlock title="tests/conftest.py (la fuente caída)" lang="python" code={CODIGO_FUENTE_CAIDA} />
        <CodeBlock title="tests/test_modos_de_fallo.py" lang="python" code={CODIGO_PRUEBAS_MODOS} />
        <p>Con ellas, las 34 respuestas declaradas salen al menos una vez en la suite. No es una regla de pytest ni de FastAPI: es una regla de <code>trm-api</code>, y el plugin la vuelve una cuenta que cualquiera puede repetir.</p>

        <Ejercicio tipo="E8"><MCQ
            pregunta={<>Tu proyecto declara un 502 para cuando su fuente externa no responde, pero la única manera que encuentras de provocarlo es desconectar el Wi-Fi antes de correr la prueba. ¿Qué haces?</>}
            opciones={[
                { texto: 'Quitar el 502 de responses=, porque una respuesta que no se puede probar no se declara', correcta: false },
                { texto: 'Marcar la prueba con xfail, porque depende de la red y a veces fallará', correcta: false },
                { texto: 'Sustituir la fuente, con dependency_overrides, por una que lance el error', correcta: true, justificacion: 'Es lo que hace fuente_caida: la ruta recibe una fuente que lanza el mismo error que lanzaría la real sin red, y la prueba comprueba el 502 sin tocar la red. Así la prueba corre igual en cualquier máquina y en la CI.' },
                { texto: 'Probarlo a mano una vez y dejar la prueba sin escribir', correcta: false },
            ]}
        /></Ejercicio>

        <Box type="warn" label="Si tu proyecto pide una clave: ¿401 o 422?">
            <p>Una ruta que exige una clave en una cabecera puede declararla obligatoria u opcional, y FastAPI responde distinto cuando falta. Este guion prueba las dos:</p>
            <CodeBlock title="demo_cabecera.py" lang="python" code={CODIGO_CABECERA} />
            <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_CABECERA} />) }]} />
            <p className="mb-0">Con la cabecera obligatoria, si falta, FastAPI responde 422 antes de llamar a la función: es un parámetro que no llegó. El 401 solo sale cuando llega una clave equivocada. Con la cabecera opcional, la función recibe <code>None</code> y responde 401 en los dos casos. Las dos son defendibles; lo que no se puede es declarar una y probar la otra. Y una prueba que solo manda la clave correcta no prueba ninguno de los dos fallos.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 6. ¿Detectan errores mis pruebas? */

const DetectanSection = () => (
    <div className="prose-lp">
        <h3>La cobertura</h3>
        <p>coverage.py observa el programa mientras corre, anota qué partes del código se ejecutaron y analiza el código para saber cuáles se podrían haber ejecutado y no se ejecutaron. Su documentación dice que se usa normalmente para medir la efectividad de las pruebas <Cita k='coverage-doc' loc='«Coverage.py»' />. Además de las líneas, mide las ramas: cuando una línea puede seguir hacia más de un lugar, anota a cuáles llegó, y señala las que no llegaron a todos <Cita k='coverage-doc-branch' loc='«Branch coverage measurement»' />. pytest-cov lo conecta con pytest: <code>--cov-branch</code> enciende las ramas <Cita k='pytest-cov-doc-config' loc='«Configuration»' />, y <code>--cov-report=term-missing</code> agrega al informe las líneas que faltan <Cita k='pytest-cov-doc-reporting' loc='«Reporting»' />. Este guion mide <code>cap-09</code> y <code>cap-10</code> y muestra solo los archivos que no están al 100 %:</p>
        <CodeBlock title="demo_cobertura.py" lang="python" code={CODIGO_COBERTURA} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_COBERTURA} />) }]} />
        <p>Las dos dan 99 %, con lo mismo sin cubrir: las líneas 30 a 35 de <code>precarga.py</code>, el cuerpo del bloque <code>if __name__ == "__main__"</code> que carga la historia desde la terminal; la línea 48 de <code>dependencias.py</code>, el cuerpo de la función <code>hoy()</code> de verdad, que las pruebas siempre sustituyen, y la rama <code>10-&gt;14</code> de <code>sesion.py</code>.</p>

        <Ejercicio tipo="E7"><MCQ
            pregunta={<>¿Qué quiere decir <code>10-&gt;14</code> en la columna <code>Missing</code> de <code>src/db/sesion.py</code>? La línea 10 es <code>if motor.dialect.name == "sqlite":</code> y la 14, <code>return motor</code>.</>}
            opciones={[
                { texto: 'Que las líneas 10 a 14 nunca se ejecutaron en ninguna prueba', correcta: false },
                { texto: 'Que ninguna prueba saltó de la 10 a la 14: el if siempre fue verdadero', correcta: true, justificacion: 'Con --cov-branch, coverage.py anota a qué líneas siguió cada línea con más de un destino. Desde la 10 se puede ir a la 11 (el motor es SQLite) o a la 14 (no lo es). Todas las pruebas usan SQLite, así que el salto a la 14 nunca ocurrió. Ocurrirá con PostgreSQL, en el capítulo 12.' },
                { texto: 'Que la línea 10 lanzó una excepción y la ejecución saltó directo a la línea 14', correcta: false },
                { texto: 'Que hay cuatro líneas sin pruebas, de la 11 a la 14', correcta: false },
            ]}
        /></Ejercicio>

        <p>Lo que falta no es grave, y ponerle una prueba a cada línea no es el punto. El punto es otro: entre <code>cap-09</code> y <code>cap-10</code> se agregaron 34 pruebas, y la cobertura no cambió. Si la cobertura mide la efectividad de las pruebas, ¿qué agregaron esas 34?</p>

        <h3>Mutaciones a mano</h3>
        <p>Un artículo sobre las pruebas de mutación en Google lo dice así: la cobertura es intuitiva y barata de calcular, pero por sí sola es insuficiente y puede dar una falsa sensación de eficacia, en particular cuando una sentencia se ejecuta y nadie comprueba su resultado <Cita k='petrovic2022practical' loc='«1 Introduction»' />. El análisis de mutaciones siembra fallas artificiales en el programa, los <em>mutantes</em>, y mide si las pruebas las detectan <Cita k='petrovic2022practical' loc='«1 Introduction»' />. Un mutante que hace fallar alguna prueba <em>muere</em>; uno con el que todo sigue en verde <em>vive</em>, y señala algo que ninguna prueba mira.</p>
        <p><code>trm-api</code> trae en <code>cap-10</code> un guion con 15 mutaciones escritas a mano. Cada una cambia una sola línea, como lo haría un error de verdad: el cuantil del otro lado, el signo del VaR, la desviación con <em>n</em>, un borde de un corte. Para cada una, cambia el archivo, corre la suite con <code>-x</code>, que se detiene en la primera prueba que falla, y devuelve el archivo a como estaba, aunque algo salga mal:</p>
        <Accordion items={[{ titulo: 'scripts/mutantes.py', contenido: (<CodeBlock title="scripts/mutantes.py" lang="python" code={CODIGO_MUTANTES} />) }]} />
        <p>El guion de <code>cap-10</code> se puede correr con las pruebas de <code>cap-09</code>: el código de <code>src/</code> es el mismo.</p>
        <CodeBlock title="demo_mutantes.py" lang="python" code={CODIGO_DEMO_MUTANTES} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_MUTANTES} />) }]} />

        <TablaTraza
            titulo="Traza: los cinco mutantes que vivían"
            enunciado={<>Con las pruebas de <code>cap-09</code>, estos cinco mutantes viven. Lee las pruebas de la caché de <code>cap-10</code> y las de la sección 3, y completa la última columna: qué prueba de <code>cap-10</code> mata a cada uno, si alguna.</>}
            codigo={CODIGO_PRUEBAS_CACHE}
            lang="python"
            columnas={[
                { clave: 'mutante', titulo: 'Mutante' },
                { clave: 'c09', titulo: 'cap-09' },
                { clave: 'c10', titulo: 'cap-10: quién lo mata' },
            ]}
            ocultas={['c10']}
            filas={[
                { mutante: 'el VaR redondeado a pesos', c09: 'vive', c10: 'test_noviembre_al_90' },
                { mutante: 'la desviación poblacional (n en vez de n − 1)', c09: 'vive', c10: 'test_la_volatilidad_es_la_desviacion_muestral' },
                { mutante: 'la caché guarda también lo que llega a hoy', c09: 'vive', c10: 'test_lo_que_llego_a_hoy_se_vuelve_a_pedir_al_dia_siguiente' },
                { mutante: 'un rango que solo se solapa cuenta como cubierto', c09: 'vive', c10: 'test_un_rango_que_solo_se_solapa_no_sale_de_la_cache' },
                { mutante: 'la caché sirve el día de hoy', c09: 'vive (equivalente)', c10: 'ninguna: es equivalente' },
            ]}
            pista="El approx de cap-09 dejaba pasar el VaR redondeado (sección 3). Las dos pruebas nuevas de la caché cambian hoy o piden rangos que se solapan."
        />

        <CoberturaFrenteAMutantes />

        <p>Cuatro pruebas matan a los cuatro mutantes que vivían, y solo tres son nuevas. Dos son las de la caché que acabas de leer, que usan <code>fuente_contada</code> para contar los pedidos. Otra, <code>test_noviembre_al_90</code>, ya estaba en <code>cap-09</code> y solo cambió su tolerancia: ahora compara al centavo (sección 3). La que falta es esta pareja:</p>
        <Comparador
            titulo="¿Cuál detecta la desviación poblacional?"
            enunciado={<>Las dos pruebas son de <code>tests/test_serie.py</code> en <code>cap-10</code>. La de la izquierda ya estaba en <code>cap-09</code>.</>}
            lang="python"
            a={{ etiqueta: 'test_volatilidad', codigo: CODIGO_VOL_VIEJA }}
            b={{ etiqueta: 'test_la_volatilidad_es_la_desviacion_muestral', codigo: CODIGO_VOL_NUEVA }}
            pregunta={<>Si alguien cambia <code>statistics.stdev</code> por <code>statistics.pstdev</code> en <code>SerieTRM.volatilidad</code>, ¿qué pasa con cada una?</>}
            opciones={[
                { texto: 'Las dos fallan, porque las dos llaman a volatilidad', correcta: false },
                { texto: 'La A sigue en verde y la B falla', correcta: true, justificacion: 'La A solo mira cuántos valores salen, que sean positivos y que una ventana de 1 dé ValueError: con n en vez de n − 1 todo eso sigue igual. La B calcula aparte la desviación muestral de dos rendimientos y además exige que no sea la poblacional.' },
                { texto: 'La A falla y la B sigue en verde, porque B usa approx', correcta: false },
                { texto: 'Ninguna falla: con ventanas tan cortas las dos desviaciones son casi iguales', correcta: false },
            ]}
        />
        <p>La A ejecuta todas las líneas de <code>volatilidad</code>, así que para la cobertura no hay diferencia. Es el caso que describe el artículo de Google: el código se ejecuta y nadie comprueba el resultado.</p>

        <h3>El mutante que no se puede matar</h3>
        <p>«La caché sirve el día de hoy» cambia <code>hasta &lt; self.hoy</code> por <code>hasta &lt;= self.hoy</code> en la condición que decide si un rango sale de la base. Vive en las dos versiones, y no por falta de una prueba. La caché solo guarda un rango que terminó antes del día en que se pidió. Mientras el día de hoy no retroceda, ningún rango guardado llega hasta hoy, así que un rango que termina hoy nunca está cubierto, con <code>&lt;</code> o con <code>&lt;=</code>. El cambio no altera nada que se pueda observar: es un mutante <em>equivalente</em>. Los mutantes equivalentes son un problema conocido de las pruebas de mutación, y en general no se pueden detectar de forma automática <Cita k='petrovic2022practical' loc='«3.2.2 Heuristics to Prevent Equivalent Mutants»' />. Por eso <code>mutantes.py</code> los anota a mano, con la razón en un comentario, y no cuenta como fallo que vivan.</p>
    </div>
);

/* ------------------------------------------------------------ 7. Tres defectos que pasan en verde */

const DefectosSection = () => (
    <div className="prose-lp">
        <p>La Parte D del Taller del Corte II te entrega una batería de pruebas escrita por una IA, toda en verde, con tres clases de defecto: pruebas que no pueden fallar, pruebas que no prueban lo que dicen y pruebas que unas veces pasan y otras no. Para cada defecto hay que demostrar el problema, no solo nombrarlo. Este guion trae un ejemplo de cada clase, sobre <code>trm-api</code>:</p>
        <CodeBlock title="demo_defectos.py" lang="python" code={CODIGO_DEFECTOS} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_DEFECTOS} />) }]} />
        <p>Sobre el código correcto, las cuatro pasan. Cada defecto aparece con una demostración distinta:</p>
        <ul>
            <li><strong>No puede fallar.</strong> <code>test_el_var_es_reproducible</code> compara dos cálculos del mismo código en el mismo proceso. Si el código tiene un error, los dos cálculos lo tienen. Con el cuantil del otro lado, el VaR sale negativo dos veces, igual, y la prueba sigue en verde. Lo que sí detecta un error es comparar contra un valor guardado, como <code>test_noviembre_al_90</code>.</li>
            <li><strong>No prueba lo que dice.</strong> <code>test_el_var_usa_la_trm_de_cierre</code> promete en su nombre la TRM de cierre y solo comprueba que el VaR sea positivo. Con la TRM de apertura, sigue en verde. Con el cuantil del otro lado sí falla, pero por el signo, que es lo único que mira.</li>
            <li><strong>Unas veces pasa y otras no.</strong> <code>test_hay_un_calculo</code> pasa solo si antes corrió <code>test_calcula_el_var</code> en el mismo proceso: depende de una lista del módulo que llena otra prueba. Sola, falla, y fallaría en cualquier orden que la ponga primero.</li>
        </ul>
        <p>La documentación de pytest dice que, en general, una prueba inestable depende de un estado del sistema que no se controla, por ejemplo de los datos que dejó otra prueba <Cita k='pytest-doc-flaky' loc='«System state»' />, y explica por qué son un problema: si una falla no quiere decir que algo se rompió, el equipo puede dejar de creerle a las pruebas y terminar pasando por alto los fallos de verdad <Cita k='pytest-doc-flaky' loc='«Why flaky tests are a problem»' />. Correrlas en orden aleatorio, con un plugin, ayuda a descubrir las que dependen del estado <Cita k='pytest-doc-flaky' loc='«Plugins»' />. Y marcarlas <code>xfail</code> sin <code>strict</code> para que no rompan la suite es una cuarentena manual que la misma página llama peligrosa como solución permanente <Cita k='pytest-doc-flaky' loc='«Xfail strict»' />. Con el <code>strict</code> de la sección 3, además, una <code>xfail</code> que no diga <code>strict=False</code> pone la suite en rojo cada vez que la prueba pasa.</p>

        <DetectaError
            titulo="Diagnostica la prueba inestable"
            enunciado={<>Este es el trozo de <code>demo_defectos.py</code> con la tercera clase de defecto. Con <code>python -m pytest</code> pasa; con <code>python -m pytest -k hay_un_calculo</code>, falla. <strong>¿Qué línea causa el problema?</strong></>}
            lang="python"
            lineas={CODIGO_ESTADO_COMPARTIDO}
            lineaCorrecta={1}
            tipos={[
                'Error de aserción: la longitud esperada debería ser 0 y no 1.',
                'Error de fixture: test_hay_un_calculo debería pedir cliente.',
                'Estado compartido: una lista del módulo que una prueba llena y otra lee.',
                'Error de orden: pytest corre las pruebas de un archivo en orden alfabético.',
            ]}
            tipoCorrecto={2}
            consecuencias={[
                'La prueba falla siempre, pero pytest lo oculta en el resumen.',
                'La lista crece en cada corrida, y la base de la aplicación se llena.',
                'Las dos pruebas corren dos veces cada una.',
                'El resultado depende de qué pruebas corrieron antes y en qué orden.',
            ]}
            consecuenciaCorrecta={3}
            explicacion={<>Cada prueba debería preparar todo lo que necesita. <code>CALCULADOS</code> vive en el módulo y sobrevive de una prueba a otra; <code>test_hay_un_calculo</code> no calcula nada y solo lee lo que dejó la otra. Corrida sola, la lista está vacía.</>}
            impacto={<>El arreglo es que la prueba prepare lo suyo: que calcule el VaR y compruebe el resultado, o que lea el historial de la exposición, que vive en la base de esa prueba y nace vacía.</>}
        />

        <h3>El reto</h3>
        <Ejercicio tipo="E8"><Reto
            titulo="La Parte D en miniatura"
            solucion={<Box type="tip" label="Cómo saber que está bien">
                <ol className="list-decimal ml-5 space-y-1 mb-0">
                    <li>Las tres pruebas con defecto pasan con <code>python -m pytest</code> sobre el código de <code>cap-10</code>.</li>
                    <li>Para la que no puede fallar, aplicas una mutación de <code>scripts/mutantes.py</code> (u otra tuya) y sigue en verde; para la que no prueba lo que dice, aplicas la mutación que corresponde a su nombre y sigue en verde. Las dos mutaciones las mata alguna prueba de la suite.</li>
                    <li>Para la inestable, el comando que la hace fallar: corrida sola con <code>-k</code>, o en otro orden.</li>
                    <li>Cada prueba corregida falla con su mutación (o con su comando) y pasa sin ella.</li>
                    <li>Ninguna prueba nueva sale a la red, y la suite pasa dos veces seguidas.</li>
                </ol>
            </Box>}>
            <ol className="list-decimal ml-5 space-y-2">
                <li>En una rama de tu copia de <code>trm-api</code> (<code>cap-10</code>), escribe tres pruebas que pasen, una de cada clase: una que no pueda fallar, una que no pruebe lo que dice su nombre y una que dependa del orden. Que no sean las de <code>demo_defectos.py</code>: usa otra ruta u otra función, por ejemplo la caché, el historial o <code>/trm/revision</code>.</li>
                <li>Para cada una, demuestra el defecto: la mutación de una línea con la que sigue en verde, o el comando con el que falla.</li>
                <li>Corrige cada prueba y muestra que ahora falla con esa misma mutación o ese mismo comando.</li>
                <li>Resume las tres en un archivo <code>DEFECTOS.md</code>: la prueba, la clase de defecto, la demostración y la corrección.</li>
            </ol>
            <p className="mb-0"><strong>Entregas:</strong> el enlace a la rama, con un commit por prueba defectuosa y otro por su corrección.</p>
        </Reto></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 8. Propiedades con Hypothesis */

const PropiedadesSection = () => (
    <div className="prose-lp">
        <h3>De ejemplos a propiedades</h3>
        <p>Casi todas las pruebas de <code>trm-api</code> dicen «con estos datos sale esto». Una prueba de propiedad dice otra cosa: «con una amplia gama de datos de esta forma, esto se cumple». La biblioteca intenta generar los casos que la contradigan. Así presentan el enfoque los autores de Hypothesis, que en 2019 la describían como una biblioteca de pruebas de propiedad para Python madura y muy usada <Cita k='maciver2019hypothesis' loc='«Summary»' />. <code>@given</code> es la entrada: recibe una <em>estrategia</em>, que describe qué datos generar, y por defecto prueba la función con 100 entradas aleatorias, número que cambia el ajuste <code>max_examples</code> <Cita k='hypothesis-doc-quickstart' loc='«Write your first test»' />.</p>
        <p><code>SerieTRM</code> es un buen lugar para empezar: son funciones puras, que no piden base, ni fuente, ni fixtures. Las tres propiedades de <code>cap-10</code>:</p>
        <CodeBlock title="tests/test_propiedades.py" lang="python" code={CODIGO_PROPIEDADES} />
        <p>La estrategia genera listas de 2 a 60 valores entre 1000 y 9999,99, con dos decimales, como los valores de la TRM. Las tres propiedades son cosas que tienen que ser ciertas con cualquier serie: hay un rendimiento menos que observaciones; los rendimientos encadenados, <span className="font-mono">(1 + r₁)(1 + r₂)…</span>, dan el cambio entre el primer valor y el último, y un corte no inventa fechas. Ninguna dice cuánto vale un rendimiento en particular: eso lo dicen las pruebas con ejemplos.</p>

        <h3>Una propiedad que no se cumple</h3>
        <p>¿Qué pasa cuando una propiedad es falsa? Este guion prueba que la volatilidad de cualquier serie de tres valores o más es positiva:</p>
        <CodeBlock title="demo_hypothesis.py" lang="python" code={CODIGO_HYPOTHESIS} />
        <Ejercicio tipo="E2"><MCQ
            pregunta={<>Antes de abrir la salida: la propiedad es falsa. ¿Qué serie reporta Hypothesis como el caso que falla?</>}
            opciones={[
                { texto: 'Una serie con un salto enorme, de 1000 a 9999,99, que desborda el cálculo', correcta: false },
                { texto: 'La primera serie aleatoria que encontró, con decenas de valores distintos', correcta: false },
                { texto: 'Tres valores iguales, el mínimo permitido: una serie sin cambios', correcta: true, justificacion: 'Una serie constante tiene todos sus rendimientos en cero, y su volatilidad es 0, que no es mayor que 0. Hypothesis encuentra un caso que falla y lo reduce al más simple que sigue fallando: la lista más corta que permite la estrategia, con el valor más pequeño.' },
                { texto: 'Ninguna: con 100 ejemplos aleatorios es muy improbable dar con el caso', correcta: false },
            ]}
        /></Ejercicio>
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_HYPOTHESIS} />) }]} />
        <p>Hypothesis no reporta el primer caso que falló, sino uno reducido: tres veces 1000,00. Generar al azar y después reducir el caso que falla a uno legible es, según sus autores, lo que hacen tradicionalmente las bibliotecas de pruebas de propiedad <Cita k='maciver2019hypothesis' loc='«Hypothesis for Software Testing Research»' />; en Hypothesis, la reducción es una de las fases en que divide cada prueba <Cita k='hypothesis-doc-api' loc='«phases»' />. Aquí lo que estaba mal era la propiedad, no el código: la volatilidad de una serie constante es 0, y la propiedad correcta es «mayor o igual que 0». Una propiedad que falla también puede corregir lo que creías del código.</p>
        <p>La segunda parte de la salida es la de <code>--hypothesis-show-statistics</code>, que imprime al final cómo le fue a cada prueba de propiedad <Cita k='hypothesis-doc-api' loc='«event»' />: las tres de <code>trm-api</code> se detuvieron en los 100 ejemplos.</p>

        <h3>¿Es reproducible una prueba aleatoria?</h3>
        <p>Por defecto, Hypothesis genera casos distintos en cada corrida. Tres cosas la vuelven repetible:</p>
        <ul>
            <li><strong>La base de ejemplos.</strong> Los casos que fallaron se guardan en <code>.hypothesis/examples</code>, en la carpeta desde donde se corre <Cita k='hypothesis-doc-api' loc='«database»' />, y en la corrida siguiente se vuelven a probar <Cita k='hypothesis-doc-api' loc='«phases»' />. Es estado de tu máquina: <code>cap-10</code> pone <code>.hypothesis/</code> en <code>.gitignore</code>.</li>
            <li><strong><code>derandomize</code>.</strong> Siembra el generador con un hash de la función de prueba, y cada corrida prueba los mismos casos hasta que cambien Hypothesis, Python o la prueba. Por defecto está apagado, salvo en la CI, donde está encendido <Cita k='hypothesis-doc-api' loc='«derandomize»' />.</li>
            <li><strong>Una semilla.</strong> <code>@seed</code> o, con pytest, <code>--hypothesis-seed</code>, que tiene prioridad sobre <code>derandomize</code> <Cita k='hypothesis-doc-api' loc='«seed»' />. <code>demo_hypothesis.py</code> la usa para que la salida de arriba sea la misma cada vez que se corre.</li>
        </ul>
    </div>
);

/* ------------------------------------------------------------ 9. Un resultado reproducible */

const ReproducibleSection = () => (
    <div className="prose-lp">
        <h3>Qué quiere decir en <code>trm-api</code></h3>
        <p>Un resultado de <code>trm-api</code> es reproducible si otra persona, en otra máquina y meses después, con las mismas entradas, obtiene el mismo VaR al centavo. Para eso tienen que coincidir cuatro cosas, y cada una tiene su prueba:</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Capa</th><th>Qué se fija</th><th>Qué lo comprueba</th></tr></thead>
                <tbody>
                    <tr><td>El entorno</td><td>Python 3.14 y cada paquete de <code>requirements.txt</code> con <code>==</code></td><td><code>tests/test_entorno.py</code></td></tr>
                    <tr><td>Los datos</td><td>Las muestras congeladas de <code>tests/datos/</code></td><td>Toda la suite: ninguna prueba sale a la red (<code>sin_red</code>)</td></tr>
                    <tr><td>El cálculo</td><td>El VaR de noviembre al 90 %: 1 386 704,03 pesos</td><td><code>test_noviembre_al_90</code>, contra el valor guardado y al centavo</td></tr>
                    <tr><td>El orden y el estado</td><td>Cada prueba prepara lo suyo y no toca la base de la aplicación</td><td>Dos corridas seguidas, un archivo solo y la huella de <code>trm.db</code></td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>a partir de <code>trm-api</code> (<code>cap-10</code>)</Fuente>
        <p>La tercera capa es la lección de la sección 7: dos corridas del mismo código siempre coinciden entre sí, así que compararlas no prueba nada. Lo que se compara es el resultado contra un valor guardado, calculado y revisado una vez.</p>

        <h3>El entorno, comprobado</h3>
        <CodeBlock title="tests/test_entorno.py" lang="python" code={CODIGO_ENTORNO} />
        <p>Si alguien actualiza un paquete en su entorno, la suite lo dice antes de que aparezca una diferencia rara en un VaR. El guion siguiente comprueba la cuarta capa y, al final, la primera, con un <code>requirements.txt</code> que pide una versión de NumPy distinta de la instalada:</p>
        <CodeBlock title="demo_reproducible.py" lang="python" code={CODIGO_REPRODUCIBLE} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_REPRODUCIBLE} />) }]} />
        <p>Las dos corridas seguidas pasan, el archivo de persistencia pasa solo, y la huella de <code>trm.db</code> es la misma antes y después: las pruebas usan su propia base, nunca la del servicio. Son dos de las condiciones del criterio B8 del Taller del Corte II: que pytest pase dos veces seguidas y que la base de la aplicación no cambie. Y con el <code>requirements.txt</code> cambiado, <code>test_entorno.py</code> falla en el paquete que no coincide, y el nombre del caso dice cuál.</p>

        <h3>Si tu proyecto usa números aleatorios</h3>
        <p>El VaR histórico de <code>trm-api</code> no usa números aleatorios. Tu proyecto puede usarlos: para partir los datos, para entrenar un modelo en el capítulo 13 o para simular. Una semilla ayuda, pero no promete lo que suele creerse:</p>
        <ul>
            <li>Con el módulo <code>random</code> de Python, la misma semilla repite la secuencia de una corrida a otra mientras no corran varios hilos. La mayoría de sus algoritmos y de sus maneras de sembrar pueden cambiar entre versiones de Python; lo que se garantiza es que, con una manera de sembrar compatible, <code>random()</code> siga dando la misma secuencia con la misma semilla <Cita k='python-doc-random' loc='«Notes on Reproducibility»' />.</li>
            <li>En NumPy, el constructor recomendado es <code>default_rng</code> <Cita k='numpy-doc-generator' loc='«Random Generator»' />. Su política promete la misma secuencia de números solo con el mismo <code>BitGenerator</code>, la misma semilla, las mismas llamadas con los mismos argumentos, la misma compilación de NumPy, el mismo entorno y la misma máquina. Esas condiciones, dice la página, son muy estrictas: procesadores distintos implementan el punto flotante de manera distinta, y eso puede producir diferencias en ciertos casos límite que se propagan al resto de la secuencia <Cita k='numpy-doc-random-compat' loc='«Compatibility policy»' />. Y la secuencia puede cambiar entre versiones: para mejorar un algoritmo, en una versión X.Y; para corregir un error, incluso en una X.Y.Z <Cita k='numpy-doc-random-compat' loc='«Compatibility policy»' />.</li>
        </ul>
        <p>Por eso las cuatro capas van juntas: la semilla sirve si la versión está fijada (primera capa), y la comparación contra un valor guardado lleva una tolerancia que absorba las diferencias de los últimos decimales entre máquinas, no una que esconda un error.</p>

        <Ejercicio tipo="E8"><MCQ
            pregunta={<>En tu proyecto, una simulación usa <code>np.random.default_rng(2026)</code>. Un compañero propone esta prueba: correr la simulación dos veces con esa semilla y comprobar que los dos resultados son idénticos. ¿Qué le dices?</>}
            opciones={[
                { texto: 'Que está bien: con la semilla fija, el resultado es el mismo en cualquier máquina', correcta: false },
                { texto: 'Que no prueba nada: hay que comparar contra un valor guardado, con NumPy fijado', correcta: true, justificacion: 'Las dos corridas comparten código y semilla, así que coinciden aunque la simulación esté mal: es una prueba que no puede fallar. La reproducibilidad se prueba contra un resultado guardado, con la versión de NumPy fijada y una tolerancia pequeña, porque NumPy no promete la misma secuencia en otra máquina.' },
                { texto: 'Que sobra la semilla: con default_rng NumPy ya da siempre la misma secuencia', correcta: false },
                { texto: 'Que cambie default_rng por random.seed, que sí garantiza lo mismo entre versiones', correcta: false },
            ]}
        /></Ejercicio>

        <Box type="tip" label="Para consultar: fijar también lo que nadie nombró">
            <p><code>requirements.txt</code> de <code>trm-api</code> fija con <code>==</code> los 15 paquetes que nombra. Pero al instalarlos llegan otros 28, como <code>starlette</code>, <code>anyio</code> o <code>certifi</code>, cuya versión no fija ningún archivo del proyecto: la salida de abajo los lista. Una herramienta como <code>pip-compile</code>, de pip-tools, resuelve todo el árbol y lo escribe fijado, con los hashes de cada archivo. Con pip-tools 7.7.0, sobre el <code>requirements.txt</code> de <code>cap-10</code>:</p>
            <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_PIP_COMPILE} />) }]} />
            <Fuente propia>ejecución del docente el 2026-12-14, con pip-tools 7.7.0 y Python 3.14.4</Fuente>
            <p>Con hashes, pip entra en su modo de verificación: compara cada archivo descargado con el hash local, lo que protege de una manipulación remota y de problemas de la red <Cita k='pip-doc-secure-installs' loc='«Hash-checking Mode»' />. Por defecto, el modo es todo o nada: exige hash para todas las dependencias, y que cada una esté fijada <Cita k='pip-doc-secure-installs' loc='«Additional restrictions»' />; desde pip 26.2, <code>--no-require-hashes</code> quita esa exigencia: los hashes se verifican solo en los requisitos que los traen <Cita k='pip-doc-secure-installs' loc='«Disabling automatic enforcement of hash checking mode»' />. Lo que no hace falta temer es que alguien suba otra vez el mismo archivo con otro contenido: PyPI no deja reusar un nombre de archivo, así que cada archivo de una versión publicada (el código fuente o una rueda) siempre tiene el mismo contenido, que se puede borrar pero no cambiar <Cita k='pypi-doc-troubleshooting' loc='«Why am I getting a "Filename or contents already exists" or "Filename has been previously used" error?»' />.</p>
            <p className="mb-0">En <code>cap-10</code>, <code>trm-api</code> se queda con su <code>requirements.txt</code>. El capítulo 11 agrega el <code>requirements.lock</code>, porque una imagen que se reconstruye meses después necesita los mismos paquetes.</p>
        </Box>

        <h3>Desde cero</h3>
        <p>La última prueba de reproducibilidad no la corre pytest: es que alguien que nunca vio el proyecto lo pueda clonar y ejecutar. El README de <code>trm-api</code> tiene desde <code>cap-10</code> una sección para eso:</p>
        <CodeBlock title="README.md (Desde cero)" lang="text" code={CODIGO_README_DESDE_CERO} />
        <p>Una sección así se comprueba haciendo exactamente lo que dice, en una carpeta nueva. Este guion lo hace, con la dirección del repositorio como argumento:</p>
        <CodeBlock title="desde_cero.py" lang="python" code={CODIGO_DESDE_CERO} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_DESDE_CERO} />) }]} />
        <Fuente propia>ejecución del docente el 2026-12-14, en macOS con Python 3.14.4; los paquetes salieron de la caché de pip, así que una primera instalación tarda más</Fuente>

        <OrdenaPasos
            titulo="Desde cero, en orden"
            enunciado={<>Un compañero va a revisar tu proyecto en su computador, que tiene Python 3.14 y git y nada más. Ordena lo que hace, según la sección «Desde cero» del README.</>}
            lang="text"
            pasos={[
                'git clone <dirección del repositorio> trm-api',
                'git checkout cap-10',
                'python3.14 -m venv .venv',
                'source .venv/bin/activate',
                'pip install -r requirements.txt',
                'python -m pytest',
                'alembic upgrade head',
                'uvicorn app:app --app-dir src',
            ]}
            pista="Las pruebas no necesitan la base migrada: crean la suya. El servicio sí la necesita, y no arranca sin ella (capítulo 9)."
        />
    </div>
);

/* ------------------------------------------------------------ 10. El trabajo autónomo */

const AutonomoSection = () => (
    <div className="prose-lp">
        <p>El syllabus pide para esta semana cubrir al menos tres endpoints de tu proyecto y documentar cómo clonarlo y ejecutarlo desde cero. Es lo que <code>trm-api</code> hizo en <code>cap-10</code>, ahora con tu dominio.</p>
        <h3>Qué haces</h3>
        <ol className="list-decimal ml-5 space-y-2">
            <li>Pruebas para tres endpoints o más: el camino feliz y cada respuesta que declaran, provocada al menos una vez. Comprueba que no falte ninguna, con <code>modos.py</code> o a mano.</li>
            <li>Las fixtures en <code>conftest.py</code>: una base en memoria que sustituye <code>get_db</code>, los servicios externos sustituidos por dobles y una guarda <code>autouse</code> que impida salir a la red.</li>
            <li>pytest configurado en <code>pyproject.toml</code>, con <code>strict = true</code> y cada marcador declarado.</li>
            <li>Al menos tres mutaciones a mano sobre la lógica de tu proyecto, con la prueba que mata a cada una. Si alguna vive, agrega la prueba que falta o explica por qué es equivalente.</li>
            <li>Una sección «Desde cero» en el README, comprobada en una carpeta nueva.</li>
            <li>La suite pasa dos veces seguidas, pasa archivo por archivo y no cambia la base de la aplicación.</li>
        </ol>
        <p>Este trabajo es insumo del criterio B8 y del C6 del Taller del Corte II, y del criterio 12 del proyecto integrador: pruebas unitarias y de integración con <code>TestClient</code>, la base en memoria sustituyendo <code>get_db</code>, y que pasen en tu máquina y en la CI, que llega en el capítulo 12. Aquí no tiene puntaje propio.</p>
        <Box type="warn" label="Condición de entrada: trabajo propio">
            <p className="mb-0">Un trabajo cuyo dominio o cuyo código coincida con <code>trm-api</code> o con el de otro estudiante no se califica y se remite al procedimiento de integridad académica. No es un criterio con puntaje: es el umbral para que el trabajo entre a calificación. Lo mismo vale para el código generado con IA sin declarar, según la política de uso del curso.</p>
        </Box>
        <p><strong>Entregas:</strong> el enlace al repositorio de tu proyecto. La fecha de la entrega la fija el docente en la plataforma del curso.</p>
        <p>En la sustentación, el docente puede pedirte que expliques cualquiera de tus decisiones: qué mutación hiciste y qué prueba la mató, por qué una fixture tiene el alcance que tiene y qué haría falta para que tu suite pasara en otra máquina.</p>
    </div>
);

/* ------------------------------------------------------------ 11. Síntesis */

const SintesisSection = () => (
    <div className="prose-lp">
        <h3>Lo que aprendieron a hacer tus pruebas</h3>
        <Pipeline steps={[
            { num: 1, title: 'Medir', desc: 'La suite por nivel y por tiempo: la forma importa menos que el costo' },
            { num: 2, title: 'Ordenar', desc: 'strict, marcadores declarados y las fixtures en conftest.py' },
            { num: 3, title: 'Aislar', desc: 'Dobles para lo que viene de afuera, y ninguna prueba sale a la red' },
            { num: 4, title: 'Provocar', desc: 'Cada respuesta que la API declara sale en alguna prueba' },
            { num: 5, title: 'Mutar', desc: 'Un error sembrado a propósito tiene que poner la suite en rojo' },
            { num: 6, title: 'Generalizar', desc: 'Propiedades que valen para cualquier serie, con Hypothesis' },
            { num: 7, title: 'Reproducir', desc: 'Entorno, datos, cálculo y estado, y el proyecto desde cero' },
        ]} />

        <h3>Puente al capítulo 11</h3>
        <p>«Desde cero» todavía supone dos cosas: que la máquina tiene Python 3.14, y que los paquetes que <code>requirements.txt</code> no nombra se resuelven igual. En el capítulo 11, <code>trm-api</code> entra en un contenedor de Docker, que fija el sistema, Python y cada paquete instalado, también los que nadie nombró. La suite de este capítulo corre adentro, y el capítulo comprueba qué queda igual y qué no.</p>

        <Quiz titulo="Comprueba lo que entendiste" preguntas={[
            {
                pregunta: 'Una prueba compara un VaR de 1 386 704,03 pesos con pytest.approx sin argumentos. ¿Qué error deja pasar?',
                opciones: [
                    { texto: 'Ninguno: approx solo absorbe el error de redondeo del punto flotante', correcta: false },
                    { texto: 'Uno de hasta 1,39 pesos, como el VaR redondeado a pesos enteros', correcta: true },
                    { texto: 'Uno de hasta 1e-12 pesos, la tolerancia absoluta por defecto', correcta: false },
                    { texto: 'Uno de hasta el 1 %, que es la tolerancia relativa de pytest', correcta: false },
                ],
                justificacion: 'La tolerancia relativa por defecto es una parte en un millón del valor esperado: unos 1,39 pesos aquí. Por eso test_noviembre_al_90 pasa a abs=0.005, al centavo.',
            },
            {
                pregunta: 'La suite cubre el 99 % de las líneas y las ramas, y 4 de 15 mutantes viven, sin contar uno equivalente. ¿Qué indica?',
                opciones: [
                    { texto: 'Que la cobertura está mal medida y hay que activar --cov-branch', correcta: false },
                    { texto: 'Que el 1 % sin cubrir es donde están los cuatro errores sembrados', correcta: false },
                    { texto: 'Que hay líneas que se ejecutan sin que ninguna prueba mire su resultado', correcta: true },
                    { texto: 'Que mutantes.py está mal escrito, porque con el 99 % todos los mutantes deberían morir', correcta: false },
                ],
                justificacion: 'Las cuatro mutaciones caen en líneas cubiertas: se ejecutan, pero ninguna prueba comprueba lo que producen. La cobertura dice qué se ejecutó, no qué se comprobó.',
            },
            {
                pregunta: 'Un mutante vive, y al analizarlo ves que no cambia nada que se pueda observar. ¿Qué haces?',
                opciones: [
                    { texto: 'Escribir una prueba que lea la línea mutada directamente', correcta: false },
                    { texto: 'Anotarlo como equivalente, con la razón, y no buscarle prueba', correcta: true },
                    { texto: 'Quitar la línea del código, porque si no cambia nada sobra', correcta: false },
                    { texto: 'Subir la cobertura hasta el 100 %, para que el mutante muera solo', correcta: false },
                ],
                justificacion: 'Un mutante equivalente no cambia el comportamiento, así que ninguna prueba sobre el comportamiento puede matarlo. mutantes.py los anota en EQUIVALENTES, con un comentario que explica por qué.',
            },
            {
                pregunta: 'Hypothesis reporta que una propiedad falla con vals=[1000.00, 1000.00, 1000.00]. ¿De dónde sale ese caso?',
                opciones: [
                    { texto: 'Es el primer caso aleatorio que generó, tal cual', correcta: false },
                    { texto: 'Es el caso que falló, reducido al más simple', correcta: true },
                    { texto: 'Es un ejemplo fijo que Hypothesis prueba siempre', correcta: false },
                    { texto: 'Es el caso que guardó la CI en .hypothesis/', correcta: false },
                ],
                justificacion: 'Hypothesis genera casos al azar y, cuando uno falla, lo reduce: busca uno más simple que siga fallando. El resultado es la lista más corta que permite la estrategia, con el valor más pequeño.',
            },
            {
                pregunta: 'El criterio B8 pide que las pruebas no cambien la base de la aplicación. ¿Cómo lo demuestras?',
                opciones: [
                    { texto: 'Con la huella de trm.db antes y después de correr la suite', correcta: true },
                    { texto: 'Borrando trm.db antes de correr la suite, para que no exista', correcta: false },
                    { texto: 'Revisando que conftest.py no importe la configuración', correcta: false },
                    { texto: 'Corriendo la suite con -x, que se detiene si algo escribe', correcta: false },
                ],
                justificacion: 'Si la huella (el hash) del archivo es la misma antes y después, nada lo cambió. Borrar la base esconde el problema en vez de mostrar que no existe.',
            },
        ]} />

        <h3>Para practicar</h3>
        <p>Lugares para practicar; las fuentes del capítulo están en la lista de referencias:</p>
        <ul>
            <li><a href="https://docs.pytest.org/en/stable/how-to/fixtures.html" target="_blank" rel="noopener">«How to use fixtures»</a>, de la documentación de pytest: alcances, finalizadores y fixtures que reciben parámetros, con ejemplos que se pueden correr.</li>
            <li><a href="https://hypothesis.readthedocs.io/en/latest/quickstart.html" target="_blank" rel="noopener">«Quickstart»</a>, de la documentación de Hypothesis: el primer <code>@given</code> y cómo se combina con pytest.</li>
        </ul>

        <Referencias />
    </div>
);
