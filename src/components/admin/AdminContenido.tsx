import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import {
  aprobar,
  aprobarTextos,
  borrarFiesta,
  borrarLeyenda,
  borrarLugar,
  cargarMunicipio,
  contarSinRevisar,
  guardarFiesta,
  guardarFotos,
  guardarLeyenda,
  guardarLugar,
  guardarTextos,
  type FiestaAdmin,
  type LeyendaAdmin,
  type LugarAdmin,
  type MunicipioAdmin,
  type TipoRevisable,
} from '../../services/admin';
import { useMunicipios, useRecargarContenido } from '../../services/contenido';
import type { CategoriaLugar, Municipio } from '../../types';
import { Dialogo } from '../Dialogo';
import { nombresCategoria } from '../MapaMunicipio';
import {
  BotonesFormulario,
  ConfirmarBorrado,
  ErrorEnvio,
  mensajeDe,
  useEnvio,
  type Borrado,
} from './comun';
import { EditorFotos, fotosIniciales, type FotoForm } from './EditorFotos';
import { SelectorPosicion } from './SelectorPosicion';
import { IconoSinRevisar } from './IconoSinRevisar';

const CATEGORIAS = Object.keys(nombresCategoria) as CategoriaLugar[];

/** Lee un campo de texto de un formulario, sin espacios a los lados. */
const texto = (datos: FormData, nombre: string) => String(datos.get(nombre) ?? '').trim();

/** Párrafos separados por una línea en blanco ↔ lista de párrafos. */
const aParrafos = (t: string) => t.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
/** Un elemento por línea ↔ lista. */
const aLineas = (t: string) => t.split('\n').map((l) => l.trim()).filter(Boolean);

/** Pestaña «Contenido»: textos, lugares, fiestas y leyendas de cada municipio. */
export function AdminContenido() {
  const municipios = useMunicipios();
  const [slug, setSlug] = useState<string | null>(null);
  const municipio = municipios.find((m) => m.id === slug) ?? municipios[0];
  // Lo pendiente de revisar en cada municipio, para marcar sus botones.
  const [sinRevisar, setSinRevisar] = useState<Map<number, number>>(new Map());
  const [versionCuenta, setVersionCuenta] = useState(0);

  useEffect(() => {
    let vigente = true;
    // Si falla, los botones salen sin marca; el panel de cada municipio sigue avisando.
    contarSinRevisar().then((c) => vigente && setSinRevisar(c), () => {});
    return () => {
      vigente = false;
    };
  }, [versionCuenta]);

  if (!municipio) return <p role="status">Cargando municipios…</p>;

  const totalSinRevisar = [...sinRevisar.values()].reduce((a, b) => a + b, 0);

  return (
    <>
      {totalSinRevisar > 0 && (
        <p className="aviso aviso-revisar">
          <IconoSinRevisar />
          Hay {totalSinRevisar === 1 ? '1 elemento' : `${totalSinRevisar} elementos`} sin revisar.
          Se cargaron de fuentes públicas y ya se ven en la web: léelos, corrígelos si hace falta
          y pulsa «Aprobar».
        </p>
      )}
      <div className="admin-municipios" role="group" aria-label="Municipio que editas">
        {municipios.map((m) => {
          const pendientes = sinRevisar.get(m.bdId) ?? 0;
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={m.id === municipio.id}
              onClick={() => setSlug(m.id)}
            >
              {m.nombre}
              {pendientes > 0 && <IconoSinRevisar texto={`${pendientes} sin revisar`} />}
            </button>
          );
        })}
      </div>
      {/* key: al cambiar de municipio, el panel empieza de cero. */}
      <PanelMunicipio
        key={municipio.bdId}
        municipio={municipio}
        onCambio={() => setVersionCuenta((v) => v + 1)}
      />
    </>
  );
}

