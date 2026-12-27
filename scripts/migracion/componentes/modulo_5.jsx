/* ============================================================
   CAPÍTULO 5 — secciones propias, reescritas a mano (2026-12-08)

   Salen del plan PLAN_TAREA_CAPITULO_05_CONTENIDO.md (C5-A a C5-I, aprobado
   por el docente el 2026-12-08) y de la línea base del vault. Reglas:
    · Toda salida que se muestra salió de ejecutar el bloque con Python 3.14.4
      (fastapi 0.165.2, starlette 1.10.0, uvicorn 0.56.0, Flask 3.1.3,
      gunicorn 27.0.1) el 2026-12-08, sobre trm-api (etiqueta cap-05) y la
      muestra congelada de noviembre de 2026, sin red. Las mediciones de
      tiempo son de una sola corrida en un Apple M4 Pro, y se dicen así.
    · Toda afirmación sobre el mundo lleva <Cita> con su pasaje en
      Vault/Afirmaciones y su fila en _fuentes/afirmaciones/05.yaml.
    · Tuteo (C1-H). Una sola numeración: la de la barra lateral.
    · Las preguntas de sustentación salieron del material publicado (C5-H):
      están en el vault.
   ============================================================ */

const CODIGO_WSGI = `# La aplicación WSGI más simple: una función que recibe la petición y devuelve bytes (PEP 3333)
def app(environ, start_response):
    start_response("200 OK", [("Content-Type", "text/plain; charset=utf-8")])
    return [b"TRM: 3498.46"]


# Un servidor de pruebas que la llama como lo haría gunicorn (wsgiref viene con Python)
from wsgiref.util import setup_testing_defaults

environ = {}
setup_testing_defaults(environ)          # una petición GET / de mentira
estado = {}
def start_response(status, headers):
    estado["status"], estado["headers"] = status, headers

cuerpo = app(environ, start_response)
print(environ["REQUEST_METHOD"], environ["PATH_INFO"], "→", estado["status"], estado["headers"], b"".join(cuerpo))`;

const SALIDA_WSGI = `GET / → 200 OK [('Content-Type', 'text/plain; charset=utf-8')] b'TRM: 3498.46'`;

const CODIGO_MAIN = `from fastapi import FastAPI

app = FastAPI()


@app.get("/")
async def raiz():
    return {"servicio": "trm-api", "estado": "vivo"}


@app.get("/health")
async def health():
    return {"status": "ok"}`;

const SALIDA_UVICORN = `INFO:     Will watch for changes in these directories: ['/Users/tu/primer-servicio']
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Started reloader process [34766] using StatReload
INFO:     Started server process [34768]
INFO:     Waiting for application startup.
INFO:     Application startup complete.`;

const CODIGO_APP = `"""El primer servicio de trm-api (capítulo 5).

Se levanta desde la raíz del repositorio con:
    uvicorn app:app --app-dir src --reload

Las rutas que consultan la fuente son \`def\`: la fuente usa requests (o lee un archivo), que bloquea,
y FastAPI corre cada \`def\` en un hilo aparte para no detener a las demás peticiones. /health no espera
nada, así que va con \`async def\`, como recomienda la documentación de FastAPI para el cómputo trivial.
"""
from datetime import date, timedelta
from typing import Annotated

import pydantic
import requests
from fastapi import FastAPI, HTTPException, Query

from fuentes import FuenteDatosGov, FuenteTRM, construir_serie
from modelos import ObservacionTRM, RangoFechas
from serie import SerieTRM

app = FastAPI(title="trm-api", version="0.5.0",
              description="La TRM peso-dólar de datos.gov.co (conjunto 32sa-8pi3, CC BY-SA 4.0).")

# La fuente es una variable del módulo: las pruebas la cambian por la muestra.
# En el capítulo 8 pasa a inyectarse con Depends.
fuente: FuenteTRM = FuenteDatosGov()
DIAS_ATRAS = 15  # la TRM no se publica en fines de semana ni festivos: basta una ventana corta


def hoy() -> date:
    return date.today()


def serie_o_502(desde: date, hasta: date) -> SerieTRM:
    """Si falla la fuente, la culpa no es del cliente: 502, no 422 ni 500."""
    try:
        return construir_serie(fuente, desde, hasta)
    except requests.RequestException as e:
        raise HTTPException(status_code=502, detail=f"la fuente de la TRM no respondió: {type(e).__name__}")
    except pydantic.ValidationError as e:
        raise HTTPException(status_code=502, detail=f"la fuente de la TRM mandó {e.error_count()} dato(s) inválido(s)")


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/trm")
def trm(rango: Annotated[RangoFechas, Query()]) -> list[ObservacionTRM]:
    """Las observaciones vigentes algún día entre desde y hasta."""
    return list(serie_o_502(rango.desde, rango.hasta))


@app.get("/trm/ultima")
def trm_ultima() -> ObservacionTRM:
    """La observación más reciente de los últimos días."""
    serie = serie_o_502(hoy() - timedelta(days=DIAS_ATRAS), hoy())
    if len(serie) == 0:
        raise HTTPException(status_code=404, detail=f"sin observaciones en los {DIAS_ATRAS} días anteriores a {hoy()}")
    return list(serie)[-1]  # serie[-1] también sirve, pero el revisor de tipos no sabe que es una observación


@app.get("/trm/rendimientos")
def trm_rendimientos(rango: Annotated[RangoFechas, Query()], log: bool = False) -> list[float]:
    """Rendimientos entre observaciones consecutivas del rango (la serie del capítulo 3)."""
    serie = serie_o_502(rango.desde, rango.hasta)
    if len(serie) < 2:
        raise HTTPException(status_code=422, detail=f"se necesitan al menos 2 observaciones; el rango tiene {len(serie)}")
    return serie.rendimientos(logaritmicos=log)`;

const CODIGO_RANGO = `class RangoFechas(BaseModel):
    """Los parámetros desde y hasta de una consulta (capítulo 5), con la misma regla que la vigencia."""

    desde: date
    hasta: date

    @model_validator(mode="after")
    def en_orden(self) -> "RangoFechas":
        if self.desde > self.hasta:
            raise ValueError(f"rango invertido: {self.desde} > {self.hasta}")
        return self`;

const CODIGO_DEMO = `# El servicio, con la muestra de noviembre en lugar de la API (como en las pruebas)
import sys, pathlib; sys.path.insert(0, "src")
from datetime import date
from fastapi.testclient import TestClient
import app as modulo
from fuentes import FuenteMuestra

modulo.fuente = FuenteMuestra(pathlib.Path("trm_2026_11.json"))
modulo.hoy = lambda: date(2026, 11, 30)
cliente = TestClient(modulo.app)

for url in ["/health",
            "/trm?desde=2026-11-10&hasta=2026-11-14",
            "/trm/ultima",
            "/trm/rendimientos?desde=2026-11-03&hasta=2026-11-07&log=true"]:
    r = cliente.get(url)
    print(r.status_code, url)
    print("   ", r.json())`;

const SALIDA_DEMO = `200 /health
    {'status': 'ok'}
200 /trm?desde=2026-11-10&hasta=2026-11-14
    [{'valor': 3269.88, 'desde': '2026-11-10', 'hasta': '2026-11-10'}, {'valor': 3297.07, 'desde': '2026-11-11', 'hasta': '2026-11-12'}, {'valor': 3301.91, 'desde': '2026-11-13', 'hasta': '2026-11-13'}, {'valor': 3316.7, 'desde': '2026-11-14', 'hasta': '2026-11-17'}]
200 /trm/ultima
    {'valor': 3498.46, 'desde': '2026-11-28', 'hasta': '2026-11-30'}
200 /trm/rendimientos?desde=2026-11-03&hasta=2026-11-07&log=true
    [0.01639028493520613, -0.004460435038693912, 0.0021924358920501663, 0.0029600599396721627]`;

const CODIGO_422 = `# Lo que responde el servicio cuando el cliente se equivoca
import sys, pathlib; sys.path.insert(0, "src")
from datetime import date
from fastapi.testclient import TestClient
import app as modulo
from fuentes import FuenteMuestra

modulo.fuente = FuenteMuestra(pathlib.Path("trm_2026_11.json"))
cliente = TestClient(modulo.app)

for url in ["/trm?desde=14/11/2026&hasta=2026-11-20",   # fecha en otro formato
            "/trm?desde=2026-11-14",                     # falta hasta
            "/trm?desde=2026-11-14&hasta=2026-11-10",    # rango invertido
            "/trm/rendimientos?desde=2026-11-12&hasta=2026-11-12"]:  # una sola observación
    r = cliente.get(url)
    print(r.status_code, url)
    detalle = r.json()["detail"]
    if isinstance(detalle, list):
        for e in detalle:
            print("    type:", e["type"], "| loc:", e["loc"], "| msg:", e["msg"])
    else:
        print("    detail:", detalle)`;

const SALIDA_422 = `422 /trm?desde=14/11/2026&hasta=2026-11-20
    type: date_from_datetime_parsing | loc: ['query', 'desde'] | msg: Input should be a valid date or datetime, invalid character in year
422 /trm?desde=2026-11-14
    type: missing | loc: ['query', 'hasta'] | msg: Field required
422 /trm?desde=2026-11-14&hasta=2026-11-10
    type: value_error | loc: ['query'] | msg: Value error, rango invertido: 2026-11-14 > 2026-11-10
422 /trm/rendimientos?desde=2026-11-12&hasta=2026-11-12
    detail: se necesitan al menos 2 observaciones; el rango tiene 1`;

const CODIGO_502 = `# Cuando la que falla es la fuente, no el cliente
import sys; sys.path.insert(0, "src")
import requests
from fastapi.testclient import TestClient
import app as modulo
from fuentes import FuenteTRM

class FuenteCaida(FuenteTRM):
    def pedir(self, desde, hasta):
        raise requests.ConnectionError("sin red")

class FuenteRota(FuenteTRM):
    def pedir(self, desde, hasta):
        return [{"valor": "tres mil", "vigenciadesde": "2026-11-03", "vigenciahasta": "2026-11-03"}]

for origen in [FuenteCaida(), FuenteRota()]:
    modulo.fuente = origen
    r = TestClient(modulo.app).get("/trm?desde=2026-11-03&hasta=2026-11-03")
    print(type(origen).__name__, "→", r.status_code, r.json())`;

const SALIDA_502 = `FuenteCaida → 502 {'detail': 'la fuente de la TRM no respondió: ConnectionError'}
FuenteRota → 502 {'detail': 'la fuente de la TRM mandó 1 dato(s) inválido(s)'}`;

const CODIGO_ESQUEMA = `# Lo que FastAPI publica en /openapi.json sobre la ruta /trm
import sys; sys.path.insert(0, "src")
from fastapi.testclient import TestClient
import app as modulo

esquema = TestClient(modulo.app).get("/openapi.json").json()
ruta = esquema["paths"]["/trm"]["get"]
print("parámetros:", [(p["name"], p["in"], p["required"], p["schema"].get("format")) for p in ruta["parameters"]])
print("respuestas:", list(ruta["responses"]))
print("modelos:   ", list(esquema["components"]["schemas"]))`;

const SALIDA_ESQUEMA = `parámetros: [('desde', 'query', True, 'date'), ('hasta', 'query', True, 'date')]
respuestas: ['200', '422']
modelos:    ['HTTPValidationError', 'ObservacionTRM', 'ValidationError']`;

