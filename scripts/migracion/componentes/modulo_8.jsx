/* ============================================================
   CAPÍTULO 8 — secciones propias, reescritas a mano (2026-12-11)

   Salen del plan PLAN_TAREA_CAPITULO_08_CONTENIDO.md (C8-A a C8-K, aprobado
   por el docente el 2026-12-11) y de la línea base del vault. Reglas:
    · Toda salida que se muestra salió de ejecutar el bloque con Python 3.14.4
      (fastapi 0.165.2, starlette 1.10.0, pydantic 2.14.4, pydantic-settings
      2.16.4, python-dotenv 1.2.4, uvicorn 0.56.0) el 2026-12-11, sobre
      trm-api (etiqueta cap-08) y la muestra congelada de noviembre, sin red.
    · Toda afirmación sobre el mundo lleva <Cita> con su pasaje en
      Vault/Afirmaciones y su fila en _fuentes/afirmaciones/08.yaml.
    · La base de datos es del capítulo 9: aquí el yield se enseña con la
      sesión HTTP de get_fuente (C8-B).
    · Tuteo (C1-H). Una sola numeración: la de la barra lateral.
   ============================================================ */

const CODIGO_GREP = `git grep -n -E "^(UMBRAL_SALTO|DIAS_ATRAS|URL_TRM) =|Nivel, Query\\(\\)\\] = " cap-07 -- src`;

const SALIDA_GREP = `cap-07:src/fuente.py:9:URL_TRM = "https://www.datos.gov.co/resource/32sa-8pi3.json"
cap-07:src/routers/exposiciones.py:87:    nivel: Annotated[Nivel, Query()] = 0.95,
cap-07:src/servicio.py:22:DIAS_ATRAS = 15  # la TRM no se publica en fines de semana ni festivos: basta una ventana corta
cap-07:src/servicio.py:40:UMBRAL_SALTO = 0.10`;

const CODIGO_HISTORIAL = `import os, pathlib, subprocess, tempfile

repo = pathlib.Path(tempfile.mkdtemp())
fechas = {"GIT_AUTHOR_DATE": "2026-11-02T10:00:00-05:00", "GIT_COMMITTER_DATE": "2026-11-02T10:00:00-05:00"}
entorno = os.environ | fechas | {"GIT_AUTHOR_NAME": "Ana", "GIT_AUTHOR_EMAIL": "ana@ejemplo.co",
                                 "GIT_COMMITTER_NAME": "Ana", "GIT_COMMITTER_EMAIL": "ana@ejemplo.co"}


def git(*args):
    return subprocess.run(["git", *args], cwd=repo, env=entorno, capture_output=True, text=True, check=True).stdout


git("init", "-q", "-b", "main")
(repo / "config.py").write_text('TOKEN_SOCRATA = "aB3dE5fG7hJ9kL1m"\\nNIVEL_VAR = 0.95\\n')
git("add", "config.py"); git("commit", "-q", "-m", "configuración del servicio")
(repo / "config.py").write_text('NIVEL_VAR = 0.95\\n')  # «borrado» el token
git("commit", "-q", "-am", "quita el token")

print("config.py hoy:", (repo / "config.py").read_text().strip())
print("git log -S aB3dE5fG7hJ9kL1m --oneline:")
print(git("log", "-S", "aB3dE5fG7hJ9kL1m", "--oneline").rstrip())
print("git show HEAD~1:config.py:")
print(git("show", "HEAD~1:config.py").rstrip())`;

const SALIDA_HISTORIAL = `config.py hoy: NIVEL_VAR = 0.95
git log -S aB3dE5fG7hJ9kL1m --oneline:
381c71f quita el token
ec8094f configuración del servicio
git show HEAD~1:config.py:
TOKEN_SOCRATA = "aB3dE5fG7hJ9kL1m"
NIVEL_VAR = 0.95`;

const CODIGO_CONFIG = `"""La configuración del servicio (capítulo 8): lo que cambia entre despliegues, fuera del código.

Cada campo se lee de una variable de entorno con el prefijo TRM_ (TRM_NIVEL_VAR, TRM_UMBRAL_SALTO…) o del archivo
.env del directorio desde el que se lanza el servicio. Si están las dos, gana la variable de entorno; si no está
ninguna, el valor por defecto. .env.example lista todas las variables, sin secretos.
"""
from typing import Annotated

from pydantic import Field, HttpUrl, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

from modelos import Nivel


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="TRM_",
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",  # el .env puede tener otras claves (la de Gemini del capítulo 3): no son de este servicio
    )

    url_fuente: HttpUrl = HttpUrl("https://www.datos.gov.co/resource/32sa-8pi3.json")
    token_socrata: SecretStr | None = None  # opcional: sin token la API responde igual
    timeout_s: Annotated[float, Field(gt=0)] = 10.0
    dias_atras: Annotated[int, Field(ge=1)] = 15  # la TRM no se publica en fines de semana ni festivos
    nivel_var: Nivel = 0.95
    # El salto máximo que la revisión admite entre dos observaciones seguidas, como log-rendimiento (capítulo 7).
    # Referencia: en las 8401 observaciones de 1991-12-02 a 2026-12-08 (tests/datos/trm_historia.json) el mayor
    # salto fue 0,0593, el 2020-03-10. Un umbral redondo por encima no marca nada de esa historia.
    umbral_salto: Annotated[float, Field(gt=0)] = 0.10`;

const CODIGO_SETTINGS = `import os
import comun  # trm-api cap-08, sin variables TRM_ en el entorno
from config import Settings

print("Por defecto:", Settings(_env_file=None))

os.environ["TRM_NIVEL_VAR"] = "0.99"       # todo lo que llega del entorno es texto
os.environ["trm_dias_atras"] = "30"        # en minúsculas también vale
os.environ["TRM_TOKEN_SOCRATA"] = "aB3dE5fG7hJ9kL1m"
config = Settings(_env_file=None)
print("Con variables:", config.nivel_var, type(config.nivel_var).__name__, "|", config.dias_atras, type(config.dias_atras).__name__)
print("El token:", repr(config.token_socrata), "->", config.token_socrata.get_secret_value()[:4] + "…")
print("model_dump:", config.model_dump(include={"token_socrata", "nivel_var"}))`;

const SALIDA_SETTINGS = `Por defecto: url_fuente=HttpUrl('https://www.datos.gov.co/resource/32sa-8pi3.json') token_socrata=None timeout_s=10.0 dias_atras=15 nivel_var=0.95 umbral_salto=0.1
Con variables: 0.99 float | 30 int
El token: SecretStr('**********') -> aB3d…
model_dump: {'token_socrata': SecretStr('**********'), 'nivel_var': 0.99}`;

const CODIGO_ERRORES = `import os
import comun
from pydantic import ValidationError
from config import Settings

os.environ["TRM_TIMEOUT_S"] = "diez"
os.environ["TRM_NIVEL_VAR"] = "1.5"
try:
    Settings(_env_file=None)
except ValidationError as e:
    print(e)`;

const SALIDA_ERRORES = `2 validation errors for Settings
timeout_s
  Input should be a valid number, unable to parse string as a number [type=float_parsing, input_value='diez', input_type=str]
    For further information visit https://errors.pydantic.dev/2.14/v/float_parsing
nivel_var
  Input should be less than 1 [type=less_than, input_value='1.5', input_type=str]
    For further information visit https://errors.pydantic.dev/2.14/v/less_than`;

const CODIGO_ORDEN = `import os, pathlib, tempfile
import comun
from config import Settings

carpeta = pathlib.Path(tempfile.mkdtemp())
(carpeta / ".env").write_text("TRM_NIVEL_VAR=0.99\\nTRM_DIAS_ATRAS=20\\n")
os.chdir(carpeta)  # el .env se busca en el directorio desde el que se lanza el servicio

print("Solo el .env:          ", Settings().nivel_var, Settings().dias_atras)
os.environ["TRM_NIVEL_VAR"] = "0.9"
print("Entorno y .env:        ", Settings().nivel_var, Settings().dias_atras)
print("Argumento, entorno, .env:", Settings(nivel_var=0.97).nivel_var, Settings(nivel_var=0.97).dias_atras)
del os.environ["TRM_NIVEL_VAR"]
(carpeta / ".env").unlink()
print("Nada de eso:           ", Settings().nivel_var, Settings().dias_atras)`;

const SALIDA_ORDEN = `Solo el .env:           0.99 20
Entorno y .env:         0.9 20
Argumento, entorno, .env: 0.97 20
Nada de eso:            0.95 15`;

const CODIGO_ENV_EJEMPLO = `# Copia este archivo a .env y cambia lo que necesites. .env no se sube a git; este sí.
# Una variable de entorno con el mismo nombre gana al .env.

# La fuente de la TRM (datos.gov.co, conjunto 32sa-8pi3)
TRM_URL_FUENTE=https://www.datos.gov.co/resource/32sa-8pi3.json
# Token de aplicación de Socrata: opcional. Nunca lo escribas aquí; solo en tu .env.
# TRM_TOKEN_SOCRATA=
TRM_TIMEOUT_S=10
TRM_DIAS_ATRAS=15

# El VaR y la revisión (capítulos 6 y 7)
TRM_NIVEL_VAR=0.95
TRM_UMBRAL_SALTO=0.10`;

const CODIGO_EXTRA = `import os, pathlib, tempfile
import comun
from pydantic import ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict
from config import Settings

carpeta = pathlib.Path(tempfile.mkdtemp())
(carpeta / ".env").write_text("GEMINI_API_KEY=clave-del-capitulo-3\\nDB_PORT=5432\\nTRM_NIVEL_VAR=0.99\\n")
os.chdir(carpeta)


class Estricta(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="TRM_", env_file=".env", extra="forbid")
    nivel_var: float = 0.95


try:
    Estricta()
except ValidationError as e:
    print(e)
print("Con extra='ignore' (trm-api):", Settings().nivel_var)

# La alternativa: pasar al modelo solo lo que lleva el prefijo
(carpeta / ".env").write_text("GEMINI_API_KEY=clave-del-capitulo-3\\nTRM_NIVEL_VR=0.99\\n")


class PorPrefijo(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="TRM_", env_file=".env", dotenv_filtering="match_prefix")
    nivel_var: float = 0.95


print("\\nUn .env con TRM_NIVEL_VR, mal escrita:")
print("  extra='ignore' (trm-api):", Settings().nivel_var)
try:
    PorPrefijo()
except ValidationError as e:
    print("  dotenv_filtering='match_prefix':", e.errors()[0]["type"], e.errors()[0]["loc"])`;

const SALIDA_EXTRA = `2 validation errors for Estricta
gemini_api_key
  Extra inputs are not permitted [type=extra_forbidden, input_value='clave-del-capitulo-3', input_type=str]
    For further information visit https://errors.pydantic.dev/2.14/v/extra_forbidden
db_port
  Extra inputs are not permitted [type=extra_forbidden, input_value='5432', input_type=str]
    For further information visit https://errors.pydantic.dev/2.14/v/extra_forbidden
Con extra='ignore' (trm-api): 0.99

Un .env con TRM_NIVEL_VR, mal escrita:
  extra='ignore' (trm-api): 0.95
  dotenv_filtering='match_prefix': extra_forbidden ('nivel_vr',)`;

const CODIGO_DIRECTORIO = `import pathlib, subprocess, sys
import comun

(comun.AQUI / ".env").write_text("TRM_NIVEL_VAR=0.99\\n")  # el .env, en la raíz del repositorio
leer = "import sys; sys.path.insert(0, 'src'); from config import Settings; print(Settings().nivel_var)"
desde_raiz = subprocess.run([sys.executable, "-c", leer], cwd=comun.AQUI, capture_output=True, text=True)
leer_src = leer.replace("'src'", "'.'")
desde_src = subprocess.run([sys.executable, "-c", leer_src], cwd=comun.AQUI / "src", capture_output=True, text=True)
print("Lanzado desde la raíz:", desde_raiz.stdout.strip())
print("Lanzado desde src/:   ", desde_src.stdout.strip())
(comun.AQUI / ".env").unlink()`;

const SALIDA_DIRECTORIO = `Lanzado desde la raíz: 0.99
Lanzado desde src/:    0.95`;

const CODIGO_DOTENV = `import os, pathlib, tempfile
import comun
from dotenv import load_dotenv
from config import Settings

carpeta = pathlib.Path(tempfile.mkdtemp())
(carpeta / ".env").write_text("GEMINI_API_KEY=clave-del-env\\nTRM_NIVEL_VAR=0.99\\n")
os.chdir(carpeta)

print("Settings() lee el .env:  ", Settings().nivel_var, "| GEMINI_API_KEY en el entorno:", os.environ.get("GEMINI_API_KEY"))
print("load_dotenv() sin ruta:  ", load_dotenv())  # busca desde la carpeta de este guion, no desde os.getcwd()
os.environ["TRM_NIVEL_VAR"] = "0.9"
print("load_dotenv('.env'):     ", load_dotenv(".env"), "|", os.environ.get("GEMINI_API_KEY"), "|", os.environ["TRM_NIVEL_VAR"])
load_dotenv(".env", override=True)
print("Con override=True:       ", os.environ["TRM_NIVEL_VAR"])`;

const SALIDA_DOTENV = `Settings() lee el .env:   0.99 | GEMINI_API_KEY en el entorno: None
load_dotenv() sin ruta:   False
load_dotenv('.env'):      True | clave-del-env | 0.9
Con override=True:        0.99`;

