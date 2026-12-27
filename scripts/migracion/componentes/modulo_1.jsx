/* Capítulo 1 — «Del script al entorno de producción», reescrito a mano (2026-11-11).
 *
 * Sustituye a las lecciones que convertir_datos.py sacaba de `heredado/1_…html`
 * (el `courseData`). Sale del plan PLAN_TAREA_CAPITULO_01_CONTENIDO.md, aprobado por
 * el docente el 2026-11-11 (C1-A a C1-H), y de la línea base del vault.
 *
 * Reglas de esta reescritura:
 *  · Toda salida que se muestra salió de ejecutar el bloque con Python 3.14.4
 *    (numpy 2.5.4, scipy 1.18.1, mypy 2.4.1, git 2.54) el 2026-11-11; si no, se
 *    marca como ilustrativa.
 *  · Toda afirmación sobre el mundo lleva <Cita> con su pasaje en
 *    Vault/Afirmaciones (privado) y su fila en _fuentes/afirmaciones/01.yaml.
 *  · Tuteo (C1-H). Las barras invertidas de Windows van dobladas (\\) porque el
 *    código vive en literales de plantilla de JavaScript.
 */

const CODIGO_MATCH = `def clasificar_registro(registro: object) -> str:
    """Clasifica un registro de precio tal como llega de una API."""
    match registro:
        case {"ticker": str(ticker), "precio": int() | float() as precio} if precio > 0:
            return f"válido: {ticker} a {precio}"
        case {"ticker": str(), "precio": _}:
            return "precio no válido"
        case {"ticker": str()}:
            return "falta el precio"
        case _:
            return "estructura desconocida"


registros = [
    {"ticker": "AAPL", "precio": 189.5},
    {"ticker": "AAPL", "precio": -3},
    {"ticker": "MSFT"},
    {"precio": 10.0},
    ["AAPL", 189.5],
]
for r in registros:
    print(clasificar_registro(r))`;

const SALIDA_MATCH = `válido: AAPL a 189.5
precio no válido
falta el precio
estructura desconocida
estructura desconocida`;

const CODIGO_TIPOS = `def promedio(valores: list[float]) -> float:
    return sum(valores) / len(valores)


print(promedio((2, 4, 9)))   # una tupla de enteros, no una lista de float`;

const CODIGO_TRAZA = `def anunciar(func):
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


print(doble(5))`;

const CODIGO_DECORADOR = `import functools
import math


def validar_entrada(n_minimo: int = 2):
    """Rechaza listas cortas o con valores que no son números finitos."""
    def decorador(func):
        @functools.wraps(func)
        def envoltorio(valores, *args, **kwargs):
            if len(valores) < n_minimo:
                raise ValueError(f"{func.__name__}: se necesitan al menos "
                                 f"{n_minimo} valores y llegaron {len(valores)}")
            for v in valores:
                if isinstance(v, bool) or not isinstance(v, (int, float)) or math.isnan(v):
                    raise ValueError(f"{func.__name__}: valor no válido {v!r}")
            return func(valores, *args, **kwargs)
        return envoltorio
    return decorador


@validar_entrada(n_minimo=2)
def media(valores: list[float]) -> float:
    """Media aritmética de una lista de números."""
    return sum(valores) / len(valores)


print(media([1.0, 2.0, 4.5]))
print(media.__name__, "|", media.__doc__)
for malos in ([5.0], [1.0, float("nan")], [1.0, "2"]):
    try:
        media(malos)
    except ValueError as error:
        print("Rechazado:", error)`;

const SALIDA_DECORADOR = `2.5
media | Media aritmética de una lista de números.
Rechazado: media: se necesitan al menos 2 valores y llegaron 1
Rechazado: media: valor no válido nan
Rechazado: media: valor no válido '2'`;

const CODIGO_SIMULACION = `import numpy as np
from scipy import stats

rng = np.random.default_rng(20261111)
REPLICAS = 4000

for n in (20, 100):
    rechaza_t = bloqueadas = pasan = rechaza_si_pasa = 0
    for _ in range(REPLICAS):
        x = rng.exponential(scale=2.0, size=n)       # H0 cierta: la media es 2
        p_t = stats.ttest_1samp(x, popmean=2.0).pvalue
        rechaza_t += p_t < 0.05
        if stats.shapiro(x).pvalue < 0.05:           # lo que haría el «guardián»
            bloqueadas += 1
        else:
            pasan += 1
            rechaza_si_pasa += p_t < 0.05
    condicional = rechaza_si_pasa / pasan if pasan else float("nan")
    print(f"n={n:3d}  error tipo I de la t: {rechaza_t / REPLICAS:.3f}  "
          f"bloqueadas: {bloqueadas / REPLICAS:6.1%}  "
          f"error tipo I si el guardián deja pasar: {condicional:.3f}")`;

const SALIDA_SIMULACION = `n= 20  error tipo I de la t: 0.079  bloqueadas:  83.0%  error tipo I si el guardián deja pasar: 0.145
n=100  error tipo I de la t: 0.060  bloqueadas: 100.0%  error tipo I si el guardián deja pasar: nan`;

/* ------------------------------------------------------------ figuras SVG */

const FiguraSoporte = () => {
    // Datos de devguide.python.org/versions (consultada el 2026-11-11):
    // primer lanzamiento y fin de vida; estado de cada rama ese día.
    const x = (anio) => 80 + (anio - 2022) * 55;
    const ramas = [
        { v: '3.11', ini: 2022.81, fin: 2027.79, estado: 'seguridad' },
        { v: '3.12', ini: 2023.75, fin: 2028.79, estado: 'seguridad' },
        { v: '3.13', ini: 2024.76, fin: 2029.79, estado: 'seguridad' },
        { v: '3.14', ini: 2025.76, fin: 2030.79, estado: 'corrección de errores' },
        { v: '3.15', ini: 2026.77, fin: 2031.79, estado: 'corrección de errores' },
    ];
    const hoy = x(2026.86);
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 660 215" className="w-full h-auto" style={{ minWidth: 560 }} role="img"
                aria-label="Ciclo de vida de Python 3.11 a 3.15: cada versión se soporta unos cinco años; el 11 de noviembre de 2026, 3.11 a 3.13 solo reciben parches de seguridad y 3.14 y 3.15 reciben corrección de errores.">
                {ramas.map((r, i) => {
                    const y = 22 + i * 32;
                    const seg = r.estado === 'seguridad';
                    return (
                        <g key={r.v}>
                            <text x="70" y={y + 13} textAnchor="end" fontSize="13" fontWeight="700" fill="#1f2937">{r.v}</text>
                            <rect x={x(r.ini)} y={y} width={x(r.fin) - x(r.ini)} height="18" rx="4"
                                fill={seg ? '#FDE68A' : '#BBF7D0'} stroke={seg ? '#B45309' : '#15803D'} />
                            <text x={x(r.ini) + 6} y={y + 13} fontSize="11" fill="#1f2937">{r.estado} · fin de vida {Math.floor(r.fin)}-10</text>
                        </g>
                    );
                })}
                <line x1={hoy} x2={hoy} y1="12" y2="182" stroke="#B91C1C" strokeWidth="2" strokeDasharray="5 3" />
                <text x={hoy + 4} y="12" fontSize="11" fill="#B91C1C" fontWeight="700">hoy (nov. 2026)</text>
                <line x1="80" x2="630" y1="185" y2="185" stroke="#6b7280" />
                {[2022, 2024, 2026, 2028, 2030, 2032].map(a => (
                    <text key={a} x={x(a)} y="203" fontSize="11" textAnchor="middle" fill="#4b5563">{a}</text>
                ))}
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 1. Las versiones de Python con soporte el 11 de noviembre de 2026. Cada barra va del primer lanzamiento al fin de vida; el color dice qué recibe hoy esa versión.</figcaption>
            <Fuente propia>con datos de <Cita k='python-devguide-versions' loc='«Supported versions»' narrativa /></Fuente>
        </figure>
    );
};

