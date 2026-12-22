---
modulo: ../../6_Python_para_APIS_IA_Fast_API.html
agenda: si
duracion: 90
---

<!--
  Semana 6 · FastAPI: de script a servicio. Rehecha desde cero el 2026-12-21 sobre el capítulo
  reescrito (trm-api en la etiqueta cap-06). 90 minutos de exposición, decisión del docente; el
  resto de la sesión de 4 horas es la práctica: organizar en routers, el CRUD y el VaR.

  El arco:
  · La pregunta: el servicio va a crecer y su /docs no menciona ni el 404 ni el 502. ¿Cómo se
    ordena y logra que el contrato diga la verdad?
  · Lo que hace falta: repartir las rutas en routers sin romper las pruebas (1), declarar en la
    firma lo que la ruta devuelve y con qué códigos (2), leer el esquema en sus tres vistas (3),
    un recurso propio con un código para cada situación (4) y una ruta de riesgo que declara con
    cuántos datos responde (5). El trabajo autónomo lleva lo mismo al proyecto (6).
  · La respuesta, en el cierre: un router por recurso; FastAPI documenta lo que ve en la
    declaración y lo demás se escribe en responses=; las pruebas comprueban que sea cierto.

  Quedan en el material: routers/salud.py y la salida de demo_rutas.py (§2), la traza de
  GET /trm/ultima (§2), la anatomía interactiva de la firma (§3), demo_crud.py completo y el
  emparejamiento de situaciones y códigos (§5), datos_figura.py (§6) y la síntesis (§8).
-->

## Su servicio puede responder 404 y 502. ¿Cómo se entera quien solo lee `/docs`? {.gancho etiqueta="La pregunta de hoy" fuente="Capítulo 6, §1"}

Cuatro rutas en un archivo; la semana que viene, diez. El contrato tiene que seguir diciendo la verdad.

???
`trm-api` quedó la semana pasada con cuatro rutas, la fuente, el día de hoy y el 502 en `src/app.py`. El contrato está escrito en el README, pero no en el código. Pedir dos o tres propuestas («escribirlo mejor en el README», «partir el archivo») y anotarlas: el cierre vuelve a ellas.

Transición: primero, el archivo que no para de crecer.

# De un archivo a un paquete {seccion=routers}

> Al mover las rutas a otra carpeta, ¿qué se puede romper sin que ninguna ruta cambie por dentro?

???
Unos 20 minutos. Dejar la pregunta abierta: la respuesta está en una línea de `import`.

## Un `APIRouter` es una aplicación en miniatura {fuente="Ramírez (s. f.-b), «Path operations with APIRouter» y «Another module with APIRouter»"}

```python src/routers/trm.py {resaltar=1}
router = APIRouter(prefix="/trm", tags=["trm"], responses=FALLA_FUENTE)

@router.get("")
def trm(rango: Annotated[RangoFechas, Query()]) -> list[ObservacionTRM]:
    """Las observaciones vigentes algún día entre desde y hasta."""
    return list(servicio.serie_o_502(rango.desde, rango.hasta))
```

- `prefix` se antepone a cada ruta: `""` atiende `/trm`
- `tags` y `responses` se aplican a **todas** las rutas del router

???
Recortado: se quitaron los `import`, la docstring del módulo y las otras dos rutas; el archivo completo está en la sección 2. Se declaran rutas con los mismos decoradores que en `FastAPI`. Para quien venga de Flask, es el equivalente de los *Blueprints*. El prefijo no termina en `/`. `responses` es la sección siguiente.

Transición: ¿y qué queda en `app.py`?

## `app.py` queda solo para armar la aplicación {columnas=3:2 fuente="Ramírez (s. f.-b), «Include the APIRouters for users and items»"}

```python src/app.py {resaltar=10-12}
from fastapi import FastAPI

from routers import exposiciones, salud, trm

app = FastAPI(
    title="trm-api",
    version="0.6.0",
    description=…,
)
app.include_router(salud.router)
app.include_router(trm.router)
app.include_router(exposiciones.router)
```

|||

- `include_router()` agrega todas las rutas del router
- `routers/` lleva un `__init__.py`: así es un paquete
- Se levanta igual que en la semana 5

???
Se abrevió la descripción con «…». El comando no cambia: `uvicorn app:app --app-dir src --reload`, desde la raíz del repositorio. Quedan las cuatro rutas de la semana 5 (`/health` en `salud.py`, sin prefijo) y las seis de exposiciones, cada una con la etiqueta de su router.

