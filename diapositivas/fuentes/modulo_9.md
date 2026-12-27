---
modulo: ../../9_Python_para_APIS_IA_SQLAlchemy_BD.html
agenda: si
duracion: 90
---

<!--
  Semana 9 · SQLAlchemy y persistencia. Hecha el 2026-12-21 sobre el capítulo reescrito
  (trm-api en la etiqueta cap-09). 90 minutos de exposición; la práctica (secciones 4 y 6) va
  con el tiempo restante de la sesión.

  El arco:
  · La pregunta: registró una exposición, calculó su VaR y reinició el servicio. ¿Dónde quedó,
    y quién puede decir qué cifra entregó el servicio el martes?
  · Lo que hace falta: hablarle a una base sin pegar texto al SQL (2), tablas con sus reglas (3),
    una sesión por petición (4), un esquema que cambia con migraciones (5) y decidir qué
    recuerda el servicio: la TRM que ya pasó y cada VaR (6).
  · La respuesta, en el cierre: en una base, con las reglas puestas, el esquema versionado y
    cada resultado con lo necesario para repetirlo.

  Quedan en el material: los guiones completos de cada demo, el resumen mensual con text() (§2),
  from_attributes en Pydantic 1 y las fixtures de conftest.py (§4), los comandos de Alembic en
  la terminal (§5), las tablas de la caché, el problema N + 1 (§6), la figura del camino de una
  petición y «Comprueba lo que entendiste» (§8), salvo lo que se usa aquí como pregunta.
-->

## Reinició el servicio después de calcular el VaR. ¿Dónde quedó la exportación de café? {.gancho etiqueta="La pregunta de hoy" fuente="Capítulo 9, §1"}

Registró una exposición de 120 000 dólares. Mañana el comité pregunta qué cifra entregó el servicio el martes.

???
Es la historia de la apertura del capítulo, con trm-api en cap-08. Pedir respuestas rápidas y anotarlas en el tablero: «en el registro», «en el diccionario», «en ningún lado». No resolverla todavía: el cierre vuelve a ella.

Transición: empezar por lo que se pierde, ejecutado.

# Por qué una base {seccion=sql-orm}

> Si la base entiende SQL, ¿por qué no armar la consulta pegando texto?

???
Unos 17 minutos. Lo primero es ver qué se pierde al reiniciar.

## Con `cap-09`, el segundo proceso todavía encuentra la exposición {columnas=3:2 fuente="Capítulo 9, §2: demo_reinicio.py, ejecutado con cap-08 y cap-09"}

```text demo_reinicio.py {resaltar=3,6}
cap-08, las exposiciones en un diccionario:
  proceso 1: POST /exposiciones -> 201
  proceso 2: GET /exposiciones -> []
cap-09, las exposiciones en la tabla exposicion:
  proceso 1: POST /exposiciones -> 201
  proceso 2: GET /exposiciones -> ['exportación de café']
```

|||

- El guion lanza **dos procesos seguidos**: uno crea y el otro lista
- Con el diccionario, el segundo arranca vacío
- Con la base, la exposición está en un archivo
- Antes corre `alembic upgrade head`; sin eso, `cap-09` no arranca

???
El diccionario vivía en la memoria del proceso, como lo advirtió el capítulo 6. La migración se explica en la sección de Alembic.

Transición: ¿qué base es ese archivo?

## SQLite es un archivo, y admite un solo escritor en cada momento {fuente="SQLite (s. f.-b), introducción, «Websites» y «High Concurrency»"}

- No es un servidor aparte: es almacenamiento local para una aplicación
- Python la abre con `sqlite3`, de su biblioteca estándar
- Según sqlite.org, funciona muy bien para la mayoría de los sitios web de tráfico bajo y medio
- Muchos lectores a la vez, pero **un solo escritor** en cada momento

> `trm-api` escribe poco y corre en un solo servidor: para desarrollar, le alcanza.

???
Si un sitio escribe mucho o necesita varios servidores, la misma página sugiere considerar una base cliente/servidor. En el capítulo 12, Render le da PostgreSQL, y el código de este capítulo cambia poco: sobre todo, la URL.

Transición: con la base elegida, hay que hablarle.

## SQLAlchemy permite pedir lo mismo de tres maneras {fuente="Capítulo 9, §2: demo_tres_formas.py, ejecutado sobre trm-api"}

| Manera | Lo que usted escribe | Lo que recibe | En `trm-api` |
|---|---|---|---|
| SQL en texto | `text("SELECT …")` | Filas | Un resumen mensual |
| Core | `select(EXPOSICION.c.nombre)` | Filas | Cargar miles de filas |
| ORM | `select(ExposicionFila)` | Objetos que la sesión sigue | CRUD e historial |

