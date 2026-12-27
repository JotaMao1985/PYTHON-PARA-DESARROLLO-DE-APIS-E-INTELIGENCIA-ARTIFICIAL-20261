/* ============================================================
   CAPÍTULO 6 — secciones propias, reescritas a mano (2026-12-08)

   Salen del plan PLAN_TAREA_CAPITULO_06_CONTENIDO.md (C6-A a C6-I, aprobado
   por el docente el 2026-12-08) y de la línea base del vault. Reglas:
    · Toda salida que se muestra salió de ejecutar el bloque con Python 3.14.4
      (fastapi 0.165.2, starlette 1.10.0, pydantic 2.14.4, numpy 2.5.5) el
      2026-12-08, sobre trm-api (etiqueta cap-06) y las dos muestras
      congeladas de datos.gov.co, sin red.
    · Toda afirmación sobre el mundo lleva <Cita> con su pasaje en
      Vault/Afirmaciones y su fila en _fuentes/afirmaciones/06.yaml.
    · El texto de riesgo es RiskMetrics (1996), elegido por el docente: el
      McNeil, Frey y Embrechts no tiene PDF en Zotero (D04).
    · Tuteo (C1-H). Una sola numeración: la de la barra lateral.
   ============================================================ */

const CODIGO_SERVICIO = `"""Lo que comparten los routers (capítulo 6): la fuente, el día de hoy y la serie (o un 502).

Los routers leen \`servicio.fuente\` y llaman a \`servicio.hoy()\` en cada petición; no hacen
\`from servicio import fuente\`. Así, cuando una prueba cambia \`servicio.fuente\` por la muestra, el cambio
les llega. En el capítulo 8 la fuente pasa a inyectarse con Depends.
"""
from datetime import date
from typing import Any

import pydantic
import requests
from fastapi import HTTPException
from pydantic import BaseModel

from fuentes import FuenteDatosGov, FuenteTRM, construir_serie
from serie import SerieTRM

fuente: FuenteTRM = FuenteDatosGov()
DIAS_ATRAS = 15  # la TRM no se publica en fines de semana ni festivos: basta una ventana corta


class Error(BaseModel):
    """El cuerpo de toda respuesta de error que lanza HTTPException: {"detail": "..."}."""

    detail: str


# El tipo que FastAPI espera en \`responses=\`: código -> descripción de la respuesta.
Respuestas = dict[int | str, dict[str, Any]]

# Para las rutas que consultan la fuente: así el 502 aparece en /docs.
FALLA_FUENTE: Respuestas = {502: {"model": Error, "description": "La fuente de la TRM no respondió o mandó datos inválidos"}}


def hoy() -> date:
    return date.today()


def serie_o_502(desde: date, hasta: date) -> SerieTRM:
    """Si falla la fuente, la culpa no es del cliente: 502, no 422 ni 500."""
    try:
        return construir_serie(fuente, desde, hasta)
    except requests.RequestException as e:
        raise HTTPException(status_code=502, detail=f"la fuente de la TRM no respondió: {type(e).__name__}")
    except pydantic.ValidationError as e:
        raise HTTPException(status_code=502, detail=f"la fuente de la TRM mandó {e.error_count()} dato(s) inválido(s)")`;

const CODIGO_TRM = `"""Las rutas de la TRM (capítulo 5), movidas a su router en el capítulo 6.

El 502 se declara una vez, en el router: vale para todas sus rutas, porque todas consultan la fuente.
"""
from datetime import timedelta
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query

import servicio
from modelos import ObservacionTRM, RangoFechas
from servicio import FALLA_FUENTE, Error

router = APIRouter(prefix="/trm", tags=["trm"], responses=FALLA_FUENTE)


@router.get("")
def trm(rango: Annotated[RangoFechas, Query()]) -> list[ObservacionTRM]:
    """Las observaciones vigentes algún día entre desde y hasta."""
    return list(servicio.serie_o_502(rango.desde, rango.hasta))


@router.get("/ultima", responses={404: {"model": Error, "description": "No hay observaciones en los últimos días"}})
def trm_ultima() -> ObservacionTRM:
    """La observación más reciente de los últimos días."""
    serie = servicio.serie_o_502(servicio.hoy() - timedelta(days=servicio.DIAS_ATRAS), servicio.hoy())
    if len(serie) == 0:
        raise HTTPException(
            status_code=404,
            detail=f"sin observaciones en los {servicio.DIAS_ATRAS} días anteriores a {servicio.hoy()}",
        )
    return list(serie)[-1]  # serie[-1] también sirve, pero el revisor de tipos no sabe que es una observación


@router.get("/rendimientos")
def trm_rendimientos(rango: Annotated[RangoFechas, Query()], log: bool = False) -> list[float]:
    """Rendimientos entre observaciones consecutivas del rango (la serie del capítulo 3)."""
    serie = servicio.serie_o_502(rango.desde, rango.hasta)
    if len(serie) < 2:
        raise HTTPException(status_code=422, detail=f"se necesitan al menos 2 observaciones; el rango tiene {len(serie)}")
    return serie.rendimientos(logaritmicos=log)`;

const CODIGO_SALUD = `"""¿El servicio está vivo? No consulta la fuente, así que va con async def (capítulo 5)."""
from fastapi import APIRouter

router = APIRouter(tags=["salud"])


@router.get("/health")
async def health() -> dict[str, str]:
    """Responde {"status": "ok"} si el proceso atiende peticiones."""
    return {"status": "ok"}`;

const CODIGO_APP = `"""trm-api organizado en routers (capítulo 6).

Se levanta desde la raíz del repositorio con:
    uvicorn app:app --app-dir src --reload

Este archivo solo arma la aplicación: las rutas viven en routers/ y lo que comparten, en servicio.py.
La documentación queda en /docs (Swagger UI), /redoc (Redoc) y /openapi.json (el esquema).
"""
from fastapi import FastAPI

from routers import exposiciones, salud, trm

app = FastAPI(
    title="trm-api",
    version="0.6.0",
    description="La TRM peso-dólar de datos.gov.co (conjunto 32sa-8pi3, CC BY-SA 4.0) y el VaR histórico "
    "de posiciones en dólares.",
)
app.include_router(salud.router)
app.include_router(trm.router)
app.include_router(exposiciones.router)`;

const CODIGO_RUTAS = `import comun  # trm-api cap-06, sin red
from fastapi.testclient import TestClient
from app import app

esquema = TestClient(app).get("/openapi.json").json()
for ruta, operaciones in esquema["paths"].items():
    for metodo, op in operaciones.items():
        print(f"{metodo.upper():6} {ruta:34} tags={op['tags']}  summary={op['summary']!r}")`;

const SALIDA_RUTAS = `GET    /health                            tags=['salud']  summary='Health'
GET    /trm                               tags=['trm']  summary='Trm'
GET    /trm/ultima                        tags=['trm']  summary='Trm Ultima'
GET    /trm/rendimientos                  tags=['trm']  summary='Trm Rendimientos'
GET    /exposiciones                      tags=['exposiciones']  summary='Listar'
POST   /exposiciones                      tags=['exposiciones']  summary='Crear'
GET    /exposiciones/{exposicion_id}      tags=['exposiciones']  summary='Obtener'
PUT    /exposiciones/{exposicion_id}      tags=['exposiciones']  summary='Reemplazar'
DELETE /exposiciones/{exposicion_id}      tags=['exposiciones']  summary='Borrar'
GET    /exposiciones/{exposicion_id}/var  tags=['exposiciones']  summary='Var Historico'`;

const CODIGO_IMPORT = `import comun  # cambia servicio.fuente por la muestra, como hacen las pruebas
import servicio
from fuentes import FuenteDatosGov

from servicio import fuente  # lo que haría un router: copiar el nombre

print("servicio.fuente:", type(servicio.fuente).__name__)
print("fuente copiada: ", type(fuente).__name__)

servicio.fuente = FuenteDatosGov()  # otra prueba vuelve a cambiarla
print("después del cambio, la copia sigue siendo:", type(fuente).__name__, "| ¿la misma?", fuente is servicio.fuente)`;

const SALIDA_IMPORT = `servicio.fuente: FuenteMuestra
fuente copiada:  FuenteMuestra
después del cambio, la copia sigue siendo: FuenteMuestra | ¿la misma? False`;

const CODIGO_CONTRATO = `import comun  # trm-api cap-06, sin red
from typing import Annotated

from fastapi import FastAPI, HTTPException, Query
from fastapi.testclient import TestClient
from app import app
from modelos import ObservacionTRM, RangoFechas

# Antes: las mismas dos rutas, sin responses= (como en cap-05)
antes = FastAPI()

@antes.get("/trm")
def trm(rango: Annotated[RangoFechas, Query()]) -> list[ObservacionTRM]:
    raise HTTPException(status_code=502, detail="la fuente no respondió")

@antes.get("/trm/ultima")
def trm_ultima() -> ObservacionTRM:
    raise HTTPException(status_code=404, detail="sin observaciones")

def codigos(aplicacion, ruta):
    op = TestClient(aplicacion).get("/openapi.json").json()["paths"][ruta]["get"]
    return {codigo: r["description"] for codigo, r in op["responses"].items()}

for ruta in ("/trm", "/trm/ultima"):
    print(ruta)
    print("  sin responses=:", sorted(codigos(antes, ruta)))
    print("  con responses=:", sorted(codigos(app, ruta)))

print()
print("descripciones:", codigos(app, "/trm/ultima"))
op = TestClient(app).get("/openapi.json").json()["paths"]["/trm/ultima"]["get"]
print("description:", op["description"])
print("el 404 apunta a:", op["responses"]["404"]["content"]["application/json"]["schema"])
print("200 apunta a:   ", op["responses"]["200"]["content"]["application/json"]["schema"])`;

const SALIDA_CONTRATO = `/trm
  sin responses=: ['200', '422']
  con responses=: ['200', '422', '502']
/trm/ultima
  sin responses=: ['200']
  con responses=: ['200', '404', '502']

descripciones: {'200': 'Successful Response', '502': 'La fuente de la TRM no respondió o mandó datos inválidos', '404': 'No hay observaciones en los últimos días'}
description: La observación más reciente de los últimos días.
el 404 apunta a: {'$ref': '#/components/schemas/Error'}
200 apunta a:    {'$ref': '#/components/schemas/ObservacionTRM'}`;

const CODIGO_DOCS = `import comun  # trm-api cap-06, sin red
import re
from fastapi.testclient import TestClient
from app import app

c = TestClient(app)
esquema = c.get("/openapi.json").json()
print("openapi:", esquema["openapi"], "| info:", esquema["info"])
print("modelos:", sorted(esquema["components"]["schemas"]))
for pagina in ("/docs", "/redoc"):
    html = c.get(pagina).text
    print(pagina, "lee:", re.findall(r"/openapi\\.json", html)[:1], "| carga:", re.findall(r"https://cdn[^\\"']+\\.js", html))`;

const SALIDA_DOCS = `openapi: 3.1.0 | info: {'title': 'trm-api', 'description': 'La TRM peso-dólar de datos.gov.co (conjunto 32sa-8pi3, CC BY-SA 4.0) y el VaR histórico de posiciones en dólares.', 'version': '0.6.0'}
modelos: ['Error', 'Exposicion', 'ExposicionNueva', 'HTTPValidationError', 'ObservacionTRM', 'VaRHistorico', 'ValidationError']
/docs lee: ['/openapi.json'] | carga: ['https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js']
/redoc lee: ['/openapi.json'] | carga: ['https://cdn.jsdelivr.net/npm/redoc@2/bundles/redoc.standalone.js']`;

