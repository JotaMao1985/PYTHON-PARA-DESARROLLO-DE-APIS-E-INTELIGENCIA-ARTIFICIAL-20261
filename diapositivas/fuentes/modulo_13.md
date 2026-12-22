---
modulo: ../../13_Python_para_APIS_IA_Modelos_ML_en_Produccion.html
agenda: si
duracion: 90
---

<!--
  Semana 13 · Modelos de ML en producción. Hecha el 2026-12-21 sobre el capítulo reescrito
  (trm-api en la etiqueta cap-13). 90 minutos de exposición, decisión del docente; el resto de
  la sesión de 4 horas es la práctica de las secciones 3 a 9 y el reto de la sección 10.

  El arco:
  · La pregunta: ¿cómo sabe que lo que responde el servicio es lo que aprendió el modelo, y que
    todavía sirve? (el gancho del capítulo, en usted).
  · Lo que hace falta: qué se predice y contra qué se compara (1), entrenar sin mirar el futuro
    (2), guardar el archivo con una ficha (3), cargar una vez y negarse a arrancar si algo no
    coincide (4), predecir con las mismas variables y dejar constancia (5), comparar con lo que
    pasó (6), lo que cuesta en la imagen y en Render (7) y una página que lo diga (8).
  · La respuesta, en el cierre: la primera mitad se comprueba al arrancar (hash, versión y caso
    conocido); la segunda solo se sabe después, si se guardó con qué comparar, y a veces la
    respuesta honesta es «no se sabe».

  Quedan en el material: la tabla joblib / pickle / skops / ONNX (§4), el decorador cronometrada
  y la latencia por partes (§6), la traza de qué predicciones cuentan (§7), CORS en detalle (§9),
  el emparejamiento de síntomas (§9) y el recorrido del curso de la síntesis (§11).

-->

## ¿Cómo sabe que el servicio responde lo que aprendió el modelo, y que todavía sirve? {.gancho etiqueta="La pregunta de hoy" fuente="Capítulo 13, §4: medido con los datos de trm-api"}

Un bosque guardado con scikit-learn 1.3.2 se abrió con la 1.9.1. Cargó sin error y dio una «probabilidad» de 19,69.

???
Leer la historia y dejar la pregunta en el aire. Pedir respuestas rápidas: «con las pruebas», «mirando la respuesta», «con /health». Anotarlas en el tablero: el cierre vuelve a ellas. La pregunta tiene dos mitades, y casi todas las respuestas del grupo contestan solo la primera.

Transición: antes de predecir nada hay que decir qué se predice.

# Qué se predice {seccion=pregunta}

> Antes de entrenar nada, ¿qué tiene que quedar escrito?

???
Unos 9 minutos.

Transición: empezar por una cifra.

## «El modelo se equivoca en 0,23 puntos.» ¿Eso es mucho o poco? {.pregunta etiqueta="Pregunta para la clase" fuente="Hyndman y Athanasopoulos (2021), §5.2"}

::: respuesta
**No se sabe con esa cifra sola.** Falta saber en cuánto se equivoca algo que no cuesta nada, como repetir el último mes: si el modelo no le gana, no vale la pena considerarlo.
:::

???
Dejar que contesten antes de revelar: sin otra cifra al lado, no hay cómo saberlo. Es el comienzo de la sección 2, sobre Hyndman y Athanasopoulos, que comparan todo método nuevo con unos muy simples, como repetir el último valor.

Transición: por eso se fijan cuatro cosas antes del código.

## Antes del código se fijan cuatro cosas, y la referencia va antes que el modelo {fuente="Criterio del docente, sobre trm-api en cap-13; la banda, Hyndman y Athanasopoulos (2021), §5.2"}

| Qué se fija | En `trm-api` |
|---|---|
| La respuesta | Cuánto se moverá la TRM en las cinco observaciones siguientes |
| Las variables | Lo que se movió en la última semana, el último mes y el último trimestre |
| El error | El error absoluto medio, en puntos porcentuales |
| La referencia | Repetir lo que se movió en el último mes |

> Si un método nuevo no le gana a uno muy simple, no vale la pena considerarlo.

???
Es la tabla de la sección 2. No pregunta si la TRM sube, sino cuánto se moverá hacia cualquier lado: a quien tiene una exposición en dólares le dice si viene una semana tranquila o una agitada. La banda resume a Hyndman y Athanasopoulos. En el proyecto, estas cuatro cosas van en MODELO.md, que es el reto de la sección 10.

Transición: ¿y con qué variables se predice?

## Tres volatilidades del pasado predicen la de la semana siguiente {columnas=2:1 fuente="La idea del HAR: Corsi et al. (2012), §1.3"}

```python src/volatilidad.py {resaltar=4-6}
VENTANAS = (5, 22, 66)
HORIZONTE = 5  # observaciones que se predicen

def vol(rendimientos: Sequence[float]) -> float:
    return 100 * math.sqrt(
        math.fsum(r * r for r in rendimientos) / len(rendimientos))

def variables(rendimientos: Sequence[float]) -> list[float]:
    return [vol(rendimientos[-v:]) for v in VENTANAS]
```

|||

- 5, 22 y 66 observaciones: una semana, un mes y un trimestre
- La volatilidad **no resta la media**: con cinco datos, esa media es casi todo ruido
- La idea viene del modelo HAR: una regresión sobre varios horizontes, por mínimos cuadrados

