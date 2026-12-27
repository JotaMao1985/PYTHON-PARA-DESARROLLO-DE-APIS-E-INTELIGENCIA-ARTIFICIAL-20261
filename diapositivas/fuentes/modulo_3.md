---
modulo: ../../3_Python_para_APIS_IA_POO_Clases.html
agenda: si
duracion: 90
---

<!--
  Semana 3 · Programación orientada a objetos y clases. 90 minutos de exposición, decisión del
  docente (el «Antes de empezar» del capítulo reparte 60); el resto de la sesión es el reto de la
  sección 7.

  El arco:
  · La pregunta: sus datos viajan en una lista suelta; ¿quién sabe de qué fechas son, si ya están
    ordenados y quién los validó? (el comentario del primer código de la sección 2, en usted).
  · Lo que hace falta: la observación como dataclass (2), la serie por composición con sus métodos
    especiales (3), los cálculos como métodos (4), fuentes intercambiables (5) y por qué todo esto
    es el idioma de Pydantic, FastAPI y SQLAlchemy (6).
  · La respuesta, en el cierre: las fechas y el orden los sabe la serie; la validación todavía no:
    sigue en a_registro hasta la semana 4.

  Quedan en el material: la sección 8 (generar clases con Gemini, material de consulta), las
  lecturas de la síntesis, la práctica detallada de la sección 7 y las preguntas de la síntesis
  que no se proyectan.
-->

## Su serie es una lista suelta. ¿Quién sabe sus fechas y si está ordenada? {.gancho etiqueta="La pregunta de hoy" fuente="Capítulo 3, §2: el código de la semana 2"}

Cada función que recibe la lista tiene que volver a preguntarlo. ¿Y quién la validó?

???
Dejar las tres preguntas en el tablero: de qué fechas, si está ordenada, quién la validó. Pedir respuestas rápidas del grupo: «el nombre de la variable», «un comentario», «una función que revise». El cierre vuelve a las tres. Es el problema con el que terminó la semana 2: registros con un float y dos date que pasan de mano en mano.

Transición: miremos el código que hay hoy.

# La observación {seccion=clases}

> Una fila de la TRM es un valor y dos fechas. ¿Qué se gana al darle un tipo propio?

???
Unos 16 minutos. Es la sección 2 del material.

## Una lista no sabe nada de los datos que lleva

```python Así quedó la semana 2 {resaltar=2-3}
# Así quedó la semana 2: funciones que se pasan una lista de mano en mano.
registros = [a_registro(f) for f in pedir_trm(desde, hasta)]
rend = rendimientos([r["valor"] for r in registros])
# ¿De qué fechas era esta lista? ¿Ya estaba ordenada? ¿Quién la validó?
# La lista no lo sabe: es solo una lista.
```

???
Señalar que `registros` es solo una lista: nada impide pasarle a `rendimientos` los valores desordenados o de otro mes. Una clase junta en una sola cosa los datos y las funciones que trabajan con ellos.

Transición: ¿qué es, entonces, una clase?

## Una clase dice qué campos hay; cada instancia guarda los suyos {fuente="Python Software Foundation (s. f.-c), introducción del §9; Superintendencia Financiera de Colombia (2017), conjunto 32sa-8pi3"}

![Figura 1. Una clase y tres de sus instancias, con valores de la TRM de noviembre de 2026](recursos/m3/clases-1.svg){alto=420}

???
Es la figura 1. Crear una clase crea un tipo nuevo de objeto, y de ese tipo se pueden hacer todas las instancias que se quiera, cada una con su propio estado. Recorrer la figura: la izquierda es el molde, la derecha son tres filas reales.

Transición: esto se escribe en Python en unas pocas líneas.

## `@dataclass` escribe `__init__` y `__repr__` a partir de los campos {fuente="Smith (2017), cabecera; Python Software Foundation (s. f.-e), introducción"}

```python src/serie.py (primera parte) {resaltar=4}
from dataclasses import dataclass
from datetime import date

@dataclass(frozen=True)
class ObservacionTRM:
    """Una fila de la TRM: un valor vigente entre dos fechas (inclusive)."""
    valor: float
    desde: date
    hasta: date
```

> Desde Python 3.7, lee los campos **anotados** y escribe métodos especiales por usted.