const CODIGO_MODELOS = `class ExposicionNueva(BaseModel):
    """Lo que manda el cliente para crear o reemplazar una exposición (capítulo 6): sin id, que lo asigna el servidor."""

    nombre: Annotated[str, Field(min_length=1, max_length=80)]
    monto_usd: Annotated[float, Field(gt=0, allow_inf_nan=False)]


class Exposicion(ExposicionNueva):
    """Una posición en dólares, tal como el servicio la guarda y la devuelve."""

    id: int


class VaRHistorico(BaseModel):
    """El VaR histórico de una exposición, en pesos (capítulo 6; en el 7 pasa a un modelo anidado)."""

    exposicion_id: int
    nivel: float
    n_rendimientos: int
    trm: float  # la última TRM del rango: con ella se pasa la pérdida de dólares a pesos
    var_cop: float`;

const CODIGO_CRUD = `"""Las exposiciones: posiciones en dólares que el servicio guarda (capítulo 6).

Se guardan en un diccionario en memoria: al reiniciar el servicio se pierden. El capítulo 9 las lleva a
una base de datos.
"""
import itertools

from fastapi import APIRouter, HTTPException, Response

from modelos import Exposicion, ExposicionNueva
from servicio import Error, Respuestas

router = APIRouter(prefix="/exposiciones", tags=["exposiciones"])

NO_EXISTE: Respuestas = {404: {"model": Error, "description": "No hay una exposición con ese id"}}
NOMBRE_REPETIDO: Respuestas = {409: {"model": Error, "description": "Ya hay otra exposición con ese nombre"}}

_exposiciones: dict[int, Exposicion] = {}
_ids = itertools.count(1)  # un id borrado no se vuelve a usar


def _buscar(exposicion_id: int) -> Exposicion:
    if exposicion_id not in _exposiciones:
        raise HTTPException(status_code=404, detail=f"no hay una exposición con id {exposicion_id}")
    return _exposiciones[exposicion_id]


def _nombre_libre(nombre: str, salvo: int | None = None) -> None:
    if any(e.nombre == nombre and e.id != salvo for e in _exposiciones.values()):
        raise HTTPException(status_code=409, detail=f"ya hay una exposición llamada {nombre!r}")


@router.post("", status_code=201, responses=NOMBRE_REPETIDO)
def crear(nueva: ExposicionNueva, response: Response) -> Exposicion:
    """Crea una exposición. El id lo asigna el servidor, y la dirección del recurso nuevo va en Location."""
    _nombre_libre(nueva.nombre)
    exposicion = Exposicion(id=next(_ids), **nueva.model_dump())
    _exposiciones[exposicion.id] = exposicion
    response.headers["Location"] = f"{router.prefix}/{exposicion.id}"
    return exposicion


@router.get("")
def listar() -> list[Exposicion]:
    """Todas las exposiciones guardadas."""
    return list(_exposiciones.values())


@router.get("/{exposicion_id}", responses=NO_EXISTE)
def obtener(exposicion_id: int) -> Exposicion:
    """Una exposición por su id."""
    return _buscar(exposicion_id)


@router.put("/{exposicion_id}", responses=NO_EXISTE | NOMBRE_REPETIDO)
def reemplazar(exposicion_id: int, nueva: ExposicionNueva) -> Exposicion:
    """Reemplaza la exposición entera. Repetir la misma petición deja el mismo estado: PUT es idempotente."""
    _buscar(exposicion_id)
    _nombre_libre(nueva.nombre, salvo=exposicion_id)
    _exposiciones[exposicion_id] = Exposicion(id=exposicion_id, **nueva.model_dump())
    return _exposiciones[exposicion_id]


@router.delete("/{exposicion_id}", status_code=204, responses=NO_EXISTE)
def borrar(exposicion_id: int) -> None:
    """Borra la exposición. La respuesta 204 no lleva cuerpo."""
    _buscar(exposicion_id)
    del _exposiciones[exposicion_id]`;

const CODIGO_DEMO_CRUD = `import comun  # trm-api cap-06, sin red; las exposiciones empiezan vacías
from fastapi.testclient import TestClient
from app import app

c = TestClient(app)

def ver(etiqueta, r):
    cuerpo = r.text if r.content else "(sin cuerpo)"
    location = f"  Location: {r.headers['location']}" if "location" in r.headers else ""
    print(f"{etiqueta:44} {r.status_code}  {cuerpo}{location}")

exportacion = {"nombre": "exportación de café", "monto_usd": 120000}
ver("POST /exposiciones", c.post("/exposiciones", json=exportacion))
ver("POST con el mismo nombre", c.post("/exposiciones", json=exportacion))
ver("POST con id en el cuerpo", c.post("/exposiciones", json={"nombre": "deuda", "monto_usd": 50000, "id": 99}))
ver("POST con monto_usd = 0", c.post("/exposiciones", json={"nombre": "x", "monto_usd": 0}))
ver("GET /exposiciones/1", c.get("/exposiciones/1"))
ver("GET /exposiciones/9", c.get("/exposiciones/9"))
ver("GET /exposiciones/uno", c.get("/exposiciones/uno"))
nueva = {"nombre": "exportación de café", "monto_usd": 80000}
ver("PUT /exposiciones/1", c.put("/exposiciones/1", json=nueva))
ver("PUT /exposiciones/1 (otra vez)", c.put("/exposiciones/1", json=nueva))
ver("PUT /exposiciones/2 con el nombre de la 1", c.put("/exposiciones/2", json=nueva))
ver("DELETE /exposiciones/2", c.delete("/exposiciones/2"))
ver("DELETE /exposiciones/2 (otra vez)", c.delete("/exposiciones/2"))
ver("GET /exposiciones", c.get("/exposiciones"))`;

const SALIDA_DEMO_CRUD = `POST /exposiciones                           201  {"nombre":"exportación de café","monto_usd":120000.0,"id":1}  Location: /exposiciones/1
POST con el mismo nombre                     409  {"detail":"ya hay una exposición llamada 'exportación de café'"}
POST con id en el cuerpo                     201  {"nombre":"deuda","monto_usd":50000.0,"id":2}  Location: /exposiciones/2
POST con monto_usd = 0                       422  {"detail":[{"type":"greater_than","loc":["body","monto_usd"],"msg":"Input should be greater than 0","input":0,"ctx":{"gt":0.0}}]}
GET /exposiciones/1                          200  {"nombre":"exportación de café","monto_usd":120000.0,"id":1}
GET /exposiciones/9                          404  {"detail":"no hay una exposición con id 9"}
GET /exposiciones/uno                        422  {"detail":[{"type":"int_parsing","loc":["path","exposicion_id"],"msg":"Input should be a valid integer, unable to parse string as an integer","input":"uno"}]}
PUT /exposiciones/1                          200  {"nombre":"exportación de café","monto_usd":80000.0,"id":1}
PUT /exposiciones/1 (otra vez)               200  {"nombre":"exportación de café","monto_usd":80000.0,"id":1}
PUT /exposiciones/2 con el nombre de la 1    409  {"detail":"ya hay una exposición llamada 'exportación de café'"}
DELETE /exposiciones/2                       204  (sin cuerpo)
DELETE /exposiciones/2 (otra vez)            404  {"detail":"no hay una exposición con id 2"}
GET /exposiciones                            200  [{"nombre":"exportación de café","monto_usd":80000.0,"id":1}]`;

const CODIGO_CUANTIL = `import comun  # trm-api cap-06, sin red
import numpy as np
from fuentes import construir_serie, FuenteMuestra
from datetime import date

serie = construir_serie(FuenteMuestra(comun.NOVIEMBRE), date(2026, 11, 1), date(2026, 11, 30))
r = np.sort(serie.rendimientos())
print(len(r), "rendimientos; los tres peores:", [f"{x:.4%}" for x in r[:3]])

h = (len(r) - 1) * 0.05  # posición del cuantil del 5 % en la lista ordenada (desde 0)
print(f"posición (n - 1) · 0,05 = {h:.2f}: entre el peor (0) y el segundo (1)")
a, b = r[int(h)], r[int(h) + 1]
print(f"a mano:      {a + (h - int(h)) * (b - a):.6f}")
print(f"np.quantile: {np.quantile(r, 0.05):.6f}")`;

const SALIDA_CUANTIL = `16 rendimientos; los tres peores: ['-3.6473%', '-0.4451%', '-0.2156%']
posición (n - 1) · 0,05 = 0.75: entre el peor (0) y el segundo (1)
a mano:      -0.012456
np.quantile: -0.012456`;

const CODIGO_VAR = `import comun  # trm-api cap-06, sin red
import servicio
from fastapi.testclient import TestClient
from app import app
from fuentes import FuenteMuestra

c = TestClient(app)
c.post("/exposiciones", json={"nombre": "exportación de café", "monto_usd": 120000})

print("Muestra de noviembre (17 observaciones)")
for nivel in (0.95, 0.99):
    r = c.get("/exposiciones/1/var", params={"desde": "2026-11-01", "hasta": "2026-11-30", "nivel": nivel})
    print(" ", r.status_code, r.json())

servicio.fuente = FuenteMuestra(comun.ENERO_A_NOVIEMBRE)
print("Muestra de enero a noviembre (214 observaciones)")
for nivel in (0.95, 0.99):
    r = c.get("/exposiciones/1/var", params={"desde": "2026-01-01", "hasta": "2026-11-30", "nivel": nivel})
    print(" ", r.status_code, r.json())

r = c.get("/exposiciones/1/var", params={"desde": "2026-01-01", "hasta": "2026-11-30", "nivel": 1.2})
print("nivel=1.2:", r.status_code, r.json()["detail"][0]["msg"])`;

const SALIDA_VAR = `Muestra de noviembre (17 observaciones)
  200 {'exposicion_id': 1, 'nivel': 0.95, 'n_rendimientos': 16, 'trm': 3498.46, 'var_cop': 5229287.13}
  200 {'exposicion_id': 1, 'nivel': 0.99, 'n_rendimientos': 16, 'trm': 3498.46, 'var_cop': 13295444.04}
Muestra de enero a noviembre (214 observaciones)
  200 {'exposicion_id': 1, 'nivel': 0.95, 'n_rendimientos': 213, 'trm': 3498.46, 'var_cop': 5787846.92}
  200 {'exposicion_id': 1, 'nivel': 0.99, 'n_rendimientos': 213, 'trm': 3498.46, 'var_cop': 9479591.39}
nivel=1.2: 422 Input should be less than 1`;