const FiguraCapas = () => {
    const capas = [
        { t: 'Tu código y tus datos', c: '#EDE9FE' },
        { t: 'Paquetes del proyecto (numpy, fastapi…)', c: '#DDD6FE' },
        { t: 'Intérprete de Python (3.14.10)', c: '#C4B5FD' },
        { t: 'Bibliotecas y archivos del sistema', c: '#E5E7EB' },
        { t: 'Núcleo del sistema operativo', c: '#D1D5DB' },
    ];
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 640 250" className="w-full h-auto" style={{ minWidth: 540 }} role="img"
                aria-label="Cinco capas, de arriba abajo: tu código, los paquetes, el intérprete, las bibliotecas del sistema y el núcleo. Un entorno virtual fija solo los paquetes; una imagen de contenedor fija de los paquetes a las bibliotecas del sistema; el núcleo lo pone siempre la máquina anfitriona.">
                {capas.map((k, i) => (
                    <g key={k.t}>
                        <rect x="20" y={10 + i * 46} width="360" height="38" rx="6" fill={k.c} stroke="#6b7280" />
                        <text x="200" y={34 + i * 46} fontSize="13" textAnchor="middle" fill="#111827">{k.t}</text>
                    </g>
                ))}
                <path d="M392 56 h10 v38 h-10" fill="none" stroke="#3D008D" strokeWidth="2" />
                <text x="410" y="80" fontSize="12" fill="#3D008D" fontWeight="700">lo que fija un entorno virtual</text>
                <path d="M392 56 h22 v130 h-22" fill="none" stroke="#B45309" strokeWidth="2" strokeDasharray="5 3" />
                <text x="420" y="132" fontSize="12" fill="#B45309" fontWeight="700">lo que fija una imagen</text>
                <text x="420" y="148" fontSize="12" fill="#B45309" fontWeight="700">de contenedor</text>
                <text x="420" y="226" fontSize="11" fill="#374151">el núcleo lo pone la máquina</text>
                <text x="420" y="240" fontSize="11" fill="#374151">anfitriona</text>
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 2. Qué capa fija cada herramienta. El entorno virtual usa un intérprete que ya está instalado; la imagen lo trae dentro.</figcaption>
            <Fuente propia>con base en <Cita k='python-doc-tutorial-venv' loc='§12.1' narrativa /> y <Cita k='docker-what-container' loc='«What is a container?»' narrativa /></Fuente>
        </figure>
    );
};

const FiguraGit = () => (
    <figure className="my-8">
        <div className="overflow-x-auto"><svg viewBox="0 0 680 150" className="w-full h-auto" style={{ minWidth: 560 }} role="img"
            aria-label="Cuatro cajas en fila: directorio de trabajo, área de preparación, repositorio local y repositorio remoto en GitHub. Las flechas son git add, git commit y git push.">
            <defs>
                <marker id="flecha-git" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
                    <path d="M0,0 L10,5 L0,10 z" fill="#3D008D" />
                </marker>
            </defs>
            {[
                { x: 10, t1: 'Directorio', t2: 'de trabajo' },
                { x: 180, t1: 'Área de', t2: 'preparación' },
                { x: 350, t1: 'Repositorio', t2: 'local (.git)' },
                { x: 520, t1: 'Repositorio', t2: 'remoto (GitHub)' },
            ].map(c => (
                <g key={c.x}>
                    <rect x={c.x} y="40" width="150" height="62" rx="8" fill={c.x === 520 ? '#F3F4F6' : '#EDE9FE'} stroke="#3D008D" strokeDasharray={c.x === 520 ? '5 3' : ''} />
                    <text x={c.x + 75} y="66" fontSize="13" textAnchor="middle" fill="#111827">{c.t1}</text>
                    <text x={c.x + 75} y="84" fontSize="13" textAnchor="middle" fill="#111827">{c.t2}</text>
                </g>
            ))}
            {[{ a: 160, b: 178, t: 'git add' }, { a: 330, b: 348, t: 'git commit' }, { a: 500, b: 518, t: 'git push' }].map(f => (
                <g key={f.t}>
                    <line x1={f.a} y1="71" x2={f.b} y2="71" stroke="#3D008D" strokeWidth="2" markerEnd="url(#flecha-git)" />
                    <text x={(f.a + f.b) / 2} y="28" fontSize="12" textAnchor="middle" fill="#3D008D" fontWeight="700" fontFamily="monospace">{f.t}</text>
                </g>
            ))}
            <text x="340" y="132" fontSize="11" textAnchor="middle" fill="#4b5563">Las tres primeras viven en tu máquina; la cuarta es una copia que sirve de respaldo.</text>
        </svg></div>
        <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 3. Las tres zonas de un proyecto Git y el remoto. Cada comando mueve cambios una zona a la derecha.</figcaption>
        <Fuente propia>con base en <Cita k='chacon2014progit' loc='§1.3' narrativa /></Fuente>
    </figure>
);