> Las tres mandan casi la misma sentencia, con un `?` donde iba el valor.

???
Core es el piso de abajo: tablas, sentencias y conexiones. El ORM pone clases de Python sobre esas tablas. trm-api usa las tres, cada una donde mejor se lee. El guion completo está en la sección 2.

Transición: ¿y si el valor lo escribe el cliente?

## Con el nombre `x' OR '1'='1`, ¿qué devuelve `con_fstring`? {.pregunta tipo=E2}

```python demo_inyeccion.py
def con_fstring(nombre):
    return con.execute(
        f"SELECT id, nombre FROM exposicion WHERE nombre = '{nombre}'"
    ).fetchall()
```

- Una lista vacía, porque ninguna exposición se llama así
- Las dos exposiciones de la tabla
- Un error de sintaxis de SQL por las comillas
- Solo la primera exposición, la del id 1

::: respuesta
**Las dos exposiciones de la tabla.** La comilla del nombre cierra la del f-string, y `'1'='1'` siempre es verdadero: pasan todas las filas.
:::

???
La tabla tiene dos: exportación de café e importación de maquinaria. Pedir que voten antes de revelar. El return se partió en varias líneas para que quepa.

Transición: ¿qué cambia cuando el valor va como parámetro?

## Con un parámetro ligado, el valor viaja aparte y no se lee como SQL {fuente="SQLAlchemy (s. f.-j), «Sending Parameters»; capítulo 9, §2: demo_ligar.py"}

```text demo_ligar.py, con text() y :nombre {resaltar=2-4}
text() con :nombre
   a la base: 'SELECT id, nombre FROM exposicion WHERE nombre = ?'
   parámetros: ("x' OR '1'='1",)
   filas: []
```

> El riesgo del SQL en crudo no es el SQL: es armarlo pegando texto.

???
La línea de salida se partió en dos para que quepa. Ligar no es escapar: SQLAlchemy no le quita comillas ni le agrega barras al nombre. Con select() de Core sale igual, sin pedirlo. El ataque con el f-string también lo muestra la documentación de sqlite3.

Transición: queda un segundo ataque, el que borra la tabla.

## Que `sqlite3` frene el `DROP TABLE` no protege el f-string {fuente="Capítulo 9, §2: PostgreSQL 16.2 con psycopg y psycopg2, ejecución del docente; Python Software Foundation (s. f.), «Cursor objects»"}

| Con un f-string | Qué pasó |
|---|---|
| `sqlite3`, nombre `x'; DROP TABLE exposicion; --` | `ProgrammingError`: una sola sentencia por `execute()` |
| PostgreSQL 16.2, el mismo ataque sobre `usuarios` | Corrió sin error y **la tabla desapareció** |

> Esa red es de `sqlite3`; otro *driver* puede no tenerla.

???
En PostgreSQL se probó sobre una tabla de prueba llamada usuarios, con los dos drivers. Es la base que Render le dará en el capítulo 12: un f-string que «aguanta» en la máquina del estudiante puede borrar datos al desplegar.

Transición: el otro extremo es insertar muchas filas.

## Para miles de filas, un solo `insert()` con la lista evita crear los objetos {fuente="Capítulo 9, §2: medido una vez por el docente el 2026-12-13, Apple Silicon; SQLAlchemy (s. f.-d), «ORM Bulk INSERT Statements»"}

Las 8401 observaciones de la historia de la TRM, mediana de 5 corridas:

| Cómo se cargan | Tiempo | Llamadas a la base |
|---|---|---|
| ORM con objetos (`add_all`) | 116 ms | 9 |
| `insert()` del ORM con diccionarios | 24 ms | 1 |
| `insert()` de Core | 17 ms | 1 |

> En el CRUD, donde entra una fila por petición, la diferencia no se nota.

???
Con objetos, el ORM no manda una sentencia por fila: junta hasta 1000 por sentencia, de ahí las 9 llamadas. Lo que cuesta es crear 8401 objetos y que la sesión los siga. En otro computador cambian las cifras, no el orden. Las filas se validan con ObservacionTRM antes de insertarse.

Transición: falta decir qué tablas son esas.

# Modelar las tablas {seccion=modelar}

> ¿Qué reglas hace cumplir la base, y cuáles solo parece que hace cumplir?

???
Unos 14 minutos.

## El tipo dentro de `Mapped` decide el tipo de SQL y si la columna admite NULL {columnas=3:2 fuente="SQLAlchemy (s. f.-h), «mapped_column() derives the datatype and nullability from the Mapped annotation»"}