const CODIGO_FIGURA = `"""Escribe rendimientos.json: los rendimientos de las dos muestras, en porcentaje, para la figura 3."""
import comun  # trm-api cap-06, sin red
import json
from datetime import date
import numpy as np
from fuentes import construir_serie, FuenteMuestra

def rend(ruta, desde):
    return construir_serie(FuenteMuestra(ruta), desde, date(2026, 11, 30)).rendimientos()

datos = {"noviembre": rend(comun.NOVIEMBRE, date(2026, 11, 1)),
         "enero_a_noviembre": rend(comun.ENERO_A_NOVIEMBRE, date(2026, 1, 1))}
salida = {k: {"r": [round(100 * x, 4) for x in v], "q05": round(100 * float(np.quantile(v, 0.05)), 4)} for k, v in datos.items()}
(comun.AQUI / "rendimientos.json").write_text(json.dumps(salida), encoding="utf-8")
for k, v in datos.items():
    peores = sorted(v)[:3]
    print(f"{k}: n={len(v)}, cuantil 5 % = {np.quantile(v, 0.05):.4%}, peores = {[f'{x:.2%}' for x in peores]}")`;

const SALIDA_FIGURA = `noviembre: n=16, cuantil 5 % = -1.2456%, peores = ['-3.65%', '-0.45%', '-0.22%']
enero_a_noviembre: n=213, cuantil 5 % = -1.3787%, peores = ['-3.65%', '-3.21%', '-2.30%']`;

const RENDIMIENTOS = {"noviembre": {"r": [1.6525, -0.4451, 0.2195, 0.2964, 0.9899, 0.8315, 0.1468, 0.4479, -0.2156, 0.5261, 2.6493, 1.371, 1.271, 2.4561, 1.0818, -3.6473], "q05": -1.2456}, "enero_a_noviembre": {"r": [0.8967, -0.5471, -1.0549, 0.4978, -0.3777, -0.4707, -1.4487, -0.2206, 0.8799, 0.3452, -0.4616, -0.3752, -1.058, 0.208, 1.0484, 0.0699, -0.3431, -0.1277, 0.2507, -1.1527, -0.1698, 0.6331, 1.2845, -0.5837, -0.4986, 0.2139, 0.3088, -0.1425, -0.3516, 0.3113, 0.1351, 0.7225, -0.1185, 0.1631, 0.1601, 0.0111, 1.1364, 0.5478, 0.0645, 0.7671, -1.2173, 0.4406, 0.7328, -1.336, -0.917, -0.6099, 0.3414, -0.4035, 0.1728, -0.0523, 0.3848, -0.3156, 0.3355, -0.1134, -0.3299, -0.3571, -0.1741, 0.0292, -0.2687, 0.4292, -0.3101, 0.376, -1.0212, 0.0632, -0.314, -0.6441, -0.8115, 0.681, 0.3305, -0.6075, -0.5522, 0.077, -0.2005, -0.2314, -0.2654, 1.1827, 1.1296, -0.3275, 0.4321, 1.9263, 0.4248, -0.4536, 0.616, 0.4781, 0.3176, 0.4275, 0.5256, -0.269, 0.3192, 0.0024, -1.7483, -0.7806, -0.927, -0.616, -0.354, 0.4133, 0.8657, -3.2057, 0.0494, 0.3046, -0.2108, 0.6387, -0.1848, -0.4007, -1.5018, -1.0764, -1.3997, 0.3747, 0.5704, -1.5433, 0.5816, 0.0692, 0.1572, 0.2877, -0.0801, -1.0893, -1.3378, -0.6817, 0.4723, -0.453, 0.1244, -1.0262, -1.7096, 0.0997, -0.5596, -0.3865, 1.278, -0.7476, -0.9675, 0.3882, -0.2718, -0.1483, 0.0022, 0.0097, -2.3006, 0.3742, 2.7448, -0.8027, -0.7836, -0.691, -1.0122, -0.1408, 0.0708, 0.1354, 0.0365, -0.9544, -1.4622, 0.3105, -0.4845, 0.2753, 0.8232, 1.1867, 0.8351, 1.8608, 0.3491, -0.9325, -1.3646, 0.0258, -0.4864, -0.3074, -0.5452, 0.049, -0.9265, 1.2053, -0.2846, 0.9034, 0.7438, 1.3069, -0.0122, 0.5052, 1.7369, 1.9979, -0.6833, 1.2934, -0.2508, -0.8497, -0.1542, -1.0352, -1.9462, 0.1941, 0.7111, -0.6215, -0.7553, -0.3976, 0.5, -0.8503, 0.1328, -0.578, 0.2357, 0.8759, -0.2024, -0.8345, -0.0155, -0.3141, 0.4552, 0.1442, 0.5078, 1.6525, -0.4451, 0.2195, 0.2964, 0.9899, 0.8315, 0.1468, 0.4479, -0.2156, 0.5261, 2.6493, 1.371, 1.271, 2.4561, 1.0818, -3.6473], "q05": -1.3787}};

const CODIGO_PREFIJO = `from fastapi import APIRouter, FastAPI
from fastapi.testclient import TestClient

# Versión A: el prefijo y la etiqueta en el router
a = APIRouter(prefix="/exposiciones", tags=["exposiciones"])

@a.get("/{exposicion_id}")
def obtener_a(exposicion_id: int) -> dict[str, int]:
    return {"id": exposicion_id}

app_a = FastAPI()
app_a.include_router(a)

# Versión B: el router sin nada; el prefijo y la etiqueta al incluirlo
b = APIRouter()

@b.get("/{exposicion_id}")
def obtener_b(exposicion_id: int) -> dict[str, int]:
    return {"id": exposicion_id}

app_b = FastAPI()
app_b.include_router(b, prefix="/exposiciones", tags=["exposiciones"])

for nombre, app in (("A", app_a), ("B", app_b)):
    c = TestClient(app)
    rutas = {ruta: op["get"]["tags"] for ruta, op in c.get("/openapi.json").json()["paths"].items()}
    print(nombre, rutas, c.get("/exposiciones/7").json())`;

const SALIDA_PREFIJO = `A {'/exposiciones/{exposicion_id}': ['exposiciones']} {'id': 7}
B {'/exposiciones/{exposicion_id}': ['exposiciones']} {'id': 7}`;

/* ------------------------------------------------------------ Figuras */

/* El árbol de src/ en cap-06 y qué importa a qué. Las flechas van del que
   importa al importado. */
const DeArchivoAPaquete = () => (
    <figure className="my-8">
        <div className="overflow-x-auto"><svg viewBox="0 0 680 290" className="w-full h-auto" style={{ minWidth: 560 }} role="img"
            aria-label="A la izquierda, el árbol de src en cap-06: app.py, servicio.py, modelos.py, y la carpeta routers con __init__.py, salud.py, trm.py y exposiciones.py. A la derecha, las importaciones: app.py importa los tres routers; trm.py y exposiciones.py importan servicio y modelos; servicio.py importa fuentes y serie, que vienen de los capítulos 3 y 4.">
            <defs>
                <marker id="flecha-m6" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
                    <path d="M0,0 L10,5 L0,10 z" fill="#3D008D" />
                </marker>
            </defs>
            <text x="10" y="22" fontSize="12" fontWeight="700" fill="#3D008D">src/ en cap-06</text>
            <g fontFamily="monospace" fontSize="11.5" fill="#1E293B">
                <text x="14" y="50">src/</text>
                <text x="28" y="72">├── app.py</text>
                <text x="28" y="94">├── servicio.py</text>
                <text x="28" y="116">├── modelos.py</text>
                <text x="28" y="138">├── serie.py, fuentes.py, …</text>
                <text x="28" y="160">└── routers/</text>
                <text x="52" y="182">├── __init__.py</text>
                <text x="52" y="204">├── salud.py</text>
                <text x="52" y="226">├── trm.py</text>
                <text x="52" y="248">└── exposiciones.py</text>
            </g>

            <text x="300" y="22" fontSize="12" fontWeight="700" fill="#3D008D">Quién importa a quién</text>
            <rect x="420" y="36" width="120" height="30" rx="7" fill="#EDE9FE" stroke="#3D008D" />
            <text x="480" y="56" fontSize="11" textAnchor="middle" fontFamily="monospace">app.py</text>

            <rect x="300" y="110" width="100" height="30" rx="7" fill="#F3F4F6" stroke="#6b7280" />
            <text x="350" y="130" fontSize="11" textAnchor="middle" fontFamily="monospace">salud.py</text>
            <rect x="430" y="110" width="100" height="30" rx="7" fill="#F3F4F6" stroke="#6b7280" />
            <text x="480" y="130" fontSize="11" textAnchor="middle" fontFamily="monospace">trm.py</text>
            <rect x="560" y="110" width="112" height="30" rx="7" fill="#F3F4F6" stroke="#6b7280" />
            <text x="616" y="130" fontSize="11" textAnchor="middle" fontFamily="monospace">exposiciones.py</text>
            <line x1="460" y1="66" x2="360" y2="108" stroke="#3D008D" strokeWidth="1.5" markerEnd="url(#flecha-m6)" />
            <line x1="480" y1="66" x2="480" y2="108" stroke="#3D008D" strokeWidth="1.5" markerEnd="url(#flecha-m6)" />
            <line x1="500" y1="66" x2="600" y2="108" stroke="#3D008D" strokeWidth="1.5" markerEnd="url(#flecha-m6)" />

            <rect x="420" y="190" width="120" height="30" rx="7" fill="#FCE7F3" stroke="#ED1E79" />
            <text x="480" y="210" fontSize="11" textAnchor="middle" fontFamily="monospace">servicio.py</text>
            <rect x="570" y="190" width="100" height="30" rx="7" fill="#FCE7F3" stroke="#ED1E79" />
            <text x="620" y="210" fontSize="11" textAnchor="middle" fontFamily="monospace">modelos.py</text>
            <line x1="480" y1="140" x2="480" y2="188" stroke="#ED1E79" strokeWidth="1.5" markerEnd="url(#flecha-m6)" />
            <line x1="600" y1="140" x2="505" y2="188" stroke="#ED1E79" strokeWidth="1.5" markerEnd="url(#flecha-m6)" />
            <line x1="500" y1="140" x2="600" y2="188" stroke="#ED1E79" strokeWidth="1.5" markerEnd="url(#flecha-m6)" />
            <line x1="625" y1="140" x2="625" y2="188" stroke="#ED1E79" strokeWidth="1.5" markerEnd="url(#flecha-m6)" />

            <rect x="400" y="250" width="160" height="30" rx="7" fill="#FFFFFF" stroke="#9CA3AF" strokeDasharray="4 3" />
            <text x="480" y="270" fontSize="10.5" textAnchor="middle">fuentes.py y serie.py (sem. 3 y 4)</text>
            <line x1="480" y1="220" x2="480" y2="248" stroke="#9CA3AF" strokeWidth="1.5" markerEnd="url(#flecha-m6)" />
        </svg></div>
        <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 1. De un archivo a un paquete: cada router es un módulo de <code>routers/</code>, y lo que comparten vive en <code>servicio.py</code>. Las flechas van del módulo que importa al importado.</figcaption>
        <Fuente propia>a partir de los <code>import</code> de <code>src/</code> en <code>trm-api</code>, etiqueta <code>cap-06</code></Fuente>
    </figure>
);

/* Anatomía de una ruta: cada parte de la declaración y a dónde va a dar en
   /openapi.json. Los valores de la derecha son los de demo_contrato.py. */