???
Recortado: se quitaron los comentarios largos, las docstrings y la comprobación de que haya 66 rendimientos (está en la sección 2). Aclarar que no es el HAR: ese usa el día, la semana y el mes, con datos de dentro del día; trm-api cambia el día por el trimestre y queda la idea de los horizontes. Los datos empiezan el 28 de septiembre de 1999, cuando la tasa empezó a flotar: antes se movía con otras reglas.

Transición: con la pregunta fijada, este es el camino completo.

## Sin registrar y comparar, el ciclo no tiene cómo volver a empezar {fuente="Capítulo 13, figura 1, con el código de trm-api en cap-13"}

![El ciclo del modelo en trm-api](recursos/m13/pregunta-1.svg){alto=440}

???
Es la figura 1. Recorrerla de izquierda a derecha: los pasos 1 y 2 antes de desplegar, el 3 al arrancar, el 4 y el 5 en cada petición, el 6 cuando pasa la semana. Las secciones de hoy siguen la figura en orden. El componente interactivo «CicloDelModelo» del material deja ver cada paso.

Transición: el paso 1, entrenar, tiene una trampa.

# Entrenar respetando el tiempo {seccion=entrenar}

> Si se barajan las filas antes de separar la prueba, ¿qué se está midiendo?

???
Unos 14 minutos: la sección más larga, porque aquí está el error que más se repite en los proyectos.

## Cada fila separa lo que se sabía de lo que pasó después {columnas=2:1}

```python train.py {resaltar=6-7}
def tabla(
    serie: SerieTRM, paso: int = HORIZONTE
) -> tuple[list[list[float]], list[float], list[int]]:
    r = serie.rendimientos(logaritmicos=True)
    cortes = list(range(max(VENTANAS), len(r) - HORIZONTE + 1, paso))
    return [variables(r[:t]) for t in cortes], \
           [vol(r[t:t + HORIZONTE]) for t in cortes], cortes
```

|||

- Cada fila es un **corte**: un día en el que uno se para y mira
- `r[:t]`, el pasado; `r[t:t + HORIZONTE]`, el futuro: no comparten ningún dato
- Con `paso = 5`, tampoco se solapan las respuestas de dos filas seguidas

???
La firma y el return se partieron en varias líneas para que quepan; el código es el mismo. La docstring y el comentario de r se quitaron. La sección 3 del material los trae completos.

Transición: falta decidir con qué filas se prueba.

## Una fila por observación y la prueba al azar: ¿qué modelo va a parecer mejor? {.pregunta tipo=E2}

- La regresión lineal, porque tiene menos parámetros y generaliza mejor que un bosque
- El bosque: entrena con filas casi iguales a las de prueba, y las recuerda
- Ninguno: si se baraja bien, los dos se equivocan en lo mismo
- El bosque, porque la volatilidad no es lineal y la regresión no la puede seguir

::: respuesta
**El bosque.** El martes queda en la prueba y el lunes y el miércoles, con casi la misma respuesta, en el entrenamiento. El bosque puede aprendérselos.
:::

???
Es la pregunta E2 de la sección 3. Pedir que voten antes de revelar. La de hoy y la de mañana comparten casi todos los días de sus ventanas: esa es la pista, si nadie la ve.

Transición: el resultado, medido.

## Al azar, el bosque gana; en orden, pierde: con la primera tabla se publicaba el equivocado {.dato cifra="0,177 → 0,268" fuente="scikit-learn developers (s. f.-a), §12.2; capítulo 13, §3: scripts/validacion.py"}

Es el error del bosque; el de la regresión, 0,215 al azar y 0,230 en orden. **Fuga de datos** es usar, al construir el modelo, información que no estará disponible al predecir.

???
Al azar, el bosque gana por mucho; en orden, entrenando con el pasado y probando con lo que sigue, pierde. La definición es la de la guía de scikit-learn: deja estimaciones demasiado optimistas. Con una fila por semana la trampa se reduce, pero no desaparece: al azar el bosque todavía da 0,231 contra 0,255 en orden.

Transición: entonces, ¿cómo se valida bien?

## `TimeSeriesSplit` entrena siempre con el pasado y prueba con lo que sigue {columnas=2:1 fuente="scikit-learn developers (s. f.-c), descripción y notas; Hyndman y Athanasopoulos (2021), §5.10"}

```shell python train.py
error absoluto medio      modelo  último mes  última semana
validación 1               0.195       0.233          0.214
validación 2               0.232       0.263          0.269
validación 3               0.249       0.249          0.310
validación 4               0.208       0.245          0.251
validación 5               0.264       0.291          0.320
media                      0.230       0.256          0.273
reserva (44 sem.)          0.304       0.311          0.385
```

|||

- **Las cinco validaciones** sirven para decidir: 0,230 contra 0,256
- **La reserva** es 2026, que no entró en el entrenamiento ni en las validaciones: ahí la ventaja casi desaparece
- En pronóstico, la misma idea se llama validación cruzada de series de tiempo

???
Salida recortada: sin la primera línea, que dice que son 1237 semanas con observaciones del 1999-09-28 al 2025-12-30. La última semana pierde siempre contra el modelo. Cada entrenamiento contiene a los anteriores, y cada prueba va después. Su documentación advierte que otras formas de validación cruzada entrenarían con el futuro. En la tercera validación, modelo y referencia empatan.

Transición: ¿y si se mira año por año?