```python src/db/tablas.py {resaltar=8-10}
class Base(DeclarativeBase):
    pass

class ExposicionFila(Base):
    __tablename__ = "exposicion"
    __table_args__ = (…)

    id: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str] = mapped_column(String(80), unique=True)
    monto_usd: Mapped[float] = mapped_column(Float)
```

|||

- Si la columna no dice `nullable` ni es clave primaria, sin `Optional` no admite NULL
- Nadie escribió `nullable=False`: todas salen `NOT NULL`
- **Una sola `Base`**: `Base.metadata` reúne todas las tablas

???
Recortado: se quitaron los comentarios y el contenido de __table_args__, que trae la CHECK y la opción de AUTOINCREMENT; se ven más adelante. Con dos Base, create_all o Alembic pueden mirar la que no tiene las tablas.

Transición: así quedan las cinco tablas.

## Solo `calculo_var` tiene clave foránea: una exposición, muchos cálculos {.plena fuente="A partir de src/db/tablas.py (trm-api, cap-09) y del DDL de demo_ddl.py"}

![El esquema de trm-api en cap-09](recursos/m9/tablas-1.svg){alto=510}

???
Figura 1, sin la frase del pie (que todas las columnas son NOT NULL, ya dicho). Con relationship() y cascade="all, delete-orphan", borrar una exposición borra sus cálculos. La caché no depende de ninguna exposición, y registro_prediccion espera al modelo del capítulo 13.

Transición: ¿la base hace cumplir esa flecha?

## Guarda un cálculo de la exposición 99, que no existe. ¿Qué pasa? {.pregunta etiqueta="Pregunta para la clase" fuente="Capítulo 9, §3: demo_claves_foraneas.py"}

Base SQLite, con el motor de `create_engine` a secas.

- IntegrityError, porque la clave foránea no se cumple
- SQLAlchemy lo rechaza antes de mandarlo a la base
- Se guarda: SQLite trae las claves foráneas apagadas
- Se guarda y se crea una exposición 99 vacía

::: respuesta
**Se guarda: SQLite trae las claves foráneas apagadas.** Acepta la clave en el `CREATE TABLE`, pero solo la hace cumplir si la conexión corre `PRAGMA foreign_keys = ON`.
:::

???
Es la segunda pregunta de «Comprueba lo que entendiste», con SQLite. La respuesta sorprende a quien viene de PostgreSQL.

Transición: ¿dónde se enciende?

## `crear_motor` enciende las claves foráneas en cada conexión nueva {fuente="SQLite (s. f.-e), «2. Enabling Foreign Key Support»; SQLAlchemy (s. f.-g), «Foreign Key Support»"}

```python src/db/sesion.py {resaltar=4-6}
def crear_motor(url: str, **opciones) -> Engine:
    motor = create_engine(url, **opciones)
    if motor.dialect.name == "sqlite":
        @event.listens_for(motor, "connect")
        def _claves_foraneas(conexion_dbapi, _registro):
            conexion_dbapi.execute("PRAGMA foreign_keys = ON")
    return motor
```

Con este motor, el cálculo huérfano da `IntegrityError: FOREIGN KEY constraint failed`.

???
Se quitó la docstring. El listener se registra solo si el dialecto es sqlite, así que el mismo crear_motor sirve con PostgreSQL.

Transición: hay otras reglas que SQLite ni siquiera revisa.

## SQLite guardó un nombre de 1000 caracteres en una columna `VARCHAR(80)` {.dato cifra="1000" fuente="SQLite (s. f.-c), «3.1.1. Affinity Name Examples» y «4.1. Sort Order»; capítulo 9, §3: demo_tipos.py"}

Y `'tres mil'` entró como texto en `monto_usd`, con la CHECK `monto_usd > 0`: en SQLite, un texto es mayor que cualquier número.

???
La base no es la que valida en trm-api: es Pydantic, en la puerta. ExposicionNueva exige max_length=80 y gt=0, y a la caché solo entra lo que pasó por ObservacionTRM. PostgreSQL sí hace cumplir el largo del VARCHAR. SQLite ofrece tablas STRICT desde la 3.37.0; trm-api no las usa.

Transición: queda una promesa del capítulo 6 sobre los ids.

## Se borra la fila 3 y entra «flores»: ¿qué id recibe sin y con `AUTOINCREMENT`? {.pregunta tipo=E1 fuente="SQLite (s. f.-d), «1. Summary»"}

```python demo_autoincrement.py
c.execute(insert(tabla),
          [{"nombre": n} for n in ("café", "maquinaria", "deuda")])
c.execute(delete(tabla).where(tabla.c.id == 3))  # se borra la última
nuevo = c.execute(
    insert(tabla).values(nombre="flores")).inserted_primary_key[0]
```

::: respuesta
**Sin él, el 3; con él, el 4.** `trm-api` lo pide solo en `exposicion`: quien guardó el id de una exposición borrada no debe encontrar otra con ese id.
:::

