/* ============================================================
   CAPÍTULO 9 — secciones propias, reescritas a mano (2026-12-13)

   Salen del plan PLAN_TAREA_CAPITULO_09_CONTENIDO.md (C9-A a C9-K, aprobado
   por el docente el 2026-12-13) y de la línea base del vault. Reglas:
    · Toda salida que se muestra salió de ejecutar el bloque con Python 3.14.4
      (SQLAlchemy 2.1.10, Alembic 1.20.1, SQLite 3.53.0, fastapi 0.165.2,
      pydantic 2.14.4, pydantic-settings 2.16.4, uvicorn 0.56.0) el
      2026-12-13, sobre trm-api (etiqueta cap-09) y la muestra congelada de
      noviembre, sin red. Los tiempos de la carga masiva y el arranque con
      uvicorn se midieron una vez y van congelados.
    · Toda afirmación sobre el mundo lleva <Cita> con su pasaje en
      Vault/Afirmaciones y su fila en _fuentes/afirmaciones/09.yaml.
    · SQLite en todo el capítulo; PostgreSQL llega con Render en el 12 (C9-G).
    · Tuteo (C1-H). Una sola numeración: la de la barra lateral.
   ============================================================ */

const CODIGO_REINICIO = `"""Dos procesos seguidos: el primero crea una exposición y el segundo las lista. Con cap-08 y con cap-09."""
import os, pathlib, subprocess, sys, tempfile
AQUI = pathlib.Path(__file__).parent
PROCESO = """
import sys; sys.path.insert(0, "src")
from fastapi.testclient import TestClient
from app import app
with TestClient(app) as cliente:  # con «with»: corre el lifespan, como al lanzar uvicorn
    if sys.argv[1] == "crear":
        r = cliente.post("/exposiciones", json={"nombre": "exportación de café", "monto_usd": 120000})
        print("  proceso 1: POST /exposiciones ->", r.status_code)
    else:
        print("  proceso 2: GET /exposiciones ->", [e["nombre"] for e in cliente.get("/exposiciones").json()])
"""


def correr(carpeta, accion, entorno):
    r = subprocess.run([sys.executable, "-c", PROCESO, accion], cwd=carpeta, env=entorno, capture_output=True, text=True)
    print(r.stdout.rstrip() or r.stderr.strip().splitlines()[-1])


entorno = {k: v for k, v in os.environ.items() if not k.startswith("TRM_") and k != "DATABASE_URL"}
print("cap-08, las exposiciones en un diccionario:")
for accion in ("crear", "listar"):
    correr(AQUI / "c08", accion, entorno)

with tempfile.TemporaryDirectory() as carpeta:
    entorno["DATABASE_URL"] = f"sqlite:///{carpeta}/trm.db"
    subprocess.run([sys.executable, "-m", "alembic", "upgrade", "head"], cwd=AQUI, env=entorno, check=True, capture_output=True)
    print("cap-09, las exposiciones en la tabla exposicion:")
    for accion in ("crear", "listar"):
        correr(AQUI, accion, entorno)`;

const SALIDA_REINICIO = `cap-08, las exposiciones en un diccionario:
  proceso 1: POST /exposiciones -> 201
  proceso 2: GET /exposiciones -> []
cap-09, las exposiciones en la tabla exposicion:
  proceso 1: POST /exposiciones -> 201
  proceso 2: GET /exposiciones -> ['exportación de café']`;

const CODIGO_TRES_FORMAS = `"""La misma consulta de tres maneras: SQL en texto, Core y ORM, sobre la tabla exposicion de trm-api."""
from sqlalchemy import insert, select, text
from sqlalchemy.orm import Session

from comun import Contador, motor_en_memoria
from db.tablas import Base, ExposicionFila

motor = motor_en_memoria()
EXPOSICION = Base.metadata.tables["exposicion"]  # la Table de Core que hay detrás de la clase ExposicionFila
with motor.begin() as c:
    c.execute(insert(EXPOSICION), [{"nombre": "exportación de café", "monto_usd": 120000},
                                   {"nombre": "importación de maquinaria", "monto_usd": 45000},
                                   {"nombre": "deuda en dólares", "monto_usd": 300000}])
Contador(motor, mostrar=True)

print("1. SQL en texto, con text()")
with motor.connect() as c:
    filas = c.execute(text("SELECT nombre FROM exposicion WHERE monto_usd > :minimo ORDER BY monto_usd"), {"minimo": 100000})
    print("   ->", filas.scalars().all())

print("2. Core: la tabla y select()")
with motor.connect() as c:
    consulta = select(EXPOSICION.c.nombre).where(EXPOSICION.c.monto_usd > 100000).order_by(EXPOSICION.c.monto_usd)
    print("   ->", c.execute(consulta).scalars().all())

print("3. ORM: la clase y una Session")
with Session(motor) as sesion:
    filas = sesion.scalars(select(ExposicionFila).where(ExposicionFila.monto_usd > 100000).order_by(ExposicionFila.monto_usd)).all()
    print("   ->", [f.nombre for f in filas], "| cada una es un", type(filas[0]).__name__)`;

const SALIDA_TRES_FORMAS = `1. SQL en texto, con text()
   SQL: SELECT nombre FROM exposicion WHERE monto_usd > ? ORDER BY monto_usd (100000,)
   -> ['exportación de café', 'deuda en dólares']
2. Core: la tabla y select()
   SQL: SELECT exposicion.nombre FROM exposicion WHERE exposicion.monto_usd > ? ORDER BY exposicion.monto_usd (100000,)
   -> ['exportación de café', 'deuda en dólares']
3. ORM: la clase y una Session
   SQL: SELECT exposicion.id, exposicion.nombre, exposicion.monto_usd FROM exposicion WHERE exposicion.monto_usd > ? ORDER BY exposicion.monto_usd (100000,)
   -> ['exportación de café', 'deuda en dólares'] | cada una es un ExposicionFila`;

const CODIGO_COMUN = `"""Lo que comparten los guiones del capítulo: trm-api (cap-09) sin red, con una base en memoria, la muestra de
noviembre y un hoy fijo."""
import logging, os, pathlib, sys
from datetime import date
AQUI = pathlib.Path(__file__).parent
sys.path.insert(0, str(AQUI / "src"))
for nombre in [n for n in os.environ if n.upper().startswith("TRM_") or n.upper() == "DATABASE_URL"]:
    del os.environ[nombre]  # cada guion empieza sin configuración heredada de la terminal
from sqlalchemy import Engine, event
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool
from config import Settings
from db.sesion import crear_motor
from db.tablas import Base
from dependencias import get_db, get_fuente, get_settings, hoy
from fuentes import FuenteMuestra
NOVIEMBRE = AQUI / "tests" / "datos" / "trm_2026_11.json"
HISTORIA = AQUI / "tests" / "datos" / "trm_historia.json"
logging.getLogger("trm_api.rechazos").disabled = True


def motor_en_memoria() -> Engine:
    """Una base vacía en memoria, con las tablas de trm-api, como la de tests/conftest.py."""
    motor = crear_motor("sqlite://", poolclass=StaticPool, connect_args={"check_same_thread": False})
    Base.metadata.create_all(motor)
    return motor


def sin_red(app, motor, fuente=None, dia=date(2026, 11, 30)):
    """La configuración por defecto, la base del guion, la muestra de noviembre y el 30 de noviembre como hoy."""
    app.dependency_overrides[get_settings] = lambda: Settings(_env_file=None)
    app.dependency_overrides[get_fuente] = lambda: fuente or FuenteMuestra(NOVIEMBRE)
    app.dependency_overrides[hoy] = lambda: dia

    def db():
        with Session(motor) as sesion:
            yield sesion
    app.dependency_overrides[get_db] = db


class Contador:
    """Cuenta las sentencias que el motor manda a la base y, si se le pide, las imprime."""

    def __init__(self, motor: Engine, mostrar: bool = False):
        self.n, self.mostrar = 0, mostrar
        event.listen(motor, "before_cursor_execute", self._una)

    def _una(self, conexion, cursor, sql, parametros, contexto, varias):
        self.n += 1
        if self.mostrar:
            print("   SQL:", " ".join(sql.split()), parametros if not varias else f"[{len(parametros)} filas]")


class AvisaRespuesta:
    """Envuelve la aplicación e imprime cuándo sale la respuesta hacia el cliente."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        async def enviar(mensaje):
            if mensaje["type"] == "http.response.start":
                print(f"  -> sale la respuesta: {mensaje['status']}")
            await send(mensaje)
        await self.app(scope, receive, enviar)`;

const CODIGO_INYECCION = `"""Una consulta armada con un f-string frente a una con parámetros, con el módulo sqlite3 de la biblioteca estándar."""
import sqlite3

con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE exposicion (id INTEGER PRIMARY KEY, nombre TEXT, monto_usd REAL)")
con.executemany("INSERT INTO exposicion (nombre, monto_usd) VALUES (?, ?)",
                [("exportación de café", 120000), ("importación de maquinaria", 45000)])


def con_fstring(nombre):
    return con.execute(f"SELECT id, nombre FROM exposicion WHERE nombre = '{nombre}'").fetchall()


def con_parametro(nombre):
    return con.execute("SELECT id, nombre FROM exposicion WHERE nombre = ?", (nombre,)).fetchall()


for entrada in ["exportación de café", "x' OR '1'='1", "x'; DROP TABLE exposicion; --"]:
    print(f"nombre = {entrada!r}")
    for buscar in (con_fstring, con_parametro):
        try:
            print(f"  {buscar.__name__}: {buscar(entrada)}")
        except sqlite3.Error as e:
            print(f"  {buscar.__name__}: {type(e).__name__}: {e}")
print("filas que quedan en exposicion:", con.execute("SELECT count(*) FROM exposicion").fetchone()[0])`;

const SALIDA_INYECCION = `nombre = 'exportación de café'
  con_fstring: [(1, 'exportación de café')]
  con_parametro: [(1, 'exportación de café')]
nombre = "x' OR '1'='1"
  con_fstring: [(1, 'exportación de café'), (2, 'importación de maquinaria')]
  con_parametro: []
nombre = "x'; DROP TABLE exposicion; --"
  con_fstring: ProgrammingError: You can only execute one statement at a time.
  con_parametro: []
filas que quedan en exposicion: 2`;

const SALIDA_POSTGRES = `PostgreSQL PostgreSQL 16.2 on aarch64-apple-darwin2
  psycopg2: el f-string corrió sin error
  psycopg2: ¿la tabla usuarios sigue? -> False
  psycopg: el f-string corrió sin error
  psycopg: ¿la tabla usuarios sigue? -> False
VARCHAR(50) en PostgreSQL: DataError (psycopg.errors.StringDataRightTruncation) value too long for type character varying(50)
listener del capítulo con PostgreSQL: conecta y consulta -> 1
URL postgresql:// a secas usa el driver: psycopg`;

const CODIGO_LIGAR = `"""Qué le manda SQLAlchemy a la base cuando la consulta lleva un parámetro: text() y select() de Core."""
from sqlalchemy import Column, Integer, MetaData, String, Table, create_engine, event, select, text

motor = create_engine("sqlite://")
exposicion = Table("exposicion", MetaData(), Column("id", Integer, primary_key=True), Column("nombre", String))
with motor.begin() as c:
    exposicion.create(c)
    c.execute(exposicion.insert(), [{"nombre": "exportación de café"}])


@event.listens_for(motor, "before_cursor_execute")
def ver(conexion, cursor, sql, parametros, contexto, varias):
    print(f"   a la base: {' '.join(sql.split())!r}  parámetros: {parametros}")


peligrosa = "x' OR '1'='1"
with motor.connect() as c:
    print("text() con :nombre")
    print("   filas:", c.execute(text("SELECT id, nombre FROM exposicion WHERE nombre = :nombre"), {"nombre": peligrosa}).all())
    print("select() de Core")
    print("   filas:", c.execute(select(exposicion).where(exposicion.c.nombre == peligrosa)).all())`;

const SALIDA_LIGAR = `text() con :nombre
   a la base: 'SELECT id, nombre FROM exposicion WHERE nombre = ?'  parámetros: ("x' OR '1'='1",)
   filas: []
select() de Core
   a la base: 'SELECT exposicion.id, exposicion.nombre FROM exposicion WHERE exposicion.nombre = ?'  parámetros: ("x' OR '1'='1",)
   filas: []`;

const CODIGO_PRECARGA = `"""Cargar de una vez la historia de la TRM en la caché (capítulo 9), con SQLAlchemy Core.

Para miles de filas no hacen falta objetos: una sola sentencia INSERT con la lista de valores (executemany).
Uso, desde la raíz y con la base ya migrada:  PYTHONPATH=src python -m db.precarga tests/datos/trm_historia.json
"""
import json
import pathlib
import sys

from sqlalchemy import Connection, func, insert, select

from db.tablas import Base
from modelos import ObservacionTRM

OBSERVACIONES = Base.metadata.tables["observacion_trm"]  # la Table de Core, sin la clase del ORM
CONSULTAS = Base.metadata.tables["consulta_fuente"]


def precargar(conexion: Connection, crudas: list[dict]) -> int:
    """Valida las filas crudas, las inserta y anota el rango como ya consultado. Solo sobre una caché vacía."""
    if conexion.scalar(select(func.count()).select_from(OBSERVACIONES)):
        raise ValueError("la caché ya tiene observaciones: la precarga es para una base vacía")
    observaciones = [ObservacionTRM.model_validate(c) for c in crudas]  # a la base solo entra lo validado
    conexion.execute(insert(OBSERVACIONES), [{"desde": o.desde, "hasta": o.hasta, "valor": o.valor} for o in observaciones])
    conexion.execute(insert(CONSULTAS), {"desde": observaciones[0].desde, "hasta": observaciones[-1].hasta})
    return len(observaciones)


if __name__ == "__main__":
    from db.sesion import motor_para
    from dependencias import get_settings

    crudas = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))
    with motor_para(get_settings().database_url).begin() as conexion:  # begin(): commit al salir, rollback si falla
        print(f"{precargar(conexion, crudas)} observaciones precargadas")`;

const CODIGO_CARGA_MASIVA = `"""Las 8401 observaciones de la historia de la TRM, de tres maneras, en una base en archivo vacía cada vez.

Mide el tiempo (la mediana de 5 corridas) y cuenta las llamadas a la base. Las filas se validan una sola vez
antes de empezar: lo que se mide es solo la escritura.
"""
import json, statistics, tempfile, time

from sqlalchemy import insert
from sqlalchemy.orm import Session

from comun import HISTORIA, Contador
from db.sesion import crear_motor
from db.tablas import Base, ObservacionFila
from modelos import ObservacionTRM

filas = [{"desde": o.desde, "hasta": o.hasta, "valor": o.valor}
         for o in (ObservacionTRM.model_validate(c) for c in json.loads(HISTORIA.read_text(encoding="utf-8")))]
OBSERVACIONES = Base.metadata.tables["observacion_trm"]


def orm_objetos(motor):
    with Session(motor) as sesion:
        sesion.add_all([ObservacionFila(**f) for f in filas])
        sesion.commit()


def orm_insert(motor):
    with Session(motor) as sesion:
        sesion.execute(insert(ObservacionFila), filas)
        sesion.commit()


def core_insert(motor):
    with motor.begin() as conexion:
        conexion.execute(insert(OBSERVACIONES), filas)


print(f"{len(filas)} observaciones")
for cargar in (orm_objetos, orm_insert, core_insert):
    tiempos = []
    for _ in range(5):
        with tempfile.TemporaryDirectory() as carpeta:
            motor = crear_motor(f"sqlite:///{carpeta}/trm.db")
            Base.metadata.create_all(motor)
            llamadas = Contador(motor)
            inicio = time.perf_counter()
            cargar(motor)
            tiempos.append(time.perf_counter() - inicio)
            motor.dispose()
    print(f"{cargar.__name__:12} {statistics.median(tiempos) * 1000:7.0f} ms   {llamadas.n} llamadas a la base")`;

const SALIDA_CARGA_MASIVA = `8401 observaciones
orm_objetos      116 ms   9 llamadas a la base
orm_insert        24 ms   1 llamadas a la base
core_insert       17 ms   1 llamadas a la base`;

const CODIGO_RESUMEN = `"""Un resumen que es más fácil en SQL: el promedio mensual de la TRM desde una fecha, con text() y un parámetro."""
import json

from sqlalchemy import text

from comun import HISTORIA, motor_en_memoria
from db.precarga import precargar

motor = motor_en_memoria()
with motor.begin() as conexion:
    precargar(conexion, json.loads(HISTORIA.read_text(encoding="utf-8")))

RESUMEN = text("""
    SELECT substr(desde, 1, 7) AS mes, count(*) AS dias, round(avg(valor), 2) AS promedio
    FROM observacion_trm
    WHERE desde >= :desde
    GROUP BY mes
    ORDER BY mes
""")
with motor.connect() as conexion:
    for fila in conexion.execute(RESUMEN, {"desde": "2026-07-01"}):  # en SQLite, una fecha se guarda como texto AAAA-MM-DD
        print(fila.mes, fila.dias, fila.promedio)`;

const SALIDA_RESUMEN = `2026-07 21 3272.01
2026-08 19 3126.78
2026-09 21 3184.33
2026-10 22 3198.62
2026-11 16 3365.58
2026-12 6 3497.63`;

const CODIGO_TABLAS_EXPOSICION = `class Base(DeclarativeBase):
    pass


class ExposicionFila(Base):
    """Una exposición guardada: lo que en los capítulos 6 a 8 vivía en un diccionario."""

    __tablename__ = "exposicion"
    __table_args__ = (
        # La regla de ExposicionNueva (monto_usd > 0), también en la base. En __table_args__ y con nombre:
        # así --autogenerate la escribe al crear la tabla; dentro de mapped_column no la habría visto.
        CheckConstraint("monto_usd > 0", name="monto_positivo"),
        # Sin AUTOINCREMENT, SQLite le da a una fila nueva el id más alto + 1: si se borra la última, su id se reusa,
        # y el capítulo 6 prometió que no. PostgreSQL no reusa ids; en SQLite hay que pedirlo.
        {"sqlite_autoincrement": True},
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str] = mapped_column(String(80), unique=True)
    monto_usd: Mapped[float] = mapped_column(Float)

    # Uno a muchos: una exposición, sus cálculos de VaR. Al borrar la exposición se borran sus cálculos.
    calculos: Mapped[list["CalculoVaR"]] = relationship(
        back_populates="exposicion", cascade="all, delete-orphan", order_by="CalculoVaR.id"
    )


class CalculoVaR(Base):
    """El histórico de resultados: cada VaR que el servicio calculó, con lo que hizo falta para repetirlo."""

    __tablename__ = "calculo_var"

    id: Mapped[int] = mapped_column(primary_key=True)
    creado_en: Mapped[datetime] = mapped_column(DateTime, server_default=func.current_timestamp())
    exposicion_id: Mapped[int] = mapped_column(ForeignKey("exposicion.id"))
    desde: Mapped[date]
    hasta: Mapped[date]
    nivel: Mapped[float]
    n_rendimientos: Mapped[int]
    var_cop: Mapped[float]

    exposicion: Mapped[ExposicionFila] = relationship(back_populates="calculos")`;