## Año por año, el modelo le gana a la referencia en 19 de 22, y por poco {fuente="Capítulo 13, figura 2: scripts/validacion.py y los datos de la Superintendencia Financiera"}

![Error absoluto medio de cada año, de 2005 a 2026, en puntos porcentuales](recursos/m13/entrenar-1.svg){alto=380}

Para cada año se entrenó solo con los anteriores. Más abajo es mejor; en rosado, los años en que pierde.

???
Es la figura 2. Una ventaja constante y pequeña. Hay que descontarle algo: el tipo de modelo y las tres ventanas se eligieron mirando esta misma serie, 2026 incluido. Cada punto promedia las cinco formas de cortar las semanas, por eso 2026 no da igual que en la tabla anterior. El componente «ErrorPorAnio» del material la deja explorar.

Transición: hay una fuga más difícil de ver que barajar.

## Partió en orden, sin barajar, y su error es sospechoso. ¿Qué línea mira el futuro? {.pregunta tipo=E3}

```python
r = np.log(precios).diff().dropna()
cuadrados = 100**2 * r**2
x5 = cuadrados.rolling(5, center=True).mean() ** 0.5
x22 = cuadrados.rolling(22).mean() ** 0.5
x66 = cuadrados.rolling(66).mean() ** 0.5
y = (cuadrados.rolling(5).mean() ** 0.5).shift(-5)
n = int(0.8 * len(y))   # entrena con las filas hasta n - 5 y prueba desde la n
```

::: respuesta
**La línea 3.** `center=True` pone la ventana alrededor del día: usa dos observaciones posteriores al corte. `shift(-5)` también mira el futuro, pero en la respuesta, donde debe estar.
:::

???
Es el ejercicio «Detecta el error» de la sección 3. Medido con los datos de trm-api: con la ventana centrada, el error en la reserva baja de 0,304 a 0,275 y parece un mejor modelo; servido con la ventana que sí se puede calcular, el mismo modelo se equivoca en 0,343, más que repetir el último mes.

Transición: el modelo ya está entrenado; hay que guardarlo.

# Guardar: el archivo y su ficha {seccion=guardar}

> Un archivo `.joblib` parece datos. ¿Es solo datos?

???
Unos 10 minutos.

## Leer un archivo de joblib puede ejecutar código {columnas=2:1 fuente="Joblib developers (s. f.), «Security considerations»; Python Software Foundation (s. f.-b), advertencia inicial"}

```python codigo_ajeno.py {resaltar=4-5}
import joblib

class Modelo:
    def __reduce__(self):
        return print, (
            "esto se ejecutó al leer el archivo, sin llamar a predict",)

joblib.dump(Modelo(), "regalo.joblib")
joblib.load("regalo.joblib")
#> esto se ejecutó al leer el archivo, sin llamar a predict
```

|||

- Aquí se ejecutó `print`; pudo ser cualquier función
- Cargar un archivo de una fuente que no es de confianza equivale a correr su código

???
Se quitó el comentario de __reduce__. joblib está hecho sobre pickle, el formato de Python, y hereda esta propiedad. La documentación de Python sugiere firmar los datos si hay que asegurarse de que nadie los alteró. La guía de scikit-learn no recomienda un formato para todo: la tabla joblib, pickle, skops y ONNX está en la sección 4.

Transición: de ahí sale una regla.

## Con joblib se abre lo que usted entrenó; nunca lo que le llega o sube un usuario {.idea icono=fa-lock}

???
La regla práctica de la sección 4. Dejarla unos segundos. Para trm-api el formato da igual: el archivo pesa 672 bytes y lo entrena el mismo repositorio que lo lee; se usa joblib porque lo piden el syllabus y el proyecto.

Transición: hay otro riesgo, y este no necesita a nadie con malas intenciones.

## Con otra versión de scikit-learn, lo peligroso no es fallar: es responder mal {fuente="scikit-learn developers (s. f.-b), §11.5; capítulo 13, §4: datos de trm-api"}

| Guardado con 1.3.2 | Con 1.5.2 | Con 1.9.1 | Con 1.10.0 |
|---|---|---|---|
| Regresión lineal | Responde igual | Responde igual | Responde igual |
| Bosque, regresión | Falla | Responde igual | Falla |
| Bosque, clasificación | Falla | **19,69 y 0,26; eran 0,87 y 0,13** | Falla |

> En las nueve combinaciones scikit-learn avisó con `InconsistentVersionWarning`. En un servidor, ese aviso se pierde.

???
La guía de scikit-learn no admite cargar un modelo de otra versión: puede que cargue, pero los resultados pueden ser distintos o detener el proceso. Es la historia de la apertura: los que fallan se notan; el que responde 19,69, no. La sección siguiente convierte ese aviso en un error.

Transición: para comprobar algo al cargar, hay que haberlo anotado al guardar.

## La ficha anota de dónde salió el modelo y un caso con su respuesta {columnas=2:1 fuente="scikit-learn developers (s. f.-b), §11.5"}

```json artefactos/volatilidad-1.json {resaltar=6-9,11}
{
  "version": "volatilidad-1",
  "scikit_learn": "1.10.0",
  "datos": { … "semanas": 1237 },
  "reserva": { "semanas": 44, "modelo": 0.3044, … },
  "prueba": {
    "entrada": [0.855370547911465, 0.9200423133252258,
                0.7658178790693354],
    "salida": 0.7677902833259136
  },
  "sha256": "1ddde24bc671…"
}
```