???
Sin AUTOINCREMENT, SQLite da normalmente uno más que el mayor que hay; con él, no reusa nunca el id de una fila borrada. Cuesta CPU, memoria y disco, y SQLAlchemy no lo recomienda para uso general: se pide con sqlite_autoincrement=True. En calculo_var nadie guarda ids. Las líneas largas se partieron.

Transición: las tablas existen; ahora, quién abre la conexión.

# Una sesión por petición {seccion=sesion}

> ¿Qué pasa si todas las peticiones comparten la misma sesión?

???
Unos 14 minutos. Recoger una o dos respuestas antes de seguir.

## `get_db` abre la sesión antes de la ruta y la cierra al terminar la petición {fuente="SQLAlchemy (s. f.-f), «When do I construct a Session, when do I commit it, and when do I close it?»; Ramírez (s. f.-b), «Create a Session Dependency»"}

```python src/dependencias.py {resaltar=2-3}
def get_db(config: Config) -> Iterator[Session]:
    with Session(motor_para(config.database_url)) as sesion:
        yield sesion

BaseDeDatos = Annotated[Session, Depends(get_db)]
```

- La misma forma de `get_fuente`: abrir, entregar con `yield`, cerrar
- `with` cierra la sesión aunque la ruta lance una excepción

???
Se quitó la docstring. motor_para guarda un motor por URL con lru_cache: se crea una vez y conserva las conexiones; la URL es configuración (TRM_DATABASE_URL o DATABASE_URL) y por defecto es sqlite:///trm.db. La guía de FastAPI escribe la misma dependencia, con SQLModel.

Transición: ¿qué hace la sesión con una fila?

## Hasta el `commit`, nada es definitivo {fuente="Capítulo 9, §4: demo_sesion.py; SQLAlchemy (s. f.-f), «Flushing» y «Get by Primary Key»"}

```text demo_sesion.py {resaltar=4-5}
add:      id=None  pendiente=True  sentencias=0
flush:    id=1  pendiente=False  sentencias=1
get(1) es el mismo objeto: True  sentencias=1
rollback: ¿está la fila 1 en la base? None
commit y otra sesión: 'exportación de café'
```

- `add` no habla con la base; `flush` manda el INSERT y la base da el id
- `get(1)` la busca primero entre los objetos que la sesión ya tiene

???
Con su configuración por defecto, la sesión también hace flush sola antes de una consulta, y dentro de commit lo hace siempre. El mapa de identidad no es una caché de consultas: un select() sí va siempre a la base.

Transición: ahora la pregunta del divisor, con código.

## Las pruebas pasan una por una. ¿Qué falla aquí y en qué línea? {.pregunta tipo=E3}

```python dependencias.py
motor = create_engine(get_settings().database_url)
sesion = Session(motor)
def get_db() -> Iterator[Session]:
    yield sesion
BaseDeDatos = Annotated[Session, Depends(get_db)]
```

- Error de configuración: el motor debería crearse dentro de get_db, en cada petición.
- Error de tipo: get_db no puede devolver Iterator[Session] si no abre nada.
- Error de orden: BaseDeDatos se define antes de que exista la sesión.
- Error de alcance: una sola sesión, creada al importar, para todas las peticiones.

::: respuesta
**Error de alcance: una sola sesión**, en la línea 2. El motor sí se comparte; la sesión no.
:::

???
Una Session representa una transacción: se usa desde un solo hilo a la vez. FastAPI corre cada ruta escrita con def en un grupo de hilos, así que dos peticiones simultáneas tocan la misma sesión, y lo que una deja a medias lo hereda la siguiente. Las pruebas, que van una por una, no lo ven. El criterio B3 del Taller del Corte II pide ninguna sesión a nivel de módulo. Se quitaron las líneas en blanco. Ojo: en el material, la solución del ejercicio marca la línea 1; la que falla es la 2.

Transición: con sesión propia, el CRUD pasa a la base.

## El nombre repetido lo rechaza la base, y el servicio responde 409 {fuente="Capítulo 9, §4: demo_crud.py"}

```python src/routers/exposiciones.py {resaltar=4-8}
def _guardar(db: BaseDeDatos, fila: ExposicionFila) -> None:
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail=f"ya hay una exposición llamada {fila.nombre!r}")
```

- `rollback` deja la sesión usable; sin capturar el error, saldría un 500
- Un `if` previo no basta: dos peticiones a la vez podrían pasarlo

???
Se quitó la docstring y la línea del raise se partió. Las demás respuestas son las del capítulo 6.

Transición: la fila de la base todavía no es la respuesta.