const FiguraDecorador = () => (
    <figure className="my-8">
        <div className="overflow-x-auto"><svg viewBox="0 0 660 190" className="w-full h-auto" style={{ minWidth: 560 }} role="img"
            aria-label="Antes de decorar, el nombre media apunta a la función original. Después, media apunta al envoltorio, que valida la entrada y luego llama a la función original.">
            <defs>
                <marker id="flecha-dec" markerWidth="10" markerHeight="10" refX="9" refY="5" orient="auto">
                    <path d="M0,0 L10,5 L0,10 z" fill="#3D008D" />
                </marker>
            </defs>
            <text x="20" y="22" fontSize="13" fontWeight="700" fill="#111827">Sin decorar</text>
            <rect x="20" y="34" width="90" height="34" rx="6" fill="#F3F4F6" stroke="#6b7280" />
            <text x="65" y="56" fontSize="13" textAnchor="middle" fontFamily="monospace">media</text>
            <line x1="110" y1="51" x2="170" y2="51" stroke="#3D008D" strokeWidth="2" markerEnd="url(#flecha-dec)" />
            <rect x="172" y="34" width="170" height="34" rx="6" fill="#EDE9FE" stroke="#3D008D" />
            <text x="257" y="56" fontSize="12" textAnchor="middle">función original</text>
            <text x="20" y="108" fontSize="13" fontWeight="700" fill="#111827">Con @validar_entrada()</text>
            <rect x="20" y="120" width="90" height="34" rx="6" fill="#F3F4F6" stroke="#6b7280" />
            <text x="65" y="142" fontSize="13" textAnchor="middle" fontFamily="monospace">media</text>
            <line x1="110" y1="137" x2="170" y2="137" stroke="#3D008D" strokeWidth="2" markerEnd="url(#flecha-dec)" />
            <rect x="172" y="120" width="190" height="34" rx="6" fill="#FDE68A" stroke="#B45309" />
            <text x="267" y="142" fontSize="12" textAnchor="middle">envoltorio: valida la entrada</text>
            <line x1="362" y1="137" x2="430" y2="137" stroke="#3D008D" strokeWidth="2" markerEnd="url(#flecha-dec)" />
            <text x="396" y="128" fontSize="11" textAnchor="middle" fill="#3D008D">si pasa</text>
            <rect x="432" y="120" width="170" height="34" rx="6" fill="#EDE9FE" stroke="#3D008D" />
            <text x="517" y="142" fontSize="12" textAnchor="middle">función original</text>
            <text x="267" y="178" fontSize="11" textAnchor="middle" fill="#B91C1C">si no pasa: ValueError</text>
        </svg></div>
        <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 4. Decorar es reasignar un nombre: <code>media = validar_entrada(n_minimo=2)(media)</code>. Quien llama a <code>media</code> llama, sin saberlo, al envoltorio.</figcaption>
        <Fuente propia>con base en <Cita k='python-doc-glossary' loc='«decorator»' narrativa /></Fuente>
    </figure>
);

/* ------------------------------------------------------------ 1. Antes de empezar */