|||

- **`sha256`**: la huella del archivo; si cambia un byte, cambia
- **`scikit_learn`**: para quien lea; se comprueba la que el archivo lleva adentro
- **`prueba`**: estas tres variables, esta volatilidad

???
Ficha recortada y compactada: faltan la fecha, la versión de Python, el hash de los datos, los coeficientes y los errores de cada validación; la completa está en el acordeón de la sección 4. La guía de scikit-learn pide guardar, además del modelo, los datos o una referencia a ellos, el código, las versiones y el resultado de la validación. El modelo y la ficha pesan 2 KB y van en git: cambiar de modelo queda en un pull request.

Transición: una pregunta antes de ver cómo la usa el servicio.

## Sube la versión de scikit-learn y no toca el modelo: ¿qué hace `trm-api` al arrancar? {.pregunta tipo=E2}

- Arranca y escribe un aviso en el registro
- Arranca, y vuelve a entrenar el modelo con la versión nueva de la biblioteca
- No arranca: el modelo se guardó con otra versión
- No arranca, porque el hash del archivo ya no coincide

::: respuesta
**No arranca: el modelo se guardó con otra versión.** El archivo no cambió, así que el hash coincide; falla la comprobación de la versión. Hay que volver a entrenar y guardar en el mismo pull request.
:::

???
Es la segunda pregunta de «Comprueba lo que entendiste» (síntesis), adelantada como predicción: la sección siguiente muestra la comprobación. El enunciado completo: actualiza scikit-learn en requirements.txt y en el lock, y el modelo es el mismo archivo. La CI lo ve antes que Render: hay que volver a entrenar y guardar, con los mismos datos, en el mismo pull request.

Transición: la ficha trabaja al arrancar.

# Cargar una sola vez {seccion=singleton}

> ¿Qué es mejor: que el servicio no arranque, o que arranque con un modelo que no es el que usted cree?

???
Unos 13 minutos. Recoger la respuesta: casi siempre dicen «que arranque». El final de la sección la discute.

## El servicio solo entrega el modelo si pasa tres comprobaciones {.denso}

```python src/volatilidad.py {resaltar=4,7,14}
def cargar(ruta: pathlib.Path) -> Modelo:
    ficha = json.loads(ruta.with_suffix(".json").read_text(encoding="utf-8"))
    contenido = ruta.read_bytes()
    # 1. El archivo es el de la ficha.
    if hashlib.sha256(contenido).hexdigest() != ficha["sha256"]:
        raise ModeloInservible(f"{ruta.name} no es el archivo que describe su ficha")
    # 2. Lo guardó esta misma versión de scikit-learn
    with warnings.catch_warnings():
        warnings.simplefilter("error", InconsistentVersionWarning)
        try:
            modelo = Modelo(joblib.load(io.BytesIO(contenido)), ficha)
        except InconsistentVersionWarning as e:
            raise ModeloInservible(…) from e
    # 3. A la misma pregunta responde lo mismo que al entrenarse.
    prueba = ficha["prueba"]
    if not math.isclose(modelo.predecir(prueba["entrada"]),
                        prueba["salida"], rel_tol=1e-9):
        raise ModeloInservible(f"{ruta.name} no responde lo mismo que al entrenarse")
```

???
Se quitaron la docstring, el final de los comentarios 1 y 2 («Va antes de leerlo con joblib, porque leerlo ya puede ejecutar código»; «con otra, la biblioteca solo avisa») y se abrevió con «…» el mensaje del segundo error; falta el return modelo final, así que no copiarlo desde la diapositiva; el resto es el código de la sección 5. Ese try/except traduce el aviso de versión en un error que nombra las dos versiones: «se guardó con scikit-learn X, y aquí está la Y». El orden importa: el hash va antes de joblib.load porque leer el archivo ya puede ejecutar código.

Transición: cada comprobación tiene un punto ciego.

## Cada comprobación detecta algo distinto, y ninguna lo detecta todo

| Comprobación | Qué detecta | Qué no detecta |
|---|---|---|
| El hash | Un archivo dañado, o uno que no corresponde a su ficha | Que alguien cambie los dos |
| La versión | Un scikit-learn distinto, aunque el modelo cargue | Otra versión de numpy o de scipy |
| El caso conocido | Que responda distinto, por la causa que sea | Un error que no se note en ese caso |

> Si una falla, el servicio no arranca y dice por qué. En Render, la versión anterior sigue atendiendo.

???
La tabla es de la sección 5. Quien puede escribir el archivo puede escribir la ficha: el hash no es una firma. Recordar el capítulo 12: un despliegue que no arranca deja atendiendo al anterior. Un modelo que no es el que usted cree, en cambio, atiende con un 200. Esa es la respuesta a la pregunta del divisor.

Transición: ¿dónde se llama cargar?

## Dos Singleton cargan el modelo una sola vez; en los dos llegó dañado {columnas=1:1 .arriba}

```python A: en __new__
class Modelo:
    _instancia = None

    def __new__(cls):
        if cls._instancia is None:
            cls._instancia = super().__new__(cls)
            cls._instancia.m = joblib.load(RUTA)
        return cls._instancia

def get_modelo():
    return Modelo()
```

|||

```python B: en el lifespan
@asynccontextmanager
async def vida(app):
    app.state.m = joblib.load(RUTA)
    yield

app = FastAPI(lifespan=vida)

def get_modelo(request: Request):
    return request.app.state.m
```

