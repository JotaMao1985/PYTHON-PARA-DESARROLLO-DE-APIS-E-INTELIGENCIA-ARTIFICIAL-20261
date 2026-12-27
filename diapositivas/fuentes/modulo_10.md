---
modulo: ../../10_Python_para_APIS_IA_Testing_y_Reproducibilidad.html
agenda: si
duracion: 90
lema: Una prueba que nunca ha fallado no ha demostrado nada todavía.
---

<!--
  Semana 10 · Testing y reproducibilidad. Hecha el 2026-12-21 sobre el capítulo publicado
  (trm-api en la etiqueta cap-10). 90 minutos de exposición; la práctica, con el tiempo restante
  de la sesión de 4 horas.

  El arco:
  · La pregunta: ¿sus pruebas detectarían un error? (el gancho del capítulo, en usted).
  · Lo que hace falta: saber qué pruebas hay y cuánto cuestan (2), que pytest no perdone (3),
    controlar lo que viene de afuera (4), provocar cada respuesta declarada (5), sembrar errores
    y ver si la suite los nota (6), reconocer pruebas en verde que no sirven (7), buscar casos
    que no se le ocurrieron a nadie (8) y que el resultado se repita en otra máquina (9).
  · La respuesta, en el cierre: que pasen no lo dice; se sabe cambiando el código a propósito
    y comparando contra un valor guardado.

  Quedan en el material: las cifras 70/20/10 como reparto (van en notas), los guiones de las
  demostraciones (comun.py, niveles.py, modos.py, demo_*.py, desde_cero.py), conftest.py
  completo y la base migrada con tmp_path (§4), el emparejamiento de dobles (§4), las pruebas
  asíncronas y el lifespan (§4), --hypothesis-show-statistics (§8), pip-compile con hashes (§9,
  solo la cuenta de paquetes) y el ejercicio de ordenar «Desde cero» (§9). Tampoco van los ids de
  parametrize (§3), la traza de los cinco mutantes como ejercicio (§6) ni el cuestionario de la
  síntesis (§11).
-->

## ¿Sus pruebas detectarían un error? {.gancho etiqueta="La pregunta de hoy" fuente="Capítulo 10, §1 y §6: trm-api en cap-09 y cap-10"}

`trm-api` llegó al capítulo 9 con 108 pruebas en verde que ejecutan el 99 % de sus líneas. Con cuatro errores sembrados de a uno, seguía en verde.

???
Unos 2 minutos. Leer el dato y dejar la pregunta abierta. Pedir al grupo una forma de saberlo y anotar las respuestas en el tablero: «subir la cobertura», «escribir más pruebas», «correrlas dos veces». El cierre vuelve a ellas.

Transición: antes de juzgar las pruebas, mirar cuáles hay.

# La suite que ya tiene {seccion=suite}

> ¿Una suite de pruebas tiene que tener forma de pirámide?

???
Unos 7 minutos.

Transición: primero, de dónde sale la pirámide.

## La pirámide supone que las pruebas amplias son lentas y frágiles {fuente="Fowler (2012), «Test Pyramid»; Vocke (2018), «The Test Pyramid»"}

- Muchas más pruebas **unitarias**, de bajo nivel, que pruebas amplias que recorren la aplicación desde la interfaz
- Pruebas de distinta granularidad, y menos cuanto más alto es el nivel
- Si las pruebas de alto nivel son rápidas, confiables y baratas de cambiar, las de bajo nivel no hacen falta

> La pregunta no es si la suite tiene forma de pirámide, sino cuánto cuesta cada nivel.

???
La descripción más conocida es la de Mike Cohn, de 2009. Como primera aproximación, Google suele sugerir 70 % unitarias, 20 % de integración y 10 % de punta a punta, y aclara que la mezcla cambia en cada equipo (Wacker, 2015). La excepción de la tercera viñeta es de Fowler.

Transición: ahora, la suite de `trm-api`, medida.

## `trm-api` no tiene forma de pirámide: hay más integración que unitarias {fuente="Capítulo 10, figura 1: demo_suite.py sobre trm-api en cap-10"}

![Las 142 pruebas de cap-10 por nivel, y lo que tarda cada nivel](recursos/m10/suite-1.svg){alto=440}

???
Ninguna de integración usa red ni servidor. Las 73 que llaman a la app lo hacen con TestClient, en el mismo proceso y con una base en memoria; las 6 de base_migrada, con un archivo temporal. La suite entera tarda menos de un segundo. El nivel lo decide lo que la prueba pide: base_migrada, cliente o nada. Las de punta a punta tendrán sentido cuando haya un servicio desplegado (capítulo 12). El componente «SuitePorNivel» del material deja explorarlo.

Transición: alguien propone «arreglar» la forma.

## Proponen volver unitarias 40 pruebas de integración «para tener pirámide». ¿Qué responde? {.pregunta tipo=E7 fuente="Capítulo 10, §2: demo_suite.py"}

- Que sí: el reparto 70/20/10 es la forma correcta de cualquier suite
- Que la forma no es la meta: estas pruebas de integración son rápidas y estables
- Que no se puede: una prueba con TestClient no se puede escribir como unitaria
- Que sí, porque las pruebas de integración son las que vuelven inestable una suite

::: respuesta
**Que la forma no es la meta.** Aquí las 73 que llaman a la app tardan menos de medio segundo y no dependen de la red.
:::