const CODIGO_FLASK = `# La misma ruta /trm, escrita en Flask (para comparar; no es parte de trm-api)
from datetime import date
from flask import Flask, jsonify, request

app = Flask(__name__)


@app.route("/trm")
def trm():
    desde = request.args.get("desde", type=date.fromisoformat)
    hasta = request.args.get("hasta", type=date.fromisoformat)
    if desde is None or hasta is None:
        return jsonify({"error": "faltan desde o hasta"}), 400
    return jsonify({"desde": desde.isoformat(), "hasta": hasta.isoformat()})


cliente = app.test_client()
for url in ["/trm?desde=2026-11-10&hasta=2026-11-14",
            "/trm?desde=14/11/2026&hasta=2026-11-20",
            "/trm?desde=2026-11-14&hasta=2026-11-10"]:
    r = cliente.get(url)
    print(r.status_code, url, "→", r.get_json())`;

const SALIDA_FLASK = `200 /trm?desde=2026-11-10&hasta=2026-11-14 → {'desde': '2026-11-10', 'hasta': '2026-11-14'}
400 /trm?desde=14/11/2026&hasta=2026-11-20 → {'error': 'faltan desde o hasta'}
200 /trm?desde=2026-11-14&hasta=2026-11-10 → {'desde': '2026-11-14', 'hasta': '2026-11-10'}`;

const CODIGO_EVAL_FLASK = `import time
from flask import Flask, jsonify

app = Flask(__name__)


def pedir_trm():                 # simula una consulta que tarda 0,3 s
    time.sleep(0.3)
    return 3498.46


def pedir_tasa_interes():        # simula otra consulta que tarda 0,2 s
    time.sleep(0.2)
    return 0.0925


@app.route("/health")
def health():
    return jsonify({"status": "ok"})


@app.route("/resumen")
def resumen():
    trm = pedir_trm()            # 0,3 s ...
    tasa = pedir_tasa_interes()  # ... y después 0,2 s: 0,5 s en total
    return jsonify({"trm": trm, "tasa": tasa})`;

const CODIGO_EVAL_FASTAPI = `import asyncio
from fastapi import FastAPI

app = FastAPI()


async def pedir_trm():           # la misma espera, pero cediendo el turno
    await asyncio.sleep(0.3)
    return 3498.46


async def pedir_tasa_interes():
    await asyncio.sleep(0.2)
    return 0.0925


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/resumen")
async def resumen():
    trm, tasa = await asyncio.gather(pedir_trm(), pedir_tasa_interes())  # las dos esperas a la vez: 0,3 s
    return {"trm": trm, "tasa": tasa}`;

const CODIGO_MEDIR = `"""Ayuda para medir: levanta un servidor, le lanza n peticiones a la vez y anota cuándo empieza y termina cada una."""
import asyncio, contextlib, subprocess, sys, time
import httpx

BIN = sys.executable.rsplit("/", 1)[0]


@contextlib.contextmanager
def servidor(comando: list[str], puerto: int):
    p = subprocess.Popen([f"{BIN}/{comando[0]}", *comando[1:]], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(100):
            try:
                httpx.get(f"http://127.0.0.1:{puerto}/health", timeout=0.5); break
            except httpx.HTTPError:
                time.sleep(0.1)
        yield f"http://127.0.0.1:{puerto}"
    finally:
        p.terminate(); p.wait()


async def _rafaga(url: str, n: int) -> list[tuple[float, float]]:
    async with httpx.AsyncClient(timeout=120, limits=httpx.Limits(max_connections=n)) as c:
        t0 = time.perf_counter()
        async def una():
            a = time.perf_counter() - t0
            r = await c.get(url); r.raise_for_status()
            return a, time.perf_counter() - t0
        return await asyncio.gather(*[una() for _ in range(n)])


def rafaga(url: str, n: int) -> list[tuple[float, float]]:
    return asyncio.run(_rafaga(url, n))`;

const CODIGO_CRONOGRAMA = `# Diez peticiones a /resumen a la vez, con cuatro formas de servir la misma ruta
import json, platform
from _medir import rafaga, servidor

CONFIGURACIONES = [
    ("gunicorn, 1 worker (Flask)", ["gunicorn", "-w", "1", "-b", "127.0.0.1:8801", "evaluar_flask:app"], 8801),
    ("gunicorn, 4 workers (Flask)", ["gunicorn", "-w", "4", "-b", "127.0.0.1:8802", "evaluar_flask:app"], 8802),
    ("flask run, con hilos (Flask)", ["flask", "--app", "evaluar_flask", "run", "--port", "8803"], 8803),
    ("uvicorn, 1 proceso (FastAPI)", ["uvicorn", "evaluar_fastapi:app", "--port", "8804"], 8804),
]
resultado = {}
for nombre, comando, puerto in CONFIGURACIONES:
    with servidor(comando, puerto) as base:
        rafaga(base + "/resumen", 2)                       # calentar
        tiempos = sorted(rafaga(base + "/resumen", 10), key=lambda t: t[1])
    resultado[nombre] = [[round(a, 3), round(b, 3)] for a, b in tiempos]
    fin = [b for _, b in tiempos]
    print(f"{nombre:<30} la primera termina en {fin[0]:.2f} s, la última en {fin[-1]:.2f} s")
json.dump(resultado, open("cronograma.json", "w"), indent=1)
print(f"\\n{platform.python_version()} · {platform.system()} {platform.machine()}")`;

const SALIDA_CRONOGRAMA = `gunicorn, 1 worker (Flask)     la primera termina en 0.51 s, la última en 5.03 s
gunicorn, 4 workers (Flask)    la primera termina en 0.51 s, la última en 1.51 s
flask run, con hilos (Flask)   la primera termina en 0.51 s, la última en 0.51 s
uvicorn, 1 proceso (FastAPI)   la primera termina en 0.31 s, la última en 0.31 s

3.14.4 · Darwin arm64`;

const CRONOGRAMA = {
 "gunicorn, 1 worker (Flask)": [
  [
   0.0,
   0.506
  ],
  [
   0.0,
   1.009
  ],
  [
   0.0,
   1.512
  ],
  [
   0.001,
   2.015
  ],
  [
   0.001,
   2.518
  ],
  [
   0.001,
   3.021
  ],
  [
   0.001,
   3.524
  ],
  [
   0.001,
   4.028
  ],
  [
   0.001,
   4.531
  ],
  [
   0.001,
   5.033
  ]
 ],
 "gunicorn, 4 workers (Flask)": [
  [
   0.0,
   0.508
  ],
  [
   0.0,
   0.508
  ],
  [
   0.0,
   0.512
  ],
  [
   0.001,
   0.512
  ],
  [
   0.001,
   1.012
  ],
  [
   0.001,
   1.012
  ],
  [
   0.001,
   1.016
  ],
  [
   0.001,
   1.016
  ],
  [
   0.001,
   1.514
  ],
  [
   0.002,
   1.515
  ]
 ],
 "flask run, con hilos (Flask)": [
  [
   0.001,
   0.51
  ],
  [
   0.001,
   0.51
  ],
  [
   0.0,
   0.511
  ],
  [
   0.001,
   0.511
  ],
  [
   0.001,
   0.511
  ],
  [
   0.001,
   0.511
  ],
  [
   0.001,
   0.511
  ],
  [
   0.001,
   0.511
  ],
  [
   0.0,
   0.512
  ],
  [
   0.0,
   0.512
  ]
 ],
 "uvicorn, 1 proceso (FastAPI)": [
  [
   0.0,
   0.305
  ],
  [
   0.0,
   0.306
  ],
  [
   0.0,
   0.306
  ],
  [
   0.001,
   0.307
  ],
  [
   0.001,
   0.307
  ],
  [
   0.001,
   0.307
  ],
  [
   0.001,
   0.307
  ],
  [
   0.001,
   0.307
  ],
  [
   0.001,
   0.308
  ],
  [
   0.001,
   0.308
  ]
 ]
};

const CODIGO_BLOQUEO = `import json, math, time
from fastapi import FastAPI

app = FastAPI()
VALORES = [f["valor"] for f in json.load(open("trm_2026_11.json"))]   # la muestra, ya en memoria
VALORES = [float(v) for v in VALORES]


def rendimientos_log():          # cómputo trivial: unos microsegundos
    return [math.log(b / a) for a, b in zip(VALORES, VALORES[1:])]


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/espera/async")        # MAL: una espera que bloquea dentro de async def
async def espera_async():
    time.sleep(0.3)              # como requests.get(...) o open(...).read()
    return {"ok": True}


@app.get("/espera/def")          # BIEN: la misma espera en def; FastAPI la corre en un hilo
def espera_def():
    time.sleep(0.3)
    return {"ok": True}


@app.get("/calculo/async")       # BIEN: cómputo trivial, nada que esperar
async def calculo_async():
    return {"n": len(rendimientos_log())}


@app.get("/calculo/def")
def calculo_def():
    return {"n": len(rendimientos_log())}`;

const CODIGO_MEDIR_BLOQUEO = `# ¿def o async def? La misma ruta, servida por un proceso de uvicorn, bajo carga
from _medir import rafaga, servidor

with servidor(["uvicorn", "rutas_bloqueo:app", "--port", "8805"], 8805) as base:
    for ruta, n in [("/espera/async", 10), ("/espera/def", 10), ("/calculo/async", 200), ("/calculo/def", 200)]:
        rafaga(base + ruta, 5)                               # calentar
        mejores = min(max(b for _, b in rafaga(base + ruta, n)) for _ in range(3))
        print(f"{ruta:<15} {n:>3} peticiones a la vez: la última termina en {mejores:.2f} s")`;

const SALIDA_BLOQUEO = `/espera/async    10 peticiones a la vez: la última termina en 3.04 s
/espera/def      10 peticiones a la vez: la última termina en 0.31 s
/calculo/async  200 peticiones a la vez: la última termina en 0.57 s
/calculo/def    200 peticiones a la vez: la última termina en 0.58 s`;

const CODIGO_POOL = `import asyncio, json, math, random
from concurrent.futures import ProcessPoolExecutor
from contextlib import asynccontextmanager
from fastapi import FastAPI

VALORES = [float(f["valor"]) for f in json.load(open("trm_2026_11.json"))]
REND = [math.log(b / a) for a, b in zip(VALORES, VALORES[1:])]


def bootstrap_media(n: int, semilla: int) -> float:
    """Desviación estándar bootstrap de la media de los rendimientos: cómputo pesado y sin esperas."""
    rng = random.Random(semilla)
    medias = [sum(rng.choices(REND, k=len(REND))) / len(REND) for _ in range(n)]
    m = sum(medias) / n
    return math.sqrt(sum((x - m) ** 2 for x in medias) / (n - 1))


pool: ProcessPoolExecutor | None = None


@asynccontextmanager
async def ciclo(app):
    global pool
    pool = ProcessPoolExecutor(max_workers=2)
    yield
    pool.shutdown()

app = FastAPI(lifespan=ciclo)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/bootstrap/bloquea")          # MAL: el cómputo corre en el bucle y lo detiene
async def bootstrap_bloquea():
    return {"de": bootstrap_media(2_000_000, 1)}


@app.get("/bootstrap/pool")             # BIEN: el cómputo va a otro proceso; el bucle sigue libre
async def bootstrap_pool():
    bucle = asyncio.get_running_loop()
    return {"de": await bucle.run_in_executor(pool, bootstrap_media, 2_000_000, 1)}


@app.get("/bootstrap/def")              # el cómputo va a un hilo; el GIL lo reparte con /health
def bootstrap_def():
    return {"de": bootstrap_media(2_000_000, 1)}`;