**Singleton**: que de algo exista un solo objeto, y que todos usen ese.

???
En el patrón clásico lo garantiza la clase (A); en trm-api, que el lifespan corre una sola vez (B). trm-api ya tenía dos: la configuración, con lru_cache, y el motor de la base. El modelo es el tercero. Dejar que lean los dos antes de pasar a la pregunta.

Transición: la pregunta es quién se entera.

## Con el archivo dañado, ¿quién se entera primero en cada caso? {.pregunta tipo=E4}

- En los dos, la primera persona que pida una predicción
- En los dos, quien despliega: ninguno de los dos alcanza a arrancar con ese archivo dañado
- En A, quien pide la primera predicción; en B, quien despliega
- En A, quien despliega; en B, quien pide la primera predicción

::: respuesta
**En A, quien pide la primera predicción; en B, quien despliega.** Se ejecutó: en A el servicio arranca, `/health` responde 200 y la primera predicción da 500. La segunda también: la instancia ya existe, sin el modelo adentro. B no arranca.
:::

???
Es el comparador E4 de la sección 5. El enunciado del proyecto integrador usa la forma A: cumple con «una sola carga». Para que además falle a tiempo, basta con llamarla desde el lifespan.

Transición: ¿y cuánto se ahorra cargando una sola vez?

## Cargar una vez ahorra poco con este modelo; lo que importa es comprobarlo al arrancar {fuente="Capítulo 13, §5: medianas de 200 lecturas del modelo y 5 importaciones, Mac arm64"}

- Leer el modelo toma **0,06 ms**; importar scikit-learn, cerca de **1,5 s**, y eso pasa una vez de todas formas
- El Singleton es uno **por proceso**: con `WEB_CONCURRENCY=2`, el contenedor pasó de unos 135 a 300 MiB
- Lo que se carga al arrancar **se comprueba** al arrancar

???
Un bosque de cien árboles que pesaba 85 MB tardó 26 milisegundos en leerse: eso sí se notaría en cada petición (datos simulados). Lo que se repite con dos procesos no son los 672 bytes del modelo, sino el intérprete con sus bibliotecas; el plan gratuito de Render da 512 MB. Si alguien usa una versión de FastAPI más nueva que la del curso, la documentación ya recomienda Depends(…, scope="lifespan"), desde la 0.166.

Transición: el modelo está cargado; ahora, a predecir.

# Predecir y registrar {seccion=predecir}

> El modelo espera tres volatilidades. ¿Se las pide al cliente?

???
Unos 10 minutos. Si se las pide, cada cliente las calcularía a su manera, y el modelo contestaría igual a tres números absurdos.

## El cliente manda una fecha; la respuesta trae siempre la referencia

```shell
$ curl -X POST localhost:8000/predict -H 'Content-Type: application/json' \
    -d '{"corte": "2026-03-13"}'
#> {"id":1,"version_modelo":"volatilidad-1","corte":"2026-03-13",
#>  "volatilidad":0.7188152793896636,"referencia":0.6224116034430383}
```

- Con lo que se sabía el 13 de marzo de 2026, el modelo espera **0,72 %** por observación
- El último mes fue de **0,62 %**: sin esa cifra al lado, 0,72 no dice si es mucho o poco

???
La petición y la respuesta se partieron en varias líneas; el código de estado fue 201. La ruta rechaza con 422 lo que el modelo no puede contestar bien: una fecha que no ha llegado, una serie corta o con huecos, y un campo de más como vol_5, gracias a extra="forbid". Sin él, quien escribiera mal el campo recibiría la predicción de hoy creyendo que es de otra fecha.

Transición: la línea que más importa de la ruta.

## La ruta calcula las variables con la misma función que usó `train.py`

```python src/routers/predicciones.py {resaltar=10}
@router.post("/predict", status_code=201,
             responses=FALLA_FUENTE | RECHAZOS)
@cronometrada
def predecir(peticion: PeticionPrediccion, modelo: ModeloServido,
             fuente: Fuente, dia: Hoy, db: BaseDeDatos) -> Prediccion:
    corte = peticion.corte or dia
    serie = serie_o_502(
        fuente, corte - timedelta(days=DIAS_DE_HISTORIA), corte)
    rendimientos = serie.rendimientos(logaritmicos=True)
    x = variables(rendimientos)
    ultima = list(serie)[-1].desde
    salida = {"volatilidad": modelo.predecir(x),
              "referencia": x[NOMBRES.index("vol_22")]}
```

Después guarda en `registro_prediccion` lo que entró, lo que salió y la versión.

???
Recortado: se quitaron la docstring, los tres rechazos, el registro en la base (RegistroPrediccion, db.add y db.commit) y el return, y se partieron en dos líneas el decorador, la firma, la consulta de la serie y la salida; la ruta completa está en la sección 6. Insistir en la línea resaltada. @cronometrada es el decorador propio que pide el criterio 11 para la latencia: el modelo tarda 0,2 ms y la ruta entre 2 y 7 ms con los datos en caché.

Transición: ¿qué pasa si no fuera la misma función?

## Entrenado en porcentaje (0,8) y servido en fracción (0,008): ¿qué se ve en producción? {.pregunta tipo=E7}

El modelo es una regresión con intercepto.