Transición: visto entero.

## Cada router es un módulo, y lo que comparten vive en `servicio.py` {.plena fuente="Capítulo 6, figura 1: los import de src/ en trm-api, etiqueta cap-06"}

![Las flechas van del módulo que importa al importado](recursos/m6/paquete-1.svg){alto=440}

???
Leer el árbol y después las flechas. `app.py` importa los tres routers; `trm.py` y `exposiciones.py` importan `servicio` y `modelos`; `servicio.py` importa `fuentes` y `serie`, de las semanas 3 y 4. El componente «DeArchivoAPaquete» del material permite recorrerlo.

Transición: queda una decisión, dónde poner el prefijo.

## Prefijo en el router o al incluirlo: ¿qué cambia para quien usa la API? {.pregunta tipo=E4 .denso columnas=6:5 fuente="Capítulo 6, §2: ejecución de demo_prefijo.py; Ramírez (s. f.-b), «Include an APIRouter with a custom prefix, tags, responses, and dependencies»"}

```python demo_prefijo.py
a = APIRouter(prefix="/exposiciones",
              tags=["exposiciones"])
@a.get("/{exposicion_id}")
def obtener_a(exposicion_id: int) -> dict[str, int]:
    return {"id": exposicion_id}
app_a = FastAPI()
app_a.include_router(a)
b = APIRouter()
@b.get("/{exposicion_id}")
def obtener_b(exposicion_id: int) -> dict[str, int]:
    return {"id": exposicion_id}
app_b = FastAPI()
app_b.include_router(b, prefix="/exposiciones",
                     tags=["exposiciones"])
```

|||

- Nada: la ruta, la etiqueta y la respuesta son las mismas
- En B la ruta queda en `/{exposicion_id}`, sin el prefijo
- En B la etiqueta no llega a `/docs` porque falta en el router
- En A la ruta queda dos veces, con prefijo y sin él

::: respuesta
**Nada: la ruta, la etiqueta y la respuesta son las mismas.** Cambia dónde vive la decisión.
:::

???
A es el router `a`; B, el `b`. Se quitaron los `import`, los comentarios y las líneas vacías, y se partieron dos líneas. Se ejecutó: las dos publican `/exposiciones/{exposicion_id}` con la etiqueta `exposiciones`, y `/exposiciones/7` responde `{"id": 7}`. En A vive en el router; en B, en quien lo incluye. B sirve cuando el router se comparte entre proyectos. `trm-api` usa A: quien abre el router ve el camino completo.

Transición: ahora, lo que las rutas comparten.

## La fuente, el día de hoy y el 502 se mudan a `servicio.py` {fuente="Capítulo 6, §2: src/servicio.py de trm-api en cap-06"}

```python src/servicio.py {resaltar=1,3,6}
fuente: FuenteTRM = FuenteDatosGov()

def hoy() -> date:
    return date.today()

def serie_o_502(desde: date, hasta: date) -> SerieTRM:
    try:
        return construir_serie(fuente, desde, hasta)
    except requests.RequestException as e:
        raise HTTPException(status_code=502, detail=…)
    except pydantic.ValidationError as e:
        raise HTTPException(status_code=502, detail=…)
```

Si falla la fuente, la culpa no es del cliente: **502**, no 422 ni 500.

???
Recortado: se quitaron los `import`, `DIAS_ATRAS`, el modelo `Error`, la docstring y los mensajes de detalle. En la semana 5 la fuente era una variable de `app.py` que las pruebas cambiaban por la muestra de noviembre para no usar la red; ahora tiene que poder leerla cualquier router y cambiarla cualquier prueba. En el capítulo 8 pasa a inyectarse con `Depends`.

Transición: una compañera la leyó así, y algo falló.

## La prueba de `/trm` pasa y las del 502 reciben un 200. ¿Qué línea tiene la culpa? {.pregunta tipo=E3 fuente="Capítulo 6, §2: comprobado con la red bloqueada"}

```python src/routers/trm.py, de una compañera
from fastapi import APIRouter
from fuentes import construir_serie
from servicio import fuente
…
router = APIRouter(prefix="/trm", tags=["trm"])
@router.get("")
def trm(rango: Annotated[RangoFechas, Query()]) -> list[ObservacionTRM]:
    return list(construir_serie(fuente, rango.desde, rango.hasta))
```