const AperturaSection = () => (
    <div className="prose-lp">
        <Motivacion gancho="Hoy tu código deja de ser sólo tuyo">
            <p>Hasta ahora, un análisis que corre en tu portátil es un análisis que funciona. A partir de esta semana eso deja de bastar: el proyecto de este curso termina en una <strong>URL pública</strong> que alguien abre desde otra máquina, con otro sistema operativo, sin poder preguntarte nada.</p>
            <p>Entre esas dos cosas —un script que corre aquí y un servicio que corre en cualquier parte— hay cuatro piezas, y son las de hoy: la <strong>versión de Python</strong> que el curso fija, el <strong>entorno</strong> que aísla tus dependencias, el <strong>repositorio</strong> que guarda tu historia y los <strong>decoradores</strong>. Los decoradores parecen el tema menor de la lista y son el que más vas a ver: FastAPI declara cada ruta con uno, Pydantic valida campos con otro y FastAPI cachea la configuración con un tercero. Vuelven en las semanas 4, 6, 8 y 9.</p>
            <p>No vas a escribir una API hoy. Vas a montar el sitio donde va a vivir: al terminar la sesión, el repositorio de tu proyecto integrador existe, tiene su entorno, sus dependencias fijadas y sus primeros commits.</p>
        </Motivacion>

        <h3>Cómo se usa este material en la sesión</h3>
        <p>Semana 1 · sesión de 4 h · 60 min de exposición y 180 min de práctica guiada.</p>
        <table>
            <thead><tr><th>Momento</th><th>Tiempo</th><th>Qué se hace</th></tr></thead>
            <tbody>
                <tr><td>Exposición</td><td>60 min</td><td><ul>
                    <li>Por qué el curso fija Python 3.14.10 (sección 2)</li>
                    <li>Anotaciones de tipo y <code>match</code> (sección 2)</li>
                    <li>Entornos virtuales y dependencias fijadas (sección 3)</li>
                    <li>Git para un solo desarrollador (sección 5)</li>
                    <li>Decoradores (sección 6)</li>
                </ul></td></tr>
                <tr><td>Práctica guiada</td><td>180 min</td><td><ul>
                    <li>El reto de la sección 7: el repositorio del proyecto, con su entorno, su <code>requirements.txt</code>, un decorador propio y tres commits</li>
                    <li>Los ejercicios de cada sección</li>
                </ul></td></tr>
                <tr><td>Material de consulta fuera de sesión</td><td>—</td><td><ul>
                    <li>La sección 4 (cuándo un entorno no basta), que adelanta la semana 11</li>
                    <li>Las lecturas de la síntesis</li>
                </ul></td></tr>
            </tbody>
        </table>
        <Fuente propia>según el syllabus del curso (60 min de exposición y 180 de práctica)</Fuente>

        <Box type="info" label="Lo que entregas esta semana">
            <p className="mb-0">El enlace al repositorio de tu proyecto integrador con lo que pide el reto de la sección 7. Es lo que la semana 2 usa para hacer su primera petición HTTP: los datos de tu proyecto llegarán por una API, así que hoy no hace falta elegir ningún archivo de datos.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 2. Versión, anotaciones y match */

const VersionSection = () => (
    <div className="prose-lp">
        <h3>Por qué el curso fija una versión</h3>
        <p>Un análisis no lo produce solo tu código: lo produce tu código <em>ejecutado por un intérprete concreto</em>. Si tú usas una versión de Python y quien despliega tu servicio usa otra, el mismo archivo puede comportarse distinto. Por eso el curso no dice «Python», dice <strong>Python 3.14.10</strong>: la versión exacta, con su número de parche. La razón para fijarla es la reproducibilidad, no que sea «la mejor».</p>
        <p>Por qué esa y no otra tiene tres razones que se pueden comprobar. La primera es el soporte: en noviembre de 2026, la 3.14 recibe corrección de errores y su fin de vida es octubre de 2030, mientras que la 3.11 solo recibe parches de seguridad y termina en octubre de 2027 <Cita k='python-devguide-versions' loc='«Supported versions»' />. La segunda es el ecosistema: NumPy, SciPy, Matplotlib y otros proyectos científicos respaldan una recomendación común, dejar de soportar cada versión de Python tres años después de su primer lanzamiento <Cita k='mueller-spec0' loc='«Description»' />. La 3.11 salió en octubre de 2022, así que por esa regla el ecosistema la dejó en octubre de 2025: una cohorte que la use en 2027 trabajaría con librerías congeladas. La tercera es el despliegue: Render, la plataforma de la semana 12, usa por defecto la 3.14.10 en los servicios creados desde el 3 de noviembre de 2026 <Cita k='render-doc-python' loc='«Current default Python version»' />.</p>

        <FiguraSoporte />

        <Box type="warn" label="Lo que la versión no te da">
            <p className="mb-0">Fijar la versión no hace que tu código sea correcto ni más rápido; hace que sea <strong>el mismo</strong> en todas partes. Cuando una versión nueva promete velocidad, conviene leer la letra pequeña: la 3.11 se anunció un 25 % más rápida que la 3.10 en promedio, medida con el conjunto de referencia pyperformance y compilada con GCC en Ubuntu Linux <Cita k='python-doc-whatsnew311' loc='sección «Faster CPython»' />. Es una media medida con un compilador y un sistema concretos, no una promesa sobre tu programa.</p>
        </Box>

        <h3>Anotaciones de tipo: lo que dicen y lo que no hacen</h3>
        <p>Desde ahora vas a escribir funciones así: <code>def promedio(valores: list[float]) -&gt; float</code>. Lo que va después de los dos puntos y de la flecha son <strong>anotaciones de tipo</strong>: declaran el tipo de los argumentos y del valor que devuelve la función <Cita k='pep0484' loc='«Abstract»' />. Se escriben con los tipos de siempre: <code>list[float]</code> en lugar de <code>List[float]</code> desde la 3.9 <Cita k='pep0585' loc='«Abstract»' />, e <code>int | str</code> en lugar de <code>Union[int, str]</code> desde la 3.10 <Cita k='pep0604' loc='«Proposal»' />.</p>
        <p>La sorpresa del primer día es que <strong>Python no las comprueba al ejecutar</strong>: las guarda, pero no hace ninguna verificación de tipos en tiempo de ejecución <Cita k='pep0484' loc='«Abstract»' />. Mira:</p>
        <CodeBlock title="promedio.py" lang="python" code={CODIGO_TIPOS} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={`5.0`} />) }]} />
        <p>La función pedía una lista de <code>float</code> y recibió una tupla de enteros, y corrió sin quejarse. Un <strong>verificador de tipos estático</strong> como mypy, que trabaja aparte del intérprete <Cita k='mypy-doc' loc='portada' />, sí lo señala:</p>
        <CodeBlock lang="shell" code={`$ mypy promedio.py
promedio.py:5: error: Argument 1 to "promedio" has incompatible type "tuple[int, int, int]"; expected "list[float]"  [arg-type]
Found 1 error in 1 file (checked 1 source file)`} />
        <p>Guarda esta idea para la semana 4: <strong>Pydantic</strong> es justamente una librería que sí hace cumplir las anotaciones, al ejecutar, sobre los datos que llegan de fuera.</p>

        <h3>match: comparar la forma de un dato</h3>
        <p>Python 3.10 introdujo <code>match</code>/<code>case</code>, la coincidencia de patrones estructurales <Cita k='pep0634' loc='encabezado' />. No es un <code>switch</code> de otros lenguajes: compara un valor con <em>formas</em> —un diccionario con tales claves, una lista de tal largo— y, si encaja, saca sus partes a variables. Es lo que necesitas cuando un dato llega de una API y no sabes si viene completo.</p>
        <CodeBlock title="clasificar.py" lang="python" code={CODIGO_MATCH} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_MATCH} />) }]} />
        <p>Lee los cuatro casos de arriba abajo, porque el orden importa: gana el primero que encaje. Un patrón de mapeo (como un diccionario) encaja si <strong>todas las claves que nombra</strong> están en el dato y sus valores encajan a su vez <Cita k='python-doc-compound' loc='§8.6.4.9, «Mapping Patterns»' />. La lista del último registro no es un diccionario, así que solo la atrapa el <code>case _</code>.</p>

        <h3>Ejercicios</h3>
        <Ejercicio tipo="E2"><MCQ
            pregunta={<>¿Qué devuelve <code>clasificar_registro({'{'}"ticker": "AAPL", "precio": 0{'}'})</code>?</>}
            opciones={[
                { texto: '"válido: AAPL a 0"', correcta: false },
                { texto: '"falta el precio"', correcta: false },
                { texto: '"precio no válido"', correcta: true, justificacion: 'El primer caso tiene la forma correcta, pero su guarda (if precio > 0) es falsa con 0, así que no gana. El segundo pide un ticker de texto y una clave precio con cualquier valor: encaja.' },
                { texto: 'Un error, porque 0 no es un float', correcta: false },
            ]}
        /></Ejercicio>

        <DetectaError
            titulo="Diagnostica el clasificador"
            enunciado={<>Esta función debía marcar como <code>"error"</code> solo las observaciones sin valor, pero con <code>[{'{'}"z": 0.5{'}'}, {'{'}"z": 3.2{'}'}, {'{'}"valor": None{'}'}]</code> imprime <code>['error', 'error', 'error']</code>. <strong>¿Qué línea causa el fallo?</strong></>}
            lang="python"
            lineas={[
                'def clasificar(obs: dict) -> str:',
                '    match obs:',
                '        case {"valor": None} | {}:',
                '            return "error"',
                '        case {"z": z} if abs(z) > 3:',
                '            return "atípico severo"',
                '        case _:',
                '            return "válido"',
            ]}
            lineaCorrecta={3}
            tipos={[
                'Error de sintaxis: | no se puede usar entre dos patrones de case.',
                'Error de tipo: abs() no acepta el valor de z que sale del diccionario.',
                'Error de lógica: el patrón {} encaja con cualquier diccionario.',
                'Error de orden: el case _ debería ir primero, antes que los demás.',
            ]}
            tipoCorrecto={2}
            consecuencias={[
                'La función se detiene con una excepción en la primera observación.',
                'Todas las observaciones salen como "error", sin ningún aviso.',
                'Solo las observaciones atípicas salen como "error".',
                'Python rechaza el archivo al importarlo.',
            ]}
            consecuenciaCorrecta={1}
            explicacion={<>Un patrón de diccionario encaja si están todas las claves que nombra; <code>{'{}'}</code> no nombra ninguna, así que encaja con cualquier diccionario. Como va en el primer <code>case</code>, se lo lleva todo. Lo comprobamos ejecutándolo en Python 3.10, 3.11 y 3.14: la salida es la misma.</>}
            impacto={<>Es un error silencioso: el programa no falla, simplemente clasifica mal todo. En un servicio de verdad, cada dato bueno se rechazaría como «error» y nadie lo notaría hasta revisar los resultados.</>}
        />
    </div>
);

/* ------------------------------------------------------------ 3. Entornos */