- Un 422, porque Pydantic detecta que el valor está fuera del rango del entrenamiento
- Predicciones casi iguales entre sí, muy cerca del intercepto, todas con un 200
- Predicciones cien veces más grandes, que cualquiera notaría al mirar la respuesta del servicio
- Un error de scikit-learn, que compara las unidades con las que se ajustó el modelo

::: respuesta
**Predicciones casi iguales, cerca del intercepto, con un 200.** Las variables llegan cien veces más pequeñas y nada falla. El caso de la ficha no lo detecta: empieza en las variables.
:::

???
Es la pregunta E7 de la sección 6. El modelo es una regresión con intercepto: los coeficientes casi no suman y todo se parece al intercepto. Un caso de punta a punta, desde los precios, sí lo detectaría.

Transición: de ahí la regla de la sección.

## Las variables se calculan con el mismo código al entrenar y al servir {.idea fuente="scikit-learn developers (s. f.-a), §12.1"}

Si su modelo escala o codifica, el escalador y el modelo van juntos en un `Pipeline`: se entrenan, se guardan y se cargan en un solo archivo.

???
La guía de scikit-learn pone entre los errores comunes transformar los datos al entrenar y no hacerlo igual en producción. Cada predicción queda además en registro_prediccion, la tabla que el capítulo 9 dejó vacía: lo que entró, lo que salió y la versión. Con eso se sabrá, dentro de una semana, si acertó.

Transición: dentro de una semana. Ese es el tema que sigue.

# ¿Todavía sirve? {seccion=evaluar}

> Las pruebas pasan, el servicio arranca y cada respuesta tiene la forma correcta. ¿El modelo sigue acertando?

???
Unos 14 minutos. Nada de lo que se ha hecho hasta aquí contesta esa pregunta.

## Un 200 no dice si acertó: hay que comparar lo que predijo con lo que pasó {fuente="Sculley et al. (2015), §7"}

- El mundo exterior casi nunca es estable, y las pruebas no bastan para saber que el sistema funciona como se quería
- En `trm-api` la respuesta correcta llega sola: cinco observaciones después se sabe cuánto se movió la TRM
- `GET /predicciones/evaluacion` compara las predicciones guardadas con lo que pasó, y con la referencia

???
La advertencia es de Sculley y otros, de Google. Sin las filas de registro_prediccion de la sección anterior, esta ruta no tendría qué comparar.

Transición: no todas las predicciones guardadas sirven para eso.

## No toda predicción guardada cuenta en la evaluación

::: tarjetas {columnas=2}
### Las que el modelo ya vio
Una fecha de 2020 estaba en su entrenamiento. Cuentan solo los cortes desde la última observación que usó, que está en la ficha.
### Las repetidas
Pedir diez veces la misma fecha no son diez aciertos.
### Las que se solapan
El lunes y el martes son casi la misma pregunta: se cuenta una y se salta hasta que pase su semana.
### Las que todavía no se cumplen
Quedan en espera.
:::

???
Son las cuatro reglas de la sección 7. La traza del material («¿cuáles cuentan?», con las posiciones 3, 5, 8, 12, 14 y 16) es un buen ejercicio para la práctica: se recorre a mano en cinco minutos.

Transición: con esas reglas, 2026 semana a semana.

## En 45 semanas de 2026, el modelo ganó por menos que su error estándar {.dato cifra="0,016 ± 0,018" fuente="Capítulo 13, §7: scripts/repasar.py contra el servicio"}

Error del modelo, 0,304; de la referencia, 0,320. La ruta concluye `no_se_sabe`.

???
scripts/repasar.py pidió una predicción por semana de 2026, que el modelo no vio, y después la evaluación. La ventaja es el error de la referencia menos el del modelo. Con una ventaja menor que su error estándar, otras 45 semanas podrían dar lo contrario. En la reserva de la sección 3 era 0,007: una sola semana más la llevó a 0,016.

Transición: ¿cómo decide la ruta?

## Muestras pareadas: concluye solo si la ventaja pasa de dos errores estándar

```python src/routers/predicciones.py {resaltar=5-7}
if errores:
    ventajas = [de_la_referencia - del_modelo
                for del_modelo, de_la_referencia in errores]
    evaluacion.ventaja = statistics.fmean(ventajas)
    if len(errores) >= MINIMO_SEMANAS:
        evaluacion.error_estandar = statistics.stdev(ventajas) / len(ventajas) ** 0.5
        if abs(evaluacion.ventaja) > 2 * evaluacion.error_estandar:
            evaluacion.conclusion = "aporta" if evaluacion.ventaja > 0 else "no_aporta"
```


- Cada semana da una ventaja, a favor o en contra
- Con menos de 20 semanas, ni siquiera calcula el error estándar
- La respuesta honesta a veces es **«no se sabe»**

???
Se quitaron las dos líneas de los errores medios y se partió la primera. ¿Por qué publicarlo, entonces? Porque la validación sí tiene con qué: en 1030 semanas, la ventaja fue de 0,027 con error estándar de 0,005, o de 0,0065 con Newey y West. Con lo que varía una semana de 2026, harían falta unas 85 semanas para confirmarlo.

Transición: un caso de otro proyecto.

## Tras 12 semanas, el modelo 0,41 y la referencia 0,36: ¿reentrenar hoy mismo? {.pregunta tipo=E7}

- Que lo haga ya: el modelo pierde con la referencia, y cada día que pasa empeora
- Que mire la variación de la ventaja: con 12 semanas puede ser azar
- Que quite la referencia de la evaluación, porque confunde a quien la lee
- Que no haga nada: si el servicio responde 200 y las pruebas pasan, el modelo está bien