Se corre con internet y las pruebas hacen `monkeypatch.setattr(servicio, "fuente", …)`.

::: respuesta
**La línea 3.** El router se queda con su copia de `FuenteDatosGov()`: las pruebas consultan datos.gov.co y la fuente caída nunca llega a la ruta.
:::

???
Se quitaron las líneas vacías y el `import` de los modelos. Pedir el número de línea antes de revelar. La prueba de `/trm`, `test_trm_devuelve_observaciones`, pasa porque datos.gov.co devuelve los mismos datos que la muestra. Se comprobó con la red bloqueada: esas tres pruebas intentan salir a internet. Una prueba que pasa usando la red no prueba lo que se cree, y nunca prueba el 502.

Transición: ver el mecanismo en pequeño.

## `from servicio import fuente` copia el nombre, y el cambio de la prueba no llega {fuente="Capítulo 6, §2: ejecución de demo_import.py"}

```python demo_import.py {resaltar=3,5}
import comun  # cambia servicio.fuente por la muestra, como hacen las pruebas
import servicio
from servicio import fuente  # lo que haría un router: copiar el nombre

servicio.fuente = FuenteDatosGov()  # otra prueba vuelve a cambiarla
print("después del cambio, la copia sigue siendo:",
      type(fuente).__name__, "| ¿la misma?", fuente is servicio.fuente)
#> después del cambio, la copia sigue siendo: FuenteMuestra
#> | ¿la misma? False
```

- La copia apunta al objeto que había al importar
- `servicio.fuente` se busca **cada vez** que se ejecuta la línea

???
Recortado: se quitaron el `import` de `FuenteDatosGov` y las dos primeras impresiones; antes del cambio, `servicio.fuente` y la copia son `FuenteMuestra`. El `print` y su salida se partieron en dos líneas. Dibujar en el tablero los dos nombres apuntando a dos objetos ayuda a quien viene de R.

Transición: la regla que queda.

## Importe el módulo, no la variable: `servicio.fuente` {.idea icono=fa-link}

???
Es la regla de `trm-api`. Es la respuesta al divisor: lo que se rompe al mover las rutas es la forma de leer lo compartido.

Transición: las rutas ya están ordenadas; falta que digan lo que responden.

# El contrato en la firma {seccion=contrato}

> Usted lanza un 404 en el código. ¿Se entera la documentación?

???
Unos 16 minutos. Recoger una votación rápida de sí o no antes de la siguiente diapositiva.

## `/trm/ultima` lanza un 404 y no recibe parámetros. ¿Qué códigos lista `/openapi.json`? {.pregunta tipo=E2 fuente="Capítulo 6, §3: ejecución de demo_contrato.py"}

Es la ruta de la semana 5, sin `responses=`.

- Solo el 200: un `HTTPException` lanzado no se documenta
- El 200 y el 404, porque FastAPI encuentra el `HTTPException`
- El 200 y el 422, que FastAPI agrega a todas las rutas
- El 200, el 404 y el 500 que FastAPI reserva para los errores

::: respuesta
**Solo el 200.** El 404 lo lanza el cuerpo de la función, y FastAPI no lee el cuerpo para escribir el esquema. Sin parámetros, ni el 422 aparece.
:::

???
FastAPI documenta lo que ve en la declaración: el 200, por el tipo de retorno, y el 422 cuando hay parámetros que validar.

Transición: entonces, ¿qué se puede declarar?

## Tres declaraciones bastan para escribir casi todo el contrato {fuente="Ramírez (s. f.-i), «Response Model - Return Type»; (s. f.-j), introducción; (s. f.-a), «Additional Response with model»"}

::: tarjetas {columnas=3}
### Tipo de retorno
`-> ObservacionTRM` valida la salida, la **filtra** y publica su esquema.
### `status_code`
El código de éxito cuando no es 200: el 201 de crear, el 204 de borrar.
### `responses=`
Las demás respuestas: un código por clave, con su `model` y su `description`.
:::

???
Si la función devuelve algo que no cumple el tipo, el cliente no recibe datos incorrectos: recibe un error del servidor, porque el que está mal es el código. También existe `response_model=`; si están las dos cosas, manda `response_model`. `trm-api` usa el tipo de retorno, que además revisa `mypy`. La descripción sale de la docstring y los grupos, de las `tags`.

Transición: así se ve la tercera en `trm-api`.