const CODIGO_DDL = `"""El CREATE TABLE que SQLAlchemy arma para SQLite a partir de dos clases de db/tablas.py."""
from sqlalchemy.dialects import sqlite
from sqlalchemy.schema import CreateTable

from comun import Base

for nombre in ("exposicion", "calculo_var"):
    print(str(CreateTable(Base.metadata.tables[nombre]).compile(dialect=sqlite.dialect())).strip())
    print()`;

const SALIDA_DDL = `CREATE TABLE exposicion (
	id INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT, 
	nombre VARCHAR(80) NOT NULL, 
	monto_usd FLOAT NOT NULL, 
	CONSTRAINT monto_positivo CHECK (monto_usd > 0), 
	UNIQUE (nombre)
)

CREATE TABLE calculo_var (
	id INTEGER NOT NULL, 
	creado_en DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL, 
	exposicion_id INTEGER NOT NULL, 
	desde DATE NOT NULL, 
	hasta DATE NOT NULL, 
	nivel DOUBLE NOT NULL, 
	n_rendimientos INTEGER NOT NULL, 
	var_cop DOUBLE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(exposicion_id) REFERENCES exposicion (id)
)`;

const CODIGO_CLAVES = `"""Un cálculo de VaR de una exposición que no existe: con las claves foráneas apagadas (lo normal en SQLite) y encendidas."""
from datetime import date

from sqlalchemy import create_engine, insert, text
from sqlalchemy.exc import IntegrityError

from comun import Base
from db.sesion import crear_motor

CALCULO = Base.metadata.tables["calculo_var"]
HUERFANO = {"exposicion_id": 99, "desde": date(2026, 11, 3), "hasta": date(2026, 11, 20),
            "nivel": 0.9, "n_rendimientos": 12, "var_cop": 1.0}

for nombre, motor in [("create_engine", create_engine("sqlite://")), ("crear_motor de trm-api", crear_motor("sqlite://"))]:
    Base.metadata.create_all(motor)
    with motor.connect() as c:
        print(f"{nombre}: PRAGMA foreign_keys = {c.execute(text('PRAGMA foreign_keys')).scalar()}")
        try:
            c.execute(insert(CALCULO), HUERFANO)
            c.commit()
            print("   el cálculo de la exposición 99 (que no existe) quedó guardado")
        except IntegrityError as e:
            print(f"   IntegrityError: {e.orig}")`;

const SALIDA_CLAVES = `create_engine: PRAGMA foreign_keys = 0
   el cálculo de la exposición 99 (que no existe) quedó guardado
crear_motor de trm-api: PRAGMA foreign_keys = 1
   IntegrityError: FOREIGN KEY constraint failed`;

const CODIGO_MOTOR = `"""El motor de la base (capítulo 9): uno por URL y por proceso. La sesión por petición (get_db) está en dependencias.py."""
from functools import lru_cache

from sqlalchemy import Engine, create_engine, event


def crear_motor(url: str, **opciones) -> Engine:
    """Un motor para la URL. Si es SQLite, cada conexión nueva activa las claves foráneas."""
    motor = create_engine(url, **opciones)
    if motor.dialect.name == "sqlite":
        @event.listens_for(motor, "connect")
        def _claves_foraneas(conexion_dbapi, _registro):
            conexion_dbapi.execute("PRAGMA foreign_keys = ON")
    return motor


@lru_cache
def motor_para(url: str) -> Engine:
    """El motor de la URL, creado la primera vez que se pide y reusado después: guarda el pool de conexiones."""
    return crear_motor(url)`;

const CODIGO_TIPOS = `"""Lo que SQLite hace con los tipos: VARCHAR(80) no limita el largo, y en una columna FLOAT cabe un texto."""
from sqlalchemy import text

from comun import motor_en_memoria

motor = motor_en_memoria()
with motor.begin() as c:
    c.execute(text("INSERT INTO exposicion (nombre, monto_usd) VALUES (:nombre, 120000)"), {"nombre": "x" * 1000})
    print("un nombre de 1000 caracteres en VARCHAR(80):", c.execute(text("SELECT length(nombre) FROM exposicion")).scalar())
    c.execute(text("INSERT INTO exposicion (nombre, monto_usd) VALUES ('texto', 'tres mil')"))
    fila = c.execute(text("SELECT monto_usd, typeof(monto_usd) FROM exposicion WHERE nombre = 'texto'")).one()
    print("monto_usd = 'tres mil' en una columna FLOAT con CHECK (monto_usd > 0):", tuple(fila))`;

const SALIDA_TIPOS = `un nombre de 1000 caracteres en VARCHAR(80): 1000
monto_usd = 'tres mil' en una columna FLOAT con CHECK (monto_usd > 0): ('tres mil', 'text')`;

const CODIGO_AUTOINC = `"""¿Se reusa el id de la última fila borrada? Sin AUTOINCREMENT y con AUTOINCREMENT, en SQLite."""
from sqlalchemy import Column, Integer, MetaData, String, Table, create_engine, delete, insert, select

motor = create_engine("sqlite://")
datos = MetaData()
tablas = [Table("sin_autoincrement", datos, Column("id", Integer, primary_key=True), Column("nombre", String)),
          Table("con_autoincrement", datos, Column("id", Integer, primary_key=True), Column("nombre", String),
                sqlite_autoincrement=True)]
datos.create_all(motor)
with motor.begin() as c:
    for tabla in tablas:
        c.execute(insert(tabla), [{"nombre": n} for n in ("café", "maquinaria", "deuda")])
        c.execute(delete(tabla).where(tabla.c.id == 3))  # se borra la última
        nuevo = c.execute(insert(tabla).values(nombre="flores")).inserted_primary_key[0]
        print(f"{tabla.name}: ids {c.execute(select(tabla.c.id)).scalars().all()} (la nueva recibió el {nuevo})")`;

const SALIDA_AUTOINC = `sin_autoincrement: ids [1, 2, 3] (la nueva recibió el 3)
con_autoincrement: ids [1, 2, 4] (la nueva recibió el 4)`;

const CODIGO_CONFIG_DB = `# La base de datos (capítulo 9). Sin prefijo también vale DATABASE_URL, el nombre corriente para esta variable
# y el que pide el Taller del Corte II. Si la URL lleva contraseña (PostgreSQL), va en el .env, nunca en el código.
database_url: str = Field(default="sqlite:///trm.db", validation_alias=AliasChoices("TRM_DATABASE_URL", "DATABASE_URL"))`;

const CODIGO_DEP_DB = `def get_fuente(config: Config) -> Iterator[FuenteTRM]:
    """La fuente real, con su propia sesión HTTP: se abre antes de la ruta y se cierra cuando la petición termina."""
    sesion = requests.Session()
    token = config.token_socrata.get_secret_value() if config.token_socrata else None
    try:
        yield FuenteDatosGov(url=str(config.url_fuente), token=token, timeout=config.timeout_s, sesion=sesion)
    finally:
        sesion.close()


def get_db(config: Config) -> Iterator[Session]:
    """Una sesión de la base por petición (capítulo 9): se abre antes de la ruta y se cierra cuando la petición termina."""
    with Session(motor_para(config.database_url)) as sesion:
        yield sesion


BaseDeDatos = Annotated[Session, Depends(get_db)]`;

const CODIGO_SESION = `"""Lo que hace la Session con una fila: add, flush, el mapa de identidad, rollback y commit."""
from sqlalchemy import inspect
from sqlalchemy.orm import Session

from comun import Contador, motor_en_memoria
from db.tablas import ExposicionFila

motor = motor_en_memoria()
sql = Contador(motor)
with Session(motor) as sesion:
    fila = ExposicionFila(nombre="exportación de café", monto_usd=120000)
    sesion.add(fila)
    print(f"add:      id={fila.id}  pendiente={inspect(fila).pending}  sentencias={sql.n}")
    sesion.flush()
    print(f"flush:    id={fila.id}  pendiente={inspect(fila).pending}  sentencias={sql.n}")
    print(f"get(1) es el mismo objeto: {sesion.get(ExposicionFila, 1) is fila}  sentencias={sql.n}")
    sesion.rollback()
    print(f"rollback: ¿está la fila 1 en la base? {sesion.get(ExposicionFila, 1)}")

    sesion.add(ExposicionFila(nombre="exportación de café", monto_usd=120000))
    sesion.commit()
with Session(motor) as otra:  # otra sesión, como la de la petición siguiente
    print(f"commit y otra sesión: {otra.get(ExposicionFila, 1).nombre!r}")`;

const SALIDA_SESION = `add:      id=None  pendiente=True  sentencias=0
flush:    id=1  pendiente=False  sentencias=1
get(1) es el mismo objeto: True  sentencias=1
rollback: ¿está la fila 1 en la base? None
commit y otra sesión: 'exportación de café'`;

const CODIGO_RUTAS_CRUD = `def _buscar(db: BaseDeDatos, exposicion_id: int) -> ExposicionFila:
    fila = db.get(ExposicionFila, exposicion_id)
    if fila is None:
        raise HTTPException(status_code=404, detail=f"no hay una exposición con id {exposicion_id}")
    return fila


def _como_modelo(fila: ExposicionFila) -> Exposicion:
    return Exposicion.model_validate(fila, from_attributes=True)


def _guardar(db: BaseDeDatos, fila: ExposicionFila) -> None:
    """commit, y si la base rechaza el nombre repetido (UNIQUE), 409 en vez de 500."""
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail=f"ya hay una exposición llamada {fila.nombre!r}")


@router.post("", status_code=201, responses=NOMBRE_REPETIDO | RECHAZOS)
def crear(nueva: ExposicionNueva, response: Response, db: BaseDeDatos) -> Exposicion:
    """Crea una exposición. El id lo asigna la base, y la dirección del recurso nuevo va en Location."""
    fila = ExposicionFila(**nueva.model_dump())
    db.add(fila)
    _guardar(db, fila)
    response.headers["Location"] = f"{router.prefix}/{fila.id}"
    return _como_modelo(fila)


@router.delete("/{exposicion_id}", status_code=204, responses=NO_EXISTE | RECHAZOS)
def borrar(exposicion_id: int, db: BaseDeDatos) -> None:
    """Borra la exposición. La respuesta 204 no lleva cuerpo."""
    db.delete(_buscar(db, exposicion_id))
    db.commit()`;

const CODIGO_CRUD = `"""Las rutas de exposiciones con la base: crear, repetir el nombre, listar, borrar y buscar lo borrado."""
from fastapi.testclient import TestClient

from comun import motor_en_memoria, sin_red
from app import app

sin_red(app, motor_en_memoria())
cliente = TestClient(app)  # sin «with»: el lifespan pediría una base migrada
CAFE = {"nombre": "exportación de café", "monto_usd": 120000}
for metodo, ruta, cuerpo in [("POST", "/exposiciones", CAFE), ("POST", "/exposiciones", CAFE),
                             ("GET", "/exposiciones", None), ("DELETE", "/exposiciones/1", None),
                             ("GET", "/exposiciones/1", None)]:
    r = cliente.request(metodo, ruta, json=cuerpo)
    print(f"{metodo:6} {ruta:17} -> {r.status_code}", r.json() if r.content else "")`;

const SALIDA_CRUD = `POST   /exposiciones     -> 201 {'nombre': 'exportación de café', 'monto_usd': 120000.0, 'id': 1}
POST   /exposiciones     -> 409 {'detail': "ya hay una exposición llamada 'exportación de café'"}
GET    /exposiciones     -> 200 [{'nombre': 'exportación de café', 'monto_usd': 120000.0, 'id': 1}]
DELETE /exposiciones/1   -> 204 
GET    /exposiciones/1   -> 404 {'detail': 'no hay una exposición con id 1'}`;

const CODIGO_FROM_ATTR = `"""Pasar una fila del ORM al modelo de Pydantic que ve el cliente: sin from_attributes y con él."""
from pydantic import ValidationError

import comun  # noqa: F401  (pone src/ en la ruta de importación)
from db.tablas import ExposicionFila
from modelos import Exposicion

fila = ExposicionFila(id=1, nombre="exportación de café", monto_usd=120000)
try:
    Exposicion.model_validate(fila)
except ValidationError as e:
    print("sin from_attributes:", e.errors()[0]["type"], "-", e.errors()[0]["msg"])
print("con from_attributes:", repr(Exposicion.model_validate(fila, from_attributes=True)))`;

const SALIDA_FROM_ATTR = `sin from_attributes: model_type - Input should be a valid dictionary or instance of Exposicion
con from_attributes: Exposicion(nombre='exportación de café', monto_usd=120000.0, id=1)`;

const CODIGO_POOLS = `"""El pool que SQLAlchemy elige para SQLite, y qué ve otro hilo: una base en archivo y una en memoria."""
import tempfile, threading

from sqlalchemy import create_engine, text

with tempfile.TemporaryDirectory() as carpeta:
    for nombre, url in [("en archivo", f"sqlite:///{carpeta}/trm.db"), ("en memoria", "sqlite://")]:
        motor = create_engine(url)
        opciones = motor.dialect.create_connect_args(motor.url)[1]
        print(f"{nombre}: {type(motor.pool).__name__}, check_same_thread={opciones.get('check_same_thread', True)}")
        with motor.begin() as c:
            c.execute(text("CREATE TABLE t (x INTEGER)"))
            c.execute(text("INSERT INTO t VALUES (1)"))
        visto = {}

        def en_otro_hilo():
            try:
                with motor.connect() as c:
                    visto["t"] = f"{c.execute(text('SELECT count(*) FROM t')).scalar()} fila"
            except Exception as e:
                visto["t"] = f"{type(e).__name__}: {e.orig}"
        hilo = threading.Thread(target=en_otro_hilo)
        hilo.start()
        hilo.join()
        print(f"   otro hilo lee la tabla t: {visto['t']}")
        if nombre == "en archivo":
            motor.dispose()  # la de memoria no: su conexión del otro hilo solo se puede cerrar en ese hilo`;

const SALIDA_POOLS = `en archivo: QueuePool, check_same_thread=False
   otro hilo lee la tabla t: 1 fila
en memoria: SingletonThreadPool, check_same_thread=True
   otro hilo lee la tabla t: OperationalError: no such table: t`;

const CODIGO_CONFTEST_DB = `@pytest.fixture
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
def base_migrada(tmp_path, monkeypatch):
    """Una base vacía en un archivo temporal, llevada a la última revisión con DATABASE_URL, como en Render."""
    url = f"sqlite:///{tmp_path / 'migrada.db'}"
    monkeypatch.setenv("DATABASE_URL", url)  # gana a cualquier .env que haya en la raíz
    monkeypatch.chdir(RAIZ)
    command.upgrade(ConfigAlembic(str(RAIZ / "alembic.ini")), "head")
    motor = create_engine(url)
    yield motor
    motor.dispose()`;

const CODIGO_ALEMBIC = `"""Alembic en la terminal: un proyecto recién iniciado y el ciclo de trm-api (upgrade, current, history, downgrade).

Cada comando corre en una carpeta temporal; en la salida esa carpeta se muestra como «.».
"""
import os, pathlib, shutil, subprocess, sys, tempfile
AQUI = pathlib.Path(__file__).parent


def alembic(carpeta, *args, ultimas=None):
    entorno = {k: v for k, v in os.environ.items() if not k.startswith("TRM_")}
    entorno["DATABASE_URL"] = f"sqlite:///{carpeta}/trm.db"
    r = subprocess.run([sys.executable, "-m", "alembic", *args], cwd=carpeta, env=entorno, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    lineas = r.stdout.replace(str(carpeta), ".").strip().splitlines()
    print("$ alembic", " ".join(args))
    for linea in (lineas[-ultimas:] if ultimas else lineas):
        print(" ", linea)


with tempfile.TemporaryDirectory() as tmp:
    nuevo = pathlib.Path(tmp).resolve()
    print("--- un proyecto nuevo, recién iniciado")
    alembic(nuevo, "init", "migraciones")
    alembic(nuevo, "revision", "--autogenerate", "-m", "primera", ultimas=1)

with tempfile.TemporaryDirectory() as tmp:
    trm = pathlib.Path(tmp).resolve()
    for parte in ("src", "migraciones", "alembic.ini"):
        (shutil.copytree if (AQUI / parte).is_dir() else shutil.copy)(AQUI / parte, trm / parte)
    print("--- trm-api (cap-09), con DATABASE_URL apuntando a una base vacía")
    for comando in (["upgrade", "head"], ["current"], ["history"], ["downgrade", "base"], ["current"]):
        alembic(trm, *comando)`;

const SALIDA_ALEMBIC = `--- un proyecto nuevo, recién iniciado
$ alembic init migraciones
  Creating directory ./migraciones ...  done
  Creating directory ./migraciones/versions ...  done
  Generating ./migraciones/script.py.mako ...  done
  Generating ./migraciones/env.py ...  done
  Generating ./migraciones/README ...  done
  Generating ./alembic.ini ...  done
  Please edit configuration/connection/logging settings in ./alembic.ini before proceeding.
$ alembic revision --autogenerate -m primera
  sqlalchemy.exc.NoSuchModuleError: Can't load plugin: sqlalchemy.dialects:driver
--- trm-api (cap-09), con DATABASE_URL apuntando a una base vacía
$ alembic upgrade head
  INFO  [alembic.runtime.migration] Context impl SQLiteImpl.
  INFO  [alembic.runtime.migration] Will assume non-transactional DDL.
  INFO  [alembic.runtime.migration] Running upgrade  -> 7dfe91e534bd, tablas del capítulo 9: exposicion, observacion_trm y registro_prediccion
  INFO  [alembic.runtime.migration] Running upgrade 7dfe91e534bd -> 3674525e25b4, historial del VaR (calculo_var) y rangos ya consultados a la fuente (consulta_fuente)
$ alembic current
  INFO  [alembic.runtime.migration] Context impl SQLiteImpl.
  INFO  [alembic.runtime.migration] Will assume non-transactional DDL.
  3674525e25b4 (head)
$ alembic history
  7dfe91e534bd -> 3674525e25b4 (head), historial del VaR (calculo_var) y rangos ya consultados a la fuente (consulta_fuente)
  <base> -> 7dfe91e534bd, tablas del capítulo 9: exposicion, observacion_trm y registro_prediccion
$ alembic downgrade base
  INFO  [alembic.runtime.migration] Context impl SQLiteImpl.
  INFO  [alembic.runtime.migration] Will assume non-transactional DDL.
  INFO  [alembic.runtime.migration] Running downgrade 3674525e25b4 -> 7dfe91e534bd, historial del VaR (calculo_var) y rangos ya consultados a la fuente (consulta_fuente)
  INFO  [alembic.runtime.migration] Running downgrade 7dfe91e534bd -> , tablas del capítulo 9: exposicion, observacion_trm y registro_prediccion
$ alembic current
  INFO  [alembic.runtime.migration] Context impl SQLiteImpl.
  INFO  [alembic.runtime.migration] Will assume non-transactional DDL.`;

