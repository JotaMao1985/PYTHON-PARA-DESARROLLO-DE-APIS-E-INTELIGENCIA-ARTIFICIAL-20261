---
modulo: ../../1_Python_para_APIS_IA.html
agenda: si
duracion: 90
lema: No va a escribir una API hoy. Va a montar el sitio donde va a vivir.
---

<!--
  Semana 1 · Del script al entorno de producción. 90 minutos de exposición, decisión del
  docente (el reparto del material habla de 60); el resto de la sesión es la práctica de la
  sección 7.

  El arco:
  · La pregunta: su código corre en su portátil; ¿qué tiene que dejar fijado hoy para que corra
    igual en una máquina a la que nadie puede preguntarle nada?
  · Lo que hace falta: la versión exacta de Python y lo que las anotaciones no hacen (2), un
    entorno con las dependencias fijadas (3), saber qué queda fuera del entorno (4), una
    historia en Git sin secretos (5) y decoradores que validen la entrada (6).
  · La respuesta, en el cierre: se fijan la versión y los paquetes (sin garantizar un entorno
    idéntico) y la historia va en Git; lo que el entorno no fija lo fija una imagen; y lo que
    llega de fuera se comprueba al ejecutar.

  Quedan en el material: la figura interactiva de cada sección, la lista de referencias, el
  pyproject.toml en detalle (solo se nombra), la lista «Antes de dar por terminado» de la síntesis
  y «Para practicar». El ejercicio «Ordena el arranque de un proyecto» (§3) no se proyecta.

-->

## Su código corre en su portátil. ¿Qué fija para que corra igual en otra máquina? {.gancho etiqueta="La pregunta de hoy"}

El proyecto del curso termina en una URL pública: alguien la abre desde otra máquina, con otro sistema operativo, sin poder preguntarle nada.

???
Es la motivación de la sección 1. Dejar la pregunta abierta y pedir respuestas rápidas: «la versión», «las librerías», «le mando el notebook». Anotarlas en el tablero: el cierre vuelve a ellas. No van a escribir una API hoy: van a montar el sitio donde va a vivir.

Transición: entre un script que corre aquí y un servicio que corre en cualquier parte hay cuatro piezas.

## Entre el script y el servicio hay cuatro piezas, y son las de hoy

::: flujo
1. **Versión** — Python 3.14.10, la que fija el curso
2. **Entorno** — Aísla las dependencias del proyecto
3. **Repositorio** — Guarda su historia
4. **Decoradores** — La base sintáctica de lo que viene
:::

Al terminar la sesión, el repositorio del proyecto integrador existe: con entorno, dependencias fijadas y sus primeros commits.

???
Los decoradores parecen el tema menor y son el que más van a ver: FastAPI declara cada ruta con uno y Pydantic valida campos con otro. Vuelven en las semanas 4, 6, 8 y 9. Lo que entregan esta semana es el enlace al repositorio, con lo que pide el reto de la sección 7; la semana 2 lo usa para hacer la primera petición HTTP.

Transición: la primera pieza es la versión.

# La versión y lo que no hace {seccion=version}

> Si el archivo es el mismo, ¿por qué podría comportarse distinto en otra máquina?

???
Unos 21 minutos. La respuesta corta: un análisis no lo produce solo el código, lo produce el código ejecutado por un intérprete concreto.

Transición: empezar con una pregunta.

## ¿Por qué el curso fija Python 3.14.10 y no solo «Python 3»? {.pregunta etiqueta="Pregunta para la clase"}

- Porque es la versión más rápida de Python y eso acorta el tiempo de los análisis
- Porque las versiones anteriores de Python ya no se pueden descargar ni instalar
- Porque la sentencia `match` solo existe a partir de Python 3.14
- Para que el mismo código se ejecute igual en su máquina y en el despliegue

::: respuesta
**Para que el mismo código se ejecute igual en su máquina y en el despliegue.** Es una decisión de reproducibilidad. `match` existe desde la 3.10.
:::

???
Es la primera pregunta de «Comprueba lo que entendiste» (sección 8), adelantada. Que voten antes de revelar. Insistir en el número de parche: no se dice «Python», se dice 3.14.10.

Transición: fijar una versión es una cosa; elegir esa tiene tres razones que se pueden comprobar.