## El 502 se declara una vez en el router; el 404, solo donde puede ocurrir {fuente="Capítulo 6, §3: src/ de trm-api en cap-06; Ramírez (s. f.-b), «Add some custom tags, responses, and dependencies»"}

```python src/servicio.py y src/routers/trm.py {resaltar=4-6}
FALLA_FUENTE: Respuestas = {502: {"model": Error,
    "description":
    "La fuente de la TRM no respondió o mandó datos inválidos"}}
router = APIRouter(prefix="/trm", tags=["trm"], responses=FALLA_FUENTE)
@router.get("/ultima", responses={404: {"model": Error,
    "description": "No hay observaciones en los últimos días"}})
def trm_ultima() -> ObservacionTRM:
```

`Error` es `{"detail": str}`: el cuerpo que produce `HTTPException`.

???
Las líneas salen de dos archivos y se partieron para que quepan. Las tres rutas de la TRM consultan la fuente, por eso el 502 va en el router. Lo que se declara en el router se suma a lo de cada ruta.

Transición: ¿qué cambió en el esquema?

## FastAPI documenta solo una parte; los errores los declara usted {fuente="Capítulo 6, §3: ejecución de demo_contrato.py"}

| Ruta | Lo que FastAPI documenta solo | Lo que hay que declarar |
|---|---|---|
| `GET /trm` | 200 (tipo de retorno) y 422 (parámetros) | 502, si falla la fuente |
| `GET /trm/ultima` | 200 | 404, si no hay observaciones; 502 |

???
Es la tabla de la sección 3. Preguntar por qué `/trm` sí tiene 422: recibe el rango de fechas como parámetros.

Transición: contado en códigos, para la segunda ruta.

## Los códigos que `/trm/ultima` publica, sin y con `responses=` {.dato cifra="1 → 3" fuente="Capítulo 6, §3: ejecución de demo_contrato.py"}

De `['200']` a `['200', '404', '502']`. En `/trm`, de `['200', '422']` a `['200', '422', '502']`.

???
El esquema del 404 apunta a `#/components/schemas/Error` y el del 200, a `ObservacionTRM`. La ruta no cambió de comportamiento: cambió lo que cuenta de sí misma.

Transición: y aquí hay una trampa.

## `responses=` documenta; quien responde sigue siendo su código {.idea icono=fa-file-contract fuente="Ramírez (s. f.-a), introducción"}

Si el modelo declarado no coincide con lo que de verdad sale, el contrato miente.

???
Declarar el 404 no hace que la ruta lo devuelva: eso lo sigue haciendo el `raise HTTPException(status_code=404, …)`. Por eso `cap-06` tiene `tests/test_contrato.py`: compara los códigos que publica el esquema con los que las otras pruebas provocan.

Transición: ¿dónde se lee ese contrato?

# Tres vistas del mismo esquema {seccion=documentacion}

> Si algo falta en `/docs`, ¿se arregla en la página?

???
Unos 9 minutos. Si hay red, levantar `trm-api` y tener `/docs` y `/redoc` abiertos en dos pestañas.

## Un solo esquema, tres formas de leerlo {fuente="OpenAPI Initiative (2021), §2; Ramírez (s. f.-d), «Interactive API docs» y «Alternative API docs»"}

| Dirección | Qué es | Para quién |
|---|---|---|
| `/openapi.json` | El esquema, en JSON | Programas: clientes, pruebas, herramientas |
| `/docs` | Swagger UI, interactiva | Quien quiere probar la API en el navegador |
| `/redoc` | Redoc | Quien quiere leerla de corrido |

> OpenAPI describe una API para que se entienda sin leer su código.

???
FastAPI escribe la descripción a partir de lo declarado. Cualquier herramienta compatible con el estándar la puede leer. En vivo: abrir `GET /trm/ultima` en `/docs`, mostrar el 200, el 404 y el 502, y buscar la misma ruta en `/redoc`. La documentación de FastAPI levanta hoy con `fastapi dev`; el curso sigue con `uvicorn`, el comando que correrá en el contenedor de la semana 11.

Transición: de dónde sale cada dato de la página.

## Las dos páginas leen `/openapi.json` y traen su JavaScript de un CDN {fuente="Capítulo 6, §4: ejecución de demo_docs.py; Ramírez (s. f.-e), «OpenAPI URL», «Docs URLs» y «Metadata for API»"}