const CODIGO_ENV = `from config import Settings  # noqa: E402  (prepend_sys_path = src en alembic.ini)
from db.tablas import Base  # noqa: E402

target_metadata = Base.metadata
# La misma URL que usa el servicio, y por el mismo camino: así DATABASE_URL vale para los dos (Taller del Corte II, B5).
config.set_main_option("sqlalchemy.url", Settings().database_url.replace("%", "%%"))`;

const CODIGO_MIGRACION = `def upgrade() -> None:
    """Upgrade schema."""
    # ### commands auto generated by Alembic - please adjust! ###
    op.create_table('exposicion',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('nombre', sa.String(length=80), nullable=False),
    sa.Column('monto_usd', sa.Float(), nullable=False),
    # La CHECK sale de __table_args__ (db/tablas.py). Si estuviera dentro de mapped_column, autogenerate no la escribiría.
    sa.CheckConstraint('monto_usd > 0', name='monto_positivo'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('nombre'),
    sqlite_autoincrement=True
    )
    ...`;

const CODIGO_RENOMBRAR = `"""Lo que ve el autogenerate de Alembic cuando una columna cambia de nombre: monto_usd pasa a llamarse monto_dolares."""
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import Column, Float, Integer, MetaData, String, Table, create_engine, event, text

from comun import Base

motor = create_engine("sqlite://")
Base.metadata.tables["exposicion"].create(motor)  # la base, como la dejó la migración
with motor.begin() as conexion:
    conexion.execute(text("INSERT INTO exposicion (nombre, monto_usd) VALUES ('exportación de café', 120000)"))

renombrada = MetaData()  # los modelos, después del cambio
Table("exposicion", renombrada, Column("id", Integer, primary_key=True), Column("nombre", String(80), nullable=False, unique=True),
      Column("monto_dolares", Float, nullable=False), sqlite_autoincrement=True)

print("lo que propone autogenerate:")
with motor.connect() as conexion:
    for diferencia in compare_metadata(MigrationContext.configure(conexion), renombrada):
        print("  ", diferencia[0], diferencia[2] if diferencia[0] == "add_column" else diferencia[3], end=" | ")
        print(diferencia[-1].name)

# La migración editada a mano: renombrar, en vez de borrar una columna y crear otra.
sentencias = []
with motor.begin() as conexion:
    event.listen(conexion, "before_cursor_execute", lambda c, cursor, sql, *resto: sentencias.append(" ".join(sql.split())))
    op = Operations(MigrationContext.configure(conexion))
    op.alter_column("exposicion", "monto_usd", new_column_name="monto_dolares")
print("op.alter_column(..., new_column_name=...) manda:", *sentencias)
with motor.connect() as conexion:
    print("los datos siguen:", conexion.execute(text("SELECT nombre, monto_dolares FROM exposicion")).all())
    ddl = conexion.execute(text("SELECT sql FROM sqlite_master WHERE name = 'exposicion'")).scalar()
    print("y la CHECK cambió con la columna:", ddl.split("CONSTRAINT ")[1].split(",")[0].strip())`;

const SALIDA_RENOMBRAR = `lo que propone autogenerate:
   add_column exposicion | monto_dolares
   remove_column exposicion.monto_usd | monto_usd
op.alter_column(..., new_column_name=...) manda: ALTER TABLE exposicion RENAME COLUMN monto_usd TO monto_dolares
los datos siguen: [('exportación de café', 120000.0)]
y la CHECK cambió con la columna: monto_positivo CHECK (monto_dolares > 0)`;

const CODIGO_CHECK = `"""¿Escribe --autogenerate la restricción CHECK? La misma regla, declarada dentro de mapped_column y en __table_args__."""
import pathlib, re, subprocess, sys, tempfile

MODELO = '''
from sqlalchemy import CheckConstraint, Float
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

class Base(DeclarativeBase):
    pass

class EnLaColumna(Base):
    __tablename__ = "en_la_columna"
    id: Mapped[int] = mapped_column(primary_key=True)
    monto_usd: Mapped[float] = mapped_column(Float, CheckConstraint("monto_usd > 0", name="positivo_1"))

class EnLaTabla(Base):
    __tablename__ = "en_la_tabla"
    __table_args__ = (CheckConstraint("monto_usd > 0", name="positivo_2"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    monto_usd: Mapped[float] = mapped_column(Float)
'''

# create_all sí la escribe, en los dos casos:
espacio: dict = {}
exec(MODELO, espacio)
from sqlalchemy import create_engine
from sqlalchemy.schema import CreateTable
for tabla in espacio["Base"].metadata.sorted_tables:
    ddl = str(CreateTable(tabla).compile(create_engine("sqlite://")))
    print(f"create_all, {tabla.name}:", next(l.strip(" ,\\t") for l in ddl.splitlines() if "CHECK" in l))

print("alembic revision --autogenerate:")
with tempfile.TemporaryDirectory() as tmp:
    carpeta = pathlib.Path(tmp)
    alembic = lambda *args: subprocess.run([sys.executable, "-m", "alembic", *args], cwd=carpeta, capture_output=True, check=True)
    alembic("init", "migraciones")
    (carpeta / "modelo.py").write_text(MODELO)
    ini = carpeta / "alembic.ini"
    ini.write_text(re.sub(r"(?m)^sqlalchemy\\.url = .*$", "sqlalchemy.url = sqlite:///prueba.db", ini.read_text()))
    env = carpeta / "migraciones" / "env.py"
    env.write_text(env.read_text().replace("target_metadata = None", "from modelo import Base\\ntarget_metadata = Base.metadata"))
    alembic("revision", "--autogenerate", "-m", "dos tablas")
    migracion = next((carpeta / "migraciones" / "versions").glob("*.py")).read_text()
    cuerpo = migracion.split("def upgrade()")[1].split("def downgrade()")[0]
    print("\\n".join(l for l in cuerpo.splitlines() if l.strip().startswith(("op.create_table", "sa.", ")"))))`;

const SALIDA_CHECK = `create_all, en_la_columna: monto_usd FLOAT NOT NULL CONSTRAINT positivo_1 CHECK (monto_usd > 0)
create_all, en_la_tabla: CONSTRAINT positivo_2 CHECK (monto_usd > 0)
alembic revision --autogenerate:
    op.create_table('en_la_columna',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('monto_usd', sa.Float(), nullable=False),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_table('en_la_tabla',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('monto_usd', sa.Float(), nullable=False),
    sa.CheckConstraint('monto_usd > 0', name='positivo_2'),
    sa.PrimaryKeyConstraint('id')
    )`;

const CODIGO_BATCH = `"""Alargar exposicion.nombre de VARCHAR(80) a VARCHAR(120) en SQLite: sin batch, con batch y con batch que conserva AUTOINCREMENT."""
from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import String, event, text
from sqlalchemy.exc import OperationalError

from comun import motor_en_memoria


def alargar(motor, **opciones):
    copia = []
    escuchar = lambda conexion, cursor, sql, *resto: copia.append(sql) if sql.lstrip().startswith("CREATE TABLE _alembic") else None
    event.listen(motor, "before_cursor_execute", escuchar)
    with motor.begin() as c:
        with Operations(MigrationContext.configure(c)).batch_alter_table("exposicion", **opciones) as lote:
            lote.alter_column("nombre", type_=String(120), existing_type=String(80))
    event.remove(motor, "before_cursor_execute", escuchar)
    print("   la copia:", " ".join(copia[0].split()).split(" ( ")[0], "con", "AUTOINCREMENT" if "AUTOINCREMENT" in copia[0] else "PRIMARY KEY (id), sin AUTOINCREMENT")


def id_tras_borrar_la_ultima(motor):
    with motor.begin() as c:
        c.execute(text("DELETE FROM exposicion WHERE id = 2"))
        c.execute(text("INSERT INTO exposicion (nombre, monto_usd) VALUES ('flores', 8000)"))
        return c.execute(text("SELECT max(id) FROM exposicion")).scalar()


def base_con_dos_filas():
    motor = motor_en_memoria()
    with motor.begin() as c:
        c.execute(text("INSERT INTO exposicion (nombre, monto_usd) VALUES ('café', 120000), ('maquinaria', 45000)"))
    return motor


print("sin batch:")
with base_con_dos_filas().begin() as c:
    try:
        Operations(MigrationContext.configure(c)).alter_column("exposicion", "nombre", type_=String(120), existing_type=String(80))
    except OperationalError as e:
        print("  ", e.statement, "->", e.orig)

for titulo, opciones in [("con batch_alter_table:", {}),
                         ("con batch_alter_table(..., table_kwargs={'sqlite_autoincrement': True}):", {"table_kwargs": {"sqlite_autoincrement": True}})]:
    print(titulo)
    motor = base_con_dos_filas()
    alargar(motor, **opciones)
    print("   se borra la fila 2 y entra otra: recibe el id", id_tras_borrar_la_ultima(motor))`;

const SALIDA_BATCH = `sin batch:
   ALTER TABLE exposicion ALTER COLUMN nombre TYPE VARCHAR(120) -> near "TYPE": syntax error
con batch_alter_table:
   la copia: CREATE TABLE _alembic_tmp_exposicion con PRIMARY KEY (id), sin AUTOINCREMENT
   se borra la fila 2 y entra otra: recibe el id 2
con batch_alter_table(..., table_kwargs={'sqlite_autoincrement': True}):
   la copia: CREATE TABLE _alembic_tmp_exposicion con AUTOINCREMENT
   se borra la fila 2 y entra otra: recibe el id 3`;

const CODIGO_PRUEBAS_MIG = `def test_upgrade_crea_las_tablas_de_los_modelos(base_migrada):
    with base_migrada.connect() as conexion:
        diferencias = compare_metadata(MigrationContext.configure(conexion), Base.metadata)
    assert diferencias == []
    assert set(inspect(base_migrada).get_table_names()) == {"alembic_version", *Base.metadata.tables}


def test_la_base_rechaza_un_monto_no_positivo(base_migrada):
    """compare_metadata no compara las CHECK: esta prueba sí, sobre la base que creó Alembic."""
    with pytest.raises(IntegrityError, match="monto_positivo"):
        with base_migrada.begin() as conexion:
            conexion.execute(insert(ExposicionFila), {"nombre": "x", "monto_usd": -1.0})`;

const CODIGO_APP_CICLO = `@asynccontextmanager
async def ciclo_de_vida(app: FastAPI) -> AsyncIterator[None]:
    """Antes de atender: leer y validar la configuración, y comprobar que la base esté migrada (capítulo 9).
    Si algo falla, el servicio no arranca: mejor eso que un 500 en la primera petición."""
    config = get_settings()
    motivo = falta_migrar(motor_para(config.database_url))
    if motivo:
        raise RuntimeError(motivo)
    yield`;

const CODIGO_FALTA_MIGRAR = `"""¿Está la base en la última migración? (capítulo 9). El servicio lo pregunta antes de atender."""
import pathlib

from alembic.config import Config
from alembic.migration import MigrationContext
from alembic.script import ScriptDirectory
from sqlalchemy import Engine

RAIZ = pathlib.Path(__file__).resolve().parents[2]  # la raíz del repositorio, donde está alembic.ini


def falta_migrar(motor: Engine) -> str | None:
    """None si la base está en la última revisión; si no, un mensaje que dice qué hacer."""
    cabeza = ScriptDirectory.from_config(Config(str(RAIZ / "alembic.ini"))).get_current_head()
    with motor.connect() as conexion:
        actual = MigrationContext.configure(conexion).get_current_revision()
    if actual == cabeza:
        return None
    return f"la base está en la revisión {actual}, no en {cabeza}: corre alembic upgrade head"`;

const CODIGO_ARRANQUE = `"""uvicorn con una base vacía (sin migrar) y con la base después de alembic upgrade head."""
import os, pathlib, subprocess, sys, tempfile, time, urllib.request
AQUI = pathlib.Path(__file__).parent
PUERTO = 8769

with tempfile.TemporaryDirectory() as carpeta:
    entorno = {k: v for k, v in os.environ.items() if not k.startswith("TRM_")}
    entorno["DATABASE_URL"] = f"sqlite:///{carpeta}/trm.db"
    uvicorn = [sys.executable, "-m", "uvicorn", "app:app", "--app-dir", "src", "--port", str(PUERTO)]

    print("--- sin migrar")
    r = subprocess.run(uvicorn, cwd=AQUI, env=entorno, capture_output=True, text=True, timeout=60)
    for linea in r.stderr.splitlines():
        if linea.startswith(("RuntimeError", "ERROR:    Application", "INFO:     Waiting")):
            print(" ", linea)
    print("  código de salida:", r.returncode)

    print("--- después de alembic upgrade head")
    subprocess.run([sys.executable, "-m", "alembic", "upgrade", "head"], cwd=AQUI, env=entorno, check=True, capture_output=True)
    servicio = subprocess.Popen(uvicorn, cwd=AQUI, env=entorno, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    salud = None
    try:
        for _ in range(100):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{PUERTO}/health") as respuesta:
                    salud = respuesta.status
                    break
            except OSError:
                time.sleep(0.1)
    finally:
        servicio.terminate()
        salida = servicio.communicate(timeout=10)[1]
    for linea in salida.splitlines():
        if "Application startup" in linea:
            print(" ", linea)
    print("  GET /health ->", salud)`;

const SALIDA_ARRANQUE = `--- sin migrar
  INFO:     Waiting for application startup.
  RuntimeError: la base está en la revisión None, no en 3674525e25b4: corre alembic upgrade head
  ERROR:    Application startup failed. Exiting.
  código de salida: 3
--- después de alembic upgrade head
  INFO:     Application startup complete.
  GET /health -> 200`;

const CODIGO_CACHE = `"""Una fuente que recuerda (capítulo 9): la caché transparente de la TRM.

Envuelve a cualquier FuenteTRM y se comporta como ella. Un rango que terminó antes de hoy ya no cambia: si ya se
pidió, se responde desde la tabla observacion_trm, sin red. Si no, se le pide a la fuente, se guarda y se anota.
Quien la usa (construir_serie, las rutas) no se entera de que hay una base de datos detrás.
"""
from datetime import date

import pydantic
from sqlalchemy import select
from sqlalchemy.orm import Session

from db.tablas import ConsultaFuente, ObservacionFila
from fuentes import FuenteTRM
from modelos import ObservacionTRM


class FuenteConCache(FuenteTRM):
    def __init__(self, fuente: FuenteTRM, sesion: Session, hoy: date) -> None:
        self.fuente, self.sesion, self.hoy = fuente, sesion, hoy

    def _cubierto(self, desde: date, hasta: date) -> bool:
        consulta = select(ConsultaFuente).where(ConsultaFuente.desde <= desde, ConsultaFuente.hasta >= hasta)
        return self.sesion.scalars(consulta).first() is not None

    def pedir(self, desde: date, hasta: date) -> list[dict]:
        if hasta < self.hoy and self._cubierto(desde, hasta):
            filas = self.sesion.scalars(
                select(ObservacionFila).where(ObservacionFila.desde <= hasta, ObservacionFila.hasta >= desde)
                .order_by(ObservacionFila.desde)
            )
            # El mismo formato que manda datos.gov.co, para que el resto del servicio no note la diferencia.
            return [{"valor": str(f.valor), "vigenciadesde": f"{f.desde}T00:00:00.000",
                     "vigenciahasta": f"{f.hasta}T00:00:00.000"} for f in filas]
        crudas = self.fuente.pedir(desde, hasta)
        if hasta < self.hoy:
            self._guardar(crudas, desde, hasta)
        return crudas

    def _guardar(self, crudas: list[dict], desde: date, hasta: date) -> None:
        try:
            # A la base solo entra lo que pasó la validación (capítulo 7). Si algo no pasa, no se guarda nada:
            # construir_serie volverá a validar y la ruta responderá 502, no un 500 desde aquí.
            observaciones = [ObservacionTRM.model_validate(c) for c in crudas]
        except pydantic.ValidationError:
            return
        for o in observaciones:
            # merge: si la observación ya estaba (otro rango la trajo), la actualiza; si no, la crea. Vale en SQLite y en PostgreSQL.
            self.sesion.merge(ObservacionFila(desde=o.desde, hasta=o.hasta, valor=o.valor))
        self.sesion.add(ConsultaFuente(desde=desde, hasta=hasta))
        self.sesion.commit()`;

const CODIGO_TABLAS_CACHE = `class ConsultaFuente(Base):
    """Un rango que ya se le pidió a la fuente y que ya no puede cambiar (terminó antes de hoy)."""

    __tablename__ = "consulta_fuente"

    id: Mapped[int] = mapped_column(primary_key=True)
    desde: Mapped[date]
    hasta: Mapped[date]


class ObservacionFila(Base):
    """Una observación de la TRM tal como la publicó la fuente, guardada para no volver a pedirla."""

    __tablename__ = "observacion_trm"

    desde: Mapped[date] = mapped_column(Date, primary_key=True)  # vigenciadesde: una observación por día de inicio
    hasta: Mapped[date] = mapped_column(Date)
    valor: Mapped[float]
    guardada_en: Mapped[datetime] = mapped_column(DateTime, server_default=func.current_timestamp())


class RegistroPrediccion(Base):
    """Cada predicción que sirva el modelo del capítulo 13: qué entró, qué salió y cuándo. Vacía hasta entonces."""

    __tablename__ = "registro_prediccion"

    id: Mapped[int] = mapped_column(primary_key=True)
    creada_en: Mapped[datetime] = mapped_column(DateTime, server_default=func.current_timestamp())
    version_modelo: Mapped[str] = mapped_column(String(40))
    entrada: Mapped[dict] = mapped_column(JSON)
    salida: Mapped[dict] = mapped_column(JSON)`;