const CODIGO_MEDIR_POOL = `# Mientras corre un bootstrap pesado, ¿cuánto tarda /health en responder?
import threading, time, httpx
from _medir import servidor

with servidor(["uvicorn", "rutas_pool:app", "--port", "8806"], 8806) as base:
    t0 = time.perf_counter(); httpx.get(base + "/bootstrap/pool", timeout=60)   # arranca el pool
    for ruta in ["/bootstrap/bloquea", "/bootstrap/def", "/bootstrap/pool"]:
        fin = {}
        def pesado():
            t = time.perf_counter(); httpx.get(base + ruta, timeout=60); fin["b"] = time.perf_counter() - t
        h = threading.Thread(target=pesado); h.start(); time.sleep(0.1)
        t = time.perf_counter(); httpx.get(base + "/health", timeout=60); salud = time.perf_counter() - t
        h.join()
        print(f"{ruta:<20} el bootstrap tarda {fin['b']:.2f} s; /health, pedida 0,1 s después, tarda {salud:.2f} s")`;

const SALIDA_POOL = `/bootstrap/bloquea   el bootstrap tarda 1.49 s; /health, pedida 0,1 s después, tarda 1.39 s
/bootstrap/def       el bootstrap tarda 1.49 s; /health, pedida 0,1 s después, tarda 0.11 s
/bootstrap/pool      el bootstrap tarda 1.47 s; /health, pedida 0,1 s después, tarda 0.00 s`;

/* ------------------------------------------------------------ Figuras */

/* El camino de GET /trm?desde=2026-11-10&hasta=2026-11-14 por el código de
   cap-05. Cada paso es una línea de src/app.py o una pieza de los capítulos
   2 a 4; la salida de la sección 4 es la del último paso. */
const CaminoPeticion = () => (
    <figure className="my-8">
        <Pipeline steps={[
            { num: 1, title: 'uvicorn', desc: 'Escucha en el puerto, lee la petición HTTP y llama a app' },
            { num: 2, title: 'app', desc: 'Busca la ruta /trm entre las que registraron los decoradores' },
            { num: 3, title: 'RangoFechas', desc: 'Convierte desde y hasta en date y revisa el orden; si algo falla, 422' },
            { num: 4, title: 'fuente.pedir', desc: 'La muestra o datos.gov.co; si no responde, 502' },
            { num: 5, title: 'SerieTRM', desc: 'construir_serie: cada fila validada como ObservacionTRM' },
            { num: 6, title: 'JSON', desc: 'La lista de observaciones, con las fechas como texto' },
        ]} />
        <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 1. Lo que recorre una petición a <code>/trm</code> en <code>trm-api</code> (etiqueta <code>cap-05</code>).</figcaption>
        <Fuente propia>a partir de <code>src/app.py</code> y de la ejecución de la sección 4</Fuente>
    </figure>
);

/* Diez peticiones a /resumen lanzadas a la vez contra cuatro formas de
   servir la misma ruta (cronograma.py, una corrida, 2026-12-08). Cada barra
   va de cuando sale la petición a cuando llega su respuesta. */
const CronogramaPeticiones = () => {
    const nombres = Object.keys(CRONOGRAMA);
    const colores = ["#3D008D", "#ED1E79", "#B45309", "#0E7490"];

    usePlotly('chart-m5-cronograma',
        () => nombres.map((nombre, k) => {
            const centro = nombres.length - 1 - k;
            const x = [], y = [], texto = [];
            CRONOGRAMA[nombre].forEach(([a, b], i) => {
                const fila = centro + 0.3 - i * 0.066;
                x.push(a, b, null); y.push(fila, fila, null);
                const t = `petición ${i + 1}: sale en ${a.toFixed(2)} s, responde en ${b.toFixed(2)} s`;
                texto.push(t, t, null);
            });
            return {
                type: "scatter", mode: "lines", name: nombre, x, y, text: texto,
                line: { color: colores[k], width: 5 },
                hovertemplate: "%{text}<extra>" + nombre + "</extra>",
            };
        }),
        () => ({
            xaxis: { title: { text: "Segundos desde que salen las 10 peticiones" }, rangemode: "tozero", zeroline: true, automargin: true },
            yaxis: { tickvals: nombres.map((_, k) => nombres.length - 1 - k), ticktext: nombres, automargin: true, range: [-0.6, nombres.length - 0.4] },
            showlegend: false,
            font: { family: "Montserrat, Helvetica Neue, Arial, sans-serif", size: 12, color: "#1E293B" },
            margin: { l: 70, r: 30, t: 20, b: 50 },
            paper_bgcolor: "rgba(0,0,0,0)",
            plot_bgcolor: "rgba(0,0,0,0)"
        }), []);

    return (
        <ChartFrame
                id="chart-m5-cronograma"
                height="chart-h-320"
                fuente={<Fuente propia>a partir de la ejecución de <code>cronograma.py</code> el 2026-12-08: una corrida, Python 3.14.4, Apple M4 Pro</Fuente>}
                caption="Figura 2. Diez peticiones a /resumen lanzadas a la vez. Cada barra va de cuando sale una petición a cuando llega su respuesta. En Flask, cada petición tarda 0,5 s (dos esperas, una tras otra); en FastAPI, 0,3 s (las dos esperas a la vez)." />
    );
};

/* Del portátil a la nube: la misma app y el mismo comando, sin --reload.
   Las semanas 11 y 12 construyen las dos cajas de la derecha. */
const DePortatilAProduccion = () => (
    <figure className="my-8">
        <div className="overflow-x-auto"><svg viewBox="0 0 660 200" className="w-full h-auto" style={{ minWidth: 560 }} role="img"
            aria-label="Dos filas. Arriba, en tu portátil: la terminal corre uvicorn app:app con --app-dir src y --reload, que escucha en 127.0.0.1:8000, y solo tu navegador llega. Abajo, en producción: un contenedor de Docker de la semana 11 corre uvicorn app:app con --app-dir src, --host 0.0.0.0 y --port 8000, sin --reload, y Render, en la semana 12, le pasa las peticiones de cualquier cliente.">
            <defs>
                <marker id="flecha-m5" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
                    <path d="M0,0 L10,5 L0,10 z" fill="#3D008D" />
                </marker>
            </defs>
            <text x="10" y="22" fontSize="12" fontWeight="700" fill="#3D008D">En tu portátil (semanas 5 a 10)</text>
            <rect x="10" y="32" width="130" height="50" rx="8" fill="#F3F4F6" stroke="#6b7280" />
            <text x="75" y="62" fontSize="11" textAnchor="middle">tu navegador</text>
            <line x1="142" y1="57" x2="196" y2="57" stroke="#3D008D" strokeWidth="1.5" markerEnd="url(#flecha-m5)" />
            <rect x="200" y="32" width="450" height="50" rx="8" fill="#EDE9FE" stroke="#3D008D" />
            <text x="425" y="53" fontSize="11" textAnchor="middle" fontFamily="monospace">uvicorn app:app --app-dir src --reload</text>
            <text x="425" y="71" fontSize="10.5" textAnchor="middle" fill="#4b5563">escucha en 127.0.0.1:8000 · reinicia al guardar</text>

            <text x="10" y="122" fontSize="12" fontWeight="700" fill="#B45309">En producción (semanas 11 y 12)</text>
            <rect x="10" y="132" width="130" height="50" rx="8" fill="#F3F4F6" stroke="#6b7280" />
            <text x="75" y="162" fontSize="11" textAnchor="middle">cualquier cliente</text>
            <line x1="142" y1="157" x2="166" y2="157" stroke="#B45309" strokeWidth="1.5" markerEnd="url(#flecha-m5)" />
            <rect x="170" y="132" width="110" height="50" rx="8" fill="#FEF3C7" stroke="#B45309" />
            <text x="225" y="154" fontSize="11" textAnchor="middle">Render</text>
            <text x="225" y="171" fontSize="10" textAnchor="middle" fill="#4b5563">semana 12</text>
            <line x1="282" y1="157" x2="296" y2="157" stroke="#B45309" strokeWidth="1.5" markerEnd="url(#flecha-m5)" />
            <rect x="300" y="132" width="350" height="50" rx="8" fill="#FEF3C7" stroke="#B45309" />
            <text x="475" y="153" fontSize="9.5" textAnchor="middle" fontFamily="monospace">uvicorn app:app --app-dir src --host 0.0.0.0 --port 8000</text>
            <text x="475" y="171" fontSize="10" textAnchor="middle" fill="#4b5563">dentro de un contenedor de Docker (semana 11) · sin --reload</text>
        </svg></div>
        <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 3. El mismo servidor y la misma aplicación; cambian el comando y quién llega.</figcaption>
        <Fuente propia>según el plan del curso; el comando de abajo sale del <code>CMD</code> del <code>Dockerfile</code> de <code>trm-api</code> (capítulo 11)</Fuente>
    </figure>
);

/* ------------------------------------------------------------ 1. Antes de empezar */