- **Una sola fuente de verdad:** lo que falta en `/docs` falta en las otras dos, y se arregla en el código
- `info` sale de `FastAPI(title=…, version=…, description=…)`: `0.6.0` es su aplicación; `3.1.0`, OpenAPI
- El navegador necesita internet para dibujarlas; `/openapi.json`, no
- Con `openapi_url=None` se apagan el esquema y las dos páginas

???
Las páginas cargan `swagger-ui-dist@5` y `redoc@2` desde `cdn.jsdelivr.net`. También se pueden mover con `docs_url` y `redoc_url`. Fuente de la configuración: Ramírez, «OpenAPI URL» y «Docs URLs».

Transición: ahora léanlo ustedes como un cliente.

## El 404 de la ruta del VaR apunta a `Error`. ¿Qué puede concluir quien lee el esquema? {.pregunta tipo=E7 fuente="Capítulo 6, §4"}

`GET /exposiciones/{exposicion_id}/var` publica `"200"`, `"404"`, `"422"` y `"502"`.

- Que un id inexistente responde con un cuerpo `{"detail": …}`
- Que la ruta nunca responde 500, porque no está en la lista
- Que el 404 se dispara solo cuando faltan `desde` o `hasta`
- Que el 422 y el 404 los escribe FastAPI sin que nadie los declare

::: respuesta
**Que un id inexistente responde con un cuerpo `{"detail": …}`.** Está declarado con el modelo `Error`. El 422 avisa que hay parámetros validados; el 502, que depende de una fuente externa.
:::

???
Pedir además qué no se puede saber leyendo el esquema: que no haya un 500, por ejemplo.

Transición: esa ruta es de un recurso nuevo, las exposiciones.

# Exposiciones: el CRUD {seccion=crud}

> El servicio por fin guarda algo suyo. ¿Qué responde cuando algo sale mal?

???
Unos 20 minutos. Una exposición es una posición en dólares con nombre: «exportación de café, 120 000 USD».

## Lo que entra no lleva `id`; lo que sale, sí {columnas=1:1 fuente="Ramírez (s. f.-c), introducción y «Reduce duplication»"}

```python Lo que manda el cliente
class ExposicionNueva(BaseModel):
    nombre: Annotated[str,
        Field(min_length=1, max_length=80)]
    monto_usd: Annotated[float,
        Field(gt=0, allow_inf_nan=False)]
```

|||

```python Lo que el servicio devuelve
class Exposicion(ExposicionNueva):
    id: int
```

- El `id` lo asigna el servidor
- La salida **hereda** de la entrada: no se repiten campos

???
Se quitaron las docstrings y se partieron las dos líneas de los campos. La documentación propone heredar de un modelo base común; aquí basta heredar del de entrada, porque la salida solo añade el `id`. `gt=0` y `allow_inf_nan=False`, como el `valor` de la semana 4. Se guardan en un diccionario en memoria: al reiniciar se pierden, y el capítulo 9 las lleva a una base de datos.

Transición: crear una.

## Crear responde 201 y dice en `Location` dónde quedó lo creado {fuente="Capítulo 6, §5; Fielding et al. (2022), §9.3.3 y §10.2.2; Ramírez (s. f.-h), «Use a Response parameter»"}

```python src/routers/exposiciones.py {resaltar=1,6}
@router.post("", status_code=201, responses=NOMBRE_REPETIDO)
def crear(nueva: ExposicionNueva, response: Response) -> Exposicion:
    _nombre_libre(nueva.nombre)
    exposicion = Exposicion(id=next(_ids), **nueva.model_dump())
    _exposiciones[exposicion.id] = exposicion
    response.headers["Location"] = f"{router.prefix}/{exposicion.id}"
    return exposicion
```

???
Se quitó la docstring. FastAPI copia la cabecera del parámetro `Response` a la respuesta final. `_nombre_libre` lanza el 409. `_ids` es `itertools.count(1)`.

Transición: ordenar lo que pasa en esa petición.

## Del `POST` al 201: FastAPI valida antes y responde después de su función {fuente="Capítulo 6, §5"}

::: flujo {.paso}
1. **Validar** — FastAPI, contra `ExposicionNueva`
2. **Nombre** — `crear` revisa que no esté usado
3. **Armar** — `next(_ids)` da el `id`
4. **Guardar** — en `_exposiciones`
5. **Cabecera** — `Location` en `response`
6. **Responder** — 201 con la `Exposicion` en JSON
:::