## Pydantic lee una fila del ORM solo si se le pide `from_attributes` {fuente="Capítulo 9, §4: demo_from_attributes.py; Pydantic (s. f.), «Changes to config»"}

```python src/routers/exposiciones.py
def _como_modelo(fila: ExposicionFila) -> Exposicion:
    return Exposicion.model_validate(fila, from_attributes=True)
```

```text demo_from_attributes.py
sin from_attributes: model_type -
   Input should be a valid dictionary or instance of Exposicion
```

> `trm-api` lo pide en cada llamada: así `Exposicion` sigue siendo el modelo del capítulo 6, que no sabe nada de la base.

???
Pydantic valida diccionarios; para leer atributos hay que pedirlo, en la llamada o en la configuración del modelo. La línea de la salida se partió en dos. En Pydantic 1 se llamaba orm_mode: un tutorial que lo use es de Pydantic 1.

Transición: en las pruebas, la base vive en memoria, y eso tiene una trampa.

## En memoria y por defecto, otro hilo no ve la tabla: las pruebas usan `StaticPool` {fuente="SQLAlchemy (s. f.-g), «Concurrency/Threading/Pooling Behavior» y «Using StaticPool for Single-Connection Memory Databases»; capítulo 9, §4: demo_pools.py"}

| Base | Pool por defecto | `check_same_thread` | Otro hilo lee la tabla |
|---|---|---|---|
| En archivo | `QueuePool` | `False` | 1 fila |
| En memoria | `SingletonThreadPool` | `True` | `no such table: t` |

> `StaticPool` da una sola conexión para todos los hilos: sirve para pruebas en serie, no para un servicio.

???
Con archivo, SQLAlchemy apaga check_same_thread por su cuenta; por eso crear_motor no lo escribe. En memoria hay una conexión por hilo, y con ella una base por hilo. conftest.py usa StaticPool y check_same_thread=False para que el hilo de TestClient vea las tablas de create_all.

Transición: create_all basta en las pruebas; en el servicio, no.

# Migraciones con Alembic {seccion=migraciones}

> La base ya tiene datos y el modelo cambió. ¿Quién la lleva al esquema nuevo?

???
Unos 20 minutos: la sección más larga.

## `create_all` crea lo que falta; una migración cambia lo que ya existe {fuente="Capítulo 9, §5"}

- Una **migración** es un archivo de Python versionado con el código
- `upgrade()` aplica un cambio y `downgrade()` lo deshace
- `alembic revision --autogenerate` compara los modelos con la base y escribe la diferencia
- La base guarda en qué revisión está, en la tabla `alembic_version`

???
Para las pruebas, create_all es suficiente. En un proyecto recién iniciado hay que cambiar la plantilla driver://user:pass de alembic.ini, o el primer autogenerate busca un dialecto llamado driver. trm-api no escribe la URL en el .ini: la toma de Settings en env.py, así que DATABASE_URL vale para el servicio y para las migraciones. render_as_batch=True también va en env.py.

Transición: autogenerate escribe el archivo; ¿lo escribe completo?

## ¿En qué se diferencian A y B cuando el esquema se crea con Alembic? {.pregunta tipo=E8}

**A:** la regla `monto_usd > 0` va dentro de `mapped_column`.
**B:** la misma regla va en `__table_args__`.

- Con A, la migración que escribe autogenerate no trae la CHECK
- En nada: create_all y Alembic leen la misma Base.metadata
- Con B, la base hace cumplir la CHECK y con A solo la valida Pydantic
- Con A, SQLite rechaza la tabla porque no admite CHECK en una columna

::: respuesta
**Con A, la migración no trae la CHECK.** `create_all` la escribe en los dos casos; autogenerate, solo en B. Y `compare_metadata` no compara las CHECK.
:::

???
En A va dentro de la columna monto_usd; en B, aparte, con las opciones de la tabla. create_all escribe la CHECK en los dos casos. Lo muestra demo_check.py. Por eso trm-api la declara en __table_args__ y la prueba intentando guardar un monto negativo en la base migrada. Desde Alembic 1.19.2, detectar cambios de CHECK viene apagado.

Transición: hay otro cambio que autogenerate entiende mal.

## Autogenerate ve un renombre como una columna que sobra y otra que falta {columnas=1:1 fuente="Bayer (s. f.-a), «What does Autogenerate Detect (and what does it not detect?)»; capítulo 9, §5: demo_renombrar.py"}

```text Lo que propone
add_column exposicion | monto_dolares
remove_column exposicion.monto_usd | monto_usd
```

Aplicada así no renombra: borra y crea. Con las reglas de `trm-api`, **falla**; sin ellas, se llevaría los montos.

|||

```python Editada a mano
op.alter_column("exposicion", "monto_usd",
                new_column_name="monto_dolares")
```