???
Es el ejercicio E7 de la sección 2: un compañero mira la figura 1 y propone el cambio. Pedir que voten antes de revelar. La pirámide se apoya en que las pruebas amplias son lentas y frágiles, y aquí no lo son.

Transición: si la forma no es la meta, ¿qué se le exige a la suite? Empezar por que pytest no perdone.

# pytest en orden {seccion=orden}

> ¿Qué pasa con la suite si un marcador está mal escrito?

???
Unos 9 minutos.

Transición: la configuración vive en un solo archivo.

## La configuración de pytest va en `pyproject.toml`, con `strict` {fuente="pytest (s. f.-a), «strict»; pytest (s. f.-d), «Using pytest’s strict mode»"}

```toml pyproject.toml (pytest) {resaltar=4}
[tool.pytest.ini_options]
pythonpath = ["src"]
testpaths = ["tests"]
strict = true
addopts = ["-ra"]
markers = [ … ]
```

`strict`, de pytest 9.0, enciende cuatro opciones estrictas que vienen apagadas: conviene usarlo con la versión de pytest fijada, o si se quieren adoptar las opciones nuevas apenas lleguen.

???
Se quitó el comentario de strict y la lista de markers, que declara uno: migraciones, las pruebas sobre una base migrada con Alembic. testpaths dice dónde buscar; pythonpath pone src/ en la ruta de importación, por eso las pruebas escriben import app. -ra agrega al resumen lo saltado y las xfail, no solo los fallos. strict enciende strict_config, strict_markers, strict_parametrization_ids y strict_xfail; como las opciones estrictas futuras también quedarían encendidas, trm-api fija pytest==9.2.0.

Transición: ver qué cambia con dos archivos hechos para fallar.

## Con `strict`, un marcador mal escrito y una `xfail` que pasa ponen la suite en rojo {fuente="Capítulo 10, §3: demo_strict.py; pytest (s. f.-h), «strict parameter»"}

```shell Marcador sin declarar
$ python -m pytest -q tests/test_zz_strict.py
#> ERROR tests/test_zz_strict.py -
#>   Failed: 'lento' not found in `markers` config...
#> 1 error in 0.10s
```

```shell Una xfail que ya no falla
$ python -m pytest -q tests/test_zz_strict.py
#> FAILED tests/test_zz_strict.py::test_que_ya_no_falla
#>   - [XPASS(strict)] se esp...
#> 1 failed in 0.05s
```

> Sin `strict`, lo primero es solo una advertencia y lo segundo no hace fallar nada.

???
Una xfail que empieza a pasar avisa de dos cosas posibles: se arregló algo y hay que quitar la marca, o la prueba ya no prueba nada. Los marcadores declarados además sirven para elegir: -m "not migraciones" corre 136 pruebas y deja fuera las 6 que crean una base con Alembic.

Transición: otra forma de perdonar de más, esta vez con los números.

## Sin más argumentos, ¿pasa `1386703 == pytest.approx(1386704.03)`? {.pregunta tipo=E2}

El VaR de noviembre al 90 % es 1 386 704,03 pesos.

- Sí: por defecto tolera una parte en un millón, cerca de 1,39 pesos aquí
- No: approx solo perdona los errores de redondeo en el último decimal del número
- No: approx tolera 1e-12 en valor absoluto y nada más
- Depende de la máquina: approx usa el épsilon del procesador

::: respuesta
**Sí: por defecto tolera una parte en un millón.** 1 386 704,03 × 0,000001 ≈ 1,39. Un peso de diferencia queda dentro, y también el VaR redondeado a pesos enteros.
:::

???
Es la pregunta E2 de la sección 3: un VaR equivocado en un peso. La otra tolerancia por defecto es 1e-12 en valor absoluto, y basta con cumplir una de las dos.

Transición: la corrección cabe en un argumento.

## Desde `cap-10`, el VaR se compara al centavo, como lo redondea la ruta {fuente="pytest (s. f.-a), «pytest.approx»"}

```python tests/test_var.py {resaltar=7}
def test_noviembre_al_90(cliente):
    cliente.post("/exposiciones", json=EXPORTACION)
    r = cliente.get("/exposiciones/1/var",
                    params={**NOVIEMBRE, "nivel": 0.9})
    assert r.status_code == 200
    …
    assert r.json()["var_cop"] == pytest.approx(1386704.03, abs=0.005)
```

Si se pasa solo `abs`, la tolerancia relativa deja de contar.

???
Se quitó la comprobación del método (histórico, nivel 0,9, 16 rendimientos), se partió la consulta en dos líneas y se quitó el comentario final. La regla: la tolerancia sale de cómo redondea la ruta, no del valor por defecto.

Transición: la prueba pide «cliente». ¿Qué le entrega esa palabra?

# Fixtures y dobles {seccion=fixtures}

> Las pruebas no pueden depender de datos.gov.co, del reloj ni de su `.env`. ¿Con qué se reemplazan?

???
Unos 13 minutos. Una fixture es una función que prepara algo para una prueba; la prueba la pide nombrándola entre sus parámetros. Puede pedir otras, y en una misma prueba corre una sola vez.

Transición: la fixture que más se usa.

## La fixture `cliente` cambia lo que viene de afuera y deja las rutas como están {fuente="Capítulo 10, §4: tests/conftest.py; pytest (s. f.-g), «Fixtures can request other fixtures»"}