???
Es el ejercicio de ordenar pasos del material. Antes de revelar, preguntar cuál creen que va primero. La pista: lo primero que corre es lo que está en la firma, y lo último, lo que FastAPI hace con lo que la función devuelve.

Transición: un caso raro para predecir.

## ¿Qué pasa con un `POST` cuyo cuerpo trae `"id": 99`? {.pregunta tipo=E2 fuente="Capítulo 6, §5: ejecución de demo_crud.py"}

Ya existe la exposición 1. El cuerpo es `{"nombre": "deuda", "monto_usd": 50000, "id": 99}`.

- Responde 422, porque el campo `id` sobra en el modelo
- Responde 201 y la guarda con el `id` 99
- Responde 201 y le pone el `id` 2
- Responde 409, porque el `id` choca con el del servidor

::: respuesta
**Responde 201 y le pone el `id` 2.** El campo sobrante se ignora, porque `ExposicionNueva` no lo tiene, y el `id` lo pone el servidor.
:::

???
Si luego se borra la 2, ese número no se vuelve a usar: `itertools.count` solo avanza, así que mientras el proceso siga vivo, `/exposiciones/2` no nombrará otra exposición: al reiniciar, `itertools.count` vuelve a empezar.

Transición: el mapa completo de códigos.

## Cada situación del CRUD responde con un código distinto {fuente="Fielding et al. (2022), §9.3.3, §10.2.2, §15.3.5, §15.5.5 y §15.5.10; Ramírez (s. f.-g), «Data validation»"}

| Situación | Código | Por qué |
|---|---|---|
| Se creó la exposición | 201 y `Location` | Hay un recurso nuevo, y esa es su dirección |
| Ya hay otra con ese nombre | 409 | Choca con el estado; se resuelve cambiando el nombre |
| El `id` no existe | 404 | No hay nada que mostrar ahí |
| `id` no entero, o cuerpo inválido | 422 | El `id` no cumple su tipo, o el cuerpo no pasa el modelo |
| Se borró | 204 | No hay nada más que enviar |

???
En el 422, mirar `loc`: `["path", "exposicion_id"]` o `["body", "monto_usd"]`. `GET /exposiciones/uno` da 422 y `GET /exposiciones/9`, 404.

Transición: un caso al repetir una petición.

## El primer `DELETE /exposiciones/3` da 204 y el segundo, 404. ¿Es idempotente? {.pregunta tipo=E8 fuente="Capítulo 6, §8"}

- No, porque las dos respuestas tienen códigos distintos
- Sí: el estado final es el mismo, la 3 no existe
- Solo si el servidor devuelve 204 las dos veces
- No, porque `DELETE` cambia el estado del servidor

::: respuesta
**Sí: el estado final es el mismo, la 3 no existe.** La idempotencia habla del efecto en el servidor, no del código de respuesta.
:::

???
Error habitual: confundir idempotente con «responde lo mismo».

Transición: las propiedades, método por método.

## `GET` es seguro, `PUT` y `DELETE` son idempotentes, y `POST` no es ninguna de las dos {columnas=1:1 fuente="Fielding et al. (2022), §9.2.1, §9.2.2 y §9.3.4"}

- **GET es seguro:** el cliente no pide ningún cambio de estado
- **PUT es idempotente:** reemplaza la exposición entera; por eso recibe una `ExposicionNueva` completa

|||

- **DELETE es idempotente:** la exposición queda borrada
- **POST no es ninguna:** intenta crear otra; aquí lo frena el 409 del nombre

???
Seguro es no pedir cambios; idempotente, que repetir deje el mismo estado. Son las dos propiedades de la semana 2, ahora en el servicio propio. Sin la regla del nombre habría dos exposiciones iguales con `id` distintos.

Transición: con la exposición guardada, ya se puede preguntar cuánto se puede perder.

# El VaR histórico {seccion=var}

> Va a recibir 120 000 dólares. Si mañana la TRM baja, ¿cuántos pesos puede perder?

???
Unos 16 minutos. Pedir una cifra a ojo y anotarla.

## El VaR dice cuánto se puede perder, con una probabilidad y un plazo fijados de antemano {fuente="J.P. Morgan y Reuters (1996), pp. 6, 27 y 272"}

::: definicion Valor en riesgo (VaR)
Máximo cambio potencial en el valor de un portafolio, con una probabilidad dada y en un horizonte fijado de antemano.
:::