Manda un `RENAME COLUMN`: los datos siguen y la CHECK cambia con la columna.

???
El alter_column va fuera de un batch_alter_table: dentro, Alembic copiaría la tabla, y para renombrar una columna que aparece en una CHECK con nombre habría que quitar antes la CHECK.

Transición: renombrar es fácil para SQLite; cambiar un tipo, no.

## Un *batch* copia la tabla `exposicion` para alargar `nombre`. ¿Qué revisa? {.pregunta etiqueta="Pregunta para la clase"}

SQLite tiene un `ALTER TABLE` limitado: para cambiar el tipo de una columna, `batch_alter_table` crea una tabla nueva, copia las filas y le cambia el nombre.

- Que la copia conserve la CHECK, que batch no copia
- Nada: render_as_batch=True copia la tabla tal cual
- Que la copia conserve AUTOINCREMENT, con table_kwargs
- Que nombre quede VARCHAR(120), que SQLite hará cumplir

::: respuesta
**Que la copia conserve AUTOINCREMENT, con `table_kwargs`.** La tabla nueva sale sin él y los ids borrados vuelven a usarse. Las CHECK con nombre sí pasan.
:::

???
Es la cuarta pregunta de «Comprueba lo que entendiste». Alembic llama a esto «mover y copiar». Con otras bases, batch por defecto no hace nada especial: solo actúa en SQLite.

Transición: el resultado, ejecutado.

## Un *batch* sin `table_kwargs` reutiliza el id 2, y sin ningún error {fuente="Bayer (s. f.-c), «Running “Batch” Migrations for SQLite and Other Databases»; capítulo 9, §5: demo_batch.py"}

| Alargar `nombre` a `VARCHAR(120)` | Resultado | Se borra la fila 2 y entra otra |
|---|---|---|
| Sin *batch* | `syntax error` cerca de `TYPE` | — |
| `batch_alter_table` | Copia sin `AUTOINCREMENT` | Recibe el id **2** |
| Con `table_kwargs` | Copia con `AUTOINCREMENT` | Recibe el id **3** |

`table_kwargs={"sqlite_autoincrement": True}`

???
render_as_batch=True hace que autogenerate escriba cada cambio dentro de un batch_alter_table, pero no pone table_kwargs: esa línea la agrega usted al revisar la migración. La promesa del capítulo 6 se rompe en silencio.

Transición: de los tres casos sale una regla.

## La migración se lee entre generarla y aplicarla {fuente="Capítulo 9, §5: ejercicio de ordenar pasos"}

::: flujo
1. **Modelo** — Cambiar la clase
2. **Generar** — El borrador
3. **Leer** — Y corregir
4. **Aplicar** — En la base local
5. **Probar** — Con pytest
6. **Commit** — Los dos juntos
:::

???
Los archivos y comandos: src/db/tablas.py, alembic revision --autogenerate, alembic upgrade head y test_migraciones.py; modelo y migración van en el mismo commit. El encabezado de cada migración generada lo dice: please adjust, y la documentación de Alembic advierte que autogenerate no es perfecto. El modelo cambia primero porque autogenerate compara los modelos con la base.

Transición: en una frase.

## Lo que escribe `--autogenerate` es un borrador: la migración la firma usted {.idea}

???
Criterio para recordar de la sección: revisar la CHECK, sqlite_autoincrement, los renombres y table_kwargs.

Transición: ¿y si alguien no corre el upgrade?

## Con la base atrasada, el servicio no arranca {columnas=3:2 fuente="Capítulo 9, §5: src/app.py y demo_arranque.py"}

```python src/app.py {resaltar=4-6}
@asynccontextmanager
async def ciclo_de_vida(app: FastAPI) -> AsyncIterator[None]:
    config = get_settings()
    motivo = falta_migrar(motor_para(config.database_url))
    if motivo:
        raise RuntimeError(motivo)
    yield
```

|||

- `falta_migrar` compara la revisión de la base con la última
- Mejor eso que un 500 en la primera petición
- El servicio **no migra solo**: comprueba y, si falta, no atiende

???
Se quitó la docstring. Es la idea del capítulo 8 con la configuración. La guía de FastAPI crea las tablas al arrancar en su ejemplo y aclara que en producción probablemente se usaría un guion de migraciones previo.

Transición: predecir un despliegue que falla.

## Despliega una migración nueva y el servicio no arranca. ¿Qué es lo más probable? {.pregunta tipo=E7 fuente="Capítulo 9, §5"}

```text Registro de la plataforma
RuntimeError: la base está en la revisión 7dfe91e534bd,
no en 3674525e25b4: corre alembic upgrade head
ERROR:    Application startup failed. Exiting.
```

