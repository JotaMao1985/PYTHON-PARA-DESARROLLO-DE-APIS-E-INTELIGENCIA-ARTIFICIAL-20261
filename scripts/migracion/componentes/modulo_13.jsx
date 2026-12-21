/* ============================================================
   CAPÍTULO 13 — secciones propias, reescritas a mano (2026-12-17)

   Salen del plan PLAN_TAREA_CAPITULO_13_CONTENIDO.md (C13-A a C13-L, aprobado
   por el docente el 2026-12-17) y de la línea base del vault. Reglas:
    · Todo lo que se muestra se ejecutó el 2026-12-17 con trm-api en cap-13.
      Las salidas van congeladas.
    · Ninguna cifra de error sale de datos que el modelo haya visto, y siempre
      va junto a la de la referencia.
    · Toda afirmación sobre el mundo lleva <Cita> con su pasaje en
      Vault/Afirmaciones y su fila en _fuentes/afirmaciones/13.yaml.
    · Tuteo (C1-H). Una sola numeración: la de la barra lateral.
   ============================================================ */

const DATOS = {"anios": [[2005, 0.13, 0.164], [2006, 0.168, 0.166], [2007, 0.227, 0.24], [2008, 0.414, 0.551], [2009, 0.288, 0.327], [2010, 0.22, 0.227], [2011, 0.164, 0.204], [2012, 0.13, 0.146], [2013, 0.117, 0.132], [2014, 0.178, 0.171], [2015, 0.3, 0.295], [2016, 0.34, 0.36], [2017, 0.167, 0.185], [2018, 0.191, 0.225], [2019, 0.191, 0.22], [2020, 0.306, 0.38], [2021, 0.224, 0.225], [2022, 0.334, 0.367], [2023, 0.301, 0.348], [2024, 0.211, 0.235], [2025, 0.198, 0.225], [2026, 0.288, 0.304]], "partes": [149, 57, 8]};

const CODIGO_VARIABLES = `VENTANAS = (5, 22, 66)  # observaciones: cerca de una semana, un mes y un trimestre
NOMBRES = [f"vol_{v}" for v in VENTANAS]
HORIZONTE = 5  # observaciones que se predicen


def vol(rendimientos: Sequence[float]) -> float:
    """Cuánto se mueve la serie, en % por observación: la raíz de la media de los cuadrados. No resta la media, que con
    cinco datos es casi todo ruido."""
    return 100 * math.sqrt(math.fsum(r * r for r in rendimientos) / len(rendimientos))


def variables(rendimientos: Sequence[float]) -> list[float]:
    """Las tres volatilidades que terminan en el último rendimiento: solo miran hacia atrás."""
    if len(rendimientos) < max(VENTANAS):
        raise ValueError(f"se necesitan {max(VENTANAS)} rendimientos; hay {len(rendimientos)}")
    return [vol(rendimientos[-v:]) for v in VENTANAS]`;

const CODIGO_TABLA = `def tabla(serie: SerieTRM, paso: int = HORIZONTE) -> tuple[list[list[float]], list[float], list[int]]:
    """Una fila por corte: las variables hasta ese día y lo que se movió en las cinco observaciones siguientes.
    Con paso = HORIZONTE, lo que predice una fila no se solapa con lo que predice otra."""
    r = serie.rendimientos(logaritmicos=True)  # r[t - 1] lleva de la observación t - 1 a la t
    cortes = list(range(max(VENTANAS), len(r) - HORIZONTE + 1, paso))
    return [variables(r[:t]) for t in cortes], [vol(r[t:t + HORIZONTE]) for t in cortes], cortes`;

const CODIGO_PLIEGUES = `    pliegues = [errores(LinearRegression().fit(X[:a[-1] + 1], y[:a[-1] + 1]), X[b[0]:b[-1] + 1], y[b[0]:b[-1] + 1])
                for a, b in TimeSeriesSplit(n_splits=5).split(X[:n])]`;

const CODIGO_GUARDAR = `    …
    modelo = LinearRegression().fit(X[:n], y[:n])
    salida.mkdir(exist_ok=True)
    archivo = salida / f"{version}.joblib"
    joblib.dump(modelo, archivo)
    ficha = {
        "version": version,
        "entrenado_en": datetime.now(UTC).isoformat(timespec="seconds"),
        "python": platform.python_version(),
        "scikit_learn": sklearn.__version__,
        "datos": {"archivo": DATOS.name, "sha256": hashlib.sha256(DATOS.read_bytes()).hexdigest(),
                  "desde": str(obs[0].desde), "hasta": str(obs[cortes[n - 1] + HORIZONTE].desde), "semanas": n},
        "variables": NOMBRES,
        "intercepto": float(modelo.intercept_),
        "coeficientes": modelo.coef_.tolist(),
        "validacion": pliegues,
        "reserva": {"semanas": len(y) - n, **errores(modelo, X[n:], y[n:])} if n < len(y) else None,
        "prueba": {"entrada": X[n - 1], "salida": float(modelo.predict([X[n - 1]])[0])},
        "sha256": hashlib.sha256(archivo.read_bytes()).hexdigest(),
    }
    archivo.with_suffix(".json").write_text(json.dumps(ficha, indent=2, ensure_ascii=False) + "\\n", encoding="utf-8")`;

const CODIGO_AJENO = `import joblib


class Modelo:
    def __reduce__(self):  # lo que pickle debe llamar para reconstruir el objeto
        return print, ("esto se ejecutó al leer el archivo, sin llamar a predict",)


joblib.dump(Modelo(), "regalo.joblib")
joblib.load("regalo.joblib")`;

const CODIGO_CARGAR = `def cargar(ruta: pathlib.Path) -> Modelo:
    """Lee el modelo y su ficha, y solo lo entrega si pasa tres comprobaciones."""
    ficha = json.loads(ruta.with_suffix(".json").read_text(encoding="utf-8"))
    contenido = ruta.read_bytes()
    # 1. El archivo es el de la ficha. Va antes de leerlo con joblib, porque leerlo ya puede ejecutar código.
    if hashlib.sha256(contenido).hexdigest() != ficha["sha256"]:
        raise ModeloInservible(f"{ruta.name} no es el archivo que describe su ficha")
    # 2. Lo guardó esta misma versión de scikit-learn: con otra, la biblioteca solo avisa.
    with warnings.catch_warnings():
        warnings.simplefilter("error", InconsistentVersionWarning)
        try:
            modelo = Modelo(joblib.load(io.BytesIO(contenido)), ficha)
        except InconsistentVersionWarning as e:
            raise ModeloInservible(f"{ruta.name} se guardó con scikit-learn {e.original_sklearn_version}, "
                                   f"y aquí está la {e.current_sklearn_version}") from e
    # 3. A la misma pregunta responde lo mismo que al entrenarse.
    prueba = ficha["prueba"]
    if not math.isclose(modelo.predecir(prueba["entrada"]), prueba["salida"], rel_tol=1e-9):
        raise ModeloInservible(f"{ruta.name} no responde lo mismo que al entrenarse")
    return modelo`;

const CODIGO_VIDA = `@asynccontextmanager
async def ciclo_de_vida(app: FastAPI) -> AsyncIterator[None]:
    """Antes de atender: leer y validar la configuración, comprobar que la base esté migrada (capítulo 9) y cargar el
    modelo una sola vez, para todas las peticiones de este proceso (capítulo 13).
    Si algo falla, el servicio no arranca: mejor eso que un 500 en la primera petición."""
    config = get_settings()
    configurar(config.nivel_log)
    motivo = falta_migrar(motor_para(config.database_url))
    if motivo:
        raise RuntimeError(motivo)
    app.state.modelo = cargar(config.modelo)
    logging.getLogger("trm_api.modelo").info("%s cargado, entrenado con datos hasta el %s",
                                             app.state.modelo.version, app.state.modelo.visto_hasta)
    yield`;

const CODIGO_DEP = `def get_modelo(request: Request) -> Modelo:
    """El modelo que cargó el lifespan (capítulo 13): el mismo objeto en todas las peticiones de este proceso."""
    return request.app.state.modelo


ModeloServido = Annotated[Modelo, Depends(get_modelo)]`;

const CODIGO_RUTA = `@router.post("/predict", status_code=201, responses=FALLA_FUENTE | RECHAZOS)
@cronometrada
def predecir(peticion: PeticionPrediccion, modelo: ModeloServido, fuente: Fuente, dia: Hoy, db: BaseDeDatos) -> Prediccion:
    """Predice cuánto se moverá la TRM en las cinco observaciones siguientes al corte, y guarda la predicción."""
    corte = peticion.corte or dia
    if corte > dia:
        rechazar(("body", "corte"), corte, "corte_futuro", f"el {corte} todavía no llega")
    serie = serie_o_502(fuente, corte - timedelta(days=DIAS_DE_HISTORIA), corte)
    rendimientos = serie.rendimientos(logaritmicos=True)
    if len(rendimientos) < max(VENTANAS):
        rechazar(("body", "corte"), corte, "pocas_observaciones",
                 f"se necesitan {max(VENTANAS)} rendimientos hasta el {corte}; hay {len(rendimientos)}", n=len(rendimientos))
    if huecos := serie.huecos():
        rechazar(("body", "corte"), corte, "hueco_en_la_serie",
                 f"falta la TRM entre el {huecos[0][0].hasta} y el {huecos[0][1].desde}", n=len(huecos))
    x = variables(rendimientos)
    ultima = list(serie)[-1].desde
    salida = {"volatilidad": modelo.predecir(x), "referencia": x[NOMBRES.index("vol_22")]}
    fila = RegistroPrediccion(version_modelo=modelo.version, salida=salida,
                              entrada={"corte": ultima.isoformat(), **dict(zip(NOMBRES, x))})
    db.add(fila)
    db.commit()
    return Prediccion(id=fila.id, version_modelo=modelo.version, corte=ultima, **salida)`;

const CODIGO_CRONO = `def cronometrada(funcion: Callable[P, R]) -> Callable[P, R]:
    """Escribe cuánto tardó cada llamada, también si termina en error (capítulo 13). Con wraps conserva la firma, que es
    lo que FastAPI lee de una ruta."""

    @functools.wraps(funcion)
    def envuelta(*args: P.args, **kwargs: P.kwargs) -> R:
        inicio = time.perf_counter()
        try:
            return funcion(*args, **kwargs)
        finally:
            logging.getLogger("trm_api.tiempos").info("%s %.1f ms", funcion.__qualname__, 1000 * (time.perf_counter() - inicio))

    return envuelta`;

const CODIGO_EVALUAR = `    if errores:
        ventajas = [de_la_referencia - del_modelo for del_modelo, de_la_referencia in errores]
        evaluacion.error_modelo = statistics.fmean(e[0] for e in errores)
        evaluacion.error_referencia = statistics.fmean(e[1] for e in errores)
        evaluacion.ventaja = statistics.fmean(ventajas)
        if len(errores) >= MINIMO_SEMANAS:
            evaluacion.error_estandar = statistics.stdev(ventajas) / len(ventajas) ** 0.5
            if abs(evaluacion.ventaja) > 2 * evaluacion.error_estandar:
                evaluacion.conclusion = "aporta" if evaluacion.ventaja > 0 else "no_aporta"`;

const CODIGO_TRAZA = `HORIZONTE = 5
n_rendimientos = 20
libre = 0

for i in [3, 5, 8, 12, 14, 16]:  # la posición de cada corte en la serie
    if i + HORIZONTE > n_rendimientos:
        destino = "en espera"
    elif i >= libre:
        destino = "evaluada"
        libre = i + HORIZONTE
    else:
        destino = "se salta"
    print(i, destino, libre)`;