- **Simulación histórica:** sin supuestos explícitos sobre la distribución de los rendimientos
- Es no paramétrica: usa los datos pasados para hacer inferencias sobre el futuro

???
La definición es la de RiskMetrics, el documento de J.P. Morgan y Reuters, en palabras del capítulo. Ejemplo conductor: exportó café y va a recibir 120 000 dólares que luego pasará a pesos.

Transición: con una sola posición, son tres pasos.

## Con una posición en dólares, el VaR es un cuantil por el monto y por la TRM {fuente="Capítulo 6, §6"}

$$\mathrm{VaR}_{\alpha} = -\,\hat q_{1-\alpha}(r_1, \dots, r_n)\cdot \text{monto}_{\text{USD}} \cdot \text{TRM}_{\text{última}}$$

1. Los rendimientos de la TRM en un rango: `SerieTRM.rendimientos()`
2. Su cuantil empírico de orden \(1-\alpha\); con \(\alpha = 0{,}95\), el del 5 %
3. A pesos, con el monto y la última TRM del rango

???
El signo menos convierte un rendimiento negativo en una pérdida positiva. El horizonte es el paso de una observación a la siguiente, que no siempre es un día: la del viernes rige hasta el lunes. Ese detalle vuelve en el capítulo 7.

Transición: ¿cómo se calcula ese cuantil con pocos datos?

## Con 16 datos, el cuantil del 5 % cae entre el peor y el segundo peor día {fuente="NumPy Developers (s. f.), «method» y «Notes»; capítulo 6, §6: demo_cuantil.py"}

```python demo_cuantil.py
r = np.sort(serie.rendimientos())
h = (len(r) - 1) * 0.05
a, b = r[int(h)], r[int(h) + 1]
print(f"a mano:      {a + (h - int(h)) * (b - a):.6f}")
print(f"np.quantile: {np.quantile(r, 0.05):.6f}")
#> 16 rendimientos; los tres peores: ['-3.6473%', '-0.4451%', '-0.2156%']
#> posición (n - 1) · 0,05 = 0.75: entre el peor (0) y el segundo (1)
#> a mano:      -0.012456
#> np.quantile: -0.012456
```

???
Se quitaron los `import`, la construcción de la serie de noviembre, dos `print` que producen las dos primeras líneas de la salida y un comentario. El método por defecto, `'linear'`, es el 7 de la lista de Hyndman y Fan: interpola en la posición q(n − 1). Posición 0,75: tres cuartos del camino entre el peor (−3,65 %) y el segundo (−0,45 %). Un solo día pesa muchísimo.

Transición: mirar las dos muestras.

## El peor día es el mismo en las dos muestras; lo que cambia es cuánto pesa {.plena fuente="Capítulo 6, figura 3: datos_figura.py; Superintendencia Financiera de Colombia (2017), conjunto 32sa-8pi3"}

![Rendimientos de la TRM; las líneas punteadas son el cuantil del 5 %](recursos/m6/rendimientos.json){alto=430}

???
213 rendimientos de enero a noviembre de 2026 y 16 de noviembre. Cuantil del 5 %: −1,38 % con la muestra larga y −1,25 % con la corta. El mínimo de las dos es −3,65 %, el 28 de noviembre. La muestra larga está en `tests/datos/trm_2026.json`, y sus últimas 17 filas son las de noviembre.

Transición: en pesos.

## En pesos, el orden de las dos muestras se invierte entre el 95 % y el 99 % {fuente="Capítulo 6, §6: ejecución de demo_var.py, 120 000 USD y última TRM 3 498,46"}

| Muestra | Rendimientos | VaR 95 % (COP) | VaR 99 % (COP) |
|---|---|---|---|
| Noviembre | 16 | 5 229 287,13 | 13 295 444,04 |
| Enero a noviembre | 213 | 5 787 846,92 | 9 479 591,39 |

`nivel` llega como `Annotated[float, Query(gt=0.5, lt=1)] = 0.95`: un 1,2 recibe **422** antes de que la función corra.

???
La ruta es `GET /exposiciones/{exposicion_id}/var?desde=…&hasta=…&nivel=…` y devuelve un `VaRHistorico`. Al 95 % la muestra corta da menos; al 99 %, mucho más.

Transición: entonces, ¿cuál se reporta?

## El VaR al 99 % da 13,3 o 9,5 millones según la muestra. ¿Cuál defendería? {.pregunta tipo=E8 fuente="Capítulo 6, §6: demo_var.py; J.P. Morgan y Reuters (1996), p. 27"}