- Que el comando de arranque lanza uvicorn sin correr las migraciones
- Que la migración nueva tiene un error y Alembic la rechazó
- Que DATABASE_URL apunta a una base vacía que nunca se migró
- Que hay dos cabezas en la historia de migraciones y no se sabe cuál usar

::: respuesta
**Que el comando de arranque lanza uvicorn sin correr las migraciones.** La base está migrada hasta la revisión anterior: falta `alembic upgrade head` antes de `uvicorn`.
:::

???
El mensaje de RuntimeError se partió en dos líneas; debajo va la línea final del arranque. Una base vacía diría revisión None, no 7dfe91e534bd.

Transición: las pruebas también deben vigilar las migraciones.

## Las pruebas usan `create_all`; otra prueba comprueba que Alembic cree lo mismo {fuente="Capítulo 9, figura 2: tests/conftest.py, tests/test_migraciones.py y src/app.py"}

| | Las pruebas de las rutas | El servicio |
|---|---|---|
| La base | En memoria, una por prueba | Un archivo, o `DATABASE_URL` |
| Quién crea las tablas | `create_all` | `alembic upgrade head` |
| El `lifespan` | No corre | No arranca con la base atrasada |

> `test_migraciones.py`: `upgrade head` sobre una base vacía, sin diferencias con los modelos, la CHECK comprobada y `downgrade base` sin tablas.

???
compare_metadata es la misma comparación que hace autogenerate: si alguien cambia un modelo y olvida la migración, la prueba falla. La CHECK se prueba aparte, porque compare_metadata no la ve.

Transición: la base está lista; falta decidir qué se guarda.

# Lo que el servicio recuerda {seccion=recuerda}

> La TRM de ayer no va a cambiar. ¿Por qué pedirla otra vez?

???
Unos 16 minutos.

## Un rango pasado que ya se pidió sale de la base, sin red {fuente="Capítulo 9, §6: src/db/cache.py"}

```python src/db/cache.py {resaltar=2-4}
def pedir(self, desde: date, hasta: date) -> list[dict]:
    if hasta < self.hoy and self._cubierto(desde, hasta):
        filas = self.sesion.scalars(…)
        return […]
    crudas = self.fuente.pedir(desde, hasta)
    if hasta < self.hoy:
        self._guardar(crudas, desde, hasta)
    return crudas
```

`FuenteConCache` es una `FuenteTRM` que envuelve a otra: **ninguna ruta cambió**.

???
Recortado: la consulta a observacion_trm y la conversión al formato de datos.gov.co quedan en la sección 6. La dependencia get_fuente_recordada la arma con la fuente y la sesión de la petición, y el alias Fuente que usan las rutas ahora la entrega a ella.

Transición: ¿en qué orden corre todo eso?

## Primera vez que se pide el rango: ordene lo que corre en `GET /exposiciones/1/var` {.pregunta tipo=E5}

Rango: 1 al 20 de noviembre. Hoy: 30 de noviembre.

| Paso | Qué corre | Paso | Qué corre |
|---|---|---|---|
| A | Se guarda el VaR | E | `get_db` abre la sesión de la base |
| B | Sale la respuesta 200 | F | Se cierra la sesión HTTP |
| C | La caché pide, valida y guarda | G | `get_fuente` abre la sesión HTTP |
| D | La caché no halla el rango | H | Se cierra la sesión de la base |

::: respuesta
**G, E, D, C, A, B, H, F.** Lo que abre antes de la ruta cierra después de responder, en orden inverso.
:::

???
Es el ejercicio de ordenar pasos de la sección 6, con los pasos abreviados. Pista: get_fuente_recordada necesita la fuente y la sesión, así que las dos se abren antes. La figura 3 del material tiene el camino completo.

Transición: la segunda vez el camino es más corto.

## La segunda vez no hay red, y las dos peticiones dejan su fila en el historial {fuente="Capítulo 9, figura 3: ejecución de demo_camino.py sobre trm-api"}

| Qué pasa con la base | Primera vez | Segunda vez |
|---|---|---|
| ¿El rango está en `consulta_fuente`? | No | Sí |
| Las observaciones | Se piden a la fuente y se guardan con `merge`: 12 SELECT y 12 INSERT | 1 SELECT a `observacion_trm` |
| El VaR | INSERT en `calculo_var` | INSERT en `calculo_var` |

???
Las 12 observaciones son las del rango del 1 al 20 de noviembre, con el 30 como hoy. merge busca cada una por su clave antes de insertar, de ahí los 12 SELECT; si otro rango ya había traído una, la actualiza. Además se anota el rango en consulta_fuente y se hace commit.

Transición: ¿y si la fuente manda basura?