const CODIGO_MONTAR = `# El tablero (capítulo 13): una página que sale del mismo servicio, así que el navegador no necesita CORS
app.mount("/tablero", StaticFiles(directory=pathlib.Path(__file__).parent / "tablero", html=True), name="tablero")`;

const CODIGO_PEDIR = `// Pide algo a la API y devuelve su JSON. Si no se puede, lanza un error con un texto para quien mira la página.
async function pedir(id, ruta, opciones) {
  const aviso = setTimeout(() => mostrar(id, "El servicio está despertando. Puede tardar cerca de un minuto…"), 4000);
  let respuesta;
  try {
    respuesta = await fetch(ruta, opciones);
  } catch {
    throw new Error("No hubo respuesta del servicio. Revisa la conexión y vuelve a intentarlo.");
  } finally {
    clearTimeout(aviso);
  }
  const cuerpo = await respuesta.json().catch(() => ({}));
  if (respuesta.ok) return cuerpo;
  if (cuerpo.rechazos) throw new Error(cuerpo.rechazos.map((r) => r.motivo).join("; "));
  throw new Error(cuerpo.detail ?? \`El servicio respondió \${respuesta.status}.\`);
}`;

const FICHA = `{
  "version": "volatilidad-1",
  "entrenado_en": "2026-12-17T05:24:16+00:00",
  "python": "3.14.4",
  "scikit_learn": "1.10.0",
  "datos": {
    "archivo": "trm_historia.json",
    "sha256": "c6cf037af67b…",
    "desde": "1999-09-28",
    "hasta": "2025-12-30",
    "semanas": 1237
  },
  "variables": [
    "vol_5",
    "vol_22",
    "vol_66"
  ],
  "intercepto": 0.08566283487956228,
  "coeficientes": [
    0.32561295203245766,
    0.15975334233808117,
    0.33510302074036463
  ],
  "validacion": [ … ],
  "reserva": {
    "semanas": 44,
    "modelo": 0.3044,
    "ultima_semana": 0.3851,
    "ultimo_mes": 0.3112
  },
  "prueba": {
    "entrada": [
      0.855370547911465,
      0.9200423133252258,
      0.7658178790693354
    ],
    "salida": 0.7677902833259136
  },
  "sha256": "1ddde24bc671…"
}`;

const SALIDA_TRAIN = `$ python train.py
volatilidad-1: 1237 semanas, con observaciones del 1999-09-28 al 2025-12-30
error absoluto medio      modelo  último mes  última semana
validación 1               0.195       0.233          0.214
validación 2               0.232       0.263          0.269
validación 3               0.249       0.249          0.310
validación 4               0.208       0.245          0.251
validación 5               0.264       0.291          0.320
media                      0.230       0.256          0.273
reserva (44 sem.)          0.304       0.311          0.385`;

const SALIDA_PARTICION = `$ python scripts/validacion.py
error absoluto medio           lineal   bosque
una fila por observación
  al azar                       0.215    0.177
  en orden                      0.230    0.268
una fila por semana
  al azar                       0.220    0.231
  en orden                      0.235    0.255`;

const SALIDA_AJENO = `$ python codigo_ajeno.py
esto se ejecutó al leer el archivo, sin llamar a predict`;

const SALIDA_DANADO = `$ # un byte de más en el modelo
volatilidad.ModeloInservible: volatilidad-1.joblib no es el archivo que describe su ficha
2026-12-17T05:24:11Z ERROR   uvicorn.error | Application startup failed. Exiting.
código de salida: 3
$ # el mismo modelo, guardado con scikit-learn 1.3.2
volatilidad.ModeloInservible: volatilidad-1.joblib se guardó con scikit-learn 1.3.2, y aquí está la 1.10.0
2026-12-17T05:24:14Z ERROR   uvicorn.error | Application startup failed. Exiting.`;

const SALIDA_DOS = `INFO:     Started parent process [1]
INFO:     Started server process [8]
INFO:     Started server process [9]
2026-12-17T18:16:14Z INFO    trm_api.modelo | volatilidad-1 cargado, entrenado con datos hasta el 2025-12-30
2026-12-17T18:16:14Z INFO    trm_api.modelo | volatilidad-1 cargado, entrenado con datos hasta el 2025-12-30`;

const SALIDA_PREDICT = `$ curl -X POST localhost:8000/predict -H 'Content-Type: application/json' -d '{"corte": "2026-03-13"}'
{"id":1,"version_modelo":"volatilidad-1","corte":"2026-03-13","volatilidad":0.7188152793896636,"referencia":0.6224116034430383}
201`;

const SALIDA_RECHAZOS = `$ curl -X POST localhost:8000/predict -H 'Content-Type: application/json' -d '{"corte": "2027-03-13"}'
{"rechazos":[{"campo":"body.corte","valor":"2027-03-13","regla":"corte_futuro","motivo":"el 2027-03-13 todavía no llega","contexto":null}]}
422
$ curl -X POST localhost:8000/predict -H 'Content-Type: application/json' -d '{"vol_5": 0.8}'
{"rechazos":[{"campo":"body.vol_5","valor":0.8,"regla":"extra_forbidden","motivo":"Extra inputs are not permitted","contexto":null}]}
422`;

const SALIDA_FILA = `id              11
creada_en       2026-12-17 18:15:38
version_modelo  volatilidad-1
entrada         {"corte": "2026-03-17", "vol_5": 0.5535…, "vol_22": 0.6243…, "vol_66": 0.7437…}
salida          {"volatilidad": 0.6148…, "referencia": 0.6243…}`;

const SALIDA_REGISTRO = `2026-12-17T18:15:29Z INFO    trm_api.tiempos | Modelo.predecir 1.5 ms
2026-12-17T18:15:31Z INFO    trm_api.tiempos | Modelo.predecir 0.2 ms
2026-12-17T18:15:31Z INFO    trm_api.tiempos | predecir 7.3 ms
2026-12-17T18:15:31Z INFO    uvicorn.access | 127.0.0.1:50352 - "POST /predict HTTP/1.1" 201`;

const SALIDA_REPASAR = `$ python scripts/repasar.py http://127.0.0.1:8000 2025-12-30 2026-12-08
2025-12-30  modelo 0.76 %  último mes 0.89 %
2026-01-08  modelo 0.81 %  último mes 0.92 %
2026-01-16  modelo 0.77 %  último mes 0.86 %
… (40 más)
2026-12-01  modelo 1.33 %  último mes 1.30 %
2026-12-08  modelo 0.91 %  último mes 1.34 %
{
  "version_modelo": "volatilidad-1",
  "evaluadas": 45,
  "en_espera": 0,
  "error_modelo": 0.30351138018336166,
  "error_referencia": 0.31967763260592563,
  "ventaja": 0.016166252422564024,
  "error_estandar": 0.018277074375157156,
  "conclusion": "no_se_sabe"
}`;

/* E3: el cuaderno de un compañero, con una ventana que mira hacia adelante. */
const CODIGO_FUGA = [
    'r = np.log(precios).diff().dropna()',
    'cuadrados = 100**2 * r**2',
    'x5 = cuadrados.rolling(5, center=True).mean() ** 0.5',
    'x22 = cuadrados.rolling(22).mean() ** 0.5',
    'x66 = cuadrados.rolling(66).mean() ** 0.5',
    'y = (cuadrados.rolling(5).mean() ** 0.5).shift(-5)',
    'n = int(0.8 * len(y))   # entrena con las filas hasta n - 5 y prueba desde la n',
];

/* ------------------------------------------------------------ Figuras */

/* El ciclo del modelo, con la vuelta. */
const CicloDelModelo = () => {
    const c = { fuera: ['#6B7280', '#F3F4F6'], carga: ['#3D008D', '#EDE9FE'], uso: ['#0F766E', '#CCFBF1'], juicio: ['#BE185D', '#FCE7F3'] };
    const cajas = [
        { t: '1. Entrenar', l: ['train.py, con datos', 'hasta una fecha'], x: 12, y: 16, k: 'fuera' },
        { t: '2. Guardar', l: ['el archivo', 'y su ficha'], x: 186, y: 16, k: 'fuera' },
        { t: '3. Cargar', l: ['una vez por proceso,', 'si pasa las pruebas'], x: 360, y: 16, k: 'carga' },
        { t: '4. Predecir', l: ['las mismas variables', 'que al entrenar'], x: 360, y: 136, k: 'uso' },
        { t: '5. Registrar', l: ['qué entró, qué salió', 'y qué versión'], x: 186, y: 136, k: 'uso' },
        { t: '6. Comparar', l: ['con lo que pasó y', 'con la referencia'], x: 12, y: 136, k: 'juicio' },
    ];
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 530 250" className="w-full h-auto" style={{ minWidth: 500 }} role="img"
                aria-label={'El ciclo del modelo, con la vuelta. ' + cajas.map((b) => `${b.t}: ${b.l.join(' ')}`).join('. ') + '. De comparar se vuelve a entrenar solo si la regla escrita lo dice. Los pasos 1 y 2 ocurren antes del despliegue; el 3, al arrancar; el 4 y el 5, en cada petición; el 6, cuando ya pasó la semana.'}>
                <defs><marker id="punta-ciclo" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#6B7280" /></marker></defs>
                {cajas.map((b) => (
                    <g key={b.t}>
                        <rect x={b.x} y={b.y} width="152" height="74" rx="8" fill={c[b.k][1]} stroke={c[b.k][0]} strokeWidth="1.5" />
                        <text x={b.x + 76} y={b.y + 23} fontSize="13.5" fontWeight="700" textAnchor="middle" fill={c[b.k][0]}>{b.t}</text>
                        {b.l.map((l, i) => <text key={l} x={b.x + 76} y={b.y + 43 + 16 * i} fontSize="11.5" textAnchor="middle" fill="#374151">{l}</text>)}
                    </g>
                ))}
                {['M164 53 L185 53', 'M338 53 L359 53', 'M436 90 L436 135', 'M360 173 L339 173', 'M186 173 L165 173'].map((d) => <path key={d} d={d} stroke="#6B7280" strokeWidth="1.8" fill="none" markerEnd="url(#punta-ciclo)" />)}
                <path d="M88 136 L88 91" stroke="#BE185D" strokeWidth="1.8" strokeDasharray="5 4" markerEnd="url(#punta-ciclo)" />
                <text x="98" y="118" fontSize="11.5" fill="#BE185D">si la regla lo dice</text>
                <text x="265" y="236" fontSize="11" textAnchor="middle" fill="#6B7280">1 y 2, antes de desplegar · 3, al arrancar · 4 y 5, en cada petición · 6, cuando pasa la semana</text>
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 1. El ciclo del modelo en <code>trm-api</code>. Sin los pasos 5 y 6, la flecha de vuelta no tiene en qué apoyarse.</figcaption>
            <Fuente propia>con el código de <code>trm-api</code> en <code>cap-13</code></Fuente>
        </figure>
    );
};