```python tests/conftest.py {resaltar=3-5,11}
@pytest.fixture
def cliente(sustituir, motor_de_prueba):
    sustituir(get_settings, Settings(_env_file=None))
    sustituir(get_fuente, FuenteMuestra(NOVIEMBRE))
    sustituir(hoy, date(2026, 11, 30))

    def db_de_prueba():
        with Session(motor_de_prueba) as sesion:
            yield sesion

    modulo.app.dependency_overrides[get_db] = db_de_prueba
    return TestClient(modulo.app)
```

???
Se quitaron los dos comentarios. sustituir es otra fixture: cambia una dependencia con app.dependency_overrides y al terminar lo restaura todo. TestClient va sin «with» a propósito: así no corre el lifespan, que exigiría una base migrada. Todas las fixtures tienen alcance function: con la suite en menos de un segundo, compartir una base no ahorraría nada y dejaría que una prueba viera lo de otra.

Transición: en una tabla, qué reemplaza cada doble.

## Cada cosa que entra de afuera tiene un doble que la prueba controla {fuente="Capítulo 10, figura 3: a partir de tests/conftest.py (trm-api, cap-10)"}

| En el servicio | En la prueba |
|---|---|
| Un cliente HTTP, por la red, a uvicorn | `TestClient`, en el mismo proceso |
| `Settings()` con el `.env` | `Settings(_env_file=None)` |
| `FuenteDatosGov` (datos.gov.co) | `FuenteMuestra`, `FuenteContada` o `FuenteCaida` |
| `date.today()` | El 30 de noviembre de 2026, siempre |
| `trm.db`, migrada con Alembic | Base en memoria con `StaticPool` |
| La red, abierta | `sin_red`: salir por las vías habituales falla |

???
Es la figura 3 del material; el componente «DoblesDeLaPrueba» y el emparejamiento de la sección 4 sirven para repasarla. En las pruebas basta create_all para crear el esquema; el servicio lo crea con Alembic. StaticPool hace que todas las conexiones usen la misma base en memoria.

Transición: dos fixtures que sustituyen lo mismo. ¿Cuál gana?

## ¿Qué queda en `fuente_suelta.pedidos` en cada prueba? {.pregunta tipo=E2 columnas=1:1}

```python tests/test_zz_orden.py
@pytest.fixture
def fuente_suelta(sustituir):
    fuente = FuenteContada(NOVIEMBRE)
    sustituir(get_fuente, fuente)
    return fuente

def test_primero_la_fuente(fuente_suelta, cliente):
    cliente.get("/trm", params=RANGO)
def test_primero_el_cliente(cliente, fuente_suelta):
    cliente.get("/trm", params=RANGO)
```

|||

- El rango pedido en las dos, porque las dos piden la misma fuente
- Una lista vacía en las dos: TestClient nunca usa una fuente sustituida
- Un error de pytest: dos fixtures no pueden sustituir la misma dependencia en una prueba
- Vacía la primera, con el rango la segunda: cliente sustituyó la fuente después

::: respuesta
**Vacía la primera, con el rango la segunda.** En la primera, `cliente` se crea después y vuelve a poner `FuenteMuestra`.
:::

???
Es la pregunta E2 de la sección 4. Cada prueba hace un GET /trm con el rango del 1 al 20 de noviembre y después muestra los pedidos con un print que se quitó del recorte. Las dos pruebas pasan, porque ninguna comprueba lo que cuenta la fuente: ahí está el peligro.

Transición: ¿cómo se fija el orden sin depender de cómo se escribieron los parámetros?

## `fuente_contada` pide `cliente` aunque no lo use: así fija el orden {fuente="Capítulo 10, §4: demo_orden.py"}

```python tests/conftest.py {resaltar=10-11}
class FuenteContada(FuenteMuestra):
    def __init__(self, ruta):
        super().__init__(ruta)
        self.pedidos: list[tuple[date, date]] = []

    def pedir(self, desde, hasta):
        self.pedidos.append((desde, hasta))
        return super().pedir(desde, hasta)
…
@pytest.fixture
def fuente_contada(cliente, sustituir):
    fuente = FuenteContada(NOVIEMBRE)
    sustituir(get_fuente, fuente)
    return fuente
```

> Una fixture se crea después de las que pide: pytest siempre respeta esa dependencia.

???
Se quitaron las docstrings. La fuente que cuenta vivía en test_persistencia.py en el capítulo 9; en cap-10 pasó a conftest.py para que la usen todos los archivos.

Transición: falta un doble que ninguna prueba tiene que pedir.

## `sin_red` corre en toda prueba: salir a la red por las vías habituales la hace fallar {fuente="pytest (s. f.-g), «Autouse fixtures»; capítulo 10, §4: demo_sin_red.py"}

```python tests/conftest.py {resaltar=1,11-12}
@pytest.fixture(autouse=True)
def sin_red(monkeypatch):
    buscar, conectar = socket.getaddrinfo, socket.socket.connect

    def buscar_solo_local(host, *args, **kwargs):
        if host not in LOCALES:
            raise RuntimeError(f"una prueba intentó salir a la red: {host}")
        return buscar(host, *args, **kwargs)
    …

    monkeypatch.setattr(socket, "getaddrinfo", buscar_solo_local)
    monkeypatch.setattr(socket.socket, "connect", conectar_solo_local)
```

Una prueba que pide la TRM de verdad falla y dice adónde quiso ir: `www.datos.gov.co`.