const CODIGO_ALIAS = `import os
import comun
from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class ConBase(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="TRM_", extra="ignore")
    nivel_var: float = 0.95
    database_url: str = Field("sqlite:///trm.db", validation_alias=AliasChoices("TRM_DATABASE_URL", "DATABASE_URL"))


print("Sin variables:      ", ConBase().database_url)
os.environ["DATABASE_URL"] = "postgresql+psycopg://render/trm"
print("Con DATABASE_URL:   ", ConBase().database_url)
os.environ["TRM_DATABASE_URL"] = "sqlite:///pruebas.db"
print("Con las dos:        ", ConBase().database_url)`;

const SALIDA_ALIAS = `Sin variables:       sqlite:///trm.db
Con DATABASE_URL:    postgresql+psycopg://render/trm
Con las dos:         sqlite:///pruebas.db`;

const CODIGO_CABECERAS = `def pedir_trm(
    desde: date,
    hasta: date,
    timeout: float = 10.0,
    url: str = URL_TRM,
    token: str | None = None,
    sesion: requests.Session | None = None,
) -> list[dict]:
    """Filas de la TRM vigentes algún día entre \`desde\` y \`hasta\`, tal como llegan (texto).

    Desde el capítulo 8 la URL, el token de Socrata y la sesión HTTP llegan de la configuración.
    """
    params = {
        "$where": f"vigenciahasta >= '{desde.isoformat()}' AND vigenciadesde <= '{hasta.isoformat()}'",
        "$order": "vigenciadesde",
    }
    cabeceras = {"Accept": "application/json"} | ({"X-App-Token": token} if token else {})
    cliente = sesion if sesion is not None else requests
    respuesta = cliente.get(url, params=params, headers=cabeceras, timeout=timeout)
    ...`;

const CODIGO_TOKEN = `from datetime import date
import requests
import comun
from config import Settings
from fuentes import FuenteDatosGov


class SesionEspia:
    """Hace de requests.Session: anota lo que se le pide y no sale a la red."""
    def get(self, url, params, headers, timeout):
        print("  cabeceras:", headers, "| timeout:", timeout)
        raise requests.ConnectionError("sin red en este guion")


for token in (None, "aB3dE5fG7hJ9kL1m"):
    config = Settings(_env_file=None, token_socrata=token)
    secreto = config.token_socrata.get_secret_value() if config.token_socrata else None
    fuente = FuenteDatosGov(url=str(config.url_fuente), token=secreto, timeout=config.timeout_s, sesion=SesionEspia())
    print("Con token" if token else "Sin token")
    try:
        fuente.pedir(date(2026, 11, 1), date(2026, 11, 30))
    except requests.ConnectionError:
        pass`;

const SALIDA_TOKEN = `Sin token
  cabeceras: {'Accept': 'application/json'} | timeout: 10.0
Con token
  cabeceras: {'Accept': 'application/json', 'X-App-Token': 'aB3dE5fG7hJ9kL1m'} | timeout: 10.0`;

const CODIGO_DEP_SETTINGS = `@lru_cache
def get_settings() -> Settings:
    """La configuración se lee y se valida una vez por proceso; las peticiones siguientes reciben el mismo objeto."""
    return Settings()


Config = Annotated[Settings, Depends(get_settings)]`;

const CODIGO_DEP_FUENTE = `def get_fuente(config: Config) -> Iterator[FuenteTRM]:
    """La fuente real, con su propia sesión HTTP: se abre antes de la ruta y se cierra cuando la petición termina."""
    sesion = requests.Session()
    token = config.token_socrata.get_secret_value() if config.token_socrata else None
    try:
        yield FuenteDatosGov(url=str(config.url_fuente), token=token, timeout=config.timeout_s, sesion=sesion)
    finally:
        sesion.close()


Fuente = Annotated[FuenteTRM, Depends(get_fuente)]


def hoy() -> date:
    return date.today()


Hoy = Annotated[date, Depends(hoy)]`;

const CODIGO_DEP_SERIE = `def serie_o_502(fuente: FuenteTRM, desde: date, hasta: date) -> SerieTRM:
    """Si falla la fuente, la culpa no es del cliente: 502, no 422 ni 500."""
    try:
        return construir_serie(fuente, desde, hasta)
    except requests.RequestException as e:
        raise HTTPException(status_code=502, detail=f"la fuente de la TRM no respondió: {type(e).__name__}")
    except pydantic.ValidationError as e:
        raise HTTPException(status_code=502, detail=f"la fuente de la TRM mandó {e.error_count()} dato(s) inválido(s)")


def serie_del_rango(rango: Annotated[RangoFechas, Query()], fuente: Fuente) -> SerieTRM:
    """Parámetros comunes: el rango de la consulta y la serie que le corresponde (o un 502), para varias rutas."""
    return serie_o_502(fuente, rango.desde, rango.hasta)


SerieDelRango = Annotated[SerieTRM, Depends(serie_del_rango)]`;

const CODIGO_RUTAS_TRM = `@router.get("", responses=RECHAZOS)
def trm(serie: SerieDelRango) -> list[ObservacionTRM]:
    """Las observaciones vigentes algún día entre desde y hasta."""
    return list(serie)


@router.get("/revision", responses=RECHAZOS)
def trm_revision(serie: SerieDelRango, config: Config) -> RevisionTRM:
    """Revisa el rango sin rechazar nada: los saltos que pasan del umbral y los huecos entre vigencias.

    Al recoger datos, lo raro se marca para que alguien lo mire; rechazarlo sesgaría lo que se calcule después.
    """
    return RevisionTRM(
        n_observaciones=len(serie),
        umbral=config.umbral_salto,
        sospechosas=[Sospechosa(observacion=b, anterior=a, log_rendimiento=round(r, 4))
                     for a, b, r in serie.saltos(config.umbral_salto)],
        huecos=[Hueco(vence=a.hasta, sigue=b.desde) for a, b in serie.huecos()],
    )`;

const CODIGO_RUTA_VAR = `@router.get("/{exposicion_id}/var", responses=NO_EXISTE | FALLA_FUENTE | RECHAZOS)
def var_historico(
    exposicion_id: int,
    rango: Annotated[RangoFechas, Query()],
    serie: SerieDelRango,
    config: Config,
    nivel: Annotated[Nivel | None, Query(description="Nivel de confianza del VaR: mayor que 0,5 y menor que 1. Si no se da, el de la configuración (TRM_NIVEL_VAR).")] = None,
) -> RespuestaVaR:
    """VaR histórico de la exposición, en pesos.

    Es la pérdida que solo una fracción 1 - nivel de los rendimientos del rango habría superado, aplicada al
    monto en dólares y a la última TRM del rango. Responde 422 si la serie tiene huecos o si no tiene
    rendimientos suficientes para el nivel pedido.
    """
    exposicion = _buscar(exposicion_id)
    nivel = config.nivel_var if nivel is None else nivel
    ...`;

const CODIGO_PARAMETROS = `import comun
from app import app

esquema = app.openapi()["paths"]
for ruta in ("/trm", "/trm/rendimientos", "/trm/revision", "/exposiciones/{exposicion_id}/var"):
    parametros = [(p["name"], p["in"]) for p in esquema[ruta]["get"]["parameters"]]
    print(f"{ruta:36}", parametros)`;

const SALIDA_PARAMETROS = `/trm                                 [('desde', 'query'), ('hasta', 'query')]
/trm/rendimientos                    [('desde', 'query'), ('hasta', 'query'), ('log', 'query')]
/trm/revision                        [('desde', 'query'), ('hasta', 'query')]
/exposiciones/{exposicion_id}/var    [('exposicion_id', 'path'), ('desde', 'query'), ('hasta', 'query'), ('nivel', 'query')]`;

const CODIGO_COMUN = `"""Lo que comparten los guiones del capítulo: trm-api (cap-08) sin red, con la muestra de noviembre y un hoy fijo."""
import logging, os, pathlib, sys
from datetime import date
AQUI = pathlib.Path(__file__).parent
sys.path.insert(0, str(AQUI / "src"))
for nombre in [n for n in os.environ if n.upper().startswith("TRM_")]:
    del os.environ[nombre]  # cada guion empieza sin configuración heredada de la terminal
from config import Settings
from dependencias import get_fuente, get_settings, hoy
from fuentes import FuenteMuestra
NOVIEMBRE = AQUI / "tests" / "datos" / "trm_2026_11.json"
logging.getLogger("trm_api.rechazos").disabled = True


def sin_red(app):
    """La configuración por defecto, la muestra de noviembre y el 30 de noviembre como hoy (sección 6)."""
    app.dependency_overrides[get_settings] = lambda: Settings(_env_file=None)
    app.dependency_overrides[get_fuente] = lambda: FuenteMuestra(NOVIEMBRE)
    app.dependency_overrides[hoy] = lambda: date(2026, 11, 30)


class AvisaRespuesta:
    """Envuelve la aplicación e imprime cuándo sale la respuesta hacia el cliente (secciones 3 y 4)."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        async def enviar(mensaje):
            if mensaje["type"] == "http.response.start":
                print(f"  -> sale la respuesta: {mensaje['status']}")
            await send(mensaje)
        await self.app(scope, receive, enviar)`;

const CODIGO_ARBOL = `from typing import Annotated
from fastapi import Query
from fastapi.testclient import TestClient
import comun
import dependencias
from app import app
from config import Settings
from dependencias import Config, Fuente
from fuentes import FuenteMuestra
from modelos import RangoFechas

# Cada dependencia, con la misma firma, avisa cuando FastAPI la llama
def get_settings():
    print("  get_settings"); return Settings(_env_file=None)

def get_fuente(config: Config):
    print("  get_fuente: abre la sesión")
    yield FuenteMuestra(comun.NOVIEMBRE)
    print("  get_fuente: cierra la sesión")

def serie_del_rango(rango: Annotated[RangoFechas, Query()], fuente: Fuente):
    print("  serie_del_rango"); return dependencias.serie_del_rango(rango, fuente)

for real, eco in [(dependencias.get_settings, get_settings), (dependencias.get_fuente, get_fuente),
                  (dependencias.serie_del_rango, serie_del_rango)]:
    app.dependency_overrides[real] = eco

TestClient(app).post("/exposiciones", json={"nombre": "Exportación de café", "monto_usd": 120000})
c = TestClient(comun.AvisaRespuesta(app))
print("GET /exposiciones/1/var, noviembre al 90 %:")
r = c.get("/exposiciones/1/var", params={"desde": "2026-11-01", "hasta": "2026-11-30", "nivel": 0.9})
print("var_cop:", r.json()["var_cop"])`;

const SALIDA_ARBOL = `GET /exposiciones/1/var, noviembre al 90 %:
  get_settings
  get_fuente: abre la sesión
  serie_del_rango
  -> sale la respuesta: 200
  get_fuente: cierra la sesión
var_cop: 1386704.03`;

const CODIGO_CACHES = `from typing import Annotated
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
import comun
from app import app
from config import Settings
from dependencias import Fuente, get_settings

comun.sin_red(app)
del app.dependency_overrides[comun.get_settings]  # aquí sí se usa el get_settings real, con su lru_cache

c = TestClient(app)
noviembre = {"desde": "2026-11-01", "hasta": "2026-11-30"}
for _ in range(3):
    c.get("/trm/revision", params=noviembre)  # Config la piden get_fuente y la ruta
print("lru_cache, tras 3 peticiones:", get_settings.cache_info())
print("¿El mismo objeto?", get_settings() is get_settings())

# La caché de cada petición: una dependencia que dos piden se llama una vez, salvo con use_cache=False
llamadas = []

def contar() -> int:
    llamadas.append(1)
    return len(llamadas)

def a(n: Annotated[int, Depends(contar)]) -> int: return n
def b(n: Annotated[int, Depends(contar)]) -> int: return n
def b_fresca(n: Annotated[int, Depends(contar, use_cache=False)]) -> int: return n

mini = FastAPI()

@mini.get("/con-cache")
def con_cache(x: Annotated[int, Depends(a)], y: Annotated[int, Depends(b)]) -> list[int]: return [x, y]

@mini.get("/sin-cache")
def sin_cache(x: Annotated[int, Depends(a)], y: Annotated[int, Depends(b_fresca)]) -> list[int]: return [x, y]

m = TestClient(mini)
print("/con-cache:", m.get("/con-cache").json(), "| /con-cache:", m.get("/con-cache").json())
print("/sin-cache:", m.get("/sin-cache").json())`;

const SALIDA_CACHES = `lru_cache, tras 3 peticiones: CacheInfo(hits=2, misses=1, maxsize=128, currsize=1)
¿El mismo objeto? True
/con-cache: [1, 1] | /con-cache: [2, 2]
/sin-cache: [3, 4]`;