???
Para datos puros, como una observación, es lo que se usa; está en la biblioteca estándar. `frozen=True`: una observación publicada no se edita. Comparar con escribir a mano `__init__` y `__repr__`: aquí no se escribe ninguno de los dos. El archivo es `src/serie.py` de trm-api.

Transición: veamos qué hace el decorador al usar la clase.

## Dos observaciones con los mismos campos son iguales, pero no son el mismo objeto {fuente="Python Software Foundation (s. f.-e), parámetros «eq» y «frozen»"}

```python usar_observacion.py
a = ObservacionTRM(valor=3182.99,
                   desde=date(2026, 10, 31), hasta=date(2026, 11, 3))
b = ObservacionTRM(valor=3182.99,
                   desde=date(2026, 10, 31), hasta=date(2026, 11, 3))
print(a)
#> ObservacionTRM(valor=3182.99, desde=datetime.date(2026, 10, 31),
#>                hasta=datetime.date(2026, 11, 3))
print(a == b, a is b)
#> True False
try:
    a.valor = 0.0
except Exception as error:
    print(type(error).__name__ + ":", error)
#> FrozenInstanceError: cannot assign to field 'valor'
```

???
Se omitieron los dos `import`. `==` compara los campos en orden porque el decorador genera `__eq__`; `is` pregunta si son el mismo objeto. La salida de `print(a)` es el `__repr__` generado; aquí va partida en dos líneas.

Transición: ahora una predicción.

## Con `c` creada con los mismos datos que `a`, ¿qué imprime `print(a == c, len({a, c}))`? {.pregunta tipo=E2}

```python
c = ObservacionTRM(3182.99, date(2026, 10, 31), date(2026, 11, 3))
```

- False 2
- True 2
- True 1
- Un error: una dataclass no se puede meter en un conjunto

::: respuesta
**True 1.** Los campos son iguales, así que `a == c` es `True`. Una dataclass con `frozen=True` y `eq=True` también es *hashable*: el conjunto guarda una sola de dos observaciones iguales.
:::

???
Es el ejercicio E2 de la sección 2; la explicación está comprobada ejecutándolo. Pedir que voten antes de revelar. Quien diga «un error» tiene la pista en la explicación: `frozen=True` con `eq=True` es lo que la hace *hashable*.

Transición: hasta aquí todo protege. Ahora, lo que no protege.

## Las anotaciones describen el tipo; `@dataclass` no lo comprueba {.idea icono=fa-triangle-exclamation fuente="Python Software Foundation (s. f.-e), decorador @dataclass"}

`ObservacionTRM(valor="tres mil", desde="ayer", hasta=None)` se creó sin decir nada: salvo `ClassVar` e `InitVar`, el decorador no examina el tipo anotado.

???
Detenerse aquí: es la tercera pregunta del principio, quién la validó, y la respuesta hoy es «nadie». Guardar la idea para la sección 6, donde Pydantic sí la comprueba.

Transición: ¿qué pasa al escribir `ObservacionTRM(...)`?

## `__init__` no crea el objeto: lo inicializa {fuente="Python Software Foundation (s. f.-c), §9.3.2 y §9.4; (s. f.-d), `object.__init__`"}

- Al escribir `ObservacionTRM(...)`, Python crea el objeto y **enseguida** llama a su `__init__()`
- Los argumentos que usted pasó llegan a ese `__init__`
- El primer parámetro de un método de instancia es el objeto mismo
- Se llama `self` por convención: el nombre no significa nada para Python

???
`__init__` se llama justo después de creado el objeto, para darle su estado inicial. Quien lo crea es `__new__`. `self` es el objeto sobre el que se llama el método.

Transición: una observación ya tiene tipo. ¿Y la serie?

# La serie {seccion=composicion}

> Si la serie guarda observaciones, ¿puede usarse con `len`, `for` y corchetes como una lista?

???
Unos 17 minutos. Sección 3.

## `SerieTRM` no es una observación: tiene una lista de ellas

```python src/serie.py (segunda parte) {resaltar=3}
class SerieTRM:
    def __init__(self, observaciones: list[ObservacionTRM]) -> None:
        self._observaciones = sorted(observaciones, key=lambda o: o.desde)

    def __len__(self) -> int:
        return len(self._observaciones)

    def __iter__(self) -> Iterator[ObservacionTRM]:
        return iter(self._observaciones)
```