const AperturaSection = () => (
    <div className="prose-lp">
        <Motivacion gancho="Tu modelo valida, pero nadie le manda datos">
            <p>La semana pasada, <code>ObservacionTRM</code> aprendió a recibir una fila, revisarla y explicar con un 422 qué estaba mal. Todo eso pasa dentro de tu programa: para usarlo, alguien tiene que abrir Python e importar tu módulo.</p>
            <p>Esta semana <code>trm-api</code> se vuelve un <strong>servicio</strong>: un programa que se queda escuchando en un puerto y responde a quien le pregunte, desde un navegador, desde <code>curl</code> o desde el programa de otra persona. Al terminar, <code>GET /trm/ultima</code> devuelve la TRM vigente, y <code>GET /trm/rendimientos</code> expone la serie que limpiaste en las semanas 1 a 3.</p>
        </Motivacion>

        <h3>Cómo se usa este material</h3>
        <p>Semana 5 · sesión de 4 horas. Lleva el repositorio de tu proyecto y el de <code>trm-api</code> en la etiqueta <code>cap-05</code>.</p>
        <table>
            <thead><tr><th>Momento</th><th>Qué se hace</th></tr></thead>
            <tbody>
                <tr><td>Teoría</td><td><ul>
                    <li>El servidor web, WSGI y ASGI (sección 2)</li>
                    <li>Flask frente a FastAPI, con la misma ruta (sección 5)</li>
                    <li>Síncrono y asíncrono: <code>def</code> o <code>async def</code> (sección 6)</li>
                </ul></td></tr>
                <tr><td>Práctica</td><td><ul>
                    <li>Levantar un servidor mínimo (sección 3)</li>
                    <li>Exponer la serie limpia de <code>trm-api</code> como endpoints (sección 4)</li>
                </ul></td></tr>
                <tr><td>Trabajo autónomo</td><td><ul>
                    <li>El reto y el contrato de la API de tu proyecto (sección 8)</li>
                </ul></td></tr>
                <tr><td>Material de consulta</td><td><ul>
                    <li>Del portátil a producción (sección 7), que se retoma en las semanas 11 y 12</li>
                </ul></td></tr>
            </tbody>
        </table>
        <Fuente propia>según el syllabus del curso (semana 5)</Fuente>

        <Box type="info" label="Lo que entregas esta semana">
            <p className="mb-0">El enlace al repositorio de tu proyecto con lo que pide el reto de la sección 8: el primer servicio, sus pruebas y el contrato de la API. El ejemplo trabajado es la etiqueta <code>cap-05</code> de <code>trm-api</code>; su <code>requirements.txt</code> ya fija <code>fastapi==0.165.2</code> y <code>uvicorn==0.56.0</code>.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 2. El servidor web, WSGI y ASGI */

const ServidorSection = () => (
    <div className="prose-lp">
        <h3>Tres piezas: el servidor, la aplicación y el marco</h3>
        <p>Cuando abres <code>http://127.0.0.1:8000/health</code>, del otro lado hay un programa que escucha en un puerto, lee la petición HTTP que viste en la semana 2 y se la entrega a tu código. Ese programa es el <strong>servidor</strong>. Tu código, la <strong>aplicación</strong>, decide qué responder, y el servidor convierte esa respuesta en HTTP y la devuelve. Para que cualquier servidor pueda hablar con cualquier aplicación, Python tiene una interfaz estándar entre los dos.</p>

        <h3>WSGI: la interfaz de 2003</h3>
        <p>WSGI se propuso en la PEP 333, de 2003, como una interfaz estándar entre los servidores web y las aplicaciones o marcos de Python, para que una misma aplicación pudiera correr en servidores distintos <Cita k='pep333' loc='Abstract' />. La PEP 3333, de 2010, es una versión actualizada para Python 3 <Cita k='pep3333' loc='Preface for Readers of PEP 333' />.</p>
        <p>Del lado de la aplicación, WSGI pide poco: un objeto que se pueda llamar con dos argumentos <Cita k='pep3333' loc='The Application/Framework Side' />. Esta es una aplicación completa, y debajo, un servidor de mentira que la llama una vez:</p>
        <CodeBlock title="wsgi_minima.py" lang="python" code={CODIGO_WSGI} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_WSGI} />) }]} />
        <ul>
            <li><strong><code>environ</code></strong> es un diccionario con la petición: el método, la ruta, los encabezados.</li>
            <li><strong><code>start_response</code></strong> es la función que el servidor le presta a la aplicación para anunciar el estado y los encabezados.</li>
            <li><strong>Lo que devuelve</strong> es el cuerpo, en bytes.</li>
        </ul>
        <p>Nadie escribe así un servicio: de eso se encarga un marco como Flask. Pero no lo olvides, porque la variable <code>app</code> que en la sección 3 le vas a pasar a uvicorn cumple este mismo papel.</p>

        <h3>ASGI: la misma idea, asíncrona</h3>
        <p>Una aplicación WSGI es un solo objeto llamable y síncrono que recibe una petición y devuelve una respuesta, y así no caben las conexiones largas, como las de WebSocket <Cita k='asgi-doc-intro' loc='«What’s wrong with WSGI?»' />. ASGI se presenta como la sucesora espiritual de WSGI <Cita k='asgi-doc-intro' loc='introducción' />: la aplicación es un solo objeto llamable <strong>asíncrono</strong> (en su forma más simple, una función con <code>async def</code>) que recibe tres cosas, <code>scope</code> (los datos de la conexión), <code>receive</code> y <code>send</code> <Cita k='asgi-doc-intro' loc='«How does ASGI work?»' />. Qué significa «asíncrona» y por qué importa es el tema de la sección 6.</p>

        <h3>Quién es quién en este curso</h3>
        <table>
            <thead><tr><th>Pieza</th><th>Con WSGI</th><th>Con ASGI</th></tr></thead>
            <tbody>
                <tr><td>Servidor</td><td>gunicorn; <code>flask run</code>, solo para desarrollo</td><td>uvicorn</td></tr>
                <tr><td>Marco</td><td>Flask, que se apoya en Werkzeug (la parte WSGI), Jinja y Click <Cita k='flask-doc-index' loc='introducción' /></td><td>FastAPI, que se apoya en Starlette para la parte web y en Pydantic para la de datos <Cita k='fastapi-doc' loc='«Requirements»' /></td></tr>
                <tr><td>Aplicación</td><td><code>app = Flask(__name__)</code></td><td><code>app = FastAPI()</code></td></tr>
            </tbody>
        </table>
        <Fuente propia>con base en las fuentes citadas en la tabla; los servidores, de la ejecución de la sección 6</Fuente>
        <p>Starlette es un marco ASGI liviano <Cita k='starlette-doc' loc='introducción' />: FastAPI le agrega la validación con Pydantic y la documentación automática. En este curso, el servidor es uvicorn y el marco es FastAPI. Flask aparece en la sección 5 como comparación, porque lo vas a encontrar en mucho código.</p>
    </div>
);

/* ------------------------------------------------------------ 3. La aplicación: qué es y cómo se levanta */