const EntornosSection = () => (
    <div className="prose-lp">
        <h3>Qué es un entorno virtual</h3>
        <p>Dos proyectos tuyos pueden necesitar versiones distintas de la misma librería. La solución es un <strong>entorno virtual</strong>: un directorio con su propia instalación de Python para una versión concreta y sus propios paquetes; aplicaciones distintas pueden usar entornos distintos <Cita k='python-doc-tutorial-venv' loc='§12.1' />. La herramienta para crearlos es el módulo <code>venv</code> <Cita k='python-doc-tutorial-venv' loc='§12.2' />.</p>

        <FiguraCapas />

        <p>Fíjate en lo que la figura dice que <em>no</em> fija un entorno: el intérprete ya debe estar instalado, y el sistema operativo es el tuyo. Por eso un entorno resuelve los conflictos entre paquetes, pero no garantiza que tu código dé lo mismo en cualquier máquina. Para eso hacen falta más capas, y es el tema de la sección 4.</p>

        <h3>Crear, activar y fijar</h3>
        <Tabs tabs={[
            { label: 'macOS y Linux', content: (<CodeBlock lang="shell" code={`python3.14 -m venv .venv
source .venv/bin/activate
python --version                 # Python 3.14.x
pip install numpy==2.5.4 scipy==1.18.1`} />) },
            { label: 'Windows (PowerShell)', content: (<CodeBlock lang="shell" code={`py -3.14 -m venv .venv
.venv\\Scripts\\Activate.ps1
python --version                 # Python 3.14.x
pip install numpy==2.5.4 scipy==1.18.1`} />) },
        ]} />
        <p>El nombre <code>.venv</code> es una convención: la carpeta empieza por punto y va en el <code>.gitignore</code>, porque el entorno se reconstruye, no se comparte. Lo que se comparte es la lista de lo que hay que instalar.</p>
        <p>Medido el 2026-11-11 en macOS con Python 3.14.4, un entorno recién creado ocupa 13 MB; con Python 3.11, 21 MB. La cifra cambia con la versión y el sistema, así que no la tomes como regla.</p>

        <h3>requirements.txt: lo que escribes y lo que congelas</h3>
        <p>Hay dos maneras de escribir la lista, y conviene distinguirlas. <code>pip freeze</code> escribe los paquetes instalados, en formato de requisitos <Cita k='pip-doc-freeze' loc='«Description»' />. En un entorno donde instalaste tres paquetes (numpy, scipy y mypy) salen ocho líneas, porque aparecen también las dependencias de las dependencias:</p>
        <CodeBlock lang="text" title="pip freeze (salida real, 2026-11-11)" code={`ast_serialize==0.13.1
librt==0.16.0
mypy==2.4.1
mypy_extensions==1.2.0
numpy==2.5.4
pathspec==1.1.1
scipy==1.18.1
typing_extensions==4.16.0`} />
        <p>La otra manera es escribir a mano solo lo que tu proyecto usa, con su versión exacta (<code>numpy==2.5.4</code>). En este curso hacemos eso en <code>requirements.txt</code>. Ninguna de las dos garantiza un entorno idéntico. Fijar versiones supone que nadie cambia un paquete sin subir su número <Cita k='pip-doc-repeatable' loc='«Pinning the package versions»' />, y los paquetes compilados suelen ser propios de un sistema operativo y una arquitectura <Cita k='pip-doc-repeatable' loc='«Using a wheelhouse»' />. Fijas <em>versiones</em>; no fijas la máquina.</p>

        <h3>¿venv o conda?</h3>
        <table>
            <thead><tr><th></th><th>venv + pip</th><th>conda</th></tr></thead>
            <tbody>
                <tr><td>Viene con Python</td><td>Sí</td><td>No: se instala aparte (Miniforge, Anaconda)</td></tr>
                <tr><td>Instala</td><td>Paquetes de Python (PyPI)</td><td>Paquetes de Python y de otros lenguajes, con sus bibliotecas compiladas</td></tr>
                <tr><td>Lo usa el despliegue del curso</td><td>Sí (Render y la imagen de la semana 11)</td><td>No</td></tr>
            </tbody>
        </table>
        <Fuente propia />
        <p>En este curso usamos <strong>venv</strong>, porque es lo que usa el despliegue. conda tiene su lugar, y algunas creencias sobre él envejecieron: desde la versión 23.10 su resolvedor por defecto es libmamba, construido sobre un resolvedor mucho más rápido <Cita k='rodriguezguerra2023conda' loc='primer párrafo' />. Y algunas librerías que antes «pedían» conda hoy se instalan bien con pip. GeoPandas, por ejemplo, también puede instalarse con pip, y sus dependencias principales (shapely, pyproj, pyogrio) traen ruedas binarias para Mac, Linux y Windows <Cita k='geopandas-install' loc='«Installing with pip»' />.</p>

        <OrdenaPasos
            titulo="Ordena el arranque de un proyecto"
            enunciado="Tienes una carpeta vacía en la que ya corriste git init, y Python 3.14 instalado. Ordena los pasos para dejar el proyecto con su entorno y sus dependencias fijadas."
            lang="shell"
            pasos={[
                'python3.14 -m venv .venv',
                'source .venv/bin/activate',
                'pip install numpy==2.5.4',
                'echo "numpy==2.5.4" > requirements.txt',
                'git add requirements.txt',
                'git commit -m "Fija numpy 2.5.4"',
            ]}
            pista="Nada se instala donde debe hasta que el entorno está activado, y nada entra en un commit hasta que se añade con git add."
        />
    </div>
);

/* ------------------------------------------------------------ 4. Contenedor */