const CODIGO_LIMPIEZA = `from datetime import date
from fastapi.testclient import TestClient
import comun
from app import app
from dependencias import Config, get_fuente, hoy
from fuentes import FuenteMuestra

comun.sin_red(app)

def fuente_con_eco(config: Config):
    print("  get_fuente: abre la sesión")
    try:
        yield FuenteMuestra(comun.NOVIEMBRE)
    finally:
        print("  get_fuente: cierra la sesión")

app.dependency_overrides[get_fuente] = fuente_con_eco
c = TestClient(comun.AvisaRespuesta(app), raise_server_exceptions=False)

print("GET /trm/ultima, el 30 de noviembre:")
c.get("/trm/ultima")
print("GET /trm/ultima, el 1 de enero de 1990 (nada en los 15 días anteriores):")
app.dependency_overrides[hoy] = lambda: date(1990, 1, 1)
c.get("/trm/ultima")
print("GET /trm, con una muestra que no existe:")
def fuente_rota(config: Config):
    print("  get_fuente: abre la sesión")
    try:
        yield FuenteMuestra(comun.AQUI / "no_existe.json")
    finally:
        print("  get_fuente: cierra la sesión")
app.dependency_overrides[get_fuente] = fuente_rota
c.get("/trm", params={"desde": "2026-11-01", "hasta": "2026-11-30"})`;

const SALIDA_LIMPIEZA = `GET /trm/ultima, el 30 de noviembre:
  get_fuente: abre la sesión
  -> sale la respuesta: 200
  get_fuente: cierra la sesión
GET /trm/ultima, el 1 de enero de 1990 (nada en los 15 días anteriores):
  get_fuente: abre la sesión
  get_fuente: cierra la sesión
  -> sale la respuesta: 404
GET /trm, con una muestra que no existe:
  get_fuente: abre la sesión
  get_fuente: cierra la sesión
  -> sale la respuesta: 500`;

const CODIGO_SIN_FINALLY = `from datetime import date
from fastapi.testclient import TestClient
import comun
from app import app
from dependencias import Config, get_fuente, hoy
from fuentes import FuenteMuestra

comun.sin_red(app)
abiertas = []

def fuente_sin_finally(config: Config):
    abiertas.append("sesión")
    yield FuenteMuestra(comun.NOVIEMBRE)
    abiertas.pop()  # sin try/finally: solo corre si nada falló

app.dependency_overrides[get_fuente] = fuente_sin_finally
c = TestClient(app, raise_server_exceptions=False)
print("200:", c.get("/trm/ultima").status_code, "| sesiones abiertas:", len(abiertas))
app.dependency_overrides[hoy] = lambda: date(1990, 1, 1)
print("404:", c.get("/trm/ultima").status_code, "| sesiones abiertas:", len(abiertas))
print("404:", c.get("/trm/ultima").status_code, "| sesiones abiertas:", len(abiertas))`;

const SALIDA_SIN_FINALLY = `200: 200 | sesiones abiertas: 0
404: 404 | sesiones abiertas: 1
404: 404 | sesiones abiertas: 2`;

const CODIGO_APP_CICLO = `@asynccontextmanager
async def ciclo_de_vida(app: FastAPI) -> AsyncIterator[None]:
    """Antes de atender: leer y validar la configuración. Si es inválida, el servicio no arranca."""
    get_settings()
    yield


app = FastAPI(
    lifespan=ciclo_de_vida,
    title="trm-api",
    version="0.8.0",
    description="La TRM peso-dólar de datos.gov.co (conjunto 32sa-8pi3, CC BY-SA 4.0) y el VaR histórico "
    "de posiciones en dólares.",
)`;

const CODIGO_SIN_CICLO = `"""trm-api sin el lifespan: las mismas rutas, sin validar la configuración al arrancar."""
import sys
sys.path.insert(0, "src")  # se lanza desde la raíz del repositorio
from fastapi import FastAPI
from routers import exposiciones, salud, trm

app = FastAPI()
for router in (salud.router, trm.router, exposiciones.router):
    app.include_router(router)`;

const CODIGO_ARRANQUE = `import os, re, subprocess, sys, time
import urllib.error, urllib.request
import comun

def levantar(modulo, puerto, carpeta="src"):
    """Lanza uvicorn con TRM_NIVEL_VAR=1.5 y devuelve el proceso; su registro sale por stderr."""
    entorno = os.environ | {"TRM_NIVEL_VAR": "1.5"}
    return subprocess.Popen([sys.executable, "-m", "uvicorn", modulo, "--app-dir", carpeta, "--port", str(puerto)],
                            cwd=comun.AQUI, env=entorno, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)

def registro(proceso):
    lineas = proceso.stderr.read().splitlines()
    utiles = [l for l in lineas if l.startswith(("INFO", "ERROR")) or "validation error" in l or l.startswith(("nivel_var", "  Input"))]
    return [re.sub(r"\\[\\d+\\]", "[PID]", l) for l in utiles]

print("=== Sin lifespan (sin_ciclo.py), TRM_NIVEL_VAR=1.5")
p = levantar("sin_ciclo:app", 8761, carpeta=".")
time.sleep(3)
for ruta in ("/health", "/trm/ultima"):
    try:
        codigo = urllib.request.urlopen(f"http://127.0.0.1:8761{ruta}").status
    except urllib.error.HTTPError as e:
        codigo = e.code
    print(f"  GET {ruta}:", codigo)
p.terminate(); p.wait()
for l in registro(p): print("  " + l)

print("=== Con lifespan (app.py de trm-api), TRM_NIVEL_VAR=1.5")
p = levantar("app:app", 8762)
p.wait(timeout=20)
for l in registro(p): print("  " + l)
print("  código de salida:", p.returncode)`;

const SALIDA_ARRANQUE = `=== Sin lifespan (sin_ciclo.py), TRM_NIVEL_VAR=1.5
  GET /health: 200
  GET /trm/ultima: 500
  INFO:     Started server process [PID]
  INFO:     Waiting for application startup.
  INFO:     Application startup complete.
  INFO:     Uvicorn running on http://127.0.0.1:8761 (Press CTRL+C to quit)
  ERROR:    Exception in ASGI application
  pydantic_core._pydantic_core.ValidationError: 1 validation error for Settings
  nivel_var
    Input should be less than 1 [type=less_than, input_value='1.5', input_type=str]
  INFO:     Shutting down
  INFO:     Waiting for application shutdown.
  INFO:     Application shutdown complete.
  INFO:     Finished server process [PID]
=== Con lifespan (app.py de trm-api), TRM_NIVEL_VAR=1.5
  INFO:     Started server process [PID]
  INFO:     Waiting for application startup.
  ERROR:    Traceback (most recent call last):
  pydantic_core._pydantic_core.ValidationError: 1 validation error for Settings
  nivel_var
    Input should be less than 1 [type=less_than, input_value='1.5', input_type=str]
  ERROR:    Application startup failed. Exiting.
  código de salida: 3`;

const CODIGO_EXCEPCION = `import os
import comun
from pydantic import ValidationError
from dependencias import get_settings

os.environ["TRM_NIVEL_VAR"] = "1.5"
try:
    get_settings()
except ValidationError as e:
    print("Primera llamada:", e.errors()[0]["msg"])
print("  ", get_settings.cache_info())
os.environ["TRM_NIVEL_VAR"] = "0.99"  # alguien corrige la variable sin reiniciar
print("Segunda llamada:", get_settings().nivel_var)
print("  ", get_settings.cache_info())
os.environ["TRM_NIVEL_VAR"] = "0.9"  # y la cambia otra vez
print("Tercera llamada:", get_settings().nivel_var, "(sigue la de antes)")
get_settings.cache_clear()
print("Tras cache_clear():", get_settings().nivel_var)`;

const SALIDA_EXCEPCION = `Primera llamada: Input should be less than 1
   CacheInfo(hits=0, misses=1, maxsize=128, currsize=0)
Segunda llamada: 0.99
   CacheInfo(hits=0, misses=2, maxsize=128, currsize=1)
Tercera llamada: 0.99 (sigue la de antes)
Tras cache_clear(): 0.9`;

const CODIGO_WORKERS = `import subprocess, sys, time
import comun

p = subprocess.Popen([sys.executable, "-m", "uvicorn", "app:app", "--app-dir", "src", "--port", "8763", "--workers", "2"],
                     cwd=comun.AQUI, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
time.sleep(6)
p.terminate(); p.wait()
registro = p.stderr.read()
print("Procesos que arrancaron la aplicación:", registro.count("Application startup complete."))
print("Procesos que corrieron el lifespan:     ", registro.count("Waiting for application startup."))`;

const SALIDA_WORKERS = `Procesos que arrancaron la aplicación: 2
Procesos que corrieron el lifespan:      2`;

const CODIGO_CLIENTE_CAP07 = `@pytest.fixture
def cliente(monkeypatch):
    monkeypatch.setattr(servicio, "fuente", FuenteMuestra(NOVIEMBRE))
    monkeypatch.setattr(servicio, "hoy", lambda: date(2026, 11, 30))
    monkeypatch.setattr(exposiciones, "_exposiciones", {})
    monkeypatch.setattr(exposiciones, "_ids", itertools.count(1))
    return TestClient(modulo.app)`;

const CODIGO_CONFTEST = `"""El cliente de pruebas, sin red (capítulos 6 y 8).

Desde el capítulo 8 la configuración, la fuente y el día de hoy son dependencias: las pruebas las cambian con
app.dependency_overrides, sin tocar ningún módulo. Las exposiciones empiezan vacías en cada prueba.
"""
import itertools
import pathlib
from datetime import date

import pytest
from fastapi.testclient import TestClient

import app as modulo
from config import Settings
from dependencias import get_fuente, get_settings, hoy
from fuentes import FuenteMuestra
from routers import exposiciones

DATOS = pathlib.Path(__file__).parent / "datos"
NOVIEMBRE = DATOS / "trm_2026_11.json"
ENERO_A_NOVIEMBRE = DATOS / "trm_2026.json"


@pytest.fixture
def sustituir():
    """Cambia una dependencia por otra en esta prueba; al terminar, todo vuelve a como estaba."""
    def poner(dependencia, valor):
        modulo.app.dependency_overrides[dependencia] = lambda: valor
    yield poner
    modulo.app.dependency_overrides.clear()


@pytest.fixture
def cliente(monkeypatch, sustituir):
    sustituir(get_settings, Settings(_env_file=None))  # las pruebas no leen el .env de quien las corre
    sustituir(get_fuente, FuenteMuestra(NOVIEMBRE))
    sustituir(hoy, date(2026, 11, 30))
    monkeypatch.setattr(exposiciones, "_exposiciones", {})
    monkeypatch.setattr(exposiciones, "_ids", itertools.count(1))
    return TestClient(modulo.app)`;

const CODIGO_OVERRIDES = `from fastapi.testclient import TestClient
import comun
from app import app
from config import Settings
from dependencias import get_settings

comun.sin_red(app)
c = TestClient(app)
c.post("/exposiciones", json={"nombre": "Exportación de café", "monto_usd": 120000})
noviembre = {"desde": "2026-11-01", "hasta": "2026-11-30"}

r = c.get("/exposiciones/1/var", params=noviembre)
print("Configuración por defecto (0,95):", r.status_code, r.json()["rechazos"][0]["regla"])
app.dependency_overrides[get_settings] = lambda: Settings(_env_file=None, nivel_var=0.9)
r = c.get("/exposiciones/1/var", params=noviembre)
print("Con TRM_NIVEL_VAR=0.9 sustituido:", r.status_code, r.json()["metodo"])
app.dependency_overrides.clear()
print("Tras clear():", list(app.dependency_overrides))`;

const SALIDA_OVERRIDES = `Configuración por defecto (0,95): 422 pocas_observaciones
Con TRM_NIVEL_VAR=0.9 sustituido: 200 {'nombre': 'historico', 'nivel': 0.9, 'n_rendimientos': 16}
Tras clear(): []`;

const CODIGO_PRUEBAS_ARRANQUE = `def test_un_nivel_invalido_no_deja_arrancar(sin_entorno, monkeypatch):
    monkeypatch.setenv("TRM_NIVEL_VAR", "1.5")
    with pytest.raises(ValidationError, match="nivel_var"):
        with TestClient(modulo.app):  # el with corre el lifespan: el arranque
            pass


def test_lru_cache_no_guarda_el_error(sin_entorno, monkeypatch):
    monkeypatch.setenv("TRM_NIVEL_VAR", "1.5")
    with pytest.raises(ValidationError):
        get_settings()
    monkeypatch.setenv("TRM_NIVEL_VAR", "0.99")
    assert get_settings().nivel_var == 0.99
    assert get_settings() is get_settings()`;

const CODIGO_PRUEBAS_FUENTE = `def test_la_fuente_cierra_su_sesion(sin_entorno):
    dependencia = get_fuente(Settings())
    fuente = next(dependencia)
    sesion = fuente.sesion  # type: ignore[attr-defined]
    cerrada = []
    sesion.close = lambda: cerrada.append(True)
    dependencia.close()  # lo que hace FastAPI al terminar la petición: el código después del yield
    assert cerrada == [True]`;

const CODIGO_CMP_A = `# dependencias.py
@lru_cache
def get_settings() -> Settings:
    return Settings()

Config = Annotated[Settings, Depends(get_settings)]

# en la ruta
def trm_revision(serie: SerieDelRango, config: Config): ...`;

const CODIGO_CMP_B = `# config.py
settings = Settings()

# en la ruta
from config import settings

def trm_revision(serie: SerieDelRango): ...  # usa settings`;

/* ------------------------------------------------------------ Figuras */