const ArrancarSection = () => (
    <div className="prose-lp">
        <h3>La aplicación: el objeto que el servidor busca</h3>
        <p>En la sección 2 escribiste la aplicación WSGI más simple: una función llamada <code>app</code> que recibía la petición y devolvía bytes. Con FastAPI, su lugar lo ocupan dos líneas, las mismas con que empieza cualquier servicio de este curso:</p>
        <CodeBlock title="main.py" lang="python" code={`from fastapi import FastAPI

app = FastAPI()`} />
        <p>Ese <code>app</code> cumple el mismo papel que la función de la sección 2, y por eso se llama igual. No es un archivo, ni un proceso, ni el servidor: es un objeto de Python que vive dentro de tu módulo. La diferencia es que ya no lo escribes tú, lo construye el marco, y que habla ASGI en lugar de WSGI.</p>
        <Box type="tip" label="Tres cosas que conviene fijar ahora">
            <ol className="list-decimal ml-5 space-y-2 mb-0">
                <li><strong>Es un objeto, y se crea una sola vez.</strong> Al importar el módulo se ejecuta <code>FastAPI()</code> y nace la aplicación. Lo demás le va agregando cosas.</li>
                <li><strong>El decorador no ejecuta nada.</strong> <code>@app.get("/health")</code> no atiende ninguna petición: <em>registra</em> la función en la tabla de rutas del objeto.</li>
                <li><strong>Es lo que el servidor importa.</strong> uvicorn no ejecuta tu archivo como un guion: lo importa como módulo y busca dentro esa variable. Si no la encuentra, no arranca.</li>
            </ol>
        </Box>
        <Box type="warn" label="El tropiezo del primer día">
            <p className="mb-0">Ejecutar <code>python main.py</code> es el reflejo que traes de las semanas anteriores, y aquí <strong>no levanta ningún servidor</strong>. Python importa el archivo, crea el objeto, registra las rutas y termina, sin error y sin salida: la terminal te devuelve el <em>prompt</em>. Falta alguien que escuche en un puerto, y ese alguien es uvicorn.</p>
        </Box>

        <h3>De archivo a servicio: el comando</h3>
        <p>Guarda esto como <code>main.py</code> en una carpeta vacía, con un entorno virtual activado y FastAPI y uvicorn instalados:</p>
        <CodeBlock title="main.py" lang="python" code={CODIGO_MAIN} />
        <p>Dos rutas. La segunda, <code>/health</code>, es la que usan los sistemas de monitoreo para preguntar si el servicio sigue vivo; vuelve en el despliegue de la semana 12. Y las dos funciones usan <code>async def</code>, porque no esperan nada; la sección 6 explica cuándo va cada forma.</p>
        <p>Ahora, en la terminal y <strong>en esa misma carpeta</strong>:</p>
        <CodeBlock title="Terminal" lang="shell" code={`uvicorn main:app --reload`} />
        <table>
            <thead><tr><th>Fragmento</th><th>Qué es</th></tr></thead>
            <tbody>
                <tr><td><code>uvicorn</code></td><td>El servidor ASGI. Es un programa aparte, no una función de tu código: lo instalaste con <code>pip</code> y lo llamas por su nombre.</td></tr>
                <tr><td><code>main</code></td><td>El <strong>módulo</strong> donde vive la aplicación: <code>main.py</code> sin la extensión, como lo escribirías en un <code>import</code>.</td></tr>
                <tr><td><code>:</code></td><td>Separa <em>dónde</em> vive el objeto de <em>cómo se llama</em>: uvicorn espera la aplicación con la forma <code>&lt;módulo&gt;:&lt;atributo&gt;</code> <Cita k='uvicorn-doc-settings' loc='«Application»' />.</td></tr>
                <tr><td><code>app</code></td><td>El nombre exacto de la variable dentro de ese módulo. Si escribiste <code>api = FastAPI()</code>, aquí va <code>api</code>.</td></tr>
                <tr><td><code>--reload</code></td><td>Vigila los archivos <code>.py</code> de la carpeta y reinicia el servidor cuando guardas un cambio <Cita k='uvicorn-doc-settings' loc='--reload' />. Es para trabajar en tu máquina: la documentación de uvicorn lo recomienda para el desarrollo local <Cita k='uvicorn-doc-deployment' loc='introducción' />.</td></tr>
            </tbody>
        </table>
        <Fuente propia>con base en las fuentes citadas en la tabla</Fuente>
        <p>Fíjate en que el comando <strong>no nombra un archivo, nombra un módulo</strong>. Cuando el código vive en un paquete, el punto separa la carpeta del archivo, igual que en un <code>import</code>:</p>
        <CodeBlock title="Terminal" lang="shell" code={`# Un archivo suelto: main.py en la carpeta actual
uvicorn main:app --reload

# El mismo objeto, cuando el código vive en el paquete app/ (app/main.py).
# Es lo que usa el proyecto integrador.
uvicorn app.main:app --reload`} />
        <p>Que el paquete y la variable se llamen los dos <code>app</code> es una coincidencia frecuente, y por eso <code>app.main:app</code> parece un trabalenguas. A la izquierda de los dos puntos está <strong>dónde</strong>; a la derecha, <strong>cómo se llama</strong>.</p>

        <h3>Qué pasa al presionar Enter</h3>
        <p>La terminal <strong>no</strong> te devuelve el <em>prompt</em>. Se queda ocupada, con esto:</p>
        <CodeBlock title="Salida de uvicorn 0.56.0 (la carpeta y los números de proceso cambian en tu máquina)" lang="text" code={SALIDA_UVICORN} />
        <p>Que la terminal quede ocupada <strong>es la señal de que funciona</strong>. La línea que importa es la segunda: <code>127.0.0.1</code> es tu propia máquina y <code>8000</code> es el puerto; son los valores por defecto de <code>--host</code> y <code>--port</code> <Cita k='uvicorn-doc-settings' loc='«Socket Binding»' />. Desde ahí tienes tres direcciones para abrir en el navegador:</p>
        <table>
            <thead><tr><th>Dirección</th><th>Qué verás</th></tr></thead>
            <tbody>
                <tr><td><code>http://127.0.0.1:8000/health</code></td><td><code>{'{"status":"ok"}'}</code>: el diccionario que devuelve la función, convertido a JSON sin que hicieras nada.</td></tr>
                <tr><td><code>http://127.0.0.1:8000/docs</code></td><td>La documentación interactiva de la API, hecha con Swagger UI <Cita k='fastapi-doc-first-steps' loc='«Interactive API docs»' />.</td></tr>
                <tr><td><code>http://127.0.0.1:8000/redoc</code></td><td>Otra documentación, hecha con ReDoc <Cita k='fastapi-doc-first-steps' loc='«Alternative API docs»' />.</td></tr>
            </tbody>
        </table>
        <Fuente propia>a partir de la ejecución del 2026-12-08 con fastapi 0.165.2 y uvicorn 0.56.0; las dos documentaciones, según las fuentes citadas</Fuente>
        <p>Y lo mismo desde la terminal, con el <code>curl</code> de la semana 2. La primera terminal está ocupada por el servidor, así que esto va en una <strong>segunda</strong>:</p>
        <CodeBlock title="Terminal" lang="shell" code={`curl http://127.0.0.1:8000/health
# {"status":"ok"}`} />
        <p>Las dos documentaciones salen del esquema OpenAPI que FastAPI genera a partir de tu código <Cita k='fastapi-doc-first-steps' loc='«OpenAPI» y «What is OpenAPI for»' />, y por eso no se desactualizan. En la sección 4 vas a ver qué dice ese esquema de <code>trm-api</code>.</p>
        <Box type="info" label="Mientras el servidor corre">
            <p className="mb-0">Con <code>--reload</code> no hace falta detener y volver a arrancar: guardas el archivo y uvicorn reinicia solo. Para detenerlo del todo, <strong>Ctrl + C</strong> en la terminal donde está corriendo.</p>
        </Box>

        <OrdenaPasos
            titulo="Ordena el primer arranque"
            enunciado={<>Ya tienes el <code>main.py</code> de arriba, solo, en una carpeta vacía. Ordena lo que hay que hacer <strong>en la terminal</strong> para verlo responder y dejarlo detenido al terminar.</>}
            lang="shell"
            pasos={[
                'python3 -m venv .venv',
                'source .venv/bin/activate',
                'pip install fastapi uvicorn',
                'uvicorn main:app --reload',
                'curl http://127.0.0.1:8000/health',
                'Ctrl + C para detener el servidor',
            ]}
            pista="Nada se instala donde debe hasta que el entorno está activado, y nadie responde en el puerto 8000 hasta que hay alguien escuchando."
        />

        <h3>Cuando no arranca</h3>
        <p>Cuatro mensajes cubren casi todo lo que falla el primer día. Los cuatro salieron de provocar cada error con uvicorn 0.56.0:</p>
        <table>
            <thead><tr><th>Lo que dice la terminal</th><th>Qué pasó</th><th>Qué hacer</th></tr></thead>
            <tbody>
                <tr><td><code>Error loading ASGI app. Could not import module "main".</code></td><td>uvicorn no encontró ningún módulo <code>main</code>. Casi siempre, la terminal está en otra carpeta.</td><td>Lista la carpeta con <code>ls</code> (o <code>dir</code> en Windows): tiene que aparecer <code>main.py</code>.</td></tr>
                <tr><td><code>Error loading ASGI app. Attribute "app" not found in module "main".</code></td><td>El archivo se importó bien, pero dentro no hay ninguna variable <code>app</code>.</td><td>Haz que coincidan: renombra la variable o cambia lo que va a la derecha de los dos puntos.</td></tr>
                <tr><td><code>[Errno 48] error while attempting to bind on address ('127.0.0.1', 8000): [errno 48] address already in use</code></td><td>El puerto 8000 está ocupado, casi siempre por otro uvicorn que quedó vivo en otra terminal. El número cambia con el sistema: 48 es el de macOS.</td><td>Detén el otro servidor con <strong>Ctrl + C</strong> o arranca en otro puerto: <code>--port 8001</code>.</td></tr>
                <tr><td><code>ModuleNotFoundError: No module named 'fastapi'</code></td><td>Python corre en un entorno donde FastAPI no está instalado. Casi siempre es el entorno virtual sin activar.</td><td>Actívalo y repite el <code>pip install</code>. Si no ves el nombre del entorno al inicio del <em>prompt</em>, no está activo.</td></tr>
            </tbody>
        </table>
        <Fuente propia>a partir de la ejecución del 2026-12-08 en macOS con uvicorn 0.56.0</Fuente>
        <Box type="danger" label="Y un quinto que no da ningún mensaje">
            <p className="mb-0"><code>python main.py</code>. No sale ningún error y no hay servidor. De ahí una regla para todo el semestre: <strong>si la terminal te devuelve el <em>prompt</em>, no hay servidor; si se queda ocupada, sí lo hay</strong>.</p>
        </Box>

        <DetectaError
            titulo="Diagnostica por qué no arranca"
            enunciado={<>Este <code>main.py</code> es Python válido. Aun así, con el comando de la primera línea, uvicorn responde <code>Attribute "app" not found in module "main"</code>. El comando <strong>no se puede cambiar</strong>: es el que pide el enunciado del taller. <strong>¿Qué línea hay que tocar?</strong></>}
            lang="python"
            lineas={[
                '# Se levanta con:  uvicorn main:app --reload',
                '',
                'from fastapi import FastAPI',
                '',
                'api = FastAPI()',
                '',
                '',
                '@api.get("/health")',
                'def health():',
                '    return {"status": "ok"}',
            ]}
            lineaCorrecta={5}
            tipos={[
                'Error de nombre: la aplicación no se llama como el comando lo espera.',
                'Error de sintaxis: al archivo le falta un delimitador o una palabra clave.',
                'Error de importación: FastAPI no está instalado en el entorno activo.',
                'Error de ruta: el decorador registra un camino que nadie va a pedir.',
            ]}
            tipoCorrecto={0}
            explicacion={<>La línea 5 llama <code>api</code> a la aplicación, y lo que va a la derecha de los dos puntos en <code>main:app</code> es el nombre exacto de la variable que uvicorn busca. Fíjate en cuál de los dos mensajes salió: <code>Could not import module</code> significa que ni siquiera encontró el archivo; <code>Attribute "app" not found</code> significa que lo importó bien y lo que falta está adentro. La línea 8 también cambia si renombras la variable, pero no es la causa.</>}
            impacto={<>Hay dos arreglos igual de válidos: renombrar la variable a <code>app</code> o escribir <code>uvicorn main:api --reload</code>. En este curso se arregla por el lado de la variable, porque la semilla del taller y el Dockerfile de la semana 11 dan por hecho que se llama <code>app</code>. Cuando el comando lo escribe otro, el que se adapta es tu archivo.</>}
        />
    </div>
);

/* ------------------------------------------------------------ 4. El primer servicio de trm-api */