## La 3.14 tiene soporte hasta 2030; la 3.11 termina en 2027 {fuente="Python Software Foundation (s. f.-d), «Supported versions»"}

![Soporte de cada versión de Python el 11 de noviembre de 2026](recursos/m1/version-1.svg){alto=420}

???
Es la figura 1. Cada barra va del primer lanzamiento al fin de vida. En amarillo, las que solo reciben parches de seguridad; en verde, las que reciben corrección de errores.

Transición: el soporte es la primera razón; hay dos más.

## La versión se elige por tres razones que se pueden comprobar {fuente="Python Software Foundation (s. f.-d), «Supported versions»; Mueller et al. (s. f.), «Description»; Render (s. f.), «Current default Python version»"}

| Razón | El dato |
|---|---|
| Soporte | La 3.14 recibe corrección de errores; fin de vida, octubre de 2030 |
| Ecosistema | NumPy, SciPy y Matplotlib, entre otros, recomiendan dejar cada versión a los tres años: según esa regla, la 3.11, en octubre de 2025 |
| Despliegue | Render usa por defecto la 3.14.10 en los servicios creados desde el 3 de noviembre de 2026 |

???
Una cohorte que use la 3.11 en 2027 trabajaría con librerías congeladas: salió en octubre de 2022. Render es la plataforma de la semana 12.

Transición: ¿y qué es lo que la versión no da?

## Fijar la versión no hace el código correcto ni rápido: lo hace el mismo en todas partes {.idea fuente="Python Software Foundation (s. f.-f), sección «Faster CPython»"}

La 3.11 se anunció un 25 % más rápida que la 3.10 en promedio: una media con un compilador y un sistema concretos, no una promesa sobre su programa.

???
La cifra del 25 % se midió con el conjunto de referencia pyperformance, compilada con GCC en Ubuntu Linux. Cuando una versión nueva promete velocidad, conviene leer la letra pequeña.

Transición: hay otra cosa que Python escribe y no cumple.

## La función pide una lista de `float` y recibe una tupla de enteros. ¿Qué pasa al ejecutar? {.pregunta tipo=E2}

```python promedio.py
def promedio(valores: list[float]) -> float:
    return sum(valores) / len(valores)


print(promedio((2, 4, 9)))   # una tupla de enteros, no una lista de float
```

::: respuesta
**Imprime 5.0, sin quejarse.** Las anotaciones de tipo declaran lo que entra y lo que sale, pero Python no las comprueba al ejecutar.
:::

???
Pedir que escriban la salida antes de revelar. Lo que va después de los dos puntos y de la flecha son anotaciones de tipo. Se escriben con los tipos de siempre: list[float] desde la 3.9 e int | str desde la 3.10. Demostrarlo en vivo si hay tiempo.

Transición: si el intérprete no se queja, ¿quién sí?

## `mypy` señala el error sin ejecutar el programa {fuente="Jukka Lehtosalo and mypy contributors (s. f.), portada"}

```shell Terminal
$ mypy promedio.py
#> promedio.py:5: error: Argument 1 to "promedio" has
#>   incompatible type "tuple[int, int, int]";
#>   expected "list[float]"  [arg-type]
#> Found 1 error in 1 file (checked 1 source file)
```

- Es un **verificador de tipos estático**: trabaja aparte del intérprete
- **Pydantic**, en la semana 4, sí hace cumplir las anotaciones al ejecutar, sobre lo que llega de fuera

???
La línea del mensaje se partió para que quepa. La línea 5 es la del print: el archivo tiene dos líneas en blanco después de la función.

Transición: y cuando el dato llega de fuera sin saber si viene completo, hay una herramienta del lenguaje.

## `match` compara la forma de un dato y saca sus partes {fuente="Bucher y van Rossum (2020), encabezado"}

```python clasificar.py {resaltar=3-4,10}
def clasificar_registro(registro: object) -> str:
    match registro:
        case {"ticker": str(ticker),
              "precio": int() | float() as precio} if precio > 0:
            return f"válido: {ticker} a {precio}"
        case {"ticker": str(), "precio": _}:
            return "precio no válido"
        case {"ticker": str()}:
            return "falta el precio"
        case _:
            return "estructura desconocida"
```