> **Composición**: la serie tiene observaciones como atributo; al crearse las ordena por fecha de inicio.

???
La composición es la forma más común de armar objetos grandes con pequeños. El guion bajo de `_observaciones` es una convención: avisa que el atributo es interno y se usa a través de los métodos. La `lambda` es una función de una línea, sin nombre, que dice por qué campo ordenar. Recortado: los imports y el `__repr__`, que está completo en la sección 3. Con esto ya se responde una de las preguntas: la serie siempre está ordenada.

Transición: los métodos con doble guion bajo no se llaman a mano.

## Los métodos especiales los llama Python cuando usted usa el lenguaje {fuente="Python Software Foundation (s. f.-d), `object.__len__`, `__iter__`, `__getitem__` y `__repr__`"}

| Usted escribe | Python llama | Qué devuelve |
|---|---|---|
| `len(serie)` | `__len__` | Un entero mayor o igual que cero |
| `for obs in serie` | `__iter__` | Un iterador sobre los elementos |
| `serie[0]` o `serie[desde:hasta]` | `__getitem__` | Un elemento, o un tramo |
| `print(serie)` | `__repr__` | Texto; si no recrea el objeto, entre `<…>` |

> Con esto la serie se usa como una colección, sin heredar de `list`.

???
Si el `__repr__` no puede ser una expresión que recree el objeto, debe ir entre ángulos, `<...>`, y así lo hace `SerieTRM`. Se puede pedir al grupo que diga el método antes de leer la columna del medio. `==` entre dos elementos llama al `__eq__` de `ObservacionTRM`.

Transición: el más interesante es `__getitem__`, porque recibe fechas.

## `__getitem__` lee un corte como un rango de fechas {fuente="Python Software Foundation (s. f.-d), `object.__getitem__`"}

```python src/serie.py {resaltar=4,6-9}
def __getitem__(
    self, clave: int | slice
) -> "ObservacionTRM | SerieTRM":
    if isinstance(clave, slice):
        desde, hasta = clave.start, clave.stop
        return SerieTRM([
            o for o in self._observaciones
            if (desde is None or o.hasta >= desde)
            and (hasta is None or o.desde <= hasta)
        ])
    return self._observaciones[clave]
```

???
Se quitó la docstring y se partieron la firma y la condición. En una secuencia el subíndice puede ser un entero o un objeto `slice`. Aquí el corte devuelve las observaciones **vigentes** entre dos fechas: por eso entra una que empezó antes del límite. Y devuelve otra `SerieTRM`, con todos sus métodos.

Transición: probémoslo con noviembre de 2026.

## La serie de noviembre se imprime, se cuenta y se corta por fechas {fuente="Capítulo 3, §3: usar_serie.py, con la muestra trm_2026_11.json"}

```python usar_serie.py {resaltar=7}
noviembre = construir_serie(FuenteMuestra("trm_2026_11.json"),
                            date(2026, 11, 1), date(2026, 11, 30))
print(noviembre)
#> <SerieTRM: 17 observaciones, 2026-10-31 a 2026-11-30>
print(len(noviembre))
#> 17
for obs in noviembre[date(2026, 11, 26):date(2026, 11, 30)]:
    print(obs.desde, obs.hasta, obs.valor)
#> 2026-11-26 2026-11-27 3630.89
#> 2026-11-28 2026-11-30 3498.46
print(noviembre[0].valor, noviembre[-1].valor)
#> 3182.99 3498.46
```

???
Se omitieron los imports. Empieza el 31 de octubre porque esa fila sigue vigente el 1 de noviembre. `construir_serie` y `FuenteMuestra` son de la sección 5: por ahora, leerlos como «la muestra guardada de noviembre».

Transición: ahora un error que no avisa.

## Agregó un valor a cada serie y el programa imprime `2 2`. ¿Qué línea falla? {.pregunta tipo=E3}

```python
class Serie:
    observaciones = []

    def agregar(self, valor):
        self.observaciones.append(valor)
```

