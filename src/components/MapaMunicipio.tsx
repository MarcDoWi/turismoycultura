import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { CategoriaLugar, Lugar } from '../types';

export const nombresCategoria: Record<CategoriaLugar, string> = {
  patrimonio: 'Patrimonio',
  religioso: 'Religioso',
  naturaleza: 'Naturaleza',
  museo: 'Museo',
  arqueologia: 'Arqueología',
  gastronomia: 'Gastronomía',
};

// Marcadores dibujados con CSS: evita el problema de rutas de las imágenes
// por defecto de Leaflet con Vite y encaja con la paleta de la web.
const iconos = new Map<string, L.DivIcon>();
export function icono(categoria: CategoriaLugar, activo = false) {
  const clave = `${categoria}-${activo}`;
  let i = iconos.get(clave);
  if (!i) {
    i = L.divIcon({
      className: `marcador marcador-${categoria}${activo ? ' marcador-activo' : ''}`,
      html: '<span></span>',
      iconSize: [26, 26],
      iconAnchor: [13, 26],
    });
    iconos.set(clave, i);
  }
  return i;
}

/** Cuánto se puede ver más allá del lugar más exterior del municipio, en km. */
const MARGEN_KM = 2;
const KM_POR_GRADO_LATITUD = 111.32;

/** Zona que se puede ver: todos los lugares del municipio más un margen fijo. */
function limitesDe(centro: [number, number], lugares: Lugar[]): L.LatLngBounds {
  const base = L.latLngBounds([centro, ...lugares.map((l) => l.coordenadas)]);
  const dLat = MARGEN_KM / KM_POR_GRADO_LATITUD;
  // Un grado de longitud mide menos cuanto más al norte: se corrige con el coseno de la latitud.
  const dLng = MARGEN_KM / (KM_POR_GRADO_LATITUD * Math.cos((base.getCenter().lat * Math.PI) / 180));
  return L.latLngBounds(
    [base.getSouth() - dLat, base.getWest() - dLng],
    [base.getNorth() + dLat, base.getEast() + dLng],
  );
}

/**
 * Encuadra los lugares y encierra el mapa en el municipio y sus alrededores:
 * no se puede arrastrar fuera de la zona ni alejar el zoom hasta ver más de ella.
 */
function Limites({ centro, lugares }: { centro: [number, number]; lugares: Lugar[] }) {
  const map = useMap();
  useEffect(() => {
    const limites = limitesDe(centro, lugares);
    // Zoom mínimo: el más alejado en el que la vista sigue cabiendo dentro de los límites.
    // Se recalcula si cambia el tamaño del mapa (giro del móvil, ventana...).
    const ajustarZoomMinimo = () => map.setMinZoom(map.getBoundsZoom(limites, true));

    map.setMaxBounds(limites);
    ajustarZoomMinimo();
    if (lugares.length > 1) {
      map.fitBounds(L.latLngBounds(lugares.map((l) => l.coordenadas)), { padding: [40, 40] });
    }
    map.on('resize', ajustarZoomMinimo);
    return () => {
      map.off('resize', ajustarZoomMinimo);
    };
  }, [map, centro, lugares]);
  return null;
}

const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Al elegir un lugar (en el mapa o en la lista), vuela hasta él. */
function Seleccion({ lugar }: { lugar: Lugar | null }) {
  const map = useMap();
  useEffect(() => {
    if (!lugar) return;
    const zoom = Math.max(map.getZoom(), 15);
    if (sinMovimiento()) map.setView(lugar.coordenadas, zoom);
    else map.flyTo(lugar.coordenadas, zoom, { duration: 0.8 });
  }, [lugar, map]);
  return null;
}

/**
 * Al abrir o cerrar la ficha de un lugar, la columna del mapa cambia de ancho.
 * Leaflet no se entera solo: se le avisa en cada cambio y, cuando el tamaño
 * deja de cambiar, se vuelve a centrar en el lugar elegido.
 */
function AjusteTamano({ lugar }: { lugar: Lugar | null }) {
  const map = useMap();
  useEffect(() => {
    let espera: number | undefined;
    const observador = new ResizeObserver(() => {
      map.invalidateSize({ pan: false });
      window.clearTimeout(espera);
      espera = window.setTimeout(() => {
        if (lugar) map.panTo(lugar.coordenadas, { animate: !sinMovimiento() });
      }, 120);
    });
    observador.observe(map.getContainer());
    return () => {
      observador.disconnect();
      window.clearTimeout(espera);
    };
  }, [map, lugar]);
  return null;
}

interface Props {
  centro: [number, number];
  zoom: number;
  lugares: Lugar[];
  seleccionado: Lugar | null;
  onSeleccionar: (id: string) => void;
}

export function MapaMunicipio({ centro, zoom, lugares, seleccionado, onSeleccionar }: Props) {
  return (
    <MapContainer
      center={centro}
      zoom={zoom}
      scrollWheelZoom={false}
      maxBoundsViscosity={1} // tope duro: no deja ni "estirar" el mapa fuera de los límites
      className="mapa-municipio"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Limites centro={centro} lugares={lugares} />
      <Seleccion lugar={seleccionado} />
      <AjusteTamano lugar={seleccionado} />
      {lugares.map((lugar) => {
        const activo = lugar.id === seleccionado?.id;
        return (
          <Marker
            key={lugar.id}
            position={lugar.coordenadas}
            icon={icono(lugar.categoria, activo)}
            zIndexOffset={activo ? 1000 : 0}
            title={lugar.nombre}
            eventHandlers={{ click: () => onSeleccionar(lugar.id) }}
          />
        );
      })}
    </MapContainer>
  );
}