- La de noviembre, porque es la más reciente y la más prudente
- La de enero a noviembre, y diciendo con cuántos datos sale
- Cualquiera de las dos: el VaR no depende del tamaño de la muestra
- El promedio de las dos, para no favorecer ninguna de las muestras

::: respuesta
**La de enero a noviembre, y diciendo con cuántos datos sale.** Con 16, el 99 % es casi el peor día. Por eso la respuesta devuelve `n_rendimientos`.
:::

???
Con 16 rendimientos, el cuantil del 99 % está en la posición 0,15: prácticamente el peor día. RiskMetrics habla de ventanas que suelen ir de 6 meses a 2 años; noviembre es solo un mes. Ninguna cifra es «la verdadera»: es una estimación.

Transición: ahora la ruta la escriben ustedes.

## El reto: escriba de nuevo la ruta del VaR y demuestre que da lo mismo {fuente="Capítulo 6, §6: el reto"}

::: flujo
1. **Borrar** — `var_historico` y `tests/test_var.py`
2. **Escribir** — `RangoFechas`, `nivel` con límites, 404 y 502 en `responses=`
3. **Probar** — las dos muestras, los 422 de `nivel` y el 404
4. **Contrato** — sus códigos en `tests/test_contrato.py`
:::

**Entrega:** el enlace a su copia de `trm-api`, con un commit por paso.

???
Parte de `trm-api` en `cap-06`. Está bien si da 5229287.13 y 13295444.04 con noviembre, y 5787846.92 y 9479591.39 con enero a noviembre; si `nivel` igual a 1.2, 0.5 o «alto» da 422; un `id` inexistente, 404; un rango con una sola observación, 422; y si `python -m pytest` pasa con el Wi-Fi apagado. Al terminar, comparar con el código de la etiqueta.

Transición: lo mismo, en su proyecto.

# El trabajo autónomo {seccion=autonomo}

> ¿Su `/docs` dice lo mismo que su README?

???
Unos 6 minutos.

## Lo que `trm-api` hizo hoy, su proyecto lo hace en el trabajo autónomo {fuente="Capítulo 6, §7"}

::: flujo
1. **Repartir** — un router por recurso, con `prefix` y `tags`
2. **Compartir** — en un módulo que las pruebas puedan cambiar
3. **Declarar** — retorno, `status_code`, docstring
4. **Errores** — cada uno, en `responses=`
5. **Probar** — cada error y el contrato
6. **Actualizar** — el README, igual a `/docs`
:::

::: warn Condición de entrada: trabajo propio
Un dominio o un código que coincida con `trm-api` o con el de otro estudiante no se califica.
:::

???
Esos casos se remiten al procedimiento de integridad académica; lo mismo vale para el código generado con IA sin declarar, según la política del curso. La fecha y el peso los fija el docente en la plataforma.

Transición: cómo se califica.

## Los errores documentados y las pruebas pesan la mitad de la nota {fuente="Capítulo 6, §7: rúbrica"}

| Criterio | % | Logrado |
|---|---|---|
| Organización en routers | 20 | Un router por recurso; `app.py` solo incluye |
| El contrato en la firma | 20 | Tipo de retorno, `status_code` y docstring |
| Errores documentados | 25 | Cada código en `/docs`, con el modelo real |
| Pruebas | 25 | Sin red: una por error y una del contrato |
| README | 10 | Coincide con `/docs` y dice cómo levantar |

???
La rúbrica completa, con los niveles «En proceso» y «No logrado», está en la sección 7. Un caso que baja a «En proceso»: compartir con `from … import`.

Transición: volver a la pregunta del principio.

## Lo que se lleva hoy {.cierre}

- El contrato dice la verdad cuando se **declara en el código**: retorno, `status_code` y `responses=`
- `responses=` documenta; las **pruebas** comprueban que sea cierto
- Para crecer: un router por recurso, y lo compartido se lee como `servicio.fuente`
- Cada situación tiene su código: 201, 204, 404, 409, 422, 502
- Una cifra de riesgo se reporta con su número de datos

???
Volver a las propuestas del principio. Escribirlo mejor en el README no basta: el README se desactualiza, y `/docs` sale de la declaración. Puente al capítulo 7: el `nivel` y el `monto_usd` ya rechazan lo absurdo, pero solo con límites fijos; falta validar con criterio estadístico.
