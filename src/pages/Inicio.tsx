import { useState } from 'react';
import { Link } from 'react-router';
import { MapaComarca } from '../components/MapaComarca';
import { fondo, fotos } from '../data/fotos';
import { useContenido, useMunicipios } from '../services/contenido';

const etapas = [
  {
    epoca: 'Prehistoria',
    texto:
      'Los cazadores y pastores que recorrían estas sierras pintaron ciervos, cabras y escenas de caza en los abrigos de Moratalla. Hoy forman parte del Arte Rupestre del Arco Mediterráneo, Patrimonio Mundial.',
  },
  {
    epoca: 'Íberos, romanos y visigodos',
    texto:
      'En el Cabezo de Roenas, en Cehegín, creció Begastri: poblado ibérico, ciudad romana y, más tarde, sede de un obispado visigodo.',
  },
  {
    epoca: 'Al-Ándalus',
    texto:
      'Durante cinco siglos la comarca fue andalusí. De entonces vienen los castillos en lo alto de los cerros y los regadíos que todavía alimentan las vegas.',
  },
  {
    epoca: 'La frontera',
    texto:
      'Tras la conquista castellana del siglo XIII, las órdenes del Temple, Santiago y San Juan guardaron estas villas. Durante más de dos siglos fueron la raya con el reino nazarí de Granada, hasta 1492.',
  },
  {
    epoca: 'Hoy',
    texto:
      'La comarca conserva sus santuarios y castillos, cultiva arroz junto al Segura y vino Monastrell en Bullas, y cada 2 de mayo sube a la carrera los Caballos del Vino, Patrimonio Inmaterial de la Humanidad.',
  },
];

export function Inicio() {
  const [activo, setActivo] = useState<string | null>(null);
  const contenido = useContenido();
  const municipios = useMunicipios();
  const municipioActivo = municipios.find((m) => m.id === activo);

  return (
    <>
      <section className="portada con-foto" style={fondo(fotos.inicio)} aria-labelledby="titulo-portada">
        <div className="portada-interior">
          <div className="portada-texto">
            <h1 id="titulo-portada">Cinco pueblos entre la sierra y el Segura</h1>
            <p className="portada-intro">
              Bullas, Calasparra, Caravaca de la Cruz, Cehegín y Moratalla forman el Noroeste de
              Murcia: tierra de frontera durante siglos, hoy de santuarios, castillos, arrozales y
              viñas.
            </p>
            <ul className="lista-municipios" onMouseLeave={() => setActivo(null)}>
              {municipios.map((m) => (
                <li key={m.id}>
                  <Link
                    to={`/${m.id}`}
                    className={activo === m.id ? 'activo' : undefined}
                    onMouseEnter={() => setActivo(m.id)}
                    onFocus={() => setActivo(m.id)}
                    onBlur={() => setActivo(null)}
                  >
                    {m.nombre}
                  </Link>
                </li>
              ))}
            </ul>
            {contenido.estado === 'error' && (
              <p className="aviso aviso-error" role="alert">{contenido.mensaje}</p>
            )}
          </div>

          <figure className="portada-mapa">
            <MapaComarca activo={activo} onActivar={setActivo} />
            <figcaption aria-live="polite">
              {municipioActivo ? (
                <>
                  <strong>{municipioActivo.nombre}.</strong> {municipioActivo.sena}
                </>
              ) : (
                'Elige un municipio en el mapa para ver sus lugares, fiestas y leyendas.'
              )}
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="historia-comarca" aria-labelledby="titulo-historia">
        <div className="contenedor">
          <h2 id="titulo-historia">Una tierra de frontera</h2>
          <p className="entradilla">
            Pocas comarcas de Murcia acumulan tanta historia en tan poco espacio. Estos son los
            momentos que explican lo que hoy se ve al recorrerla.
          </p>
          <ol className="cronologia">
            {etapas.map((etapa) => (
              <li key={etapa.epoca}>
                <h3>{etapa.epoca}</h3>
                <p>{etapa.texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