::: respuesta
**Que mire la variación de la ventaja.** Doce semanas son pocas. Primero se descarta lo barato: que las variables se calculen distinto o que la fuente haya cambiado. Reentrenar con un error así no arregla nada.
:::

???
Es la segunda pregunta E7 del capítulo, en la sección 7, de otro proyecto y tres meses después; el equipo quiere reentrenar hoy mismo.

Transición: entonces, ¿cuándo sí se reentrena?

## La regla de reentrenar se escribe antes de necesitarla

::: flujo
1. **Fechas fijas** — Se revisa dos veces al año, y si cambia el régimen de la serie o su fuente
2. **Primero los datos** — Si la evaluación dice `no_aporta`, se comprueban los datos y las variables
3. **Otra versión** — Si están bien, se entrena `volatilidad-2`
4. **Reemplazo** — Solo si se equivoca claramente menos, con el criterio de los dos errores estándar, en semanas que ninguna de las dos usó
:::

???
Es la regla del README de trm-api. Si se decide mirando el número de cada lunes, tarde o temprano uno sale mal por azar. Entrenar otra versión es un comando (train.py --hasta 2026-06-30 --version volatilidad-2) y servirla, una variable de entorno (TRM_MODELO). En las 21 semanas del segundo semestre, la 1 se equivoca en 0,342 y la 2 en 0,341: no hay motivo para cambiar.

Transición: todo esto tiene un costo en la imagen.

# Lo que cuesta {seccion=docker}

> El modelo pesa 672 bytes. ¿Cuánto creció la imagen?

???
Unos 10 minutos. Pedir una cifra al grupo antes de mostrar la figura.

## La imagen creció 218 MB para servir tres coeficientes y un intercepto {fuente="Capítulo 13, figura 3: docker export y du sobre las dos imágenes, Mac arm64"}

![Qué agregó el modelo a la imagen, en megabytes sin comprimir](recursos/m13/docker-1.svg){alto=230}

El costo no está en el modelo, sino en lo que hace falta para leerlo: scikit-learn depende de scipy, que pesa más que él.

???
Es la figura 3. La imagen sin comprimir pasa de 298 a 516 MB; el modelo y su ficha, 0,002 MB, no se alcanzan a dibujar.

Transición: y no es solo el disco.

## También suben la memoria y el arranque {fuente="Capítulo 13, §8: Docker 29.8.2 en un Mac arm64, mediana de tres arranques por condición"}

| | `cap-12` | `cap-13` |
|---|---|---|
| Imagen sin comprimir | 298 MB | 516 MB |
| Comprimida, lo que se descarga | 88 MB | 149 MB |
| Lo que dice `docker images` | 411 MB | 697 MB |
| Memoria en reposo | 79 MiB | 135 MiB |
| Primera respuesta, con 0,1 CPU | 15,7 s | 19,8 s |

> Hay tres tamaños y los tres son correctos. El proyecto pide el sin comprimir, medido con `docker export`, y qué lo hace pesar.

???
La tabla completa de la sección 8 trae también los arranques con 2 y 0,5 CPU. En Render, despertar tras 15 minutos sin peticiones tardó 48,5 s con cap-13 y 34 con cap-12, una medición de cada uno y en días distintos: no atribuirle la diferencia al modelo. Ya despierto, POST /predict contestó en unos 0,3 s, casi todo red.

Hay una forma de no pagar esos 218 MB: una regresión se puede servir con los cuatro números de la ficha (el intercepto más los coeficientes por las variables), y una prueba de cap-13 comprueba que da lo mismo que predict. La imagen se quedaría en 298 MB, sin versiones que vigilar ni un archivo que pueda ejecutar código; sirve para una regresión, no para un bosque. No se hizo porque el syllabus pide practicar el camino general, y el criterio 11 pide joblib o pickle: si su proyecto sirve los coeficientes, que deje también el archivo y explique por qué.

Transición: una decisión de memoria.

## Su modelo necesita 450 MiB, Render da 512 MB y en su portátil funciona. ¿Qué hace primero? {.pregunta tipo=E8}

- Cargar el modelo en cada petición, para que la memoria se libere al terminar
- Subir a dos procesos, para repartir el peso del modelo entre los dos
- Probar la imagen en local con `--memory 512m` y comparar con un modelo más simple
- Comprimir el archivo con joblib, porque lo que pesa en disco es lo que ocupa en la memoria del servicio

::: respuesta
**Probar con el límite y comparar con un modelo más simple.** Así ve en su máquina lo que pasaría en Render. Dos procesos duplican la memoria.
:::

???
Es la pregunta E8 de la sección 8. Un modelo más pequeño puede equivocarse casi lo mismo; cargar en cada petición necesita la misma memoria al predecir. Render no muestra la memoria en el plan gratuito: por eso conviene medirla en local antes de desplegar.

Transición: falta quien lea todo esto sin saber JSON.

# El tablero {seccion=tablero}

> Quien decide no lee JSON. ¿Qué tiene que decir la página?

???
Unos 8 minutos. trm-api sirve la página en /tablero/, desde el mismo servicio.

## La página interpreta la cifra y dice cuándo no se sabe {fuente="Capítulo 13, §9: la página abierta en un navegador, a 375 píxeles"}