const CODIGO_DEP_RECORDADA = `def get_fuente_recordada(fuente: FuenteCruda, db: BaseDeDatos, dia: Hoy) -> FuenteTRM:
    """La fuente con caché (capítulo 9): los rangos pasados que ya se pidieron salen de la base, sin red."""
    return FuenteConCache(fuente, db, dia)


Fuente = Annotated[FuenteTRM, Depends(get_fuente_recordada)]`;

const CODIGO_DEMO_CACHE = `"""La caché de la fuente: un rango pasado se pide una vez, uno que llega a hoy se pide siempre, y lo inválido no se guarda."""
from datetime import date

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from comun import NOVIEMBRE, motor_en_memoria, sin_red
from app import app
from db.tablas import ConsultaFuente, ObservacionFila
from fuentes import FuenteMuestra


class FuenteContada(FuenteMuestra):
    """La muestra de noviembre, contando los pedidos; si se le pasa una función, cambia las filas antes de entregarlas."""

    def __init__(self, ruta, estropear=None):
        super().__init__(ruta)
        self.pedidos, self.estropear = 0, estropear

    def pedir(self, desde, hasta):
        self.pedidos += 1
        crudas = super().pedir(desde, hasta)
        return self.estropear(crudas) if self.estropear else crudas


RANGO = {"desde": "2026-11-01", "hasta": "2026-11-20"}
casos = [("hoy es el 30 de noviembre: el rango ya terminó", date(2026, 11, 30), None),
         ("hoy es el 20 de noviembre: el rango llega a hoy", date(2026, 11, 20), None),
         ("la fuente manda «tres mil» en la primera fila", date(2026, 11, 30), lambda filas: [{**filas[0], "valor": "tres mil"}, *filas[1:]])]
for titulo, dia, estropear in casos:
    motor, fuente = motor_en_memoria(), FuenteContada(NOVIEMBRE, estropear)
    sin_red(app, motor, fuente, dia)
    cliente = TestClient(app)
    codigos = [cliente.get("/trm", params=RANGO).status_code for _ in range(2)]
    with Session(motor) as sesion:
        guardadas = sesion.scalar(select(func.count()).select_from(ObservacionFila))
        rangos = sesion.scalar(select(func.count()).select_from(ConsultaFuente))
    print(titulo)
    print(f"   dos GET /trm -> {codigos} | pedidos a la fuente: {fuente.pedidos} | en la base: {guardadas} observaciones, {rangos} rango(s)")`;

const SALIDA_DEMO_CACHE = `hoy es el 30 de noviembre: el rango ya terminó
   dos GET /trm -> [200, 200] | pedidos a la fuente: 1 | en la base: 12 observaciones, 1 rango(s)
hoy es el 20 de noviembre: el rango llega a hoy
   dos GET /trm -> [200, 200] | pedidos a la fuente: 2 | en la base: 0 observaciones, 0 rango(s)
la fuente manda «tres mil» en la primera fila
   dos GET /trm -> [502, 502] | pedidos a la fuente: 2 | en la base: 0 observaciones, 0 rango(s)`;

const CODIGO_CAMINO = `"""En qué orden corre lo que toca la base en GET /exposiciones/1/var, la primera vez y la segunda."""
import re

from fastapi.testclient import TestClient
from sqlalchemy import event
from sqlalchemy.orm import Session

from comun import NOVIEMBRE, AvisaRespuesta, motor_en_memoria, sin_red
from app import app
from db.cache import FuenteConCache
from dependencias import get_db, get_fuente
from fuentes import FuenteMuestra

motor = motor_en_memoria()
sin_red(app, motor)
with Session(motor) as sesion:  # la exposición ya existe
    from db.tablas import ExposicionFila
    sesion.add(ExposicionFila(nombre="exportación de café", monto_usd=120000))
    sesion.commit()


def fuente_que_avisa():
    print("  get_fuente: abre la sesión HTTP")
    try:
        yield FuenteMuestra(NOVIEMBRE)
    finally:
        print("  get_fuente: cierra la sesión HTTP")


def db_que_avisa():
    print("  get_db: abre la Session")
    with Session(motor) as sesion:
        yield sesion
    print("  get_db: cierra la Session")


app.dependency_overrides[get_fuente] = fuente_que_avisa
app.dependency_overrides[get_db] = db_que_avisa
cubierto_original, guardar_original = FuenteConCache._cubierto, FuenteConCache._guardar
dentro_de_guardar: list[str] = []


def cubierto_que_avisa(self, desde, hasta):
    cubierto = cubierto_original(self, desde, hasta)
    print(f"  FuenteConCache: ¿el rango ya se pidió? {cubierto}")
    return cubierto


def guardar_que_avisa(self, crudas, desde, hasta):
    dentro_de_guardar.append("sí")
    antes = len(sentencias)
    guardar_original(self, crudas, desde, hasta)
    hechas = sentencias[antes:]
    dentro_de_guardar.clear()
    resumen = ", ".join(f"{hechas.count(s)} {s}" for s in dict.fromkeys(hechas))
    print(f"  FuenteConCache._guardar: {len(crudas)} observaciones -> {resumen}, commit")


FuenteConCache._cubierto, FuenteConCache._guardar = cubierto_que_avisa, guardar_que_avisa
sentencias: list[str] = []


@event.listens_for(motor, "before_cursor_execute")
def sentencia(conexion, cursor, sql, parametros, contexto, varias):
    tabla = re.search(r"(?:INTO|FROM)\\s+(\\w+)", sql)
    if sql.lstrip().startswith(("INSERT", "SELECT")) and tabla and tabla.group(1) != "exposicion":
        texto = f"{sql.split()[0]} {tabla.group(1)}"
        sentencias.append(texto)
        if not dentro_de_guardar:
            print(f"  SQL: {texto}")


cliente = TestClient(AvisaRespuesta(app))
for vez in ("primera", "segunda"):
    print(f"GET /exposiciones/1/var, {vez} vez")
    cliente.get("/exposiciones/1/var", params={"desde": "2026-11-01", "hasta": "2026-11-20", "nivel": 0.9})`;

const SALIDA_CAMINO = `GET /exposiciones/1/var, primera vez
  get_fuente: abre la sesión HTTP
  get_db: abre la Session
  SQL: SELECT consulta_fuente
  FuenteConCache: ¿el rango ya se pidió? False
  FuenteConCache._guardar: 12 observaciones -> 12 SELECT observacion_trm, 12 INSERT observacion_trm, 1 INSERT consulta_fuente, commit
  SQL: INSERT calculo_var
  -> sale la respuesta: 200
  get_db: cierra la Session
  get_fuente: cierra la sesión HTTP
GET /exposiciones/1/var, segunda vez
  get_fuente: abre la sesión HTTP
  get_db: abre la Session
  SQL: SELECT consulta_fuente
  FuenteConCache: ¿el rango ya se pidió? True
  SQL: SELECT observacion_trm
  SQL: INSERT calculo_var
  -> sale la respuesta: 200
  get_db: cierra la Session
  get_fuente: cierra la sesión HTTP`;

const CODIGO_PRUEBAS_CACHE = `def test_un_rango_pasado_no_se_vuelve_a_pedir(cliente, sustituir):
    fuente = FuenteContada(NOVIEMBRE)
    sustituir(get_fuente, fuente)
    primera = cliente.get("/trm", params=RANGO).json()
    segunda = cliente.get("/trm", params=RANGO).json()
    assert fuente.pedidos == 1
    assert segunda == primera


def test_un_rango_que_llega_a_hoy_si_se_vuelve_a_pedir(cliente, sustituir):
    fuente = FuenteContada(NOVIEMBRE)
    sustituir(get_fuente, fuente)
    sustituir(hoy, date(2026, 11, 20))
    cliente.get("/trm", params=RANGO)
    cliente.get("/trm", params=RANGO)
    assert fuente.pedidos == 2  # la TRM de hoy todavía puede cambiar: no se guarda`;

const CODIGO_VAR_COLA = `# Cada cálculo queda en el histórico. Es un GET que escribe, pero solo un registro: el cliente no cambia nada
# de lo que pidió, y repetir la petición da la misma respuesta.
db.add(CalculoVaR(
    exposicion_id=exposicion.id, desde=respuesta.muestra.desde, hasta=respuesta.muestra.hasta,
    nivel=nivel, n_rendimientos=respuesta.metodo.n_rendimientos, var_cop=respuesta.var_cop,
))
db.commit()
return respuesta`;

const CODIGO_HISTORIAL_RUTA = `class CalculoGuardado(BaseModel):
    """Un VaR del histórico, tal como se calculó."""

    creado_en: datetime
    desde: date
    hasta: date
    nivel: float
    n_rendimientos: int
    var_cop: float


@router.get("/{exposicion_id}/var/historial", responses=NO_EXISTE | RECHAZOS)
def historial_var(exposicion_id: int, db: BaseDeDatos) -> list[CalculoGuardado]:
    """Los VaR que ya se calcularon para esta exposición, del más antiguo al más reciente."""
    fila = _buscar(db, exposicion_id)
    return [CalculoGuardado.model_validate(c, from_attributes=True) for c in fila.calculos]`;

const CODIGO_HISTORIAL = `"""Cada VaR que calcula el servicio queda en calculo_var, y GET /exposiciones/{id}/var/historial los devuelve."""
from fastapi.testclient import TestClient

from comun import motor_en_memoria, sin_red
from app import app

sin_red(app, motor_en_memoria())
cliente = TestClient(app)
cliente.post("/exposiciones", json={"nombre": "exportación de café", "monto_usd": 120000})
RANGO = {"desde": "2026-11-01", "hasta": "2026-11-20"}
for nivel in (0.9, 0.85, 0.9):
    r = cliente.get("/exposiciones/1/var", params=RANGO | {"nivel": nivel})
    print(f"GET /exposiciones/1/var nivel={nivel} -> {r.status_code}, var_cop = {r.json()['var_cop']}")
print("GET /exposiciones/1/var/historial:")
for calculo in cliente.get("/exposiciones/1/var/historial").json():
    print("  ", {k: v for k, v in calculo.items() if k != "creado_en"}, "| creado_en:", type(calculo["creado_en"]).__name__)`;

const SALIDA_HISTORIAL = `GET /exposiciones/1/var nivel=0.9 -> 200, var_cop = 883455.18
GET /exposiciones/1/var nivel=0.85 -> 200, var_cop = 140931.72
GET /exposiciones/1/var nivel=0.9 -> 200, var_cop = 883455.18
GET /exposiciones/1/var/historial:
   {'desde': '2026-10-31', 'hasta': '2026-11-20', 'nivel': 0.9, 'n_rendimientos': 11, 'var_cop': 883455.18} | creado_en: str
   {'desde': '2026-10-31', 'hasta': '2026-11-20', 'nivel': 0.85, 'n_rendimientos': 11, 'var_cop': 140931.72} | creado_en: str
   {'desde': '2026-10-31', 'hasta': '2026-11-20', 'nivel': 0.9, 'n_rendimientos': 11, 'var_cop': 883455.18} | creado_en: str`;

const CODIGO_N_MAS_1 = `"""Listar exposiciones con su historial: cuántas consultas hace el ORM con la carga perezosa y con selectinload."""
from datetime import date

from sqlalchemy import insert, select
from sqlalchemy.orm import Session, selectinload

from comun import Contador, motor_en_memoria
from db.tablas import Base, CalculoVaR, ExposicionFila


def base_con(n):
    """n exposiciones, cada una con dos cálculos de VaR."""
    motor = motor_en_memoria()
    with motor.begin() as c:
        c.execute(insert(Base.metadata.tables["exposicion"]), [{"nombre": f"exposición {i}", "monto_usd": 1000 * i} for i in range(1, n + 1)])
        c.execute(insert(Base.metadata.tables["calculo_var"]),
                  [{"exposicion_id": i, "desde": date(2026, 11, 3), "hasta": date(2026, 11, 20), "nivel": nivel,
                    "n_rendimientos": 12, "var_cop": 1.0} for i in range(1, n + 1) for nivel in (0.9, 0.8)])
    return motor


def listar(motor, *opciones):
    sql = Contador(motor)
    with Session(motor) as sesion:
        filas = sesion.scalars(select(ExposicionFila).options(*opciones).order_by(ExposicionFila.id)).all()
        calculos = sum(len(f.calculos) for f in filas)  # aquí se lee el historial de cada exposición
    return len(filas), calculos, sql.n


for n in (50, 501):
    for nombre, opciones in [("carga perezosa", ()), ("selectinload", (selectinload(ExposicionFila.calculos),))]:
        if n == 501 and not opciones:
            continue
        exposiciones, calculos, consultas = listar(base_con(n), *opciones)
        print(f"{exposiciones} exposiciones, {calculos} cálculos, {nombre}: {consultas} consultas")`;

const SALIDA_N_MAS_1 = `50 exposiciones, 100 cálculos, carga perezosa: 51 consultas
50 exposiciones, 100 cálculos, selectinload: 2 consultas
501 exposiciones, 1002 cálculos, selectinload: 3 consultas`;

const CODIGO_CMP_A = `class ExposicionFila(Base):
    __tablename__ = "exposicion"
    __table_args__ = {"sqlite_autoincrement": True}

    id: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str] = mapped_column(String(80), unique=True)
    monto_usd: Mapped[float] = mapped_column(
        Float, CheckConstraint("monto_usd > 0", name="monto_positivo")
    )`;

const CODIGO_CMP_B = `class ExposicionFila(Base):
    __tablename__ = "exposicion"
    __table_args__ = (
        CheckConstraint("monto_usd > 0", name="monto_positivo"),
        {"sqlite_autoincrement": True},
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str] = mapped_column(String(80), unique=True)
    monto_usd: Mapped[float] = mapped_column(Float)`;

const CODIGO_SESION_MODULO = [
    'motor = create_engine(get_settings().database_url)',
    'sesion = Session(motor)',
    '',
    'def get_db() -> Iterator[Session]:',
    '    yield sesion',
    '',
    'BaseDeDatos = Annotated[Session, Depends(get_db)]',
];

/* ------------------------------------------------------------ Figuras */

/* Las cinco tablas de trm-api (cap-09), con el DDL de demo_ddl.py y src/db/tablas.py. */
const EsquemaTablas = () => {
    const tabla = (x, y, w, nombre, filas, color = '#3D008D', fondo = '#EDE9FE') => (
        <g>
            <rect x={x} y={y} width={w} height={34 + 17 * filas.length} rx="8" fill="#FFFFFF" stroke={color} />
            <rect x={x} y={y} width={w} height="26" rx="8" fill={fondo} stroke={color} />
            <text x={x + w / 2} y={y + 18} fontSize="12.5" textAnchor="middle" fontFamily="monospace" fontWeight="700">{nombre}</text>
            {filas.map((f, i) => (
                <text key={i} x={x + 10} y={y + 43 + 17 * i} fontSize="10.5" fontFamily="monospace" fill="#374151">{f}</text>
            ))}
        </g>
    );
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 720 390" className="w-full h-auto" style={{ minWidth: 600 }} role="img"
                aria-label="Las cinco tablas de trm-api en cap-09. Arriba, exposicion (id con AUTOINCREMENT, nombre VARCHAR(80) único, monto_usd FLOAT con la CHECK monto_usd mayor que 0) y calculo_var (id, creado_en, exposicion_id con clave foránea a exposicion.id, desde, hasta, nivel, n_rendimientos, var_cop). Una exposición tiene muchos cálculos; al borrarla se borran sus cálculos. Abajo, la caché de la fuente: observacion_trm (desde como clave primaria, hasta, valor, guardada_en) y consulta_fuente (id, desde, hasta), sin claves foráneas. A la derecha, registro_prediccion (id, creada_en, version_modelo, entrada y salida en JSON), vacía hasta el capítulo 13.">
                <defs>
                    <marker id="flecha-m9" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
                        <path d="M0,0 L10,5 L0,10 z" fill="#ED1E79" />
                    </marker>
                </defs>
                <text x="20" y="16" fontSize="11.5" fill="#6B7280" fontWeight="700">LO QUE GUARDA EL SERVICIO</text>
                {tabla(20, 26, 270, 'exposicion', ['id  INTEGER PK AUTOINCREMENT', 'nombre  VARCHAR(80) UNIQUE', 'monto_usd  FLOAT', 'CHECK monto_positivo (monto_usd > 0)'])}
                {tabla(420, 26, 280, 'calculo_var', ['id  INTEGER PK', 'creado_en  DATETIME', 'exposicion_id  INTEGER FK', 'desde, hasta  DATE', 'nivel, var_cop  DOUBLE', 'n_rendimientos  INTEGER'])}
                <path d="M 418 104 C 360 104, 350 54, 292 54" fill="none" stroke="#ED1E79" strokeWidth="2" markerEnd="url(#flecha-m9)" />
                <text x="356" y="120" fontSize="10.5" fill="#ED1E79" textAnchor="middle">muchos → 1</text>
                <text x="356" y="134" fontSize="10.5" fill="#ED1E79" textAnchor="middle">delete-orphan</text>
                <text x="20" y="224" fontSize="11.5" fill="#6B7280" fontWeight="700">LA CACHÉ DE LA FUENTE</text>
                {tabla(20, 234, 220, 'observacion_trm', ['desde  DATE PK', 'hasta  DATE', 'valor  DOUBLE', 'guardada_en  DATETIME'], '#0F766E', '#CCFBF1')}
                {tabla(255, 234, 180, 'consulta_fuente', ['id  INTEGER PK', 'desde, hasta  DATE'], '#0F766E', '#CCFBF1')}
                <text x="460" y="224" fontSize="11.5" fill="#6B7280" fontWeight="700">PARA EL CAPÍTULO 13 (VACÍA)</text>
                {tabla(460, 234, 240, 'registro_prediccion', ['id  INTEGER PK', 'creada_en  DATETIME', 'version_modelo  VARCHAR(40)', 'entrada, salida  JSON'], '#9CA3AF', '#F3F4F6')}
                <text x="20" y="380" fontSize="11" fill="#374151">Todas las columnas son NOT NULL: ninguna usa Optional en su Mapped.</text>
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 1. El esquema de <code>trm-api</code> en <code>cap-09</code>. Solo <code>calculo_var</code> tiene clave foránea; la caché no depende de ninguna exposición, y <code>registro_prediccion</code> espera al modelo del capítulo 13.</figcaption>
            <Fuente propia>a partir de <code>src/db/tablas.py</code> (<code>trm-api</code>, <code>cap-09</code>) y del DDL que imprime <code>demo_ddl.py</code></Fuente>
        </figure>
    );
};