???
Existe desde Python 3.10. No es un switch: compara con formas (un diccionario con tales claves, una lista de tal largo). Se quitó la docstring y se partió el primer case. Preguntar en voz alta, antes de pasar: ¿qué devuelve con {"ticker": "AAPL", "precio": 0}? Respuesta: «precio no válido», porque la guarda precio > 0 es falsa.

Transición: hay dos reglas para leerlo.

## El orden importa: gana el primer `case` que encaje {fuente="Python Software Foundation (s. f.-a), §8.6.4.9, «Mapping Patterns»"}

- Los casos se leen de arriba abajo
- Un patrón de diccionario encaja si están **todas las claves que nombra** y sus valores encajan
- La lista `["AAPL", 189.5]` no es un diccionario: solo la atrapa `case _`
- Con `{"ticker": "MSFT"}` la función responde «falta el precio»

???
Los cinco registros del material dan: válido, precio no válido, falta el precio, estructura desconocida y estructura desconocida. La segunda regla es la que rompe el ejercicio que sigue.

Transición: con esas dos reglas, encuentren el fallo.

## Debía marcar `"error"` solo sin valor y marca las tres observaciones. ¿Qué línea falla? {.pregunta tipo=E3}

```python {tam=0.95}
def clasificar(obs: dict) -> str:
    match obs:
        case {"valor": None} | {}:
            return "error"
        case {"z": z} if abs(z) > 3:
            return "atípico severo"
        case _:
            return "válido"
```

Entrada: `[{"z": 0.5}, {"z": 3.2}, {"valor": None}]`

::: respuesta
**La línea 3.** `{}` no nombra ninguna clave, así que encaja con cualquier diccionario y, como va primero, se lo lleva todo.
:::

???
Es el ejercicio «Diagnostica el clasificador» de la sección 2. Es un error silencioso: el programa no falla, clasifica mal todo. En un servicio, cada dato bueno se rechazaría y nadie lo notaría hasta revisar los resultados.

Transición: ya está la versión; faltan las librerías.

# Entornos y dependencias {seccion=entornos}

> Dos proyectos suyos necesitan versiones distintas de la misma librería. ¿Cuál instala?

???
Unos 14 minutos.

Transición: ninguna de las dos en el Python del computador: cada proyecto con su entorno.

## Un entorno virtual fija los paquetes, y nada de lo que está debajo {fuente="Python Software Foundation (s. f.-e), §12.1; Docker (s. f.-c), «What is a container?»"}

![Qué capa fija cada herramienta](recursos/m1/entornos-1.svg){alto=360}

Es un directorio con su instalación de Python y sus propios paquetes. El intérprete ya debe estar instalado.

???
Es la figura 2. La herramienta para crearlo es el módulo venv. Un entorno resuelve los conflictos entre paquetes, pero no garantiza que el código dé lo mismo en cualquier máquina; eso queda para la sección 4.

Transición: así se crea.

## Se crea, se activa y solo entonces se instala {columnas=1:1 .arriba}

```shell macOS y Linux
python3.14 -m venv .venv
source .venv/bin/activate
python --version  # Python 3.14.x
pip install numpy==2.5.4 scipy==1.18.1
```

|||

```shell Windows (PowerShell)
py -3.14 -m venv .venv
.venv\Scripts\Activate.ps1
python --version  # Python 3.14.x
pip install numpy==2.5.4 scipy==1.18.1
```

???
Hacerlo en vivo. El nombre .venv es una convención: empieza por punto y va en el .gitignore, porque el entorno se reconstruye, no se comparte; se comparte la lista de lo que hay que instalar. Medido el 2026-11-11 en macOS: un entorno nuevo ocupa 13 MB con Python 3.14.4 y 21 MB con 3.11; no tomar la cifra como regla.

Transición: esa lista se puede pedir a pip.

## Instaló tres paquetes y `pip freeze` lista ocho. ¿Por qué? {.pregunta etiqueta="Pregunta para la clase"}

- Porque `pip freeze` repite cada paquete una vez por cada versión que tuvo
- Porque incluye los paquetes del Python del sistema, fuera del entorno
- Porque lista también las dependencias de sus paquetes
- Porque cuenta por separado el paquete, su documentación y sus pruebas