const DeLaFirmaAlEsquema = () => {
    const filas = [
        ['router = APIRouter(prefix="/trm", …)', 'el camino empieza con /trm', '"/trm/ultima"'],
        ['tags=["trm"]  (en el router)', 'el grupo en /docs y en /redoc', '"tags": ["trm"]'],
        ['responses=FALLA_FUENTE  (en el router)', 'el 502, en todas las rutas del router', '"502": {… Error …}'],
        ['@router.get("/ultima", responses={404: …})', 'el 404, solo en esta ruta', '"404": {… Error …}'],
        ['def trm_ultima()', 'el resumen, sacado del nombre', '"summary": "Trm Ultima"'],
        ['-> ObservacionTRM', 'lo que devuelve el 200 (y lo que se filtra)', '"200": {… ObservacionTRM …}'],
        ['"""La observación más reciente…"""', 'la descripción de la ruta', '"description": "La observación…"'],
    ];
    return (
        <figure className="my-8">
            <div className="overflow-x-auto">
                {/* fuente-ok: es la figura 2; su <Fuente> va al pie, después del figcaption */}
                <table className="text-sm" style={{ minWidth: 560 }}>
                    <thead><tr><th>En el código</th><th>Qué declara</th><th>En <code>/openapi.json</code></th></tr></thead>
                    <tbody>
                        {filas.map(([codigo, que, esquema], i) => (
                            <tr key={i}><td><code>{codigo}</code></td><td>{que}</td><td><code>{esquema}</code></td></tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 2. La anatomía de <code>GET /trm/ultima</code>: cada parte de la declaración y su lugar en el esquema. Swagger UI (<code>/docs</code>) y Redoc (<code>/redoc</code>) dibujan esa misma entrada.</figcaption>
            <Fuente propia>a partir de <code>src/routers/trm.py</code> y de la ejecución de <code>demo_contrato.py</code></Fuente>
        </figure>
    );
};

/* Los rendimientos de las dos muestras y su cuantil del 5 % (datos_figura.py). */
const RendimientosVaR = () => {
    const series = [
        { clave: 'enero_a_noviembre', nombre: 'enero a noviembre (213)', color: '#3D008D' },
        { clave: 'noviembre', nombre: 'noviembre (16)', color: '#ED1E79' },
    ];
    usePlotly('chart-m6-var',
        () => series.map(s => ({
            type: 'histogram', name: s.nombre, x: RENDIMIENTOS[s.clave].r, histnorm: 'probability',
            xbins: { start: -4, end: 3, size: 0.25 }, opacity: 0.6, marker: { color: s.color },
            hovertemplate: '%{x} %: %{y:.1%} de los rendimientos<extra>' + s.nombre + '</extra>',
        })),
        () => ({
            barmode: 'overlay',
            xaxis: { title: { text: 'Rendimiento (%)' }, zeroline: true, automargin: true },
            yaxis: { title: { text: 'Proporción' }, tickformat: '.0%', automargin: true },
            shapes: series.map(s => ({ type: 'line', x0: RENDIMIENTOS[s.clave].q05, x1: RENDIMIENTOS[s.clave].q05, y0: 0, y1: 1, yref: 'paper', line: { color: s.color, width: 2, dash: 'dash' } })),
            legend: { orientation: 'h', x: 0, y: -0.25, yanchor: 'top' },
            font: { family: 'Montserrat, Helvetica Neue, Arial, sans-serif', size: 12, color: '#1E293B' },
            margin: { l: 60, r: 20, t: 30, b: 90 },
            paper_bgcolor: 'rgba(0,0,0,0)',
            plot_bgcolor: 'rgba(0,0,0,0)'
        }), []);
    return (
        <ChartFrame
            id="chart-m6-var"
            height="chart-h-320"
            descripcion="Dos histogramas superpuestos de los rendimientos de la TRM: 213 de enero a noviembre de 2026 y 16 de noviembre. Las líneas punteadas marcan el cuantil del 5 %: −1,38 % con la muestra larga y −1,25 % con la de noviembre. El rendimiento más bajo de las dos, −3,65 %, es el del 28 de noviembre."
            fuente={<Fuente propia>a partir de la ejecución de <code>datos_figura.py</code> sobre las dos muestras congeladas de <Cita k='sfc-trm-datos' loc='conjunto 32sa-8pi3' narrativa /></Fuente>}
            caption="Figura 3. Los rendimientos de la TRM en las dos muestras. Las líneas punteadas son el cuantil del 5 % de cada una: con 16 datos, ese cuantil queda entre el peor y el segundo peor día." />
    );
};

/* ------------------------------------------------------------ 1. Antes de empezar */

const AperturaSection = () => (
    <div className="prose-lp">
        <Motivacion gancho="Cuatro rutas en un archivo; la semana que viene, diez">
            <p>La semana pasada, <code>trm-api</code> se volvió un servicio: <code>src/app.py</code> tiene cuatro rutas, la fuente, el día de hoy y el 502, todo en un mismo archivo. Funciona, pero cada ruta nueva lo hace más largo, y el contrato que escribiste en el README todavía no está en el código: si abres <code>/docs</code>, el 404 y el 502 no aparecen.</p>
            <p>Esta semana el servicio se ordena: las rutas pasan a <strong>routers</strong>, uno por recurso, y cada ruta declara qué devuelve y con qué códigos, para que la documentación diga la verdad. Con eso en su sitio, <code>trm-api</code> gana su primer recurso propio: las <strong>exposiciones</strong>, posiciones en dólares que el servicio guarda y de las que calcula el VaR histórico.</p>
        </Motivacion>

        <h3>Cómo se usa este material</h3>
        <p>Semana 6 · sesión de 4 horas. Lleva el repositorio de tu proyecto y el de <code>trm-api</code> en la etiqueta <code>cap-06</code>.</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Momento</th><th>Qué se hace</th></tr></thead>
                <tbody>
                    <tr><td>Teoría</td><td><ul>
                        <li>Routers y organización modular (sección 2)</li>
                        <li>El contrato en la firma: tipos, códigos y errores documentados (sección 3)</li>
                        <li>OpenAPI, Swagger UI y Redoc: tres vistas del mismo esquema (sección 4)</li>
                    </ul></td></tr>
                    <tr><td>Práctica</td><td><ul>
                        <li>Organizar en routers el servicio de la semana 5 (sección 2)</li>
                        <li>El CRUD de exposiciones (sección 5) y el VaR histórico (sección 6)</li>
                    </ul></td></tr>
                    <tr><td>Trabajo autónomo</td><td><ul>
                        <li>Tu proyecto en routers, con sus errores documentados y probados (sección 7)</li>
                    </ul></td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>según el syllabus del curso (semana 6)</Fuente>

        <Box type="info" label="Lo que ya viste en la semana 5">
            <p className="mb-0">WSGI y ASGI, Flask frente a FastAPI, y cuándo una ruta va con <code>def</code> o con <code>async def</code> están en el capítulo 5, con mediciones. Aquí no se repiten: las rutas de <code>cap-06</code> siguen la misma regla (<code>def</code> las que consultan la fuente, <code>async def</code> la de <code>/health</code>).</p>
        </Box>

        <Box type="info" label="Lo que entregas esta semana">
            <p className="mb-0">Dos cosas, en el repositorio de siempre. El <strong>reto</strong> de la sección 6: la ruta del VaR histórico, con sus pruebas. Y el <strong>trabajo autónomo</strong> de la sección 7: tu proyecto organizado en routers, con los códigos de error de cada ruta documentados en <code>/docs</code> y provocados en las pruebas. <code>trm-api</code> en <code>cap-06</code> agrega <code>numpy==2.5.5</code> a <code>requirements.txt</code>.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 2. De un archivo a un paquete */

const PaqueteSection = () => (
    <div className="prose-lp">
        <p>Casi nunca una aplicación o una API web cabe en un solo archivo, y FastAPI trae una herramienta para repartirla: <code>APIRouter</code>. Si vienes de Flask, es el equivalente de sus <em>Blueprints</em> <Cita k='fastapi-doc-bigger-apps' loc='introducción' />.</p>

        <h3><code>APIRouter</code>: una aplicación en miniatura</h3>
        <p>Un <code>APIRouter</code> se crea y se usa como <code>FastAPI</code>: se le declaran rutas con los mismos decoradores y admite las mismas opciones. La documentación lo describe como una clase «FastAPI en miniatura» <Cita k='fastapi-doc-bigger-apps' loc='«Path operations with APIRouter»' />. Este es el router de la TRM en <code>cap-06</code>, con las tres rutas que en la semana 5 vivían en <code>app.py</code>:</p>
        <CodeBlock title="src/routers/trm.py (trm-api, cap-06)" lang="python" code={CODIGO_TRM} />
        <ul>
            <li><strong><code>prefix="/trm"</code></strong> se antepone a todas las rutas del router: <code>@router.get("/ultima")</code> atiende <code>/trm/ultima</code>. Como cada ruta empieza con <code>/</code>, o va vacía, el prefijo no termina en <code>/</code> <Cita k='fastapi-doc-bigger-apps' loc='«Another module with APIRouter»' />. La primera es la vacía, <code>""</code>: así atiende <code>/trm</code> a secas.</li>
            <li><strong><code>tags</code> y <code>responses</code></strong> declarados en el router se aplican a todas sus rutas <Cita k='fastapi-doc-bigger-apps' loc='«Another module with APIRouter»' />. Lo de <code>responses</code> es la sección 3.</li>
            <li><strong>Las rutas no cambian por dentro.</strong> Solo leen la fuente y el día de hoy de otro módulo, <code>servicio</code>. Esa es la parte delicada de esta sección.</li>
        </ul>
        <p>El de salud es el más corto: sin prefijo, porque <code>/health</code> no pertenece a ningún recurso.</p>
        <CodeBlock title="src/routers/salud.py (trm-api, cap-06)" lang="python" code={CODIGO_SALUD} />

        <h3><code>app.py</code> solo arma la aplicación</h3>
        <p><code>app.include_router()</code> agrega a la aplicación principal todas las rutas de un router <Cita k='fastapi-doc-bigger-apps' loc='«Include the APIRouters for users and items»' />. Con eso, <code>app.py</code> queda en lo mínimo:</p>
        <CodeBlock title="src/app.py (trm-api, cap-06)" lang="python" code={CODIGO_APP} />
        <p>Se levanta igual que en la semana 5, desde la raíz del repositorio: <code>uvicorn app:app --app-dir src --reload</code>. La carpeta <code>routers/</code> lleva un <code>__init__.py</code> para que Python la trate como un paquete, y por eso <code>from routers import trm</code> funciona <Cita k='fastapi-doc-bigger-apps' loc='«An example file structure»' />. Las rutas que quedaron registradas:</p>
        <CodeBlock title="demo_rutas.py" lang="python" code={CODIGO_RUTAS} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_RUTAS} />) }]} />
        <p>Las mismas cuatro rutas de la semana 5, más las seis de exposiciones (sección 5), cada una con la etiqueta de su router. El <code>summary</code> lo arma FastAPI con el nombre de la función: <code>trm_ultima</code> se vuelve <code>"Trm Ultima"</code>.</p>

        <DeArchivoAPaquete />

        <Comparador
            titulo="¿El prefijo en el router o al incluirlo?"
            enunciado={<>La documentación de FastAPI muestra las dos formas: el prefijo y las etiquetas en el <code>APIRouter</code>, o en <code>include_router</code>, sin tocar el router <Cita k='fastapi-doc-bigger-apps' loc='«Another module with APIRouter» e «Include an APIRouter with a custom prefix, tags, responses, and dependencies»' />. Compara las dos versiones.</>}
            lang="python"
            a={{ etiqueta: 'Versión A', codigo: `router = APIRouter(prefix="/exposiciones", tags=["exposiciones"])

@router.get("/{exposicion_id}")
def obtener(exposicion_id: int) -> dict[str, int]:
    return {"id": exposicion_id}

app.include_router(router)` }}
            b={{ etiqueta: 'Versión B', codigo: `router = APIRouter()

@router.get("/{exposicion_id}")
def obtener(exposicion_id: int) -> dict[str, int]:
    return {"id": exposicion_id}

app.include_router(router, prefix="/exposiciones",
                   tags=["exposiciones"])` }}
            pregunta="¿Qué cambia entre las dos versiones para quien usa la API?"
            opciones={[
                { texto: 'Nada: la ruta, la etiqueta y la respuesta son las mismas', correcta: true, justificacion: 'Las dos publican /exposiciones/{exposicion_id} con la etiqueta exposiciones, y GET /exposiciones/7 responde {"id": 7} en las dos (se ejecutó: demo_prefijo.py, abajo). La diferencia es de dónde vive la decisión: en A, en el router; en B, en quien lo incluye, que sirve cuando el router se comparte entre proyectos.' },
                { texto: 'En B la ruta queda en /{exposicion_id}, sin el prefijo', correcta: false },
                { texto: 'En B la etiqueta no llega a /docs porque falta en el router', correcta: false },
                { texto: 'En A la ruta queda dos veces, con prefijo y sin él', correcta: false },
            ]}
        />
        <Accordion items={[{ titulo: 'Comprobarlo: demo_prefijo.py', contenido: (<><CodeBlock title="demo_prefijo.py" lang="python" code={CODIGO_PREFIJO} /><CodeBlock lang="text" code={SALIDA_PREFIJO} /></>) }]} />
        <p>En <code>trm-api</code>, cada router lleva su prefijo: así, quien abre <code>routers/exposiciones.py</code> ve el camino completo sin ir a buscar a <code>app.py</code>.</p>

        <h3>Por qué la fuente se mudó a <code>servicio.py</code></h3>
        <p>En la semana 5, la fuente era una variable de <code>app.py</code>, y las pruebas la cambiaban por la muestra de noviembre para no usar la red. Al mover las rutas a <code>routers/trm.py</code>, esa variable tiene que vivir en algún lado que los tres routers puedan leer, y que las pruebas puedan cambiar. Ese lado es <code>servicio.py</code>, con el día de hoy y el 502:</p>
        <CodeBlock title="src/servicio.py (trm-api, cap-06)" lang="python" code={CODIGO_SERVICIO} />
        <p>Fíjate en cómo la leen los routers: <code>servicio.fuente</code>, con el nombre del módulo delante, y no <code>from servicio import fuente</code>. Parece un detalle de estilo, pero no lo es:</p>
        <CodeBlock title="demo_import.py" lang="python" code={CODIGO_IMPORT} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_IMPORT} />) }]} />
        <p><code>from servicio import fuente</code> crea en el módulo que importa un nombre nuevo, <code>fuente</code>, que apunta al objeto que había en ese momento. Cuando después alguien cambia <code>servicio.fuente</code>, el módulo <code>servicio</code> apunta a otro objeto, pero la copia sigue apuntando al viejo. <code>servicio.fuente</code>, en cambio, se busca cada vez que se ejecuta la línea.</p>

        <DetectaError
            titulo="La prueba que usa la red"
            enunciado={<>Una compañera movió las rutas a <code>routers/trm.py</code> así, y dejó en <code>tests/conftest.py</code> el <code>monkeypatch.setattr(servicio, "fuente", FuenteMuestra(NOVIEMBRE))</code> de <code>cap-06</code>. Con internet, <code>test_trm_devuelve_observaciones</code> pasa, pero las dos pruebas del 502 fallan: reciben un 200. <strong>¿Qué línea causa el problema?</strong></>}
            lang="python"
            lineas={[
                'from fastapi import APIRouter',
                'from fuentes import construir_serie',
                'from servicio import fuente',
                'from modelos import ObservacionTRM, RangoFechas',
                '',
                'router = APIRouter(prefix="/trm", tags=["trm"])',
                '',
                '@router.get("")',
                'def trm(rango: Annotated[RangoFechas, Query()]) -> list[ObservacionTRM]:',
                '    return list(construir_serie(fuente, rango.desde, rango.hasta))',
            ]}
            lineaCorrecta={3}
            tipos={[
                'Error de importación: servicio no existe todavía cuando se carga el router.',
                'Error de concurrencia: la ruta bloquea el bucle porque la fuente espera.',
                'Error de nombres: la copia de fuente no ve el cambio que hace la prueba.',
                'Error de validación: RangoFechas no acepta las fechas de la muestra.',
            ]}
            tipoCorrecto={2}
            consecuencias={[
                'La aplicación no arranca: Python lanza ImportError al cargar el router.',
                'Las pruebas devuelven 422 porque las fechas de la muestra no son válidas.',
                'Todas las rutas se vuelven lentas, también /health, porque el bucle se detiene.',
                'Las pruebas consultan datos.gov.co: pasan solo con red y no prueban el 502.',
            ]}
            consecuenciaCorrecta={3}
            explicacion={<>Al cargar el router, <code>from servicio import fuente</code> copia a <code>routers/trm.py</code> el objeto que había: <code>FuenteDatosGov()</code>. La prueba cambia después <code>servicio.fuente</code>, pero la ruta usa su copia, así que sigue consultando la API real. La prueba de <code>/trm</code> pasa porque datos.gov.co devuelve los mismos datos que la muestra; las del 502 fallan porque la fuente caída nunca llega a la ruta. Se comprobó con la red bloqueada: esas tres pruebas intentan salir a internet.</>}
            impacto={<>Una prueba que pasa usando la red no prueba lo que crees: deja de pasar el día que datos.gov.co no responde, y nunca prueba el 502. La regla de <code>trm-api</code>: <code>import servicio</code> y <code>servicio.fuente</code>. En la semana 8, <code>Depends</code> resuelve esto de otra forma.</>}
        />

        <TablaTraza
            titulo="Traza: GET /trm/ultima"
            enunciado={<>Con la muestra de noviembre como fuente y hoy en 30 de noviembre de 2026, sigue la petición por los módulos de <code>cap-06</code>. Completa qué módulo hace cada paso.</>}
            columnas={[
                { clave: 'paso', titulo: 'Paso' },
                { clave: 'que', titulo: 'Qué pasa' },
                { clave: 'donde', titulo: 'En qué módulo' },
            ]}
            ocultas={['donde']}
            filas={[
                { paso: 1, que: 'La aplicación busca quién atiende /trm/ultima', donde: 'app.py, que incluyó el router de la TRM' },
                { paso: 2, que: 'Se ejecuta trm_ultima()', donde: 'routers/trm.py' },
                { paso: 3, que: 'Se calcula el rango: del 15 al 30 de noviembre', donde: 'servicio.py (hoy y DIAS_ATRAS)' },
                { paso: 4, que: 'Se arma la serie o se responde 502', donde: 'servicio.py (serie_o_502), con fuentes.py y serie.py' },
                { paso: 5, que: 'Se devuelve la última ObservacionTRM', donde: 'routers/trm.py, y FastAPI la filtra con el tipo de retorno' },
            ]}
            pista="El router no sabe qué día es ni de dónde vienen los datos: todo eso lo pregunta a servicio."
        />
    </div>
);