Cada serie debía guardar solo sus valores: se agregó uno a `octubre` y otro a `noviembre`.

::: respuesta
**La línea 2.** La lista es de la clase y la comparten todas las series. Va en `__init__`: `self.observaciones = []`.
:::

???
Es el ejercicio «Diagnostica la serie» de la sección 3; comprobado ejecutándolo. Lo grave es que no hay error visible: cualquier rendimiento o volatilidad de una serie incluye datos de la otra.

Transición: la regla que hay detrás.

## Un atributo de clase es uno para todos; uno de instancia, uno por objeto {fuente="Python Software Foundation (s. f.-c), §9.3.5 y §9.4"}

::: tarjetas {columnas=3}
### De instancia
Se asigna en `__init__` con `self.`: cada objeto tiene el suyo.
### De clase
Se escribe en el cuerpo de la clase, fuera de los métodos: lo comparten todas las instancias.
### El que tapa
Si a una instancia se le asigna un atributo con el mismo nombre, el suyo gana: la búsqueda empieza por la instancia.
:::

> Con listas y otros objetos mutables, lo compartido puede tener efectos sorprendentes.

???
El caso de la pregunta anterior es el segundo: `self.observaciones.append` no asigna nada nuevo a la instancia, modifica la lista que está en la clase.

Transición: con la serie armada, se pueden poner los cálculos dentro.

# Rendimientos y volatilidad {seccion=estadistica}

> ¿Qué gana un estadístico con que la serie calcule sus propios rendimientos?

???
Unos 13 minutos. El capítulo marca esta sección como consulta si no alcanza el tiempo; con 90 minutos cabe.

## Los rendimientos logarítmicos se suman a lo largo del periodo

$$ R_t = \frac{P_t}{P_{t-1}} - 1 \qquad r_t = \ln\frac{P_t}{P_{t-1}} $$

$$ \sum_{t=1}^{n} r_t = \sum_{t=1}^{n} \ln\frac{P_t}{P_{t-1}} = \ln\frac{P_n}{P_0} $$

Simple y logarítmico casi coinciden en cambios pequeños. La suma funciona porque la suma de logaritmos es el logaritmo del producto, y los cocientes se cancelan en cadena.

???
Derivarlo en el tablero con tres valores: P0, P1, P2. Es la propiedad que se comprueba con los datos en dos diapositivas.

Transición: así queda dentro de la serie.

## Los cálculos son métodos: usan los datos que la serie ya ordenó

```python src/serie.py {resaltar=4,9,11-12}
def rendimientos(self, logaritmicos: bool = False) -> list[float]:
    v = self.valores()
    if logaritmicos:
        return [math.log(b / a) for a, b in zip(v, v[1:])]
    return [b / a - 1 for a, b in zip(v, v[1:])]

def volatilidad(self, ventana: int) -> list[float]:
    r = self.rendimientos(logaritmicos=True)
    if not 2 <= ventana <= len(r):
        raise ValueError(…)
    return [statistics.stdev(r[i - ventana:i])
            for i in range(ventana, len(r) + 1)]
```

???
Se quitaron las docstrings, se abrevió el mensaje del error con «…» y se partió el último return. `volatilidad(5)` calcula, para cada ventana de cinco rendimientos consecutivos, su desviación estándar muestral (statistics.stdev). Es la medida de dispersión que el capítulo 8 volverá configurable. `valores()` devuelve la lista de valores en el orden de la serie.

Transición: comprobemos la derivación con noviembre.

## La suma de los 16 rendimientos logarítmicos da el rendimiento de todo el periodo {.dato cifra="0,094502" fuente="Capítulo 3, §4: rendimientos.py, con la muestra trm_2026_11.json"}

La suma de `logs` y el logaritmo del cociente entre el último valor y el primero imprimen lo mismo.

???
La salida es `0.094502 0.094502`. Los primeros rendimientos simples son 0,0165, -0,0045 y 0,0022; los logarítmicos, 0,0164, -0,0045 y 0,0022: casi iguales, como se dijo.

Transición: ahora la volatilidad móvil, con una cifra que salta.

## La última volatilidad, 0,0241, es más del doble de las anteriores. ¿Por qué? {.pregunta tipo=E7}