/* El árbol de dependencias de la ruta del VaR, con el orden de demo_arbol.py. */
const ArbolDependencias = () => {
    const caja = (x, y, w, titulo, sub, color = '#3D008D', fondo = '#EDE9FE') => (
        <g>
            <rect x={x} y={y} width={w} height="44" rx="8" fill={fondo} stroke={color} />
            <text x={x + w / 2} y={y + 19} fontSize="12" textAnchor="middle" fontFamily="monospace" fontWeight="700">{titulo}</text>
            <text x={x + w / 2} y={y + 35} fontSize="10.5" textAnchor="middle" fill="#4B5563">{sub}</text>
        </g>
    );
    const paso = (x, y, n) => (
        <g>
            <circle cx={x} cy={y} r="11" fill="#ED1E79" />
            <text x={x} y={y + 4} fontSize="11" textAnchor="middle" fill="#FFFFFF" fontWeight="700">{n}</text>
        </g>
    );
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 700 330" className="w-full h-auto" style={{ minWidth: 560 }} role="img"
                aria-label="Árbol de dependencias de GET /exposiciones/{id}/var. La ruta var_historico pide serie, de serie_del_rango, y config, de get_settings. serie_del_rango pide el rango de la consulta y la fuente, de get_fuente. get_fuente pide config, de get_settings. get_settings tiene dos flechas de entrada, desde get_fuente y desde la ruta, y se llama una sola vez por petición. El orden ejecutado: 1 get_settings, 2 get_fuente abre la sesión, 3 serie_del_rango, 4 la ruta, 5 sale la respuesta, 6 get_fuente cierra la sesión.">
                <defs>
                    <marker id="flecha-m8" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
                        <path d="M0,0 L10,5 L0,10 z" fill="#6b7280" />
                    </marker>
                </defs>
                {caja(230, 14, 240, 'var_historico', 'la ruta: GET /exposiciones/{id}/var')}
                {caja(40, 112, 200, 'serie_del_rango', 'SerieDelRango')}
                {caja(450, 112, 170, 'nivel, exposicion_id', 'de la consulta y la ruta', '#9CA3AF', '#F3F4F6')}
                {caja(40, 210, 200, 'get_fuente', 'Fuente: con yield')}
                {caja(270, 210, 160, 'desde, hasta', 'RangoFechas, de la consulta', '#9CA3AF', '#F3F4F6')}
                {caja(470, 210, 190, 'get_settings', 'Config: con lru_cache', '#ED1E79', '#FCE7F3')}
                <line x1="300" y1="58" x2="150" y2="110" stroke="#6b7280" strokeWidth="1.5" markerEnd="url(#flecha-m8)" />
                <line x1="400" y1="58" x2="535" y2="110" stroke="#9CA3AF" strokeWidth="1.2" strokeDasharray="4 3" markerEnd="url(#flecha-m8)" />
                <path d="M 450 58 C 690 70, 690 190, 640 208" fill="none" stroke="#ED1E79" strokeWidth="2" markerEnd="url(#flecha-m8)" />
                <line x1="140" y1="156" x2="140" y2="208" stroke="#6b7280" strokeWidth="1.5" markerEnd="url(#flecha-m8)" />
                <line x1="200" y1="156" x2="330" y2="208" stroke="#9CA3AF" strokeWidth="1.2" strokeDasharray="4 3" markerEnd="url(#flecha-m8)" />
                <path d="M 240 240 C 320 300, 420 300, 520 256" fill="none" stroke="#ED1E79" strokeWidth="2" markerEnd="url(#flecha-m8)" />
                <text x="640" y="176" fontSize="10.5" fill="#ED1E79" textAnchor="end">config: la misma,</text>
                <text x="640" y="190" fontSize="10.5" fill="#ED1E79" textAnchor="end">sin volver a llamarla</text>
                <text x="380" y="300" fontSize="10.5" fill="#ED1E79" textAnchor="middle">config</text>
                {paso(470, 210, 1)}
                {paso(40, 210, 2)}
                {paso(40, 112, 3)}
                {paso(230, 14, 4)}
                <text x="20" y="324" fontSize="11" fill="#374151">Después: 5 sale la respuesta · 6 get_fuente cierra la sesión (el código después del yield)</text>
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 1. Lo que FastAPI resuelve antes de llamar a la ruta del VaR. Las flechas van de quien pide a quien entrega; los números, del orden en que corrió cada función en <code>demo_arbol.py</code>. <code>get_settings</code> la piden dos y corre una vez.</figcaption>
            <Fuente propia>a partir de <code>src/dependencias.py</code> y <code>src/routers/exposiciones.py</code> (<code>trm-api</code>, <code>cap-08</code>) y de la ejecución de <code>demo_arbol.py</code></Fuente>
        </figure>
    );
};

/* Las dos cachés, con las cifras de demo_caches.py. */
const DosCaches = () => (
    <figure className="my-8">
        <div className="overflow-x-auto">
            {/* fuente-ok: es la figura 2; su <Fuente> va al pie, después del figcaption */}
            <table className="text-sm" style={{ minWidth: 560 }}>
                <thead><tr><th></th><th>La caché de la petición</th><th><code>@lru_cache</code></th></tr></thead>
                <tbody>
                    <tr><td>Quién la pone</td><td>FastAPI, siempre</td><td>Tú, con un decorador de <code>functools</code></td></tr>
                    <tr><td>Cuánto dura</td><td>Una petición</td><td>Lo que viva el proceso</td></tr>
                    <tr><td>Qué evita</td><td>Llamar dos veces a una dependencia que piden dos</td><td>Volver a leer y validar la configuración en cada petición</td></tr>
                    <tr><td>En <code>demo_caches.py</code></td><td><code>/con-cache</code> da <code>[1, 1]</code>; con <code>use_cache=False</code>, <code>[3, 4]</code></td><td>3 peticiones: <code>misses=1</code>, <code>hits=2</code></td></tr>
                    <tr><td>Cómo se salta</td><td><code>Depends(..., use_cache=False)</code></td><td><code>get_settings.cache_clear()</code></td></tr>
                    <tr><td>Su costo</td><td>Ninguno que se note</td><td>Un cambio en el <code>.env</code> no se ve hasta reiniciar</td></tr>
                </tbody>
            </table>
        </div>
        <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 2. Dos cachés que no son la misma. <code>get_settings</code> pasa por las dos: la de la petición hace que se llame una vez aunque la pidan dos; <code>lru_cache</code>, que esa llamada no vuelva a construir <code>Settings</code>.</figcaption>
        <Fuente propia>a partir de la ejecución de <code>demo_caches.py</code> sobre <code>trm-api</code> (<code>cap-08</code>)</Fuente>
    </figure>
);

/* El arranque con y sin lifespan, con las líneas del registro de demo_arranque.py. */
const DosArranques = () => (
    <figure className="my-8">
        <div className="overflow-x-auto">
            {/* fuente-ok: es la figura 3; su <Fuente> va al pie, después del figcaption */}
            <table className="text-sm" style={{ minWidth: 560 }}>
                <thead><tr><th>Momento</th><th>Sin <code>lifespan</code> (<code>sin_ciclo.py</code>)</th><th>Con <code>lifespan</code> (<code>trm-api</code>)</th></tr></thead>
                <tbody>
                    <tr><td>Arranque</td><td><code>Application startup complete.</code></td><td><code>Application startup failed. Exiting.</code></td></tr>
                    <tr><td>¿Atiende?</td><td>Sí, en el puerto 8761</td><td>No: el proceso termina con código 3</td></tr>
                    <tr><td><code>GET /health</code></td><td>200</td><td>No hay quien responda</td></tr>
                    <tr><td>La primera ruta que usa la configuración</td><td>500, y el error en el registro</td><td>No hay quien responda</td></tr>
                    <tr><td>Quién se entera</td><td>El primer cliente</td><td>Quien despliega, en el registro del arranque</td></tr>
                </tbody>
            </table>
        </div>
        <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 3. El mismo error de configuración, <code>TRM_NIVEL_VAR=1.5</code>, con dos arranques. Sin <code>lifespan</code>, el servicio parece sano: la prueba de vida responde 200, y el error espera al primer cliente.</figcaption>
        <Fuente propia>a partir de la ejecución de <code>demo_arranque.py</code> con uvicorn 0.56.0</Fuente>
    </figure>
);

/* ------------------------------------------------------------ 1. Antes de empezar */