## A la caché solo entra lo que pasó la validación {.idea icono=fa-shield-halved fuente="Capítulo 9, §6: demo_cache.py"}

Si la fuente manda «tres mil», no se guarda nada: dos peticiones dan 502 y la segunda vuelve a preguntarle a la fuente.

???
Se ejecutó en demo_cache.py, con los otros dos casos: el rango pasado se pide una vez y el que llega a hoy se pide siempre. La base habría guardado ese texto sin protestar, como se vio en la sección 3. Un dato malo guardado se seguiría sirviendo mucho después de que la fuente lo corrija.

Transición: lo que entrega el servicio también se guarda.

## Cada VaR queda guardado con la muestra y el nivel con que se calculó {fuente="Capítulo 9, §6: src/routers/exposiciones.py"}

```python src/routers/exposiciones.py {resaltar=2-5}
db.add(CalculoVaR(
    exposicion_id=exposicion.id,
    desde=respuesta.muestra.desde, hasta=respuesta.muestra.hasta,
    nivel=nivel, n_rendimientos=respuesta.metodo.n_rendimientos,
    var_cop=respuesta.var_cop,
))
db.commit()
return respuesta
```

`GET /exposiciones/{exposicion_id}/var/historial` devuelve los cálculos, del más antiguo al más reciente.

???
Ojo: calculo_var no guarda el monto de la exposición, y PUT /exposiciones/{exposicion_id} puede cambiarlo después; para repetir la cifra hace falta saber cuál era. Es el final de var_historico; las líneas largas se repartieron. creado_en lo pone la base. El rango guardado es el de la muestra que usó el cálculo: al pedir desde el 1 de noviembre empieza el 31 de octubre, porque la TRM vigente el 1 rige desde el 31.

Transición: ese INSERT ocurre dentro de un GET.

## Un compañero dice que un GET que escribe en `calculo_var` viola HTTP. ¿Qué le responde? {.pregunta tipo=E8 fuente="Fielding et al. (2022), «9.2.1. Safe Methods»"}

- Tiene razón: el cálculo debe pasar a POST, para que ningún GET escriba en la base
- Tiene razón en principio, pero se acepta porque el VaR tarda en calcularse
- No escribe nada en realidad, porque el commit ocurre después de que sale la respuesta al cliente
- GET sigue siendo seguro: el cliente no pide ningún cambio; el registro lo decide el servidor

::: respuesta
**GET sigue siendo seguro: el cliente no pide ningún cambio.** Un registro que el servidor decide llevar no vuelve inseguro el método.
:::

???
Repetir la petición da la misma respuesta y agrega otra fila, que es lo que se quiere guardar.

Transición: ahora le toca a su proyecto.

# El trabajo autónomo {seccion=autonomo}

> ¿Su proyecto podría decir mañana qué respondió hoy?

???
Unos 4 minutos, y la práctica con el tiempo restante.

## El reto es sobre `trm-api`; el trabajo autónomo, sobre su proyecto {columnas=1:1 .arriba fuente="Capítulo 9, §6 y §7"}

### Reto en `trm-api`

- De `cap-08` a la base: tablas, Alembic y `get_db`
- El 409, el historial y la caché
- Pruebas y un commit por paso

|||

### Trabajo autónomo

- Sus modelos, con una relación uno a muchos
- Una tabla de registro: entrada, salida, versión y cuándo
- Sesión por petición, migraciones y pruebas

???
El trabajo autónomo es insumo de los criterios B3, B4, B5 y C5 del Taller del Corte II; aquí no tiene puntaje propio. Condición de entrada: trabajo propio; un dominio o un código que coincida con trm-api o con el de otro estudiante no se califica, y el código generado con IA sin declarar, tampoco; y se remite al procedimiento de integridad académica. La fecha la fija el docente en la plataforma.

Transición: volver a la pregunta del principio.

## Lo que se lleva hoy {.cierre}

- La exportación de café queda **en la base**, no en la memoria del proceso
- El valor del cliente viaja como parámetro, nunca pegado al SQL
- SQLite no revisa todo lo que declara: valide en la puerta y encienda las claves foráneas
- El esquema cambia con migraciones **revisadas**, y sin ellas el servicio no arranca
- La cifra del martes está en `calculo_var`, con la muestra y el nivel; el monto puede cambiar después

???
Volver a las respuestas del tablero. La exposición está en la tabla exposicion, y la cifra que entregó el servicio, con su fecha, sus datos y su nivel, en el historial. El monto no queda en calculo_var: si se cambió, el historial no dice cuál era. El lema lo resume: un resultado que no quedó guardado no se puede volver a defender. Tarea: el reto y el trabajo autónomo. El capítulo 10 ordena las pruebas a fondo.