type Edicion =
  | { tipo: 'lugar'; fila: LugarAdmin | null }
  | { tipo: 'fiesta'; fila: FiestaAdmin | null }
  | { tipo: 'leyenda'; fila: LeyendaAdmin | null };

function PanelMunicipio({ municipio, onCambio }: { municipio: Municipio; onCambio: () => void }) {
  const recargarWeb = useRecargarContenido();
  const [datos, setDatos] = useState<MunicipioAdmin | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const [edicion, setEdicion] = useState<Edicion | null>(null);
  const [borrado, setBorrado] = useState<Borrado | null>(null);
  const [errorAprobar, setErrorAprobar] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    cargarMunicipio(municipio.bdId).then(
      (d) => vigente && setDatos(d),
      (e: unknown) => vigente && setError(mensajeDe(e)),
    );
    return () => {
      vigente = false;
    };
  }, [municipio.bdId, version]);

  /** Tras guardar o borrar: vuelve a leer el panel y la web pública. */
  function hecho(texto: string) {
    setEdicion(null);
    setBorrado(null);
    setVersion((v) => v + 1);
    recargarWeb();
    onCambio();
    setAviso(texto);
  }

  /** Quita la marca de «sin revisar»; si falla, el error sale arriba del panel. */
  async function aprobarYRecargar(tipo: TipoRevisable | 'textos', id: number, nombre: string) {
    setAviso(null);
    setErrorAprobar(null);
    try {
      if (tipo === 'textos') await aprobarTextos(id);
      else await aprobar(tipo, id);
      hecho(`Aprobado: ${nombre}.`);
    } catch (e) {
      setErrorAprobar(mensajeDe(e));
    }
  }

  if (error) return <p className="aviso aviso-error" role="alert">{error}</p>;
  if (!datos) return <p role="status">Cargando {municipio.nombre}…</p>;

  const siguienteOrden = (filas: { orden: number }[]) =>
    filas.reduce((max, f) => Math.max(max, f.orden), 0) + 1;

  return (
    <div className="admin-panel">
      <div className="admin-panel-cabecera">
        <h2>{municipio.nombre}</h2>
        <Link to={`/${municipio.id}`} target="_blank" rel="noreferrer">
          Ver la página publicada
        </Link>
      </div>
      {aviso && (
        <p className="aviso aviso-ok" role="status">{aviso}</p>
      )}
      {errorAprobar && <p className="aviso aviso-error" role="alert">{errorAprobar}</p>}

      <div className="admin-rejilla">
        <ListaAdmin
          titulo="Lugares"
          ayuda="Monumentos, museos, parajes y demás puntos de interés del mapa."
          textoAnadir="Añadir lugar"
          onAnadir={() => setEdicion({ tipo: 'lugar', fila: null })}
          filas={datos.lugares.map((l) => ({
            id: l.id,
            titulo: l.nombre || '(sin nombre)',
            detalle: `${l.categoria ? nombresCategoria[l.categoria] : 'Sin categoría'} · ${
              l.fotos.length === 1 ? '1 foto' : `${l.fotos.length} fotos`
            }`,
            punto: l.categoria,
            alerta: l.latitud === null || l.longitud === null ? 'Sin posición: no sale en el mapa' : undefined,
            onAprobar: l.revisado ? undefined : () => aprobarYRecargar('lugar', l.id, `«${l.nombre}»`),
            onEditar: () => setEdicion({ tipo: 'lugar', fila: l }),
            onBorrar: () =>
              setBorrado({
                que: `el lugar «${l.nombre}»`,
                accion: () => borrarLugar(l.id),
              }),
          }))}
        />
        <ListaAdmin
          titulo="Fiestas"
          ayuda="Se muestran en el orden de la lista."
          textoAnadir="Añadir fiesta"
          onAnadir={() => setEdicion({ tipo: 'fiesta', fila: null })}
          filas={datos.fiestas.map((f) => ({
            id: f.id,
            titulo: f.nombre,
            detalle: f.cuando,
            onAprobar: f.revisado ? undefined : () => aprobarYRecargar('fiesta', f.id, `«${f.nombre}»`),
            onEditar: () => setEdicion({ tipo: 'fiesta', fila: f }),
            onBorrar: () =>
              setBorrado({ que: `la fiesta «${f.nombre}»`, accion: () => borrarFiesta(f.id) }),
          }))}
        />
        <ListaAdmin
          titulo="Leyendas"
          ayuda="Se muestran en el orden de la lista."
          textoAnadir="Añadir leyenda"
          onAnadir={() => setEdicion({ tipo: 'leyenda', fila: null })}
          filas={datos.leyendas.map((l) => ({
            id: l.id,
            titulo: l.titulo,
            onAprobar: l.revisado ? undefined : () => aprobarYRecargar('leyenda', l.id, `«${l.titulo}»`),
            onEditar: () => setEdicion({ tipo: 'leyenda', fila: l }),
            onBorrar: () =>
              setBorrado({ que: `la leyenda «${l.titulo}»`, accion: () => borrarLeyenda(l.id) }),
          }))}
        />
      </div>

      <FormTextos
        key={version}
        municipio={municipio}
        textos={datos.textos}
        onAprobar={
          datos.textosRevisados ? undefined : () => aprobarYRecargar('textos', municipio.bdId, 'Textos de la página')
        }
        onHecho={() => hecho('Textos guardados.')}
      />

      <Dialogo
        abierto={edicion?.tipo === 'lugar'}
        titulo={edicion?.fila ? 'Editar lugar' : 'Nuevo lugar'}
        onCerrar={() => setEdicion(null)}
        amplio
      >
        {edicion?.tipo === 'lugar' && (
          <FormLugar
            municipio={municipio}
            fila={edicion.fila}
            onCancelar={() => setEdicion(null)}
            onHecho={() => hecho(edicion.fila ? 'Lugar guardado.' : 'Lugar añadido.')}
          />
        )}
      </Dialogo>
      <Dialogo
        abierto={edicion?.tipo === 'fiesta'}
        titulo={edicion?.fila ? 'Editar fiesta' : 'Nueva fiesta'}
        onCerrar={() => setEdicion(null)}
      >
        {edicion?.tipo === 'fiesta' && (
          <FormFiesta
            municipio={municipio}
            fila={edicion.fila}
            ordenNuevo={siguienteOrden(datos.fiestas)}
            onCancelar={() => setEdicion(null)}
            onHecho={() => hecho(edicion.fila ? 'Fiesta guardada.' : 'Fiesta añadida.')}
          />
        )}
      </Dialogo>
      <Dialogo
        abierto={edicion?.tipo === 'leyenda'}
        titulo={edicion?.fila ? 'Editar leyenda' : 'Nueva leyenda'}
        onCerrar={() => setEdicion(null)}
        amplio
      >
        {edicion?.tipo === 'leyenda' && (
          <FormLeyenda
            municipio={municipio}
            fila={edicion.fila}
            ordenNuevo={siguienteOrden(datos.leyendas)}
            onCancelar={() => setEdicion(null)}
            onHecho={() => hecho(edicion.fila ? 'Leyenda guardada.' : 'Leyenda añadida.')}
          />
        )}
      </Dialogo>
      <ConfirmarBorrado
        key={borrado?.que}
        borrado={borrado}
        onCerrar={() => setBorrado(null)}
        onHecho={() => hecho('Borrado.')}
      />
    </div>
  );
}