/* El camino de GET /exposiciones/1/var con la base, con el orden de demo_camino.py. */
const CaminoPeticion = () => {
    const paso = (y, n, titulo, sub, color = '#3D008D', fondo = '#EDE9FE') => (
        <g>
            <rect x="50" y={y} width="310" height="40" rx="8" fill={fondo} stroke={color} />
            <text x="205" y={y + 17} fontSize="12" textAnchor="middle" fontFamily="monospace" fontWeight="700">{titulo}</text>
            <text x="205" y={y + 32} fontSize="10.5" textAnchor="middle" fill="#4B5563">{sub}</text>
            <circle cx="26" cy={y + 20} r="11" fill="#ED1E79" />
            <text x="26" y={y + 24} fontSize="11" textAnchor="middle" fill="#FFFFFF" fontWeight="700">{n}</text>
        </g>
    );
    const flecha = (x, y) => <line x1={x} y1={y} x2={x} y2={y + 10} stroke="#6b7280" strokeWidth="1.5" markerEnd="url(#flecha-camino)" />;
    const rama = (x, titulo, lineas, color, fondo) => (
        <g>
            <rect x={x} y="172" width="150" height="74" rx="8" fill={fondo} stroke={color} />
            <text x={x + 75} y="190" fontSize="11" textAnchor="middle" fontWeight="700">{titulo}</text>
            {lineas.map((l, i) => <text key={i} x={x + 75} y={206 + 14 * i} fontSize="10" textAnchor="middle" fill="#4B5563">{l}</text>)}
        </g>
    );
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 380 540" className="w-full h-auto" style={{ minWidth: 320, maxWidth: 520 }} role="img"
                aria-label="El camino de GET /exposiciones/1/var con la base. 1, get_fuente abre la sesión HTTP. 2, get_db abre la Session. 3, FuenteConCache pregunta en consulta_fuente si el rango ya se pidió. Si no, 4a: le pide el rango a datos.gov.co, valida las filas y las guarda en observacion_trm con merge, anota el rango en consulta_fuente y hace commit; la primera vez fueron 12 SELECT y 12 INSERT. Si sí, 4b: un solo SELECT a observacion_trm, sin red. 5, la ruta calcula el VaR y agrega una fila a calculo_var con commit. 6, sale la respuesta. 7, get_db cierra la Session y 8, get_fuente cierra la sesión HTTP.">
                <defs>
                    <marker id="flecha-camino" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
                        <path d="M0,0 L10,5 L0,10 z" fill="#6b7280" />
                    </marker>
                </defs>
                {paso(10, 1, 'get_fuente', 'abre la sesión HTTP')}
                {flecha(205, 50)}
                {paso(64, 2, 'get_db', 'abre la Session de la petición')}
                {flecha(205, 104)}
                {paso(118, 3, 'FuenteConCache.pedir', '¿el rango está en consulta_fuente?')}
                {flecha(125, 158)}
                {flecha(285, 158)}
                <circle cx="26" cy="209" r="11" fill="#ED1E79" />
                <text x="26" y="213" fontSize="11" textAnchor="middle" fill="#FFFFFF" fontWeight="700">4</text>
                {rama(50, '4a · no: primera vez', ['pide a datos.gov.co,', 'valida y guarda:', '12 SELECT + 12 INSERT'], '#ED1E79', '#FCE7F3')}
                {rama(210, '4b · sí: segunda vez', ['1 SELECT a', 'observacion_trm,', 'sin red'], '#0F766E', '#CCFBF1')}
                {flecha(125, 246)}
                {flecha(285, 246)}
                {paso(260, 5, 'var_historico', 'calcula el VaR; INSERT en calculo_var')}
                {flecha(205, 300)}
                {paso(314, 6, 'sale la respuesta', '200, con el VaR', '#ED1E79', '#FCE7F3')}
                {flecha(205, 354)}
                {paso(368, 7, 'get_db', 'cierra la Session')}
                {flecha(205, 408)}
                {paso(422, 8, 'get_fuente', 'cierra la sesión HTTP')}
                <text x="14" y="490" fontSize="10.5" fill="#374151">Lo que se abre antes de la ruta se cierra después</text>
                <text x="14" y="505" fontSize="10.5" fill="#374151">de la respuesta, en orden inverso (pasos 7 y 8).</text>
                <text x="14" y="525" fontSize="10.5" fill="#374151">get_settings y hoy corren antes del paso 3; no tocan la base.</text>
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 3. Lo que pasa con la base en <code>GET /exposiciones/1/var</code> para el rango del 1 al 20 de noviembre, con el 30 de noviembre como hoy. La primera vez, la caché se llena (4a); la segunda, responde ella (4b). En las dos, la ruta deja su fila en el historial.</figcaption>
            <Fuente propia>a partir de la ejecución de <code>demo_camino.py</code> sobre <code>trm-api</code> (<code>cap-09</code>)</Fuente>
        </figure>
    );
};

/* Las dos maneras de crear el esquema, con lo que muestran conftest.py, demo_alembic.py y demo_arranque.py. */
const DosEsquemas = () => (
    <figure className="my-8">
        <div className="overflow-x-auto">
            {/* fuente-ok: es la figura 2; su <Fuente> va al pie, después del figcaption */}
            <table className="text-sm" style={{ minWidth: 560 }}>
                <thead><tr><th></th><th>Las pruebas de las rutas</th><th>El servicio</th></tr></thead>
                <tbody>
                    <tr><td>La base</td><td>En memoria, vacía, una por prueba (<code>sqlite://</code> con <code>StaticPool</code>)</td><td>Un archivo: <code>trm.db</code>, o lo que diga <code>DATABASE_URL</code></td></tr>
                    <tr><td>Quién crea las tablas</td><td><code>Base.metadata.create_all</code>, en la fixture <code>motor_de_prueba</code></td><td><code>alembic upgrade head</code>, antes de lanzar uvicorn</td></tr>
                    <tr><td>El <code>lifespan</code></td><td>No corre: <code>TestClient</code> sin <code>with</code></td><td>Se niega a arrancar si la base no está en la última revisión</td></tr>
                    <tr><td>Qué garantiza que coincidan</td><td colSpan={2}><code>test_migraciones.py</code>: <code>upgrade head</code> sobre una base vacía, <code>compare_metadata</code> sin diferencias, <code>downgrade base</code> sin tablas y la CHECK comprobada sobre la base migrada</td></tr>
                </tbody>
            </table>
        </div>
        <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 2. Dos caminos al mismo esquema. Las pruebas de las rutas van rápido porque no migran; <code>test_migraciones.py</code> comprueba que lo que crea Alembic sea lo mismo que crea <code>create_all</code>.</figcaption>
        <Fuente propia>a partir de <code>tests/conftest.py</code>, <code>tests/test_migraciones.py</code> y <code>src/app.py</code> (<code>trm-api</code>, <code>cap-09</code>)</Fuente>
    </figure>
);

/* ------------------------------------------------------------ 1. Antes de empezar */

const AperturaSection = () => (
    <div className="prose-lp">
        <Motivacion gancho="¿Dónde quedó la exportación de café?">
            <p>En <code>trm-api</code> <code>cap-08</code> registras una exposición de 120 000 dólares, calculas su VaR y reinicias el servicio para cambiar la configuración. La exposición ya no está: vivía en un diccionario, en la memoria del proceso, como lo advirtió el capítulo 6. El VaR que calculaste tampoco quedó en ninguna parte. Si mañana el comité pregunta qué cifra entregó el servicio el martes, nadie lo puede decir.</p>
            <p>Esta semana, <code>trm-api</code> guarda en una base de datos lo que no puede perder: las exposiciones, cada VaR que calcula y las observaciones de la TRM que ya le pidió a la fuente. Y el esquema de esa base se crea y se cambia con migraciones versionadas, no a mano.</p>
        </Motivacion>

        <h3>Cómo se usa este material</h3>
        <p>Semana 9 · sesión de 4 horas. Lleva el repositorio de tu proyecto y el de <code>trm-api</code> en la etiqueta <code>cap-09</code>.</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Momento</th><th>Qué se hace</th></tr></thead>
                <tbody>
                    <tr><td>Teoría</td><td><ul>
                        <li>ORM frente a SQL en crudo; SQLAlchemy Core y ORM (sección 2)</li>
                        <li>Modelado: tablas, relaciones y restricciones (sección 3)</li>
                        <li>SQLite para desarrollo local (secciones 2 a 4)</li>
                        <li>Migraciones con Alembic (sección 5)</li>
                    </ul></td></tr>
                    <tr><td>Práctica</td><td><ul>
                        <li>Conectar la API a SQLite con una sesión por petición (sección 4)</li>
                        <li>Registrar el histórico de resultados que entrega: cada VaR calculado (sección 6)</li>
                        <li>El reto: la persistencia en <code>trm-api</code> (sección 6)</li>
                    </ul></td></tr>
                    <tr><td>Trabajo autónomo</td><td><ul>
                        <li>La tabla de registro de predicciones de tu proyecto, con su migración (sección 7)</li>
                    </ul></td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>según el syllabus del curso (semana 9)</Fuente>

        <Box type="info" label="Lo que ya viste">
            <p className="mb-0">Las dependencias con <code>yield</code>, <code>dependency_overrides</code> y el <code>lifespan</code> que no deja arrancar (capítulo 8); <code>ExposicionNueva</code> y <code>Exposicion</code> (capítulos 4 y 6); <code>ObservacionTRM</code>, que valida cada fila de la fuente (capítulo 7). Aquí se usan sin volver a explicarlos.</p>
        </Box>

        <Box type="info" label="Lo que entregas esta semana">
            <p className="mb-0">Dos cosas, en el repositorio de siempre. El <strong>reto</strong> de la sección 6: la persistencia en <code>trm-api</code>, con sus pruebas. Y el <strong>trabajo autónomo</strong> de la sección 7, sobre tu proyecto. <code>trm-api</code> en <code>cap-09</code> agrega dos dependencias, <code>sqlalchemy==2.1.10</code> y <code>alembic==1.20.1</code>, la carpeta <code>src/db/</code>, el archivo <code>alembic.ini</code> y la carpeta <code>migraciones/</code>. Antes de levantar el servicio hay que correr <code>alembic upgrade head</code>.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 2. Por qué una base: SQL, Core y ORM */

const SqlOrmSection = () => (
    <div className="prose-lp">
        <h3>Lo que se pierde al reiniciar</h3>
        <p>Este guion lanza dos procesos seguidos: el primero crea una exposición y el segundo las lista. Lo hace con <code>cap-08</code> y con <code>cap-09</code>:</p>
        <CodeBlock title="demo_reinicio.py" lang="python" code={CODIGO_REINICIO} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_REINICIO} />) }]} />
        <p>Con <code>cap-08</code>, el segundo proceso arranca con el diccionario vacío. Con <code>cap-09</code>, la exposición está en un archivo y el segundo proceso la encuentra. El guion corre <code>alembic upgrade head</code> antes del primer proceso: sin eso, <code>cap-09</code> no arranca (sección 5).</p>

        <h3>SQLite para empezar</h3>
        <p>SQLite no es un servidor aparte: es almacenamiento local para una aplicación, y su documentación dice que no compite con las bases cliente/servidor sino con <code>fopen()</code> <Cita k='sqlite-doc-whentouse' loc='introducción' />. La base es un archivo, y Python trae lo necesario para abrirlo en su biblioteca estándar, el módulo <code>sqlite3</code>. Según sqlite.org, funciona muy bien para la mayoría de los sitios web de tráfico bajo y medio <Cita k='sqlite-doc-whentouse' loc='«Websites»' />. Si un sitio escribe mucho o necesita varios servidores, la misma página sugiere considerar una base cliente/servidor <Cita k='sqlite-doc-whentouse' loc='«High-volume Websites»' />: SQLite admite muchos lectores a la vez, pero un solo escritor en cada momento <Cita k='sqlite-doc-whentouse' loc='«High Concurrency»' />. <code>trm-api</code> escribe poco y corre en un solo servidor, así que SQLite le alcanza para desarrollar. En el capítulo 12, Render le da PostgreSQL, y el código de este capítulo cambia poco: sobre todo, la URL.</p>

        <h3>Tres maneras de pedir lo mismo</h3>
        <p>SQLAlchemy tiene dos pisos. Abajo está <strong>Core</strong>: tablas, sentencias como <code>select()</code> e <code>insert()</code>, y conexiones. Arriba está el <strong>ORM</strong>, que pone clases de Python sobre esas tablas y una sesión que las sigue. Y siempre se puede escribir el SQL a mano, con <code>text()</code>. Las tres maneras, con la misma pregunta sobre la tabla <code>exposicion</code> de <code>trm-api</code>:</p>
        <Accordion items={[{ titulo: 'Lo que comparten los guiones (comun.py)', contenido: (<CodeBlock title="comun.py" lang="python" code={CODIGO_COMUN} />) }]} />
        <CodeBlock title="demo_tres_formas.py" lang="python" code={CODIGO_TRES_FORMAS} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_TRES_FORMAS} />) }]} />
        <p>Las tres mandan casi la misma sentencia, con un <code>?</code> donde iba el 100 000. Lo que cambia es lo que recibes: con <code>text()</code> y con Core, filas; con el ORM, objetos <code>ExposicionFila</code> que la sesión sigue (sección 4). <code>trm-api</code> usa las tres, cada una donde mejor se lee: el ORM para el CRUD de exposiciones y el historial, Core para cargar miles de filas de una vez, y <code>text()</code> para un resumen que se escribe mejor en SQL.</p>

        <h3>El SQL en crudo y la inyección</h3>
        <p>El riesgo del SQL en crudo no es el SQL: es armarlo pegando texto. Este guion busca una exposición por su nombre de dos maneras, con un f-string y con un parámetro, usando solo <code>sqlite3</code>:</p>
        <CodeBlock title="demo_inyeccion.py" lang="python" code={CODIGO_INYECCION} />

        <Ejercicio tipo="E2"><MCQ
            pregunta={<>Antes de abrir la salida: con el nombre <code>x' OR '1'='1</code>, ¿qué devuelve <code>con_fstring</code>?</>}
            opciones={[
                { texto: 'Una lista vacía, porque ninguna exposición se llama así', correcta: false },
                { texto: 'Las dos exposiciones de la tabla', correcta: true, justificacion: "La comilla del nombre cierra la del f-string, y el resto queda como SQL: WHERE nombre = 'x' OR '1'='1'. La segunda condición siempre es verdadera, así que pasan todas las filas." },
                { texto: 'Un error de sintaxis de SQL por las comillas', correcta: false },
                { texto: 'Solo la primera exposición, la del id 1', correcta: false },
            ]}
        /></Ejercicio>

        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_INYECCION} />) }]} />
        <p>Con el f-string, ese nombre agrega una condición que siempre se cumple, y salen todas las exposiciones. La documentación de <code>sqlite3</code> muestra el mismo ataque y pide usar los marcadores <code>?</code> en lugar de armar la consulta con operaciones de texto <Cita k='python-doc-sqlite3' loc='«How to use placeholders to bind values in SQL queries»' />. El <code>DROP TABLE</code> no corrió, pero no porque el f-string lo impidiera: <code>execute()</code> de <code>sqlite3</code> acepta una sola sentencia, y con más de una lanza <code>ProgrammingError</code> <Cita k='python-doc-sqlite3' loc='«Cursor objects»' />. Esa red es de <code>sqlite3</code>; otro driver puede no tenerla.</p>

        <Box type="warn" label="En PostgreSQL, el DROP TABLE sí corre">
            <p>Para la línea base de este capítulo se probó el mismo f-string contra PostgreSQL 16.2, con dos drivers de PostgreSQL, psycopg2 y psycopg, sobre una tabla de prueba llamada <code>usuarios</code>. Con los dos, la sentencia corrió sin error y la tabla desapareció:</p>
            <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_POSTGRES} />) }]} />
            <Fuente propia>ejecución del docente el 2026-12-13, con PostgreSQL 16.2 embebido (pgserver), SQLAlchemy 2.1.10, psycopg y psycopg2</Fuente>
            <p className="mb-0">La misma salida muestra otras dos diferencias que verás en el capítulo 12: PostgreSQL sí hace cumplir el largo de <code>VARCHAR(50)</code>, y una URL <code>postgresql://</code> sin driver usa psycopg.</p>
        </Box>

        <h3>Ligar no es escapar</h3>
        <p>¿Qué hace SQLAlchemy con un parámetro? Este guion imprime lo que le llega a la base:</p>
        <CodeBlock title="demo_ligar.py" lang="python" code={CODIGO_LIGAR} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_LIGAR} />) }]} />
        <p>El texto de la sentencia lleva un <code>?</code>, y el valor viaja aparte, en su propia lista. SQLAlchemy no le quita comillas ni le agrega barras al nombre: lo <em>liga</em> como parámetro, y la base nunca lo lee como SQL. La documentación de SQLAlchemy pide usar siempre parámetros ligados, entre otras cosas para evitar la inyección de SQL <Cita k='sqlalchemy-doc-dbapi-transactions' loc='«Sending Parameters»' />. Con <code>select()</code> de Core no hace falta pedirlo: el valor de la comparación también sale como parámetro.</p>

        <h3>Muchas filas de una vez</h3>
        <p>La historia completa de la TRM, desde el 2 de diciembre de 1991, tiene 8401 observaciones (<code>tests/datos/trm_historia.json</code>). Para no pedírselas a la fuente una por una, <code>trm-api</code> puede cargarlas en la caché de una vez, con Core:</p>
        <CodeBlock title="src/db/precarga.py" lang="python" code={CODIGO_PRECARGA} />
        <p><code>insert(OBSERVACIONES)</code> con una lista de diccionarios manda todas las filas en una sola llamada. Las filas se validan antes con <code>ObservacionTRM</code>, como cualquier dato que llega de la fuente (capítulo 7). ¿Cuánto cuesta lo mismo con el ORM?</p>
        <CodeBlock title="demo_carga_masiva.py" lang="python" code={CODIGO_CARGA_MASIVA} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_CARGA_MASIVA} />) }]} />
        <Fuente propia>medido una vez por el docente el 2026-12-13, en un computador con Apple Silicon; en otro computador las cifras cambian, pero no el orden</Fuente>
        <p>Con objetos, el ORM no manda una sentencia por fila: junta las filas en sentencias de hasta 1000, el tamaño de lote por defecto en la mayoría de las bases, y de ahí las 9 llamadas. SQLAlchemy lo llama <em>insertmanyvalues</em> <Cita k='sqlalchemy-doc-connections' loc='«“Insert Many Values” Behavior for INSERT statements»' />. Lo que cuesta es crear 8401 objetos y que la sesión los siga. <code>insert()</code> del ORM con una lista de diccionarios activa su modo masivo <Cita k='sqlalchemy-doc-orm-dml' loc='«ORM Bulk INSERT Statements»' />, y en la medición queda cerca de Core. Para el CRUD, donde entra una fila por petición, la diferencia no se nota.</p>

        <h3>Un resumen en SQL</h3>
        <p>Hay preguntas que se escriben mejor en SQL. El promedio mensual de la TRM desde julio, sobre la historia precargada:</p>
        <CodeBlock title="demo_resumen.py" lang="python" code={CODIGO_RESUMEN} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_RESUMEN} />) }]} />
        <p><code>:desde</code> es un parámetro ligado, igual que en <code>demo_ligar.py</code>. Diciembre tiene 6 días porque la historia termina el 8 de diciembre de 2026.</p>

        <Emparejamiento
            titulo="¿Con qué lo harías?"
            enunciado="Relaciona cada tarea de trm-api con la manera de hablarle a la base que mejor le sirve, según esta sección."
            lang="python"
            etiquetaIzq="Tarea"
            etiquetaDer="Cómo"
            izquierda={[
                'Guardar la exposición que llega en un POST',
                'Cargar las 8401 observaciones de la historia',
                'El promedio mensual de la TRM desde una fecha',
                'Buscar una exposición por el nombre que escribió el cliente',
            ]}
            derecha={[
                'text() con un parámetro :desde',
                'Cualquiera de las tres, con el nombre como parámetro ligado',
                'El ORM: una ExposicionFila en la sesión de la petición',
                'insert() de Core con la lista de filas validadas',
            ]}
            solucion={[2, 3, 0, 1]}
        />
    </div>
);