`noviembre.volatilidad(5)` termina en `…, 0.0109, 0.0105, 0.0087, 0.0072, 0.0241`

- Un error de redondeo al calcular la desviación estándar
- Que la ventana de 5 es demasiado corta para medir
- Que la última fila abarca tres días en vez de uno
- Los saltos de la TRM entre el 24 y el 28

::: respuesta
**Los saltos de la TRM entre el 24 y el 28.** La última ventana incluye la subida a 3630,89 y la caída a 3498,46, y la desviación estándar mide esa dispersión.
:::

???
Es el ejercicio E7 de la sección 4. El intervalo de la última fila influye en cómo se lee el rendimiento, pero no explica por sí solo el salto: es el tema de la diapositiva siguiente.

Transición: ojo con llamar «diario» a lo que no lo es.

## Un rendimiento entre dos filas no es un rendimiento diario {fuente="Capítulo 3, §4"}

- Cada fila de la TRM es un **intervalo de vigencia**: la del 7 de noviembre rige hasta el 9
- Entre dos filas consecutivas puede haber uno, dos o tres días
- Para comparar periodos hay que decidir el paso de tiempo
- Esa decisión es **estadística**, no de programación: es el tema del capítulo 7

???
Por eso el docstring de `rendimientos()` lo advierte: «entre observaciones consecutivas (no entre días)».

Transición: falta decir de dónde salen las observaciones.

# Fuentes intercambiables {seccion=herencia}

> En clase a veces no hay internet. ¿Cómo se cambia de fuente sin cambiar el resto del programa?

???
Unos 23 minutos. Sección 5. Las pruebas tampoco deben depender de la red (semana 2).

## La serie *tiene* observaciones; cada fuente *es una* `FuenteTRM` {fuente="Python Software Foundation (s. f.-c), §9.5; (s. f.-g), «duck-typing»"}

![Figura 2. Composición frente a herencia en trm-api](recursos/m3/herencia-1.svg){alto=420}

???
Es la figura 2. A la izquierda, lo de la sección 3; a la derecha, lo nuevo. Una clase base dice qué sabe hacer toda fuente y cada hija lo hace a su manera: la API real y la muestra guardada en un archivo.

Transición: la base es casi vacía, y eso es lo que importa.

## La base abstracta declara qué debe saber hacer toda fuente {fuente="Python Software Foundation (s. f.-a), @abstractmethod; (s. f.-b), NotImplementedError"}

```python src/fuentes.py {resaltar=4-6}
from abc import ABC, abstractmethod
from datetime import date

class FuenteTRM(ABC):
    @abstractmethod
    def pedir(self, desde: date, hasta: date) -> list[dict]:
        """Filas tal como llegan de la API (texto)."""
```

???
Recortado: los demás imports y la docstring de la clase. La alternativa clásica es que el método de la base lance `NotImplementedError`, que es lo que la documentación pide a los métodos abstractos de una clase base definida por el usuario; pero así el error aparece al llamar el método, no al crear el objeto.

Transición: ¿qué se gana con el decorador?

## ¿Qué se gana al marcar `pedir` con `@abstractmethod`? {.pregunta tipo=E8}

- Que `pedir` se ejecute más rápido en las hijas
- Que nadie pueda crear una fuente sin `pedir`
- Que las hijas no necesiten escribir `pedir`
- Que `construir_serie` solo acepte hijas de `FuenteTRM`

::: respuesta
**Que nadie pueda crear una fuente sin `pedir`.** Una clase con métodos abstractos sin implementar no se puede instanciar: `TypeError: Can't instantiate abstract class FuenteTRM…` aparece al crear el objeto, no al usarlo.
:::

???
Es una de las preguntas de «Comprueba lo que entendiste» (sección 9). La cuarta opción es el gancho para lo que sigue: `construir_serie` acepta cualquier objeto con `pedir`.

Transición: las dos hijas.

## Cada hija cumple `pedir` a su manera {.denso}

