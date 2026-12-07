# Plan de mejora del contenido del capítulo 3 — borrador para aprobar

> Escrito el 2026-12-07 por la sesión maestra, sobre la línea base del vault (etiqueta `linea-base-c03`) y con
> D10 decidida (caso conductor `trm-api`).
> Archivo: `3_Python_para_APIS_IA_POO_Clases.html` en la rama `claude/course-content-improvement-9d5a81`.
> **Nada de esto está hecho: es la propuesta que el docente aprueba, cambia o recorta.**

## Contexto

El capítulo 2 reescrito termina así: «En la semana 3 los vas a reunir en una estructura que guarda la serie entera
y sabe calcular sus propios rendimientos: `SerieTRM`, tu primera clase». El capítulo 3 actual no la recibe. Enseña
POO con una moneda en inglés, un `AnalizadorDatos` que no vuelve y una `Observacion` de encuestas. Además deja sin
enseñar dos de los cuatro temas del syllabus y no tiene ni un ejercicio.

| Medida (línea base, 2026-12-07) | Cifra |
|---|---|
| Afirmaciones inventariadas | 39: 12 citadas, 20 criterio, 7 ejecutadas |
| Contradichas por ejecución, por la fuente o por el propio curso | **8** |
| Dudosas o sin poder juzgar | 16 |
| Sostenidas | 15 |
| Bloques de código | 9; los 6 ejecutables corren en 3.14 y **ninguno muestra su salida** |
| Citas en el texto | 0; la referencia principal es un artículo de Medium |
| Figuras | 1 tabla (población frente a muestra), sin fuente |
| Ejercicios | **0**: ni preguntas, ni cuestionario, ni reto (la tabla promete 180 min de práctica) |

**Los veredictos se sometieron a refutación.** Un lector independiente (Opus 5.5, contexto limpio) intentó refutar
los 16 que dependen de una fuente. No refutó ninguno; siete se sostienen con matiz. El más útil para el plan:
`NotImplementedError` es el idioma que documenta Python, así que `abc` se presenta como mejora y no como corrección.

Lo más grave:
1. **Syllabus incumplido.** Promete «composición frente a herencia» y «métodos especiales». El capítulo no enseña
   composición en ninguna parte; de los métodos especiales solo aparecen `__init__` y el `__repr__` que escribe
   `@dataclass`.
2. **Ningún ejercicio.** Tampoco hay reto ni entregable, así que no se cumple la promesa del capítulo 1 de convertir
   `limpieza.py` en una clase con estado.
3. **Errores conceptuales:**
   - el polimorfismo aparece como consecuencia de la herencia, cuando en Python basta con que el objeto tenga el
     método (*duck typing*);
   - la herencia se usa para elegir entre N y N−1, cuando NumPy lo resuelve con `ddof` y la biblioteca estándar con
     `variance` y `pvariance`;
   - dice que Pydantic «es una dataclass», y no lo es (ejecutado: `is_dataclass` da `False`);
   - recomienda «siempre captura excepciones», contra el tutorial oficial §8.3, la lección del capítulo 2 y su
     propio guion.
4. **Hilo roto.** No hay TRM, no hay puente desde el capítulo 2 y la `Observacion` de encuestas que anuncia para
   las semanas 4, 6 y 9 es un caso que D10 retiró.

Lo que se conserva:
- la sección «Por qué esto es el cimiento del curso», con la idea de que las anotaciones de tipo pasan a ser
  contrato en Pydantic, tabla en SQLAlchemy y documentación en FastAPI (corregida con los matices del verificador);
- la demostración de que `@dataclass` no valida tipos;
- el aviso, correcto, sobre `google-generativeai` (sin soporte desde el 30 de noviembre de 2025);
- el guion de Gemini, que usa la Interactions API vigente.

## Decisiones que necesita el docente

