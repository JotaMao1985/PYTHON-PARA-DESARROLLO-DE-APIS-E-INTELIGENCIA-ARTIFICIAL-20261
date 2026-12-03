# Plan de mejora del contenido del capítulo 1 — borrador para el PC4

> Escrito el 2026-11-11 por la sesión maestra, sobre la línea base del vault (F4 de la gestión documental).
> Archivo: `1_Python_para_APIS_IA.html` en la rama `claude/cool-bell-fff630` (`141a7b3`, con el piloto de F3).
> **Nada de esto está hecho: es la propuesta que el docente aprueba, cambia o recorta.** La mejora es para la
> próxima cohorte; nada llega a `main` antes del 21 de noviembre de 2026.

## Contexto

El capítulo 1 monta el sitio donde vive todo lo demás: la versión de Python, el entorno, el repositorio y los
decoradores. Los otros doce capítulos dan esas cuatro cosas por sabidas. La línea base no encontró un capítulo
desordenado, sino uno **envejecido y sin comprobar**:
- la justificación de su versión de Python se invirtió con el tiempo;
- las salidas que muestra no salen de ejecutar su código;
- su ejemplo estadístico enseña una práctica que la estadística desaconseja.

| Medida (línea base, 2026-11-11) | Cifra |
|---|---|
| Afirmaciones inventariadas | 67 (65 de la línea base + 2 del piloto F3): 26 citadas, 21 criterio, 9 derivadas, 6 ilustrativas, 5 ejecutadas |
| Contradichas por ejecución, por la fuente oficial o por el propio curso | **34** |
| Dudosas o sin poder juzgar sin leer la fuente | 20 |
| Bloques de código con salida mostrada | 5: **ninguna** coincide con lo que el código produce |
| Citas en el texto | 2 (las del piloto F3); 0 antes |
| Figuras | 2 gráficas y 6 tablas, todas sin fuente; las 2 gráficas con defectos de fondo |
| Ejercicios | 5 quizzes de una pregunta, de recuerdo; 0 con entregable (y la sesión tiene 180 min de práctica) |
| Hilos con otros capítulos | 6; 2 colgantes, ningún puente al capítulo 2 |

El detalle está en el vault: una nota por afirmación, figura, concepto e hilo (etiqueta `linea-base-c01`), y la
ficha `Cap 01`.

**Los veredictos se sometieron a refutación.** Un verificador independiente (Opus 5.5, en contexto limpio) intentó
refutar los 9 veredictos de «contradicha» que no salían de una ejecución, consultando la fuente primaria en línea.
Ninguno quedó refutado; tres se sostienen con matiz (anotaciones de tipo, pretest y `pip freeze`). El pasaje de cada
uno está en su nota.

Lo más grave, todo ejecutado o leído en la fuente:

1. **El ejemplo de `match` no funciona.**
   - En la sección 2, `case {'valor': None} | {}` casa con cualquier diccionario.
   - El bloque imprime `['error', 'error', 'error', 'error']` en Python 3.10, 3.11 y 3.14. La salida mostrada es otra.
   - Es justo la sección que vende «el Python moderno».
2. **La razón para fijar 3.11 se invirtió.**
   - El texto dice que las librerías científicas tienen «soporte probado en 3.11» y que las versiones nuevas
     «pueden presentar incompatibilidades».
   - Hoy NumPy 2.5.4 y SciPy 1.18.1 **exigen Python ≥ 3.12** (PyPI).
   - La tabla oficial de Python pone 3.11 en fase de solo seguridad (fin de vida 2027-10).
   - Render despliega por defecto Python 3.14.10 desde el 2026-11-03.
3. **El decorador estadístico enseña el pretest de normalidad, y con la prueba equivocada.** En la sección 6,
   `@validar_normalidad` bloquea la t si Shapiro rechaza. Simulación propia, con 4000 réplicas, datos exponenciales
   y H0 cierta:
   - con n = 100, la t rechaza el 6,0 % (válida por el TCL), pero el decorador la bloquea en el 100 % de los casos;
   - con n = 20, cuando el decorador deja pasar, la t rechaza el **14,5 %**.

   Además, el decorador sugiere Mann-Whitney o Kruskal-Wallis para una prueba **de una muestra**, cuando la
   alternativa es Wilcoxon de rangos con signo. El quiz premia esta práctica.

   Lo que dice la literatura, leído por el verificador: Rochon et al. (2012) concluyen que el pretest es
   «formalmente incorrecto y debe evitarse» porque altera el error tipo I condicional. Añaden que, en la práctica y
   en conjunto, no parece causar mucho daño. Estudian dos muestras, no una. El texto nuevo debe decir exactamente
   eso, sin exagerar.