::: respuesta
**Porque lista también las dependencias de sus paquetes.** Escribe lo instalado en el entorno, y ahí están las dependencias de las dependencias.
:::

???
Los tres paquetes del ejemplo son numpy, scipy y mypy. Que respondan antes de ver la salida.

Transición: esta es la salida real.

## Tres paquetes pedidos, ocho líneas congeladas {columnas=1:1 fuente="The pip developers (s. f.-a), «Description»"}

```text pip freeze (salida real, 2026-11-11)
ast_serialize==0.13.1
librt==0.16.0
mypy==2.4.1
mypy_extensions==1.2.0
numpy==2.5.4
pathspec==1.1.1
scipy==1.18.1
typing_extensions==4.16.0
```

|||

- Pedidos: `numpy`, `scipy` y `mypy`
- Las otras cinco líneas llegaron como dependencias
- El formato es el de un archivo de requisitos

???
Señalar en el bloque las tres que sí pidieron.

Transición: entonces, ¿qué se pone en requirements.txt?

## En el curso, `requirements.txt` se escribe a mano, con versión exacta {fuente="The pip developers (s. f.-b), «Pinning the package versions» y «Using a wheelhouse»"}

- Se escribe **solo lo que el proyecto usa**: `numpy==2.5.4`
- Ni `pip freeze` ni la lista a mano garantizan un entorno idéntico
- Fijar versiones supone que nadie cambia un paquete sin subir su número
- Los paquetes compilados suelen ser propios de un sistema y una arquitectura

> Se fijan versiones; no se fija la máquina.

???
Las dos maneras son congelar con pip freeze o escribir la lista a mano.

Transición: ¿y conda?

## Se usa `venv` porque es lo que usa el despliegue

| | venv + pip | conda |
|---|---|---|
| Viene con Python | Sí | No: se instala aparte |
| Instala | Paquetes de Python (PyPI) | Paquetes de Python y de otros lenguajes, con sus bibliotecas compiladas |
| Lo usa el despliegue del curso | Sí (Render y la imagen de la semana 11) | No |

???
conda tiene su lugar y algunas creencias envejecieron (Rodríguez-Guerra, 2023; documentación de GeoPandas): desde la 23.10 su resolvedor por defecto es libmamba. Y librerías que antes «pedían» conda, como GeoPandas, hoy se instalan bien con pip. Se instala aparte con Miniforge o Anaconda.

Transición: queda lo que el entorno no fija.

# Cuando un entorno no basta {seccion=contenedor}

> El sistema operativo y el intérprete los pone la máquina. ¿Y si esa máquina no es suya?

???
Unos 5 minutos. El material la deja como consulta y adelanta la semana 11: aquí solo el criterio.

Transición: con la figura de las capas en la cabeza, decidan.

## El mismo análisis, para una compañera y para un servidor. ¿Entorno o contenedor? {.pregunta tipo=E8}

**(a)** Una compañera con Windows quiere correr su análisis (numpy, scipy y pandas).

**(b)** El mismo análisis debe correr como servicio en un servidor que usted no administra.

::: respuesta
**(a) Entorno; (b) contenedor.** A ella le basta `requirements.txt` fijado: solo quiere correrlo, no desplegarlo, y pedirle Docker es ganar poco. En el servidor no se controla qué hay instalado, y la imagen fija el intérprete y las bibliotecas del sistema.
:::

???
Es el reto «¿Entorno o contenedor?» de la sección 4. Que escriban la respuesta y el porqué antes de revelar. Aun con contenedor, se fija por versión exacta y, si la reproducibilidad es crítica, por digest.

Transición: ¿qué trae y qué no trae esa imagen?

## Un contenedor trae intérprete y bibliotecas, pero no el núcleo {fuente="Docker (s. f.-c), «Comparing Containers and Virtual Machines»; Docker (s. f.-a), «Pull an image by digest (immutable identifier)»; Docker (s. f.-b), etiquetas 3.14"}

- Su imagen trae bibliotecas del sistema, intérprete y paquetes
- El núcleo es el de la máquina anfitriona: **no es una máquina virtual**
- Una imagen tiene etiqueta, como `python:3.14.10-slim-bookworm`, y un **digest** inmutable
- Pedirla por el digest es la forma más estricta de pedir siempre la misma

