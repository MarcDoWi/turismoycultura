import type { CSSProperties } from 'react';

/**
 * Fotos de cabecera (public/img/fotos), todas de Wikimedia Commons con licencia
 * libre. Las licencias CC BY y CC BY-SA obligan a citar autor y licencia, que se
 * muestran en el pie de cada página. Si cambias una foto, actualiza su crédito.
 */
export interface Foto {
  src: string;
  autor: string;
  licencia: string;
  licenciaUrl: string;
  fuente: string;
  descripcion: string;
}

/** Una foto para la portada y otra por municipio (mismo id que en municipios.ts). */
export type ClaveFoto = 'inicio' | 'caravaca' | 'moratalla' | 'calasparra' | 'cehegin' | 'bullas';

export const fotos: Record<ClaveFoto, Foto> = {
  inicio: {
    src: '/img/fotos/inicio.jpg',
    autor: 'Ugo Cuesta',
    licencia: 'CC BY-SA 3.0',
    licenciaUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    fuente: 'https://commons.wikimedia.org/wiki/File:Moratalla_2_-_panoramio.jpg',
    descripcion: 'Pinares y sierras desde Moratalla',
  },
  caravaca: {
    src: '/img/fotos/caravaca.jpg',
    autor: 'ConchiArroyo',
    licencia: 'CC BY-SA 4.0',
    licenciaUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    fuente: 'https://commons.wikimedia.org/wiki/File:Subida-castillo-caravaca-2019.jpg',
    descripcion: 'Caballos del Vino subiendo al castillo, 2 de mayo de 2019',
  },
  moratalla: {
    src: '/img/fotos/moratalla.jpg',
    autor: 'Bertobarc90',
    licencia: 'CC BY-SA 4.0',
    licenciaUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    fuente: 'https://commons.wikimedia.org/wiki/File:Castillo_e_Iglesia_de_Moratalla.jpg',
    descripcion: 'Castillo e iglesia de la Asunción de Moratalla',
  },
  calasparra: {
    src: '/img/fotos/calasparra.jpg',
    autor: 'Anidae',
    licencia: 'CC BY 4.0',
    licenciaUrl: 'https://creativecommons.org/licenses/by/4.0/',
    fuente: 'https://commons.wikimedia.org/wiki/File:Calasparra_desde_el_castillo.jpg',
    descripcion: 'Calasparra vista desde el castillo',
  },
  cehegin: {
    src: '/img/fotos/cehegin.jpg',
    autor: 'Juanjocehegin1998',
    licencia: 'CC BY-SA 4.0',
    licenciaUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    fuente: 'https://commons.wikimedia.org/wiki/File:Ceheg%C3%ADn_(Murcia).jpg',
    descripcion: 'Casco antiguo de Cehegín bajo la Peña Rubia',
  },
  bullas: {
    src: '/img/fotos/bullas.jpg',
    autor: 'Pedro J Pacheco',
    licencia: 'CC BY-SA 4.0',
    licenciaUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    fuente: 'https://commons.wikimedia.org/wiki/File:Salto_del_Usero._Rio_Mula.jpg',
    descripcion: 'Salto del Usero, en el río Mula',
  },
};

const esClaveFoto = (clave: string): clave is ClaveFoto => Object.hasOwn(fotos, clave);

/**
 * Foto asociada a una ruta ('/' → portada, '/caravaca' → Caravaca).
 * Devuelve undefined si la ruta no tiene foto (por ejemplo, la página 404).
 */
export function fotoDeRuta(ruta: string): Foto | undefined {
  const clave = ruta === '/' ? 'inicio' : ruta.slice(1);
  return esClaveFoto(clave) ? fotos[clave] : undefined;
}

/** Variable CSS --foto para usar la foto como fondo: style={fondo(fotos.caravaca)} */
export function fondo(foto: Foto | undefined): CSSProperties | undefined {
  return foto ? ({ '--foto': `url("${foto.src}")` } as CSSProperties) : undefined;
}