4. **Las cinco salidas mostradas son falsas o inventadas:**
   - «15 paquetes instalados» y «🚀 Pushed to origin/main»: pip y Git no imprimen esos textos;
   - el decorador: p = 0.0001 y W = 0.8234 sin semilla, cuando con cinco semillas sale p = 0.0000 y W entre 0,75 y 0,89,
     y además se omite la salida de Levene;
   - la plantilla final: «Entorno: env/ activado», imposible si se corre como script.

   Es un capítulo sobre reproducibilidad.
5. **Docker sobrevendido:**
   - «aísla todo el sistema operativo»: un contenedor comparte el núcleo del anfitrión;
   - «los mismos resultados… dentro de 10 años»;
   - «imágenes pesadas (GB)» junto a una salida de 245 MB;
   - `docker push usuario/…` de una imagen etiquetada sin `usuario/`;
   - una imagen base distinta de la del capítulo 11.
6. **Cifras y hechos envejecidos o sin medir:**
   - venv «~10 MB» (medido: 21 MB);
   - «Repos privados limitados (plan free)»;
   - mamba como «alternativa rápida»;
   - lxml/psycopg2 «fallan»;
   - «GPU → conda».
7. **Dos gráficas que no informan:**
   - las barras de rendimiento dan 1,38×, contra el 1,25× citado en su propio pie;
   - el radar de minutos suma 145 min, contra los 60 de exposición de la tabla, y dice leer unas cabeceras que ya no
     existen.
8. **El capítulo promete y no cumple:**
   - «type hinting estricto» en la práctica, sin enseñarlo, cuando es la base de Pydantic en el 4;
   - «seleccionar el dataset del proyecto», cuando el proyecto exige datos por API;
   - «Git para un solo desarrollador», cuando la sección enseña colaboración;
   - termina sin puente al capítulo 2.
9. **Lo que está bien y se conserva:**
   - el gancho de la portada («Hoy tu código deja de ser sólo tuyo»);
   - la promesa de que los decoradores vuelven en los capítulos 4, 6, 8 y 9 (se cumple; solo hay que nombrar bien
     las semanas);
   - el flujo Git y el `.gitignore` que excluye `.env`;
   - la pareja Git/GitHub;
   - el piloto F3.

## Decisiones que necesita el docente (PC4)

| | Pregunta | Recomendación |
|---|---|---|
| **C1-A** (D11) | ¿Qué Python fija la próxima cohorte? | **Python 3.14, fijada por parche** (hoy 3.14.10), con la imagen `python:3.14.10-slim-bookworm`. Razones: (1) es lo que Render despliega por defecto desde el 2026-11-03; (2) hay ruedas para 3.14 de pydantic-core, NumPy, SciPy, pandas y scikit-learn; (3) está en corrección de errores y su fin de vida es 2030-10, frente al 2027-10 de 3.11. El texto dice la razón verdadera: **se fija una versión por reproducibilidad**, no por «rendimiento y estabilidad». Hay que propagarla al syllabus, a los capítulos 11–13, a los talleres y al proyecto (es la decisión C1-G). |
| **C1-B** (D12) | ¿Qué hace el decorador de la sección 6? | **Validar la entrada, no los supuestos**: tipos, NaN, tamaño mínimo y rango, con `functools.wraps`. Es lo que hacen los validadores de Pydantic en el capítulo 4, así que la semana 1 prepara la 4. A continuación, un recuadro *«Por qué no bloquear la t con Shapiro»* con la simulación ejecutada (n = 20 y n = 100) y la cita de Rochon et al. (2012) y Rasch et al. (2011), ya en Zotero. Para estudiantes de Estadística, el contraejemplo vale más que el ejemplo. |
| **C1-C** (D10) | ¿Con qué caso trabaja el capítulo 1? | **El repositorio del proyecto integrador.** El estudiante crea hoy, en la práctica, el repositorio, el entorno y el `requirements.txt` del proyecto que desplegará en la semana 12. El caso concreto (financiero de mercado, como el proyecto, o asegurador, como los talleres) es una decisión del curso entero; para el capítulo 1 basta el esqueleto. Recomiendo resolver el conflicto entre los dos riesgos en una sesión aparte (C1-G). |
| **C1-D** | ¿Qué espacio tiene Docker en la semana 1? | **Un recuadro de criterio** («cuándo un entorno no basta»), con las afirmaciones corregidas, sin Dockerfile completo. Los 25 min pasan a la práctica. El Dockerfile es materia del capítulo 11 y hoy contradice su imagen base. |
| **C1-E** | ¿Qué ejercicios? | Los cinco quizzes se sustituyen por la taxonomía **E1–E8** de LP-CORE (ver la Fase 6), más **un reto con entregable** que ocupa la práctica guiada: el repositorio del proyecto con su entorno, su `requirements.txt` fijado, un decorador propio con prueba y tres commits con sentido. |
| **C1-F** | ¿Qué fuentes faltan? | **Tanda 02** a Zotero (lista abajo) y la **lectura** de las que ya están. |
| **C1-G** | ¿Qué se hace con lo que la línea base encontró **fuera** del capítulo 1? | Sesiones aparte, una por grupo: (1) propagar la versión de C1-A (syllabus, capítulos 11–13, talleres, proyecto); (2) el caso conductor y los dos riesgos (D10); (3) la síntesis del capítulo 2, que copia la del 1 al 97 %; (4) las menciones sin cita que señala la regla 32 en los demás capítulos. |
| **C1-H** | ¿Tuteo o impersonal? | **Tuteo**, que es lo que usa la portada. Hoy el capítulo mezcla «Se está trabajando…» con «tu código». Va como convención del curso (`Vault/Convenciones/`). |