| | Pregunta | Recomendación |
|---|---|---|
| **C3-A** (D10) | ¿Con qué caso se enseña la POO? | **Con `trm-api`, etiqueta `cap-03`.** `ObservacionTRM` es una `@dataclass(frozen=True)` con `valor: float`, `desde: date` y `hasta: date`. `SerieTRM` es una clase que **tiene** una lista de observaciones (composición) y sabe calcular `rendimientos()` y `volatilidad(ventana)`. Salen la moneda, `AnalizadorDatos` y la `Observacion` de encuestas. |
| **C3-B** | ¿Qué ejemplo justifica la herencia? | **La fuente de datos, no la varianza.** Una clase base `FuenteTRM` (con `abc`) con un método `pedir(desde, hasta)` y dos hijas: `FuenteDatosGov`, que hace la petición del capítulo 2, y `FuenteMuestra`, que lee la muestra congelada. Así se cumple la práctica del syllabus («convertir el módulo en una clase con estado»). Además es la pieza que el capítulo 8 inyecta con `Depends(get_fuente)` y que el 10 sustituye en las pruebas. La herencia se justifica porque las dos fuentes son intercambiables. Hay que añadir `src/fuentes.py` al diseño de `cap-03`. |
| **C3-C** | ¿Qué pasa con Población frente a Muestra? | **Pasa a ser un ejercicio de criterio (E8):** «¿herencia o parámetro?». Se compara con `ddof` de NumPy y con `variance`/`pvariance` de `statistics`. Para estudiantes de Estadística es mejor lección que el ejemplo: el diseño de una clase también se decide con criterio estadístico. |
| **C3-D** | ¿Qué métodos especiales? | Los que `SerieTRM` necesita y se ven al usarla: `__repr__`, `__len__`, `__iter__` y `__getitem__` (con un rango de fechas). Además, el `__eq__` que `@dataclass` escribe solo. Todo citado de la referencia del modelo de datos. |
| **C3-E** | ¿Polimorfismo con o sin herencia? | **Las dos caras.** `FuenteDatosGov` y `FuenteMuestra` (herencia) y, después, una fuente que no hereda de nada pero tiene `pedir()` y funciona igual (*duck typing*, según el glosario oficial). |
| **C3-F** | ¿Qué hace el constructor IA de Gemini en la semana 3? | **Material de consulta, corregido.** Se quedan el constructor en la página y el guion. Se corrige «siempre captura excepciones» (pasa a «captura solo lo que sabes manejar», tutorial §8.3) y se cambia «módulo anterior» por «sección anterior». Se explican `@staticmethod` y la excepción propia, que el guion usa sin enseñar. Lo de `.env` remite a la semana 8. La lista de modelos se vuelve a probar con una clave antes del semestre. *Alternativa:* mover todo a la semana 8. |
| **C3-G** | ¿Qué ejercicios? | La taxonomía **E1–E8** (Fase 5), más **un reto con entregable** para la práctica guiada: las funciones de `limpieza.py` y `fuente_trm.py` del proyecto pasan a clases. Una clase de serie por composición, una fuente intercambiable y pruebas sin red. Es la práctica y el autónomo que ya pide el syllabus. |
| **C3-H** | ¿Salidas? | Toda salida que se muestre sale de ejecutar el bloque en 3.14 sobre la muestra congelada de noviembre de 2026, sin red y con resultado fijo. Hoy ningún bloque muestra salida. |
| **C3-I** | ¿Qué fuentes faltan? | **Tanda 04** a Zotero (lista abajo). |

### Fuentes para la tanda 04 (C3-I)
Todas de acceso abierto, con el circuito de F2.

- **Python 3.14:**
  - tutorial §9 (clases: §9.3, §9.4, §9.5);
  - tutorial §8 (errores y excepciones);
  - referencia del modelo de datos (`__init__`, `__repr__`, `__len__`, `__iter__`, `__getitem__`, `__eq__`);
  - documentación de `dataclasses`, `abc`, `statistics` y la excepción `NotImplementedError`.

  El glosario, con su entrada *duck-typing*, y PEP 557 ya están en Zotero.
- **NumPy:** `numpy.var` (parámetro `ddof`).
- **Pydantic:** «Dataclasses» (por qué `BaseModel` no es una dataclass).
- **SQLAlchemy 2.0:** *mapping API* (`DeclarativeBase`). El quickstart ya está en Zotero.
- **FastAPI:** el tutorial de *Request Body* («Results»). «Handling errors» ya está en Zotero.
- **Gemini:** la página de PyPI de `google-generativeai` (aviso de fin de soporte); la documentación de la
  Interactions API y de generación de texto; `google-genai` como software, en la versión que se fije.

## Fases

### Fase 0 · Preparación
- **El capítulo 3 pasa a secciones propias** (`"propia": true` en `modulo_3.jsx`), como el 1 y el 2. El componente
  `AIClassBuilder` se conserva tal cual: ya es un componente propio. Se monta con la plantilla `f09f7b1`.
- **`trm-api`, etiqueta `cap-03`:**
  - `src/serie.py` con `ObservacionTRM` y `SerieTRM`;
  - `src/fuentes.py` con `FuenteTRM` (abc), `FuenteDatosGov` y `FuenteMuestra`;
  - `fuente.py` del capítulo 2 queda detrás de `FuenteDatosGov`;
  - pruebas sin red;
  - se actualiza `DISENO.md` (C3-B).
- Tanda 04 a Zotero.

### Fase 1 · Fuentes
Leer cada fuente y copiar el pasaje en su nota. Las 12 afirmaciones `citada` pasan a `leida` o se reescriben. Las 16
dudosas o sin juzgar se resuelven con la decisión escrita.

### Fase 2 · Exactitud
Las 8 contradichas:
- el reto y los ejercicios que faltan;
- composición y métodos especiales;
- el Analizador como hilo;
- «siempre captura excepciones»;
- las dos fuentes débiles de la bibliografía.

Además, las dudosas que el verificador matizó:
- `__init__` inicializa y no crea;
- el atributo de clase mutable;
- `super().__init__()`;
- «Pydantic es una dataclass»;
- `DeclarativeBase` mapea y registra.