const AperturaSection = () => (
    <div className="prose-lp">
        <Motivacion gancho="¿Cuánto cuesta pasar del 95 % al 99 %?">
            <p>El comité de riesgo pide que el VaR, cuando el cliente no diga otra cosa, salga al 99 %. En <code>trm-api</code> <code>cap-07</code>, ese 0,95 está escrito en la firma de la ruta. Cambiarlo es editar el código, hacer commit, pasar las pruebas y volver a desplegar. Lo mismo vale para el umbral de la revisión, para los 15 días que mira <code>/trm/ultima</code> y para la URL de la fuente. Y si mañana te dan un token de Socrata, no hay dónde ponerlo sin que termine en el repositorio.</p>
            <p>Esta semana, <code>trm-api</code> saca del código lo que cambia entre despliegues, y sus rutas dejan de buscar lo que necesitan: lo reciben. Es lo que los capítulos 5, 6 y 7 prometieron cada vez que una prueba cambiaba <code>servicio.fuente</code> a mano.</p>
        </Motivacion>

        <h3>Cómo se usa este material</h3>
        <p>Semana 8 · sesión de 4 horas. Lleva el repositorio de tu proyecto y el de <code>trm-api</code> en la etiqueta <code>cap-08</code>.</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Momento</th><th>Qué se hace</th></tr></thead>
                <tbody>
                    <tr><td>Teoría</td><td><ul>
                        <li>De lo duro a lo flexible: variables de entorno (sección 2)</li>
                        <li>El patrón de inyección de dependencias (sección 3)</li>
                        <li>Reutilización: la conexión a la fuente de datos y la carga de la configuración (secciones 4 y 5)</li>
                    </ul></td></tr>
                    <tr><td>Práctica</td><td><ul>
                        <li>Una dependencia de parámetros comunes, aplicada a varias rutas (sección 3)</li>
                        <li>El entorno local configurado con <code>.env</code> y <code>.env.example</code> (sección 2)</li>
                        <li>El reto: la configuración y las dependencias en <code>trm-api</code> (sección 6)</li>
                    </ul></td></tr>
                    <tr><td>Trabajo autónomo</td><td><ul>
                        <li>La carga de la configuración de tu proyecto desde variables de entorno (sección 7)</li>
                    </ul></td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>según el syllabus del curso (semana 8)</Fuente>

        <Box type="info" label="Lo que ya viste">
            <p className="mb-0">La forma <code>Annotated[tipo, Field(...)]</code> (capítulo 4), los routers (capítulo 6), <code>Nivel</code> y <code>RangoFechas</code> (capítulos 5 y 7), la interfaz <code>FuenteTRM</code> con su muestra congelada (capítulo 3) y <code>requests</code> (capítulo 2). Aquí se usan sin volver a explicarlos.</p>
        </Box>

        <Box type="info" label="La base de datos llega en el capítulo 9">
            <p className="mb-0">El syllabus habla de reutilizar «la conexión a base de datos». <code>trm-api</code> todavía no tiene una: sus exposiciones viven en un diccionario. La conexión que reutiliza esta semana es la de la fuente de la TRM, una sesión HTTP que se abre y se cierra en cada petición. Es el mismo patrón que el <code>get_db</code> del capítulo 9, con otro recurso.</p>
        </Box>

        <Box type="info" label="Lo que entregas esta semana">
            <p className="mb-0">Dos cosas, en el repositorio de siempre. El <strong>reto</strong> de la sección 6: la configuración y las dependencias en <code>trm-api</code>, con sus pruebas. Y el <strong>trabajo autónomo</strong> de la sección 7, sobre tu proyecto. <code>trm-api</code> en <code>cap-08</code> agrega una dependencia, <code>pydantic-settings==2.16.4</code>, y un archivo, <code>.env.example</code>.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 2. Lo que cambia entre despliegues */

const VariablesSection = () => (
    <div className="prose-lp">
        <h3>Cuatro valores escritos en el código</h3>
        <p>Antes de cambiar nada, conviene ver dónde están. En el repositorio de <code>trm-api</code>, sobre la etiqueta <code>cap-07</code>:</p>
        <CodeBlock title="terminal" lang="shell" code={CODIGO_GREP} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_GREP} />) }]} />
        <p>La URL de la fuente, la ventana de 15 días, el umbral de 0,10 y el nivel por defecto de 0,95. Ninguno es un error: cada uno tiene su razón, y el umbral tiene incluso su referencia histórica. Lo que tienen en común es que pueden cambiar sin que cambie el programa. Las pruebas no necesitan la misma URL que producción, y el comité puede pedir otro nivel.</p>
        <p>La metodología <em>twelve-factor</em> le da nombre a eso: la configuración de una aplicación es todo lo que puede variar entre despliegues. Guardarla como constantes en el código viola la separación estricta entre configuración y código. Su prueba de fuego: ¿podrías publicar el código hoy mismo sin comprometer ninguna credencial? <Cita k='wiggins-twelvefactor' loc='«III. Config»' /> La misma página propone guardarla en variables de entorno, que se cambian entre despliegues sin tocar el código y que difícilmente terminan en el repositorio por accidente <Cita k='wiggins-twelvefactor' loc='«III. Config»' />.</p>

        <h3>Una contraseña no se borra con un commit</h3>
        <p>La tentación, cuando llega el primer secreto, es escribirlo en el código «por ahora» y quitarlo después. Este guion arma un repositorio de juguete y hace exactamente eso:</p>
        <CodeBlock title="demo_historial.py" lang="python" code={CODIGO_HISTORIAL} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_HISTORIAL} />) }]} />
        <p>El archivo de hoy ya no tiene el token, pero el historial sí. <code>git log -S</code> encuentra los dos commits que lo tocaron, y <code>git show</code> lo recupera entero. Quien haya clonado el repositorio tiene esa copia, y un repositorio público la regala.</p>

        <Box type="warn" label="Si un secreto ya llegó al repositorio">
            <p>Lo primero no es reescribir el historial: es <strong>revocar o rotar el secreto</strong>. Una vez revocado, deja de servir, y por lo general ya no hace falta reescribir nada <Cita k='github-doc-sensitive-data' loc='«About removing sensitive data from a repository»' />. Reescribir el historial y forzar el push tampoco basta: los commits pueden seguir accesibles en los clones y forks del repositorio, y tú no puedes borrarlos de los clones de otras personas: tiene que hacerlo cada una <Cita k='github-doc-sensitive-data' loc='«About sensitive data exposure»' />.</p>
            <p className="mb-0">En el caso de Socrata, rotar es entrar a tu cuenta, crear un token nuevo y borrar el viejo. Mientras tanto, <code>trm-api</code> sigue funcionando sin token, solo que con un límite de peticiones más bajo.</p>
        </Box>

        <Ejercicio tipo="E8"><MCQ
            pregunta={<>Un compañero subió su <code>.env</code> con el token de Socrata a un repositorio público. Se dio cuenta una hora después. ¿Qué debe hacer primero?</>}
            opciones={[
                { texto: 'Borrar el .env, hacer commit y agregarlo al .gitignore', correcta: false },
                { texto: 'Reescribir el historial con git-filter-repo y forzar el push', correcta: false },
                { texto: 'Revocar el token en Socrata y crear uno nuevo', correcta: true, justificacion: 'Un token revocado ya no sirve, esté donde esté. Borrar el archivo lo deja en el historial; reescribir el historial no lo saca de los clones ni de los forks que se hicieron en esa hora. Después de rotarlo, sí: .gitignore y, si se quiere, limpiar el historial.' },
                { texto: 'Volver privado el repositorio para que nadie lo vea', correcta: false },
            ]}
        /></Ejercicio>

        <h3>La configuración de <code>trm-api</code></h3>
        <p>Desde <code>cap-08</code>, los seis valores que pueden cambiar entre despliegues viven en una clase:</p>
        <CodeBlock title="src/config.py" lang="python" code={CODIGO_CONFIG} />
        <p><code>Settings</code> hereda de <code>BaseSettings</code>, de pydantic-settings, que la valida como cualquier modelo de Pydantic, pero llena cada campo desde variables de entorno <Cita k='pydantic-settings-doc' loc='«Settings Management»' />. El prefijo <code>TRM_</code> se antepone al nombre de cada campo: <code>nivel_var</code> se lee de <code>TRM_NIVEL_VAR</code> <Cita k='pydantic-settings-doc' loc='«Environment variable names»' />. Por defecto, los nombres no distinguen mayúsculas de minúsculas <Cita k='pydantic-settings-doc' loc='«Case-sensitivity»' />. El prefijo evita choques: <code>NIVEL_VAR</code> a secas podría ser de cualquier programa.</p>
        <CodeBlock title="demo_settings.py" lang="python" code={CODIGO_SETTINGS} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_SETTINGS} />) }]} />
        <p>Todo lo que llega del entorno es texto, y <code>Settings</code> lo convierte con las reglas del modo laxo del capítulo 4: <code>"0.99"</code> pasa a <code>float</code> y <code>"30"</code> a <code>int</code>. El token es un <code>SecretStr</code>: al imprimir la configuración, o al pasarla a diccionario, sale como asteriscos, y solo <code>get_secret_value()</code> lo devuelve. Así un <code>print(config)</code> en una bitácora no lo filtra.</p>
        <p>Si un valor no sirve, el error dice cuál y por qué, y junta todos los que fallen:</p>
        <CodeBlock title="demo_errores.py" lang="python" code={CODIGO_ERRORES} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_ERRORES} />) }]} />
        <p><code>nivel_var</code> es del tipo <code>Nivel</code> del capítulo 7, así que la configuración tiene que cumplir la misma regla que el parámetro de la consulta: un nivel de 1,5 no entra ni por la URL ni por el entorno.</p>

        <h3>¿Quién gana?</h3>
        <p>Un mismo campo puede llegar por varios caminos. pydantic-settings los ordena así, de mayor a menor prioridad (sin contar la línea de comandos, que <code>trm-api</code> no activa): los argumentos con que se crea <code>Settings</code>, las variables de entorno, el archivo <code>.env</code>, el directorio de secretos y, al final, el valor por defecto <Cita k='pydantic-settings-doc' loc='«Field value priority»' />. Este guion pone los tres primeros a pelear por <code>nivel_var</code>:</p>
        <CodeBlock title="demo_orden.py" lang="python" code={CODIGO_ORDEN} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_ORDEN} />) }]} />
        <p>El orden tiene sentido. El <code>.env</code> es tu archivo de desarrollo. Una variable de entorno es lo que pone la plataforma donde despliegas (Render, en el capítulo 12), y tiene que poder corregir el <code>.env</code> sin editarlo. Y un argumento es lo que escribe una prueba que necesita un valor exacto. Fíjate en <code>dias_atras</code>: cada campo se resuelve por separado, así que el 20 del <code>.env</code> sobrevive aunque el entorno pise el nivel.</p>

        <TablaTraza
            titulo="Traza: ¿con qué nivel arranca el servicio?"
            enunciado={<>Completa la columna <strong>nivel_var</strong> para cada caso, sin volver a la salida de arriba. «—» quiere decir que esa fuente no dice nada del nivel.</>}
            codigo={CODIGO_ORDEN}
            lang="python"
            columnas={[
                { clave: 'caso', titulo: 'Caso' },
                { clave: 'env', titulo: '.env' },
                { clave: 'entorno', titulo: 'Entorno' },
                { clave: 'argumento', titulo: 'Argumento' },
                { clave: 'nivel', titulo: 'nivel_var' },
            ]}
            ocultas={['nivel']}
            filas={[
                { caso: 1, env: 'TRM_NIVEL_VAR=0.99', entorno: '—', argumento: '—', nivel: '0.99' },
                { caso: 2, env: 'TRM_NIVEL_VAR=0.99', entorno: 'TRM_NIVEL_VAR=0.9', argumento: '—', nivel: '0.9' },
                { caso: 3, env: '—', entorno: 'trm_nivel_var=0.9', argumento: '—', nivel: '0.9' },
                { caso: 4, env: 'TRM_NIVEL_VAR=0.99', entorno: 'TRM_NIVEL_VAR=0.9', argumento: 'nivel_var=0.97', nivel: '0.97' },
                { caso: 5, env: 'NIVEL_VAR=0.99', entorno: '—', argumento: '—', nivel: '0.95' },
            ]}
            pista="Argumento, entorno, .env, valor por defecto. Y el prefijo: sin TRM_, la variable no es de este servicio."
        />

        <h3><code>.env</code> y <code>.env.example</code></h3>
        <p>En desarrollo no hace falta exportar seis variables en cada terminal: <code>Settings</code> lee también un archivo <code>.env</code>, con una variable por línea. Pero ese archivo es justamente donde va el token, así que no se versiona: <code>.gitignore</code> lo excluye. Lo que sí se versiona es una plantilla con todas las variables y ningún secreto:</p>
        <CodeBlock title=".env.example" lang="shell" code={CODIGO_ENV_EJEMPLO} />
        <p>Quien clona el repositorio la copia a <code>.env</code> y cambia lo que necesite. Con los valores de la plantilla, el servicio arranca igual que con los valores por defecto; <code>tests/test_config.py</code> lo comprueba, y es lo que pide el criterio B1 del Taller del Corte II. La línea del token va comentada: una línea <code>TRM_TOKEN_SOCRATA=</code> vacía no es lo mismo que no tener token, porque pydantic-settings la lee como un texto vacío.</p>

        <h3>Una clave ajena en el <code>.env</code></h3>
        <p>Tu <code>.env</code> casi nunca es solo de <code>trm-api</code>. El constructor de IA del capítulo 3 guarda ahí su clave de Gemini, y tal vez tengas también la base de datos de otro curso. pydantic-settings pasa al modelo todo lo que encuentra en el <code>.env</code>, tenga o no el prefijo, y con <code>extra='forbid'</code>, que es su valor por defecto, una entrada sin campo da un error <Cita k='pydantic-settings-doc' loc='«Dotenv (.env) support»' />:</p>
        <CodeBlock title="demo_extra.py" lang="python" code={CODIGO_EXTRA} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_EXTRA} />) }]} />
        <p>Por eso <code>Settings</code> declara <code>extra="ignore"</code>: lo que no es suyo, lo deja pasar en silencio. El precio es que una variable mal escrita, como <code>TRM_NIVEL_VR</code>, también se ignora sin aviso, y el servicio arranca con el valor por defecto. Las últimas líneas de la salida lo muestran. Para eso está <code>.env.example</code>: copiar los nombres de ahí, no escribirlos de memoria.</p>
        <p>Hay una opción más estricta. Con <code>dotenv_filtering="match_prefix"</code>, pydantic-settings le pasa al modelo solo las entradas del <code>.env</code> que llevan el prefijo <Cita k='pydantic-settings-doc' loc='«Dotenv (.env) support»' />. La clave de Gemini queda fuera, pero <code>TRM_NIVEL_VR</code> entra, no corresponde a ningún campo y, con el <code>extra='forbid'</code> por defecto, da un error. En <code>trm-api</code> quedó <code>extra="ignore"</code>, con <code>.env.example</code> como defensa contra las erratas. Si en tu proyecto prefieres que la errata no pase, usa <code>match_prefix</code> y deja <code>extra</code> en su valor por defecto: con <code>extra="ignore"</code>, la errata vuelve a pasar en silencio (comprobado con pydantic-settings 2.16.4).</p>

        <h3>¿Desde dónde se lanza el servicio?</h3>
        <p>Una ruta relativa como <code>env_file=".env"</code> se busca en el directorio de trabajo, el de la terminal desde la que lanzas el servicio, y solo ahí: pydantic-settings no sube a buscar en las carpetas de arriba, salvo que se le pida con <code>env_file_depth</code> <Cita k='pydantic-settings-doc' loc='«Dotenv (.env) support»' />.</p>
        <CodeBlock title="demo_directorio.py" lang="python" code={CODIGO_DIRECTORIO} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_DIRECTORIO} />) }]} />
        <p>El mismo código, el mismo <code>.env</code>, y dos niveles distintos. Lanzado desde <code>src/</code>, el servicio no encuentra el archivo y arranca con 0,95 sin quejarse. Por eso el README de <code>trm-api</code> dice que se lance desde la raíz del repositorio, con <code>uvicorn app:app --app-dir src</code>.</p>

        <Box type="info" label="¿Y python-dotenv?">
            <p>El syllabus nombra python-dotenv, y ya lo estás usando: pydantic-settings lo usa para leer el <code>.env</code> <Cita k='pydantic-settings-doc' loc='«Dotenv (.env) support»' />. Por su cuenta, su función <code>load_dotenv</code> hace otra cosa: carga las variables del archivo en el entorno del proceso, y por defecto no pisa las que ya estaban (<code>override=False</code>) <Cita k='python-dotenv-doc-reference' loc='load_dotenv' />. Sin una ruta, busca el archivo con <code>find_dotenv</code>, que empieza por la carpeta del archivo <code>.py</code> desde el que se llama y sube desde ahí, no por el directorio de trabajo. En un notebook, en la consola interactiva, bajo un depurador o con <code>usecwd=True</code> parte del directorio de trabajo <Cita k='python-dotenv-doc-reference' loc='find_dotenv' />:</p>
            <CodeBlock title="demo_dotenv.py" lang="python" code={CODIGO_DOTENV} />
            <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_DOTENV} />) }]} />
            <p className="mb-0"><code>Settings</code> leyó el <code>.env</code>, pero no tocó el entorno: la clave de Gemini sigue sin estar en <code>os.environ</code>. <code>load_dotenv(".env")</code> sí la pone ahí y respeta el 0,9 que ya estaba, salvo con <code>override=True</code>. Úsalo cuando otra biblioteca lea <code>os.environ</code> directamente, como el constructor del capítulo 3. Para la configuración de un servicio, <code>Settings</code> ya hace todo lo que hace falta.</p>
        </Box>

        <Box type="info" label="Una variable sin prefijo: DATABASE_URL">
            <p>El criterio B2 del Taller del Corte II pide que la aplicación honre la variable <code>DATABASE_URL</code>, que es el nombre corriente para la URL de una base: en Render la defines tú, con la URL que te da la base de datos (capítulo 12). Con el prefijo, un campo <code>database_url</code> se leería de <code>TRM_DATABASE_URL</code>. Para aceptar también el nombre sin prefijo, el campo lleva un alias. Con un alias, pydantic-settings ignora el prefijo y lee la variable con el nombre del alias <Cita k='pydantic-settings-doc' loc='«Environment variable prefix targets»' />, así que <code>AliasChoices</code> nombra las dos:</p>
            <CodeBlock title="demo_alias.py" lang="python" code={CODIGO_ALIAS} />
            <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_ALIAS} />) }]} />
            <p className="mb-0">Si están las dos, gana la primera de la lista. <code>trm-api</code> agrega este campo en el capítulo 9, junto con la base de datos que lo usa. Una URL de base de datos con contraseña es un secreto, igual que el token.</p>
        </Box>

        <h3>El token de Socrata</h3>
        <p>datos.gov.co corre sobre Socrata. Sin un token de aplicación, Socrata limita las peticiones por dirección IP; con uno, el límite es por aplicación, y es más alto <Cita k='socrata-doc-app-tokens' loc='«Application Tokens»' />. El token viaja en la cabecera <code>X-App-Token</code>, que es la forma preferida <Cita k='socrata-doc-app-tokens' loc='«Using your Application Token»' />. <code>trm-api</code> lo agrega solo si la configuración lo trae:</p>
        <CodeBlock title="src/fuente.py (lo nuevo en cap-08)" lang="python" code={CODIGO_CABECERAS} />
        <CodeBlock title="demo_token.py" lang="python" code={CODIGO_TOKEN} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_TOKEN} />) }]} />
        <p>Socrata aclara que el token no siempre sirve para autenticar, pero que aun así hay que cuidarlo: si otro lo usa, sus peticiones cuentan contra tu cuota <Cita k='socrata-doc-app-tokens' loc='«Using your Application Token»' />.</p>

        <Emparejamiento
            titulo="Cada valor en su lugar"
            enunciado="Relaciona cada valor con el lugar donde debe vivir en un proyecto como trm-api."
            lang="text"
            etiquetaIzq="El valor"
            etiquetaDer="Dónde vive"
            izquierda={[
                'Tu token real de Socrata',
                'TRM_NIVEL_VAR=0.95, como ejemplo para quien clona',
                'La clave de Gemini del capítulo 3',
                'El umbral 0,10, con su referencia de 35 años',
                'Un nivel de 0,9 que necesita una sola prueba',
                'La URL de la base de datos que crea Render',
            ]}
            derecha={[
                'Una variable de entorno que pone la plataforma',
                'En .env.example, versionado',
                'El valor por defecto en Settings, con un comentario',
                'En tu .env o en una variable del servidor, nunca en git',
                'Un argumento: Settings(nivel_var=0.9), en la prueba',
                'En el mismo .env; Settings la ignora con extra="ignore"',
            ]}
            solucion={[3, 1, 5, 2, 4, 0]}
        />
    </div>
);