### Fuentes para la tanda 02 (C1-F)
Todas de acceso abierto, con el circuito de F2 (metadatos verificados, RIS, comprobación por la API y vista previa):
- **Python**: glosario («decorator»), PEP 318, `functools.wraps`, tutorial de entornos virtuales, PEP 585 y 604.
- **Empaquetado**: Python Packaging User Guide (venv y pip) y documentación de pip (`freeze`, `install -r`, *hash-checking mode*).
- **NumPy**: NEP 29 o SPEC 0, la política de qué versiones de Python soporta.
- **conda**: documentación, con el resolvedor por defecto y la guía de pip dentro de conda.
- **Docker**: documentación («What is a container?», etiquetas e imágenes por *digest*).
- **Git**: documentación de `git init` (`init.defaultBranch`) y Pro Git §1.3 y §2.2, ya en Zotero.
- **GitHub**: página de planes y anuncio de 2019 sobre los repositorios privados gratuitos.
- **Render**: «Setting your Python version» (versión por defecto 3.14.10).
- **Ruedas**: páginas de instalación de PyTorch y GeoPandas (para la regla venv/conda).

## Fases

Cada fase cierra en un punto de control. El orden importa: las fuentes antes de la prosa, la exactitud antes de la
ampliación, y el capítulo entero antes de la coherencia hacia afuera.

### Fase 0 · Preparación
- Fusionar en esta rama la cadena de citas de F3 (`refs/heads/claude/cool-bell-fff630`), **con permiso del docente**.
- Exportar `referencias.json` desde Zotero (ya es la real, con 70 entradas).
- Fijar la versión (C1-A) en la receta, el `stack` y el `requirements` del ejemplo.

### Fase 1 · Fuentes (antes de escribir una línea)
- Tanda 02 a Zotero.
- Leer cada fuente y copiar el pasaje, con sección o página, en su nota de afirmación.
- Las 26 afirmaciones `citada` (2 ya verificadas en el piloto) pasan a `leida` o se reescriben como criterio,
  derivada o ilustrativa.
- Las 20 en `revisar` se resuelven una por una, con la decisión escrita.

### Fase 2 · Exactitud (sin ampliar nada)
- Las 34 contradichas.
- El código, corregido y **ejecutado**, con semillas fijas y la salida pegada de la ejecución:
  - el patrón de `match` y sus imports;
  - el `push` de Docker;
  - el heredoc de la plantilla;
  - Windows y Unix en pestañas separadas;
  - Wilcoxon para una muestra.
- Las salidas que no se pueden ejecutar en el navegador (pip, git, docker) se declaran ilustrativas (`<Ilustrativo>`)
  o se sustituyen por salidas reales capturadas.
- Commit propio.

### Fase 3 · Sección 2 (Python moderno)
- La versión con su razón verdadera (C1-A) y una línea de tiempo de soporte con fuente (devguide), en lugar de las
  barras.
- El rendimiento, en una frase con su cifra citada y su condición (1,25× en pyperformance, GCC en Ubuntu).
- `match` bien enseñado:
  - patrón de mapeo, de clase y con guarda;
  - un ejemplo que funcione, sobre la validación de un registro JSON del proyecto, no sobre outliers con z-score;
  - un **E3 Diagnóstico** con el error del `{}`, que es mejor ejercicio que ocultarlo.
- **Anotaciones de tipo** enseñadas: qué son, que Python no las hace cumplir (PEP 484) y quién sí (mypy, y Pydantic en
  el 4). Es lo que la práctica promete.