const ContenedorSection = () => (
    <div className="prose-lp">
        <Box type="info" label="Adelanto de la semana 11">
            <p className="mb-0">Esta sección da solo el criterio para saber cuándo un entorno no basta. Construir imágenes, escribir un Dockerfile y desplegarlas es materia de la semana 11.</p>
        </Box>
        <p>Vuelve a la figura 2. Un entorno virtual fija los paquetes; todo lo que hay debajo —el intérprete, las bibliotecas del sistema— lo pone tu máquina. Un <strong>contenedor</strong> sube la línea: su imagen trae el sistema de archivos con las bibliotecas, el intérprete y los paquetes. Lo que no trae es el núcleo: los contenedores de una máquina comparten el núcleo del sistema operativo anfitrión y corren como procesos aislados <Cita k='docker-what-container' loc='«What is a container?»' />. Por eso un contenedor no es una máquina virtual: virtualiza el sistema operativo, no el hardware <Cita k='docker-what-container' loc='«Comparing Containers and Virtual Machines»' />.</p>
        <p>Dos detalles separan «uso Docker» de «mi análisis es reproducible». El primero: además de su etiqueta (como <code>python:3.14.10-slim-bookworm</code>), una imagen tiene un <em>digest</em>, un identificador inmutable por el que también se puede descargar <Cita k='docker-doc-pull' loc='«Pull an image by digest (immutable identifier)»' />. Fijar una imagen por su digest es la forma más estricta de pedir siempre la misma. El segundo: la imagen oficial de Python publica esa etiqueta, que es la que usará el curso en la semana 11 <Cita k='docker-hub-python' loc='etiquetas 3.14' />.</p>

        <Ejercicio tipo="E8"><Reto
            titulo="¿Entorno o contenedor?"
            solucion={<Box type="tip" label="Criterio">
                <p>Para tu compañera basta un <strong>entorno virtual</strong> con <code>requirements.txt</code> fijado: tiene Python 3.14 instalado, el análisis solo usa paquetes que se instalan con pip y lo que quiere es correrlo, no desplegarlo. Un contenedor le pediría instalar Docker para ganar poco.</p>
                <p className="mb-0">Para el servidor del curso, un <strong>contenedor</strong>: ahí no controlas qué hay instalado, el servicio debe arrancar igual cada vez, y la imagen fija el intérprete y las bibliotecas del sistema que un entorno no fija. Aun así, fíjalo por versión exacta (y, si la reproducibilidad es crítica, por digest).</p>
            </Box>}>
            <p>Tienes dos situaciones. (a) Una compañera con Windows quiere correr tu análisis, que usa numpy, scipy y pandas. (b) El mismo análisis debe correr como servicio en un servidor que tú no administras. ¿Qué usarías en cada caso y por qué? Escribe tu respuesta antes de abrir la solución.</p>
        </Reto></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 5. Git */

const GitSection = () => (
    <div className="prose-lp">
        <h3>Git no es GitHub</h3>
        <p><strong>Git</strong> es el programa de control de versiones que instalas en tu máquina. La mayoría de sus operaciones solo necesitan archivos y recursos locales; en general no requieren información de otra máquina de la red <Cita k='chacon2014progit' loc='§1.3' />. <strong>GitHub</strong> es un servicio que guarda una copia de ese repositorio en la nube, para respaldarlo o compartirlo. Este curso usa Git como lo usa <strong>un solo desarrollador</strong>: tu historia, tus commits, y GitHub como copia de respaldo y como la dirección desde la que se despliega tu proyecto en la semana 12. En 2019 GitHub anunció que su plan gratuito incluía repositorios privados ilimitados <Cita k='friedman2019newyear' loc='primer párrafo' />, y su plan gratuito los sigue incluyendo <Cita k='github-pricing' loc='plan «Free»' />.</p>

        <h3>Las tres zonas</h3>
        <p>Un archivo de un proyecto Git está en uno de tres estados: modificado, preparado o confirmado. De ahí salen las tres zonas de un proyecto: el directorio de trabajo, el área de preparación y el repositorio <Cita k='chacon2014progit' loc='§1.3' />.</p>
        <FiguraGit />

        <h3>El primer commit, paso a paso</h3>
        <p>Esto es lo que pasa en el repositorio de tu proyecto. La salida es real; tu identificador de commit (<code>afa30ad</code>) será otro, porque depende del contenido, la fecha y el autor.</p>
        <CodeBlock lang="shell" title="riesgo-api (salida real, git 2.54)" code={`$ git init
Initialized empty Git repository in .../riesgo-api/.git/
$ git status
On branch main

No commits yet

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	.gitignore
	requirements.txt
	src/

nothing added to commit but untracked files present (use "git add" to track)
$ git add .
$ git commit -m "Estructura inicial del proyecto"
[main (root-commit) afa30ad] Estructura inicial del proyecto
 3 files changed, 7 insertions(+)
 create mode 100644 .gitignore
 create mode 100644 requirements.txt
 create mode 100644 src/main.py`} />
        <p>La rama se llama <code>main</code> porque esta versión de Git la nombra así por defecto. El nombre se configura con <code>init.defaultBranch</code> <Cita k='git-doc-init' loc='«--initial-branch»' />; si tu Git crea <code>master</code>, renómbrala con <code>git branch -M main</code> antes de conectarla a GitHub.</p>

        <Box type="warn" label="El .gitignore va antes del primer commit">
            <p className="mb-0">Lo que entra en un commit queda en la historia aunque después lo borres. Un archivo <code>.env</code> con una clave, versionado una sola vez, sigue en la historia de un repositorio público: borrarlo no basta, hay que revocar la clave. Por eso el <code>.gitignore</code> (con <code>.venv/</code>, <code>.env</code>, <code>__pycache__/</code> y los datos) se escribe antes del primer <code>git add</code>.</p>
        </Box>

        <Emparejamiento
            titulo="¿Qué mueve cada comando?"
            enunciado="Relaciona cada comando con lo que hace, según la figura 3."
            lang="shell"
            etiquetaIzq="Comando"
            etiquetaDer="Lo que hace"
            izquierda={['git add analisis.py', 'git commit -m "…"', 'git push', 'git status']}
            derecha={[
                'Copia los commits locales al repositorio remoto.',
                'Muestra en qué zona está cada archivo; no mueve nada.',
                'Pasa el archivo del directorio de trabajo al área de preparación.',
                'Guarda lo preparado como una nueva versión en el repositorio local.',
            ]}
            solucion={[2, 3, 0, 1]}
        />
    </div>
);

/* ------------------------------------------------------------ 6. Decoradores */

const DecoradoresSection = () => (
    <div className="prose-lp">
        <h3>Qué es un decorador</h3>
        <p>Un decorador es una función que recibe una función y devuelve otra, y que suele aplicarse con la sintaxis <code>@</code>; esa sintaxis es solo azúcar sintáctico para reasignar el nombre <Cita k='python-doc-glossary' loc='«decorator»' />. Escribir <code>@d</code> encima de <code>def f</code> equivale a escribir <code>f = d(f)</code> después de definirla, con una diferencia: el nombre <code>f</code> nunca llega a apuntar a la función sin decorar <Cita k='pep0318' loc='«Current Syntax»' />.</p>
        <p>Lo importante es <em>cuándo</em> se ejecuta cada cosa. El cuerpo del decorador corre una vez, al definir la función; el envoltorio corre cada vez que alguien la llama.</p>
        <TablaTraza
            titulo="Traza: ¿en qué orden se imprime?"
            enunciado={<>Completa la columna <strong>Salida</strong>. El programa se ejecuta de arriba abajo.</>}
            codigo={CODIGO_TRAZA}
            lang="python"
            columnas={[
                { clave: 'paso', titulo: 'Paso' },
                { clave: 'instruccion', titulo: 'Qué se ejecuta' },
                { clave: 'salida', titulo: 'Salida' },
            ]}
            ocultas={['salida']}
            filas={[
                { paso: 1, instruccion: '@anunciar al definir doble', salida: '1. decorando doble' },
                { paso: 2, instruccion: 'doble(5) llama al envoltorio', salida: '2. antes' },
                { paso: 3, instruccion: 'el envoltorio llama a la doble original', salida: '   dentro de doble' },
                { paso: 4, instruccion: 'la original devuelve 10', salida: '3. después' },
                { paso: 5, instruccion: 'print(doble(5))', salida: '10' },
            ]}
            pista="«1. decorando» sale una sola vez, aunque llames a doble cien veces."
        />

        <h3>Un decorador que valida la entrada</h3>
        <p>Este es el decorador que vas a escribir en el reto. Antes de dejar pasar la llamada, comprueba que los datos sean utilizables: suficientes valores, todos números y ninguno NaN. Es lo mismo que hará Pydantic en la semana 4 con los datos de una petición.</p>
        <CodeBlock title="validacion.py" lang="python" code={CODIGO_DECORADOR} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_DECORADOR} />) }]} />
        <FiguraDecorador />
        <p>La segunda línea de la salida es obra de <code>functools.wraps</code>: copia el nombre y la documentación de la función original al envoltorio <Cita k='python-doc-functools' loc='«functools.wraps»' />. Sin él, <code>media.__name__</code> diría <code>envoltorio</code>, <code>media.__doc__</code> sería <code>None</code> y <code>help(media)</code> describiría el envoltorio. Los mensajes de error no cambiarían: los arma <code>func.__name__</code>, que es la función original.</p>
        <p>Ojo con el docstring: promete «números finitos», pero <code>math.isnan</code> solo atrapa el NaN, y <code>media([1.0, float("inf")])</code> devuelve <code>inf</code> sin protestar. Para rechazar también el infinito, la condición es <code>not math.isfinite(v)</code>, como en el módulo de limpieza de la práctica.</p>

        <h3>Lo que un decorador no debe decidir</h3>
        <p>Validar la <em>entrada</em> es una cosa; decidir el <em>método estadístico</em> es otra. Una idea que circula es un decorador que corre Shapiro-Wilk y, si rechaza normalidad, bloquea la prueba t. Parece prudente y no lo es. Un estudio encontró que la prueba previa de normalidad alteró seriamente el error tipo I condicional del análisis posterior, tanto en pruebas paramétricas como no paramétricas <Cita k='rochon2012test' loc='«Results»' />, y concluyó que, desde un punto de vista formal, es incorrecta y debería evitarse <Cita k='rochon2012test' loc='«Conclusions»' />. Los mismos autores añaden que, en la práctica y en los casos que estudiaron, el daño no pareció grande <Cita k='rochon2012test' loc='«Conclusions»' />. Su estudio comparaba dos muestras; aquí lo comprobamos con una:</p>
        <CodeBlock title="simulacion_guardian.py" lang="python" code={CODIGO_SIMULACION} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={SALIDA_SIMULACION} />) }]} />
        <Box type="info" label="Cómo leer la salida">
            <p className="mb-0">Los datos son exponenciales y la hipótesis nula es cierta, así que una prueba bien calibrada rechazaría cerca del 5 %. Con n = 100 la t rechaza el 6,0 % —el teorema central del límite la sostiene— y el «guardián» la bloquea siempre. Con n = 20 deja pasar las muestras que parecen normales, y en ellas la t rechaza el 14,5 %. Si con tu diseño y tu tamaño de muestra la t no es defendible, mira la prueba de Wilcoxon: en SciPy, <code>wilcoxon</code> acepta directamente como <code>x</code> unas diferencias, sin pasar <code>y</code>, y prueba si su distribución es simétrica alrededor de cero <Cita k='scipy-doc-wilcoxon' loc='parámetro «x»' />. Para comparar una muestra con un valor de referencia, esas diferencias son <code>x - valor</code>. Mann-Whitney no sirve aquí: compara dos muestras independientes <Cita k='scipy-doc-mannwhitneyu' loc='descripción' />.</p>
        </Box>

        <Ejercicio tipo="E7"><MCQ
            pregunta="Con n = 20, el «guardián» deja pasar el 17 % de las muestras. ¿Qué dice la cifra 0,145 de la simulación?"
            opciones={[
                { texto: 'Que la prueba t, con datos exponenciales, se equivoca en el 14,5 % de todas las muestras simuladas, pasen o no.', correcta: false },
                { texto: 'Que Shapiro-Wilk rechazó la normalidad en el 14,5 % de las muestras y el guardián las bloqueó.', correcta: false },
                { texto: 'Que, entre las muestras que pasaron Shapiro, la t rechazó la hipótesis nula cierta el 14,5 % de las veces.', correcta: true, justificacion: 'Es un error tipo I condicional: se calcula solo sobre las muestras que el guardián dejó pasar. Sin guardián, la t rechaza el 7,9 %. Filtrar por Shapiro no protege: deja pasar justo muestras en las que la t se equivoca más.' },
                { texto: 'Que el 14,5 % de las muestras generadas no venían de una distribución exponencial, por un fallo de la semilla elegida.', correcta: false },
            ]}
        /></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 7. Práctica guiada */