Todo el código, ejecutado en 3.14 y con la salida pegada.

### Fase 3 · Secciones de clase y composición
- **Gancho:** las funciones del capítulo 2 se pasan la lista de registros de mano en mano. ¿Quién recuerda qué serie
  es?
- **Figura: clase e instancias.** `ObservacionTRM` como plantilla y tres observaciones de noviembre con su estado.
- **`ObservacionTRM` como `@dataclass(frozen=True)`.** Qué escribe el decorador (`__init__`, `__repr__`, `__eq__`) y
  qué no hace: no valida, y eso abre el puente al capítulo 4.
- **`SerieTRM` por composición:** tiene observaciones; sus métodos especiales hacen que se use como una colección
  (`len(serie)`, `for obs in serie`, `serie[desde:hasta]`).
- **Estadística del capítulo:** rendimiento simple frente a logarítmico, y volatilidad móvil, sobre noviembre de
  2026. Se advierte que una fila es un intervalo de vigencia; el paso de tiempo es decisión del capítulo 7.
- **Figura: composición frente a herencia.** `SerieTRM` «tiene» observaciones; `FuenteDatosGov` «es una»
  `FuenteTRM`.

### Fase 4 · Herencia, polimorfismo y el cimiento
- **`FuenteTRM` con `abc`:** por qué no se puede instanciar. `NotImplementedError` como alternativa documentada.
- **Polimorfismo con y sin herencia** (C3-E).
- **El cimiento** (sección 7 actual), corregido:
  - **figura «el camino de la anotación»:** `valor: float` en la dataclass, en Pydantic, en SQLAlchemy y en FastAPI;
  - precisar Pydantic, `DeclarativeBase` y el 422;
  - quitar «casi ninguna la vas a instanciar».

### Fase 5 · Portada, constructor IA, síntesis y evaluación
- **Portada:** `Motivacion` con el puente desde el 2 y la tabla de la sesión alineada.
- **Constructor IA y guion de Gemini** como material de consulta (C3-F).
- **Síntesis y puente al capítulo 4:** `ObservacionTRM` acepta `valor="tres mil"` sin quejarse; Pydantic no.
- **Ejercicios E1–E8:**
  - E1 Traza: el orden de `__init__` en una jerarquía con `super()`;
  - E2 Predice: `len(serie)` y `serie[desde:hasta]`;
  - E3 Diagnóstico: el atributo de clase mutable compartido por todas las series;
  - E5 Ordena: construir la serie desde la fuente;
  - E6 Emparejar: métodos especiales con la operación que los activa;
  - E7 Interpretación: la volatilidad de noviembre;
  - E8 Criterio: ¿herencia o parámetro para N frente a N−1? (C3-C).
- **Reto con entregable** (C3-G).
- **Bibliografía:** sale el artículo de Medium y la pista de GitHub; las lecturas salen de Zotero.

### Fase 6 · Cierre
- `auditar.py 3` sin pérdidas.
- `verificar_fuentes.py --con-pandoc` en verde y las 24 pruebas de fuentes.
- Los bloques ejecutados contra `cap-03`.
- Recorrido en el navegador:
  - las secciones;
  - el constructor IA (que cargue y que valide sin clave);
  - consola limpia;
  - 375 px.
- Lectura independiente (Opus, contexto limpio) de cada pareja cita–pasaje.
- Después de remontar, `estampar_referencias.py`.

## Fuera de este capítulo
- **Capítulo 4:** debe heredar `ObservacionTRM` y convertirla en modelo Pydantic (DISENO `cap-04`). Su
  práctica del syllabus todavía dice «del dataset»; se corrige con su capítulo.
- **Capítulo 8:** recibe `FuenteTRM` para `Depends(get_fuente)`. Si se elige la alternativa de C3-F, también
  recibe el guion de Gemini.
- **Antes del semestre:** probar la lista de modelos de Gemini con una clave del plan gratuito.

## Modelos y agentes
| Trabajo | Quién |
|---|---|
| Redacción, `trm-api`, integración y cada punto de control | Sesión maestra (Opus 5.5) |
| Verificar cada pareja afirmación–pasaje en contexto limpio | Opus 5.5, esfuerzo alto (D07) |
| Metadatos de la tanda 04 | Sonnet 5.5 |
| Ejecución del código y recorrido en el navegador | Sesión maestra |

## Verificación
- Ninguna salida mostrada sin ejecución.
- Cada `<Cita>` con su fila en el registro y su pasaje leído; la lectura independiente no deja ningún
  «no-respalda».
- Las 39 afirmaciones en un estado final.
- Las pruebas de `trm-api` en `cap-03`, en verde y sin red.
- El reto, resuelto de punta a punta en una máquina limpia, siguiendo solo el texto del capítulo.
- Los cuestionarios, contestados con la estrategia de la opción más larga, no deben aprobarse.