/* ------------------------------------------------------------ 3. Inyección de dependencias con Depends */

const DependenciasSection = () => (
    <div className="prose-lp">
        <h3>Quién busca a quién</h3>
        <p>Piensa en un guion de análisis que en una sola función recoge los datos, los limpia, los analiza y arma la gráfica. Funciona hasta el día en que quieres probar el análisis con otros datos: no hay por dónde meterlos sin editar la función. Las rutas de <code>trm-api</code> en <code>cap-07</code> tenían ese problema en pequeño. Cada una llamaba a <code>servicio.serie_o_502</code>, que leía la fuente de una variable del módulo, <code>servicio.fuente</code>. Para probar con la muestra congelada, las pruebas cambiaban esa variable a mano.</p>
        <p>La inyección de dependencias le da la vuelta. La ruta declara lo que necesita para trabajar, y el sistema se lo entrega <Cita k='fastapi-doc-dependencies' loc='«What is "Dependency Injection"»' />. En FastAPI, lo que se necesita se declara con <code>Depends</code>, y la documentación lo recomienda dentro de <code>Annotated</code> <Cita k='fastapi-doc-dependencies' loc='«Create a dependency, or "dependable"»' />, la misma forma de los capítulos 4 a 7. Si el mismo <code>Annotated</code> se repite en varias rutas, se guarda en un alias y se reutiliza <Cita k='fastapi-doc-dependencies' loc='«Share Annotated dependencies»' />. <code>trm-api</code> tiene cuatro alias así, en <code>src/dependencias.py</code>.</p>

        <h3>La configuración, una vez por proceso</h3>
        <CodeBlock title="src/dependencias.py (la configuración)" lang="python" code={CODIGO_DEP_SETTINGS} />
        <p>Una ruta que escribe <code>config: Config</code> recibe un <code>Settings</code> sin crearlo. <code>@lru_cache</code>, de <code>functools</code>, envuelve la función y guarda lo que devuelve para no volver a calcularlo <Cita k='python-doc-functools' loc='@functools.lru_cache' />. Como <code>get_settings</code> no recibe argumentos, guarda un solo resultado. La documentación de FastAPI recomienda esta combinación: leer un archivo del disco suele ser lento, y conviene leer el <code>.env</code> una sola vez y reutilizar el mismo objeto en todas las peticiones <Cita k='fastapi-doc-settings' loc='«Creating the Settings only once with lru_cache»' />.</p>

        <h3>La fuente, con <code>yield</code></h3>
        <CodeBlock title="src/dependencias.py (la fuente y el día de hoy)" lang="python" code={CODIGO_DEP_FUENTE} />
        <p><code>get_fuente</code> tiene su propia dependencia, <code>config: Config</code>: de ahí saca la URL, el token y el tiempo de espera. Y en lugar de <code>return</code> usa <code>yield</code>. Lo que entrega el <code>yield</code> es lo que recibe la ruta; el código que sigue corre después de la respuesta <Cita k='fastapi-doc-dependencies-yield' loc='«A database dependency with yield»' />, y el <code>finally</code> asegura que corra haya o no una excepción <Cita k='fastapi-doc-dependencies-yield' loc='«A dependency with yield and try»' />. Lo que se abre y se cierra es una <code>requests.Session</code>: las peticiones al mismo servidor que pasan por la misma sesión reutilizan la conexión <Cita k='requests-doc-advanced' loc='«Session Objects»' />.</p>
        <p><code>hoy</code> es la dependencia más pequeña posible: devuelve <code>date.today()</code>. Está ahí por las pruebas. <code>/trm/ultima</code> mira los 15 días anteriores a hoy, y una prueba que dependa del día en que se corre falla el día menos pensado.</p>

        <h3>Una dependencia de parámetros comunes</h3>
        <p>Cuatro rutas de <code>trm-api</code> hacen lo mismo al empezar: reciben <code>desde</code> y <code>hasta</code>, piden la serie del rango a la fuente y responden 502 si la fuente falla. Eso es una dependencia:</p>
        <CodeBlock title="src/dependencias.py (la serie del rango)" lang="python" code={CODIGO_DEP_SERIE} />
        <CodeBlock title="src/routers/trm.py (dos de las cuatro rutas)" lang="python" code={CODIGO_RUTAS_TRM} />
        <p><code>/trm</code> queda en una línea, y <code>/trm/revision</code> solo hace lo suyo: armar la revisión con el umbral de la configuración. La ruta del VaR declara también el rango, porque lo necesita cuando la serie viene vacía:</p>
        <CodeBlock title="src/routers/exposiciones.py (firma del VaR)" lang="python" code={CODIGO_RUTA_VAR} />
        <p>Ahora el rango se declara dos veces en la misma ruta, una en la firma y otra en <code>serie_del_rango</code>. ¿Sale dos veces en <code>/docs</code>?</p>
        <CodeBlock title="demo_parametros.py" lang="python" code={CODIGO_PARAMETROS} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_PARAMETROS} />) }]} />
        <p>No: FastAPI junta los parámetros de la ruta y de todas sus dependencias, y publica cada uno una vez. El contrato de las cuatro rutas es el mismo de <code>cap-07</code>; lo que cambió es por dentro.</p>

        <h3>En qué orden corre todo</h3>
        <p>Antes de llamar a la ruta, FastAPI resuelve sus dependencias, y las dependencias de sus dependencias. Para verlo, este guion cambia cada una por una copia con la misma firma que avisa cuando la llaman. Lo comparten los guiones de esta sección y las siguientes:</p>
        <Accordion items={[{ titulo: 'Lo que comparten los guiones (comun.py)', contenido: (<CodeBlock title="comun.py" lang="python" code={CODIGO_COMUN} />) }]} />
        <CodeBlock title="demo_arbol.py" lang="python" code={CODIGO_ARBOL} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_ARBOL} />) }]} />

        <ArbolDependencias />

        <p><code>get_settings</code> va primero, porque <code>get_fuente</code> la necesita. Después se abre la sesión, se arma la serie y corre la ruta, que también pidió <code>config</code>. Pero <code>get_settings</code> aparece una sola vez: dentro de una petición, cuando varias dependencias piden la misma, FastAPI la llama una vez y le pasa el mismo valor a todas <Cita k='fastapi-doc-sub-dependencies' loc='«Using the same dependency multiple times»' />. La sesión se cierra al final, después de que sale la respuesta.</p>

        <OrdenaPasos
            titulo="Lo que pasa con GET /trm/revision"
            enunciado={<>Ordena lo que corre cuando llega <code>GET /trm/revision?desde=2026-11-01&amp;hasta=2026-11-30</code> a <code>trm-api</code> en <code>cap-08</code>, hasta que todo termina.</>}
            lang="text"
            pasos={[
                'get_settings entrega la configuración',
                'get_fuente abre la sesión HTTP y entrega la fuente',
                'serie_del_rango pide la serie del rango a la fuente',
                'trm_revision busca los saltos con config.umbral_salto',
                'Sale la respuesta 200 hacia el cliente',
                'get_fuente cierra la sesión: el código después del yield',
            ]}
            pista="Una dependencia corre antes que quien la pide. La configuración la piden dos, pero dentro de la petición se entrega una sola vez."
        />
    </div>
);

/* ------------------------------------------------------------ 4. Dos cachés y una limpieza */

const CachesSection = () => (
    <div className="prose-lp">
        <h3><code>lru_cache</code> no es la caché de FastAPI</h3>
        <p>En la sección anterior viste dos maneras de no repetir una llamada, y es fácil confundirlas. Este guion las separa:</p>
        <CodeBlock title="demo_caches.py" lang="python" code={CODIGO_CACHES} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_CACHES} />) }]} />
        <p>Tras tres peticiones, <code>cache_info()</code> cuenta un fallo y dos aciertos: <code>Settings</code> se construyó una vez y las otras dos llamadas devolvieron el mismo objeto. Pero hubo tres llamadas, no seis, aunque en cada petición piden la configuración <code>get_fuente</code> y la ruta. Eso no lo hizo <code>lru_cache</code>: lo hizo la caché de la petición, que es de FastAPI. La aplicación pequeña de abajo lo muestra sin <code>lru_cache</code> de por medio. Con <code>use_cache=False</code>, la dependencia se vuelve a llamar aunque ya tenga un valor en esa petición <Cita k='fastapi-doc-sub-dependencies' loc='«Using the same dependency multiple times»' />.</p>

        <DosCaches />

        <p><code>lru_cache</code> agrega a la función <code>cache_info()</code>, que cuenta aciertos y fallos, y <code>cache_clear()</code>, que la vacía <Cita k='python-doc-functools' loc='@functools.lru_cache' />. Las dos sirven en las pruebas, y la segunda vuelve en la sección 5.</p>

        <Ejercicio tipo="E2"><MCQ
            pregunta={<>Alguien quita el <code>@lru_cache</code> de <code>get_settings</code> y deja todo lo demás igual. Hace tres peticiones a la ruta del VaR, que pide la configuración en la ruta y a través de <code>get_fuente</code>. ¿Cuántas veces se construye <code>Settings</code>?</>}
            opciones={[
                { texto: 'Seis: dos veces en cada una de las tres peticiones', correcta: false },
                { texto: 'Tres: una vez por petición, por la caché de FastAPI', correcta: true, justificacion: 'Dentro de una petición, FastAPI llama una sola vez a cada dependencia aunque la pidan varias. Lo que se pierde sin lru_cache es la reutilización entre peticiones: el .env se vuelve a leer y validar en cada una.' },
                { texto: 'Una: FastAPI reutiliza la configuración entre peticiones', correcta: false },
                { texto: 'Ninguna: sin lru_cache, Depends no sabe construirla', correcta: false },
            ]}
        /></Ejercicio>

        <h3>Cuándo corre la limpieza</h3>
        <p>La documentación dice que el código después del <code>yield</code> corre normalmente después de enviar la respuesta. Con <code>Depends(scope="function")</code> corre antes, apenas termina la función de la ruta <Cita k='fastapi-doc-dependencies-yield' loc='«Early exit and scope»' />. <code>get_fuente</code> usa el comportamiento normal. ¿Y si la petición falla? Este guion envuelve la aplicación con <code>AvisaRespuesta</code>, de <code>comun.py</code>, para ver cuándo sale cada respuesta:</p>
        <CodeBlock title="demo_limpieza.py" lang="python" code={CODIGO_LIMPIEZA} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_LIMPIEZA} />) }]} />
        <p>Con éxito, la respuesta sale y después se cierra la sesión: el cliente no espera a que termine la limpieza. Con un 404 lanzado por la ruta, o con un 500 por una excepción que nadie atrapa, en FastAPI 0.165.2 la sesión se cierra antes de que salga la respuesta de error. En los tres casos se cierra, y eso es lo que importa. Lo garantiza el <code>finally</code>.</p>

        <DetectaError
            titulo="Diagnostica la fuente que no cierra"
            enunciado={<>Un compañero escribió su propia <code>get_fuente</code>. Las pruebas pasan, pero en producción el número de conexiones abiertas crece cada día. <strong>¿Qué línea causa el fallo?</strong></>}
            lang="python"
            lineas={[
                'def get_fuente(config: Config) -> Iterator[FuenteTRM]:',
                '    sesion = requests.Session()',
                '    token = config.token_socrata.get_secret_value() if config.token_socrata else None',
                '    yield FuenteDatosGov(url=str(config.url_fuente), token=token,',
                '                         timeout=config.timeout_s, sesion=sesion)',
                '    sesion.close()',
            ]}
            lineaCorrecta={6}
            tipos={[
                'Error de orden: la sesión se abre antes de leer el token de la configuración.',
                'Error de manejo: el cierre no está en un finally; una excepción se lo salta.',
                'Error de tipo: una función con yield no puede declarar que devuelve un Iterator.',
                'Error de configuración: el token se lee aunque la configuración no lo traiga.',
            ]}
            tipoCorrecto={1}
            consecuencias={[
                'Cada petición que termina en error, como un 404, deja su sesión abierta.',
                'Ninguna petición cierra su sesión, ni siquiera las que terminan con un 200.',
                'Las peticiones fallan con 500 porque la fuente les llega ya cerrada.',
                'FastAPI rechaza la dependencia al arrancar, porque le falta el finally.',
            ]}
            consecuenciaCorrecta={0}
            explicacion={<>Cuando la ruta lanza una excepción, FastAPI se la devuelve a la dependencia, que la recibe en el <code>yield</code> <Cita k='fastapi-doc-dependencies-yield' loc='«Execution of dependencies with yield»' />. Sin <code>try/finally</code>, la función termina ahí mismo y <code>sesion.close()</code> nunca corre. Con éxito sí corre, y por eso las pruebas del camino feliz no lo ven. La salida de abajo lo cuenta.</>}
            impacto={<>Las demás líneas están bien: son las de <code>trm-api</code>, sin el <code>try</code>.</>}
        />
        <Accordion items={[{ titulo: 'Comprobarlo: demo_sin_finally.py', contenido: (<><CodeBlock title="demo_sin_finally.py" lang="python" code={CODIGO_SIN_FINALLY} /><CodeBlock lang="text" code={SALIDA_SIN_FINALLY} /></>) }]} />
    </div>
);