/* ------------------------------------------------------------ 3. Modelar */

const ModelarSection = () => (
    <div className="prose-lp">
        <h3>Una sola Base</h3>
        <p>Las tablas de <code>trm-api</code> viven en <code>src/db/tablas.py</code>. Las dos del dominio:</p>
        <CodeBlock title="src/db/tablas.py (Base, la exposición y sus cálculos)" lang="python" code={CODIGO_TABLAS_EXPOSICION} />
        <p><code>Base</code> hereda de <code>DeclarativeBase</code>, la forma de SQLAlchemy 2.0, que reemplaza a la función <code>declarative_base()</code> <Cita k='sqlalchemy-doc-declarative-styles' loc='«Using a Declarative Base Class»' />. Hay una sola, y todas las tablas cuelgan de ella: <code>Base.metadata</code> las reúne, y es lo que Alembic compara con la base de datos (sección 5). Con dos <code>Base</code>, <code>create_all</code> o Alembic pueden mirar la que no tiene las tablas.</p>
        <p>Cada columna es un atributo <code>Mapped[...]</code> con <code>mapped_column()</code>, que en el estilo declarativo reemplaza a <code>Column()</code> <Cita k='sqlalchemy-doc-declarative-tables' loc='«Declarative Table with mapped_column()»' />. El tipo de Python dentro de <code>Mapped</code> da el tipo de SQL y, si la columna no dice <code>nullable</code> ni es clave primaria, también la nulabilidad: con <code>Optional</code>, la columna admite NULL; sin él, no <Cita k='sqlalchemy-doc-declarative-tables' loc='«mapped_column() derives the datatype and nullability from the Mapped annotation»' />. Este es el <code>CREATE TABLE</code> que resulta:</p>
        <CodeBlock title="demo_ddl.py" lang="python" code={CODIGO_DDL} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_DDL} />) }]} />
        <p>Nadie escribió <code>nullable=False</code>, y todas las columnas son <code>NOT NULL</code>. <code>nivel</code>, con <code>Mapped[float]</code> a secas, sale <code>DOUBLE</code>; <code>monto_usd</code> sale <code>FLOAT</code> porque pide <code>Float</code> explícitamente. <code>__table_args__</code> pasa a la tabla argumentos adicionales, normalmente restricciones <Cita k='sqlalchemy-doc-declarative-tables' loc='«Declarative Table Configuration»' />: la restricción <code>CHECK</code> con nombre y una opción de SQLite que verás al final de la sección. La <code>CHECK</code> repite la regla de <code>ExposicionNueva</code>: Pydantic la aplica a lo que llega por la API, y la base, a lo que llegue por cualquier otro camino, como un guion o una migración. Por qué va en <code>__table_args__</code> y no dentro de <code>mapped_column</code> se ve en la sección 5.</p>

        <EsquemaTablas />

        <h3>Una exposición, muchos cálculos</h3>
        <p><code>CalculoVaR</code> guarda cada VaR que el servicio calcula. Su columna <code>exposicion_id</code> lleva <code>ForeignKey("exposicion.id")</code>, y las dos clases se apuntan con <code>relationship()</code> y <code>back_populates</code>. Es el patrón uno a muchos de SQLAlchemy: la clave foránea va en la tabla hija, y la colección, en la clase padre <Cita k='sqlalchemy-doc-relationships' loc='«One To Many»' />. Con <code>cascade="all, delete-orphan"</code>, borrar una exposición marca sus cálculos para borrarlos <Cita k='sqlalchemy-doc-cascades' loc='«delete»' />, y un cálculo que se saca de la colección de su exposición también se borra <Cita k='sqlalchemy-doc-cascades' loc='«delete-orphan»' />. Un cálculo de una exposición que ya no existe no le sirve a nadie.</p>

        <h3>Las claves foráneas, apagadas por defecto</h3>
        <p>¿Qué pasa si alguien guarda un cálculo de la exposición 99, que no existe?</p>
        <CodeBlock title="demo_claves_foraneas.py" lang="python" code={CODIGO_CLAVES} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_CLAVES} />) }]} />
        <p>SQLite acepta la clave foránea en el <code>CREATE TABLE</code>, pero no la hace cumplir: viene apagada y hay que encenderla en cada conexión <Cita k='sqlite-doc-foreignkeys' loc='«2. Enabling Foreign Key Support»' />. La documentación de SQLAlchemy dice lo mismo: el <code>PRAGMA foreign_keys = ON</code> tiene que correr en todas las conexiones antes de usarlas <Cita k='sqlalchemy-doc-sqlite' loc='«Foreign Key Support»' />. En <code>trm-api</code> eso lo hace el motor:</p>
        <CodeBlock title="src/db/sesion.py" lang="python" code={CODIGO_MOTOR} />
        <p>El evento <code>"connect"</code> corre con cada conexión nueva que abre ese motor. El listener se registra solo si el dialecto es <code>sqlite</code>, así que el mismo <code>crear_motor</code> sirve con PostgreSQL.</p>

        <h3>Lo que SQLite no revisa</h3>
        <CodeBlock title="demo_tipos.py" lang="python" code={CODIGO_TIPOS} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_TIPOS} />) }]} />
        <p>SQLite ignora el número de <code>VARCHAR(80)</code>: no limita el largo del texto <Cita k='sqlite-doc-datatypes' loc='«3.1.1. Affinity Name Examples»' />. El tipo de una columna es una recomendación, no una obligación, y una columna puede guardar cualquier tipo de dato <Cita k='sqlite-doc-datatypes' loc='«3. Type Affinity»' />, salvo una <code>INTEGER PRIMARY KEY</code> <Cita k='sqlite-doc-datatypes' loc='«2. Storage Classes and Datatypes»' /> o una columna de una tabla STRICT <Cita k='sqlite-doc-datatypes' loc='«1. Datatypes In SQLite»' />, que se ven más abajo. Por eso <code>'tres mil'</code> se queda como texto en una columna <code>FLOAT</code>. Y la <code>CHECK</code> lo deja pasar: en SQLite, un texto es mayor que cualquier número <Cita k='sqlite-doc-datatypes' loc='«4.1. Sort Order»' />, así que <code>'tres mil' &gt; 0</code> se cumple.</p>
        <p>La base no es la que valida en <code>trm-api</code>: es Pydantic, en la puerta. <code>ExposicionNueva</code> exige <code>max_length=80</code> y <code>gt=0</code>, y a la caché solo entra lo que pasó por <code>ObservacionTRM</code> (sección 6). Desde la versión 3.37.0, SQLite ofrece tablas <code>STRICT</code>, que sí hacen cumplir los tipos <Cita k='sqlite-doc-datatypes' loc='«1. Datatypes In SQLite»' />; <code>trm-api</code> no las usa.</p>

        <h3>Un id que no vuelve</h3>
        <p>El capítulo 6 prometió que el id de una exposición borrada no se reusa, y tiene una prueba que lo exige. Con SQLite, esa prueba falla si la tabla no lleva <code>AUTOINCREMENT</code>. Este guion repite lo que hace la prueba, con dos tablas:</p>
        <TablaTraza
            titulo="Traza: ¿qué id recibe la fila nueva?"
            enunciado={<>Completa las dos últimas columnas con los ids que quedan en cada tabla después de cada paso.</>}
            codigo={CODIGO_AUTOINC}
            lang="python"
            columnas={[
                { clave: 'paso', titulo: 'Paso' },
                { clave: 'operacion', titulo: 'Qué se hace' },
                { clave: 'sin', titulo: 'sin_autoincrement' },
                { clave: 'con', titulo: 'con_autoincrement' },
            ]}
            ocultas={['sin', 'con']}
            filas={[
                { paso: 1, operacion: 'insert de café, maquinaria y deuda', sin: '[1, 2, 3]', con: '[1, 2, 3]' },
                { paso: 2, operacion: 'delete de la fila 3, la última', sin: '[1, 2]', con: '[1, 2]' },
                { paso: 3, operacion: 'insert de flores', sin: '[1, 2, 3]', con: '[1, 2, 4]' },
            ]}
            pista="Sin AUTOINCREMENT, SQLite busca un entero sin usar; con AUTOINCREMENT, recuerda el mayor que ya entregó."
        />
        <Accordion items={[{ titulo: 'Comprobarlo: la salida de demo_autoincrement.py', contenido: (<CodeBlock lang="text" code={SALIDA_AUTOINC} />) }]} />
        <p>Sin <code>AUTOINCREMENT</code>, la fila nueva recibe un entero sin usar, normalmente uno más que el mayor que hay en la tabla. Con <code>AUTOINCREMENT</code>, SQLite no reusa nunca el id de una fila borrada <Cita k='sqlite-doc-autoincrement' loc='«1. Summary»' />. La misma página advierte que cuesta CPU, memoria y disco, y que normalmente no hace falta <Cita k='sqlite-doc-autoincrement' loc='«1. Summary»' />. SQLAlchemy no lo recomienda para uso general, y no lo escribe a menos que se le pida <Cita k='sqlalchemy-doc-sqlite' loc='«SQLite Auto Incrementing Behavior»' />, con <code>sqlite_autoincrement=True</code> <Cita k='sqlalchemy-doc-sqlite' loc='«Using the AUTOINCREMENT Keyword»' />.</p>
        <p><code>trm-api</code> lo pide en <code>exposicion</code>, y solo ahí, por la promesa del capítulo 6: un cliente que guardó el id 3 de una exposición borrada no debe encontrar, después, otra exposición con ese id. En <code>calculo_var</code> nadie guarda ids, así que no hace falta.</p>
    </div>
);

/* ------------------------------------------------------------ 4. Una sesión por petición */

const SesionSection = () => (
    <div className="prose-lp">
        <h3>La URL de la base</h3>
        <p>La dirección de la base es configuración, como la de la fuente: entra a <code>Settings</code> (capítulo 8).</p>
        <CodeBlock title="src/config.py (la base)" lang="python" code={CODIGO_CONFIG_DB} />
        <p>En <code>sqlite:///trm.db</code>, el nombre del archivo empieza después de la tercera barra; una ruta absoluta lleva cuatro barras, y <code>sqlite://</code> a secas es una base en memoria <Cita k='sqlalchemy-doc-sqlite' loc='«Connect Strings»' />. Así, <code>trm.db</code> queda en la carpeta desde donde se lanza el servicio. <code>motor_para</code>, en <code>src/db/sesion.py</code>, guarda un motor por URL con <code>lru_cache</code>: el motor se crea una vez por URL y se conserva en todo el proceso, como recomienda SQLAlchemy <Cita k='sqlalchemy-doc-connections' loc='«Basic Usage»' />. Es el que tiene las conexiones abiertas.</p>

        <h3><code>get_db</code>, como <code>get_fuente</code></h3>
        <CodeBlock title="src/dependencias.py (la fuente y la base)" lang="python" code={CODIGO_DEP_DB} />
        <p>Las dos tienen la misma forma: abren algo antes de la ruta, lo entregan con <code>yield</code> y lo cierran cuando la petición termina. <code>get_fuente</code> cierra en un <code>finally</code>; <code>get_db</code> usa <code>with</code>, que cierra la sesión aunque la ruta lance una excepción. Es el patrón básico que describe SQLAlchemy para una aplicación web cuando el framework no trae su propia integración: una sesión al empezar la petición, un <code>commit</code> al final de las que escriben (POST, PUT, DELETE) y el cierre al terminar <Cita k='sqlalchemy-doc-session-basics' loc='«When do I construct a Session, when do I commit it, and when do I close it?»' />. La guía de FastAPI escribe la misma dependencia, <code>get_session</code>, con <code>yield</code> y un alias <code>SessionDep</code> <Cita k='fastapi-doc-sql' loc='«Create a Session Dependency»' />. Esa guía usa SQLModel, una biblioteca construida sobre SQLAlchemy y Pydantic <Cita k='fastapi-doc-sql' loc='«SQL (Relational) Databases»' />. Aquí se usa SQLAlchemy directamente, que es lo que pide el Taller del Corte II.</p>

        <h3>Lo que hace la sesión</h3>
        <CodeBlock title="demo_sesion.py" lang="python" code={CODIGO_SESION} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_SESION} />) }]} />
        <ul>
            <li><strong><code>add</code> no habla con la base.</strong> El objeto queda pendiente, sin id y sin ninguna sentencia enviada.</li>
            <li><strong><code>flush</code> manda el INSERT</strong> dentro de la transacción, y la base le da el id. Con su configuración por defecto, la sesión también hace <code>flush</code> sola antes de una consulta, y dentro de <code>commit</code> lo hace siempre <Cita k='sqlalchemy-doc-session-basics' loc='«Flushing»' />.</li>
            <li><strong><code>get(1)</code> no consultó la base</strong>: el contador sigue en una sentencia. La sesión busca primero en su mapa de identidad, los objetos que ya tiene <Cita k='sqlalchemy-doc-session-basics' loc='«Get by Primary Key»' />. No es una caché de consultas: un <code>select()</code> sí va siempre a la base <Cita k='sqlalchemy-doc-session-basics' loc='«Is the Session a cache?»' />.</li>
            <li><strong>Hasta el <code>commit</code>, nada es definitivo.</strong> Después del <code>rollback</code>, la fila 1 no existe; después del <code>commit</code>, otra sesión la ve.</li>
        </ul>

        <DetectaError
            titulo="Diagnostica la sesión compartida"
            enunciado={<>Un compañero quiere ahorrarse abrir una sesión en cada petición y escribe esto en <code>dependencias.py</code>. Las pruebas pasan una por una. <strong>¿Qué línea causa el fallo?</strong></>}
            lang="python"
            lineas={CODIGO_SESION_MODULO}
            lineaCorrecta={2}
            tipos={[
                'Error de configuración: el motor debería crearse dentro de get_db, en cada petición.',
                'Error de alcance: una sola sesión, creada al importar, para todas las peticiones.',
                'Error de tipo: get_db no puede devolver Iterator[Session] si no abre nada.',
                'Error de orden: BaseDeDatos se define antes de que exista la sesión.',
            ]}
            tipoCorrecto={1}
            consecuencias={[
                'Dos peticiones al mismo tiempo usan la misma sesión desde hilos distintos.',
                'Ninguna petición puede escribir en la base, porque la sesión nunca hace commit.',
                'FastAPI rechaza la dependencia al arrancar, porque no tiene finally.',
                'Cada petición abre una conexión nueva y nunca la devuelve.',
            ]}
            consecuenciaCorrecta={0}
            explicacion={<>Una <code>Session</code> es un objeto con estado que representa una transacción: no se comparte entre hilos sin sincronizar, y se usa desde un solo hilo a la vez <Cita k='sqlalchemy-doc-session-basics' loc='«Is the Session thread-safe? Is AsyncSession safe to share in concurrent tasks?»' />. FastAPI corre cada ruta escrita con <code>def</code> en un grupo de hilos <Cita k='fastapi-doc-async' loc='«Path operation functions»' />, así que dos peticiones simultáneas tocan la misma sesión. Además, lo que una petición deja a medias lo hereda la siguiente. Las pruebas, que van una por una, no lo ven.</>}
            impacto={<>Crear el motor al importar no es el problema: el motor sí se comparte, y está hecho para eso. El criterio B3 del Taller del Corte II pide justamente eso: ninguna sesión a nivel de módulo.</>}
        />

        <h3>El CRUD sobre la base</h3>
        <p>Las rutas de exposiciones dejan el diccionario y reciben la sesión con el alias <code>BaseDeDatos</code>:</p>
        <CodeBlock title="src/routers/exposiciones.py (crear y borrar)" lang="python" code={CODIGO_RUTAS_CRUD} />
        <CodeBlock title="demo_crud.py" lang="python" code={CODIGO_CRUD} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_CRUD} />) }]} />
        <p>Las respuestas son las mismas del capítulo 6, con una más: el 409. El nombre es <code>UNIQUE</code> en la tabla, y la base rechaza el segundo con <code>IntegrityError</code>. <code>_guardar</code> deshace la transacción con <code>rollback</code>, para que la sesión quede usable, y responde 409 en vez de dejar que salga un 500. La regla vive en la base, no en un <code>if</code> que busque el nombre antes de guardar: con dos peticiones al mismo tiempo, las dos podrían pasar el <code>if</code>.</p>

        <h3>De la fila al modelo de respuesta</h3>
        <CodeBlock title="demo_from_attributes.py" lang="python" code={CODIGO_FROM_ATTR} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_FROM_ATTR} />) }]} />
        <p>Pydantic valida diccionarios. Para que lea los atributos de un objeto, como una <code>ExposicionFila</code>, hay que pedírselo con <code>from_attributes=True</code>, en <code>model_validate</code> o en la configuración del modelo. En Pydantic 1 se llamaba <code>orm_mode</code> <Cita k='pydantic-doc-migration' loc='«Changes to config»' />; si lo ves en un tutorial, el tutorial es de Pydantic 1. <code>trm-api</code> lo pide en cada llamada, en <code>_como_modelo</code>, para que <code>Exposicion</code> siga siendo el modelo del capítulo 6, que no sabe nada de la base.</p>

        <h3>Hilos, conexiones y la base en memoria</h3>
        <p>El módulo <code>sqlite3</code> no deja, por defecto, usar una conexión desde un hilo distinto del que la creó: eso controla <code>check_same_thread</code> <Cita k='python-doc-sqlite3' loc='«Module functions»' />. La guía de FastAPI lo apaga a mano, porque una sola petición puede usar más de un hilo <Cita k='fastapi-doc-sql' loc='«Create an Engine»' />. ¿Hace falta con SQLAlchemy 2.1?</p>
        <CodeBlock title="demo_pools.py" lang="python" code={CODIGO_POOLS} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_POOLS} />) }]} />
        <p>Con una base en archivo, SQLAlchemy apaga <code>check_same_thread</code> por su cuenta y usa <code>QueuePool</code>, un grupo de conexiones que se reparten entre los hilos. Con una base en memoria, por defecto, SQLAlchemy usa un pool con una conexión por hilo: cada hilo recibe su propia conexión, y por lo tanto su propia base <Cita k='sqlalchemy-doc-sqlite' loc='«Concurrency/Threading/Pooling Behavior»' />: un hilo no ve las tablas que creó otro. Por eso <code>trm-api</code> no escribe <code>check_same_thread</code> en <code>crear_motor</code>, y las pruebas, que usan una base en memoria, sí lo hacen.</p>

        <h3>Las pruebas, con su propia base</h3>
        <CodeBlock title="tests/conftest.py (la base)" lang="python" code={CODIGO_CONFTEST_DB} />
        <p><code>motor_de_prueba</code> crea una base en memoria por prueba. <code>StaticPool</code> le da una sola conexión, la misma para todos los hilos, así que el hilo de <code>TestClient</code> ve las tablas que creó <code>create_all</code>. SQLAlchemy lo describe como un recurso para cuando el acceso es en serie, como en una suite de pruebas que corre en un solo hilo <Cita k='sqlalchemy-doc-sqlite' loc='«Using StaticPool for Single-Connection Memory Databases»' />: es el caso de pytest, y no el de un servicio. <code>get_db</code> se sustituye con <code>dependency_overrides</code>, como la fuente en el capítulo 8. Y el cliente no usa <code>with</code>, así que el <code>lifespan</code> no corre: exigiría una base migrada (sección 5).</p>
    </div>
);