const ServicioSection = () => (
    <div className="prose-lp">
        <p>Ahora, el servicio de verdad. Este es <code>src/app.py</code> en la etiqueta <code>cap-05</code> de <code>trm-api</code>. Se levanta desde la raíz del repositorio con <code>uvicorn app:app --app-dir src --reload</code>: <code>--app-dir</code> le dice a uvicorn en qué carpeta buscar el módulo <Cita k='uvicorn-doc-settings' loc='«Application»' />.</p>
        <CodeBlock title="src/app.py (trm-api, cap-05)" lang="python" code={CODIGO_APP} />

        <h3>Cuatro rutas, y de dónde sale cada respuesta</h3>
        <table>
            <thead><tr><th>Ruta</th><th>Qué devuelve</th><th>Con qué pieza</th></tr></thead>
            <tbody>
                <tr><td><code>GET /health</code></td><td><code>{'{"status": "ok"}'}</code></td><td>Ninguna: solo dice que el servicio está vivo</td></tr>
                <tr><td><code>GET /trm?desde=…&amp;hasta=…</code></td><td>Las observaciones vigentes algún día del rango</td><td><code>construir_serie</code> y <code>SerieTRM</code> (semana 3), <code>ObservacionTRM</code> (semana 4)</td></tr>
                <tr><td><code>GET /trm/ultima</code></td><td>La observación más reciente de los últimos 15 días</td><td>La misma serie, con un rango calculado a partir de hoy</td></tr>
                <tr><td><code>GET /trm/rendimientos?desde=…&amp;hasta=…&amp;log=…</code></td><td>Los rendimientos entre observaciones consecutivas</td><td><code>SerieTRM.rendimientos</code> (semana 3): la serie limpia, expuesta</td></tr>
            </tbody>
        </table>
        <Fuente propia>de <code>src/app.py</code> en <code>trm-api</code>, etiqueta <code>cap-05</code></Fuente>
        <p>Dos decisiones de diseño, para que no te sorprendan:</p>
        <ul>
            <li><strong>La fuente es una variable del módulo.</strong> En el servicio es <code>FuenteDatosGov()</code>, la API de la semana 2; en las pruebas se cambia por <code>FuenteMuestra</code>, la muestra congelada de noviembre. En la semana 8 esto se hace mejor, con <code>Depends</code>.</li>
            <li><strong>Las tres rutas que consultan la fuente son <code>def</code></strong>, porque la fuente usa <code>requests</code> o lee un archivo, y las dos cosas bloquean; <code>/health</code>, que no espera nada, es <code>async def</code>. La sección 6 explica por qué.</li>
        </ul>

        <h3>Los parámetros de consulta, con un modelo</h3>
        <p>Lo que va después del <code>?</code> en <code>/trm?desde=2026-11-10&amp;hasta=2026-11-14</code> son los <strong>parámetros de consulta</strong>. En lugar de declararlos uno por uno, <code>trm-api</code> los agrupa en un modelo de Pydantic y declara el parámetro con <code>Annotated[RangoFechas, Query()]</code>. Así el grupo se reutiliza en varias rutas y lleva sus validaciones consigo <Cita k='fastapi-doc-query-models' loc='introducción y «Query Parameters with a Pydantic Model»' />:</p>
        <CodeBlock title="src/modelos.py (lo nuevo en cap-05)" lang="python" code={CODIGO_RANGO} />
        <p>Es la misma regla que el <code>model_validator</code> de la vigencia en la semana 4: <code>desde</code> no puede ser posterior a <code>hasta</code>. Y es el mismo <code>Annotated</code> de esa semana. FastAPI también acepta la forma de <code>Query(...)</code> como valor por defecto del parámetro, que vas a ver en código anterior a su versión 0.95.0; su documentación la llama la alternativa vieja y recomienda <code>Annotated</code> para el código nuevo <Cita k='fastapi-doc-query-str' loc='«Alternative (old): Query as the default value»' />.</p>
        <p><code>log: bool = False</code>, en cambio, es un parámetro de consulta suelto con valor por defecto: si no llega, vale <code>False</code>.</p>

        <h3>Lo que responde</h3>
        <p>Así se consulta el servicio sin levantar uvicorn ni usar la red: <code>TestClient</code> le hace las peticiones directamente a <code>app</code>. Es lo mismo que hacen las pruebas de <code>cap-05</code>.</p>
        <CodeBlock title="demo_servicio.py" lang="python" code={CODIGO_DEMO} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_DEMO} />) }]} />
        <ul>
            <li>Del 10 al 14 de noviembre hay <strong>cuatro</strong> observaciones, no cinco: la del 11 rige también el 12, y la del 14 (un sábado) rige hasta el 17. Es la vigencia que viste en la semana 2.</li>
            <li>Las claves de la respuesta son los nombres de los campos (<code>desde</code>, <code>hasta</code>), no los de la API (<code>vigenciadesde</code>): el alias de la semana 4 solo se usa para leer.</li>
            <li>Las fechas salen como texto ISO, como con <code>model_dump(mode="json")</code>.</li>
        </ul>

        <CaminoPeticion />

        <TablaTraza
            titulo="Traza: GET /trm?desde=2026-11-10&hasta=2026-11-14"
            enunciado={<>Sigue la petición por el código de <code>src/app.py</code>, con la muestra de noviembre como fuente. Completa qué tiene en la mano cada paso.</>}
            columnas={[
                { clave: 'paso', titulo: 'Paso' },
                { clave: 'quien', titulo: 'Qué corre' },
                { clave: 'tiene', titulo: 'Qué tiene en la mano' },
            ]}
            ocultas={['tiene']}
            filas={[
                { paso: 1, quien: 'uvicorn lee la petición', tiene: "el texto '2026-11-10' y el texto '2026-11-14'" },
                { paso: 2, quien: 'FastAPI valida RangoFechas', tiene: 'date(2026, 11, 10) y date(2026, 11, 14)' },
                { paso: 3, quien: 'serie_o_502 → construir_serie', tiene: 'una SerieTRM con 4 observaciones' },
                { paso: 4, quien: 'trm devuelve list(serie)', tiene: 'una lista de 4 ObservacionTRM' },
                { paso: 5, quien: 'FastAPI responde', tiene: 'JSON con 4 objetos y las fechas como texto' },
            ]}
            pista="En la URL todo es texto. Lo que cambia el tipo es la validación, y el número de observaciones lo dice la salida de arriba."
        />

        <h3>Cuando el cliente se equivoca: 422</h3>
        <CodeBlock title="demo_422.py" lang="python" code={CODIGO_422} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_422} />) }]} />
        <p>Los tres primeros los escribe FastAPI solo, con el formato de la semana 4. Fíjate en <code>loc</code>: ahora empieza con <code>"query"</code>, no con <code>"body"</code>, porque el error está en los parámetros de consulta. El rango invertido tiene <code>loc</code> <code>["query"]</code> a secas, porque la regla es de todo el modelo, no de un campo. En el RFC 9110, el 422 corresponde a un contenido de la petición cuyo tipo y sintaxis el servidor entiende, pero que no puede procesar <Cita k='fielding2022semantics' loc='§15.5.21' />; FastAPI usa el mismo código para los parámetros de consulta que no pasan la validación.</p>
        <p>El cuarto lo escribe <code>trm-api</code> a mano, con <code>HTTPException</code>: el rango es válido, pero con una sola observación no hay ningún rendimiento que calcular. Por eso el <code>detail</code> es un texto y no una lista.</p>

        <Ejercicio tipo="E8"><MCQ
            /* fuente-ok: es una decisión de diseño de trm-api; el 422 se apoya en RFC 9110 §15.5.21, citado arriba */
            pregunta={<>Sin el <code>if len(serie) &lt; 2</code>, <code>/trm/rendimientos</code> con un rango de una sola observación devolvería <code>[]</code> con un 200. ¿Por qué <code>trm-api</code> prefiere el 422?</>}
            opciones={[
                { texto: 'Porque FastAPI no puede convertir una lista vacía a JSON', correcta: false },
                { texto: 'Porque el 200 solo se usa cuando la lista trae dos o más datos', correcta: false },
                { texto: 'Porque así el cliente puede volver a intentar la misma petición', correcta: false },
                { texto: 'Porque una lista vacía se confunde con una serie sin datos', correcta: true, justificacion: 'Con un 200 y [], quien llama no distingue entre «no hubo cotizaciones» y «pediste un rango que no alcanza para calcular». El 422 dice que la petición se entendió pero no se puede procesar, y el detail explica por qué y con qué dato. Es una decisión de diseño: documéntala en el contrato.' },
            ]}
        /></Ejercicio>

        <h3>Cuando la que falla es la fuente: 502</h3>
        <p>Si datos.gov.co no responde o manda un dato que no pasa el modelo, la culpa no es del cliente, y un 422 lo confundiría. <code>serie_o_502</code> responde 502, el código para un servidor que, actuando como intermediario, recibió una respuesta inválida del servidor al que consultó <Cita k='fielding2022semantics' loc='§15.6.3' />; el RFC define el 504 para cuando ese servidor no responde a tiempo <Cita k='fielding2022semantics' loc='§15.6.5' />, y <code>trm-api</code> usa el 502 para cualquier fallo de la fuente. Eso es <code>trm-api</code> frente a datos.gov.co:</p>
        <CodeBlock title="demo_502.py" lang="python" code={CODIGO_502} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_502} />) }]} />
        <p>Y si la fuente responde pero no hay ninguna observación en los últimos 15 días, <code>/trm/ultima</code> responde 404: el servidor no encontró nada que mostrar para lo que se pidió <Cita k='fielding2022semantics' loc='§15.5.5' />.</p>

        <h3>El contrato, publicado</h3>
        <p>Todo lo anterior queda escrito en el esquema OpenAPI que FastAPI publica en <code>/openapi.json</code>, el mismo que alimenta <code>/docs</code> y <code>/redoc</code>:</p>
        <CodeBlock title="esquema.py" lang="python" code={CODIGO_ESQUEMA} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_ESQUEMA} />) }]} />
        <p><code>desde</code> y <code>hasta</code> aparecen como parámetros de consulta obligatorios con formato de fecha, y <code>ObservacionTRM</code> aparece entre los modelos porque es lo que la ruta devuelve. El 422 lo agrega FastAPI solo; el 502 y el 404 no aparecen, porque los lanzas tú con <code>HTTPException</code>. Documentar esas respuestas es parte del capítulo 6.</p>
    </div>
);

/* ------------------------------------------------------------ 5. Flask frente a FastAPI */

const FlaskSection = () => (
    <div className="prose-lp">
        <p>Flask existe desde 2010: su primera versión pública, la 0.1, salió el 16 de abril de ese año <Cita k='flask-doc-changes' loc='Version 0.1' />. Es una aplicación WSGI <Cita k='flask-doc-async' loc='«Performance»' />, y lo vas a encontrar en mucho código y en muchos tutoriales. Para compararlo con FastAPI, nada mejor que la misma ruta escrita en los dos.</p>
        <Box type="info" label="Solo para comparar">
            <p className="mb-0">Flask no es parte de <code>trm-api</code> ni de tu proyecto, y no hace falta instalarlo. Este ejemplo se ejecutó con Flask 3.1.3, y su salida está pegada abajo.</p>
        </Box>
        <CodeBlock title="flask_trm.py" lang="python" code={CODIGO_FLASK} />
        <p>En Flask, los parámetros de consulta llegan como texto en <code>request.args</code>, y la conversión la pides tú. <code>request.args.get("desde", type=date.fromisoformat)</code> intenta convertir; si la función lanza <code>ValueError</code>, <code>get</code> devuelve el valor por defecto, como si el parámetro no hubiera llegado <Cita k='werkzeug-doc-datastructures' loc='TypeConversionDict.get' />.</p>

        <Ejercicio tipo="E2"><MCQ
            pregunta={<>Antes de abrir la salida: ¿qué responde la versión en Flask a <code>/trm?desde=14/11/2026&amp;hasta=2026-11-20</code>?</>}
            opciones={[
                { texto: '400 con «faltan desde o hasta», aunque desde sí llegó', correcta: true, justificacion: 'date.fromisoformat("14/11/2026") lanza ValueError, y get devuelve el valor por defecto, None. La ruta cree que desde no llegó y responde «faltan desde o hasta»: el motivo real, la fecha en otro formato, se perdió por el camino.' },
                { texto: '200 con desde en None, porque la ruta no revisa nada', correcta: false },
                { texto: '422 con un error date_from_datetime_parsing en desde', correcta: false },
                { texto: '500 porque date.fromisoformat lanza un ValueError sin capturar', correcta: false },
            ]}
        /></Ejercicio>
        <Accordion items={[{ titulo: 'Ver salida (Flask 3.1.3)', contenido: (<CodeBlock lang="text" code={SALIDA_FLASK} />) }]} />
        <p>Dos cosas que la versión de FastAPI de la sección 4 no hace:</p>
        <ul>
            <li><strong>El motivo se pierde.</strong> La fecha llegó en otro formato, pero el cliente lee «faltan desde o hasta». Es el fallo silencioso que viste en la semana 2: el error existe, pero no llega a quien lo puede arreglar. FastAPI responde 422 con <code>date_from_datetime_parsing</code> y <code>loc</code> en <code>desde</code>.</li>
            <li><strong>El rango invertido pasa.</strong> Nadie revisó que <code>desde</code> no fuera posterior a <code>hasta</code>. En FastAPI, <code>RangoFechas</code> lo revisa en un solo lugar, para todas las rutas que lo usan.</li>
        </ul>
        <p>Nada de esto es imposible en Flask: escribes la validación a mano. La diferencia es de punto de partida. En FastAPI, el tipo del parámetro <strong>es</strong> la validación, y además queda publicado en el esquema.</p>

        <h3>¿Y <code>async</code> en Flask?</h3>
        <p>Flask acepta vistas con <code>async def</code> desde su versión 2.0, si se instala con el extra async (<code>pip install "flask[async]"</code>), pero sigue siendo una aplicación WSGI: cada petición ocupa un worker, aunque la vista sea asíncrona, y el número de peticiones que puede atender a la vez no cambia <Cita k='flask-doc-async' loc='introducción y «Performance»' />. La sección 6 mide qué significa eso.</p>
    </div>
);

/* ------------------------------------------------------------ 6. Síncrono y asíncrono */