/* El error de cada año: el modelo y repetir el último mes. */
const ErrorPorAnio = () => {
    const x = (i) => 52 + 28.6 * i, y = (e) => 216 - 340 * e;
    const pierde = DATOS.anios.filter(([, m, r]) => m > r).map(([a]) => a);
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 690 262" className="w-full h-auto" style={{ minWidth: 600 }} role="img"
                aria-label={'Error absoluto medio de cada año, de 2005 a 2026, entrenando solo con los años anteriores. ' + DATOS.anios.map(([a, m, r]) => `${a}: modelo ${String(m).replace('.', ',')}, último mes ${String(r).replace('.', ',')}`).join('; ') + `. El modelo pierde en ${pierde.join(', ')}.`}>
                {[0, 0.1, 0.2, 0.3, 0.4, 0.5].map((e) => <g key={e}><path d={`M40 ${y(e)} L668 ${y(e)}`} stroke="#E5E7EB" /><text x="34" y={y(e) + 4} fontSize="11" textAnchor="end" fill="#6B7280">{e.toFixed(1).replace('.', ',')}</text></g>)}
                {DATOS.anios.map(([a, m, r], i) => (
                    <g key={a}>
                        <path d={`M${x(i)} ${y(m)} L${x(i)} ${y(r)}`} stroke={m > r ? '#BE185D' : '#A78BCB'} strokeWidth="2.5" />
                        <rect x={x(i) - 5} y={y(r) - 5} width="10" height="10" fill="#FFFFFF" stroke="#4B5563" strokeWidth="1.8"><title>{`${a}, último mes: ${r}`}</title></rect>
                        <circle cx={x(i)} cy={y(m)} r="5" fill="#3D008D"><title>{`${a}, modelo: ${m}`}</title></circle>
                        <text x={x(i)} y="234" fontSize="11" textAnchor="middle" fontWeight={m > r ? '700' : '400'} fill={m > r ? '#BE185D' : '#6B7280'}>{String(a).slice(2)}</text>
                    </g>
                ))}
                <circle cx="60" cy="252" r="5" fill="#3D008D" /><text x="71" y="256" fontSize="11.5" fill="#374151">modelo</text>
                <rect x="132" y="247" width="10" height="10" fill="#FFFFFF" stroke="#4B5563" strokeWidth="1.8" /><text x="149" y="256" fontSize="11.5" fill="#374151">repetir el último mes</text>
                <text x="290" y="256" fontSize="11.5" fill="#BE185D" fontWeight="700">en rosado, los años en que el modelo pierde</text>
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 2. Error absoluto medio de cada año, de 2005 a 2026, en puntos porcentuales. Para cada año se entrenó solo con los anteriores. Más abajo es mejor. Cada punto promedia las cinco formas de cortar las semanas; por eso 2026 no da igual que en la tabla.</figcaption>
            <Fuente propia>con <code>scripts/validacion.py</code> y los datos de la Superintendencia Financiera <Cita k='sfc-trm-datos' loc='conjunto 32sa-8pi3' /></Fuente>
        </figure>
    );
};

/* Qué agregó el modelo a la imagen. */
const LoQueAgrego = () => {
    const [sp, sk, otros] = DATOS.partes, resto = 218 - sp - sk - otros, x = (mb) => 92 + 1.08 * mb;
    const partes = [['scipy', sp, '#6D28D9'], ['scikit-learn', sk, '#BE185D'], ['otros', otros + resto, '#9CA3AF']];
    let s = 298;
    return (
        <figure className="my-8">
            <div className="overflow-x-auto"><svg viewBox="0 0 690 150" className="w-full h-auto" style={{ minWidth: 560 }} role="img"
                aria-label={`La imagen sin comprimir pasa de 298 a 516 megabytes. De los 218 que entran, ${sp} son de scipy, ${sk} de scikit-learn y ${otros + resto} de los demás paquetes. El modelo y su ficha pesan 2 kilobytes: en el dibujo no se alcanzarían a ver.`}>
                <text x="84" y="36" fontSize="12.5" textAnchor="end" fontFamily="monospace">cap-12</text>
                <rect x={x(0)} y="18" width={1.08 * 298} height="28" fill="#D1D5DB" /><text x={x(149)} y="36" fontSize="12" textAnchor="middle" fill="#374151">298 MB</text>
                <text x="84" y="82" fontSize="12.5" textAnchor="end" fontFamily="monospace">cap-13</text>
                <rect x={x(0)} y="64" width={1.08 * 298} height="28" fill="#D1D5DB" /><text x={x(149)} y="82" fontSize="12" textAnchor="middle" fill="#374151">lo que ya estaba</text>
                {partes.map(([n, mb, color]) => { const r = <rect key={n} x={x(s)} y="64" width={1.08 * mb - 1} height="28" fill={color}><title>{`${n}: ${mb} MB`}</title></rect>; s += mb; return r; })}
                <text x={x(298 + sp / 2)} y="82" fontSize="12" textAnchor="middle" fill="#FFFFFF" fontWeight="700">scipy, {sp}</text>
                <text x={x(298 + sp + sk / 2)} y="82" fontSize="12" textAnchor="middle" fill="#FFFFFF" fontWeight="700">{sk}</text>
                <text x={x(298 + sp + sk / 2)} y="108" fontSize="11.5" textAnchor="middle" fill="#BE185D">scikit-learn</text>
                <text x={x(516) + 8} y="82" fontSize="12.5" fontWeight="700" fill="#1F2937">516</text>
                <text x="92" y="138" fontSize="12" fill="#374151">El modelo y su ficha: 0,002 MB. A esta escala no se alcanzan a dibujar.</text>
            </svg></div>
            <figcaption className="text-sm text-gray-600 text-center mt-2">Figura 3. Qué agregó el modelo a la imagen, en megabytes sin comprimir.</figcaption>
            <Fuente propia>a partir de <code>docker export</code> y <code>du</code> sobre las dos imágenes, en un Mac arm64</Fuente>
        </figure>
    );
};

/* ------------------------------------------------------------ 1. Antes de empezar */