```python src/fuentes.py {resaltar=1,7}
class FuenteDatosGov(FuenteTRM):
    def __init__(self, timeout: float = 10.0) -> None:
        self.timeout = timeout
    def pedir(self, desde: date, hasta: date) -> list[dict]:
        return fuente.pedir_trm(desde, hasta, timeout=self.timeout)

class FuenteMuestra(FuenteTRM):
    def __init__(self, ruta: str | pathlib.Path) -> None:
        self.ruta = pathlib.Path(ruta)
    def pedir(self, desde: date, hasta: date) -> list[dict]:
        filas = json.loads(self.ruta.read_text(encoding="utf-8"))
        return [f for f in filas
                if f["vigenciahasta"][:10] >= desde.isoformat()
                and f["vigenciadesde"][:10] <= hasta.isoformat()]
```

???
Recortado: docstrings y líneas en blanco, y la condición va partida. `FuenteDatosGov` usa `pedir_trm` del capítulo 2; `FuenteMuestra` lee la respuesta guardada: para clase sin conexión y para las pruebas. Las dos devuelven las filas tal como llegan, en texto.

Transición: ¿quién las usa?

## `construir_serie` no pregunta de qué tipo es la fuente {fuente="Capítulo 3, §5: src/fuentes.py y usar_fuentes.py"}

```python src/fuentes.py y usar_fuentes.py {resaltar=3,6,12}
def construir_serie(origen, desde: date, hasta: date) -> SerieTRM:
    return SerieTRM([ObservacionTRM(**fuente.a_registro(f))
                     for f in origen.pedir(desde, hasta)])

class FuenteFija:                      # no hereda de nada
    def pedir(self, desde, hasta):
        return [{"valor": "3000",
                 "vigenciadesde": "2026-11-02T00:00:00.000",
                 "vigenciahasta": "2026-11-02T00:00:00.000"}]

print(construir_serie(FuenteFija(), date(2026, 11, 1), date(2026, 11, 30)))
#> <SerieTRM: 1 observación, 2026-11-02 a 2026-11-02>
```

???
`construir_serie` vive en `src/fuentes.py` y `FuenteFija` en `usar_fuentes.py`; se juntan aquí y se quitó la docstring. Con las dos hijas, `FuenteMuestra` y `FuenteDatosGov`, la salida fue la misma: 17 observaciones, del 2026-10-31 al 2026-11-30 (ejecutado el 2026-12-07).

Transición: esa es la lección.

## El polimorfismo viene de usar la interfaz; la herencia aporta el error temprano {.idea fuente="Python Software Foundation (s. f.-g), «duck-typing»"}

*Duck typing*: no se mira el tipo del objeto; simplemente se usa el método.

???
`FuenteFija` no hereda de nada y funciona. La herencia de `FuenteTRM` no es lo que hace posible el polimorfismo: lo que aporta es que, si a una fuente le falta `pedir`, falle al crearla. Al poner el acento en las interfaces y no en los tipos, se permite la sustitución polimórfica.

Transición: queda un cuidado cuando la hija tiene su propio `__init__`.

## ¿En qué orden se imprimen los mensajes de `FuenteConTimeout(10)`? {.pregunta tipo=E1 .denso}

```python
class Fuente:
    def __init__(self):
        print("1. Fuente.__init__")
        self.peticiones = 0
class FuenteConTimeout(Fuente):
    def __init__(self, timeout):
        print("2. FuenteConTimeout.__init__ empieza")
        super().__init__()
        self.timeout = timeout
        print("3. FuenteConTimeout.__init__ termina")
f = FuenteConTimeout(10)
print(f.peticiones, f.timeout)
```

::: respuesta
**2, 1, 3 y luego `0 10`.** La hija empieza primero; `super().__init__()` ejecuta el de la base y vuelve.
:::

???
Es la traza de la sección 5; se quitaron las líneas en blanco. Si la hija escribe su `__init__`, el de la base solo corre si lo llama con `super().__init__()`. Sin esa línea, `f.peticiones` no existiría. Los números del texto no son el orden.

Transición: una decisión de diseño con sabor estadístico.

## Necesita varianza poblacional y muestral de la misma serie. ¿Cómo lo diseña? {.pregunta tipo=E8}

- Un método `varianza(muestral=True)`, como el `ddof` de NumPy
- Dos subclases, `SeriePoblacion` y `SerieMuestra`, que redefinen `varianza()`
- Una clase base abstracta con `varianza()` y dos hijas
- Siempre la muestral: la poblacional no se usa nunca