???
Se quitó la docstring y la función conectar_solo_local, que hace lo mismo al conectar. autouse=True: todas las pruebas la piden sin nombrarla. Las direcciones locales pasan. Garantiza menos que «ninguna conexión»: solo parchea getaddrinfo y socket.connect. La documentación de pytest advierte que parchear la biblioteca estándar puede romper a pytest; sin_red se aparta del consejo a propósito y la suite entera corre con ella. tests/test_sin_red.py comprueba que la guarda funciona con FuenteDatosGov.

Transición: con los dobles listos, ¿se probó todo lo que la API promete?

# Cada modo de fallo {seccion=modos}

> La API declara lo que puede responder. ¿Alguna prueba provoca cada una de esas respuestas?

???
Unos 9 minutos. Desde el capítulo 6 cada ruta declara status_code y responses=, y eso llega a /openapi.json.

Transición: se puede contar.

## Respuestas declaradas que ninguna prueba de `cap-09` provocaba {.dato cifra="10 de 34" fuente="Capítulo 10, §5: demo_modos.py sobre cap-09 y cap-10"}

El 502 de cuatro rutas, el 422 de un id que no es entero y dos fallos sueltos. Con las pruebas de `cap-10`: cero.

???
El plugin modos.py anota el código de cada respuesta que recibe TestClient y lo cruza con el esquema. Solo GET /trm probaba la fuente caída; las otras tres rutas de la TRM y el VaR podían responder 500 en vez de 502 sin que nadie lo notara. Los sueltos: /trm/revision sin hasta y el PUT de una exposición que no existe. Que salgan las 34 es una regla de trm-api, no de pytest ni de FastAPI.

Transición: el 502 es el difícil de provocar.

## Solo logra provocar su 502 desconectando el Wi-Fi. ¿Qué hace? {.pregunta tipo=E8}

Su proyecto declara un 502 para cuando su fuente externa no responde.

- Sustituir la fuente, con `dependency_overrides`, por una que lance el error
- Quitar el 502 de `responses=`, porque una respuesta que no se puede probar no se declara
- Marcar la prueba con `xfail`, porque depende de la red y a veces fallará
- Probarlo a mano una vez y dejar la prueba sin escribir

::: respuesta
**Sustituir la fuente por una que lance el error.** La prueba comprueba el 502 sin tocar la red, y corre igual en cualquier máquina y en la CI.
:::

???
Es la pregunta E8 de la sección 5, sobre el proyecto de cada uno.

Transición: así quedó en `trm-api`.

## Una fuente que siempre falla permite probar el 502 de cuatro rutas {columnas=1:1 fuente="Capítulo 10, §5: tests/conftest.py y tests/test_modos_de_fallo.py"}

```python tests/conftest.py {resaltar=3-4}
class FuenteCaida(FuenteTRM):
    def pedir(self, desde, hasta):
        raise requests.ConnectionError(
            "sin red")

@pytest.fixture
def fuente_caida(cliente, sustituir):
    sustituir(get_fuente,
              FuenteCaida())
```

|||

```python tests/test_modos_de_fallo.py
def test_si_la_fuente_no_responde_es_502(
        cliente, fuente_caida,
        ruta, params):
    cliente.post("/exposiciones",
                 json=EXPOSICION)
    assert cliente.get(
        ruta, params=params
    ).status_code == 502
```

???
Se partieron líneas y se quitaron las docstrings. Sobre la prueba va un parametrize con cuatro rutas: /trm/ultima, /trm/rendimientos, /trm/revision y /exposiciones/1/var, cada una con su id. fuente_caida pide cliente por la misma razón que fuente_contada.

Transición: hay un fallo que se declara de una forma y puede responder de otra.

## Si falta la clave, el código depende de cómo declare la cabecera: 422 o 401 {fuente="Capítulo 10, §5: demo_cabecera.py"}

| La cabecera se declara | Sin cabecera | Con otra clave | Con la correcta |
|---|---|---|---|
| Obligatoria: `str` | **422** | 401 | 201 |
| Opcional: `str \| None = None` | **401** | 401 | 201 |

> Las dos son defendibles; lo que no se puede es declarar una y probar la otra.

???
Con la cabecera obligatoria, FastAPI responde 422 antes de llamar a la función: es un parámetro que no llegó. Preguntar en el grupo qué probaría su suite: una prueba que solo manda la clave correcta no prueba ninguno de los dos fallos.

Transición: ya salen las 34 respuestas. ¿Eso prueba que la suite detecta errores?

# ¿Detectan errores sus pruebas? {seccion=detectan}

> La suite ejecuta el 99 % de las líneas. ¿Qué dice eso sobre lo que comprueba?

???
Unos 19 minutos: es el centro de la clase.

Transición: empezar por lo que mide la cobertura.

## La cobertura anota qué líneas y qué ramas se ejecutaron {fuente="Batchelder (s. f.-b), «Coverage.py»; capítulo 10, §6: demo_cobertura.py"}

```shell cap-10
$ python -m pytest -q --cov=src --cov-branch --cov-report=term-missing
#> Name               Stmts  Miss Branch BrPart  Cover   Missing
#> src/db/precarga.py    21     5      4      1    76%   30-35
#> src/db/sesion.py      12     0      2      1    93%   10->14
#> src/dependencias.py   45     1      0      0    98%   48
#> TOTAL                479     6     56      2    99%
```

- `--cov-branch` mide las ramas; `term-missing` lista lo que falta
- `coverage.py` observa el programa mientras corre