const AsincroniaSection = () => (
    <div className="prose-lp">
        <h3>Esperar sin bloquear</h3>
        <p>Un servicio pasa la mayor parte del tiempo <strong>esperando</strong>: a que responda datos.gov.co, a que llegue un archivo, a que conteste una base de datos. La pregunta de esta sección es qué hace el servidor con las demás peticiones mientras tanto.</p>
        <p>Dos palabras que se confunden: <strong>concurrencia</strong> es avanzar en varias tareas intercalándolas, aprovechando las esperas; <strong>paralelismo</strong> es hacer varias cosas literalmente al mismo tiempo, en varios procesadores. No son lo mismo, y la concurrencia sirve sobre todo cuando hay mucho que esperar <Cita k='fastapi-doc-async' loc='«Is concurrency better than parallelism?»' />.</p>
        <p>Para verlo, una ruta <code>/resumen</code> que consulta dos cosas, la TRM (0,3 s) y una tasa de interés (0,2 s). Las esperas son simuladas, para que las cifras se lean fácil. En Flask, una consulta tras otra:</p>
        <CodeBlock title="evaluar_flask.py" lang="python" code={CODIGO_EVAL_FLASK} />
        <p>En FastAPI, con <code>async def</code>, <code>await</code> y <code>asyncio.gather</code>, que corre las dos esperas de forma concurrente <Cita k='python-doc-asyncio-task' loc='asyncio.gather' />:</p>
        <CodeBlock title="evaluar_fastapi.py" lang="python" code={CODIGO_EVAL_FASTAPI} />
        <p>Cada petición tarda 0,5 s en Flask y 0,3 s en FastAPI. Pero lo que importa en un servicio es qué pasa cuando llegan <strong>muchas a la vez</strong>. Se midió con diez peticiones simultáneas y cuatro formas de servir la ruta:</p>
        <CronogramaPeticiones />
        <Accordion items={[
            { titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_CRONOGRAMA} />) },
            { titulo: 'Cómo se midió (cronograma.py y _medir.py)', contenido: (<><CodeBlock title="cronograma.py" lang="python" code={CODIGO_CRONOGRAMA} /><CodeBlock title="_medir.py" lang="python" code={CODIGO_MEDIR} /></>) },
        ]} />
        <ul>
            <li><strong>gunicorn con un worker</strong> las atiende de una en una: el worker síncrono de gunicorn atiende una petición a la vez <Cita k='gunicorn-doc-design' loc='«Worker Types», Sync' />. La décima termina a los 5 s.</li>
            <li><strong>Con cuatro workers</strong>, cuatro procesos que atienden de una en una: tres tandas de 0,5 s, y la última termina en 1,5 s.</li>
            <li><strong><code>flask run</code></strong> trae los hilos encendidos por defecto (la opción <code>--with-threads</code> vale <code>True</code> en Flask 3.1.3), así que atendió las diez a la vez. Pero es el servidor de desarrollo, que no se debe usar en producción <Cita k='flask-doc-server' loc='introducción' />.</li>
            <li><strong>uvicorn, con un solo proceso</strong>, también las atendió a la vez: mientras una petición espera, el bucle de eventos atiende a las demás.</li>
        </ul>
        <p>Son cifras de una corrida, en una máquina, con esperas simuladas. Lo que se sostiene es el orden de magnitud: con esperas, atender de una en una multiplica el tiempo por el número de peticiones.</p>

        <h3>La trampa: esperar dentro de <code>async def</code> sin <code>await</code></h3>
        <p>El bucle de eventos solo cambia de tarea en un <code>await</code>. Si dentro de un <code>async def</code> llamas a algo que espera <strong>sin</strong> <code>await</code>, como <code>requests.get</code>, <code>open(...).read()</code> o <code>time.sleep</code>, el bucle se queda quieto, y con él todas las demás peticiones. Con <code>def</code>, en cambio, FastAPI corre la función en un grupo de hilos aparte <Cita k='fastapi-doc-async' loc='«Path operation functions»' />. Para medirlo, la misma espera de 0,3 s en las dos formas, y un cálculo trivial que no espera nada:</p>
        <CodeBlock title="rutas_bloqueo.py" lang="python" code={CODIGO_BLOQUEO} />
        <Accordion items={[
            { titulo: 'Ver salida (2026-12-08, Apple M4 Pro; de tres ráfagas por ruta, la mejor)', contenido: (<CodeBlock lang="text" code={SALIDA_BLOQUEO} />) },
            { titulo: 'Cómo se midió (bloqueo.py)', contenido: (<CodeBlock title="bloqueo.py" lang="python" code={CODIGO_MEDIR_BLOQUEO} />) },
        ]} />
        <p>La misma espera, diez veces: <strong>3 s</strong> con <code>async def</code>, porque cada petición esperó a que terminara la anterior, y <strong>0,3 s</strong> con <code>def</code>. Con el cálculo trivial casi no hay diferencia; para ese caso, FastAPI recomienda <code>async def</code> <Cita k='fastapi-doc-async' loc='«Path operation functions»' />.</p>

        <DetectaError
            titulo="Diagnostica la API lenta"
            enunciado={<>Esta ruta funciona: devuelve una fila de la TRM. Pero desde que se agregó, el servicio entero se volvió lento, incluso <code>/health</code>. <strong>¿Qué línea hay que cambiar para arreglarlo sin cambiar de librería?</strong></>}
            lang="python"
            lineas={[
                'import requests',
                'from fastapi import FastAPI',
                '',
                'app = FastAPI()',
                'URL = "https://www.datos.gov.co/resource/32sa-8pi3.json"',
                '',
                '@app.get("/trm/hoy")',
                'async def trm_hoy():',
                '    filas = requests.get(URL, timeout=10).json()',
                '    return filas[0]',
            ]}
            lineaCorrecta={8}
            tipos={[
                'Error de sintaxis: dentro de async def, requests.get solo se puede llamar con await.',
                'Error de red: a la petición le falta un encabezado que datos.gov.co exige.',
                'Error de tipo: la ruta devuelve un diccionario y FastAPI espera un modelo.',
                'Error de concurrencia: una espera bloqueante dentro de async def detiene el bucle.',
            ]}
            tipoCorrecto={3}
            consecuencias={[
                'Mientras una petición espera la fuente, las demás quedan en fila, también /health.',
                'La ruta responde 500 siempre, porque requests no funciona dentro de async def.',
                'FastAPI se niega a arrancar y muestra un error al importar la aplicación del módulo.',
                'La respuesta llega bien, pero sin el encabezado que dice que el contenido es JSON.',
            ]}
            consecuenciaCorrecta={0}
            explicacion={<><code>requests.get</code> espera sin <code>await</code>: es una llamada bloqueante. Dentro de <code>async def</code>, corre en el bucle de eventos y lo detiene durante toda la espera. Con <code>def</code> en la línea 8, FastAPI la corre en un hilo aparte y el bucle sigue atendiendo. Python no protesta, porque llamar a una función normal dentro de <code>async def</code> es válido: el error solo se ve con carga.</>}
            impacto={<>La otra salida es cambiar de librería: con un cliente asíncrono, como <code>httpx.AsyncClient</code>, la ruta sí va con <code>async def</code> y <code>await</code>. Lo que no funciona es mezclar: <code>async def</code> con una librería que bloquea.</>}
        />

        <h3>¿Y el cálculo pesado?</h3>
        <p>Un cálculo largo, como un bootstrap con millones de réplicas, no espera nada: trabaja. En <code>async def</code> también detiene el bucle. Para eso, la documentación de asyncio recomienda en general correrlo en un grupo de procesos, con <code>run_in_executor</code> <Cita k='python-doc-asyncio-eventloop' loc='«Executing code in thread or process pools»' />:</p>
        <CodeBlock title="rutas_pool.py" lang="python" code={CODIGO_POOL} />
        <Accordion items={[
            { titulo: 'Ver salida (2026-12-08, una corrida, Apple M4 Pro)', contenido: (<CodeBlock lang="text" code={SALIDA_POOL} />) },
            { titulo: 'Cómo se midió (pool.py)', contenido: (<CodeBlock title="pool.py" lang="python" code={CODIGO_MEDIR_POOL} />) },
        ]} />
        <p>Mientras corre el bootstrap de 1,5 s, <code>/health</code> tardó 1,4 s con el cálculo en el bucle, una décima de segundo con <code>def</code> (el hilo del cálculo y el de la ruta compitieron por el mismo proceso) y nada con el grupo de procesos, donde el cálculo corre en otro proceso. El <code>lifespan</code> crea el grupo cuando arranca la aplicación y lo cierra cuando se detiene.</p>
        <p>Un detalle de los guiones de medición de esta sección: declaran <code>/health</code> con <code>def</code>, no con <code>async def</code> como <code>trm-api</code>. Las cifras de <code>/health</code> en <code>rutas_pool.py</code> son, por tanto, las de una ruta <code>def</code>, que corre en un hilo.</p>

        <h3>La regla, en cuatro casos</h3>
        <table>
            <thead><tr><th>Lo que hace la ruta</th><th>Cómo se declara</th><th>En <code>trm-api</code> o en el curso</th></tr></thead>
            <tbody>
                <tr><td>Espera con una librería que se usa con <code>await</code></td><td><code>async def</code> con <code>await</code></td><td><code>httpx.AsyncClient</code></td></tr>
                <tr><td>Espera con una librería que bloquea</td><td><code>def</code></td><td><code>requests</code>, <code>open</code>, la muestra: las rutas de <code>cap-05</code></td></tr>
                <tr><td>No espera nada y el cálculo es trivial</td><td><code>async def</code></td><td><code>/health</code>, un rendimiento con datos ya en memoria</td></tr>
                <tr><td>No espera, pero el cálculo es pesado</td><td><code>async def</code> y <code>run_in_executor</code> con un grupo de procesos</td><td>Un bootstrap, un modelo grande</td></tr>
            </tbody>
        </table>
        <Fuente propia>con base en la regla de <Cita k='fastapi-doc-async' loc='«In a hurry?» y «Path operation functions»' narrativa /> y en <Cita k='python-doc-asyncio-eventloop' loc='«Executing code in thread or process pools»' narrativa /></Fuente>
        <p>Si no sabes en cuál estás, la documentación de FastAPI dice que uses <code>def</code> <Cita k='fastapi-doc-async' loc='«In a hurry?»' />: equivocarse por ese lado cuesta un hilo, y por el otro, el servicio entero.</p>

        <Emparejamiento
            titulo="¿def o async def?"
            enunciado="Relaciona cada ruta con la forma de declararla que corresponde."
            lang="text"
            etiquetaIzq="La ruta"
            etiquetaDer="Cómo se declara"
            izquierda={[
                '/trm, que lee con requests',
                '/trm, que lee con httpx.AsyncClient',
                '/health, que devuelve un diccionario fijo',
                '/bootstrap, con dos millones de réplicas',
            ]}
            derecha={[
                'async def, con el cálculo en un grupo de procesos',
                'def',
                'async def, sin ningún await',
                'async def, con await',
            ]}
            solucion={[1, 3, 2, 0]}
        />

        <Ejercicio tipo="E7"><MCQ
            pregunta="En la figura 2, con gunicorn y cuatro workers, la última petición termina a los 1,5 s. ¿Por qué no en 0,5 s, como la primera?"
            opciones={[
                { texto: 'Porque los cuatro workers comparten un solo hilo y se turnan', correcta: false },
                { texto: 'Porque gunicorn reserva un worker para revisar la salud', correcta: false },
                { texto: 'Porque cada worker atiende de a una: diez son tres tandas', correcta: true, justificacion: 'Cada worker síncrono atiende una petición a la vez. Con cuatro, las diez peticiones se atienden en tandas de 4, 4 y 2, y cada tanda tarda 0,5 s: la última termina en 1,5 s. Más workers acortan la fila, pero cada uno sigue esperando de a una.' },
                { texto: 'Porque cada worker tarda un segundo extra en arrancar', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 7. Del portátil a producción */

const ProduccionSection = () => (
    <div className="prose-lp">
        <p>Material de consulta: el despliegue es tema de las semanas 11 y 12. Aquí está lo que conviene saber desde ya, para no aprender algo que después haya que desaprender.</p>
        <DePortatilAProduccion />

        <h3>El comando de producción</h3>
        <p>En la semana 11, <code>trm-api</code> entra en un contenedor. La primera versión de su <code>Dockerfile</code> que levanta el servicio podría terminar así:</p>
        <CodeBlock title="Dockerfile" lang="dockerfile" code={`CMD ["uvicorn", "app:app", "--app-dir", "src", "--host", "0.0.0.0", "--port", "8000"]`} />
        <p>El definitivo agrega dos cosas: aplica antes las migraciones de la base y lee el puerto de una variable de entorno. El comando de uvicorn es el mismo:</p>
        <ul>
            <li><strong>Es uvicorn, sin <code>--reload</code>.</strong> En producción el código no cambia mientras corre, y <code>--reload</code> es para el desarrollo local <Cita k='uvicorn-doc-deployment' loc='«Running from the command line»' />.</li>
            <li><strong><code>--host 0.0.0.0</code></strong> hace que el servicio esté disponible en la red, no solo en la máquina donde corre; sin esa opción, uvicorn escucha en <code>127.0.0.1</code> <Cita k='uvicorn-doc-settings' loc='«Socket Binding»' />. Dentro de un contenedor, eso es indispensable: las peticiones llegan de fuera.</li>
        </ul>

        <h3>Varios procesos: <code>--workers</code></h3>
        <p>uvicorn puede levantar varios procesos con <code>--workers</code> <Cita k='uvicorn-doc-deployment' loc='«Built-in»' />. Es opcional, y no se combina con <code>--reload</code>: las dos opciones se excluyen <Cita k='uvicorn-doc-settings' loc='--workers' />. Si las pones juntas, uvicorn 0.56.0 avisa y sigue con un solo proceso:</p>
        <CodeBlock title="Terminal" lang="text" code={`$ uvicorn main:app --reload --workers 2
WARNING:  "workers" flag is ignored when reloading is enabled.`} />

        <h3>Lo que vas a leer en otros proyectos</h3>
        <p>Muchos tutoriales despliegan FastAPI con <code>gunicorn -k uvicorn.workers.UvicornWorker</code>. La propia página de despliegue de uvicorn lo sugiere al comienzo, pero en su sección sobre Gunicorn advierte que el módulo <code>uvicorn.workers</code> está obsoleto y que se debe usar el paquete <code>uvicorn-worker</code> <Cita k='uvicorn-doc-deployment' loc='«Gunicorn»' />. Con uvicorn 0.56.0, importarlo funciona, pero avisa:</p>
        <CodeBlock title="Salida" lang="text" code={`DeprecationWarning: The \`uvicorn.workers\` module is deprecated. Please use \`uvicorn-worker\` package instead.`} />
        <p>Este curso no usa gunicorn: el comando de arriba, con uvicorn, es el que despliegas.</p>
    </div>
);

/* ------------------------------------------------------------ 8. El reto de la semana */

const PracticaSection = () => (
    <div className="prose-lp">
        <h3>El contrato de la API (trabajo autónomo)</h3>
        <p>Antes de escribir rutas, escribe qué promete tu API: qué recibe, qué devuelve y con qué códigos de estado. Este es el contrato de <code>trm-api</code> en <code>cap-05</code>, como ejemplo del formato:</p>
        <table>
            <thead><tr><th>Ruta</th><th>Recibe</th><th>Devuelve (200)</th><th>Errores</th></tr></thead>
            <tbody>
                <tr><td><code>GET /health</code></td><td>Nada</td><td><code>{'{"status": "ok"}'}</code></td><td>Ninguno</td></tr>
                <tr><td><code>GET /trm</code></td><td><code>desde</code>, <code>hasta</code>: fechas ISO, obligatorias, <code>desde ≤ hasta</code></td><td>Lista de <code>{'{valor, desde, hasta}'}</code></td><td>422 si faltan, no son fechas o están invertidas; 502 si falla la fuente</td></tr>
                <tr><td><code>GET /trm/ultima</code></td><td>Nada</td><td>Un <code>{'{valor, desde, hasta}'}</code></td><td>404 si no hay observaciones en 15 días; 502 si falla la fuente</td></tr>
                <tr><td><code>GET /trm/rendimientos</code></td><td><code>desde</code>, <code>hasta</code> como en <code>/trm</code>; <code>log</code>: booleano, opcional, <code>false</code> por defecto</td><td>Lista de números</td><td>422 como en <code>/trm</code>, o si el rango tiene menos de 2 observaciones; 502 si falla la fuente</td></tr>
            </tbody>
        </table>
        <Fuente propia>contrato de <code>trm-api</code>, etiqueta <code>cap-05</code></Fuente>

        <h3>El reto</h3>
        <Ejercicio tipo="E8"><Reto
            titulo="El primer servicio de tu proyecto"
            solucion={<Box type="tip" label="Cómo saber que está bien">
                <ol className="list-decimal ml-5 space-y-1 mb-0">
                    <li>El servicio se levanta con el comando que escribiste en el README y responde en todas las rutas del contrato.</li>
                    <li>Con el Wi-Fi apagado, <code>python -m pytest</code> pasa entero: las pruebas usan <code>TestClient</code> y una fuente de prueba, no la red.</li>
                    <li>Hay al menos una prueba por cada código de error del contrato, y las de 422 comprueban el <code>type</code> y el <code>loc</code>.</li>
                    <li>Cada ruta es <code>def</code> o <code>async def</code> según la regla de la sección 6, y puedes decir por qué.</li>
                    <li><code>/docs</code> muestra tus rutas con sus parámetros, y <code>fastapi</code>, <code>uvicorn</code> y <code>httpx2</code> están fijados en <code>requirements.txt</code>.</li>
                </ol>
            </Box>}>
            <ol className="list-decimal ml-5 space-y-2">
                <li>Escribe el <strong>contrato de tu API</strong> en el README, con el formato de la tabla de arriba: al menos tres rutas, incluida <code>/health</code>.</li>
                <li>Crea <code>src/app.py</code> con esas rutas. Al menos una recibe un grupo de parámetros de consulta con un modelo de Pydantic y una regla entre dos campos, y otra expone algo de la limpieza o la serie de tus semanas 1 a 3.</li>
                <li>Decide qué pasa cuando falla tu fuente de datos y qué pasa cuando no hay datos, y escríbelo en el contrato.</li>
                <li>En <code>tests/test_app.py</code>, las pruebas con <code>TestClient</code>, que se crea pasándole tu aplicación <Cita k='fastapi-doc-testing' loc='«Using TestClient»' />. La documentación de FastAPI pide instalar <code>httpx</code>, pero en Starlette 1.10.0 el cliente de pruebas está construido sobre <code>httpx2</code> <Cita k='starlette-doc' loc='introducción' />, y con <code>httpx</code> a secas importar <code>TestClient</code> da un aviso de obsolescencia. <code>trm-api</code> fija <code>httpx2==2.18.1</code>.</li>
                <li>Haz commits con sentido y súbelos.</li>
            </ol>
            <p className="mb-0"><strong>Entregas:</strong> el enlace al repositorio. Si te atascas, compara con la etiqueta <code>cap-05</code> de <code>trm-api</code>, sobre todo <code>tests/test_app.py</code>, pero escribe tu versión.</p>
        </Reto></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 9. Síntesis */

const SintesisSection = () => (
    <div className="prose-lp">
        <h3>Lo que aprendió a hacer tu proyecto</h3>
        <Pipeline steps={[
            { num: 1, title: 'Escuchar', desc: 'uvicorn importa app y atiende en un puerto' },
            { num: 2, title: 'Enrutar', desc: 'Cada decorador registra una ruta' },
            { num: 3, title: 'Validar', desc: 'Los parámetros, con un modelo: 422 si están mal' },
            { num: 4, title: 'Responder', desc: 'Los modelos de la semana 4, como JSON' },
            { num: 5, title: 'Atender a varios', desc: 'def o async def según lo que espera la ruta' },
        ]} />

        <h3>Puente al capítulo 6</h3>
        <p>Tu servicio responde, pero todo vive en un archivo, y el contrato que escribiste en el README todavía no está en el código: los 502 y los 404 no aparecen en <code>/docs</code>. En la semana 6, <code>trm-api</code> organiza sus rutas en routers, declara qué devuelve cada una y con qué códigos, y recorre la documentación que FastAPI genera.</p>

        <Quiz titulo="Comprueba lo que entendiste" preguntas={[
            {
                pregunta: 'En uvicorn app.main:app, ¿qué es lo que está a la derecha de los dos puntos?',
                opciones: [
                    { texto: 'El nombre del archivo, sin la extensión .py', correcta: false },
                    { texto: 'El nombre del paquete que contiene el código', correcta: false },
                    { texto: 'El nombre de la variable con la aplicación', correcta: true },
                    { texto: 'El nombre de la función que atiende /health', correcta: false },
                ],
                justificacion: 'A la izquierda va el módulo (app.main: el archivo app/main.py) y a la derecha, el atributo: la variable que tiene la aplicación.',
            },
            {
                pregunta: '¿Qué responde trm-api a /trm?desde=2026-11-14&hasta=2026-11-10?',
                opciones: [
                    { texto: '422 con value_error: el rango está invertido', correcta: true },
                    { texto: '200 con una lista vacía, porque no hay días', correcta: false },
                    { texto: '400 porque las fechas vienen en otro orden', correcta: false },
                    { texto: '200 con las observaciones del 10 al 14 de noviembre', correcta: false },
                ],
                justificacion: 'RangoFechas revisa que desde no sea posterior a hasta. El ValueError del validador llega como un 422 de tipo value_error, con loc ["query"].',
            },
            {
                pregunta: 'Una ruta lee un archivo con open(...).read(). ¿Cómo la declaras?',
                opciones: [
                    { texto: 'Con async def, porque así es más rápida', correcta: false },
                    { texto: 'Con async def y un await antes de open', correcta: false },
                    { texto: 'Da igual: FastAPI siempre usa hilos', correcta: false },
                    { texto: 'Con def: FastAPI la corre en otro hilo', correcta: true },
                ],
                justificacion: 'open y read bloquean y no se usan con await. Con def, FastAPI corre la función en un grupo de hilos y el bucle sigue atendiendo. Con async def, la lectura detendría a todas las peticiones.',
            },
            {
                pregunta: 'Si datos.gov.co no responde, ¿qué devuelve /trm/ultima de trm-api?',
                opciones: [
                    { texto: '404, porque no hay ninguna observación', correcta: false },
                    { texto: '500, porque requests lanza una excepción', correcta: false },
                    { texto: '502: la fuente consultada falló', correcta: true },
                    { texto: '422, porque la petición no se procesó', correcta: false },
                ],
                justificacion: 'serie_o_502 convierte la excepción de requests en un 502: trm-api actúa como intermediario y la que falló fue la fuente. El 404 es para cuando la fuente responde, pero no hay observaciones.',
            },
            {
                pregunta: '¿Por qué el CMD del Dockerfile lleva --host 0.0.0.0?',
                opciones: [
                    { texto: 'Para que uvicorn use todos los procesadores', correcta: false },
                    { texto: 'Para atender desde fuera de la máquina', correcta: true },
                    { texto: 'Para que el reinicio automático funcione', correcta: false },
                    { texto: 'Para cifrar las conexiones con HTTPS', correcta: false },
                ],
                justificacion: 'Sin --host, uvicorn escucha en 127.0.0.1, la propia máquina. Dentro de un contenedor, las peticiones llegan de fuera, así que hay que escuchar en 0.0.0.0.',
            },
        ]} />

        <h3>Para practicar</h3>
        <p>Lugares para practicar; las fuentes del capítulo están en la lista de referencias:</p>
        <ul>
            <li><a href="https://fastapi.tiangolo.com/tutorial/" target="_blank" rel="noopener">El tutorial de FastAPI</a>, desde «First Steps» hasta «Query Parameter Models».</li>
            <li><a href="https://fastapi.tiangolo.com/async/" target="_blank" rel="noopener">«Concurrency and async / await»</a>, de la documentación de FastAPI, con la historia de las hamburguesas.</li>
        </ul>

        <Referencias />
    </div>
);