::: respuesta
**Un método `varianza(muestral=True)`.** Población frente a muestra cambia el estimador, no el tipo de dato. Un parámetro lo expresa sin duplicar la serie.
:::

???
Es el ejercicio E8 de la sección 5: una para un informe y la otra para un intervalo de confianza. La herencia sirve cuando los objetos se comportan distinto pero se usan igual, como las dos fuentes.

Transición: así lo resuelven las librerías.

## Las librerías resuelven el estimador sin herencia {columnas=3:2 fuente="Python Software Foundation (s. f.-h), variance() y pvariance(); NumPy Developers (s. f.), parámetro «ddof»"}

```python ddof.py
import statistics
import numpy as np

datos = [3182.99, 3235.59, 3221.19, 3228.26, 3237.83]
print(round(statistics.pvariance(datos), 2),
      round(statistics.variance(datos), 2))
print(round(np.var(datos), 2),
      round(np.var(datos, ddof=1), 2))
#> 398.69 498.37
#> 398.69 498.37
```

|||

- Biblioteca estándar: dos funciones, `pvariance` y `variance`
- NumPy: un solo argumento; el divisor es \(N - \text{ddof}\)

???
Las dos librerías dan las mismas dos cifras. Señalar que `np.var` sin argumentos da la poblacional.

Transición: todo esto es el idioma de las tres librerías que vienen.

# El cimiento del curso {seccion=cimiento}

> Pydantic, FastAPI y SQLAlchemy le piden describir sus datos con clases. ¿Qué hace cada una con esa descripción?

???
Unos 10 minutos. Sección 6.

## La anotación de tipo sirve a cuatro herramientas {fuente="Python Software Foundation (s. f.-e), decorador @dataclass; Ramírez (s. f.-b), «Results»; SQLAlchemy (s. f.), «DeclarativeBase»; Capítulo 3, §6, lo de Pydantic"}

![Figura 3. El camino de una anotación de tipo a lo largo del curso](recursos/m3/cimiento-1.svg){alto=400}

???
Es la figura 3. Lo de Pydantic sale de la ejecución de la sección 6, que viene ahora. Cada herramienta hace algo distinto con la anotación. Advertir que en SQLAlchemy no se escribe `valor: float`, sino `Mapped[float]`, como se verá en el capítulo 9: con la anotación simple, un modelo declarativo falla.

Transición: empecemos por el caso que la dataclass dejó pasar.

## La misma observación, como modelo de Pydantic, recibe `"tres mil"`. ¿Qué pasa? {.pregunta etiqueta="Pregunta para la clase"}

```python
class ObservacionTRM(BaseModel):
    valor: float
    desde: date
    hasta: date

ObservacionTRM(valor="tres mil", desde="ayer", hasta=None)
```

::: respuesta
**Se niega** y explica tres errores, uno por campo, con un `ValidationError`.
:::

???
Dejar que respondan recordando la idea de la sección 2: `@dataclass` lo aceptó. Aquí solo cambia la base, `BaseModel`.

Transición: y con texto bien escrito, además convierte.

## Pydantic comprueba la anotación y convierte al crear el objeto {fuente="Capítulo 3, §6: observacion_pydantic.py; Pydantic (s. f.), introducción"}

```python observacion_pydantic.py {resaltar=1-2,6}
print(ObservacionTRM(valor="3182.99",
                     desde="2026-10-31", hasta="2026-11-03"))
#> valor=3182.99 desde=datetime.date(2026, 10, 31)
#> hasta=datetime.date(2026, 11, 3)
try:
    ObservacionTRM(valor="tres mil", desde="ayer", hasta=None)
except ValidationError as error:
    print(error.error_count(), "errores:",
          [e["type"] for e in error.errors()])
#> 3 errores: ['float_parsing', 'date_from_datetime_parsing', 'date_type']
```

Se escribe como una dataclass, pero **no es una**.

???
Con el texto `"3182.99"` y las fechas en texto, convirtió cada campo; es lo que la semana 2 hacía a mano con `a_registro`. Pydantic ofrece aparte sus propias dataclasses con validación y aclara que no reemplazan a sus modelos.

Transición: las otras dos librerías hacen lo suyo con la misma sintaxis.