interface FilaLista {
  id: number;
  titulo: string;
  detalle?: string;
  punto?: CategoriaLugar | null;
  alerta?: string;
  /** Solo si está sin revisar: sale la exclamación roja y el botón «Aprobar». */
  onAprobar?: () => void;
  onEditar: () => void;
  onBorrar: () => void;
}

/** Tarjeta con una lista de elementos editables y un botón para añadir. */
function ListaAdmin({
  titulo,
  ayuda,
  textoAnadir,
  onAnadir,
  filas,
}: {
  titulo: string;
  ayuda: string;
  textoAnadir: string;
  onAnadir: () => void;
  filas: FilaLista[];
}) {
  return (
    <section className="admin-tarjeta" aria-label={titulo}>
      <div className="admin-tarjeta-cabecera">
        <h3>
          {titulo} <span className="admin-cuenta">{filas.length}</span>
          {filas.some((f) => f.onAprobar) && (
            <IconoSinRevisar texto={`${filas.filter((f) => f.onAprobar).length} sin revisar`} />
          )}
        </h3>
        <button type="button" className="boton boton-pequeno" onClick={onAnadir}>
          + {textoAnadir}
        </button>
      </div>
      <p className="ayuda">{ayuda}</p>
      {filas.length === 0 ? (
        <p className="vacio">Todavía no hay ninguno.</p>
      ) : (
        <ul className="admin-lista">
          {filas.map((f) => (
            <li key={f.id} className={f.onAprobar ? 'sin-revisar' : undefined}>
              {f.punto !== undefined && (
                <span className={`punto ${f.punto ? `punto-${f.punto}` : ''}`} aria-hidden="true" />
              )}
              <span className="admin-lista-texto">
                <span className="admin-lista-titulo">
                  {f.onAprobar && <IconoSinRevisar />}
                  {f.titulo}
                </span>
                {f.detalle && <span className="admin-lista-detalle">{f.detalle}</span>}
                {f.alerta && <span className="admin-lista-alerta">{f.alerta}</span>}
              </span>
              <span className="admin-lista-acciones">
                {f.onAprobar && (
                  <button type="button" className="enlace enlace-aprobar" onClick={f.onAprobar}>
                    Aprobar
                  </button>
                )}
                <button type="button" className="enlace" onClick={f.onEditar}>
                  Editar
                </button>
                <button type="button" className="enlace enlace-peligro" onClick={f.onBorrar}>
                  Borrar
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

interface PropsForm<T> {
  municipio: Municipio;
  fila: T | null;
  onCancelar: () => void;
  onHecho: () => void;
}

function FormTextos({
  municipio,
  textos,
  onAprobar,
  onHecho,
}: {
  municipio: Municipio;
  textos: MunicipioAdmin['textos'];
  /** Solo si están sin revisar. */
  onAprobar?: () => void;
  onHecho: () => void;
}) {
  const { estado, ejecutar, enviando } = useEnvio();

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const ok = await ejecutar(() =>
      guardarTextos(municipio.bdId, {
        sena: texto(datos, 'sena'),
        descripcion: texto(datos, 'descripcion'),
        historia: aParrafos(texto(datos, 'historia')),
        gastronomia: aLineas(texto(datos, 'gastronomia')),
      }),
    );
    if (ok) onHecho();
  }

  return (
    <form className="form admin-tarjeta admin-textos" onSubmit={enviar}>
      <div className="admin-tarjeta-cabecera">
        <h3>
          Textos de la página {onAprobar && <IconoSinRevisar />}
        </h3>
        {onAprobar && (
          <button type="button" className="boton boton-pequeno boton-aprobar" onClick={onAprobar}>
            Aprobar textos
          </button>
        )}
      </div>
      <label>
        Seña
        <input name="sena" defaultValue={textos.sena} maxLength={200} />
        <span className="ayuda">Una línea. Sale al pasar por el mapa de la portada.</span>
      </label>
      <label>
        Introducción
        <textarea name="descripcion" rows={3} defaultValue={textos.descripcion} />
      </label>
      <label>
        Historia
        <textarea name="historia" rows={6} defaultValue={textos.historia.join('\n\n')} />
        <span className="ayuda">Separa los párrafos con una línea en blanco.</span>
      </label>
      <label>
        Gastronomía
        <textarea name="gastronomia" rows={4} defaultValue={textos.gastronomia.join('\n')} />
        <span className="ayuda">Un plato, dulce o vino por línea. Si lo dejas vacío, la sección no sale.</span>
      </label>
      <ErrorEnvio estado={estado} />
      <div className="admin-botones">
        <button type="submit" className="boton" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Guardar textos'}
        </button>
      </div>
    </form>
  );
}

function FormLugar({ municipio, fila, onCancelar, onHecho }: PropsForm<LugarAdmin>) {
  const { estado, ejecutar, enviando } = useEnvio();
  const [categoria, setCategoria] = useState<CategoriaLugar>(fila?.categoria ?? 'patrimonio');
  const [posicion, setPosicion] = useState<[number, number] | null>(
    fila?.latitud != null && fila.longitud != null ? [fila.latitud, fila.longitud] : null,
  );
  const [fotos, setFotos] = useState<FotoForm[]>(() => fotosIniciales(fila?.fotos ?? []));
  const [borradas, setBorradas] = useState<{ id: number; ruta: string }[]>([]);
  // Id del lugar una vez guardado. Si falla la subida de una foto y se vuelve
  // a pulsar Guardar, se actualiza ese lugar en vez de crear otro.
  const [lugarId, setLugarId] = useState<number | null>(fila?.id ?? null);
  // Se guardó el lugar pero fallaron fotos: al salir hay que recargar las listas.
  const [guardadoAMedias, setGuardadoAMedias] = useState(false);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const ok = await ejecutar(async () => {
      if (!posicion) throw new Error('Marca en el mapa dónde está el lugar.');
      const id = await guardarLugar(municipio.bdId, {
        id: lugarId,
        nombre: texto(datos, 'nombre'),
        categoria,
        descripcion: texto(datos, 'descripcion'),
        latitud: posicion[0],
        longitud: posicion[1],
      });
      setLugarId(id);
      try {
        await guardarFotos(id, fotos, borradas, (indice, guardada) =>
          // La foto ya está subida: pasa a ser una más de las guardadas.
          setFotos((lista) =>
            lista.map((f, i) => (i === indice ? { ...f, tipo: 'existente', id: guardada.id, ruta: guardada.ruta } : f)),
          ),
        );
        setBorradas([]);
      } catch (error) {
        setGuardadoAMedias(true);
        const motivo = error instanceof Error ? error.message : '';
        throw new Error(`El lugar se ha guardado, pero no todas las fotos. ${motivo} Vuelve a pulsar Guardar para reintentarlo.`);
      }
    });
    if (ok) onHecho();
  }

  /** Coordenadas escritas a mano (o pegadas desde Google Maps). */
  function cambiarCoordenada(indice: 0 | 1, valor: string) {
    const n = Number(valor.replace(',', '.'));
    if (!valor || Number.isNaN(n)) return;
    const base = posicion ?? municipio.centro;
    setPosicion(indice === 0 ? [n, base[1]] : [base[0], n]);
  }

  return (
    <form className="form admin-form-lugar" onSubmit={enviar}>
      <div className="admin-form-columnas">
        <div className="form">
          <label>
            Nombre
            <input name="nombre" defaultValue={fila?.nombre} maxLength={200} required />
          </label>
          <label>
            Categoría
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value as CategoriaLugar)}
            >
              {CATEGORIAS.map((c) => (
                <option key={c} value={c}>{nombresCategoria[c]}</option>
              ))}
            </select>
          </label>
          <label>
            Descripción
            <textarea name="descripcion" rows={6} defaultValue={fila?.descripcion} required />
            <span className="ayuda">Sale en la ficha del lugar al pulsar en el mapa.</span>
          </label>
        </div>
        <div className="form">
          <span className="admin-etiqueta">Posición</span>
          <SelectorPosicion
            centro={municipio.centro}
            zoom={municipio.zoom}
            valor={posicion}
            categoria={categoria}
            onCambio={setPosicion}
          />
          <span className="ayuda">Pulsa en el mapa o arrastra el marcador.</span>
          <div className="form-fila">
            <label>
              Latitud
              <input
                key={`lat-${posicion?.[0]}`}
                inputMode="decimal"
                defaultValue={posicion?.[0].toFixed(6)}
                onBlur={(e) => cambiarCoordenada(0, e.target.value)}
              />
            </label>
            <label>
              Longitud
              <input
                key={`lng-${posicion?.[1]}`}
                inputMode="decimal"
                defaultValue={posicion?.[1].toFixed(6)}
                onBlur={(e) => cambiarCoordenada(1, e.target.value)}
              />
            </label>
          </div>
        </div>
      </div>
      <EditorFotos
        fotos={fotos}
        setFotos={setFotos}
        onQuitarGuardada={(f) => setBorradas((b) => [...b, f])}
      />
      <ErrorEnvio estado={estado} />
      <BotonesFormulario
        texto="Guardar lugar"
        enviando={enviando}
        // Si algo llegó a guardarse antes de un error, al salir se recargan las listas.
        onCancelar={guardadoAMedias ? onHecho : onCancelar}
      />
    </form>
  );
}

function FormFiesta({
  municipio,
  fila,
  ordenNuevo,
  onCancelar,
  onHecho,
}: PropsForm<FiestaAdmin> & { ordenNuevo: number }) {
  const { estado, ejecutar, enviando } = useEnvio();

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const ok = await ejecutar(() =>
      guardarFiesta(municipio.bdId, {
        id: fila?.id ?? null,
        orden: Number(datos.get('orden')) || ordenNuevo,
        nombre: texto(datos, 'nombre'),
        cuando: texto(datos, 'cuando'),
        descripcion: texto(datos, 'descripcion'),
      }),
    );
    if (ok) onHecho();
  }

  return (
    <form className="form" onSubmit={enviar}>
      <label>
        Nombre
        <input name="nombre" defaultValue={fila?.nombre} maxLength={200} required />
      </label>
      <div className="form-fila">
        <label>
          Cuándo
          <input name="cuando" defaultValue={fila?.cuando} placeholder="1 al 5 de mayo" required />
        </label>
        <label>
          Orden
          <input name="orden" type="number" min={1} defaultValue={fila?.orden ?? ordenNuevo} />
        </label>
      </div>
      <label>
        Descripción
        <textarea name="descripcion" rows={5} defaultValue={fila?.descripcion} required />
      </label>
      <ErrorEnvio estado={estado} />
      <BotonesFormulario texto="Guardar fiesta" enviando={enviando} onCancelar={onCancelar} />
    </form>
  );
}

function FormLeyenda({
  municipio,
  fila,
  ordenNuevo,
  onCancelar,
  onHecho,
}: PropsForm<LeyendaAdmin> & { ordenNuevo: number }) {
  const { estado, ejecutar, enviando } = useEnvio();

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const ok = await ejecutar(() =>
      guardarLeyenda(municipio.bdId, {
        id: fila?.id ?? null,
        orden: Number(datos.get('orden')) || ordenNuevo,
        titulo: texto(datos, 'titulo'),
        texto: texto(datos, 'texto'),
      }),
    );
    if (ok) onHecho();
  }

  return (
    <form className="form" onSubmit={enviar}>
      <div className="form-fila admin-fila-orden">
        <label>
          Título
          <input name="titulo" defaultValue={fila?.titulo} maxLength={200} required />
        </label>
        <label>
          Orden
          <input name="orden" type="number" min={1} defaultValue={fila?.orden ?? ordenNuevo} />
        </label>
      </div>
      <label>
        Texto
        <textarea name="texto" rows={10} defaultValue={fila?.texto} required />
      </label>
      <ErrorEnvio estado={estado} />
      <BotonesFormulario texto="Guardar leyenda" enviando={enviando} onCancelar={onCancelar} />
    </form>
  );
}