???
La etiqueta es la que publica la imagen oficial de Python y la que usará el curso en la semana 11. Construir imágenes y escribir un Dockerfile es materia de esa semana.

Transición: ya se puede reconstruir el entorno; falta guardar la historia del proyecto.

# Git para una sola persona {seccion=git}

> Si mañana borra un archivo por error, o sube una clave sin querer, ¿qué queda?

???
Unos 14 minutos.

Transición: primero, dos nombres que se confunden.

## Git vive en su máquina; GitHub guarda una copia {columnas=1:1 fuente="Chacon y Straub (2014), §1.3; GitHub (s. f.), plan «Free»"}

### Git
- El programa de control de versiones que se instala
- Casi todo lo hace con archivos locales, sin red

|||

### GitHub
- Un servicio que guarda una copia en la nube
- En el curso: respaldo y punto de despliegue en la semana 12
- Su plan gratuito incluye repositorios privados

???
El curso usa Git como lo usa un solo desarrollador: su historia y sus commits.

Transición: dentro de Git, un archivo pasa por tres zonas.

## Cada comando mueve los cambios una zona a la derecha {fuente="Chacon y Straub (2014), §1.3"}

![Las tres zonas de un proyecto Git y el remoto](recursos/m1/git-1.svg){alto=360}

Un archivo está modificado, preparado o confirmado.

???
Es la figura 3. Las tres primeras cajas viven en su máquina; la cuarta es una copia de respaldo.

Transición: los cuatro comandos que van a usar.

## Cuatro comandos, y uno de ellos no mueve nada

| Comando | Lo que hace |
|---|---|
| `git add analisis.py` | Pasa el archivo del directorio de trabajo al área de preparación |
| `git commit -m "…"` | Guarda lo preparado como una versión en el repositorio local |
| `git push` | Copia los commits locales al repositorio remoto |
| `git status` | Muestra en qué zona está cada archivo; no mueve nada |

???
Es el ejercicio de emparejar de la sección 5. Se puede tapar la segunda columna y pedirla al grupo.

Transición: así se ve el primer commit.

## El primer commit sale de `git init`, `git add` y `git commit` {fuente="Git (s. f.), «--initial-branch»"}

```shell riesgo-api (salida real, git 2.54) {resaltar=1,3,8-9}
$ git init
#> Initialized empty Git repository in .../riesgo-api/.git/
$ git status
#> Untracked files:
#> 	.gitignore
#> 	requirements.txt
#> 	src/
$ git add .
$ git commit -m "Estructura inicial del proyecto"
#> [main (root-commit) afa30ad] Estructura inicial del proyecto
#>  3 files changed, 7 insertions(+)
```

???
Salida recortada: sin «On branch main», «No commits yet», las ayudas, «nothing added to commit…» y las líneas «create mode». El identificador afa30ad será otro en cada máquina, porque depende del contenido, la fecha y el autor. La rama se llama main porque esta versión de Git la nombra así; si el suyo crea master, se renombra con git branch -M main antes de conectarla a GitHub.

Transición: miren la primera línea de los archivos sin seguimiento. ¿Para qué el .gitignore?

## Borró un `.env` con una clave que ya había subido a un repositorio público. ¿Qué falta? {.pregunta etiqueta="Pregunta para la clase"}

- Nada más: al borrarlo y hacer un commit nuevo, la clave desaparece
- Revocar la clave: el archivo sigue en la historia del repositorio
- Hacer `git pull` para que el remoto se sincronice con el borrado local
- Cambiar el nombre del repositorio para que el enlace antiguo deje de servir

::: respuesta
**Revocar la clave: el archivo sigue en la historia del repositorio.** Borrarlo no basta.
:::

???
Es la cuarta pregunta de «Comprueba lo que entendiste». La única protección real es revocar la clave y, de ahí en adelante, tener .env en el .gitignore.

Transición: por eso el orden importa.

## El `.gitignore` se escribe antes del primer `git add` {.idea icono=fa-lock}

Con `.venv/`, `.env`, `__pycache__/` y los datos: lo que entra en un commit queda en la historia, aunque después se borre.