/* ------------------------------------------------------------ 5. Arrancar o no arrancar */

const ArranqueSection = () => (
    <div className="prose-lp">
        <h3>¿Cuándo se valida la configuración?</h3>
        <p><code>get_settings</code> construye <code>Settings</code> la primera vez que alguien la llama. Con solo <code>lru_cache</code> y <code>Depends</code>, ese alguien es la primera petición que la necesita. Para verlo, <code>sin_ciclo.py</code> arma las mismas rutas en una aplicación sin nada más:</p>
        <CodeBlock title="sin_ciclo.py" lang="python" code={CODIGO_SIN_CICLO} />
        <p>Y este guion lanza uvicorn dos veces con <code>TRM_NIVEL_VAR=1.5</code>, un nivel inválido: una con <code>sin_ciclo.py</code> y otra con la aplicación de <code>trm-api</code>.</p>
        <CodeBlock title="demo_arranque.py" lang="python" code={CODIGO_ARRANQUE} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_ARRANQUE} />) }]} />

        <DosArranques />

        <p>Sin nada más, el servicio arranca con una configuración que no sirve: «Application startup complete.». La prueba de vida, <code>/health</code>, responde 200, porque no usa la configuración. El error espera al primer cliente que pida la TRM, y le llega como un 500. Una plataforma que vigila el servicio con <code>/health</code>, como verás en los capítulos 11 y 12, lo daría por sano.</p>
        <p><code>trm-api</code> valida al arrancar. FastAPI acepta, en <code>FastAPI(lifespan=...)</code>, una función que maneja el arranque y el apagado, con <code>@asynccontextmanager</code> y un <code>yield</code> <Cita k='fastapi-doc-lifespan' loc='«Use a lifespan context manager»' />. Lo que va antes del <code>yield</code> corre al arrancar; lo que va después, al apagar:</p>
        <CodeBlock title="src/app.py (lo nuevo en cap-08)" lang="python" code={CODIGO_APP_CICLO} />
        <p>Con el nivel inválido, uvicorn escribe el error y «Application startup failed. Exiting.», y el proceso termina con código 3 sin haber atendido a nadie. Quien despliega lo ve en el registro del arranque. Además, <code>get_settings()</code> ya dejó la configuración en la caché, así que la primera petición no la vuelve a construir.</p>

        <Box type="info" label="FastAPI 0.166 y las dependencias de arranque">
            <p>Dos días antes de escribir este capítulo salió FastAPI 0.166.0, con una novedad: las dependencias de arranque (<em>lifespan dependencies</em>) <Cita k='fastapi-doc-release-notes' loc='0.166.0' />. Con <code>Depends(..., scope="lifespan")</code>, una dependencia se crea una vez al arrancar y se comparte entre las peticiones <Cita k='fastapi-doc-lifespan' loc='introducción' />. Para la lógica de arranque y apagado, la documentación ahora las recomienda antes que la función <code>lifespan</code>, que sigue funcionando <Cita k='fastapi-doc-lifespan' loc='«Use a lifespan context manager»' />.</p>
            <p className="mb-0">El curso fija FastAPI 0.165.2, donde el <code>scope</code> de <code>Depends</code> solo admite <code>"function"</code> y <code>"request"</code>. Por eso <code>trm-api</code> usa <code>FastAPI(lifespan=...)</code>. Cuando el curso suba de versión, <code>get_settings</code> es la candidata natural a dependencia de arranque. El capítulo 13 vuelve sobre el arranque para cargar el modelo.</p>
        </Box>

        <h3>Un error no se queda en la caché</h3>
        <p>Si la primera llamada a <code>get_settings</code> falla, ¿<code>lru_cache</code> guarda el error?</p>
        <CodeBlock title="demo_excepcion.py" lang="python" code={CODIGO_EXCEPCION} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_EXCEPCION} />) }]} />
        <p>No: una llamada que termina en excepción no deja nada guardado (<code>currsize=0</code>), y la siguiente vuelve a intentar. Pero cuando una llamada sale bien, su resultado se queda. La tercera llamada sigue viendo 0,99 aunque la variable ya diga 0,9. Es el costo de <code>lru_cache</code>: un cambio en la configuración no se ve hasta reiniciar el proceso o llamar a <code>cache_clear()</code>. Las pruebas de <code>trm-api</code> lo comprueban:</p>
        <CodeBlock title="tests/test_config.py (el arranque y la caché)" lang="python" code={CODIGO_PRUEBAS_ARRANQUE} />
        <p><code>with TestClient(app)</code> corre el <code>lifespan</code>, como uvicorn al arrancar. Sin el <code>with</code>, el cliente de pruebas no lo corre, y la prueba no vería el arranque fallido.</p>

        <h3>Una configuración por proceso</h3>
        <p>En producción, uvicorn puede lanzar varios procesos de trabajo con <code>--workers</code> <Cita k='uvicorn-doc-settings' loc='«Production»' />. Cada proceso es un programa aparte, con su propia memoria:</p>
        <CodeBlock title="demo_workers.py" lang="python" code={CODIGO_WORKERS} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_WORKERS} />) }]} />
        <p>Dos procesos, dos arranques, dos validaciones y dos cachés de <code>get_settings</code>. «Una vez» quiere decir una vez por proceso, y lo mismo vale para las dependencias de arranque de FastAPI 0.166: cada proceso crea las suyas <Cita k='fastapi-doc-lifespan' loc='«Choose what runs at startup»' />. Si cambias la configuración, reinicia el servicio entero, no un proceso.</p>

        <Comparador
            titulo="¿Dependencia o variable del módulo?"
            enunciado={<>Para que las rutas lean la configuración hay dos caminos. Compara el de <code>trm-api</code> con uno más corto.</>}
            lang="python"
            a={{ etiqueta: 'Versión A (trm-api)', codigo: CODIGO_CMP_A }}
            b={{ etiqueta: 'Versión B', codigo: CODIGO_CMP_B }}
            pregunta="Las dos leen la configuración una vez por proceso. ¿En qué se diferencian?"
            opciones={[
                { texto: 'En nada: B es la misma idea, escrita con menos líneas de código', correcta: false },
                { texto: 'B lee el .env en cada petición, y A lo lee una sola vez por proceso', correcta: false },
                { texto: 'B valida al importar; dependency_overrides no la sustituye', correcta: true, justificacion: 'En B, Settings() corre al importar config.py: cualquier import de la aplicación, incluidas las pruebas, exige una configuración válida y lee el .env de quien las corre. Y como la ruta no declara la configuración, dependency_overrides no tiene qué sustituir: hay que volver al monkeypatch del capítulo 7.' },
                { texto: 'A no puede validar al arrancar, y B sí lo hace en el lifespan', correcta: false },
            ]}
        />

        <Ejercicio tipo="E7"><MCQ
            pregunta={<>Despliegas una versión nueva de un servicio sin <code>lifespan</code>. El registro dice «Application startup complete.», la plataforma marca el servicio como sano porque <code>/health</code> responde 200, y a los diez minutos un cliente reporta un 500 en la primera ruta que usó. ¿Qué es lo más probable?</>}
            opciones={[
                { texto: 'Que la plataforma tiene un error, porque el servicio está sano', correcta: false },
                { texto: 'Que la configuración es inválida y nadie la validó al arrancar', correcta: true, justificacion: 'Es el cuadro de la figura 3: el arranque no toca la configuración, la prueba de vida tampoco, y el primer get_settings() ocurre en la primera petición. Con un lifespan que llame a get_settings(), el despliegue habría fallado en el arranque, a la vista.' },
                { texto: 'Que el cliente mandó parámetros inválidos y debió recibir un 422', correcta: false },
                { texto: 'Que lru_cache guardó una configuración vieja de la versión anterior', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 6. Pruebas con dependencias sustituidas */

const PruebasSection = () => (
    <div className="prose-lp">
        <h3>Lo que hacían las pruebas hasta <code>cap-07</code></h3>
        <CodeBlock title="tests/conftest.py (cap-07)" lang="python" code={CODIGO_CLIENTE_CAP07} />
        <p>Funcionaba, pero las pruebas tenían que saber que la fuente vivía en una variable llamada <code>servicio.fuente</code>, y los routers tenían que leerla como <code>servicio.fuente</code> en cada petición, nunca con <code>from servicio import fuente</code>. El capítulo 6 lo advertía en un comentario. Si alguien cambiaba la forma del import, la prueba seguía pasando, pero contra la fuente real.</p>

        <h3><code>dependency_overrides</code></h3>
        <p>Una aplicación de FastAPI tiene un diccionario, <code>app.dependency_overrides</code>. La clave es la dependencia original y el valor es otra función, que FastAPI llama en su lugar. Para quitar las sustituciones, el diccionario se deja vacío <Cita k='fastapi-doc-testing-dependencies' loc='«Use the app.dependency_overrides attribute»' />. Así queda el <code>conftest.py</code> de <code>cap-08</code>:</p>
        <CodeBlock title="tests/conftest.py (cap-08)" lang="python" code={CODIGO_CONFTEST} />
        <p>Tres cosas a notar:</p>
        <ul>
            <li><strong>Las pruebas nombran funciones, no variables internas.</strong> <code>get_fuente</code> es parte del diseño: cualquier ruta que la pida recibe la muestra, la importe como la importe.</li>
            <li><strong><code>Settings(_env_file=None)</code></strong> no lee ningún archivo, aunque <code>model_config</code> nombre uno <Cita k='pydantic-settings-doc' loc='«Dotenv (.env) support»' />. Sin eso, las pruebas leerían el <code>.env</code> de quien las corre, y pasarían en un computador y fallarían en otro. La documentación de FastAPI también sustituye <code>get_settings</code> en las pruebas, para darles otra configuración <Cita k='fastapi-doc-settings' loc='«Settings and testing»' />.</li>
            <li><strong><code>sustituir</code> limpia al terminar.</strong> <code>dependency_overrides</code> es del objeto <code>app</code>, que comparten todas las pruebas. Una sustitución que se queda puesta contamina la prueba siguiente.</li>
        </ul>
        <CodeBlock title="demo_overrides.py" lang="python" code={CODIGO_OVERRIDES} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_OVERRIDES} />) }]} />
        <p>Sin <code>nivel</code> en la consulta, la ruta del VaR usa el de la configuración. Con el 0,95 por defecto, noviembre no alcanza (la regla del capítulo 7). Con <code>TRM_NIVEL_VAR=0.9</code>, sí. La prueba cambió la configuración sin tocar el entorno ni ningún archivo.</p>

        <h3>Probar una dependencia sola</h3>
        <p>Una dependencia es una función, y se puede probar sin FastAPI. Para una con <code>yield</code>, <code>next()</code> la hace avanzar hasta el <code>yield</code>, y <code>close()</code> hace lo que hace FastAPI al terminar la petición:</p>
        <CodeBlock title="tests/test_config.py (la fuente cierra su sesión)" lang="python" code={CODIGO_PRUEBAS_FUENTE} />
        <p>El capítulo 10 vuelve sobre las pruebas a fondo: la fuente falsa, las pruebas de propiedad y la caché entre pruebas.</p>

        <h3>El reto</h3>
        <Ejercicio tipo="E8"><Reto
            titulo="La configuración y las dependencias en trm-api"
            solucion={<Box type="tip" label="Cómo saber que está bien">
                <ol className="list-decimal ml-5 space-y-1 mb-0">
                    <li>Con el Wi-Fi apagado, <code>python -m pytest</code> pasa entero, y ninguna prueba toca <code>servicio.fuente</code> (que ya no existe).</li>
                    <li><code>TRM_NIVEL_VAR=1.5 uvicorn app:app --app-dir src</code> termina con «Application startup failed. Exiting.»; con <code>TRM_NIVEL_VAR=0.9</code>, <code>GET /exposiciones/1/var</code> sin <code>nivel</code> responde 200 para noviembre.</li>
                    <li><code>/openapi.json</code> publica <code>desde</code> y <code>hasta</code> una sola vez en cada ruta que usa <code>serie_del_rango</code>.</li>
                    <li><code>git status</code> no muestra tu <code>.env</code>, y copiar <code>.env.example</code> a <code>.env</code> deja un servicio que arranca.</li>
                    <li>Cuando termines, compara con <code>src/config.py</code>, <code>src/dependencias.py</code>, <code>tests/conftest.py</code> y <code>tests/test_config.py</code> de la etiqueta <code>cap-08</code>.</li>
                </ol>
            </Box>}>
            <ol className="list-decimal ml-5 space-y-2">
                <li>Parte de <code>trm-api</code> en <code>cap-07</code>. Escribe <code>src/config.py</code> con <code>Settings</code>, el prefijo <code>TRM_</code> y los seis campos de esta semana; agrega <code>.env.example</code> y <code>pydantic-settings==2.16.4</code> a <code>requirements.txt</code>.</li>
                <li>Escribe <code>src/dependencias.py</code>: <code>get_settings</code> con <code>lru_cache</code>, <code>get_fuente</code> con <code>yield</code> y <code>try/finally</code>, <code>hoy</code> y <code>serie_del_rango</code>, con sus alias.</li>
                <li>Cambia las rutas para que reciban la serie, la fuente, el día de hoy y la configuración con esos alias, y quita de <code>servicio.py</code> lo que ya no se usa. El nivel del VaR pasa a ser opcional.</li>
                <li>Agrega el <code>lifespan</code> que valida la configuración al arrancar.</li>
                <li>Cambia <code>conftest.py</code> a <code>dependency_overrides</code> y escribe las pruebas de la configuración: el orden de las fuentes, las claves ajenas, el token oculto, el arranque fallido y el cierre de la sesión.</li>
            </ol>
            <p className="mb-0"><strong>Entregas:</strong> el enlace a tu copia de <code>trm-api</code>, con un commit por paso.</p>
        </Reto></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 7. El trabajo autónomo */