/* ------------------------------------------------------------ 3. El contrato en la firma */

const ContratoSection = () => (
    <div className="prose-lp">
        <p>En la semana 5 escribiste el contrato de tu API en el README: qué recibe cada ruta, qué devuelve y con qué códigos. FastAPI puede leer casi todo eso del código, si lo declaras en el lugar correcto. Son tres cosas: el tipo de retorno, el código de éxito y las demás respuestas.</p>

        <h3>El tipo de retorno</h3>
        <p><code>def trm_ultima() -&gt; ObservacionTRM</code> no es un adorno. FastAPI usa el tipo de retorno para validar lo que devuelve la ruta, para poner su esquema JSON en la documentación y, sobre todo, para limitar y filtrar la salida a lo que ese tipo declara <Cita k='fastapi-doc-response-model' loc='«Response Model - Return Type»' />. Si la función devuelve algo que no cumple el tipo, el cliente no recibe datos incorrectos: recibe un error del servidor, porque el que está mal es tu código <Cita k='fastapi-doc-response-model' loc='«Response Model - Return Type»' />.</p>
        <p>También puedes declararlo con <code>response_model=</code> en el decorador; si pones las dos cosas, manda <code>response_model</code> <Cita k='fastapi-doc-response-model' loc='«response_model Priority»' />. <code>trm-api</code> usa el tipo de retorno, que además revisa <code>mypy</code>.</p>

        <h3>El código de éxito</h3>
        <p>Por defecto, una ruta responde 200. Para otro código, se declara <code>status_code</code> en el decorador: FastAPI lo usa en la respuesta y lo documenta en el esquema <Cita k='fastapi-doc-status-code' loc='introducción' />. Lo vas a usar en la sección 5, con el 201 de crear y el 204 de borrar.</p>

        <h3>Las demás respuestas: <code>responses=</code></h3>
        <Ejercicio tipo="E2"><MCQ
            pregunta={<>La ruta <code>/trm/ultima</code> de la semana 5 lanza un 404 con <code>HTTPException</code> cuando no hay observaciones, y no recibe parámetros. Antes de abrir la salida de abajo: ¿qué códigos lista <code>/openapi.json</code> para esa ruta?</>}
            opciones={[
                { texto: 'Solo el 200: lo que lanzas con HTTPException no se documenta', correcta: true, justificacion: 'FastAPI documenta lo que puede ver en la declaración: el 200 (por el tipo de retorno) y el 422 cuando hay parámetros que validar. /trm/ultima no tiene parámetros, así que ni el 422 aparece. El 404 lo lanza el cuerpo de la función, y FastAPI no lee el cuerpo para escribir el esquema.' },
                { texto: 'El 200 y el 404, porque FastAPI encuentra el HTTPException', correcta: false },
                { texto: 'El 200 y el 422, que FastAPI agrega a todas las rutas', correcta: false },
                { texto: 'El 200, el 404 y el 500 que FastAPI reserva para los errores', correcta: false },
            ]}
        /></Ejercicio>
        <p>Para que las otras respuestas lleguen al esquema, se declaran con <code>responses=</code>: un diccionario con un código por clave y, como valor, otro diccionario que puede llevar un <code>model</code> de Pydantic, del que FastAPI genera el esquema JSON y lo enlaza en el lugar que le corresponde <Cita k='fastapi-doc-additional-responses' loc='«Additional Response with model»' />; también admite una <code>description</code> <Cita k='fastapi-doc-additional-responses' loc='«Combining information»' />. En <code>trm-api</code>, el modelo es <code>Error</code>, de <code>servicio.py</code>: <code>{'{"detail": str}'}</code>, la forma exacta del cuerpo que produce <code>HTTPException</code>. El 502 se declara una vez, en el router, porque las tres rutas de la TRM consultan la fuente; el 404, solo en <code>/trm/ultima</code>. Lo que se declara en el router se suma a lo de cada ruta <Cita k='fastapi-doc-bigger-apps' loc='«Add some custom tags, responses, and dependencies»' />.</p>
        <CodeBlock title="demo_contrato.py" lang="python" code={CODIGO_CONTRATO} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_CONTRATO} />) }]} />
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Ruta</th><th>Lo que FastAPI documenta solo</th><th>Lo que tienes que declarar</th></tr></thead>
                <tbody>
                    <tr><td><code>GET /trm</code></td><td>200 (el tipo de retorno) y 422 (los parámetros)</td><td>502, si falla la fuente</td></tr>
                    <tr><td><code>GET /trm/ultima</code></td><td>200</td><td>404, si no hay observaciones; 502</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>a partir de la ejecución de <code>demo_contrato.py</code></Fuente>

        <Box type="warn" label="responses= documenta; no responde">
            <p className="mb-0">Declarar el 404 en <code>responses=</code> no hace que la ruta lo devuelva: eso lo sigue haciendo el <code>raise HTTPException(status_code=404, …)</code>. La documentación de FastAPI lo advierte: esas respuestas adicionales van al esquema, pero quien las produce eres tú <Cita k='fastapi-doc-additional-responses' loc='introducción' />. Si el modelo que declaras no coincide con lo que de verdad sale, el contrato miente. Por eso <code>cap-06</code> tiene <code>tests/test_contrato.py</code>: compara los códigos que publica el esquema con los que las otras pruebas provocan.</p>
        </Box>

        <h3>La descripción y las etiquetas</h3>
        <p>FastAPI toma la descripción de la ruta de la docstring de la función, y admite Markdown en ella <Cita k='fastapi-doc-path-config' loc='«Description from docstring»' />. Las etiquetas (<code>tags</code>) se añaden al esquema y las usan las páginas de documentación <Cita k='fastapi-doc-path-config' loc='«Tags»' />; sirven para agrupar las rutas <Cita k='fastapi-doc-metadata' loc='«Metadata for tags»' />; en <code>trm-api</code> las pone cada router, así que no hay que repetirlas en cada ruta.</p>

        <DeLaFirmaAlEsquema />
    </div>
);