???
Salida compactada: se quitaron las líneas de guiones y se juntaron columnas. Solo se muestran los archivos que no están al 100 %; por eso las filas no suman el TOTAL. Lo que falta: el bloque __main__ de precarga.py (líneas 30 a 35), el cuerpo de hoy(), que las pruebas siempre sustituyen, y una rama de sesion.py que se discute en la siguiente.

Transición: la columna Missing tiene una notación rara.

## ¿Qué quiere decir `10->14` en `src/db/sesion.py`? {.pregunta tipo=E7}

10: `if motor.dialect.name == "sqlite":` · 14: `return motor`

- Que las líneas 10 a 14 nunca se ejecutaron en ninguna prueba
- Que la línea 10 lanzó una excepción y la ejecución saltó directo a la línea 14
- Que ninguna prueba saltó de la 10 a la 14: el if siempre fue verdadero
- Que hay cuatro líneas sin pruebas, de la 11 a la 14

::: respuesta
**Ninguna prueba saltó de la 10 a la 14.** Todas usan SQLite: el `if` nunca fue falso.
:::

???
Es la pregunta E7 de la sección 6. Desde la 10 se puede ir a la 11 (el motor es SQLite) o a la 14 (no lo es). El salto a la 14 ocurrirá con PostgreSQL, en el capítulo 12.

Transición: lo que falta no es grave. Lo que sorprende es otra cosa.

## Se agregaron 34 pruebas y la cobertura no cambió {.dato cifra="99 % → 99 %" fuente="Capítulo 10, §6: demo_cobertura.py, cap-09 frente a cap-10"}

Las mismas líneas sin cubrir en las dos. Entonces, ¿qué agregaron esas 34?

???
Ponerle una prueba a cada línea no es el punto. Un artículo sobre pruebas de mutación en Google dice que la cobertura sola es insuficiente y puede dar una falsa sensación de eficacia, en particular cuando una sentencia se ejecuta y nadie comprueba su resultado (Petrović et al., 2022).

Transición: hace falta una medida que mire el resultado.

## Un mutante es un error sembrado a propósito: la suite debe ponerse en rojo {fuente="Petrović et al. (2022), «1 Introduction»; capítulo 10, §6: scripts/mutantes.py"}

```python scripts/mutantes.py (3 de las 15 mutaciones)
    ("src/routers/exposiciones.py", "round(-cuantil * exposicion",
     "round(cuantil * exposicion", "el signo del VaR"),
    ("src/routers/exposiciones.py", "trm = observaciones[-1]",
     "trm = observaciones[0]",
     "la TRM de apertura en vez de la de cierre"),
    ("src/serie.py", "statistics.stdev(r[i - ventana:i])",
     "statistics.pstdev(r[i - ventana:i])",
     "la desviación poblacional (n en vez de n - 1)"),
```

- Si alguna prueba falla, el mutante **muere**
- Si todo sigue en verde, **vive**: nada mira eso

???
Son tres líneas de la lista MUTANTES, partidas para que quepan: archivo, texto original, texto mutado y qué error imita. Las 15 están en la sección 6. El guion cambia una línea, corre la suite con -x y devuelve el archivo a como estaba aunque algo falle. Cada mutación imita un error de verdad.

Transición: antes de ver los resultados, predecir uno.

## Cambian `statistics.stdev` por `statistics.pstdev`. ¿Qué prueba lo nota? {.pregunta tipo=E4 columnas=1:1}

```python A: ya estaba en cap-09
v = noviembre.volatilidad(5)
assert len(v) == 12
assert all(x > 0 for x in v)
with pytest.raises(ValueError):
    noviembre.volatilidad(1)
```

```python B: nueva en cap-10
r = serie.rendimientos(logaritmicos=True)
assert serie.volatilidad(2) == [
    pytest.approx(statistics.stdev(r))]
assert serie.volatilidad(2) != [
    pytest.approx(statistics.pstdev(r))]
```

|||

- Las dos fallan, porque las dos llaman a volatilidad
- La A falla y la B sigue en verde, porque B usa approx
- Ninguna falla: con ventanas tan cortas las dos desviaciones son casi iguales
- La A sigue en verde y la B falla

::: respuesta
**La A sigue en verde y la B falla.** A mira cuántos valores salen y su signo; B calcula aparte la desviación muestral.
:::

???
Es el comparador E4 de la sección 6. De A se muestra el cuerpo; de B, las dos comprobaciones finales: antes arma una serie de tres valores. A ejecuta todas las líneas de volatilidad: para la cobertura no hay diferencia entre las dos.

Transición: ahora sí, los quince mutantes sobre las dos suites.

## La cobertura no vio la mejora; las mutaciones y las respuestas, sí {fuente="Capítulo 10, figura 2: demo_cobertura.py, demo_mutantes.py y demo_modos.py"}

![Tres medidas de la suite, en cap-09 y en cap-10](recursos/m10/detectan-1.svg){alto=450}

???
Es la figura 2. Son 15 mutaciones: una es equivalente y no cuenta, por eso la barra va sobre 14. El código de src/ es el mismo en las dos etiquetas: solo cambiaron las pruebas. El componente «CoberturaFrenteAMutantes» del material deja explorarlo.

Transición: ¿cuáles vivían y quién los mató?

## Cuatro mutantes vivían en `cap-09`; en `cap-10` cada uno tiene quien lo mate {fuente="Capítulo 10, §6: demo_mutantes.py"}