const PracticaSection = () => (
    <div className="prose-lp">
        <p>Esta es la práctica de la sesión (180 min). Al terminar, el repositorio de tu proyecto integrador existe y la semana 2 puede empezar a usarlo.</p>

        <h3>El módulo de limpieza</h3>
        <p>La pieza central del reto es un módulo con las funciones que limpian los datos de tu proyecto. Vuelve dos veces: en la semana 3 lo convertirás en una clase con estado, y en la semana 5 lo expondrás como un endpoint. Por eso conviene escribirlo bien desde hoy: <strong>funciones puras</strong> (reciben datos y devuelven datos, sin imprimir ni modificar nada fuera de ellas), con anotaciones de tipo y con su entrada validada por tu decorador. Este es un ejemplo con registros de precios:</p>
        <CodeBlock title="src/limpieza.py" lang="python" code={`"""Limpieza de los registros de precios que llegan de la API."""
import math

from validacion import validar_entrada


def registros_validos(registros: list[dict]) -> list[dict]:
    """Deja solo los registros con ticker de texto y precio positivo."""
    return [
        r for r in registros
        if isinstance(r.get("ticker"), str)
        and isinstance(r.get("precio"), (int, float))
        and not isinstance(r.get("precio"), bool)
        and math.isfinite(r["precio"])
        and r["precio"] > 0
    ]


@validar_entrada(n_minimo=2)
def rendimientos(precios: list[float]) -> list[float]:
    """Rendimientos simples entre precios consecutivos."""
    return [p1 / p0 - 1 for p0, p1 in zip(precios, precios[1:])]`} />
        <CodeBlock title="src/usar_limpieza.py" lang="python" code={`from limpieza import registros_validos, rendimientos

registros: list[dict] = [
    {"ticker": "AAPL", "precio": 100.0},
    {"ticker": "AAPL", "precio": -1},
    {"ticker": "AAPL", "precio": 105.0},
    {"precio": 3.0},
    {"ticker": "AAPL", "precio": 102.9},
]
validos = registros_validos(registros)
print(len(validos), "de", len(registros), "registros válidos")
print([round(r, 4) for r in rendimientos([r["precio"] for r in validos])])`} />
        <Accordion items={[{ titulo: 'Ver salida', contenido: (<CodeBlock lang="text" code={`3 de 5 registros válidos
[0.05, -0.02]`} />) }]} />
        <p>Los precios son ilustrativos. <code>mypy src</code> no encuentra errores en estos dos archivos.</p>
        <Ejercicio tipo="E8"><Reto
            titulo="El repositorio del proyecto"
            solucion={<Box type="tip" label="Cómo saber que está bien">
                <ol className="list-decimal ml-5 space-y-1 mb-0">
                    <li>Otra persona clona el repositorio, crea un entorno con Python 3.14, corre <code>pip install -r requirements.txt</code> y luego <code>python -m pytest</code>: todo pasa sin tocar nada.</li>
                    <li><code>git log --oneline</code> muestra tres commits o más, cada uno con un mensaje que dice qué cambió.</li>
                    <li><code>.venv/</code> y <code>.env</code> no aparecen en GitHub.</li>
                    <li>Tu decorador tiene una prueba que pasa con datos buenos y otra que comprueba que rechaza datos malos.</li>
                </ol>
            </Box>}>
            <ol className="list-decimal ml-5 space-y-2">
                <li>Crea la carpeta del proyecto y su <code>.gitignore</code> (con <code>.venv/</code>, <code>.env</code>, <code>__pycache__/</code> y <code>datos/</code>) <strong>antes</strong> del primer commit.</li>
                <li>Crea el entorno con Python 3.14 y escribe <code>requirements.txt</code> a mano, con versión exacta, con lo que vas a usar esta semana (al menos <code>pytest</code>).</li>
                <li>En <code>src/validacion.py</code> escribe un decorador propio que valide la entrada (por ejemplo, que una serie tenga suficientes observaciones o que no traiga valores faltantes). Usa anotaciones de tipo y <code>functools.wraps</code>.</li>
                <li>En <code>src/limpieza.py</code> escribe al menos dos funciones puras que limpien los datos de tu proyecto, como en el ejemplo, y protege una con tu decorador.</li>
                <li>En <code>tests/test_limpieza.py</code>, dos pruebas: una con datos válidos y otra que compruebe que se lanza <code>ValueError</code> con datos malos. Para que pytest encuentre tus módulos en <code>src/</code>, crea un <code>pyproject.toml</code> con estas dos líneas; sin ellas, la recolección de pruebas falla con un error de importación:
                    <CodeBlock title="pyproject.toml" lang="toml" code={`[tool.pytest.ini_options]
pythonpath = ["src"]`} />
                </li>
                <li>Pasa <code>mypy src</code> sin errores.</li>
                <li>Haz al menos tres commits con sentido (estructura, limpieza con su decorador, pruebas) y sube el repositorio a GitHub como privado.</li>
            </ol>
            <p className="mb-0"><strong>Entregas:</strong> el enlace al repositorio (con acceso para el docente).</p>
        </Reto></Ejercicio>
    </div>
);