const AutonomoSection = () => (
    <div className="prose-lp">
        <p>El syllabus pide para esta semana implementar la carga de la configuración de tu proyecto desde variables de entorno. Es lo que <code>trm-api</code> hizo en las secciones 2 a 6, ahora con tus valores.</p>
        <h3>Qué haces</h3>
        <ol className="list-decimal ml-5 space-y-2">
            <li>Una clase <code>Settings</code> con un prefijo propio de tu proyecto y un campo por cada valor que pueda cambiar entre despliegues. Si un valor queda en el código, el README dice por qué no es configuración.</li>
            <li><code>.env.example</code> versionado, con todas las variables y ningún secreto, y <code>.env</code> en <code>.gitignore</code>. Los secretos son <code>SecretStr</code>.</li>
            <li><code>get_settings</code> con <code>lru_cache</code>, inyectada con <code>Depends</code> en las rutas que la usan, y validada en un <code>lifespan</code>.</li>
            <li>Al menos una dependencia propia que usen dos rutas o más, como <code>serie_del_rango</code>. Si tu proyecto abre algo que hay que cerrar, la dependencia usa <code>yield</code> y <code>try/finally</code>.</li>
            <li>Si tu proyecto ya tiene base de datos, la aplicación honra <code>DATABASE_URL</code>.</li>
            <li>Las pruebas sustituyen las dependencias con <code>dependency_overrides</code>, no leen tu <code>.env</code> y comprueban que una configuración inválida no deja arrancar.</li>
        </ol>

        <h3>Rúbrica</h3>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Criterio</th><th>%</th><th>Logrado</th><th>En proceso</th><th>No logrado</th></tr></thead>
                <tbody>
                    <tr><td>Configuración fuera del código</td><td>25 %</td><td>Todo lo que cambia entre despliegues está en <code>Settings</code>, con prefijo y tipos; lo que quedó en el código tiene su razón en el README.</td><td>Hay <code>Settings</code>, pero quedan valores de despliegue en el código sin justificar.</td><td>No hay <code>Settings</code>, o la configuración se lee con <code>os.environ</code> sin validar.</td></tr>
                    <tr><td>Secretos</td><td>20 %</td><td><code>.env.example</code> sin secretos con el que el servicio arranca, <code>.env</code> ignorado y secretos como <code>SecretStr</code>; ningún secreto en el historial.</td><td>Falta <code>.env.example</code>, o algún secreto es un <code>str</code> que sale al imprimir.</td><td>Hay un secreto versionado, en el código o en el historial.</td></tr>
                    <tr><td>Inyección y arranque</td><td>25 %</td><td><code>get_settings</code> con <code>lru_cache</code> y <code>Depends</code>, validada en el <code>lifespan</code>; una dependencia común en dos rutas o más.</td><td>Las rutas reciben la configuración, pero no se valida al arrancar, o no hay dependencia común.</td><td>Las rutas crean su propia configuración o la leen de una variable del módulo.</td></tr>
                    <tr><td>Pruebas</td><td>20 %</td><td>Con <code>dependency_overrides</code>, sin leer el <code>.env</code>, y una prueba del arranque fallido; <code>python -m pytest</code> pasa con el Wi-Fi apagado.</td><td>Hay pruebas, pero alguna lee el <code>.env</code> o usa la red.</td><td>No hay pruebas, o no pasan.</td></tr>
                    <tr><td>README</td><td>10 %</td><td>Dice cómo configurar el servicio: qué copiar, desde dónde lanzarlo y qué variables existen.</td><td>Lo dice a medias.</td><td>No lo dice.</td></tr>
                    <tr><td><strong>Total</strong></td><td><strong>100 %</strong></td><td colSpan={3}></td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>adaptada de la rúbrica de la actividad evaluativa de la versión anterior de este capítulo</Fuente>
        <p>Este trabajo es insumo de los criterios B1 y B2 del Taller del Corte II, que ya evalúan <code>.env.example</code>, <code>BaseSettings</code> con <code>lru_cache</code> y <code>Depends</code>, y <code>DATABASE_URL</code>: no se califica dos veces lo mismo.</p>
        <Box type="warn" label="Condición de entrada: trabajo propio">
            <p className="mb-0">Un trabajo cuyo dominio o cuyo código coincida con <code>trm-api</code> o con el de otro estudiante no se califica y se remite al procedimiento de integridad académica. No es un criterio con puntaje: es el umbral para que el trabajo entre a calificación. Lo mismo vale para el código generado con IA sin declarar, según la política de uso del curso.</p>
        </Box>
        <p><strong>Entregas:</strong> el enlace al repositorio de tu proyecto. La fecha de la entrega la fija el docente en la plataforma del curso.</p>
        <p>En la sustentación, el docente puede pedirte que expliques cualquiera de tus decisiones: por qué un valor es configuración o no lo es, qué pasa si falta una variable y en qué orden corren tus dependencias.</p>
    </div>
);

/* ------------------------------------------------------------ 8. Síntesis */

const SintesisSection = () => (
    <div className="prose-lp">
        <h3>Lo que aprendió a hacer tu proyecto</h3>
        <Pipeline steps={[
            { num: 1, title: 'Separar', desc: 'Lo que cambia entre despliegues sale del código y va a Settings' },
            { num: 2, title: 'Proteger', desc: 'Los secretos, en .env o en el servidor, nunca en git; .env.example sí' },
            { num: 3, title: 'Declarar', desc: 'Las rutas piden con Depends lo que necesitan, y FastAPI lo entrega' },
            { num: 4, title: 'Reutilizar', desc: 'La configuración, una vez por proceso; la serie del rango, en cuatro rutas' },
            { num: 5, title: 'Cerrar', desc: 'Lo que se abre con yield se cierra en un finally' },
            { num: 6, title: 'Arrancar o no', desc: 'Una configuración inválida no deja arrancar el servicio' },
        ]} />

        <h3>Puente al capítulo 9</h3>
        <p>Las exposiciones de <code>trm-api</code> siguen en un diccionario, y se pierden cada vez que el servicio se reinicia. En el capítulo 9 pasan a una base de datos. El patrón ya lo tienes: <code>get_db</code> abre una sesión de la base, la entrega con <code>yield</code> y la cierra en un <code>finally</code>, como <code>get_fuente</code> con su sesión HTTP. La URL de la base entra a <code>Settings</code> con el alias de <code>DATABASE_URL</code>, y las pruebas cambian la base real por una de prueba con <code>dependency_overrides</code>.</p>

        <Quiz titulo="Comprueba lo que entendiste" preguntas={[
            {
                pregunta: 'El .env dice TRM_NIVEL_VAR=0.99 y la terminal exportó TRM_NIVEL_VAR=0.9. ¿Con qué nivel arranca trm-api?',
                opciones: [
                    { texto: '0.99, porque el .env es el archivo del proyecto', correcta: false },
                    { texto: '0.9, porque el entorno gana al .env', correcta: true },
                    { texto: '0.95, porque los dos se anulan entre sí', correcta: false },
                    { texto: 'Ninguno: Settings rechaza dos valores para un campo', correcta: false },
                ],
                justificacion: 'El orden es argumento, variable de entorno, .env y valor por defecto. Así la plataforma de despliegue corrige el .env sin editarlo.',
            },
            {
                pregunta: 'En una petición, get_fuente y la ruta piden Config. ¿Qué hace que get_settings se llame una sola vez en esa petición?',
                opciones: [
                    { texto: 'El @lru_cache que decora a get_settings', correcta: false },
                    { texto: 'El SecretStr del token, que se lee una vez', correcta: false },
                    { texto: 'El lifespan, que ya la llamó al arrancar', correcta: false },
                    { texto: 'La caché de la petición, que es de FastAPI', correcta: true },
                ],
                justificacion: 'Sin lru_cache también se llamaría una vez por petición. lru_cache hace otra cosa: que esa llamada devuelva el mismo Settings en todas las peticiones del proceso.',
            },
            {
                pregunta: 'Una ruta lanza HTTPException(404). ¿Corre el código después del yield de get_fuente?',
                opciones: [
                    { texto: 'Solo si está dentro de un finally', correcta: true },
                    { texto: 'Siempre: FastAPI lo corre pase lo que pase', correcta: false },
                    { texto: 'Nunca: con un error la dependencia se abandona', correcta: false },
                    { texto: 'Solo si la ruta es async def', correcta: false },
                ],
                justificacion: 'FastAPI lanza la excepción dentro de la dependencia, en el yield. Sin try/finally, la función termina ahí y la limpieza no corre.',
            },
            {
                pregunta: 'Sin lifespan, con TRM_NIVEL_VAR=1.5, ¿qué pasa al lanzar uvicorn?',
                opciones: [
                    { texto: 'No arranca: escribe el error de validación y termina el proceso', correcta: false },
                    { texto: 'Arranca, y la primera ruta que usa la configuración da 500', correcta: true },
                    { texto: 'Arranca y usa 0.95, el valor por defecto de Settings', correcta: false },
                    { texto: 'Arranca, y cada ruta responde 422 al cliente que la llame', correcta: false },
                ],
                justificacion: 'Con lru_cache y Depends, Settings se construye en la primera llamada a get_settings, que ocurre en la primera petición que la pide. El lifespan adelanta esa llamada al arranque.',
            },
            {
                pregunta: '¿Por qué conftest.py sustituye get_settings por Settings(_env_file=None)?',
                opciones: [
                    { texto: 'Porque sin el .env las pruebas corren más rápido', correcta: false },
                    { texto: 'Para que las pruebas no lean el .env de quien las corre', correcta: true },
                    { texto: 'Porque Settings no se puede crear dentro de pytest', correcta: false },
                    { texto: 'Para que el token de Socrata quede oculto en las pruebas', correcta: false },
                ],
                justificacion: 'Con el .env de cada quien, una prueba podría pasar en un computador y fallar en otro. Sin archivo, cuentan los valores por defecto y lo que la prueba pase como argumento.',
            },
        ]} />

        <h3>Para practicar</h3>
        <p>Lugares para practicar; las fuentes del capítulo están en la lista de referencias:</p>
        <ul>
            <li><a href="https://fastapi.tiangolo.com/tutorial/dependencies/global-dependencies/" target="_blank" rel="noopener">«Global Dependencies»</a>, de la documentación de FastAPI: dependencias que se aplican a todas las rutas de la aplicación.</li>
            <li><a href="https://fastapi.tiangolo.com/advanced/advanced-dependencies/" target="_blank" rel="noopener">«Advanced Dependencies»</a>, de la documentación de FastAPI: dependencias con parámetros, escritas como clases.</li>
        </ul>

        <Referencias />
    </div>
);