| Mutante que vivía | Prueba de `cap-10` que lo mata |
|---|---|
| VaR redondeado a pesos | `test_noviembre_al_90` |
| `pstdev` (n en vez de n − 1) | `test_la_volatilidad_es_la_desviacion_muestral` |
| Caché guarda lo que llega a hoy | `test_lo_que_llego_a_hoy_se_vuelve_a_pedir_al_dia_siguiente` |
| Rango solapado cuenta como cubierto | `test_un_rango_que_solo_se_solapa_no_sale_de_la_cache` |

Un quinto, «la caché sirve el día de hoy», vive en las dos: es **equivalente**.

???
El equivalente cambia hasta < hoy por hasta <= hoy. La caché solo guarda rangos que terminaron antes del día en que se pidieron, así que ningún rango guardado llega hasta hoy (mientras el día no retroceda): el cambio no altera nada observable y ninguna prueba puede matarlo. En general no se detectan de forma automática; mutantes.py los anota a mano, con la razón. La traza de la sección 6 sirve de práctica.

Transición: la regla que deja esta sección.

## La cobertura dice qué se ejecutó, no qué se comprobó {.idea icono=fa-magnifying-glass}

???
Dejarla unos segundos. Las cuatro mutaciones que vivían caen en líneas que la suite ejecuta.

Transición: hay pruebas en verde que se ven bien y no sirven.

# Tres defectos que pasan en verde {seccion=defectos}

> ¿Puede una prueba pasar siempre y no probar nada?

???
Unos 8 minutos. Son las tres clases de la Parte D del Taller del Corte II: no puede fallar, no prueba lo que dice, unas veces pasa y otras no. Cada defecto se demuestra, no solo se nombra.

Transición: las dos primeras, sobre `trm-api`.

## Estas dos pruebas pasan, y ninguna comprueba lo que promete su nombre {fuente="Capítulo 10, §7: demo_defectos.py"}

```python No puede fallar {resaltar=3}
def test_el_var_es_reproducible(cliente):
    …
    assert primero == segundo
```

```python No prueba lo que dice {resaltar=4-6}
def test_el_var_usa_la_trm_de_cierre(cliente):
    """El VaR en pesos usa la TRM del último día de la muestra."""
    …
    assert cliente.get("/exposiciones/1/var",
                       params=NOVIEMBRE_AL_90
                       ).json()["var_cop"] > 0
```

- La primera compara dos cálculos del mismo código: un error saldría igual en los dos
- La segunda solo mira el signo: con la TRM de apertura sigue en verde

???
primero y segundo son dos GET del mismo VaR. Con el cuantil del otro lado, la primera sigue en verde (el VaR sale negativo dos veces, igual); la segunda falla, pero por el signo, que es lo único que mira. Lo que sí detecta es comparar contra un valor guardado, como test_noviembre_al_90: con la TRM de apertura falla con 1261659,44.

Transición: la tercera clase es más traicionera.

## Con la suite pasa; con `-k hay_un_calculo`, falla. ¿Qué causa el problema? {.pregunta tipo=E3 columnas=1:1}

```python
CALCULADOS = []

def test_calcula_el_var(cliente):
    cliente.post("/exposiciones", json=EXPORTACION)
    var = cliente.get("/exposiciones/1/var",
                      params=NOVIEMBRE_AL_90)
    CALCULADOS.append(var.json()["var_cop"])

def test_hay_un_calculo():
    assert len(CALCULADOS) == 1
```

|||

- Error de aserción: la longitud esperada debería ser 0 y no 1
- Estado compartido: una lista del módulo que una prueba llena y otra lee
- Error de fixture: `test_hay_un_calculo` debería pedir `cliente`
- Error de orden: pytest corre las pruebas de un archivo en orden alfabético

::: respuesta
**Estado compartido.** La segunda no calcula nada: solo lee lo que dejó la otra. Sola, la lista está vacía.
:::

???
Es el ejercicio de diagnóstico de la sección 7. El arreglo es que la prueba prepare lo suyo. Una prueba inestable depende de un estado que no se controla; si sus fallos no quieren decir nada, el equipo deja de creerles a las pruebas. Correr en orden aleatorio, con un plugin, ayuda a descubrirlas; una xfail sin strict como cuarentena permanente es peligrosa.

Transición: ahora les toca fabricar las tres.

## El reto: escriba una prueba defectuosa de cada clase y delátela {fuente="Capítulo 10, §7: reto «La Parte D en miniatura»"}

En una rama de su copia de `trm-api` (`cap-10`):

::: flujo
1. **Escribir** — Tres pruebas que pasen, una de cada clase, sobre otra ruta o función de `trm-api`
2. **Demostrar** — La mutación de una línea con la que sigue en verde, o el comando con el que falla
3. **Corregir** — Ahora debe fallar con esa misma mutación o ese mismo comando
4. **Resumir** — `DEFECTOS.md`: prueba, clase, demostración y corrección
:::

**Entregas:** el enlace a la rama, con un commit por prueba defectuosa y otro por su corrección.

???
Que no sean las de demo_defectos.py: sirven la caché, el historial o /trm/revision. Está bien si las tres pasan sobre el código correcto, cada corregida falla con su mutación o con su comando y pasa sin ella, las dos mutaciones las mata alguna prueba de la suite, ninguna prueba nueva sale a la red y la suite pasa dos veces seguidas.

Transición: hasta aquí, casos que usted escogió. ¿Y los que no se le ocurrieron?

# Propiedades con Hypothesis {seccion=propiedades}

> ¿Qué debe cumplirse con cualquier serie, no solo con la suya?