/* ------------------------------------------------------------ 8. Síntesis */

const SintesisSection = () => (
    <div className="prose-lp">
        <h3>Lo que quedó montado</h3>
        <Pipeline steps={[
            { num: 1, title: 'Versión', desc: 'Python 3.14.10, por reproducibilidad' },
            { num: 2, title: 'Entorno', desc: '.venv con requirements.txt fijado' },
            { num: 3, title: 'Repositorio', desc: 'Git local, GitHub de respaldo' },
            { num: 4, title: 'Decoradores', desc: 'Validan la entrada antes de calcular' },
        ]} />
        <Box type="tip" label="Antes de dar por terminado un proyecto">
            <ul className="mb-0">
                <li>¿El código corre desde cero en un entorno limpio con <code>requirements.txt</code>?</li>
                <li>¿Cada versión de paquete está fijada y sabes por qué es esa?</li>
                <li>¿<code>.env</code> y los datos están en el <code>.gitignore</code> desde el primer commit?</li>
                <li>¿Cada salida que muestras es la que produjo el código, con semilla si hay azar?</li>
                <li>¿Elegiste el método estadístico por el diseño y el tamaño de muestra, y no por un pretest?</li>
            </ul>
        </Box>

        <h3>Puente al capítulo 2</h3>
        <p>Tu proyecto tiene dónde vivir, pero todavía no habla con nadie. En la semana 2 le harás su primera petición HTTP a una API de datos, recibirás JSON y lo convertirás en objetos de Python. El <code>match</code> de la sección 2, que clasificaba registros «tal como llegan de una API», es el primer paso de esa conversación.</p>

        <Quiz titulo="Comprueba lo que entendiste" preguntas={[
            {
                pregunta: '¿Por qué el curso fija Python 3.14.10 y no solo «Python 3»?',
                opciones: [
                    { texto: 'Porque es la versión más rápida de Python y eso acorta el tiempo de los análisis.', correcta: false },
                    { texto: 'Porque las versiones anteriores de Python ya no se pueden descargar ni instalar.', correcta: false },
                    { texto: 'Porque la sentencia match solo existe a partir de Python 3.14.', correcta: false },
                    { texto: 'Para que el mismo código se ejecute igual en tu máquina y en el despliegue.', correcta: true },
                ],
                justificacion: 'Fijar la versión es una decisión de reproducibilidad. La 3.14 se elige además por su soporte (fin de vida en 2030), porque la usa Render y porque el ecosistema científico ya dejó atrás la 3.11. match existe desde la 3.10.',
            },
            {
                pregunta: 'Escribes def f(x: int) -> int y llamas f("hola"). ¿Qué pasa al ejecutar?',
                opciones: [
                    { texto: 'Nada distinto: Python no comprueba las anotaciones al ejecutar.', correcta: true },
                    { texto: 'Python lanza un error de tipo antes de entrar, porque "hola" no es un int.', correcta: false },
                    { texto: 'Python convierte "hola" a entero y la función devuelve un número.', correcta: false },
                    { texto: 'El archivo no se puede importar: la anotación obliga a pasar un entero.', correcta: false },
                ],
                justificacion: 'Las anotaciones se guardan pero no se verifican en tiempo de ejecución (sección 2). Las comprueba un verificador como mypy, o una librería como Pydantic al validar datos.',
            },
            {
                pregunta: 'Instalaste tres paquetes y pip freeze lista ocho. ¿Por qué?',
                opciones: [
                    { texto: 'Porque pip freeze repite cada paquete una vez por cada versión que tuvo.', correcta: false },
                    { texto: 'Porque incluye los paquetes del Python del sistema, fuera del entorno.', correcta: false },
                    { texto: 'Porque lista también las dependencias de tus paquetes.', correcta: true },
                    { texto: 'Porque cuenta por separado el paquete, su documentación y sus pruebas.', correcta: false },
                ],
                justificacion: 'pip freeze escribe los paquetes instalados en el entorno, y ahí están también las dependencias de las dependencias. Por eso el curso escribe requirements.txt a mano con lo que usa el proyecto.',
            },
            {
                pregunta: 'Borraste un .env con una clave que ya habías subido a un repositorio público. ¿Qué falta?',
                opciones: [
                    { texto: 'Nada más: al borrarlo y hacer un commit nuevo, la clave desaparece.', correcta: false },
                    { texto: 'Revocar la clave: el archivo sigue en la historia del repositorio.', correcta: true },
                    { texto: 'Hacer git pull para que el remoto se sincronice con el borrado local.', correcta: false },
                    { texto: 'Cambiar el nombre del repositorio para que el enlace antiguo deje de servir.', correcta: false },
                ],
                justificacion: 'Lo que entra en un commit queda en la historia del repositorio. La única protección real es revocar la clave y, de ahí en adelante, tener .env en el .gitignore.',
            },
            {
                pregunta: 'Un contenedor y un entorno virtual: ¿qué fija el contenedor que el entorno no fija?',
                opciones: [
                    { texto: 'El intérprete y las bibliotecas del sistema.', correcta: true },
                    { texto: 'El núcleo del sistema operativo, que cada contenedor trae dentro.', correcta: false },
                    { texto: 'Los datos del análisis, que quedan guardados dentro de la imagen.', correcta: false },
                    { texto: 'Nada distinto: los dos fijan las mismas capas de la figura 2.', correcta: false },
                ],
                justificacion: 'La imagen trae el intérprete, las bibliotecas del sistema y los paquetes. El núcleo lo comparte con la máquina anfitriona; por eso un contenedor no es una máquina virtual.',
            },
        ]} />

        <h3>Para practicar</h3>
        <p>Tutoriales y cursos que vale la pena recorrer. No son las fuentes del capítulo —esas están en la lista de referencias—, sino lugares para practicar:</p>
        <ul>
            <li><a href="https://git-scm.com/book/es/v2" target="_blank" rel="noopener">Pro Git, en español</a>: capítulos 1 y 2.</li>
            <li><a href="https://missing.csail.mit.edu/" target="_blank" rel="noopener">The Missing Semester (MIT)</a>: la terminal y Git.</li>
            <li><a href="https://realpython.com/python-virtual-environments-a-primer/" target="_blank" rel="noopener">Real Python: entornos virtuales</a>.</li>
        </ul>

        <Referencias />
    </div>
);