| Lo que pasa | Lo que muestra la página |
|---|---|
| Se pide el 13 de marzo de 2026 | «… se espera un movimiento de 0,72 % por observación: más que el del último mes, que fue de 0,62 %» |
| La respuesta tarda más de 4 s | «El servicio está despertando. Puede tardar cerca de un minuto…» |
| Responde 502 y no es JSON | «El servicio respondió 502.» |
| Hay 45 semanas evaluadas | «… Con esto no alcanza para decir cuál es mejor.» |

> El enunciado pide el tablero en `/frontend`; para servirlo desde la API, consúltelo antes.

???
Tabla recortada de la sección 9: faltan la fecha que no ha llegado y la falta de conexión. El enunciado admite Streamlit, Shiny, Dash o algo equivalente. La primera fila dice frente a qué es mucho o poco; la última dice que no se sabe. Una página que solo muestra «0,72» deja ese trabajo a quien menos contexto tiene.

Transición: un caso de otro proyecto.

## Con un domingo futuro, el servicio da 422 y el tablero, «undefined». ¿Dónde está el error? {.pregunta tipo=E3}

- En el modelo, que no está entrenado para predecir los domingos
- En CORS: el navegador bloqueó la respuesta del servicio antes de que la página la leyera
- En la API: debería responder 200 con un texto
- En la página, que no revisó si la respuesta era un error

::: respuesta
**En la página.** El 422 es correcto y trae el motivo; `fetch` no lo trata como una falla, así que la página tiene que mirar `respuesta.ok` y mostrar ese motivo.
:::

???
Es la última pregunta de «Comprueba lo que entendiste» (síntesis): el tablero de un proyecto, cuando el usuario elige un domingo futuro. El criterio 14 del proyecto pide datos del servidor desplegado, errores claros, pestañas por las cinco capas y textos que interpreten: la página de trm-api cumple tres de las cuatro cosas para una sola capa. El enunciado pide el tablero en /frontend.

Transición: lo que queda para la práctica.

## `fetch` no falla con un 422: hay que mirar `respuesta.ok` {columnas=2:1 fuente="MDN contributors (s. f.-c), introducción"}

```js src/tablero/index.html {resaltar=2}
  const cuerpo = await respuesta.json().catch(() => ({}));
  if (respuesta.ok) return cuerpo;
  if (cuerpo.rechazos)
    throw new Error(cuerpo.rechazos.map((r) => r.motivo).join("; "));
  throw new Error(
    cuerpo.detail ?? `El servicio respondió ${respuesta.status}.`);
}
```

|||

- `fetch` solo falla si la petición no se pudo hacer
- Con un código de error, para `fetch` todo salió bien
- Si no se revisa `respuesta.ok`, la página muestra «undefined»

???
Es el final de la función pedir, por la que pasan todos los errores; antes, un temporizador muestra el aviso de que el servicio está despertando si tarda más de 4 s, y un catch cubre la falta de conexión. La función completa está en la sección 9. La página sale del mismo origen que la API, así que el navegador no necesita CORS. Si el tablero vive en otro sitio, hace falta CORSMiddleware con los orígenes nombrados: la sección 9 lo prueba desde cuatro sitios. Con Streamlit, Dash o Shiny, quien llama suele ser su servidor y no hay CORS de por medio.

Transición: con esto se cierra el ciclo de la figura 1.

# El trabajo autónomo {seccion=autonomo}

> ¿Su servicio se negaría a arrancar con un archivo dañado?

???
Unos 4 minutos, y la práctica en la sesión.

## El reto: el criterio 11 en pequeño, en parejas y sobre su proyecto

::: flujo
1. **`MODELO.md`** — La respuesta, las variables, el error y la referencia
2. **Entrenar en orden** — El error del modelo y el de la referencia, en las mismas filas
3. **Hacer trampa a propósito** — Una variable que mire el futuro: ¿cuánto «mejora»? Después, quitarla
4. **Guardar y cargar** — El archivo con su ficha, en el `lifespan`, y tres predicciones
5. **Romperlo** — Cambiarle un byte al archivo y volver a arrancar
:::

**Entregas:** `MODELO.md` con la tabla de errores y `arranque.txt` con el registro de los dos arranques.

???
Es el reto de la sección 10. Cómo saber que está bien: otra persona entiende MODELO.md sin preguntar; si el modelo pierde con la referencia, también vale: lo que se evalúa es que lo sepan; el servicio con el archivo dañado no arranca y nombra el archivo. Recordar la condición de entrada del proyecto: trabajo propio. Siguen las sesiones de taller 14 y 15, sin exposición nueva; a la 14 se llega con MODELO.md.

Transición: volver a la pregunta del principio.

## Lo que se lleva hoy {.cierre}

- La primera mitad de la pregunta se comprueba **al arrancar**: el hash, la versión y el caso conocido
- La segunda solo se sabe **después**, si guardó con qué comparar: cada predicción, con su versión
- Sin una referencia, ningún error dice si el modelo es bueno
- Se valida en orden: barajar una serie puede hacer publicar el modelo equivocado
- «No se sabe» es una respuesta válida, y a veces la única honesta

???
Volver a las respuestas que el grupo dio al principio: «con las pruebas» y «con /health» contestan si el servicio funciona, no si acierta. La primera mitad, que responde lo que el modelo aprendió, se comprueba al arrancar. La segunda, que todavía sirva, se sabe después y a veces la respuesta es «no se sabe». Tarea: el reto, y llegar a la sesión 14 con MODELO.md.