???
Dejarla unos segundos. Es lo primero que hacen en la práctica de hoy.

Transición: la última pieza es la que más van a ver en el curso.

# Decoradores {seccion=decoradores}

> ¿Cómo se le agrega una comprobación a una función sin tocar su cuerpo?

???
Unos 24 minutos: la sección más larga, porque de aquí sale la base de FastAPI y del reto.

Transición: la definición cabe en una línea.

## Decorar es reasignar un nombre {fuente="Python Software Foundation (s. f.-c), «decorator»; Smith et al. (2003), «Current Syntax»"}

::: definicion
Un **decorador** es una función que recibe una función y devuelve otra; suele aplicarse con la sintaxis `@`.
:::

::: tarjetas {columnas=2}
### Con `@`
`@d` encima de `def f`
### Sin `@`
`f = d(f)` después de definir `f`
:::

???
La @ es solo azúcar sintáctico. Una diferencia: con @, el nombre f nunca llega a apuntar a la función sin decorar. Lo importante es cuándo se ejecuta cada cosa: el cuerpo del decorador corre una vez, al definir; el envoltorio, cada vez que alguien llama.

Transición: predigan el orden.

## ¿En qué orden se imprimen las líneas? {.pregunta tipo=E1 columnas=3:2}

```python {tam=0.95}
def anunciar(func):
    print("1. decorando", func.__name__)
    def envoltorio(x):
        print("2. antes")
        resultado = func(x)
        print("3. después")
        return resultado
    return envoltorio
@anunciar
def doble(x):
    print("   dentro de doble")
    return 2 * x
print(doble(5))
```

|||

::: respuesta
`1. decorando doble`<br>
`2. antes`<br>
`dentro de doble`<br>
`3. después`<br>
`10`
:::

???
Es la traza de la sección 6; se quitaron las líneas en blanco. Que escriban las cinco salidas. La pista: «1. decorando» sale una sola vez, aunque llamen a doble cien veces, porque ocurre al definir.

Transición: con esa idea, el decorador que van a escribir.

## Quien llama a `media` llama, sin saberlo, al envoltorio {fuente="Python Software Foundation (s. f.-c), «decorator»"}

![Antes y después de decorar la función media](recursos/m1/decoradores-1.svg){alto=380}

???
Es la figura 4: media = validar_entrada(n_minimo=2)(media). El envoltorio valida y, solo si pasa, llama a la función original; si no, lanza ValueError.

Transición: este es su código.

## El envoltorio valida antes de dejar pasar la llamada

```python validacion.py {resaltar=3,5,9-10}
def validar_entrada(n_minimo: int = 2):
    def decorador(func):
        @functools.wraps(func)
        def envoltorio(valores, *args, **kwargs):
            if len(valores) < n_minimo:
                raise ValueError(f"{func.__name__}: se necesitan al menos "
                    f"{n_minimo} valores y llegaron {len(valores)}")
            for v in valores:
                if isinstance(v, bool) or not isinstance(v, (int, float)) \
                        or math.isnan(v):
                    raise ValueError(
                        f"{func.__name__}: valor no válido {v!r}")
            return func(valores, *args, **kwargs)
        return envoltorio
    return decorador
```

???
Se quitaron los import (functools y math) y la docstring, y se partió la condición larga. Tres niveles: validar_entrada recibe el parámetro, decorador recibe la función y envoltorio recibe la llamada. Comprueba que haya suficientes valores y que cada uno sea un número que no sea booleano ni NaN. Es lo mismo que hará Pydantic en la semana 4 con los datos de una petición.

Transición: ¿qué imprime al usarlo?

## `functools.wraps` conserva el nombre y la documentación de `media` {columnas=1:1 .arriba fuente="Python Software Foundation (s. f.-b), «functools.wraps»"}

```python validacion.py
@validar_entrada(n_minimo=2)
def media(valores: list[float]) -> float:
    """Media aritmética de una lista de números."""
    return sum(valores) / len(valores)

print(media([1.0, 2.0, 4.5]))
print(media.__name__, "|", media.__doc__)
for malos in ([5.0], [1.0, float("nan")],
              [1.0, "2"]):
    try:
        media(malos)
    except ValueError as error:
        print("Rechazado:", error)
```

|||