/* ------------------------------------------------------------ 4. Tres vistas del mismo esquema */

const DocumentacionSection = () => (
    <div className="prose-lp">
        <p>La especificación OpenAPI define una descripción estándar de una API HTTP, independiente del lenguaje, para que personas y programas entiendan qué ofrece un servicio sin leer su código <Cita k='openapi-spec-310' loc='§2, «Introduction»' />. FastAPI escribe esa descripción a partir de lo que declaraste, y la sirve de tres formas.</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Dirección</th><th>Qué es</th><th>Para quién</th></tr></thead>
                <tbody>
                    <tr><td><code>/openapi.json</code></td><td>El esquema, en JSON <Cita k='fastapi-doc-metadata' loc='«OpenAPI URL»' /></td><td>Programas: generadores de clientes, pruebas, otras herramientas</td></tr>
                    <tr><td><code>/docs</code></td><td>Swagger UI: la documentación interactiva automática <Cita k='fastapi-doc-first-steps' loc='«Interactive API docs»' /></td><td>Quien quiere probar la API desde el navegador</td></tr>
                    <tr><td><code>/redoc</code></td><td>Redoc: la documentación alternativa automática <Cita k='fastapi-doc-first-steps' loc='«Alternative API docs»' /></td><td>Quien quiere leerla de corrido</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>con base en las fuentes citadas en la tabla</Fuente>
        <p>Redoc es una herramienta de código abierto que genera documentación a partir de descripciones OpenAPI <Cita k='redoc-readme' loc='introducción' />. FastAPI la trae lista porque su esquema sigue el estándar: cualquier herramienta compatible lo puede leer <Cita k='fastapi-doc-path-params' loc='«Standards-based benefits, alternative documentation»' />. Las dos páginas leen el mismo <code>/openapi.json</code>:</p>
        <CodeBlock title="demo_docs.py" lang="python" code={CODIGO_DOCS} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_DOCS} />) }]} />
        <ul>
            <li><strong>Una sola fuente de verdad.</strong> Si algo falta en <code>/docs</code>, también falta en <code>/redoc</code> y en <code>/openapi.json</code>: se arregla en el código, no en la página.</li>
            <li><strong><code>info</code> sale de <code>FastAPI(title=…, version=…, description=…)</code>.</strong> La versión es la de tu aplicación (<code>0.6.0</code> en <code>cap-06</code>), no la de OpenAPI <Cita k='fastapi-doc-metadata' loc='«Metadata for API»' />; la de OpenAPI es el <code>3.1.0</code> del campo <code>openapi</code>.</li>
            <li><strong>Las dos páginas cargan su JavaScript de un CDN</strong>, como muestra la salida: el navegador necesita internet para dibujarlas, aunque tu servicio corra en tu máquina. <code>/openapi.json</code> no lo necesita.</li>
            <li><strong>Se pueden mover o apagar</strong> con <code>docs_url</code>, <code>redoc_url</code> y <code>openapi_url</code>; con <code>openapi_url=None</code> se apagan también las dos páginas, que dependen del esquema <Cita k='fastapi-doc-metadata' loc='«OpenAPI URL» y «Docs URLs»' />.</li>
        </ul>

        <h3>Recorrerla en clase</h3>
        <p>Levanta <code>trm-api</code> con <code>uvicorn app:app --app-dir src --reload</code> y abre <code>http://127.0.0.1:8000/docs</code>. Vas a ver tres grupos, uno por etiqueta. Abre <code>GET /trm/ultima</code>: en <em>Responses</em> aparecen el 200 con el esquema de <code>ObservacionTRM</code>, el 404 y el 502 con el de <code>Error</code>. Después abre <code>/redoc</code> y busca la misma ruta.</p>
        <Box type="info" label="¿Y fastapi dev?">
            <p className="mb-0">La documentación de FastAPI levanta hoy el servidor de desarrollo con el comando <code>fastapi dev</code> <Cita k='fastapi-doc-first-steps' loc='«Recap»' />. Este curso sigue con <code>uvicorn</code>, como en la semana 5, porque es el mismo comando que corre en el contenedor de la semana 11.</p>
        </Box>

        <Ejercicio tipo="E7"><MCQ
            pregunta={<>Esta es una parte de la entrada de <code className="break-all">GET /exposiciones/{'{exposicion_id}'}/var</code> en <code>/openapi.json</code>: <code>"responses"</code> tiene las claves <code>"200"</code>, <code>"404"</code>, <code>"422"</code> y <code>"502"</code>, y el <code>"404"</code> apunta a <code>#/components/schemas/Error</code>. ¿Qué puede concluir quien la lee?</>}
            opciones={[
                { texto: 'Que un id inexistente responde con un cuerpo {"detail": …}', correcta: true, justificacion: 'El 404 está declarado con el modelo Error, cuyo esquema es un objeto con detail de tipo texto. Quien llama sabe, sin leer el código, que un id que no existe da 404 con ese cuerpo. El 422 dice que hay parámetros que se validan, y el 502, que la ruta depende de una fuente externa.' },
                { texto: 'Que la ruta nunca responde 500, porque no está en la lista', correcta: false },
                { texto: 'Que el 404 se dispara solo cuando faltan desde o hasta', correcta: false },
                { texto: 'Que el 422 y el 404 los escribe FastAPI sin que nadie los declare', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 5. Exposiciones: el CRUD */

const CrudSection = () => (
    <div className="prose-lp">
        <p>Hasta aquí, <code>trm-api</code> solo lee: la TRM viene de datos.gov.co y el servicio la entrega. Ahora gana un recurso propio, que el cliente crea, lee, reemplaza y borra: la <strong>exposición</strong>, una posición en dólares con un nombre, como «exportación de café, 120 000 USD». Con ella, la sección 6 responde una pregunta de riesgo: ¿cuántos pesos puede perder esa posición si la TRM cae?</p>

        <h3>Un modelo para entrar y otro para salir</h3>
        <p>Es común tener más de un modelo para la misma cosa: lo que entra no es igual a lo que sale <Cita k='fastapi-doc-extra-models' loc='introducción' />. Aquí, el cliente no manda el <code>id</code>, porque lo asigna el servidor, pero la respuesta sí lo lleva. Para no repetir los campos, el modelo de salida hereda del de entrada. Es la idea que propone la documentación, heredar en vez de repetir, aunque allí se hereda de un modelo base común <Cita k='fastapi-doc-extra-models' loc='«Reduce duplication»' />; aquí basta heredar del de entrada, porque la salida solo añade el <code>id</code>:</p>
        <CodeBlock title="src/modelos.py (lo nuevo en cap-06)" lang="python" code={CODIGO_MODELOS} />
        <p><code>monto_usd</code> lleva <code>gt=0</code> y <code>allow_inf_nan=False</code>, como el <code>valor</code> de <code>ObservacionTRM</code> en la semana 4. <code>VaRHistorico</code> es para la sección 6.</p>

        <h3>Las cinco rutas</h3>
        <CodeBlock title={'src/routers/\u200bexposiciones.py, sin el VaR'} lang="python" code={CODIGO_CRUD} />
        <p>Las exposiciones se guardan en un diccionario del módulo. Es lo más simple que funciona, y tiene un costo que conviene decir ya: <strong>al reiniciar el servicio se pierden</strong>. Guardarlas de verdad es el tema del capítulo 9.</p>
        <CodeBlock title="demo_crud.py" lang="python" code={CODIGO_DEMO_CRUD} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_DEMO_CRUD} />) }]} />

        <h3>Un código para cada situación</h3>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Situación</th><th>Código</th><th>Por qué</th></tr></thead>
                <tbody>
                    <tr><td>Se creó la exposición</td><td>201 y <code>Location</code></td><td>Cuando un POST crea un recurso, el servidor debería responder 201 con un <code>Location</code> que lo identifique <Cita k='fielding2022semantics' loc='§9.3.3' />; para un 201, <code>Location</code> apunta al recurso creado <Cita k='fielding2022semantics' loc='§10.2.2' />. La cabecera se pone con un parámetro <code>Response</code>, del que FastAPI la copia a la respuesta final <Cita k='fastapi-doc-response-headers' loc='«Use a Response parameter»' />.</td></tr>
                    <tr><td>Ya hay otra con ese nombre</td><td>409</td><td>La petición choca con el estado actual del recurso, y el cliente puede resolverlo y reenviarla <Cita k='fielding2022semantics' loc='§15.5.10' />: cambiando el nombre.</td></tr>
                    <tr><td>El <code>id</code> no existe</td><td>404</td><td>No hay nada que mostrar en esa dirección <Cita k='fielding2022semantics' loc='§15.5.5' />.</td></tr>
                    <tr><td>El <code>id</code> no es un entero, o el cuerpo no pasa el modelo</td><td>422</td><td>El parámetro de ruta tiene tipo, y con esa sola declaración FastAPI lo valida <Cita k='fastapi-doc-path-params' loc='«Data validation»' />. Fíjate en el <code>loc</code>: <code>["path", "exposicion_id"]</code> o <code>["body", "monto_usd"]</code>.</td></tr>
                    <tr><td>Se borró</td><td>204, sin cuerpo</td><td>La acción se hizo y no hay nada más que enviar <Cita k='fielding2022semantics' loc='§15.3.5' />; FastAPI sabe que esa respuesta no lleva cuerpo y así la documenta <Cita k='fastapi-doc-status-code' loc='introducción' />.</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>con base en las fuentes citadas en la tabla y en la ejecución de <code>demo_crud.py</code></Fuente>
        <p>Dos cosas de la salida que conviene mirar. El POST con <code>"id": 99</code> en el cuerpo creó la exposición 2: el campo sobrante se ignoró, porque <code>ExposicionNueva</code> no lo tiene, y el <code>id</code> lo puso el servidor. Y el <code>id</code> 2, una vez borrado, no se vuelve a usar: <code>itertools.count</code> solo avanza, así que, mientras el proceso siga vivo, <code>/exposiciones/2</code> no va a nombrar a otra exposición. Si el servicio se reinicia, el contador y las exposiciones vuelven a empezar: viven en memoria hasta el capítulo 9.</p>

        <h3>Seguro e idempotente, otra vez</h3>
        <p>En la semana 2 viste estas dos propiedades de los métodos. Ahora se ven en tu propio servicio:</p>
        <ul>
            <li><strong>GET es seguro:</strong> el cliente no pide ningún cambio de estado en el servidor <Cita k='fielding2022semantics' loc='§9.2.1' />. Leer <code>/exposiciones/1</code> cien veces no cambia nada.</li>
            <li><strong>PUT y DELETE son idempotentes:</strong> el efecto pretendido sobre el servidor de repetir la misma petición es el mismo que el de hacerla una vez <Cita k='fielding2022semantics' loc='§9.2.2' />. El segundo PUT de la salida dejó la exposición igual que el primero. El segundo DELETE respondió 404, pero el estado del servidor es el mismo: la exposición 2 no existe. La idempotencia habla del efecto, no del código de respuesta.</li>
            <li><strong>POST no es ninguna de las dos:</strong> repetirlo intenta crear otra exposición. Aquí lo frena el 409 del nombre; sin esa regla, habría dos exposiciones iguales con <code>id</code> distintos.</li>
        </ul>
        <p>PUT pide que el estado del recurso se cree o se reemplace con el que manda el cliente <Cita k='fielding2022semantics' loc='§9.3.4' />. <code>trm-api</code> solo admite el reemplazo, y como PUT reemplaza el estado entero, <code>reemplazar</code> recibe una <code>ExposicionNueva</code> completa, no solo el campo que cambia.</p>

        <OrdenaPasos
            titulo="Del POST al 201"
            enunciado={<>Ordena lo que pasa, desde que llega <code>POST /exposiciones</code> con un cuerpo válido y un nombre nuevo, hasta que el cliente recibe la respuesta.</>}
            lang="text"
            pasos={[
                'FastAPI valida el cuerpo contra ExposicionNueva',
                'crear revisa que el nombre no esté usado',
                'next(_ids) da el id y se arma la Exposicion',
                'La exposición se guarda en _exposiciones',
                'crear pone Location en el parámetro response',
                'FastAPI responde 201 con la Exposicion en JSON',
            ]}
            pista="Lo primero que corre es lo que está en la firma de la función, y lo último, lo que FastAPI hace con lo que la función devuelve."
        />

        <Emparejamiento
            titulo="Cada situación con su código"
            enunciado="Relaciona cada situación de trm-api con el código que responde."
            lang="text"
            etiquetaIzq="La situación"
            etiquetaDer="El código"
            izquierda={[
                'POST con un nombre nuevo',
                'DELETE de una exposición que existe',
                'GET /exposiciones/9, que no existe',
                'PUT con el nombre de otra exposición',
                'POST con monto_usd igual a cero',
                'GET /trm con datos.gov.co caída',
            ]}
            derecha={[
                '404',
                '502',
                '409',
                '201',
                '422',
                '204',
            ]}
            solucion={[3, 5, 0, 2, 4, 1]}
        />
    </div>
);