/* ------------------------------------------------------------ 5. Migraciones con Alembic */

const MigracionesSection = () => (
    <div className="prose-lp">
        <h3>Por qué no basta <code>create_all</code></h3>
        <p><code>Base.metadata.create_all</code> crea las tablas que faltan, y para las pruebas es suficiente. Pero el esquema cambia: en el reto agregarás una columna, y en el capítulo 13 llega el modelo. Con una base que ya tiene datos, alguien tiene que llevarla del esquema viejo al nuevo, siempre igual en cada computador y en Render. Alembic lo hace con <strong>migraciones</strong>: archivos de Python versionados con el código, cada uno con un <code>upgrade()</code> que aplica un cambio y un <code>downgrade()</code> que lo deshace, encadenados por sus identificadores.</p>

        <h3><code>alembic init</code> y su primer error</h3>
        <CodeBlock title="demo_alembic.py" lang="python" code={CODIGO_ALEMBIC} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_ALEMBIC} />) }]} />
        <p>Recién iniciado, <code>alembic.ini</code> trae <code>sqlalchemy.url = driver://user:pass@localhost/dbname</code>, una plantilla que hay que cambiar por la URL real <Cita k='alembic-doc-tutorial' loc='«Editing the .ini File»' />. Si no se cambia, el primer <code>--autogenerate</code> termina buscando un dialecto llamado <code>driver</code>. <code>trm-api</code> no escribe la URL en el <code>.ini</code>: la toma de <code>Settings</code>, en <code>migraciones/env.py</code>.</p>
        <CodeBlock title="migraciones/env.py (la URL y los modelos)" lang="python" code={CODIGO_ENV} />
        <p>Así, <code>DATABASE_URL</code> vale para el servicio y para las migraciones, y no hay dos lugares donde cambiarla. El <code>replace("%", "%%")</code> no es un adorno: el <code>.ini</code> trata el signo de porcentaje como el inicio de una interpolación, y una contraseña que lo lleve hay que escaparla <Cita k='alembic-doc-tutorial' loc='«Escaping Characters in ini files»' />. <code>target_metadata</code> es la <code>Base.metadata</code> de la sección 3: lo que Alembic compara con la base.</p>

        <h3>La migración que escribe <code>--autogenerate</code></h3>
        <p><code>alembic revision --autogenerate -m "..."</code> compara los modelos con la base y escribe una migración con las diferencias. Este es el comienzo de la primera de <code>trm-api</code>:</p>
        <CodeBlock title="migraciones/versions/7dfe91e534bd_tablas_del_capitulo_9.py (la tabla exposicion)" lang="python" code={CODIGO_MIGRACION} />
        <p>El encabezado lo dice: <em>please adjust</em>. La documentación de Alembic advierte que autogenerate no es perfecto, y que la migración se revisa y se corrige a mano <Cita k='alembic-doc-autogenerate' loc='«What does Autogenerate Detect (and what does it not detect?)»' />. Dos casos de esta semana:</p>

        <Comparador
            titulo="¿Dónde va la CHECK?"
            enunciado={<>La regla <code>monto_usd &gt; 0</code> se puede declarar en la columna o en la tabla. Las dos versiones crean la misma restricción con <code>create_all</code>.</>}
            lang="python"
            a={{ etiqueta: 'Versión A', codigo: CODIGO_CMP_A }}
            b={{ etiqueta: 'Versión B (trm-api)', codigo: CODIGO_CMP_B }}
            pregunta="¿En qué se diferencian cuando el esquema se crea con Alembic?"
            opciones={[
                { texto: 'En nada: create_all y Alembic leen la misma Base.metadata', correcta: false },
                { texto: 'Con A, la migración que escribe autogenerate no trae la CHECK', correcta: true, justificacion: 'Así lo muestra demo_check.py: con la CHECK dentro de mapped_column, create_all la escribe, pero la migración autogenerada sale sin ella. En __table_args__, autogenerate la escribe con su nombre. Y como compare_metadata no compara las CHECK, ninguna prueba de diferencias lo habría notado.' },
                { texto: 'Con B, la base hace cumplir la CHECK y con A solo la valida Pydantic', correcta: false },
                { texto: 'Con A, SQLite rechaza la tabla porque no admite CHECK en una columna', correcta: false },
            ]}
        />
        <Accordion items={[{ titulo: 'Comprobarlo: demo_check.py', contenido: (<><CodeBlock title="demo_check.py" lang="python" code={CODIGO_CHECK} /><CodeBlock lang="text" code={SALIDA_CHECK} /></>) }]} />
        <p>Y después de creada la tabla, cambiar una CHECK no aparece en ninguna migración autogenerada: desde Alembic 1.19.2, detectar CHECK viene apagado, y cuando se enciende compara por nombre <Cita k='alembic-doc-autogenerate' loc='«Detecting CHECK Constraints»' />. Por eso <code>trm-api</code> tiene una prueba que intenta guardar un monto negativo en la base migrada (al final de esta sección).</p>

        <h3>Renombrar no es borrar y crear</h3>
        <CodeBlock title="demo_renombrar.py" lang="python" code={CODIGO_RENOMBRAR} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_RENOMBRAR} />) }]} />
        <p>Autogenerate no ve un renombre: ve una columna nueva y otra que sobra, y propone agregar una y borrar la otra <Cita k='alembic-doc-autogenerate' loc='«What does Autogenerate Detect (and what does it not detect?)»' />. Aplicada así sobre <code>exposicion</code>, la migración ni siquiera corre: SQLite no agrega una columna <code>NOT NULL</code> sin valor por defecto, y con <code>batch_alter_table</code> la CHECK todavía nombra a <code>monto_usd</code>. Es la suerte de esta tabla: con una columna que admitiera nulos y sin CHECK, la migración correría y dejaría los montos en <code>NULL</code> (comprobado con Alembic 1.20.1 y SQLite 3.55.0). Editada a mano, con <code>op.alter_column(..., new_column_name=...)</code>, manda un <code>RENAME COLUMN</code>, y SQLite cambia el nombre en toda la definición de la tabla <Cita k='sqlite-doc-altertable' loc='«3. ALTER TABLE RENAME COLUMN»' />: en <code>demo_renombrar.py</code>, la CHECK cambió con la columna. Ese <code>op.alter_column</code> va fuera de un <code>batch_alter_table</code>: dentro del bloque, Alembic copiaría la tabla, y para renombrar una columna que aparece en una CHECK con nombre hay que quitar antes la CHECK <Cita k='alembic-doc-batch' loc='«Including CHECK constraints»' />.</p>

        <h3>SQLite casi no sabe <code>ALTER TABLE</code></h3>
        <p>De <code>ALTER TABLE</code>, SQLite admite un subconjunto limitado: renombrar la tabla o una columna, y agregar o quitar una columna <Cita k='sqlite-doc-altertable' loc='«1. Overview»' />. Desde la versión 3.53.0 también pone y quita <code>NOT NULL</code> <Cita k='sqlite-doc-altertable' loc='«6. ALTER TABLE ALTER COLUMN»' />. Para lo demás, como cambiar el tipo de una columna, hay que crear una tabla nueva, copiar las filas y cambiarle el nombre. Alembic lo hace con <code>batch_alter_table</code>, en lo que su documentación llama «mover y copiar» (<em>move and copy</em>) <Cita k='alembic-doc-batch' loc='«Running “Batch” Migrations for SQLite and Other Databases»' />.</p>
        <CodeBlock title="demo_batch.py" lang="python" code={CODIGO_BATCH} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_BATCH} />) }]} />
        <p>Sin batch, SQLite no entiende la sentencia. Con batch, la copia funciona, pero el <code>CREATE TABLE</code> de la copia sale sin <code>AUTOINCREMENT</code>, y la promesa del capítulo 6 se rompe en silencio: después de borrar la fila 2, el id 2 vuelve. <code>batch_alter_table</code> acepta <code>table_kwargs</code>, que pasa opciones a la tabla nueva, y con <code>{'{"sqlite_autoincrement": True}'}</code> el id ya no vuelve. Las CHECK con nombre sí pasan a la copia <Cita k='alembic-doc-batch' loc='«Including CHECK constraints»' />.</p>
        <p><code>env.py</code> de <code>trm-api</code> tiene <code>render_as_batch=True</code>: así, autogenerate escribe cada cambio de tabla dentro de un <code>batch_alter_table</code>. Alembic dice que es seguro en todos los casos: <code>batch_alter_table</code>, por defecto, solo actúa en SQLite, y con otras bases todo sigue como si no estuviera <Cita k='alembic-doc-batch' loc='«Batch mode with Autogenerate»' />. Lo que no pone es <code>table_kwargs</code>: esa línea, si la tabla usa <code>AUTOINCREMENT</code>, la agregas tú al revisar la migración.</p>

        <Box type="tip" label="El mismo id, a otro costo">
            <p className="mb-0">Si alguna vez quitas <code>AUTOINCREMENT</code> de <code>exposicion</code>, la promesa del capítulo 6 tendría que cumplirse de otra manera, por ejemplo con una tabla de ids usados o sin borrar filas (marcándolas como borradas). Es una decisión de diseño, no un detalle de SQLite: por eso la prueba del capítulo 6 sigue ahí.</p>
        </Box>

        <h3>Subir, mirar y bajar</h3>
        <p>La segunda parte de la salida de <code>demo_alembic.py</code> corre los comandos sobre una copia de <code>trm-api</code>. <code>alembic upgrade head</code> aplica las dos revisiones en orden <Cita k='alembic-doc-tutorial' loc='«Running our First Migration»' />; <code>current</code> dice en qué revisión está la base, e <code>history</code>, la cadena completa <Cita k='alembic-doc-tutorial' loc='«Getting Information»' />; <code>downgrade base</code> deshace todas <Cita k='alembic-doc-tutorial' loc='«Downgrading»' />, y después <code>current</code> no muestra ninguna. La revisión vive en la propia base, en una tabla <code>alembic_version</code> que Alembic crea.</p>

        <OrdenaPasos
            titulo="Cambiar el esquema, de principio a fin"
            enunciado={<>Agregaste <code>moneda: Mapped[str]</code> a <code>ExposicionFila</code>. Ordena lo que haces hasta que el cambio queda en el repositorio.</>}
            lang="text"
            pasos={[
                'Cambiar el modelo en src/db/tablas.py',
                'alembic revision --autogenerate -m "moneda de la exposición"',
                'Leer la migración y corregir lo que autogenerate no vio',
                'alembic upgrade head sobre tu base local',
                'python -m pytest, con test_migraciones.py incluido',
                'Commit del modelo y de la migración, juntos',
            ]}
            pista="Autogenerate compara los modelos con la base, así que el modelo cambia primero. Y la migración se lee antes de aplicarla."
        />

        <h3>No arrancar con la base atrasada</h3>
        <p>El servicio y la base pueden quedar desfasados: un <code>git pull</code> trae una migración y nadie corre <code>upgrade</code>. <code>trm-api</code> lo comprueba antes de atender:</p>
        <CodeBlock title="src/db/migraciones.py" lang="python" code={CODIGO_FALTA_MIGRAR} />
        <CodeBlock title="src/app.py (el ciclo de vida)" lang="python" code={CODIGO_APP_CICLO} />
        <CodeBlock title="demo_arranque.py" lang="python" code={CODIGO_ARRANQUE} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_ARRANQUE} />) }]} />
        <Fuente propia>ejecución del docente el 2026-12-13, con uvicorn 0.56.0</Fuente>
        <p>Es la misma idea del capítulo 8 con la configuración: si algo está mal, mejor que el servicio no arranque a que el primer cliente reciba un 500. El servicio no migra solo: la guía de FastAPI crea las tablas al arrancar en su ejemplo, y aclara que en producción probablemente se usaría un guion de migraciones que corre antes de lanzar la aplicación <Cita k='fastapi-doc-sql' loc='«Create Database Tables on Startup»' />. En Render (capítulo 12), ese guion es <code>alembic upgrade head</code> antes de <code>uvicorn</code>.</p>

        <DosEsquemas />

        <h3>Probar las migraciones</h3>
        <CodeBlock title="tests/test_migraciones.py" lang="python" code={CODIGO_PRUEBAS_MIG} />
        <p>La fixture <code>base_migrada</code> (en el <code>conftest.py</code> de la sección 4) lleva una base vacía a la última revisión con <code>DATABASE_URL</code>, como lo hará Render. La primera prueba compara esa base con los modelos usando <code>compare_metadata</code>, la misma comparación que hace autogenerate <Cita k='alembic-doc-api-autogenerate' loc='«Getting Diffs»' />: si alguien cambia un modelo y olvida la migración, falla. La segunda cubre lo que <code>compare_metadata</code> no ve, la CHECK. Otra prueba del mismo archivo baja todo con <code>downgrade base</code> y comprueba que no queden tablas.</p>

        <Ejercicio tipo="E7"><MCQ
            pregunta={<>Despliegas una versión de tu proyecto que trae una migración nueva. El registro de la plataforma termina con «RuntimeError: la base está en la revisión 7dfe91e534bd, no en 3674525e25b4: corre alembic upgrade head» y «Application startup failed». ¿Qué es lo más probable?</>}
            opciones={[
                { texto: 'Que la migración nueva tiene un error y Alembic la rechazó', correcta: false },
                { texto: 'Que el comando de arranque lanza uvicorn sin correr las migraciones', correcta: true, justificacion: 'La base sí está migrada, pero hasta la revisión anterior: nadie corrió la nueva. El lifespan hizo su trabajo, que es no atender con la base atrasada. Hay que poner alembic upgrade head antes de uvicorn en el arranque.' },
                { texto: 'Que DATABASE_URL apunta a una base vacía que nunca se migró', correcta: false },
                { texto: 'Que hay dos cabezas en la historia de migraciones y no se sabe cuál usar', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 6. Lo que el servicio recuerda */

const RecuerdaSection = () => (
    <div className="prose-lp">
        <h3>Una fuente que recuerda</h3>
        <p>Cada cálculo del VaR le pide la TRM a datos.gov.co. Pero la TRM de un día que ya pasó no cambia: si el rango ya se pidió y terminó antes de hoy, la respuesta puede salir de la base. <code>FuenteConCache</code> hace eso sin que nadie más se entere:</p>
        <CodeBlock title="src/db/cache.py" lang="python" code={CODIGO_CACHE} />
        <Accordion items={[{ titulo: 'Las dos tablas de la caché (src/db/tablas.py)', contenido: (<CodeBlock title="src/db/tablas.py (la caché)" lang="python" code={CODIGO_TABLAS_CACHE} />) }]} />
        <p><code>FuenteConCache</code> es una <code>FuenteTRM</code> como las del capítulo 7: tiene <code>pedir</code> y devuelve las filas con el formato de datos.gov.co. Envuelve a otra fuente y recibe la sesión de la petición. Una dependencia la arma con las dos, y el alias <code>Fuente</code> que usan las rutas ahora la entrega a ella:</p>
        <CodeBlock title="src/dependencias.py (la fuente que recuerda)" lang="python" code={CODIGO_DEP_RECORDADA} />
        <p>Ninguna ruta cambió. <code>serie_del_rango</code> y <code>construir_serie</code> piden filas y reciben filas; que vengan de la red o de la base es asunto de <code>FuenteConCache</code>.</p>

        <h3>Validar antes de guardar</h3>
        <CodeBlock title="demo_cache.py" lang="python" code={CODIGO_DEMO_CACHE} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_DEMO_CACHE} />) }]} />
        <p>Tres casos. Un rango que ya terminó se pide una vez, y la segunda petición sale de la base. Un rango que llega a hoy se pide siempre, porque la TRM de hoy todavía puede cambiar. Y si la fuente manda <code>«tres mil»</code>, no se guarda nada: las dos peticiones responden 502, como en el capítulo 7, y la segunda vuelve a pedirle a la fuente. En la sección 3 viste que la base habría guardado ese texto sin protestar, en una columna <code>FLOAT</code> y pasando la CHECK. Lo que entra a la caché tiene que haber pasado antes por <code>ObservacionTRM</code>: un dato malo guardado se seguiría sirviendo, desde la base, mucho después de que la fuente lo corrija.</p>

        <OrdenaPasos
            titulo="Lo que pasa con la base en GET /exposiciones/1/var"
            enunciado={<>Es la primera vez que se pide el rango del 1 al 20 de noviembre, y hoy es 30 de noviembre. Ordena lo que corre, desde que llega la petición hasta que todo se cierra.</>}
            lang="text"
            pasos={[
                'get_fuente abre la sesión HTTP',
                'get_db abre la Session de la petición',
                'FuenteConCache busca el rango en consulta_fuente y no lo encuentra',
                'FuenteConCache le pide el rango a la fuente, valida y guarda las 12 observaciones',
                'var_historico calcula el VaR y agrega su fila a calculo_var',
                'Sale la respuesta 200 hacia el cliente',
                'get_db cierra la Session',
                'get_fuente cierra la sesión HTTP',
            ]}
            pista="get_fuente_recordada necesita la fuente y la sesión, así que las dos se abren antes. Lo que se abre antes de la ruta se cierra después de la respuesta, en orden inverso."
        />
        <CaminoPeticion />
        <Accordion items={[{ titulo: 'Comprobarlo: demo_camino.py', contenido: (<><CodeBlock title="demo_camino.py" lang="python" code={CODIGO_CAMINO} /><CodeBlock lang="text" code={SALIDA_CAMINO} /></>) }]} />
        <p>Las 12 observaciones se guardan con <code>merge</code>, que primero busca cada una por su clave: de ahí los 12 SELECT. Si otro rango ya había traído una observación, <code>merge</code> la actualiza en vez de chocar con la clave primaria. Las pruebas de la caché cuentan los pedidos a la fuente:</p>
        <CodeBlock title="tests/test_persistencia.py (la caché)" lang="python" code={CODIGO_PRUEBAS_CACHE} />

        <h3>El historial del VaR</h3>
        <p>La práctica de esta semana pide registrar el histórico de los resultados que entrega el servicio. En <code>trm-api</code> son los VaR: al final de <code>var_historico</code>, cada cálculo queda en <code>calculo_var</code>, con la consulta (el rango y el nivel) y el resultado. No guarda el monto de la exposición ni la TRM de cierre: si después un <code>PUT</code> cambia el monto, el historial ya no basta para repetir el cálculo.</p>
        <CodeBlock title="src/routers/exposiciones.py (el final de var_historico)" lang="python" code={CODIGO_VAR_COLA} />
        <CodeBlock title="src/routers/exposiciones.py (el historial)" lang="python" code={CODIGO_HISTORIAL_RUTA} />
        <CodeBlock title="demo_historial.py" lang="python" code={CODIGO_HISTORIAL} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_HISTORIAL} />) }]} />
        <p>Tres cálculos, tres filas, en el orden en que se hicieron. El rango guardado empieza el 31 de octubre, no el 1 de noviembre: es el de la muestra que usó el cálculo, y la TRM vigente el 1 de noviembre rige del 31 de octubre al 3 de noviembre (capítulo 7). Con <code>desde</code>, <code>hasta</code>, <code>nivel</code> y <code>n_rendimientos</code>, cualquiera puede repetir el cálculo y comprobar la cifra. <code>creado_en</code> lo pone la base, y en el JSON sale como texto con fecha y hora.</p>

        <Ejercicio tipo="E8"><MCQ
            pregunta={<><code>GET /exposiciones/1/var</code> ahora escribe una fila en <code>calculo_var</code>. Un compañero dice que eso viola HTTP, porque un GET no debe cambiar nada. ¿Qué le respondes?</>}
            opciones={[
                { texto: 'Tiene razón: el cálculo debe pasar a POST, para que ningún GET escriba en la base', correcta: false },
                { texto: 'Tiene razón en principio, pero se acepta porque el VaR tarda en calcularse', correcta: false },
                { texto: 'GET sigue siendo seguro: el cliente no pide ningún cambio; el registro lo decide el servidor', correcta: true, justificacion: 'Un método seguro es aquel con el que el cliente no pide ni espera un cambio de estado; los efectos que el servidor decida tener, como escribir un registro, no lo vuelven inseguro. Repetir la petición da la misma respuesta y agrega otra fila al historial, que es lo que se quiere guardar.' },
                { texto: 'No escribe nada en realidad, porque el commit ocurre después de que sale la respuesta al cliente', correcta: false },
            ]}
        /></Ejercicio>
        <p>La regla está en el RFC 9110: un método es seguro si el cliente no pide ni espera un cambio de estado en el servidor, y escribir en un archivo de registro, por ejemplo, no lo vuelve inseguro <Cita k='fielding2022semantics' loc='«9.2.1. Safe Methods»' />. El historial es eso: un registro.</p>

        <Box type="info" label="Para consultar: el problema N + 1">
            <p>Un endpoint que liste las exposiciones con su historial tendría que leer <code>fila.calculos</code> de cada una. Por defecto, una relación se carga perezosamente: con el primer acceso <Cita k='sqlalchemy-doc-loading' loc='«Lazy Loading»' />. Este guion cuenta las consultas:</p>
            <CodeBlock title="demo_n_mas_1.py" lang="python" code={CODIGO_N_MAS_1} />
            <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_N_MAS_1} />) }]} />
            <p className="mb-0">Una consulta para las 50 exposiciones y una más por cada una: 51. Es el problema que SQLAlchemy llama N más uno <Cita k='sqlalchemy-doc-loading' loc='«Preventing unwanted lazy loads using raiseload»' />. Con <code>selectinload</code>, los cálculos de todas llegan en una segunda consulta con <code>IN</code>, que agrupa hasta 500 claves a la vez <Cita k='sqlalchemy-doc-loading' loc='«Select IN loading»' />: con 501 exposiciones son 3 consultas. Para colecciones, SQLAlchemy dice que <code>selectinload</code> suele ser la mejor opción <Cita k='sqlalchemy-doc-loading' loc='«What Kind of Loading to Use ?»' />. <code>historial_var</code> lee una sola exposición, así que la carga perezosa le basta.</p>
        </Box>

        <h3>El reto</h3>
        <Ejercicio tipo="E8"><Reto
            titulo="La persistencia en trm-api"
            solucion={<Box type="tip" label="Cómo saber que está bien">
                <ol className="list-decimal ml-5 space-y-1 mb-0">
                    <li>Con el Wi-Fi apagado, <code>python -m pytest</code> pasa entero, incluido <code>test_migraciones.py</code>.</li>
                    <li>Creas una exposición, detienes el servicio, lo vuelves a lanzar y la exposición sigue ahí. Con dos nombres iguales, el segundo POST responde 409.</li>
                    <li>Borras <code>trm.db</code>, lanzas uvicorn sin migrar y el servicio no arranca; corres <code>alembic upgrade head</code> y arranca.</li>
                    <li>Calculas el VaR dos veces y <code>GET /exposiciones/1/var/historial</code> devuelve dos filas; la segunda vez, la fuente no recibió ningún pedido.</li>
                    <li>Ningún archivo <code>.db</code> aparece en <code>git status</code>.</li>
                    <li>Cuando termines, compara con <code>src/db/</code>, <code>migraciones/</code>, <code>src/dependencias.py</code>, <code>src/routers/exposiciones.py</code> y <code>tests/</code> de la etiqueta <code>cap-09</code>.</li>
                </ol>
            </Box>}>
            <ol className="list-decimal ml-5 space-y-2">
                <li>Parte de <code>trm-api</code> en <code>cap-08</code>. Agrega <code>sqlalchemy==2.1.10</code> y <code>alembic==1.20.1</code> a <code>requirements.txt</code>, <code>database_url</code> a <code>Settings</code> y <code>*.db</code> a <code>.gitignore</code>.</li>
                <li>Escribe <code>src/db/tablas.py</code> con <code>exposicion</code> y <code>calculo_var</code>, y <code>src/db/sesion.py</code> con <code>crear_motor</code> y el <code>PRAGMA foreign_keys</code>.</li>
                <li>Inicia Alembic, haz que <code>env.py</code> lea <code>Settings</code> con <code>render_as_batch=True</code>, genera la primera migración y revísala: la CHECK y <code>sqlite_autoincrement</code> tienen que estar.</li>
                <li>Escribe <code>get_db</code> y pasa el CRUD de exposiciones a la base, con el 409 para el nombre repetido. La prueba del capítulo 6 sobre los ids tiene que seguir pasando.</li>
                <li>Guarda cada VaR en <code>calculo_var</code> y agrega <code>GET /exposiciones/{'{'}exposicion_id{'}'}/var/historial</code>.</li>
                <li>Agrega la caché: <code>observacion_trm</code>, <code>consulta_fuente</code>, <code>FuenteConCache</code> y <code>get_fuente_recordada</code>, con una segunda migración.</li>
                <li>Agrega la comprobación del <code>lifespan</code> y las pruebas: la base en memoria en <code>conftest.py</code>, <code>test_migraciones.py</code> y las de la caché.</li>
            </ol>
            <p className="mb-0"><strong>Entregas:</strong> el enlace a tu copia de <code>trm-api</code>, con un commit por paso.</p>
        </Reto></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 7. El trabajo autónomo */