???
Unos 8 minutos. Una prueba con ejemplos dice «con estos datos sale esto»; una propiedad dice «con una amplia gama de datos de esta forma, esto se cumple».

Transición: tres propiedades de SerieTRM.

## Una propiedad describe los datos y lo que siempre debe cumplirse {fuente="MacIver y Hatfield-Dodds (2019), «Summary»; Hypothesis team (s. f.-b), «Write your first test»"}

```python tests/test_propiedades.py {resaltar=1,3}
valores = st.lists(st.decimals(min_value="1000", max_value="9999.99",
                               places=2), min_size=2, max_size=60)
@given(valores)
def test_hay_un_rendimiento_menos_que_observaciones(vals):
    assert len(serie_de(vals).rendimientos()) == len(vals) - 1
```

- `@given` recibe una **estrategia**: qué datos generar
- Por defecto prueba con 100 entradas (`max_examples`)
- Otras dos: los rendimientos encadenados dan el cambio total, y un corte no inventa fechas

???
Se partió la estrategia y se quitó una línea en blanco y el comentario. serie_de arma una observación por día, sin huecos. SerieTRM son funciones puras: no piden fixtures ni base. Ninguna propiedad dice cuánto vale un rendimiento: eso lo dicen las pruebas con ejemplos.

Transición: ¿y si la propiedad es falsa?

## «La volatilidad siempre es positiva» es falsa. ¿Qué serie reporta Hypothesis? {.pregunta tipo=E2}

Con listas de 3 a 60 valores entre 1000 y 9999,99.

- Tres valores iguales, el mínimo permitido: una serie sin cambios
- Una serie con un salto enorme, de 1000 a 9999,99, que desborda el cálculo
- La primera serie aleatoria que encontró, con decenas de valores distintos
- Ninguna: con 100 ejemplos aleatorios es muy improbable dar con el caso

::: respuesta
**Tres veces 1000,00.** Encuentra un caso que falla y lo reduce al más simple que sigue fallando. Lo que estaba mal era la propiedad: debe ser «mayor o igual que 0».
:::

???
Es la pregunta E2 de la sección 8, que corre con --hypothesis-seed=0 para que la salida se repita. Una serie constante tiene rendimientos cero y volatilidad cero. Una propiedad que falla también corrige lo que uno creía del código.

Transición: si genera casos al azar, ¿se puede repetir una corrida?

## Tres mecanismos vuelven repetible una prueba que genera casos al azar {fuente="Hypothesis team (s. f.-a), «database», «derandomize» y «seed»"}

::: tarjetas
### La base de ejemplos
Lo que falló se guarda en `.hypothesis/examples` y se vuelve a probar. Es estado de su máquina: va en `.gitignore`.

### `derandomize`
Siembra con un hash de la función. Apagado por defecto, salvo en la CI.

### Una semilla
`@seed` o `--hypothesis-seed`, que tiene prioridad sobre `derandomize`.
:::

???
Sin ninguno de los tres, Hypothesis genera casos distintos en cada corrida. Con derandomize, los mismos casos hasta que cambien Hypothesis, Python o la prueba.

Transición: repetir una prueba es poco. ¿Y repetir el VaR en otra máquina?

# Un resultado reproducible {seccion=reproducible}

> ¿Obtendría otra persona, en otra máquina y meses después, el mismo VaR al centavo?

???
Unos 12 minutos. Es la definición del capítulo: mismas entradas, mismo VaR al centavo.

Transición: tienen que coincidir cuatro cosas.

## Reproducible exige fijar cuatro capas, y cada una tiene su comprobación {fuente="Capítulo 10, §9: a partir de trm-api (cap-10)"}

| Capa | Qué se fija | Qué lo comprueba |
|---|---|---|
| Entorno | Python 3.14 y paquetes con `==` | `tests/test_entorno.py` |
| Datos | Muestras congeladas en `tests/datos/` | `sin_red` |
| Cálculo | VaR: 1 386 704,03 pesos | `test_noviembre_al_90` |
| Orden y estado | Cada prueba prepara lo suyo | Dos corridas y la huella de `trm.db` |

???
La cuarta capa se comprobó así: huella (hash) de trm.db, la suite dos veces, test_persistencia.py solo, y la huella sigue igual. Son dos condiciones del criterio B8 del Taller del Corte II: pasar dos veces seguidas y no cambiar la base de la aplicación.

Transición: la primera capa se comprueba sola.

## La suite avisa si lo instalado no es lo que fija `requirements.txt` {fuente="Capítulo 10, §9: demo_reproducible.py y pip-tools 7.7.0, ejecución del docente, 2026-12-14"}

```python tests/test_entorno.py {resaltar=2}
def test_lo_instalado_es_lo_fijado(paquete, fijada):
    assert version(paquete) == fijada
```

```shell Con numpy==2.5.4 pedido y 2.5.5 instalado
#> FAILED tests/test_entorno.py::test_lo_instalado_es_lo_fijado[numpy]
#>   - Asserti...
#> 1 failed, 15 passed in 0.08s
```

> Cubre los 15 paquetes nombrados; al instalarlos llegan otros 28 que ningún archivo fija.

???
El parametrize, encima, toma de requirements.txt cada par paquete y versión, con el nombre del paquete como id: por eso el fallo dice cuál. La prueba de Python exige 3.14. pip-compile, de pip-tools, resuelve el árbol completo (43 paquetes) y lo fija con hashes; trm-api lo adopta en el capítulo 11, con requirements.lock.