/* ------------------------------------------------------------ 6. El VaR histórico */

const VarSection = () => (
    <div className="prose-lp">
        <h3>La pregunta</h3>
        <p>Exportaste café y vas a recibir 120 000 dólares, que luego pasarás a pesos. Si mañana la TRM baja, esos dólares valen menos pesos. ¿Cuánto podrías perder?</p>
        <p>El <strong>valor en riesgo</strong> (VaR, por <em>Value-at-Risk</em>) responde esa pregunta. RiskMetrics, el documento técnico de J.P. Morgan y Reuters, lo define como una medida del máximo cambio potencial en el valor de un portafolio, con una probabilidad dada y en un horizonte fijado de antemano; responde a cuánto puedo perder, con x % de probabilidad, en un horizonte de tiempo dado <Cita k='jpmorgan1996' loc='p. 6' />.</p>

        <h3>El método histórico</h3>
        <p>Hay varias formas de estimarlo. La <strong>simulación histórica</strong> no hace supuestos explícitos sobre la distribución de los rendimientos <Cita k='jpmorgan1996' loc='p. 27' />: es un método no paramétrico que usa los datos pasados para hacer inferencias sobre el futuro <Cita k='jpmorgan1996' loc='p. 272' />. Para una sola posición en dólares, se reduce a esto:</p>
        <ol>
            <li>Tomar los rendimientos de la TRM en un rango de fechas: <code>SerieTRM.rendimientos()</code>, de la semana 3.</li>
            <li>Buscar su cuantil empírico de orden {'\\(1 - \\alpha\\)'}, donde {'\\(\\alpha\\)'} es el nivel (0,95, por ejemplo): el rendimiento que solo el 5 % de los datos deja por debajo.</li>
            <li>Pasarlo a pesos con el monto y la última TRM del rango.</li>
        </ol>
        <Eq>{'$$\\mathrm{VaR}_{\\alpha} = -\\,\\hat q_{1-\\alpha}(r_1, \\dots, r_n)\\cdot \\text{monto}_{\\text{USD}} \\cdot \\text{TRM}_{\\text{última}}$$'}</Eq>
        <p>El signo menos convierte un rendimiento negativo en una pérdida positiva. El horizonte es el paso de una observación de la TRM a la siguiente, que no siempre es un día: una observación de viernes rige hasta el lunes. Ese detalle vuelve en el capítulo 7.</p>

        <h3>El cuantil empírico</h3>
        <p><code>numpy.quantile</code> tiene varios métodos, numerados como en el artículo de Hyndman y Fan (1996) que cita su documentación; el que usa por defecto es <code>'linear'</code>, el 7 de esa lista. Ordena la muestra y, en la posición {'\\(q\\,(n-1)\\)'}, interpola entre los dos datos vecinos <Cita k='numpy-doc-quantile' loc='«method» y «Notes»' />. Con los 16 rendimientos de noviembre se puede hacer a mano:</p>
        <CodeBlock title="demo_cuantil.py" lang="python" code={CODIGO_CUANTIL} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_CUANTIL} />) }]} />
        <p>Con 16 datos, el cuantil del 5 % cae en la posición 0,75: tres cuartos del camino entre el peor rendimiento (−3,65 %) y el segundo (−0,45 %). El peor día pesa un cuarto, pero está tan lejos que aporta casi tres cuartos del cuantil: −0,91 de los −1,25 puntos. Dos días deciden el VaR, y uno de ellos casi todo.</p>

        <h3>Lo que tu ruta tiene que responder</h3>
        <p>La ruta es <code>GET /exposiciones/{'{exposicion_id}'}/var?desde=…&amp;hasta=…&amp;nivel=…</code>, y devuelve un <code>VaRHistorico</code>. <code>nivel</code> es un parámetro de consulta con límites: <code>Annotated[float, Query(gt=0.5, lt=1)] = 0.95</code>. Un nivel de 1,2 no tiene sentido, y FastAPI lo rechaza con un 422 antes de que la función se ejecute. Con la exposición de 120 000 USD y las dos muestras congeladas, <code>cap-06</code> responde esto:</p>
        <CodeBlock title="demo_var.py" lang="python" code={CODIGO_VAR} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_VAR} />) }]} />
        <p>La segunda muestra es nueva en <code>cap-06</code>: la respuesta de datos.gov.co de enero a noviembre de 2026, guardada sin cambios en <code>tests/datos/trm_2026.json</code>, con 214 observaciones. Sus últimas 17 filas son idénticas a la muestra de noviembre.</p>

        <RendimientosVaR />
        <Accordion items={[{ titulo: 'Cómo se armó la figura (datos_figura.py)', contenido: (<><CodeBlock title="datos_figura.py" lang="python" code={CODIGO_FIGURA} /><CodeBlock lang="text" code={SALIDA_FIGURA} /></>) }]} />

        <Ejercicio tipo="E8"><MCQ
            pregunta={<>Con noviembre, el VaR al 99 % da 13,3 millones de pesos; con enero a noviembre, 9,5 millones. Y el peor rendimiento de las dos muestras es el mismo: −3,65 %, el 28 de noviembre, cuando la TRM pasó de 3 630,89 a 3 498,46 pesos. ¿Qué cifra defenderías ante un comité de riesgo?</>}
            opciones={[
                { texto: 'La de noviembre, porque es la más reciente y la más prudente', correcta: false },
                { texto: 'La de enero a noviembre, y diciendo con cuántos datos sale', correcta: true, justificacion: 'Con 16 rendimientos, el cuantil del 99 % está en la posición 0,15: es prácticamente el peor día, y el VaR al 99 % es casi ese día por el monto. Con 213, el cuantil se apoya en más datos y el peor día pesa menos. RiskMetrics habla de ventanas que suelen ir de 6 meses a 2 años (p. 27); noviembre es un solo mes. Ninguna cifra es «la verdadera»: es una estimación, y se reporta con su número de datos, como hace VaRHistorico con n_rendimientos.' },
                { texto: 'Cualquiera de las dos: el VaR no depende del tamaño de la muestra', correcta: false },
                { texto: 'El promedio de las dos, para no favorecer ninguna de las muestras', correcta: false },
            ]}
        /></Ejercicio>
        <p>Por eso <code>VaRHistorico</code> devuelve <code>n_rendimientos</code> junto al VaR: una cifra de riesgo sin su tamaño de muestra no se puede leer. RiskMetrics cuenta que las ventanas de la simulación histórica suelen ir de 6 meses a 2 años <Cita k='jpmorgan1996' loc='p. 27' />.</p>

        <h3>El reto</h3>
        <Ejercicio tipo="E8"><Reto
            titulo="La ruta del VaR histórico"
            solucion={<Box type="tip" label="Cómo saber que está bien">
                <ol className="list-decimal ml-5 space-y-1 mb-0">
                    <li>Con la muestra de noviembre y 120 000 USD, tu ruta da <code>var_cop</code> 5229287.13 al 95 % y 13295444.04 al 99 %; con la de enero a noviembre, 5787846.92 y 9479591.39.</li>
                    <li><code>nivel=1.2</code>, <code>nivel=0.5</code> y <code>nivel=alto</code> dan 422; un <code>id</code> que no existe da 404; un rango con una sola observación da 422.</li>
                    <li><code>/docs</code> muestra para la ruta el 200 con <code>VaRHistorico</code>, y el 404 y el 502 con <code>Error</code>.</li>
                    <li>Con el Wi-Fi apagado, <code>python -m pytest</code> pasa entero.</li>
                    <li>Cuando termines, compara con <code>src/routers/exposiciones.py</code> y <code>tests/test_var.py</code> de la etiqueta <code>cap-06</code>.</li>
                </ol>
            </Box>}>
            <ol className="list-decimal ml-5 space-y-2">
                <li>Parte de <code>trm-api</code> en <code>cap-06</code> y borra la función <code>var_historico</code> de <code>src/routers/exposiciones.py</code> y el archivo <code>tests/test_var.py</code>.</li>
                <li>Escribe de nuevo la ruta: recibe <code>exposicion_id</code>, el rango con <code>RangoFechas</code> y <code>nivel</code> con sus límites; devuelve un <code>VaRHistorico</code>; declara el 404 y el 502 en <code>responses=</code>.</li>
                <li>Escribe sus pruebas con <code>TestClient</code> y las dos muestras: el valor con cada una, los 422 de <code>nivel</code> y el 404.</li>
                <li>Agrega al <code>tests/test_contrato.py</code> los códigos que publica la ruta.</li>
            </ol>
            <p className="mb-0"><strong>Entregas:</strong> el enlace a tu copia de <code>trm-api</code>, con un commit por paso.</p>
        </Reto></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 7. El trabajo autónomo */