const AutonomoSection = () => (
    <div className="prose-lp">
        <p>El syllabus pide para esta semana crear la tabla de registro de predicciones de tu proyecto y guardar en ella cada entrada y cada salida. Es lo que <code>trm-api</code> hizo con <code>calculo_var</code>, ahora con tu dominio. Si tu proyecto todavía no tiene modelo, guarda lo que hoy calcula o devuelve; en el capítulo 13 cambiarás qué se guarda, no cómo.</p>
        <h3>Qué haces</h3>
        <ol className="list-decimal ml-5 space-y-2">
            <li>Los modelos de tu proyecto con <code>DeclarativeBase</code>, <code>Mapped</code> y <code>mapped_column</code>, una sola <code>Base</code>, y al menos una relación uno a muchos con su clave foránea.</li>
            <li>Una tabla de registro con lo necesario para repetir cada resultado: la entrada, la salida, la versión de lo que lo produjo y cuándo se produjo. Se llena en la ruta que entrega el resultado, y otra ruta la consulta.</li>
            <li><code>PRAGMA foreign_keys</code> activo en todas las conexiones, y las reglas del dominio que lo permitan como restricciones en la base, con nombre y en <code>__table_args__</code>.</li>
            <li>Una sesión por petición, con <code>get_db</code> y <code>yield</code>; ninguna sesión a nivel de módulo. Los modelos de respuesta leen las filas con <code>from_attributes</code>.</li>
            <li>Alembic con <code>env.py</code> leyendo la URL de tu <code>Settings</code> (y de <code>DATABASE_URL</code>), sin <code>create_all</code> al arrancar, y las migraciones revisadas a mano.</li>
            <li>Pruebas con una base en memoria y una prueba de <code>upgrade head</code> sobre una base vacía.</li>
        </ol>
        <p>Este trabajo es insumo de los criterios B3, B4, B5 y C5 del Taller del Corte II, que son los que lo califican: sesión por petición, modelos con SQLAlchemy 2.0, claves foráneas activas, <code>from_attributes</code> y Alembic sobre una base vacía. Aquí no tiene puntaje propio.</p>
        <Box type="warn" label="Condición de entrada: trabajo propio">
            <p className="mb-0">Un trabajo cuyo dominio o cuyo código coincida con <code>trm-api</code> o con el de otro estudiante no se califica y se remite al procedimiento de integridad académica. No es un criterio con puntaje: es el umbral para que el trabajo entre a calificación. Lo mismo vale para el código generado con IA sin declarar, según la política de uso del curso.</p>
        </Box>
        <p><strong>Entregas:</strong> el enlace al repositorio de tu proyecto. La fecha de la entrega la fija el docente en la plataforma del curso.</p>
        <p>En la sustentación, el docente puede pedirte que expliques cualquiera de tus decisiones: qué guarda tu registro y por qué, qué regla vive en la base y cuál en Pydantic, y qué hace tu migración.</p>
    </div>
);

/* ------------------------------------------------------------ 8. Síntesis */

const SintesisSection = () => (
    <div className="prose-lp">
        <h3>Lo que aprendió a hacer tu proyecto</h3>
        <Pipeline steps={[
            { num: 1, title: 'Modelar', desc: 'Tablas con Mapped, una relación uno a muchos y las reglas en la base' },
            { num: 2, title: 'Conectar', desc: 'Un motor por proceso y una sesión por petición, con get_db y yield' },
            { num: 3, title: 'Ligar', desc: 'Los valores viajan como parámetros, nunca pegados al SQL' },
            { num: 4, title: 'Migrar', desc: 'El esquema cambia con migraciones revisadas, y el servicio no arranca sin ellas' },
            { num: 5, title: 'Recordar', desc: 'La TRM que ya pasó sale de la base, y solo entra lo que se validó' },
            { num: 6, title: 'Registrar', desc: 'Cada VaR queda guardado con su consulta y su resultado' },
        ]} />

        <h3>Puente al capítulo 10</h3>
        <p><code>trm-api</code> ya tiene 108 pruebas, y en este capítulo aparecieron tres maneras de preparar una base para ellas: en memoria con <code>create_all</code>, migrada en un archivo temporal, o ninguna, sustituyendo la fuente. En el capítulo 10 las pruebas se ordenan a fondo: fixtures que se comparten, una fuente falsa que cuenta sus pedidos, la cobertura y las pruebas que no deben tocar la red.</p>

        <Quiz titulo="Comprueba lo que entendiste" preguntas={[
            {
                pregunta: 'Una ruta busca exposiciones con un f-string: f"SELECT * FROM exposicion WHERE nombre = \'{nombre}\'". ¿Qué la arregla?',
                opciones: [
                    { texto: 'Quitar las comillas del nombre antes de armar la consulta', correcta: false },
                    { texto: 'Mandar el nombre como parámetro ligado, con text() y :nombre', correcta: true },
                    { texto: 'Validar el nombre con Pydantic, con max_length=80', correcta: false },
                    { texto: 'Pasar la base a PostgreSQL, que no admite dos sentencias juntas', correcta: false },
                ],
                justificacion: 'Con un parámetro ligado, el valor viaja aparte del texto de la sentencia y la base nunca lo lee como SQL. Quitar comillas o limitar el largo no cubre todos los casos, y PostgreSQL sí corrió el DROP TABLE inyectado.',
            },
            {
                pregunta: 'En SQLite, con el motor de create_engine a secas, guardas un cálculo de la exposición 99, que no existe. ¿Qué pasa?',
                opciones: [
                    { texto: 'IntegrityError, porque la clave foránea no se cumple', correcta: false },
                    { texto: 'SQLAlchemy lo rechaza antes de mandarlo a la base', correcta: false },
                    { texto: 'Se guarda: SQLite trae las claves foráneas apagadas', correcta: true },
                    { texto: 'Se guarda y se crea una exposición 99 vacía', correcta: false },
                ],
                justificacion: 'SQLite acepta la clave foránea en el CREATE TABLE, pero la hace cumplir solo si cada conexión corre PRAGMA foreign_keys = ON. Eso hace el listener de crear_motor.',
            },
            {
                pregunta: '¿Por qué la CHECK de exposicion está en __table_args__ y no dentro de mapped_column?',
                opciones: [
                    { texto: 'Porque dentro de mapped_column, create_all no la escribe en la base', correcta: false },
                    { texto: 'Porque SQLite no admite una CHECK al lado de la columna', correcta: false },
                    { texto: 'Porque dentro de mapped_column, autogenerate no la escribe', correcta: true },
                    { texto: 'Porque así compare_metadata la compara en las pruebas', correcta: false },
                ],
                justificacion: 'create_all la escribe en los dos casos; la migración autogenerada, solo en el segundo. Y compare_metadata no compara CHECK en ninguno: por eso hay una prueba que intenta guardar un monto negativo en la base migrada.',
            },
            {
                pregunta: 'Una migración de batch copia la tabla exposicion para cambiar el largo de nombre. ¿Qué hay que revisar?',
                opciones: [
                    { texto: 'Que la copia conserve AUTOINCREMENT, con table_kwargs', correcta: true },
                    { texto: 'Que la copia conserve la CHECK, que batch no copia', correcta: false },
                    { texto: 'Nada: render_as_batch=True copia la tabla tal cual', correcta: false },
                    { texto: 'Que nombre quede VARCHAR(120), que SQLite hará cumplir', correcta: false },
                ],
                justificacion: 'Sin table_kwargs={"sqlite_autoincrement": True}, la tabla nueva sale sin AUTOINCREMENT y los ids borrados vuelven a usarse. Las CHECK con nombre sí pasan, y SQLite no hace cumplir el largo de VARCHAR.',
            },
            {
                pregunta: 'La fuente responde bien el rango del 1 al 20 de noviembre, y hoy es 20 de noviembre. ¿Qué guarda FuenteConCache?',
                opciones: [
                    { texto: 'Las observaciones y el rango, porque ya pasaron la validación', correcta: false },
                    { texto: 'Solo las observaciones, sin anotar el rango', correcta: false },
                    { texto: 'Nada: un rango que llega a hoy todavía puede cambiar', correcta: true },
                    { texto: 'Todo, salvo la observación de hoy, que se descarta', correcta: false },
                ],
                justificacion: 'Solo se guarda un rango que terminó antes de hoy (hasta < hoy). La TRM vigente todavía puede corregirse, así que ese rango se le vuelve a pedir a la fuente cada vez.',
            },
        ]} />

        <h3>Para practicar</h3>
        <p>Lugares para practicar; las fuentes del capítulo están en la lista de referencias:</p>
        <ul>
            <li><a href="https://docs.sqlalchemy.org/en/21/tutorial/index.html" target="_blank" rel="noopener">«SQLAlchemy Unified Tutorial»</a>, de la documentación de SQLAlchemy 2.1: Core y ORM desde el principio, con el mismo estilo de este capítulo.</li>
            <li><a href="https://alembic.sqlalchemy.org/en/latest/cookbook.html" target="_blank" rel="noopener">«Cookbook»</a>, de la documentación de Alembic: recetas para casos que autogenerate no resuelve solo.</li>
        </ul>

        <Referencias />
    </div>
);
