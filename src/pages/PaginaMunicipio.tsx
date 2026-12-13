import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { FichaLugar } from '../components/FichaLugar';
import { useAbrirContacto } from '../components/Layout';
import { MapaMunicipio, nombresCategoria } from '../components/MapaMunicipio';
import { fondo, fotoDeRuta } from '../data/fotos';
import { useContenido, useMunicipios } from '../services/contenido';
import { NoEncontrado } from './NoEncontrado';

export function PaginaMunicipio() {
  const { id } = useParams();
  const contenido = useContenido();
  const municipios = useMunicipios();
  const municipio = municipios.find((m) => m.id === id);
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(null);
  // El último lugar abierto: su ficha sigue pintada mientras se cierra, para
  // que salga deslizándose en lugar de desaparecer de golpe.
  const [mostradoId, setMostradoId] = useState<string | null>(null);
  const abrirContacto = useAbrirContacto();

  const seleccionar = useCallback((lugarId: string) => {
    setSeleccionadoId(lugarId);
    setMostradoId(lugarId);
  }, []);
  const cerrarFicha = useCallback(() => setSeleccionadoId(null), []);

  useEffect(() => {
    setSeleccionadoId(null);
    setMostradoId(null);
    if (municipio) document.title = `${municipio.nombre} | Noroeste de Murcia`;
    window.scrollTo(0, 0);
  }, [municipio]);

  if (contenido.estado === 'cargando') {
    return <p className="contenedor estado-carga" role="status">Cargando…</p>;
  }
  if (contenido.estado === 'error') {
    return <p className="contenedor estado-carga aviso aviso-error" role="alert">{contenido.mensaje}</p>;
  }
  if (!municipio) return <NoEncontrado />;

  const seleccionado = municipio.lugares.find((l) => l.id === seleccionadoId) ?? null;
  const mostrado = municipio.lugares.find((l) => l.id === mostradoId) ?? null;
  const otros = municipios.filter((m) => m.id !== municipio.id);

  return (
    <article className="municipio">
      <header
        className="municipio-cabecera con-foto"
        style={fondo(fotoDeRuta(`/${municipio.id}`))}
      >
        <div className="contenedor">
          <Link to="/" className="volver">Volver al mapa de la comarca</Link>
          <h1>{municipio.nombre}</h1>
          <p className="entradilla">{municipio.intro}</p>
        </div>
      </header>

      {/* Con un lugar abierto, el municipio se aparta a la izquierda y su ficha ocupa la derecha. */}
      <div className={`contenedor municipio-disposicion${seleccionado ? ' con-ficha' : ''}`}>
        <div className="municipio-principal">
          <section className="municipio-mapa" aria-labelledby="titulo-lugares">
            <h2 id="titulo-lugares" className="sr-only">Qué visitar</h2>
            <MapaMunicipio
              key={municipio.id}
              centro={municipio.centro}
              zoom={municipio.zoom}
              lugares={municipio.lugares}
              seleccionado={seleccionado}
              onSeleccionar={seleccionar}
            />
            <ul className="lugares">
              {municipio.lugares.map((lugar) => (
                <li key={lugar.id}>
                  <button
                    type="button"
                    aria-pressed={seleccionadoId === lugar.id}
                    aria-controls="ficha-lugar"
                    onClick={() => seleccionar(lugar.id)}
                  >
                    <span className={`punto punto-${lugar.categoria}`} aria-hidden="true" />
                    <span className="lugar-nombre">{lugar.nombre}</span>
                    <span className="lugar-categoria">{nombresCategoria[lugar.categoria]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <div className="municipio-cuerpo">
            <section aria-labelledby="titulo-historia">
              <h2 id="titulo-historia">Historia</h2>
              {municipio.historia.map((parrafo) => (
                <p key={parrafo}>{parrafo}</p>
              ))}
            </section>

            <section aria-labelledby="titulo-fiestas">
              <h2 id="titulo-fiestas">Fiestas</h2>
              <dl className="fiestas">
                {municipio.fiestas.map((f) => (
                  <div key={f.nombre}>
                    <dt>
                      {f.nombre}
                      <span className="fiesta-cuando">{f.cuando}</span>
                    </dt>
                    <dd>{f.descripcion}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section aria-labelledby="titulo-leyendas" className="leyendas">
              <h2 id="titulo-leyendas">Leyendas</h2>
              {municipio.leyendas.length > 0 ? (
                municipio.leyendas.map((l) => (
                  <blockquote key={l.titulo}>
                    <h3>{l.titulo}</h3>
                    <p>{l.texto}</p>
                  </blockquote>
                ))
              ) : (
                <p className="vacio">
                  Todavía no hemos recogido leyendas de {municipio.nombre}. Si conoces alguna,{' '}
                  <button type="button" className="enlace" onClick={abrirContacto}>
                    cuéntanosla
                  </button>
                  .
                </p>
              )}
            </section>

            {municipio.gastronomia.length > 0 && (
              <section aria-labelledby="titulo-gastronomia">
                <h2 id="titulo-gastronomia">Gastronomía</h2>
                <ul className="gastronomia">
                  {municipio.gastronomia.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <nav className="otros-municipios" aria-label="Otros municipios de la comarca">
            <h2>Sigue por la comarca</h2>
            <ul>
              {otros.map((m) => (
                <li key={m.id}>
                  <Link to={`/${m.id}`}>
                    <span className="otro-nombre">{m.nombre}</span>
                    <span className="otro-sena">{m.sena}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="ficha-columna">
          {mostrado && (
            <FichaLugar lugar={mostrado} abierta={seleccionado !== null} onCerrar={cerrarFicha} />
          )}
        </div>
      </div>
    </article>
  );
}