```text Salida
2.5
media | Media aritmética de una lista de números.
Rechazado: media: se necesitan al menos 2
  valores y llegaron 1
Rechazado: media: valor no válido nan
Rechazado: media: valor no válido '2'
```

???
Una línea de la salida se partió para que quepa. Sin functools.wraps, media.__name__ diría envoltorio y se perdería la documentación.

Transición: validar la entrada es una cosa. ¿Puede el decorador también elegir la prueba estadística?

## Un «guardián» bloquea la prueba t si Shapiro rechaza normalidad. ¿Protege? {fuente="Capítulo 1, §6: simulacion_guardian.py, semilla 20261111; Rochon et al. (2012), «Conclusions»"}

```python simulacion_guardian.py {resaltar=8}
for n in (20, 100):
    rechaza_t = bloqueadas = pasan = rechaza_si_pasa = 0
    for _ in range(REPLICAS):
        x = rng.exponential(scale=2.0, size=n)  # H0 cierta: la media es 2
        p_t = stats.ttest_1samp(x, popmean=2.0).pvalue
        rechaza_t += p_t < 0.05

        if stats.shapiro(x).pvalue < 0.05:  # lo que haría el «guardián»
            bloqueadas += 1
        else:
            pasan += 1
            rechaza_si_pasa += p_t < 0.05
```

???
Parece prudente. Pedir que apuesten antes de ver la salida. Se quitaron los import, la semilla, REPLICAS = 4000 y la impresión. Los datos son exponenciales y la hipótesis nula es cierta: una prueba bien calibrada rechazaría cerca del 5 %. Rochon y otros estudiaron el caso de dos muestras y concluyeron que la prueba previa es, formalmente, incorrecta; añaden que en los casos que estudiaron el daño no pareció grande. Aquí se comprueba con una muestra.

Transición: antes de ver toda la salida, interpreten una cifra.

## Con n = 20 el guardián deja pasar el 17 % de las muestras. ¿Qué dice la cifra 0,145? {.pregunta tipo=E7}

- Que la prueba t, con datos exponenciales, se equivoca en el 14,5 % de todas las muestras simuladas, pasen o no
- Que Shapiro-Wilk rechazó la normalidad en el 14,5 % de las muestras y el guardián las bloqueó
- Que, entre las muestras que pasaron Shapiro, la t rechazó la hipótesis nula cierta el 14,5 % de las veces
- Que el 14,5 % de las muestras generadas no venían de una distribución exponencial, por un fallo de la semilla elegida

::: respuesta
**Que, entre las muestras que pasaron Shapiro, la t rechazó la hipótesis nula cierta el 14,5 % de las veces.** Es un error tipo I condicional.
:::

???
Se calcula solo sobre las muestras que el guardián dejó pasar. Sin guardián, la t rechaza el 7,9 %. Filtrar por Shapiro no protege.

Transición: veamos la salida completa de la simulación.

## El guardián no baja el error: deja pasar muestras donde la t falla más {fuente="Capítulo 1, §6: 4000 réplicas, semilla 20261111"}

Datos exponenciales y hipótesis nula cierta (la media es 2).

| Tamaño | Error tipo I de la t | Bloqueadas por el guardián | Error tipo I si deja pasar |
|---|---|---|---|
| n = 20 | 0,079 | 83,0 % | 0,145 |
| n = 100 | 0,060 | 100,0 % | sin muestras que pasen |

> Con n = 100 la t rechaza el 6,0 % y el guardián la bloquea siempre.

???
Con n = 100 el teorema central del límite sostiene la t. El programa imprime nan en la última casilla porque ninguna muestra pasó.

Transición: la cifra para recordar.

## Error tipo I de la t en las muestras que el «guardián» dejó pasar, con n = 20 {.dato cifra="14,5 %" fuente="Capítulo 1, §6: simulacion_guardian.py"}

Datos exponenciales e hipótesis nula cierta. Sin guardián es 7,9 %; lo nominal, 5 %.

???
Si con el diseño y el tamaño de muestra la t no es defendible, mirar Wilcoxon: en SciPy, wilcoxon acepta las diferencias x - valor como x, sin pasar y, y prueba si su distribución es simétrica alrededor de cero. Mann-Whitney no sirve aquí: compara dos muestras independientes.