- El bonus de `limpieza.py` sin `print` en funciones «puras», y con `list[str] | None`.

### Fase 4 · Secciones 3 y 4 (entornos y contenedor)
- Qué fija un entorno y qué no: intérprete, paquetes, sistema y semilla.
- Una **figura de capas**: sistema y núcleo → intérprete → entorno → paquetes, y dónde corta un contenedor.
- `requirements.txt` del proyecto (versiones fijadas) frente a `pip freeze` (todo el entorno).
- Cifras medidas con su fecha. La regla venv/conda redactada como criterio del docente, con fecha.
- Docker reducido a criterio (C1-D) y corregido: núcleo compartido, etiqueta frente a *digest*, arquitectura.

### Fase 5 · Secciones 5 y 6 (Git y decoradores)
- **Figura de las tres áreas de Git** (Pro Git §1.3), con `add` y `commit`.
- Git para un desarrollador **o** colaboración: se alinea con el syllabus.
- `init.defaultBranch` y `git branch -M main`.
- Plan gratuito de GitHub actualizado, o fuera.
- **Figura de un decorador**: `f = deco(f)`, la llamada al envoltorio y `functools.wraps`.
- El decorador de validación de entrada (C1-B), ejecutado, con un ejemplo que pasa y otro que falla.
- El recuadro del pretest con la simulación (C1-B).
- Las semanas donde vuelve el `@`: 4, 6, 8 y 9, con un adelanto real (`@app.get` o `@field_validator`).

### Fase 6 · Portada, síntesis y evaluación
- **Portada**: la tabla de la sesión alineada; la práctica dice lo que el capítulo enseña.
- **Trabajo autónomo** alineado con el proyecto (C1-C), sin «seleccionar el dataset».
- **Síntesis**: el radar se quita o se cambia por barras del reparto real.
- **Puente al capítulo 2**: el repositorio y el entorno que hoy quedan listos son los que mañana harán su primera
  petición HTTP.
- **Lecturas** con fuentes de Zotero; los tutoriales, aparte, como «para practicar».
- **Ejercicios E1–E8 (C1-E)**:
  - E2 Predice la salida de `match`;
  - E3 Diagnóstico (`{}`);
  - E1 Traza (orden de impresión de un decorador);
  - E6 Emparejar (comandos de Git y áreas);
  - E5 Ordena los pasos (crear entorno → fijar → congelar → commit);
  - E8 Criterio (¿venv o contenedor para este caso?);
  - E7 Interpretación (qué dice la simulación del pretest).
- **Reto con entregable** para la práctica guiada.
- Las opciones de los quizzes **sin la correcta como la más larga**, y sin distractores de broma.
- Registro: tuteo (C1-H), mayúscula inicial en los títulos y anglicismos fuera.

### Fase 7 · Cierre
- Remontar y comprobar:
  - `auditar.py 1` sin pérdidas;
  - `verificar_fuentes.py --con-pandoc` en verde;
  - las 24 pruebas de fuentes;
  - `verificar_codigo.py` ejecutando los bloques y comparando las salidas.
- Recorrido en el navegador: las siete secciones, las citas, «Referencias», consola limpia y 375 px.
- Lectura independiente (Opus, contexto limpio) de cada pareja cita–pasaje.
- Las notas del vault en su estado final.

## Modelos y agentes
| Trabajo | Quién |
|---|---|
| Redacción, integración, cada punto de control | Sesión maestra (Opus 5.5) |
| Verificar cada pareja afirmación–pasaje en contexto limpio, y refutar los veredictos de la línea base | Opus 5.5, esfuerzo alto (D07) |
| Metadatos de la tanda 02 y barridos | Sonnet 5.5 |
| Ejecución del código, simulaciones, recorrido en el navegador | Sesión maestra |
| Lo que está fuera del capítulo 1 (C1-G) | Sesiones aparte, una por grupo |

## Verificación
- Ninguna salida mostrada sin ejecución o sin marca de ilustrativa. Cada bloque de Python se ejecuta en la versión
  fijada (C1-A), con semilla.
- Cada `<Cita>` con su fila en el registro y su pasaje leído; la lectura independiente no deja ningún «no-respalda».
- Las 67 afirmaciones en un estado final (`resuelta`, `verificada`, `leida` o `eliminar`), ninguna en `revisar` ni en
  `reescribir`.
- El reto con entregable resuelto de punta a punta en una máquina limpia, siguiendo solo el texto del capítulo.
- Los quizzes, contestados con la estrategia de la opción más larga, no deben aprobarse.