const AutonomoSection = () => (
    <div className="prose-lp">
        <p>Lo que <code>trm-api</code> hizo esta semana, tu proyecto lo hace en el trabajo autónomo: organizar la API en routers y documentar los errores de cada ruta, con pruebas que los provoquen.</p>
        <h3>Qué haces</h3>
        <ol className="list-decimal ml-5 space-y-2">
            <li>Reparte las rutas de tu <code>app.py</code> en <code>routers/</code>, uno por recurso, con su <code>prefix</code> y sus <code>tags</code>. <code>app.py</code> solo arma la aplicación.</li>
            <li>Lo que comparten las rutas (tu fuente de datos, la fecha de hoy si la usas) va a un módulo propio, que las rutas leen con el nombre del módulo delante y que las pruebas pueden cambiar.</li>
            <li>Cada ruta declara su tipo de retorno y su <code>status_code</code> si no es 200, y su docstring dice qué hace.</li>
            <li>Cada error que tu código lanza con <code>HTTPException</code> está en <code>responses=</code>, con un modelo que coincide con el cuerpo que de verdad sale.</li>
            <li>Hay una prueba con <code>TestClient</code> que provoca cada uno de esos errores, y una prueba del contrato que revisa los códigos que publica <code>/openapi.json</code>, como <code>tests/test_contrato.py</code> de <code>cap-06</code>.</li>
            <li>El contrato del README de la semana 5 se actualiza: ahora tiene que decir lo mismo que <code>/docs</code>.</li>
        </ol>

        <h3>Rúbrica</h3>
        <div className="overflow-x-auto">
            <div className="overflow-x-auto">
                <table>
                    <thead><tr><th>Criterio</th><th>%</th><th>Logrado</th><th>En proceso</th><th>No logrado</th></tr></thead>
                    <tbody>
                        <tr><td>Organización en routers</td><td>20 %</td><td>Un router por recurso, con <code>prefix</code> y <code>tags</code>; <code>app.py</code> solo incluye routers; lo compartido vive en un módulo aparte.</td><td>Hay routers, pero <code>app.py</code> conserva rutas, o lo compartido se importa con <code>from … import</code>.</td><td>Todo sigue en un archivo.</td></tr>
                        <tr><td>El contrato en la firma</td><td>20 %</td><td>Cada ruta tiene tipo de retorno, el <code>status_code</code> que corresponde y docstring.</td><td>Falta el tipo de retorno o el código en alguna ruta.</td><td>Las rutas devuelven diccionarios sueltos y <code>/docs</code> no dice qué forma tiene la respuesta.</td></tr>
                        <tr><td>Errores documentados</td><td>25 %</td><td>Cada código que el código lanza aparece en <code>/docs</code> con un modelo que coincide con el cuerpo real.</td><td>Faltan algunos códigos, o el modelo no coincide con lo que sale.</td><td>Ningún error aparece en <code>/docs</code>.</td></tr>
                        <tr><td>Pruebas</td><td>25 %</td><td>Sin red, con una prueba por cada error y una del contrato; <code>python -m pytest</code> pasa con el Wi-Fi apagado.</td><td>Faltan pruebas de algunos errores, o alguna usa la red.</td><td>No hay pruebas, o no pasan.</td></tr>
                        <tr><td>README</td><td>10 %</td><td>El contrato coincide con <code>/docs</code> y dice cómo levantar el servicio.</td><td>El contrato existe, pero ya no coincide con el código.</td><td>No hay contrato.</td></tr>
                        <tr><td><strong>Total</strong></td><td><strong>100 %</strong></td><td colSpan={3}></td></tr>
                    </tbody>
                </table>
            </div>
        </div>
        <Fuente propia>adaptada de la rúbrica de la actividad aplicada de la versión anterior de este capítulo</Fuente>
        <Box type="warn" label="Condición de entrada: trabajo propio">
            <p className="mb-0">Un trabajo cuyo dominio o cuyo código coincida con <code>trm-api</code> o con el de otro estudiante no se califica y se remite al procedimiento de integridad académica. No es un criterio con puntaje: es el umbral para que el trabajo entre a calificación. Lo mismo vale para el código generado con IA sin declarar, según la política de uso del curso.</p>
        </Box>
        <p><strong>Entregas:</strong> el enlace al repositorio de tu proyecto. La fecha y el peso de la entrega los fija el docente en la plataforma del curso.</p>
    </div>
);

/* ------------------------------------------------------------ 8. Síntesis */

const SintesisSection = () => (
    <div className="prose-lp">
        <h3>Lo que aprendió a hacer tu proyecto</h3>
        <Pipeline steps={[
            { num: 1, title: 'Repartir', desc: 'Un router por recurso, unidos con include_router' },
            { num: 2, title: 'Compartir', desc: 'La fuente en un módulo que las pruebas pueden cambiar' },
            { num: 3, title: 'Declarar', desc: 'Tipo de retorno, status_code y responses=' },
            { num: 4, title: 'Publicar', desc: 'El mismo esquema en /openapi.json, /docs y /redoc' },
            { num: 5, title: 'Guardar', desc: 'Un recurso propio con su CRUD (por ahora, en memoria)' },
        ]} />

        <h3>Puente al capítulo 7</h3>
        <p>El <code>nivel</code> del VaR y el <code>monto_usd</code> ya rechazan lo absurdo, pero solo con límites fijos. Falta validar con criterio estadístico: que el rango tenga suficientes observaciones para el nivel pedido, o que no haya huecos de más de unos días en la serie. Falta también que la respuesta del VaR diga más que un número: con qué rango, con qué método y con qué datos salió, en un modelo anidado. Y falta leer el 422 a fondo. Eso es la semana 7.</p>

        <Quiz titulo="Comprueba lo que entendiste" preguntas={[
            {
                pregunta: 'Un router tiene prefix="/trm", y una ruta suya, @router.get("/ultima"). ¿Qué camino atiende?',
                opciones: [
                    { texto: '/ultima, porque el prefijo solo se usa en /docs', correcta: false },
                    { texto: '/trm/ultima, el prefijo más el camino de la ruta', correcta: true },
                    { texto: '/trm, porque el prefijo reemplaza al camino', correcta: false },
                    { texto: '/trm//ultima, con las dos barras seguidas en medio', correcta: false },
                ],
                justificacion: 'El prefijo se antepone a cada ruta del router. Por eso no termina en /: las rutas con camino propio ya empiezan con una.',
            },
            {
                pregunta: 'Una prueba cambia servicio.fuente, pero el router hizo from servicio import fuente. ¿Qué usa la ruta?',
                opciones: [
                    { texto: 'La fuente nueva, porque Python sigue el cambio', correcta: false },
                    { texto: 'Ninguna: Python lanza un error al cambiarla', correcta: false },
                    { texto: 'La vieja, a la que apunta el nombre del router', correcta: true },
                    { texto: 'La que cambió la prueba, solo dentro de async def', correcta: false },
                ],
                justificacion: 'from … import crea un nombre nuevo en el router que apunta al objeto de ese momento. El cambio posterior de servicio.fuente no lo toca. Con servicio.fuente, el nombre se busca cada vez.',
            },
            {
                pregunta: '¿Qué hace responses={404: {"model": Error}} en una ruta?',
                opciones: [
                    { texto: 'Hace que la ruta responda 404 cuando falla', correcta: false },
                    { texto: 'Documenta el 404 y su cuerpo en el esquema', correcta: true },
                    { texto: 'Valida que el 404 tenga la forma de Error', correcta: false },
                    { texto: 'Cambia el código por defecto de 200 a 404', correcta: false },
                ],
                justificacion: 'responses= solo agrega la respuesta al esquema, y con él a /docs y /redoc. El 404 lo sigue produciendo el raise HTTPException; si el modelo no coincide con lo que sale, el contrato miente.',
            },
            {
                pregunta: 'Repites dos veces el mismo DELETE /exposiciones/3. La primera da 204 y la segunda, 404. ¿Es idempotente?',
                opciones: [
                    { texto: 'No, porque las dos respuestas tienen códigos distintos', correcta: false },
                    { texto: 'Sí: el estado final es el mismo, la 3 no existe', correcta: true },
                    { texto: 'Solo si el servidor devuelve 204 las dos veces', correcta: false },
                    { texto: 'No, porque DELETE cambia el estado del servidor', correcta: false },
                ],
                justificacion: 'La idempotencia es sobre el efecto en el servidor: repetir la petición deja el mismo estado que hacerla una vez. El código de respuesta puede cambiar.',
            },
            {
                pregunta: 'Con 16 rendimientos, ¿entre qué datos ordenados cae el cuantil del 5 % de numpy.quantile?',
                opciones: [
                    { texto: 'Entre el peor y el segundo peor de los rendimientos', correcta: true },
                    { texto: 'Exactamente en el peor, porque 5 % de 16 es menos de uno', correcta: false },
                    { texto: 'Entre el octavo y el noveno, en el centro de la muestra', correcta: false },
                    { texto: 'En la media menos 1,65 desviaciones estándar', correcta: false },
                ],
                justificacion: 'Con el método linear, la posición es 0,05 · (16 − 1) = 0,75: tres cuartos del camino entre el dato 0 (el peor) y el dato 1. La media menos 1,65 desviaciones es el VaR paramétrico, otro método.',
            },
        ]} />

        <h3>Para practicar</h3>
        <p>Lugares para practicar; las fuentes del capítulo están en la lista de referencias:</p>
        <ul>
            <li><a href="https://fastapi.tiangolo.com/tutorial/bigger-applications/" target="_blank" rel="noopener">«Bigger Applications - Multiple Files»</a>, de la documentación de FastAPI: el mismo tema con otro ejemplo, que incluye dependencias en el router (semana 8).</li>
            <li><a href="https://fastapi.tiangolo.com/advanced/additional-responses/" target="_blank" rel="noopener">«Additional Responses in OpenAPI»</a>, de la misma documentación: más formas de declarar respuestas.</li>
        </ul>

        <Referencias />
    </div>
);