Transición: la tercera capa pide comparar contra algo. ¿Contra qué?

## Proponen probar su simulación corriéndola dos veces y comparando. ¿Qué responde? {.pregunta tipo=E8}

La simulación es de su proyecto y usa `np.random.default_rng(2026)`.

- Que está bien: con la semilla fija, el resultado es el mismo en cualquier máquina
- Que sobra la semilla: con default_rng NumPy ya da siempre la misma secuencia
- Que cambie default_rng por random.seed, que sí garantiza lo mismo entre versiones
- Que no prueba nada: hay que comparar contra un valor guardado, con NumPy fijado

::: respuesta
**Que no prueba nada.** Las dos corridas comparten código y semilla: coinciden aunque la simulación esté mal. Y NumPy no promete la misma secuencia en otra máquina.
:::

???
Es la pregunta E8 de la sección 9: quien lo propone es un compañero. Dejar que voten antes de revelar.

Transición: la regla.

## El resultado se compara contra un valor guardado, no contra otra corrida {.idea}

Calculado y revisado una vez, con la versión fijada y una tolerancia pequeña.

???
Une las secciones 7 y 9: la prueba que no puede fallar y la tercera capa de la reproducibilidad son la misma lección.

Transición: ¿y qué promete exactamente una semilla?

## Una semilla ayuda, pero no promete lo mismo en cualquier máquina o versión {fuente="Python Software Foundation (s. f.), «Notes on Reproducibility»; NumPy Developers (s. f.-a), «Compatibility policy»"}

- `random`: la misma semilla repite de una corrida a otra, mientras no corran varios hilos; entre versiones de Python se garantiza `random()`, con una manera de sembrar compatible
- NumPy promete la misma secuencia solo con el mismo generador, semilla, llamadas, compilación, entorno y máquina
- Su secuencia puede cambiar entre versiones

> La semilla sirve con la versión fijada y una tolerancia que no esconda un error.

???
El VaR histórico de trm-api no usa números aleatorios; el proyecto de cada uno puede usarlos para partir datos, entrenar en el capítulo 13 o simular. En NumPy el constructor recomendado es default_rng. Los procesadores implementan distinto el punto flotante, y en casos límite la diferencia se propaga al resto de la secuencia.

Transición: la última prueba de reproducibilidad no la corre pytest.

## La última prueba: alguien que nunca vio el proyecto lo clona y lo ejecuta {fuente="Capítulo 10, §9: README de trm-api (cap-10); ejecución del docente, 2026-12-14"}

```shell README.md (Desde cero)
git clone <dirección del repositorio> trm-api
cd trm-api
git checkout cap-10
python3.14 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m pytest
alembic upgrade head
uvicorn app:app --app-dir src
```

Comprobado en una carpeta nueva: `142 passed` y `/health` responde `{"status":"ok"}`.

???
Se juntaron los dos bloques del README. Las pruebas no necesitan la base migrada, porque crean la suya; el servicio sí, y sin ella no arranca. En Windows se activa con .venv\Scripts\activate. Una sección así se comprueba haciendo exactamente lo que dice.

Transición: eso mismo, con su proyecto.

# El trabajo autónomo {seccion=autonomo}

> ¿Su suite notaría un error en su propio proyecto?

???
Unos 3 minutos con el cierre, y la práctica con el tiempo restante.

Transición: qué hay que hacer.

## En su proyecto: tres *endpoints* o más, mutados y ejecutables desde cero {fuente="Capítulo 10, §10"}

::: flujo
1. **Probar** — Camino feliz y cada respuesta declarada, al menos una vez
2. **Aislar** — `conftest.py`: base en memoria, dobles y guarda `autouse` de red
3. **Configurar** — `strict = true` y los marcadores declarados
4. **Mutar** — Tres mutaciones o más, con la prueba que mata a cada una
5. **Reproducir** — «Desde cero» en una carpeta nueva; la suite pasa dos veces
:::

**Entregas:** el enlace al repositorio de su proyecto.

**Trabajo propio:** si el dominio o el código coinciden con `trm-api` o con el de otro estudiante, no se califica.

???
Es insumo de los criterios B8 y C6 del Taller del Corte II y del 12 del proyecto integrador; aquí no tiene puntaje propio. La suite además pasa archivo por archivo y no cambia la base de la aplicación. La coincidencia va al procedimiento de integridad académica, igual que el código generado con IA sin declarar. La fecha la fija el docente en la plataforma. El docente puede pedirle que explique qué mutación hizo y qué prueba la mató.

Transición: volver a la pregunta del principio.

## Lo que se lleva hoy {.cierre}

- Que la suite pase no dice si detecta un error: **siembre uno** y mire si se pone en rojo
- La cobertura dice qué se ejecutó; las mutaciones, qué se comprueba
- Lo que viene de afuera va con un doble, y `sin_red` atrapa las salidas habituales a la red
- Se compara contra un valor guardado, con la tolerancia que pide el dato
- El puente al capítulo 11: un contenedor que fija el sistema, Python y cada paquete

???
Volver a las respuestas del tablero. «Subir la cobertura» no bastaba: 99 % en las dos suites. «Correrlas dos veces» tampoco: coinciden aunque estén mal. La respuesta a la pregunta: se sabe cambiando el código a propósito y viendo si alguna prueba falla. El capítulo 11 mete trm-api en un contenedor de Docker y corre la suite adentro.