const AperturaSection = () => (
    <div className="prose-lp">
        <Motivacion gancho="¿Cómo sabes que lo que responde el servicio es lo que aprendió el modelo, y que todavía sirve?">
            <p>Un bosque aleatorio se guardó con una versión de scikit-learn y se abrió con otra, más nueva. Cargó. Se le pidió la probabilidad de una clase y contestó 19,69.</p>
            <p>Una probabilidad no puede pasar de 1. El programa no se detuvo: escribió un aviso y siguió. En un servicio, esa respuesta podía salir con un 200.</p>
            <p>Hasta aquí, los errores de <code>trm-api</code> hacían ruido: una excepción, un 422, un despliegue que no arranca. Un modelo puede equivocarse en silencio. Esta semana <code>trm-api</code> aprende a predecir, y casi todo el trabajo está en enterarse cuando algo anda mal.</p>
        </Motivacion>

        <h3>Cómo se usa este material</h3>
        <p>Semana 13 · sesión de 4 horas. Lleva <code>trm-api</code> en la etiqueta <code>cap-13</code> y tu proyecto, con su base y su integración continua.</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Momento</th><th>Qué se hace</th></tr></thead>
                <tbody>
                    <tr><td>Teoría</td><td><ul>
                        <li>Qué se predice, y contra qué se compara (sección 2)</li>
                        <li>El ciclo de vida: entrenar, guardar, cargar y predecir (secciones 3 a 6)</li>
                        <li>El patrón Singleton (sección 5)</li>
                        <li>Lo que cuestan las dependencias (sección 8)</li>
                    </ul></td></tr>
                    <tr><td>Práctica</td><td><ul>
                        <li>Entrenar, guardar con joblib y servir un modelo que se carga una sola vez (secciones 3 a 6)</li>
                        <li>Evaluar lo que el servicio ya predijo (sección 7)</li>
                        <li>Una página que lo muestre (sección 9)</li>
                    </ul></td></tr>
                    <tr><td>Trabajo autónomo</td><td><ul>
                        <li>El modelo de tu proyecto: entrenado, guardado, expuesto y dentro de la imagen (sección 10)</li>
                    </ul></td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>según el syllabus del curso (semana 13)</Fuente>

        <Box type="info" label="Lo que ya viste">
            <p className="mb-0">Los rendimientos y la volatilidad (capítulo 3); <code>Depends</code>, <code>Settings</code> y el <code>lifespan</code> (capítulos 5 y 8); la tabla <code>registro_prediccion</code> (capítulo 9); las pruebas con un caso calculado a mano (capítulo 10); la imagen (capítulo 11), y el registro y el despliegue (capítulo 12). Aquí se usan sin volver a explicarlos.</p>
        </Box>
        <Box type="info" label="Lo que cambia en trm-api">
            <p className="mb-0"><code>cap-13</code> agrega <code>train.py</code>, la carpeta <code>artefactos/</code>, <code>src/volatilidad.py</code>, las rutas <code>POST /predict</code> y <code>GET /predicciones/evaluacion</code>, y una página en <code>/tablero/</code>. En <code>requirements.txt</code> entran <code>scikit-learn</code> y <code>joblib</code>.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 2. Qué se predice */

const QueSePrediceSection = () => (
    <div className="prose-lp">
        <h3>Una pregunta que se pueda contestar</h3>
        <p>¿La TRM va a subir? <code>trm-api</code> no intenta responder eso. Pregunta cuánto se va a <em>mover</em>, hacia cualquier lado, en las próximas cinco observaciones, que son cerca de una semana. A quien tiene una exposición en dólares le sirve: le dice si viene una semana tranquila o una agitada.</p>
        <p>Antes de escribir código hay que fijar cuatro cosas. En tu proyecto van en un archivo <code>MODELO.md</code>, que escribes en el reto de la sección 10; el README lleva el propósito del modelo, resumido:</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Qué se fija</th><th>En <code>trm-api</code></th></tr></thead>
                <tbody>
                    <tr><td>La respuesta</td><td>La volatilidad de las cinco observaciones siguientes: la raíz de la media de los rendimientos al cuadrado, en % por observación</td></tr>
                    <tr><td>Las variables</td><td>Esa misma volatilidad en la última semana, el último mes y el último trimestre (5, 22 y 66 observaciones)</td></tr>
                    <tr><td>El error</td><td>El error absoluto medio: en promedio, por cuántos puntos porcentuales se equivoca</td></tr>
                    <tr><td>La referencia</td><td>Repetir lo que se movió en el último mes</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>con criterio del docente, sobre <code>trm-api</code> en <code>cap-13</code></Fuente>

        <p>El capítulo 3 medía la volatilidad con la desviación estándar, que resta la media. Aquí no se resta: con cinco datos, esa media es sobre todo ruido.</p>

        <h3>La referencia va antes que el modelo</h3>
        <p>«Se equivoca en 0,23 puntos» no dice si el modelo es bueno. Falta saber en cuánto se equivoca algo que no cuesta nada. Hyndman y Athanasopoulos comparan todo método nuevo con unos muy simples, como repetir el último valor. Si no les gana, dicen, no vale la pena considerarlo <Cita k='hyndman2021fpp3' loc='§5.2' />.</p>
        <p>Aquí la referencia es repetir el último mes. La última semana también se probó y se equivoca más: con cinco datos, la volatilidad salta mucho.</p>

        <h3>El modelo</h3>
        <p>Una regresión lineal con las tres volatilidades. La idea viene del modelo HAR: en el mercado hay gente que mira el día, la semana y el mes, y cada grupo produce una parte distinta de la volatilidad. El resultado es una regresión sobre la volatilidad de varios horizontes, que se estima por mínimos cuadrados ordinarios <Cita k='corsi2012har' loc='§1.3' />.</p>
        <p>No es el mismo modelo. El HAR usa el día, la semana y el mes, y mide la volatilidad con datos de dentro del día. La TRM es un dato por día hábil, y <code>trm-api</code> cambia el día por el trimestre. De la idea quedan los horizontes.</p>
        <p>Las variables se calculan en <code>src/volatilidad.py</code>:</p>
        <CodeBlock title="src/volatilidad.py" lang="python" code={CODIGO_VARIABLES} />

        <h3>Desde cuándo sirven los datos</h3>
        <p>La serie de la Superintendencia Financiera <Cita k='sfc-trm-datos' loc='conjunto 32sa-8pi3' /> empieza en diciembre de 1991. El modelo usa los datos desde el 28 de septiembre de 1999. Ese mes la tasa de cambio empezó a flotar; el régimen se acordó el 25 <Cita k='banrep-intervencion' loc='párrafos 1 y 3 de la respuesta' />. Antes se movía con otras reglas, y un modelo que aprendiera de las dos épocas mezclaría dos mercados.</p>
        <p>Más datos no siempre es mejor. Pregúntate si tu serie tuvo un cambio así: una fusión, una regulación, una pandemia.</p>

        <h3>El ciclo completo</h3>
        <CicloDelModelo />
        <p>Las secciones 3 a 7 recorren esta figura en orden.</p>
    </div>
);

/* ------------------------------------------------------------ 3. Entrenar */

const EntrenarSection = () => (
    <div className="prose-lp">
        <h3>La tabla de entrenamiento</h3>
        <p>Cada fila es un corte: un día en el que uno se para y mira. A la izquierda va lo que se sabía ese día; a la derecha, lo que pasó después.</p>
        <CodeBlock title="train.py" lang="python" code={CODIGO_TABLA} />
        <p><code>r[:t]</code> es el pasado y <code>r[t:t + HORIZONTE]</code>, el futuro. No comparten ningún dato. El <code>paso</code> de cinco hace que tampoco lo compartan las respuestas de dos filas seguidas.</p>

        <h3>Probar con datos que el modelo no vio</h3>
        <p>La práctica usual es separar una parte de las filas para probar. ¿Cuáles? En <code>scripts/validacion.py</code> se separan al azar y en orden, con dos modelos: la regresión y un bosque aleatorio. Antes de ver el resultado, elige:</p>
        <Ejercicio tipo="E2"><MCQ
            pregunta={<><span style={{ float: 'right', width: '8.5rem', height: '1.2rem' }}></span>Hay una fila por observación: la de hoy y la de mañana comparten casi todos los días de sus ventanas. Se barajan las filas y se apartan algunas al azar para probar. ¿Qué modelo va a parecer mejor, y por qué?</>}
            opciones={[
                { texto: 'La regresión lineal, porque tiene menos parámetros y generaliza mejor que un bosque', correcta: false },
                { texto: 'El bosque: entrena con filas casi iguales a las de prueba, y las recuerda', correcta: true, justificacion: 'La fila del martes está en la prueba, y la del lunes y la del miércoles, en el entrenamiento, con casi la misma respuesta. El bosque puede aprendérselas. Es un buen resultado que no se va a repetir con una semana de verdad nueva.' },
                { texto: 'Ninguno: si se baraja bien, los dos se equivocan en lo mismo', correcta: false },
                { texto: 'El bosque, porque la volatilidad no es lineal y la regresión no la puede seguir', correcta: false },
            ]}
        /></Ejercicio>
        <CodeBlock lang="shell" code={SALIDA_PARTICION} />
        <p>Al azar, el bosque gana por mucho: 0,177 contra 0,215. En orden, entrenando con el pasado y probando con lo que sigue, pierde: 0,268 contra 0,230. La primera tabla te habría hecho publicar el modelo equivocado.</p>
        <p>Se llama <strong>fuga de datos</strong>: usar, al construir el modelo, información que no va a estar disponible al predecir. Deja estimaciones demasiado optimistas y un desempeño peor con datos nuevos <Cita k='sklearn-doc-pitfalls' loc='§12.2' />. Con una fila por semana la trampa se reduce, porque las respuestas ya no se solapan. No desaparece: las ventanas de 22 y 66 siguen casi iguales de una fila a la otra, y al azar el bosque todavía parece mejor de lo que es (0,231 contra 0,255).</p>

        <h3>Validar en orden</h3>
        <p><code>TimeSeriesSplit</code> parte las filas sin barajarlas: cada prueba va después de lo que se usó para entrenar, y cada entrenamiento contiene a los anteriores. Su documentación advierte que otras formas de validación cruzada llevarían a entrenar con el futuro y evaluar con el pasado <Cita k='sklearn-doc-timeseriessplit' loc='descripción y notas' />. Es la misma idea que en pronóstico se llama validación cruzada de series de tiempo <Cita k='hyndman2021fpp3' loc='§5.10' />.</p>
        <CodeBlock title="train.py" lang="python" code={CODIGO_PLIEGUES} />
        <CodeBlock lang="shell" code={SALIDA_TRAIN} />
        <p>Cómo se lee:</p>
        <ul>
            <li><strong>Las cinco validaciones</strong> sirvieron para decidir. El modelo se equivoca en promedio 0,230 puntos y repetir el último mes, 0,256. En la tercera empatan.</li>
            <li><strong>La reserva</strong> es 2026. No entró en el entrenamiento ni en las cinco validaciones. Ahí la ventaja casi desaparece: 0,304 contra 0,311.</li>
        </ul>
        <ErrorPorAnio />
        <p>Año por año, el modelo le gana a la referencia en 19 de 22. Es una ventaja constante y pequeña. Y hay que descontarle algo: el tipo de modelo y las tres ventanas se eligieron mirando esta misma serie, 2026 incluido.</p>

        <h3>Una fuga más difícil de ver</h3>
        <DetectaError
            titulo="¿Qué línea mira el futuro?"
            enunciado={<>Un compañero predice la volatilidad de las cinco observaciones siguientes con pandas. Partió los datos en orden y no barajó nada. Aun así, su error es sospechosamente bajo. <strong>Marca la línea que deja entrar información que no estaría disponible al predecir.</strong></>}
            lang="python"
            lineas={CODIGO_FUGA}
            lineaCorrecta={2}
            tipos={[
                'Partición: hay que barajar las filas antes de separar la prueba.',
                'Unidades: los rendimientos deberían ir en pesos y no en porcentaje.',
                'Ventana: una variable usa observaciones posteriores al corte.',
                'Respuesta: shift(-5) debería ser shift(5), porque mira el futuro.',
            ]}
            tipoCorrecto={2}
            consecuencias={[
                'El programa se detiene con un error cuando llega al último día.',
                'La prueba da un error bajo, y en producción se equivoca más.',
                'El modelo queda igual, porque dos días de más no alcanzan a pesar.',
                'El error sale bajo en la prueba y sigue igual de bajo en producción.',
            ]}
            consecuenciaCorrecta={1}
            explicacion={<><code>center=True</code> pone la ventana alrededor del día: dos observaciones antes, la del día y dos después. Esas dos son parte de lo que se quiere predecir. <code>shift(-5)</code> también mira el futuro, pero en la respuesta, que es donde debe estar.</>}
            impacto={<>Se midió con los datos de <code>trm-api</code>. Con la ventana centrada, el error en la reserva baja de 0,304 a 0,275, y parece un mejor modelo. En producción esas dos observaciones no existen: servido con la ventana que sí se puede calcular, el mismo modelo se equivoca en 0,343, más que repetir el último mes.</>}
        />
    </div>
);

/* ------------------------------------------------------------ 4. Guardar */

const GuardarSection = () => (
    <div className="prose-lp">
        <h3>Un archivo que no es solo datos</h3>
        <p>Entrenar toma un momento, pero no se hace en cada petición. El modelo se <strong>serializa</strong>: el objeto de Python pasa a ser un archivo, y otro programa lo vuelve a leer. El curso usa <code>joblib</code>, que está hecho sobre <code>pickle</code>, el formato de Python.</p>
        <p>Ese formato tiene una propiedad que conviene ver antes de usarlo:</p>
        <CodeBlock title="codigo_ajeno.py" lang="python" code={CODIGO_AJENO} />
        <CodeBlock lang="shell" code={SALIDA_AJENO} />
        <p>Leer el archivo ejecutó una función. Aquí fue <code>print</code>; pudo ser cualquiera. La documentación de joblib lo dice así: cargar un archivo de una fuente que no es de confianza equivale a correr código que no es de confianza <Cita k='joblib-doc-persistence' loc='«Security considerations»' />. La de Python repite la advertencia y sugiere firmar los datos si hay que asegurarse de que nadie los alteró <Cita k='python-doc-pickle' loc='advertencia inicial' />.</p>
        <p>La regla práctica: con joblib se abre lo que tú entrenaste. Nunca un archivo que llegó por correo o que sube un usuario.</p>

        <h3>¿joblib, pickle u otro?</h3>
        <p>La guía de scikit-learn no recomienda uno para todo: hace preguntas <Cita k='sklearn-doc-persistence' loc='§11' />.</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Si…</th><th>La guía apunta a</th></tr></thead>
                <tbody>
                    <tr><td>Solo necesitas las predicciones, no el objeto de Python</td><td>ONNX. No admite todos los modelos</td></tr>
                    <tr><td>No confías del todo en el origen del archivo</td><td><code>skops.io</code>, que deja revisar el contenido antes de cargarlo</td></tr>
                    <tr><td>Confías en el origen y te importa el rendimiento al cargar o compartir el objeto entre procesos</td><td><code>joblib</code></td></tr>
                    <tr><td>Confías en el origen y eso no te preocupa</td><td><code>pickle</code></td></tr>
                </tbody>
            </table>
        </div>
        <Fuente k='sklearn-doc-persistence' loc='§11'>resumen de las preguntas de</Fuente>
        <p>Para <code>trm-api</code> cualquiera sirve: el archivo pesa 672 bytes y lo entrena el mismo repositorio que lo lee. Se usa joblib porque lo piden el syllabus y el proyecto integrador.</p>

        <h3>La misma versión al guardar y al leer</h3>
        <p>scikit-learn no admite cargar un modelo entrenado con otra versión. Puede que cargue, dice la guía, pero no es recomendable: las operaciones pueden dar resultados distintos e inesperados, o detener el proceso <Cita k='sklearn-doc-persistence' loc='§11.5' />. Se probó. Tres modelos guardados con la 1.3.2 se abrieron con tres versiones posteriores:</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Guardado con 1.3.2</th><th>Con 1.5.2</th><th>Con 1.9.1</th><th>Con 1.10.0</th></tr></thead>
                <tbody>
                    <tr><td>Regresión lineal</td><td>Responde igual</td><td>Responde igual</td><td>Responde igual</td></tr>
                    <tr><td>Bosque, regresión</td><td>Falla</td><td>Responde igual</td><td>Falla</td></tr>
                    <tr><td>Bosque, clasificación</td><td>Falla</td><td><strong>Responde 19,69 y 0,26</strong></td><td>Falla</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>con los datos de <code>trm-api</code> y la misma entrada en todos los casos. La respuesta original del clasificador era 0,87 y 0,13</Fuente>
        <p>En las nueve combinaciones scikit-learn avisó con <code>InconsistentVersionWarning</code>. Los que fallan se notan. El peligroso es el que respondió 19,69: la única señal de que algo anda mal es ese aviso, y en un servidor los avisos se pierden entre miles de líneas. La sección 5 lo convierte en un error.</p>

        <h3>La ficha</h3>
        <p>Un archivo <code>.joblib</code> no dice con qué datos se entrenó ni qué tan bien le fue. La guía pide guardar, además del modelo, los datos o una referencia a ellos, el código, las versiones y el resultado de la validación <Cita k='sklearn-doc-persistence' loc='§11.5' />. En <code>trm-api</code> eso es un archivo al lado, con el mismo nombre y extensión <code>.json</code>. El fragmento empieza cuando ya se validó: <code>n</code> es el número de filas de entrenamiento y <code>pliegues</code>, los errores de las cinco validaciones.</p>
        <CodeBlock title="train.py" lang="python" code={CODIGO_GUARDAR} />
        <Accordion items={[{ titulo: 'La ficha de volatilidad-1, con los hash recortados', contenido: (<CodeBlock title="artefactos/volatilidad-1.json" lang="json" code={FICHA} />) }]} />
        <p>Dos campos trabajan en la sección siguiente, y otro queda como constancia:</p>
        <ul>
            <li><strong><code>sha256</code></strong> es la huella del archivo: si cambia un byte, cambia.</li>
            <li><strong><code>scikit_learn</code></strong> dice con qué versión se guardó, para quien lea la ficha. El archivo también la lleva adentro, y esa es la que se comprueba.</li>
            <li><strong><code>prueba</code></strong> es un caso con su respuesta: estas tres variables, esta volatilidad.</li>
        </ul>
        <p>El modelo y la ficha van en git. Pesan 2 KB, y cambiar de modelo queda en un pull request donde se ven los errores de antes y los de ahora. Con un archivo de cientos de megabytes no sirve, porque el repositorio guarda todas las versiones y crece con cada una: habría que tenerlo aparte y descargarlo al construir o al arrancar.</p>
    </div>
);

/* ------------------------------------------------------------ 5. Cargar */

const CODIGO_SINGLETON_A = `class Modelo:
    _instancia = None

    def __new__(cls):
        if cls._instancia is None:
            cls._instancia = super().__new__(cls)
            cls._instancia.m = joblib.load(RUTA)
        return cls._instancia

def get_modelo():
    return Modelo()`;

const CODIGO_SINGLETON_B = `@asynccontextmanager
async def vida(app):
    app.state.m = joblib.load(RUTA)
    yield

app = FastAPI(lifespan=vida)

def get_modelo(request: Request):
    return request.app.state.m`;

const CargarSection = () => (
    <div className="prose-lp">
        <h3>Tres comprobaciones antes de atender</h3>
        <CodeBlock title="src/volatilidad.py" lang="python" code={CODIGO_CARGAR} />
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Comprobación</th><th>Qué detecta</th><th>Qué no detecta</th></tr></thead>
                <tbody>
                    <tr><td>1. El hash</td><td>Un archivo dañado, o uno que no corresponde a su ficha</td><td>Que alguien cambie los dos: quien puede escribir uno puede escribir el otro</td></tr>
                    <tr><td>2. La versión</td><td>Un scikit-learn distinto, aunque el modelo cargue</td><td>Otra versión de numpy o de scipy</td></tr>
                    <tr><td>3. El caso conocido</td><td>Que responda distinto, por la causa que sea</td><td>Un error que no se note en ese caso</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>con criterio del docente</Fuente>
        <p>El orden importa. El hash va antes de <code>joblib.load</code> porque leer el archivo ya puede ejecutar código.</p>
        <p>Si algo falla, el servicio no arranca, y dice por qué:</p>
        <CodeBlock lang="shell" code={SALIDA_DANADO} />
        <p>Parece drástico. Pero ya viste en el capítulo 12 qué pasa en Render cuando una versión no arranca: la anterior sigue atendiendo. Un modelo que no es el que crees, en cambio, atiende con un 200.</p>

        <h3>Una vez por proceso</h3>
        <p><code>cargar</code> se llama en el <code>lifespan</code>, junto a las comprobaciones de los capítulos 8 y 9:</p>
        <CodeBlock title="src/app.py" lang="python" code={CODIGO_VIDA} />
        <p><code>app.state</code> es el sitio que ofrece Starlette para guardar algo en la aplicación <Cita k='starlette-doc-applications' loc='«Storing state on the app instance»' />. Las rutas lo piden con <code>Depends</code>, como piden la sesión de la base:</p>
        <CodeBlock title="src/dependencias.py" lang="python" code={CODIGO_DEP} />
        <p>Son dos vidas distintas. <code>get_db</code> entrega una sesión <em>nueva</em> en cada petición, porque guarda cosas de esa petición. <code>get_modelo</code> entrega siempre el <em>mismo</em> objeto, y se puede porque predecir no lo modifica.</p>

        <h3>El patrón Singleton</h3>
        <p>Que de algo exista un solo objeto, y que todos usen ese, se llama <strong>Singleton</strong>. En el patrón clásico lo garantiza la propia clase; en <code>trm-api</code>, que el <code>lifespan</code> corre una sola vez. <code>trm-api</code> ya tenía dos: la configuración, con <code>lru_cache</code> en <code>get_settings</code>, y el motor de la base. El modelo es el tercero.</p>
        <p>¿Cuánto ahorra? Con este modelo, poco: leerlo toma 0,06 milisegundos. Lo que tarda es importar <code>sklearn.linear_model</code>, cerca de 1,5 segundos, y eso Python ya lo hace una sola vez por proceso. Un bosque de cien árboles que pesaba 85 MB tardó 26 milisegundos, y eso sí se notaría en cada petición. Aquí la razón principal es otra: lo que se carga al arrancar se <em>comprueba</em> al arrancar.</p>
        <Fuente propia>con medianas de 200 lecturas del modelo, 20 del bosque y 5 importaciones, en un Mac arm64. El bosque se entrenó con datos simulados</Fuente>

        <Ejercicio tipo="E4"><Comparador
            titulo="Dos Singleton"
            enunciado={<>Los dos cargan el modelo una sola vez. En los dos, <code>model.joblib</code> llegó dañado a producción.</>}
            lang="python"
            a={{ etiqueta: 'A: en __new__', codigo: CODIGO_SINGLETON_A }}
            b={{ etiqueta: 'B: en el lifespan', codigo: CODIGO_SINGLETON_B }}
            pregunta={<>¿Quién se entera primero, en cada caso?</>}
            opciones={[
                { texto: 'En los dos, la primera persona que pida una predicción', correcta: false },
                { texto: 'En los dos, quien despliega: ninguno de los dos alcanza a arrancar con ese archivo dañado', correcta: false },
                { texto: 'En A, quien pide la primera predicción; en B, quien despliega', correcta: true, justificacion: 'Se ejecutó. En A el servicio arranca, /health responde 200 y la primera predicción da 500. La segunda también, con otro error: la instancia ya existe, pero sin el modelo adentro, y nadie vuelve a leer el archivo. B no arranca.' },
                { texto: 'En A, quien despliega; en B, quien pide la primera predicción', correcta: false },
            ]}
        /></Ejercicio>

        <p>El enunciado del proyecto integrador usa la forma A. Cumple con «una sola carga». Para que además falle a tiempo, llámala desde tu <code>lifespan</code>: si el archivo no sirve, te enteras al desplegar.</p>

        <Box type="warn" label="Uno por proceso, no uno por servicio">
            <p>Con <code>WEB_CONCURRENCY=2</code> hay dos procesos, y cada uno carga el suyo:</p>
            <CodeBlock lang="shell" code={SALIDA_DOS} />
            <p className="mb-0">El contenedor pasó de unos 135 a 300 MiB de memoria. Lo que se repite no son los 672 bytes del modelo, sino el proceso entero con sus bibliotecas. El plan gratuito de Render da 512 MB <Cita k='render-doc-blueprint' loc='«Essential fields», plan' />: otra razón para que <code>render.yaml</code> pida uno solo.</p>
        </Box>
        <Box type="info" label="Si usas una versión más nueva de FastAPI">
            <p className="mb-0">La documentación en línea ya recomienda otra forma de hacer lo mismo, <code>Depends(…, scope="lifespan")</code> <Cita k='fastapi-doc-lifespan' loc='«Lifespan Dependencies», «Use a lifespan context manager»' />. Existe desde la 0.166 <Cita k='fastapi-doc-release-notes' loc='0.166.0' /> y el curso fija la 0.165.2. El <code>lifespan</code> que ves aquí sigue funcionando.</p>
        </Box>
    </div>
);

/* ------------------------------------------------------------ 6. Predecir */

const PredecirSection = () => (
    <div className="prose-lp">
        <h3>El cliente manda una fecha</h3>
        <p>El modelo espera tres volatilidades. ¿Se las pide al cliente? Entonces cada cliente tendría que calcularlas, cada uno a su manera, y el modelo contestaría igual con tres números absurdos. En <code>trm-api</code> el cliente manda una fecha, o nada si quiere la de hoy:</p>
        <CodeBlock lang="shell" code={SALIDA_PREDICT} />
        <p>Con lo que se sabía el 13 de marzo de 2026, el modelo espera un movimiento de 0,72 % por observación. El último mes fue de 0,62 %. La referencia va siempre en la respuesta: sin ella, 0,72 no dice si es mucho o poco.</p>
        <CodeBlock title="src/routers/predicciones.py" lang="python" code={CODIGO_RUTA} />
        <p>Antes de predecir, la ruta rechaza lo que el modelo no puede contestar bien: una fecha que no ha llegado, una serie corta o una con huecos.</p>
        <CodeBlock lang="shell" code={SALIDA_RECHAZOS} />
        <p>El segundo rechazo viene de <code>extra="forbid"</code>. Sin él, quien se equivocara en el nombre del campo recibiría la predicción de hoy creyendo que es la de otra fecha.</p>

        <h3>Las mismas variables</h3>
        <p>La línea que más importa es <code>x = variables(rendimientos)</code>. Es la misma función que usó <code>train.py</code>. La guía de scikit-learn pone entre los errores comunes transformar los datos al entrenar y no hacerlo igual en producción: el modelo deja de funcionar bien <Cita k='sklearn-doc-pitfalls' loc='§12.1' />. No hay excepción, porque tres números siguen siendo tres números.</p>
        <p>Si tu modelo escala o codifica variables, la forma de conseguirlo es un <code>Pipeline</code>: el escalador y el modelo se entrenan, se guardan y se cargan juntos, en un solo archivo.</p>

        <Ejercicio tipo="E7"><MCQ
            pregunta={<><span style={{ float: 'right', width: '8.5rem', height: '1.2rem' }}></span>Un proyecto entrena con rendimientos en porcentaje (0,8) y el servicio los calcula en fracción (0,008). El modelo es una regresión con intercepto. ¿Qué se ve en producción?</>}
            opciones={[
                { texto: 'Un 422, porque Pydantic detecta que el valor está fuera del rango del entrenamiento', correcta: false },
                { texto: 'Predicciones casi iguales entre sí, muy cerca del intercepto, todas con un 200', correcta: true, justificacion: 'Las variables llegan cien veces más pequeñas, así que los coeficientes casi no suman y queda el intercepto. Nada falla. Un caso calculado de punta a punta, desde los precios hasta la respuesta, sí lo detecta; el caso de la ficha no, porque empieza en las variables.' },
                { texto: 'Predicciones cien veces más grandes, que cualquiera notaría al mirar la respuesta del servicio', correcta: false },
                { texto: 'Un error de scikit-learn, que compara las unidades con las que se ajustó el modelo', correcta: false },
            ]}
        /></Ejercicio>

        <h3>Dejar constancia</h3>
        <p>Cada predicción queda en <code>registro_prediccion</code>, la tabla que el capítulo 9 creó y dejó vacía:</p>
        <CodeBlock lang="text" code={SALIDA_FILA} />
        <p>Está lo que entró, lo que salió y qué versión respondió. Con eso se puede volver a hacer la cuenta, y se puede saber, dentro de una semana, si acertó. Es también lo que pide el criterio 11 del proyecto.</p>

        <h3>Cuánto tarda</h3>
        <p>El mismo criterio pide un decorador propio para medir la latencia. El de <code>trm-api</code> es corto:</p>
        <CodeBlock title="src/registros.py" lang="python" code={CODIGO_CRONO} />
        <p><code>functools.wraps</code> le copia a la función que devuelve el decorador el nombre y la documentación de la original, y le guarda una referencia a ella <Cita k='python-doc-functools' loc='functools.wraps' />. Sin él, FastAPI leería <code>*args, **kwargs</code> en vez de los parámetros de la ruta. El <code>finally</code> mide también las que fallan. Sirve para rutas <code>def</code>, como las de <code>trm-api</code>. En una <code>async def</code> mediría casi cero: el envoltorio también tendría que ser <code>async</code> y esperar con <code>await</code>.</p>
        <CodeBlock lang="shell" code={SALIDA_REGISTRO} />
        <p>El mismo decorador está en <code>Modelo.predecir</code>. La primera línea es la comprobación del arranque; las otras, una petición. El modelo tarda 0,2 milisegundos y la ruta, entre 2 y 7 si los datos ya están en la caché. En dos peticiones que tuvieron que ir a datos.gov.co tardó 461 y 1546. Mide por partes antes de optimizar: aquí, un modelo el doble de rápido no lo notaría nadie.</p>
    </div>
);

/* ------------------------------------------------------------ 7. ¿Todavía sirve? */

const EvaluarSection = () => (
    <div className="prose-lp">
        <h3>Un 200 no dice si acertó</h3>
        <p>Las pruebas de <code>cap-13</code> pasan, el servicio arranca y cada respuesta tiene la forma correcta. Nada de eso dice si el modelo sigue acertando. Sculley y otros, de Google, lo advierten: el mundo exterior casi nunca es estable, y ni las pruebas de cada parte ni las del sistema completo bastan para saber que funciona como se quería <Cita k='sculley2015debt' loc='§7' />. Hay que mirar lo que predice mientras funciona.</p>
        <p>En <code>trm-api</code> se puede, porque la respuesta correcta llega sola: cinco observaciones después se sabe cuánto se movió la TRM. <code>GET /predicciones/evaluacion</code> toma las predicciones guardadas y las compara con lo que pasó, y con lo que habría dicho la referencia.</p>

        <h3>Qué se cuenta y qué no</h3>
        <p>No todas las predicciones guardadas sirven:</p>
        <ul>
            <li><strong>Las que el modelo ya vio.</strong> Pedirle una fecha de 2020 es preguntarle algo que estaba en su entrenamiento. Cuentan solo los cortes desde la última observación que usó, que está en la ficha.</li>
            <li><strong>Las repetidas.</strong> Pedir diez veces la misma fecha no son diez aciertos.</li>
            <li><strong>Las que se solapan.</strong> Predecir el lunes y el martes es casi la misma pregunta. Se cuenta una y se salta hasta que pase su semana.</li>
            <li><strong>Las que todavía no se cumplen.</strong> Quedan en espera.</li>
        </ul>
        <TablaTraza
            titulo="Traza: ¿cuáles cuentan?"
            enunciado={<>Hay 20 rendimientos y seis predicciones guardadas, en las posiciones 3, 5, 8, 12, 14 y 16. Completa las dos últimas columnas: el destino de cada una (<code>evaluada</code>, <code>se salta</code> o <code>en espera</code>) y cuánto vale <code>libre</code> al terminar esa vuelta.</>}
            codigo={CODIGO_TRAZA}
            lang="python"
            columnas={[
                { clave: 'i', titulo: 'i' },
                { clave: 'fin', titulo: 'i + HORIZONTE' },
                { clave: 'destino', titulo: 'destino' },
                { clave: 'libre', titulo: 'libre' },
            ]}
            ocultas={['destino', 'libre']}
            filas={[
                { i: 3, fin: 8, destino: 'evaluada', libre: 8 },
                { i: 5, fin: 10, destino: 'se salta', libre: 8 },
                { i: 8, fin: 13, destino: 'evaluada', libre: 13 },
                { i: 12, fin: 17, destino: 'se salta', libre: 13 },
                { i: 14, fin: 19, destino: 'evaluada', libre: 19 },
                { i: 16, fin: 21, destino: 'en espera', libre: 19 },
            ]}
            pista="libre solo cambia cuando una predicción se evalúa. Y el primer if se revisa antes que el segundo."
        />

        <h3>2026, semana a semana</h3>
        <p>Para no esperar un año, <code>scripts/repasar.py</code> le pide al servicio una predicción por semana de 2026, que el modelo no vio, y después la evaluación:</p>
        <CodeBlock lang="shell" code={SALIDA_REPASAR} />
        <p>El modelo se equivocó en 0,304 puntos y la referencia, en 0,320. La <strong>ventaja</strong>, que es el error de la referencia menos el del modelo, es de 0,016. ¿El modelo es mejor? El servicio contesta <code>no_se_sabe</code>.</p>
        <CodeBlock title="src/routers/predicciones.py" lang="python" code={CODIGO_EVALUAR} />
        <p>Es la comparación de dos muestras pareadas que ya conoces. Cada semana da una ventaja, a veces a favor y a veces en contra; su promedio es 0,016 y su error estándar, 0,018. Con una ventaja menor que su propio error estándar, otras 45 semanas podrían dar lo contrario. La ruta solo concluye si pasa de dos errores estándar, y con menos de 20 semanas ni siquiera calcula el error estándar.</p>
        <p>¿Qué tan frágil es ese 0,016? En la sección 3, la reserva daba 0,007. Son las mismas 44 semanas más una, la del 8 de diciembre, que se cumplió después de guardar los datos. Una sola semana la llevó de 0,007 a 0,016.</p>
        <Box type="info" label="¿Y entonces por qué publicarlo?">
            <p className="mb-0">Porque la validación sí tiene con qué: en sus 1030 semanas, la ventaja fue de 0,027 con un error estándar de 0,005, o de 0,0065 si se tiene en cuenta que las semanas vecinas se parecen. Un solo año no puede confirmarlo. Con lo que varía una semana de 2026, harían falta unas 85 para que una ventaja de ese tamaño llegue a dos errores estándar, más de año y medio.</p>
        </Box>
        <Fuente propia>con los mismos datos. El 0,0065 es de Newey y West, con 4 rezagos; las 85 semanas suponen independencia</Fuente>

        <Ejercicio tipo="E7"><MCQ
            pregunta={<><span style={{ float: 'right', width: '8.5rem', height: '1.2rem' }}></span>Tres meses después de publicar, la evaluación de otro proyecto dice: 12 semanas, error del modelo 0,41, error de la referencia 0,36. El equipo quiere reentrenar hoy mismo. ¿Qué le dirías?</>}
            opciones={[
                { texto: 'Que lo haga ya: el modelo pierde con la referencia, y cada día que pasa empeora', correcta: false },
                { texto: 'Que mire la variación de la ventaja: con 12 semanas puede ser azar', correcta: true, justificacion: 'Doce semanas son pocas, y faltan el error estándar y las semanas en que ganó. Primero se descarta lo barato: que las variables se estén calculando distinto o que la fuente haya cambiado. Reentrenar con un error así no arregla nada.' },
                { texto: 'Que quite la referencia de la evaluación, porque confunde a quien la lee', correcta: false },
                { texto: 'Que no haga nada: si el servicio responde 200 y las pruebas pasan, el modelo está bien', correcta: false },
            ]}
        /></Ejercicio>

        <h3>Cuándo reentrenar</h3>
        <p>La regla se escribe antes de necesitarla. Si se decide mirando el número de cada lunes, tarde o temprano uno sale mal por azar. La de <code>trm-api</code> está en su README:</p>
        <ol className="list-decimal ml-5 space-y-2">
            <li>Se revisa dos veces al año, en fechas fijas, y además si cambia el régimen de la serie o su fuente.</li>
            <li>Si la evaluación dice <code>no_aporta</code>, primero se comprueban los datos y las variables. Si están bien, se entrena otra versión.</li>
            <li>La versión nueva reemplaza a la anterior solo si se equivoca claramente menos en las mismas semanas, con el criterio de los dos errores estándar, y ninguna de las dos las usó para entrenar.</li>
        </ol>
        <p>Entrenar otra versión es un comando, y servirla, una variable de entorno:</p>
        <CodeBlock lang="shell" code={`python train.py --hasta 2026-06-30 --version volatilidad-2
TRM_MODELO=artefactos/volatilidad-2.joblib uvicorn app:app --app-dir src`} />
        <p>El <code>--hasta</code> deja libre el segundo semestre, que ninguna de las dos vio. En esas 21 semanas, <code>volatilidad-1</code> se equivoca en 0,342 y <code>volatilidad-2</code>, en 0,341. No hay motivo para cambiar. La cuenta es la misma de antes, con la diferencia entre los dos errores en cada semana.</p>
        <p>La anterior sigue en el repositorio, y volver a ella es cambiar esa variable. Como cada fila de <code>registro_prediccion</code> dice su versión, las dos se pueden evaluar por separado.</p>

        <OrdenaPasos
            titulo="De una versión a la siguiente"
            enunciado={<>Ordena lo que pasa desde que se entrena <code>volatilidad-1</code> hasta que la reemplaza <code>volatilidad-2</code>.</>}
            lang="text"
            pasos={[
                'Se fija qué se predice, con qué error y contra qué referencia',
                'train.py valida en orden, entrena y guarda el archivo con su ficha',
                'El pull request pasa la CI y se despliega',
                'Al arrancar se comprueban el hash, la versión y el caso conocido',
                'Cada POST /predict deja una fila en registro_prediccion',
                'Pasan las semanas y la evaluación concluye no_aporta',
                'Se descarta que hayan cambiado la fuente o las variables',
                'Se entrena volatilidad-2 y se compara con la 1 en semanas que ninguna vio',
            ]}
            pista="Reentrenar es lo último, no lo primero que se hace cuando el error sube."
        />
    </div>
);

/* ------------------------------------------------------------ 8. Lo que cuesta */

const CostoSection = () => (
    <div className="prose-lp">
        <h3>El modelo pesa 672 bytes</h3>
        <LoQueAgrego />
        <p>La imagen creció 218 MB para servir una regresión con tres coeficientes y un intercepto. El costo no está en el modelo, sino en lo que hace falta para leerlo: scikit-learn depende de scipy, que pesa más que él.</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th></th><th><code>cap-12</code></th><th><code>cap-13</code></th></tr></thead>
                <tbody>
                    <tr><td>Imagen sin comprimir</td><td>298 MB</td><td>516 MB</td></tr>
                    <tr><td>Comprimida, lo que se descarga</td><td>88 MB</td><td>149 MB</td></tr>
                    <tr><td>Lo que dice <code>docker images</code></td><td>411 MB</td><td>697 MB</td></tr>
                    <tr><td>Memoria en reposo</td><td>79 MiB</td><td>135 MiB</td></tr>
                    <tr><td>Primera respuesta, con 2 CPU</td><td>1,4 s</td><td>1,8 s</td></tr>
                    <tr><td>Primera respuesta, con 0,5 CPU</td><td>2,5 s</td><td>3,2 s</td></tr>
                    <tr><td>Primera respuesta, con 0,1 CPU</td><td>15,7 s</td><td>19,8 s</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>con Docker 29.8.2 en un Mac arm64, mediana de tres arranques por condición, el 2026-12-17</Fuente>
        <p>Hay tres tamaños para la misma imagen, y los tres son correctos. Cuando te pidan una imagen «de menos de tantos megas», pregunta cuál. El de <code>docker images</code> es el mayor porque, en esta versión de Docker, cuenta las capas ya descomprimidas y también su copia comprimida. Si informas un tamaño, di con qué comando lo mediste. El proyecto pide el tamaño sin comprimir, medido con <code>docker export</code>, y qué lo hace pesar: aquí, el modelo agregó 218 MB sin comprimir y 61 comprimidos, casi todo por scipy y scikit-learn.</p>

        <h3>La alternativa: cuatro números</h3>
        <p>Una regresión se puede servir sin scikit-learn. La ficha ya tiene el intercepto y los coeficientes:</p>
        <CodeBlock lang="python" code={`volatilidad = ficha["intercepto"] + sum(b * v for b, v in zip(ficha["coeficientes"], x))`} />
        <p>Una prueba de <code>cap-13</code> comprueba que da lo mismo que <code>predict</code>. Así la imagen se quedaría en 298 MB, no habría versiones que vigilar ni un archivo que pueda ejecutar código, y scikit-learn se instalaría solo donde se entrena.</p>
        <p>¿Por qué no se hizo? Porque sirve para una regresión y no para un bosque, y porque el syllabus pide practicar el camino general. En tu proyecto la decisión es tuya, pero el criterio 11 pide joblib o pickle: si sirves los coeficientes, deja también el archivo y explica por qué.</p>

        <Ejercicio tipo="E8"><MCQ
            pregunta={<><span style={{ float: 'right', width: '8.5rem', height: '1.2rem' }}></span>Tu modelo necesita 450 MiB de memoria, y el plan gratuito de Render da 512 MB. En tu portátil funciona. ¿Qué haces primero?</>}
            opciones={[
                { texto: 'Cargar el modelo en cada petición, para que la memoria se libere al terminar', correcta: false },
                { texto: 'Subir a dos procesos, para repartir el peso del modelo entre los dos', correcta: false },
                { texto: 'Probar la imagen en local con --memory 512m y comparar con un modelo más simple', correcta: true, justificacion: 'Con el límite puesto se ve en tu máquina lo que pasaría en Render. Y un modelo más pequeño puede equivocarse casi lo mismo: hay que medirlo. Cargar en cada petición necesita la misma memoria en el momento de predecir, y dos procesos la duplican.' },
                { texto: 'Comprimir el archivo con joblib, porque lo que pesa en disco es lo que ocupa en la memoria del servicio', correcta: false },
            ]}
        /></Ejercicio>

        <h3>En Render</h3>
        <p>Al fusionar <code>cap-13</code> en <code>main</code>, Render desplegó la versión nueva en 1 minuto y 33 segundos. Mientras tanto se le preguntó 50 veces por <code>/health</code>, y todas las veces contestó 200.</p>
        <p>Lo que más se nota es despertar. Tras 15 minutos sin peticiones Render suspendió el servicio, como en el capítulo 12, y la petición siguiente tardó 48,5 segundos. El registro muestra en qué se fueron:</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Segundo</th><th>En el registro</th><th>Qué acaba de pasar</th></tr></thead>
                <tbody>
                    <tr><td>0</td><td>Nada todavía</td><td>Llega la petición</td></tr>
                    <tr><td>25</td><td><code>Context impl PostgresqlImpl</code></td><td>El contenedor arrancó y Alembic se conectó a la base</td></tr>
                    <tr><td>40</td><td><code>Started server process</code></td><td>Python importó la aplicación, con scikit-learn</td></tr>
                    <tr><td>47</td><td><code>Application startup complete</code></td><td>El <code>lifespan</code> revisó la base, cargó el modelo y comprobó el caso conocido</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>con el registro de <code>trm-api</code> en el plan gratuito de Render, una sola vez, el 2026-12-17</Fuente>
        <p>Con <code>cap-12</code> la misma prueba dio 34 segundos. No le atribuyas los 14 de diferencia al modelo: es una medición de cada versión, en días distintos. En local, con 0,1 CPU y tres arranques por versión, fueron 4.</p>
        <p>Ya despierto, <code>POST /predict</code> contestó en unos 0,3 segundos. Casi todo es el viaje por la red: en el registro, la ruta tarda entre 13 y 32 milisegundos, y el modelo, menos de medio.</p>
        <p>La memoria no se puede ver: el panel la muestra solo en los planes de pago. Por eso conviene medirla en local antes de desplegar.</p>
        <p>Las 45 semanas de la sección 7 dieron en Render lo mismo que en local, <code>no_se_sabe</code>. Esas predicciones viven en la base gratuita, que vence a los 30 días. Si el proyecto las necesita para decidir cuándo reentrenar, hay que exportarlas antes.</p>
    </div>
);

/* ------------------------------------------------------------ 9. El tablero */

const TableroSection = () => (
    <div className="prose-lp">
        <h3>Una página que sale del mismo servicio</h3>
        <p>Quien decide no lee JSON. <code>trm-api</code> sirve una página en <code>/tablero/</code>: un solo archivo HTML, con el código JavaScript adentro. En <code>src/app.py</code> es una línea:</p>
        <CodeBlock title="src/app.py" lang="python" code={CODIGO_MONTAR} />
        <p><em>Montar</em> es agregar una aplicación completa en una ruta, que se encarga de todo lo que cuelgue de ahí. Es independiente: no aparece en <code>/docs</code> <Cita k='fastapi-doc-static' loc='«What is Mounting»' />.</p>
        <p>La página sale del mismo servidor que la API, y eso ahorra un problema. Un navegador restringe lo que una página puede leer de otro <strong>origen</strong>, que es la combinación de protocolo, servidor y puerto <Cita k='mdn-doc-same-origin' loc='«Definition of an origin»' />. Aquí los tres coinciden.</p>

        <h3>Qué tiene que saber decir</h3>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Lo que pasa</th><th>Lo que muestra la página</th></tr></thead>
                <tbody>
                    <tr><td>Se pide el 13 de marzo de 2026</td><td>«Con datos hasta el 2026-03-13, se espera un movimiento de 0,72 % por observación: más que el del último mes, que fue de 0,62 %. Modelo volatilidad-1.»</td></tr>
                    <tr><td>Se pide una fecha que no ha llegado</td><td>«el 2027-01-15 todavía no llega»</td></tr>
                    <tr><td>La respuesta tarda más de cuatro segundos</td><td>«El servicio está despertando. Puede tardar cerca de un minuto…»</td></tr>
                    <tr><td>No hay conexión</td><td>«No hubo respuesta del servicio. Revisa la conexión y vuelve a intentarlo.»</td></tr>
                    <tr><td>Responde 502 y no es JSON</td><td>«El servicio respondió 502.»</td></tr>
                    <tr><td>Hay 45 semanas evaluadas</td><td>«En 45 semana(s) comparada(s), el modelo se equivocó en 0,30 puntos, y repetir el último mes, en 0,32. Con esto no alcanza para decir cuál es mejor.»</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>con la página abierta en un navegador, a 375 píxeles de ancho</Fuente>
        <p>La primera fila interpreta el número: dice frente a qué es mucho o poco. La última dice que no se sabe. Una página que solo muestra «0,72» deja ese trabajo a quien menos contexto tiene.</p>
        <p>Los errores pasan todos por una función:</p>
        <CodeBlock title="src/tablero/index.html" lang="text" code={CODIGO_PEDIR} />
        <p>El detalle que más se olvida es <code>respuesta.ok</code>. <code>fetch</code> solo falla si la petición no se pudo hacer. Si el servidor contesta con un código de error, para <code>fetch</code> todo salió bien <Cita k='mdn-doc-fetch' loc='introducción' />. Sin esa línea, la página intenta mostrar una predicción que no vino, y sale «undefined».</p>

        <h3>Si la página vive en otro sitio</h3>
        <p>Puedes preferir un tablero aparte, en otro servicio. Se probó la misma petición desde cuatro sitios:</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>La página está en</th><th>La API</th><th>Resultado</th></tr></thead>
                <tbody>
                    <tr><td>El mismo servicio</td><td>Sin configurar nada</td><td>201</td></tr>
                    <tr><td><code>http://localhost:8019</code></td><td>Sin configurar nada</td><td>Bloqueada por el navegador</td></tr>
                    <tr><td><code>http://localhost:8019</code></td><td>Con CORS para ese origen</td><td>201</td></tr>
                    <tr><td>Un archivo abierto con doble clic</td><td>Con CORS para <code>localhost:8019</code></td><td>Bloqueada: el origen es <code>null</code></td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>con <code>trm-api</code> en local y Chromium</Fuente>
        <p><strong>CORS</strong> es el mecanismo con el que un servidor dice qué otros orígenes pueden leer sus respuestas. Con un <code>POST</code> que lleva JSON, el navegador pregunta antes, con una petición <code>OPTIONS</code> <Cita k='mdn-doc-cors' loc='introducción, «Preflighted requests»' />. En FastAPI se configura así:</p>
        <CodeBlock lang="python" code={`from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8019"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)`} />
        <p>Por defecto no permite casi nada, y hay que nombrar los orígenes, los métodos y las cabeceras <Cita k='fastapi-doc-cors' loc='«Use CORSMiddleware»' />. Nómbralos: <code>"*"</code> abre la API a cualquier página. Y CORS no protege el servicio, porque solo lo respetan los navegadores: <code>curl</code> nunca pregunta.</p>
        <p>Si haces el tablero con Streamlit, Dash o Shiny para Python, quien llama a la API suele ser su servidor y no el navegador. Entonces no hay CORS de por medio, pero sí todo lo demás: la espera, los errores y la interpretación.</p>

        <Emparejamiento
            titulo="¿Qué pasó?"
            enunciado="Relaciona cada síntoma con su causa más probable."
            lang="text"
            etiquetaIzq="Lo que ves"
            etiquetaDer="La causa"
            izquierda={[
                'El despliegue falla con «no es el archivo que describe su ficha»',
                'Todas las predicciones se parecen mucho entre sí',
                'curl responde 201 y la página dice «No hubo respuesta del servicio»',
                'La página muestra «undefined»',
                'La validación dio un error sospechosamente bajo, que en producción no se repite',
            ]}
            derecha={[
                'No se revisó respuesta.ok antes de usar el JSON',
                'Una variable del entrenamiento miraba el futuro',
                'Se cambió el .joblib y no el .json, o al revés',
                'El servicio calcula las variables en otras unidades',
                'La página está en otro origen y la API no lo permite',
            ]}
            solucion={[2, 3, 4, 0, 1]}
        />

        <h3>Hasta dónde llega en la rúbrica</h3>
        <p>El criterio 14 del proyecto vale 3 % y pide datos del servidor desplegado, errores claros, pestañas por las cinco capas y textos que interpreten. La página de <code>trm-api</code> cumple con los datos, los errores y la interpretación de una sola capa. Le faltan las otras cuatro y la navegación: tómala como punto de partida. El enunciado pide el tablero en la carpeta <code>/frontend</code>, y admite Streamlit, Shiny, Dash o algo equivalente. Si prefieres una página servida por la API, consúltalo antes.</p>
    </div>
);

/* ------------------------------------------------------------ 10. El trabajo autónomo */

const AutonomoSection = () => (
    <div className="prose-lp">
        <h3>El reto de la clase</h3>
        <Ejercicio tipo="E8"><Reto
            titulo="El criterio 11, en pequeño"
            solucion={<Box type="tip" label="Cómo saber que está bien">
                <ol className="list-decimal ml-5 space-y-1 mb-0">
                    <li>Otra persona puede decir, leyendo solo <code>MODELO.md</code>, qué se predice, con qué datos y contra qué se compara.</li>
                    <li>La tabla de errores tiene dos columnas, el modelo y la referencia. Si el modelo pierde, también vale: lo que se evalúa es que lo sepas.</li>
                    <li>Con la variable que mira el futuro, el error baja. Si no baja, la variable no miraba el futuro o la respuesta no depende de ella: explica cuál.</li>
                    <li>El servicio con el archivo dañado no arranca, y el mensaje nombra el archivo.</li>
                    <li>El registro muestra una sola carga y varias predicciones.</li>
                </ol>
            </Box>}>
            <ol className="list-decimal ml-5 space-y-2">
                <li>En parejas, sobre el proyecto propio. Escriban en <code>MODELO.md</code> las cuatro cosas de la sección 2: la respuesta, las variables, el error y la referencia.</li>
                <li>Entrenen un modelo simple con una partición en orden. Anoten el error del modelo y el de la referencia en las mismas filas.</li>
                <li>Hagan trampa a propósito: agreguen una variable que mire el futuro y anoten cuánto «mejora» el error. Después quítenla.</li>
                <li>Guarden el archivo con su ficha, cárguenlo en el <code>lifespan</code> y pidan tres predicciones.</li>
                <li>Cámbienle un byte al archivo y vuelvan a arrancar.</li>
            </ol>
            <p className="mb-0"><strong>Entregas:</strong> <code>MODELO.md</code> con la tabla de errores (modelo, referencia y la versión con trampa), y <code>arranque.txt</code> con el registro de los dos arranques.</p>
        </Reto></Ejercicio>

        <h3>Para tu proyecto</h3>
        <p>El syllabus pide entrenar y serializar el modelo del proyecto, exponerlo y reconstruir la imagen. Es lo que evalúa el criterio 11, que vale 8 %:</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Lo que pide el criterio 11</th><th>Dónde está en este capítulo</th><th>La evidencia que sirve</th></tr></thead>
                <tbody>
                    <tr><td>Entrenar y guardar con joblib o pickle</td><td>Secciones 3 y 4</td><td><code>train.py</code>, el archivo y su ficha, en el repositorio</td></tr>
                    <tr><td>Cargar una sola vez</td><td>Sección 5</td><td>Una línea de carga en el registro, y muchas peticiones después</td></tr>
                    <tr><td><code>/predict</code> con petición y respuesta en Pydantic</td><td>Sección 6</td><td><code>/docs</code>, y un 422 que se entienda</td></tr>
                    <tr><td>Cada predicción en la base</td><td>Sección 6</td><td>Una fila, con la versión que respondió</td></tr>
                    <tr><td>Un decorador propio para la latencia</td><td>Sección 6</td><td>La línea del registro, y por qué tarda lo que tarda</td></tr>
                    <tr><td>Justificar el propósito: problema, variables y métrica</td><td>Secciones 2, 3 y 7</td><td>La tabla de errores frente a la referencia</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>a partir de la rúbrica del proyecto integrador</Fuente>
        <p>El modelo no tiene que ser complejo ni ganar por mucho. Un bosque sin referencia vale menos que una regresión que sabe en cuánto se equivoca.</p>
        <Box type="warn" label="Condición de entrada: trabajo propio">
            <p className="mb-0">Un trabajo cuyo dominio o cuyo código coincida con <code>trm-api</code> o con el de otro estudiante no se califica y se remite al procedimiento de integridad académica. No es un criterio con puntaje: es el umbral para que el trabajo entre a calificación. Lo mismo vale para el código generado con IA sin declarar, según la política de uso del curso.</p>
        </Box>
        <p>En la sustentación, el docente puede pedirte que expliques cualquiera de tus decisiones: por qué esa referencia, qué pasa si llega un archivo entrenado con otra versión y qué harías si dentro de seis meses el modelo pierde.</p>
    </div>
);

/* ------------------------------------------------------------ 11. Síntesis */

const SintesisSection = () => (
    <div className="prose-lp">
        <h3>Del dato a la decisión</h3>
        <Pipeline steps={[
            { num: 1, title: 'Preguntar', desc: 'Qué se predice, con qué error y contra qué referencia' },
            { num: 2, title: 'Entrenar', desc: 'Con el pasado, y probar con lo que vino después' },
            { num: 3, title: 'Guardar', desc: 'El archivo y una ficha que diga de dónde salió' },
            { num: 4, title: 'Cargar', desc: 'Una vez por proceso, y negarse a arrancar si algo no coincide' },
            { num: 5, title: 'Predecir', desc: 'Con la misma función que calculó las variables al entrenar' },
            { num: 6, title: 'Registrar', desc: 'Lo que entró, lo que salió y la versión' },
            { num: 7, title: 'Comparar', desc: 'Con lo que pasó, y decir «no se sabe» cuando no se sabe' },
        ]} />
        <p>La pregunta del comienzo tenía dos partes. Que el servicio responde lo que el modelo aprendió se comprueba al arrancar: el hash, la versión y el caso conocido. Que todavía sirva no se puede comprobar al arrancar. Se sabe después, si guardaste con qué compararlo.</p>

        <h3>Lo que quedó construido</h3>
        <p>Este es el último capítulo con temas nuevos. <code>trm-api</code> empezó pidiendo una tasa a datos.gov.co y hoy es un servicio público. Cada parte salió de una pregunta:</p>
        <div className="overflow-x-auto">
            <table>
                <thead><tr><th>Capítulos</th><th>Lo que se agregó</th><th>La pregunta que contesta</th></tr></thead>
                <tbody>
                    <tr><td>1 a 4</td><td>El entorno, HTTP, las clases y Pydantic</td><td>¿De dónde sale el dato y cómo se organiza el cálculo?</td></tr>
                    <tr><td>5 a 8</td><td>FastAPI, los routers, la validación y la configuración</td><td>¿Qué promete la API y qué rechaza?</td></tr>
                    <tr><td>9 y 10</td><td>La base de datos y las pruebas</td><td>¿Qué se recuerda, y cómo sabes que el cálculo está bien?</td></tr>
                    <tr><td>11 y 12</td><td>La imagen, la CI y el despliegue</td><td>¿Funciona igual en otra máquina, y quién se entera si falla?</td></tr>
                    <tr><td>13</td><td>El modelo, su evaluación y el tablero</td><td>¿Sirve para decidir, y todavía?</td></tr>
                </tbody>
            </table>
        </div>
        <Fuente propia>a partir de los capítulos del curso</Fuente>
        <p>Siguen dos sesiones de taller, la 14 y la 15, sin exposición nueva. La 14 revisa los datos y el modelo del proyecto: llega con tu <code>MODELO.md</code> y con la tabla de errores.</p>

        <Quiz titulo="Comprueba lo que entendiste" preguntas={[
            {
                pregunta: 'Un modelo de rendimientos diarios se probó con filas al azar y su error es la mitad del de la referencia. ¿Qué revisas primero?',
                opciones: [
                    { texto: 'Si hay filas vecinas en el tiempo a los dos lados de la partición', correcta: true },
                    { texto: 'Si el modelo se puede comprimir para que cargue más rápido al arrancar', correcta: false },
                    { texto: 'Si faltan árboles: con más, el error bajaría todavía más', correcta: false },
                    { texto: 'Si la referencia está mal, porque ningún método simple se equivoca tanto', correcta: false },
                ],
                justificacion: 'En una serie, las filas vecinas comparten información. Repite la prueba entrenando con el pasado y probando con lo que sigue: si la ventaja desaparece, era fuga.',
            },
            {
                pregunta: 'Actualizas scikit-learn en requirements.txt y en el lock. El modelo es el mismo archivo. ¿Qué hace trm-api al arrancar?',
                opciones: [
                    { texto: 'Arranca y escribe un aviso en el registro', correcta: false },
                    { texto: 'Arranca, y vuelve a entrenar el modelo con la versión nueva de la biblioteca', correcta: false },
                    { texto: 'No arranca: el modelo se guardó con otra versión', correcta: true },
                    { texto: 'No arranca, porque el hash del archivo ya no coincide', correcta: false },
                ],
                justificacion: 'El archivo no cambió, así que el hash coincide. Lo que falla es la segunda comprobación, que convierte el aviso de versión en un error. La CI lo ve antes que Render: hay que volver a entrenar y guardar, con los mismos datos, en el mismo pull request.',
            },
            {
                pregunta: 'Un servicio con cuatro procesos usa un Singleton para el modelo. ¿Cuántas copias del modelo hay en memoria cuando todos han atendido peticiones?',
                opciones: [
                    { texto: 'Una: para eso es el Singleton', correcta: false },
                    { texto: 'Cuatro, una por proceso', correcta: true },
                    { texto: 'Una por cada petición que esté en curso', correcta: false },
                    { texto: 'Ninguna, hasta que llega la primera predicción', correcta: false },
                ],
                justificacion: 'Los procesos no comparten la memoria de Python. El Singleton garantiza un objeto dentro de cada uno. Si el modelo es grande, el número de procesos es una decisión de memoria.',
            },
            {
                pregunta: 'La evaluación dice: 60 semanas, ventaja 0,012, error estándar 0,011, conclusión no_se_sabe. ¿Qué puedes afirmar?',
                opciones: [
                    { texto: 'Que el modelo es mejor que la referencia, porque la ventaja es positiva', correcta: false },
                    { texto: 'Que el modelo dejó de servir y hay que reentrenarlo con los datos nuevos', correcta: false },
                    { texto: 'Que se equivocó menos, y que esa diferencia puede ser azar', correcta: true },
                    { texto: 'Que hubo un error en el cálculo: con 60 semanas siempre se concluye', correcta: false },
                ],
                justificacion: 'La ventaja es apenas mayor que su error estándar y no llega a dos. El modelo se equivocó menos en esas semanas; no alcanza para asegurar que lo seguirá haciendo.',
            },
            {
                pregunta: 'El tablero de un proyecto muestra «undefined» cuando el usuario elige un domingo futuro. El servicio responde 422. ¿Dónde está el error?',
                opciones: [
                    { texto: 'En el modelo, que no está entrenado para predecir los domingos', correcta: false },
                    { texto: 'En CORS: el navegador bloqueó la respuesta del servicio antes de que la página la leyera', correcta: false },
                    { texto: 'En la API: debería responder 200 con un texto', correcta: false },
                    { texto: 'En la página, que no revisó si la respuesta era un error', correcta: true },
                ],
                justificacion: 'El 422 es correcto y trae el motivo. fetch no lo trata como una falla, así que la página tiene que mirar respuesta.ok y mostrar ese motivo.',
            },
        ]} />

        <h3>Para practicar</h3>
        <p>Lugares para practicar; las fuentes del capítulo están en la lista de referencias:</p>
        <ul>
            <li><a href="https://otexts.com/fpp3/" target="_blank" rel="noopener">«Forecasting: Principles and Practice»</a>: elige una serie de tu proyecto y calcula los métodos simples del capítulo 5 antes de entrenar nada.</li>
            <li><a href="https://scikit-learn.org/stable/common_pitfalls.html" target="_blank" rel="noopener">«Common pitfalls and recommended practices»</a>, de scikit-learn: busca en tu código cada uno de los errores de esa página.</li>
        </ul>

        <Referencias />
    </div>
);