Transición: de ahí la regla.

## Un decorador puede validar la entrada; no le toca elegir el método estadístico {.idea}

El método se elige por el diseño y el tamaño de muestra, no por un pretest.

???
Es el criterio de la síntesis: «¿Eligió el método por el diseño y el tamaño de muestra, y no por un pretest?».

Transición: ya están las cuatro piezas. A montarlas.

# El repositorio del proyecto {seccion=practica}

> Alguien clona su repositorio en otra máquina. ¿Le funciona sin preguntarle nada?

???
Unos 9 minutos de presentación y 180 de práctica.

Transición: la pieza central del reto.

## El módulo de limpieza: funciones puras y una entrada validada

```python src/limpieza.py {resaltar=10}
def registros_validos(registros: list[dict]) -> list[dict]:
    return [
        r for r in registros
        if isinstance(r.get("ticker"), str)
        and isinstance(r.get("precio"), (int, float))
        and not math.isnan(r["precio"])
        and r["precio"] > 0
    ]

@validar_entrada(n_minimo=2)
def rendimientos(precios: list[float]) -> list[float]:
    return [p1 / p0 - 1 for p0, p1 in zip(precios, precios[1:])]
```

???
Se quitaron los import y las docstrings. Funciones puras: reciben datos y devuelven datos, sin imprimir ni modificar nada fuera. El módulo vuelve en la semana 3, convertido en clase, y en la 5, expuesto como endpoint. Con los cinco registros del ejemplo (precios ilustrativos) quedan 3 de 5 y los rendimientos [0.05, -0.02]; mypy src no encuentra errores.

Transición: el reto, paso a paso.

## El reto: su repositorio, con entorno, decorador propio y tres commits

::: flujo
1. **Carpeta y `.gitignore`** — Antes del primer commit
2. **Entorno** — Python 3.14 y versiones exactas, escritas a mano (`pytest` al menos)
3. **Validar y limpiar** — Decorador propio y al menos dos funciones puras
4. **Probar** — Datos buenos y datos malos (`ValueError`); `mypy src` sin errores
5. **Subir** — Al menos tres commits; GitHub en privado
:::

**Entrega:** el enlace al repositorio, con acceso para el docente.

???
Es el reto de la sección 7. Detalle que hace falta: para que pytest encuentre los módulos en src/, un pyproject.toml con [tool.pytest.ini_options] y pythonpath = ["src"]; sin eso, la recolección falla con un error de importación. Los archivos son src/validacion.py, src/limpieza.py y tests/test_limpieza.py. La semana 2 parte de este repositorio; hoy no hace falta elegir un archivo de datos.

Transición: ¿cómo saben que quedó bien?

## Está bien cuando otra persona lo clona y todo pasa sin tocar nada

| Comprobación | Qué se espera |
|---|---|
| Clonar, crear el entorno, `pip install -r requirements.txt`, `python -m pytest` | Todo pasa |
| `git log --oneline` | Tres commits o más, cada uno dice qué cambió |
| Mirar el repositorio en GitHub | No aparecen `.venv/` ni `.env` |
| Pruebas del decorador | Una con datos buenos y otra que rechaza datos malos |

???
Es el recuadro «Cómo saber que está bien» de la sección 7. Proponer que intercambien repositorios entre parejas y hagan la primera comprobación.

Transición: volver a la pregunta del principio.

## Lo que se lleva hoy {.cierre}

- Para acercar las máquinas se fijan **la versión** (3.14.10) y **los paquetes**: no garantiza un entorno idéntico
- Lo que el entorno no fija, intérprete y bibliotecas del sistema, lo fija **una imagen**; el núcleo lo pone la máquina anfitriona
- La historia va en Git, sin secretos: `.gitignore` antes del primer `git add`
- Lo que llega de fuera se **comprueba al ejecutar**: las anotaciones solas no lo hacen
- En la semana 2: la primera petición HTTP desde este repositorio

???
Volver a las respuestas del tablero. Fijar versiones acerca las máquinas pero no las iguala: se fijan versiones, no la máquina; para el servidor, contenedor en la semana 11. Tarea: el reto. El match de hoy, que clasificaba registros «tal como llegan de una API», es el primer paso de la semana 2.