## FastAPI lee la clase como contrato; SQLAlchemy, como tabla {columnas=1:1 .arriba fuente="Ramírez (s. f.-b), «Results»; (s. f.-a), «Override request validation exceptions»; SQLAlchemy (s. f.), «DeclarativeBase»"}

### FastAPI (semana 6)

- Si la función recibe un modelo de Pydantic: lee el cuerpo como JSON, convierte y valida
- Genera los esquemas de la documentación automática
- Si los datos no son válidos, lanza un error que ya trae su manejador

|||

### SQLAlchemy (semana 9)

- `class Base(DeclarativeBase): pass`, y cada modelo hereda de `Base`
- Al heredar, la clase queda preparada como mapeo declarativo
- Con `__tablename__` y sus columnas, se asocia a una tabla

???
En SQLAlchemy la herencia tiene otro propósito que en las fuentes: no se trata de redefinir métodos, sino de que la librería se entere de que la clase existe. Desde la semana 4 se escriben menos funciones y más clases que describen la forma de los datos; muchas las instancia el framework cuando llega una petición.

Transición: antes de que lo haga su proyecto, ordenemos el recorrido completo.

# Su proyecto en clases {seccion=practica}

> La observación, la serie y la fuente, cada una con su responsabilidad. ¿En qué orden trabajan?

???
Unos 10 minutos de cierre y luego la práctica con el tiempo restante de la sesión.

## Ordene lo que pasa en `construir_serie(FuenteMuestra(ruta), desde, hasta).volatilidad(5)` {.pregunta tipo=E5}

- `SerieTRM([...])` las guarda ordenadas por fecha
- `serie.volatilidad(5)` calcula sobre los rendimientos logarítmicos
- `origen.pedir(desde, hasta)` devuelve las filas en texto
- `ObservacionTRM(**registro)` crea cada observación
- `fuente.a_registro(f)` convierte cada fila (semana 2)

::: respuesta
**`pedir` → `a_registro` → `ObservacionTRM` → `SerieTRM` → `volatilidad`.** Nada se convierte antes de pedirse, y la serie no existe hasta que hay observaciones.
:::

???
Es el ejercicio «Ordena la construcción de la serie» de la sección 7.

Transición: eso mismo, con sus datos.

## El reto: su proyecto queda en observación, serie y fuente

::: flujo
1. **`src/serie.py`** — La observación congelada y la serie que la contiene, con `__len__`, `__iter__`, `__getitem__` y `__repr__`
2. **Métodos** — Las funciones de `limpieza.py` que trabajan sobre la serie pasan a ella
3. **`src/fuentes.py`** — Base abstracta con `pedir`: la API y la muestra congelada
4. **`tests/`** — Sin red, incluida la que comprueba que la base no se instancia
:::

**Entrega:** el enlace al repositorio, con commits con sentido.

???
El enunciado completo está en la sección 7. Cómo saber que está bien: con el Wi-Fi apagado, `python -m pytest` pasa; crear la base lanza `TypeError`; `len`, `for` y la selección por fechas funcionan y `print` muestra algo útil; ninguna lista es atributo de clase, ninguna función de análisis imprime y `mypy src` no encuentra errores. Si alguien se atasca, la etiqueta `cap-03` de trm-api, pero cada uno escribe su versión. La sección 8, generar clases con Gemini, es consulta: sirve para leer una clase ajena buscando atributos mutables de clase.

Transición: volvamos a las tres preguntas.

## Lo que se lleva hoy {.cierre}

- **¿De qué fechas son?** La serie lo sabe: guarda observaciones con `desde` y `hasta`
- **¿Están ordenadas?** Sí: se ordenan al crear la `SerieTRM`
- **¿Quién las validó?** La clase todavía no: sigue en `a_registro`, hasta Pydantic
- Composición para «tiene»; herencia para «es una»; la base abstracta avisa temprano
- Una clase es un dato que sabe lo que puede hacer consigo mismo

???
Contrastar con las respuestas del principio: un nombre de variable o un comentario no responden ninguna de las tres. La tercera queda abierta a propósito: en la semana 4 la observación pasa a ser un modelo de Pydantic, con la misma clase y las mismas anotaciones, y `a_registro` desaparece. Tarea: el reto de la sección 7.
